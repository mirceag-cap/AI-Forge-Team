"""
parsers — Markdown frontmatter parsers for all AI Forge Team file types.

Each parser is lenient: missing fields receive sensible defaults and broken
YAML returns a ParseError instead of raising an exception.
"""

from parsers.models import (
    AgentData,
    AdrData,
    MessageData,
    ParseError,
    ProposalData,
    StatusData,
    TicketData,
)
from parsers.ticket import parse_ticket
from parsers.message import parse_message
from parsers.status import parse_status
from parsers.adr import parse_adr
from parsers.proposal import parse_proposal
from parsers.agent import parse_agent

__all__ = [
    # dataclasses
    "ParseError",
    "TicketData",
    "MessageData",
    "StatusData",
    "AdrData",
    "ProposalData",
    "AgentData",
    # parsers
    "parse_ticket",
    "parse_message",
    "parse_status",
    "parse_adr",
    "parse_proposal",
    "parse_agent",
]
