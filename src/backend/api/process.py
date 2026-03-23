"""
Router: /api/process

GET  /api/process           — all proposals from .claude/process/*.md
                              query params ?requires_human=&reviewed=
POST /api/process/{id}/review — write reviewed_at back to the markdown file
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import frontmatter
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse

from parsers import parse_proposal, ProposalData

logger = logging.getLogger(__name__)

router = APIRouter()

# Project root is four levels above this file: src/backend/api/process.py
_PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
_PROPOSALS_DIR = _PROJECT_ROOT / ".claude" / "process"


def _get_proposals_dir() -> Path:
    """Return the proposals directory. Separated for testability."""
    return _PROPOSALS_DIR


def _proposal_to_dict(p: ProposalData) -> dict[str, Any]:
    # Read reviewed_at directly from the file since ProposalData doesn't carry it
    path = Path(p.file_path)
    reviewed_at: Optional[str] = None
    try:
        raw = path.read_text(encoding="utf-8")
        post = frontmatter.loads(raw)
        val = post.metadata.get("reviewed_at")
        reviewed_at = str(val) if val is not None else None
    except Exception:  # noqa: BLE001
        pass

    return {
        "id": p.id,
        "date": p.date,
        "type": p.type,
        "affects": p.affects,
        "requires_human": p.requires_human,
        "reviewed_at": reviewed_at,
        "body": p.body,
    }


@router.get("/process")
async def get_proposals(
    requires_human: Optional[bool] = Query(default=None),
    reviewed: Optional[bool] = Query(default=None),
) -> JSONResponse:
    """Return all proposals from .claude/process/*.md, optionally filtered."""
    proposals_dir = _get_proposals_dir()
    proposals: list[dict[str, Any]] = []

    if proposals_dir.exists():
        for prop_file in sorted(proposals_dir.glob("*.md"), reverse=True):
            result = parse_proposal(prop_file)
            if not isinstance(result, ProposalData):
                continue
            p_dict = _proposal_to_dict(result)

            # Apply filters
            if requires_human is not None and p_dict["requires_human"] != requires_human:
                continue
            if reviewed is not None:
                is_reviewed = p_dict["reviewed_at"] is not None
                if reviewed != is_reviewed:
                    continue

            proposals.append(p_dict)

    return JSONResponse({"data": proposals, "error": None})


@router.post("/process/{proposal_id}/review")
async def review_proposal(proposal_id: str) -> JSONResponse:
    """
    Write reviewed_at: <ISO timestamp> to the proposal's markdown frontmatter.

    The proposal markdown file is expected at:
      .claude/process/<proposal_id>.md
    """
    proposals_dir = _get_proposals_dir()
    proposal_file = proposals_dir / f"{proposal_id}.md"

    if not proposal_file.exists():
        raise HTTPException(status_code=404, detail="Proposal not found")

    # Verify the file is a valid proposal
    result = parse_proposal(proposal_file)
    if not isinstance(result, ProposalData):
        raise HTTPException(status_code=404, detail="Proposal not found")

    # Generate timestamp
    reviewed_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")

    # Write reviewed_at to the markdown file using python-frontmatter
    try:
        post = frontmatter.load(str(proposal_file))
        post["reviewed_at"] = reviewed_at
        proposal_file.write_text(frontmatter.dumps(post), encoding="utf-8")
        logger.info(
            "process.review: wrote reviewed_at=%s to %s", reviewed_at, proposal_file
        )
    except Exception as exc:  # noqa: BLE001
        logger.error(
            "process.review: failed to write frontmatter for %s: %s",
            proposal_file,
            exc,
        )
        raise HTTPException(
            status_code=500,
            detail="Failed to update proposal file — see server logs",
        ) from exc

    return JSONResponse(
        {"data": {"id": proposal_id, "reviewed_at": reviewed_at}, "error": None},
        status_code=200,
    )
