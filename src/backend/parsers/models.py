"""
Dataclasses for all parsed markdown file types and the ParseError sentinel.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import List, Optional


@dataclass
class ParseError:
    """Returned when a file cannot be parsed (e.g. broken YAML frontmatter)."""
    file_path: str
    error_message: str


@dataclass
class TicketData:
    file_path: str
    id: str
    title: str
    status: str = "backlog"
    blocked: bool = False
    priority: str = "medium"
    assigned_to: Optional[str] = None
    created_by: Optional[str] = None
    depends_on: List[str] = field(default_factory=list)


@dataclass
class MessageData:
    file_path: str
    from_agent: str           # `from` is a Python keyword — mapped from frontmatter `from`
    to: str
    ticket: Optional[str] = None
    type: str = "handoff"
    requires_response: bool = False
    body: str = ""
    timestamp: Optional[datetime] = None


@dataclass
class StatusData:
    file_path: str
    agent: str
    status: str
    ticket: Optional[str] = None
    started_at: Optional[str] = None
    updated_at: Optional[str] = None


@dataclass
class AdrData:
    file_path: str
    id: str                   # derived from filename stem (e.g. "ADR-001")
    title: str
    status: str = "proposed"
    date: Optional[str] = None
    ticket: Optional[str] = None
    body: str = ""            # full markdown content below the frontmatter


@dataclass
class ProposalData:
    file_path: str
    id: str                   # derived from filename stem (e.g. "PROP-001")
    date: Optional[str] = None
    type: Optional[str] = None
    affects: List[str] = field(default_factory=list)
    requires_human: bool = False
    body: str = ""


@dataclass
class AgentData:
    file_path: str
    name: str
    model: Optional[str] = None
    description: Optional[str] = None
