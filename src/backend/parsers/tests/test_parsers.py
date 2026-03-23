"""
Unit tests for all markdown parsers.

Each test creates a temporary file, runs the parser, and asserts on the result.
Malformed input tests verify that ParseError is returned (never raised).
"""
from __future__ import annotations

import os
import textwrap
from datetime import datetime
from pathlib import Path

import pytest

from parsers import (
    AgentData,
    AdrData,
    MessageData,
    ParseError,
    ProposalData,
    StatusData,
    TicketData,
    parse_agent,
    parse_adr,
    parse_message,
    parse_proposal,
    parse_status,
    parse_ticket,
)
from parsers.base import _to_bool, _to_list, _to_str


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def write_tmp(tmp_path: Path, filename: str, content: str) -> Path:
    p = tmp_path / filename
    p.write_text(textwrap.dedent(content), encoding="utf-8")
    return p


# ---------------------------------------------------------------------------
# _to_bool helper
# ---------------------------------------------------------------------------

class TestToBool:
    def test_returns_true_for_bool_true(self):
        assert _to_bool(True) is True

    def test_returns_false_for_bool_false(self):
        assert _to_bool(False) is False

    def test_coerces_string_true(self):
        assert _to_bool("true") is True

    def test_coerces_string_yes(self):
        assert _to_bool("yes") is True

    def test_coerces_string_1(self):
        assert _to_bool("1") is True

    def test_coerces_string_false(self):
        assert _to_bool("false") is False

    def test_none_returns_default_false(self):
        assert _to_bool(None) is False

    def test_none_returns_custom_default(self):
        assert _to_bool(None, default=True) is True


# ---------------------------------------------------------------------------
# _to_list helper
# ---------------------------------------------------------------------------

class TestToList:
    def test_none_returns_empty_list(self):
        assert _to_list(None) == []

    def test_list_passthrough(self):
        assert _to_list(["a", "b"]) == ["a", "b"]

    def test_single_string_returns_single_item_list(self):
        assert _to_list("only") == ["only"]

    def test_comma_separated_string_split(self):
        result = _to_list("TICKET-001, TICKET-002")
        assert result == ["TICKET-001", "TICKET-002"]

    def test_empty_string_returns_empty_list(self):
        assert _to_list("") == []

    def test_list_items_coerced_to_str(self):
        assert _to_list([1, 2]) == ["1", "2"]


# ---------------------------------------------------------------------------
# _to_str helper
# ---------------------------------------------------------------------------

class TestToStr:
    def test_none_returns_default(self):
        assert _to_str(None) is None

    def test_none_returns_custom_default(self):
        assert _to_str(None, default="fallback") == "fallback"

    def test_strips_whitespace(self):
        assert _to_str("  hello  ") == "hello"

    def test_blank_string_returns_default(self):
        assert _to_str("   ", default="x") == "x"

    def test_int_coerced_to_str(self):
        assert _to_str(42) == "42"


# ---------------------------------------------------------------------------
# parse_ticket
# ---------------------------------------------------------------------------

class TestParseTicket:
    def test_parses_valid_ticket_all_fields(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-007.md", """\
            ---
            id: TICKET-007
            title: My Ticket
            status: in_progress
            blocked: true
            priority: high
            assigned_to: be-silas
            created_by: pm-ada
            depends_on:
              - TICKET-001
              - TICKET-002
            ---

            Body text here.
        """)
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.id == "TICKET-007"
        assert result.title == "My Ticket"
        assert result.status == "in_progress"
        assert result.blocked is True
        assert result.priority == "high"
        assert result.assigned_to == "be-silas"
        assert result.created_by == "pm-ada"
        assert result.depends_on == ["TICKET-001", "TICKET-002"]

    def test_missing_optional_fields_use_defaults(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-008.md", """\
            ---
            title: Minimal Ticket
            ---
        """)
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.id == "TICKET-008"   # falls back to stem
        assert result.status == "backlog"
        assert result.priority == "medium"
        assert result.blocked is False
        assert result.assigned_to is None
        assert result.depends_on == []

    def test_empty_frontmatter_uses_all_defaults(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-009.md", """\
            ---
            ---
        """)
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.status == "backlog"
        assert result.priority == "medium"

    def test_no_frontmatter_uses_all_defaults(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-010.md", "Just plain text, no frontmatter.")
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.status == "backlog"

    def test_broken_yaml_returns_parse_error(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-bad.md", """\
            ---
            id: [unclosed bracket
            title: Oops
            ---
        """)
        result = parse_ticket(f)
        assert isinstance(result, ParseError)
        assert "TICKET-bad" in result.file_path
        assert result.error_message  # non-empty

    def test_blocked_as_string_true(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-011.md", """\
            ---
            title: Stringy Bool
            blocked: "true"
            ---
        """)
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.blocked is True

    def test_depends_on_single_string_becomes_list(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-012.md", """\
            ---
            title: Single Dep
            depends_on: TICKET-001
            ---
        """)
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.depends_on == ["TICKET-001"]

    def test_file_path_stored_on_result(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-013.md", "---\ntitle: Path Test\n---\n")
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.file_path == str(f)


# ---------------------------------------------------------------------------
# parse_message
# ---------------------------------------------------------------------------

class TestParseMessage:
    def test_parses_valid_message_all_fields(self, tmp_path):
        f = write_tmp(tmp_path, "001-be-silas-to-pm-ada.md", """\
            ---
            from: be-silas
            to: pm-ada
            ticket: TICKET-006
            type: handoff
            requires_response: false
            ---

            Work is done.
        """)
        result = parse_message(f)
        assert isinstance(result, MessageData)
        assert result.from_agent == "be-silas"
        assert result.to == "pm-ada"
        assert result.ticket == "TICKET-006"
        assert result.type == "handoff"
        assert result.requires_response is False
        assert "Work is done." in result.body

    def test_missing_optional_fields_use_defaults(self, tmp_path):
        f = write_tmp(tmp_path, "002-minimal.md", """\
            ---
            from: agent-x
            to: pm-ada
            ---
        """)
        result = parse_message(f)
        assert isinstance(result, MessageData)
        assert result.type == "handoff"
        assert result.requires_response is False
        assert result.ticket is None

    def test_timestamp_inferred_from_mtime(self, tmp_path):
        f = write_tmp(tmp_path, "003-ts.md", "---\nfrom: a\nto: b\n---\n")
        result = parse_message(f)
        assert isinstance(result, MessageData)
        assert isinstance(result.timestamp, datetime)

    def test_requires_response_true(self, tmp_path):
        f = write_tmp(tmp_path, "004-q.md", """\
            ---
            from: be-silas
            to: pm-ada
            type: question
            requires_response: true
            ---
        """)
        result = parse_message(f)
        assert isinstance(result, MessageData)
        assert result.requires_response is True

    def test_broken_yaml_returns_parse_error(self, tmp_path):
        f = write_tmp(tmp_path, "005-bad.md", """\
            ---
            from: {broken
            ---
        """)
        result = parse_message(f)
        assert isinstance(result, ParseError)

    def test_body_stripped_of_leading_trailing_whitespace(self, tmp_path):
        f = write_tmp(tmp_path, "006-body.md", """\
            ---
            from: a
            to: b
            ---


            Hello world.

        """)
        result = parse_message(f)
        assert isinstance(result, MessageData)
        assert result.body == "Hello world."


# ---------------------------------------------------------------------------
# parse_status
# ---------------------------------------------------------------------------

class TestParseStatus:
    def test_parses_valid_status_all_fields(self, tmp_path):
        f = write_tmp(tmp_path, "be-silas-status.md", """\
            ---
            agent: be-silas
            status: working
            ticket: TICKET-006
            started_at: "2026-03-22T10:00:00"
            updated_at: "2026-03-22T11:00:00"
            ---
        """)
        result = parse_status(f)
        assert isinstance(result, StatusData)
        assert result.agent == "be-silas"
        assert result.status == "working"
        assert result.ticket == "TICKET-006"
        assert result.started_at == "2026-03-22T10:00:00"
        assert result.updated_at == "2026-03-22T11:00:00"

    def test_ticket_optional_returns_none(self, tmp_path):
        f = write_tmp(tmp_path, "minimal-status.md", """\
            ---
            agent: pm-ada
            status: idle
            ---
        """)
        result = parse_status(f)
        assert isinstance(result, StatusData)
        assert result.ticket is None
        assert result.started_at is None

    def test_broken_yaml_returns_parse_error(self, tmp_path):
        f = write_tmp(tmp_path, "bad-status.md", """\
            ---
            agent: [broken
            ---
        """)
        result = parse_status(f)
        assert isinstance(result, ParseError)

    def test_empty_frontmatter_returns_status_data_with_empty_strings(self, tmp_path):
        f = write_tmp(tmp_path, "empty-status.md", "---\n---\n")
        result = parse_status(f)
        assert isinstance(result, StatusData)
        assert result.agent == ""
        assert result.status == ""


# ---------------------------------------------------------------------------
# parse_adr
# ---------------------------------------------------------------------------

class TestParseAdr:
    def test_parses_adr_with_yaml_frontmatter(self, tmp_path):
        f = write_tmp(tmp_path, "ADR-010.md", """\
            ---
            title: Use Redis for Caching
            status: accepted
            date: "2026-03-22"
            ticket: TICKET-005
            ---

            ## Context

            We need caching.
        """)
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.id == "ADR-010"
        assert result.title == "Use Redis for Caching"
        assert result.status == "accepted"
        assert result.date == "2026-03-22"
        assert result.ticket == "TICKET-005"
        assert "We need caching." in result.body

    def test_id_always_from_filename_stem(self, tmp_path):
        f = write_tmp(tmp_path, "ADR-099.md", """\
            ---
            title: Some Decision
            ---
        """)
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.id == "ADR-099"

    def test_ticket_field_absent_returns_none(self, tmp_path):
        f = write_tmp(tmp_path, "ADR-011.md", """\
            ---
            title: No Ticket Decision
            status: accepted
            ---
        """)
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.ticket is None

    def test_parses_adr_with_bold_header_format(self, tmp_path):
        """ADRs in this project use bold-header metadata, not YAML frontmatter."""
        f = write_tmp(tmp_path, "ADR-001.md", """\
            # ADR-001 — SQLite as Read Projection

            **date:** 2026-03-22
            **status:** accepted

            ## Context

            The reasoning here.
        """)
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.id == "ADR-001"
        assert result.status == "accepted"
        assert result.date == "2026-03-22"
        assert result.title == "SQLite as Read Projection"

    def test_default_status_is_proposed(self, tmp_path):
        f = write_tmp(tmp_path, "ADR-012.md", "---\ntitle: Draft\n---\n")
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.status == "proposed"

    def test_broken_yaml_returns_parse_error(self, tmp_path):
        f = write_tmp(tmp_path, "ADR-bad.md", "---\ntitle: [broken\n---\n")
        result = parse_adr(f)
        assert isinstance(result, ParseError)

    def test_body_contains_markdown_below_frontmatter(self, tmp_path):
        f = write_tmp(tmp_path, "ADR-013.md", """\
            ---
            title: With Body
            ---

            ## Decision

            We decided something.
        """)
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert "We decided something." in result.body


# ---------------------------------------------------------------------------
# parse_proposal
# ---------------------------------------------------------------------------

class TestParseProposal:
    def test_parses_valid_proposal_all_fields(self, tmp_path):
        f = write_tmp(tmp_path, "PROP-001.md", """\
            ---
            date: "2026-03-22"
            type: process
            affects:
              - pm-ada
              - be-silas
            requires_human: true
            ---

            This is the proposal body.
        """)
        result = parse_proposal(f)
        assert isinstance(result, ProposalData)
        assert result.id == "PROP-001"
        assert result.date == "2026-03-22"
        assert result.type == "process"
        assert result.affects == ["pm-ada", "be-silas"]
        assert result.requires_human is True
        assert "This is the proposal body." in result.body

    def test_id_from_filename_stem(self, tmp_path):
        f = write_tmp(tmp_path, "PROP-042.md", "---\ndate: '2026-01-01'\n---\n")
        result = parse_proposal(f)
        assert isinstance(result, ProposalData)
        assert result.id == "PROP-042"

    def test_missing_optional_fields_use_defaults(self, tmp_path):
        f = write_tmp(tmp_path, "PROP-002.md", "---\n---\n")
        result = parse_proposal(f)
        assert isinstance(result, ProposalData)
        assert result.date is None
        assert result.type is None
        assert result.affects == []
        assert result.requires_human is False

    def test_broken_yaml_returns_parse_error(self, tmp_path):
        f = write_tmp(tmp_path, "PROP-bad.md", "---\naffects: [broken\n---\n")
        result = parse_proposal(f)
        assert isinstance(result, ParseError)

    def test_body_stripped(self, tmp_path):
        f = write_tmp(tmp_path, "PROP-003.md", """\
            ---
            date: "2026-03-22"
            ---


            Hello proposal.

        """)
        result = parse_proposal(f)
        assert isinstance(result, ProposalData)
        assert result.body == "Hello proposal."


# ---------------------------------------------------------------------------
# parse_agent
# ---------------------------------------------------------------------------

class TestParseAgent:
    def test_parses_valid_agent_all_fields(self, tmp_path):
        f = write_tmp(tmp_path, "be-silas.md", """\
            ---
            name: be-silas
            description: Backend developer.
            tools: Read, Write, Edit, Bash
            model: sonnet
            memory: project
            ---

            Agent body text.
        """)
        result = parse_agent(f)
        assert isinstance(result, AgentData)
        assert result.name == "be-silas"
        assert result.description == "Backend developer."
        assert result.model == "sonnet"

    def test_name_defaults_to_filename_stem(self, tmp_path):
        f = write_tmp(tmp_path, "arch-leo.md", "---\nmodel: opus\n---\n")
        result = parse_agent(f)
        assert isinstance(result, AgentData)
        assert result.name == "arch-leo"

    def test_missing_model_and_description_return_none(self, tmp_path):
        f = write_tmp(tmp_path, "minimal-agent.md", "---\nname: minimal\n---\n")
        result = parse_agent(f)
        assert isinstance(result, AgentData)
        assert result.model is None
        assert result.description is None

    def test_broken_yaml_returns_parse_error(self, tmp_path):
        f = write_tmp(tmp_path, "broken-agent.md", "---\nname: {broken\n---\n")
        result = parse_agent(f)
        assert isinstance(result, ParseError)

    def test_no_frontmatter_uses_defaults(self, tmp_path):
        f = write_tmp(tmp_path, "no-fm-agent.md", "Just body text.")
        result = parse_agent(f)
        assert isinstance(result, AgentData)
        assert result.name == "no-fm-agent"

    def test_file_path_stored_on_result(self, tmp_path):
        f = write_tmp(tmp_path, "path-agent.md", "---\nname: path-agent\n---\n")
        result = parse_agent(f)
        assert isinstance(result, AgentData)
        assert result.file_path == str(f)


# ---------------------------------------------------------------------------
# ParseError properties
# ---------------------------------------------------------------------------

class TestParseError:
    def test_parse_error_has_file_path_and_message(self, tmp_path):
        f = write_tmp(tmp_path, "TICKET-broken.md", "---\nid: [bad\n---\n")
        result = parse_ticket(f)
        assert isinstance(result, ParseError)
        assert result.file_path == str(f)
        assert len(result.error_message) > 0

    def test_nonexistent_file_returns_parse_error(self, tmp_path):
        ghost = tmp_path / "ghost.md"
        result = parse_ticket(ghost)
        assert isinstance(result, ParseError)
        assert "ghost.md" in result.file_path


# ---------------------------------------------------------------------------
# Import smoke test — all public symbols available from parsers package
# ---------------------------------------------------------------------------

class TestPackageImports:
    def test_all_parse_functions_importable(self):
        from parsers import (
            parse_agent,
            parse_adr,
            parse_message,
            parse_proposal,
            parse_status,
            parse_ticket,
        )
        assert callable(parse_ticket)
        assert callable(parse_message)
        assert callable(parse_status)
        assert callable(parse_adr)
        assert callable(parse_proposal)
        assert callable(parse_agent)

    def test_all_dataclasses_importable(self):
        from parsers import (
            AgentData,
            AdrData,
            MessageData,
            ParseError,
            ProposalData,
            StatusData,
            TicketData,
        )
        for cls in (ParseError, TicketData, MessageData, StatusData,
                    AdrData, ProposalData, AgentData):
            assert cls is not None
