"""
Parser for Architecture Decision Record files (architecture/ADR-NNN.md).

ADRs in this project use a header-based format rather than YAML frontmatter
(see ADR-001.md through ADR-003.md). The parser handles both styles:
  1. Files with proper YAML frontmatter (---...---)
  2. Files that embed metadata as bold key-value lines in the body
     (e.g. `**date:** 2026-03-22\n**status:** accepted`)

The id is always derived from the filename stem, never from frontmatter.
"""
from __future__ import annotations

import re
from pathlib import Path
from typing import Union

from parsers.base import _load_frontmatter, _to_str
from parsers.models import AdrData, ParseError

# Matches lines like: **date:** 2026-03-22  or  **status:** accepted
_HEADER_RE = re.compile(r"^\*\*(\w+):\*\*\s*(.+)$", re.MULTILINE)


def _extract_header_fields(text: str) -> dict:
    """Extract key-value pairs from bold-header lines in ADR body text."""
    return {m.group(1).lower(): m.group(2).strip() for m in _HEADER_RE.finditer(text)}


def parse_adr(file_path: Union[str, Path]) -> Union[AdrData, ParseError]:
    """
    Parse an ADR markdown file and return an AdrData instance.

    The `id` field is always derived from the filename stem (e.g. "ADR-001").
    The `ticket` field returns None if not present in the ADR.
    The `body` field contains the full markdown content below any frontmatter.

    Returns a ParseError if the YAML frontmatter is malformed.
    """
    path = Path(file_path)
    meta, body, error = _load_frontmatter(path)
    if error is not None:
        return error

    adr_id = path.stem  # e.g. "ADR-001"

    # If no YAML frontmatter was found, attempt to extract metadata from
    # bold-header lines that are common in this project's ADR format.
    if not meta:
        header_fields = _extract_header_fields(body)
        meta = header_fields

    # Title: prefer frontmatter `title`, fall back to first H1 in body
    title = _to_str(meta.get("title"))
    if not title:
        h1_match = re.search(r"^#\s+(.+)$", body, re.MULTILINE)
        if h1_match:
            # Strip the id prefix if present: "ADR-001 — Some Title" → "Some Title"
            raw_title = h1_match.group(1).strip()
            title = re.sub(r"^ADR-\d+\s*[—–-]\s*", "", raw_title).strip() or raw_title

    return AdrData(
        file_path=str(path),
        id=adr_id,
        title=title or "",
        status=_to_str(meta.get("status"), default="proposed"),
        date=_to_str(meta.get("date")),
        ticket=_to_str(meta.get("ticket")),
        body=body.strip(),
    )
