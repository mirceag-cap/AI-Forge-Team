"""
Shared helpers for loading and leniently parsing markdown frontmatter.
"""
from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

import frontmatter
import yaml

from parsers.models import ParseError

logger = logging.getLogger(__name__)


def _load_frontmatter(
    path: Union[str, Path],
) -> Tuple[Optional[Dict[str, Any]], str, Optional[ParseError]]:
    """
    Load a markdown file and return (metadata_dict, body_text, error).

    - On success: (metadata, body, None)
    - On YAML/parse failure: (None, "", ParseError(...))

    The function is intentionally lenient:
    - Files with no frontmatter delimiters are treated as having an empty
      frontmatter block; the full file content is returned as `body`.
    - Frontmatter with duplicate keys or minor YAML quirks is tolerated by
      python-frontmatter's internal yaml.SafeLoader.
    """
    path = Path(path)
    file_path_str = str(path)

    try:
        raw = path.read_text(encoding="utf-8")
    except OSError as exc:
        err = ParseError(file_path=file_path_str, error_message=str(exc))
        logger.error("parsers: cannot read file %s: %s", file_path_str, exc)
        return None, "", err

    # python-frontmatter raises yaml.YAMLError for broken frontmatter.
    try:
        post = frontmatter.loads(raw)
        return dict(post.metadata), post.content, None
    except yaml.YAMLError as exc:
        err = ParseError(
            file_path=file_path_str,
            error_message=f"YAML parse error: {exc}",
        )
        logger.error("parsers: YAML error in %s: %s", file_path_str, exc)
        return None, "", err
    except Exception as exc:  # pragma: no cover — unexpected failures
        err = ParseError(
            file_path=file_path_str,
            error_message=f"Unexpected parse error: {exc}",
        )
        logger.error("parsers: unexpected error in %s: %s", file_path_str, exc)
        return None, "", err


# ---------------------------------------------------------------------------
# Type coercion helpers — all accept None and return a safe default
# ---------------------------------------------------------------------------

def _to_bool(value: Any, default: bool = False) -> bool:
    """Coerce a frontmatter value to bool, tolerating str representations."""
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() in ("true", "yes", "1")
    return bool(value)


def _to_list(value: Any) -> List[str]:
    """Coerce a frontmatter value to a list of strings."""
    if value is None:
        return []
    if isinstance(value, list):
        return [str(item) for item in value]
    if isinstance(value, str):
        # Handle comma-separated strings as a fallback
        stripped = value.strip()
        if not stripped:
            return []
        return [item.strip() for item in stripped.split(",") if item.strip()]
    return [str(value)]


def _to_str(value: Any, default: Optional[str] = None) -> Optional[str]:
    """Coerce a frontmatter value to str, returning default if absent."""
    if value is None:
        return default
    return str(value).strip() or default
