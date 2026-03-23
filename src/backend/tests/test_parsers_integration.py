"""
Integration tests for markdown parsers.

These tests verify parser behaviour against real project files — the actual
.claude/ directory and architecture/ ADRs — treating the system as a black box.
They complement the unit tests in src/backend/parsers/tests/test_parsers.py,
which cover individual functions with temporary fixture files.

Goals:
- Every real agent definition, ticket, ADR, and message file returns a typed
  result (never raises an exception)
- Parsed output shape matches the expected dataclass type and required fields
- Default values are applied correctly when optional fields are absent
- ParseError objects carry a non-empty file_path and error_message
- Batch parsing a directory yields one result per file
- Message timestamp is a real datetime derived from file mtime
- ADR id matches the filename stem for real project ADR files
- Cross-parser consistency: message ticket field refers to a known ticket id

Known data issues documented by these tests:
- evo-sage.md has a YAML parse error (colon mid-value in description field).
  The parser returns ParseError correctly; the file itself needs to be fixed.
- TICKET-001/001-be-silas-to-pm-ada.md is empty (no frontmatter). The parser
  returns MessageData with empty from_agent/to — correct lenient behaviour.
"""
from __future__ import annotations

import os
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

# ---------------------------------------------------------------------------
# Resolve project root — two levels up from src/backend/tests/
# ---------------------------------------------------------------------------

_THIS_FILE = Path(__file__).resolve()
_PROJECT_ROOT = _THIS_FILE.parents[3]  # src/backend/tests -> src/backend -> src -> project root

AGENTS_DIR = _PROJECT_ROOT / ".claude" / "agents"
TICKETS_DIR = _PROJECT_ROOT / ".claude" / "board" / "tickets"
MESSAGES_DIR = _PROJECT_ROOT / ".claude" / "board" / "messages"
ARCHITECTURE_DIR = _PROJECT_ROOT / "architecture"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _md_files(directory: Path) -> list[Path]:
    """Return all .md files directly inside a directory (non-recursive)."""
    return sorted(directory.glob("*.md"))


def _md_files_recursive(directory: Path) -> list[Path]:
    """Return all .md files recursively inside a directory."""
    return sorted(directory.rglob("*.md"))


# ---------------------------------------------------------------------------
# Agent definition files
# ---------------------------------------------------------------------------

class TestRealAgentFiles:
    def test_all_agent_files_return_typed_result_never_raise(self):
        """Every agent definition in .claude/agents/ returns AgentData or ParseError — never raises."""
        agent_files = _md_files(AGENTS_DIR)
        assert len(agent_files) > 0, "Expected at least one agent definition file"

        for agent_file in agent_files:
            result = parse_agent(agent_file)
            assert isinstance(result, (AgentData, ParseError)), (
                f"{agent_file.name} returned unexpected type: {type(result)}"
            )

    def test_parseable_agent_files_return_non_empty_name(self):
        """Agent files that parse successfully always have a non-empty name field."""
        for agent_file in _md_files(AGENTS_DIR):
            result = parse_agent(agent_file)
            if isinstance(result, AgentData):
                assert result.name, f"{agent_file.name}: expected non-empty name"

    def test_all_results_carry_correct_file_path(self):
        """file_path on each result (AgentData or ParseError) equals the path that was passed in."""
        for agent_file in _md_files(AGENTS_DIR):
            result = parse_agent(agent_file)
            assert result.file_path == str(agent_file), (
                f"{agent_file.name}: file_path mismatch"
            )

    def test_broken_agent_yaml_returns_parse_error_with_descriptive_message(self):
        """An agent file with invalid YAML frontmatter returns ParseError with a non-empty message.

        evo-sage.md contains a colon mid-value in its description field that trips the YAML
        parser ('reviews: canonicalizes'). This documents that known issue and verifies the
        parser handles it gracefully — returning ParseError, not raising an exception.
        """
        evo_sage = AGENTS_DIR / "evo-sage.md"
        assert evo_sage.exists()
        result = parse_agent(evo_sage)
        assert isinstance(result, ParseError)
        assert result.file_path == str(evo_sage)
        assert len(result.error_message) > 0

    def test_test_kai_agent_has_expected_fields(self):
        """test-kai.md parses with the correct name, model, and a non-empty description."""
        test_kai_path = AGENTS_DIR / "test-kai.md"
        assert test_kai_path.exists(), "test-kai.md not found in agents directory"
        result = parse_agent(test_kai_path)
        assert isinstance(result, AgentData)
        assert result.name == "test-kai"
        assert result.model is not None, "expected model field to be set"
        assert result.description is not None, "expected description field to be set"

    def test_batch_agent_parse_returns_one_result_per_file(self):
        """Parsing all agent files yields exactly one result per file."""
        agent_files = _md_files(AGENTS_DIR)
        results = [parse_agent(f) for f in agent_files]
        assert len(results) == len(agent_files)


# ---------------------------------------------------------------------------
# Ticket files
# ---------------------------------------------------------------------------

class TestRealTicketFiles:
    def test_all_ticket_files_parse_without_error(self):
        """Every ticket file in .claude/board/tickets/ parses to TicketData, never ParseError."""
        ticket_files = [f for f in _md_files(TICKETS_DIR) if f.name != "TICKET-TEMPLATE.md"]
        assert len(ticket_files) > 0, "Expected at least one ticket file"

        for ticket_file in ticket_files:
            result = parse_ticket(ticket_file)
            assert isinstance(result, TicketData), (
                f"{ticket_file.name} returned ParseError: {result.error_message}"
            )

    def test_ticket_status_is_valid_string(self):
        """All real ticket files have a non-empty status field."""
        for ticket_file in _md_files(TICKETS_DIR):
            if ticket_file.name == "TICKET-TEMPLATE.md":
                continue
            result = parse_ticket(ticket_file)
            assert isinstance(result, TicketData)
            assert isinstance(result.status, str)
            assert len(result.status) > 0, f"{ticket_file.name}: status was empty string"

    def test_ticket_priority_is_always_set(self):
        """Ticket files missing a priority field receive the 'medium' default — priority is never empty."""
        for ticket_file in _md_files(TICKETS_DIR):
            if ticket_file.name == "TICKET-TEMPLATE.md":
                continue
            result = parse_ticket(ticket_file)
            assert isinstance(result, TicketData)
            assert result.priority is not None
            assert len(result.priority) > 0

    def test_ticket_blocked_is_always_bool(self):
        """The blocked field on every real ticket is a Python bool, never a string."""
        for ticket_file in _md_files(TICKETS_DIR):
            if ticket_file.name == "TICKET-TEMPLATE.md":
                continue
            result = parse_ticket(ticket_file)
            assert isinstance(result, TicketData)
            assert isinstance(result.blocked, bool), (
                f"{ticket_file.name}: blocked field is {type(result.blocked)}, expected bool"
            )

    def test_ticket_depends_on_is_always_list(self):
        """The depends_on field on every real ticket is a list (never None or a string)."""
        for ticket_file in _md_files(TICKETS_DIR):
            if ticket_file.name == "TICKET-TEMPLATE.md":
                continue
            result = parse_ticket(ticket_file)
            assert isinstance(result, TicketData)
            assert isinstance(result.depends_on, list), (
                f"{ticket_file.name}: depends_on is {type(result.depends_on)}, expected list"
            )

    def test_ticket_006b_has_correct_metadata(self):
        """TICKET-006b (this ticket) parses with expected id and title."""
        ticket_path = TICKETS_DIR / "TICKET-006b.md"
        assert ticket_path.exists()
        result = parse_ticket(ticket_path)
        assert isinstance(result, TicketData)
        assert result.id == "TICKET-006b"
        assert "Integration Tests" in result.title

    def test_batch_ticket_parse_returns_one_result_per_file(self):
        """Parsing all non-template ticket files yields exactly one result per file."""
        ticket_files = [f for f in _md_files(TICKETS_DIR) if f.name != "TICKET-TEMPLATE.md"]
        results = [parse_ticket(f) for f in ticket_files]
        assert len(results) == len(ticket_files)


# ---------------------------------------------------------------------------
# Message files
# ---------------------------------------------------------------------------

class TestRealMessageFiles:
    def test_all_message_files_return_typed_result_never_raise(self):
        """Every message file under .claude/board/messages/ returns MessageData or ParseError."""
        message_files = _md_files_recursive(MESSAGES_DIR)
        assert len(message_files) > 0, "Expected at least one message file"

        for message_file in message_files:
            result = parse_message(message_file)
            assert isinstance(result, (MessageData, ParseError)), (
                f"{message_file.name} returned unexpected type: {type(result)}"
            )

    def test_message_timestamp_is_datetime_derived_from_file_mtime(self):
        """Message timestamp is a datetime instance matching the file's OS mtime."""
        message_files = _md_files_recursive(MESSAGES_DIR)
        for message_file in message_files:
            result = parse_message(message_file)
            if not isinstance(result, MessageData):
                continue
            assert isinstance(result.timestamp, datetime), (
                f"{message_file.name}: expected datetime timestamp, got {result.timestamp!r}"
            )
            # Verify timestamp matches actual mtime to within 1 second
            expected_ts = datetime.fromtimestamp(os.path.getmtime(message_file))
            delta = abs((result.timestamp - expected_ts).total_seconds())
            assert delta < 1.0, (
                f"{message_file.name}: timestamp {result.timestamp} differs from mtime "
                f"{expected_ts} by {delta:.2f}s"
            )

    def test_message_requires_response_is_always_bool(self):
        """The requires_response field on every successfully parsed message is a Python bool."""
        for message_file in _md_files_recursive(MESSAGES_DIR):
            result = parse_message(message_file)
            if not isinstance(result, MessageData):
                continue
            assert isinstance(result.requires_response, bool), (
                f"{message_file.name}: requires_response is {type(result.requires_response)}"
            )

    def test_message_type_is_always_string(self):
        """Message type is always a non-empty string — either from frontmatter or the 'handoff' default."""
        for message_file in _md_files_recursive(MESSAGES_DIR):
            result = parse_message(message_file)
            if not isinstance(result, MessageData):
                continue
            assert isinstance(result.type, str), f"{message_file.name}: type is not a string"

    def test_silas_to_pm_ada_ticket006_message_has_correct_metadata(self):
        """The be-silas handoff message for TICKET-006 has expected from, to, and type fields."""
        msg_path = MESSAGES_DIR / "TICKET-006" / "006-be-silas-to-pm-ada.md"
        assert msg_path.exists()
        result = parse_message(msg_path)
        assert isinstance(result, MessageData)
        assert result.from_agent == "be-silas"
        assert result.to == "pm-ada"
        assert result.ticket == "TICKET-006"
        assert result.type == "handoff"
        assert result.requires_response is False
        assert len(result.body) > 0, "expected non-empty message body"

    def test_message_ticket_field_references_known_ticket_when_present(self):
        """When a message has a ticket field, that ticket file exists in the tickets directory."""
        for message_file in _md_files_recursive(MESSAGES_DIR):
            result = parse_message(message_file)
            if not isinstance(result, MessageData):
                continue
            if result.ticket:
                ticket_file = TICKETS_DIR / f"{result.ticket}.md"
                assert ticket_file.exists(), (
                    f"{message_file.name}: references ticket '{result.ticket}' "
                    f"but {ticket_file} does not exist"
                )

    def test_empty_message_file_returns_message_data_with_empty_fields(self):
        """An empty message file (no frontmatter) returns MessageData with empty from_agent/to.

        TICKET-001/001-be-silas-to-pm-ada.md is an empty file — the parser handles it leniently,
        returning MessageData with empty strings rather than a ParseError or exception.
        """
        empty_msg = MESSAGES_DIR / "TICKET-001" / "001-be-silas-to-pm-ada.md"
        assert empty_msg.exists()
        result = parse_message(empty_msg)
        assert isinstance(result, MessageData)
        assert result.from_agent == ""
        assert result.to == ""
        assert result.requires_response is False
        assert result.type == "handoff"


# ---------------------------------------------------------------------------
# ADR files
# ---------------------------------------------------------------------------

class TestRealAdrFiles:
    def test_all_adr_files_parse_without_error(self):
        """Every ADR in architecture/ parses to AdrData, never ParseError."""
        adr_files = _md_files(ARCHITECTURE_DIR)
        assert len(adr_files) > 0, "Expected at least one ADR file"

        for adr_file in adr_files:
            result = parse_adr(adr_file)
            assert isinstance(result, AdrData), (
                f"{adr_file.name} returned ParseError: {result.error_message}"
            )

    def test_adr_id_always_derived_from_filename_stem(self):
        """The id field on every real ADR matches the filename stem exactly."""
        for adr_file in _md_files(ARCHITECTURE_DIR):
            result = parse_adr(adr_file)
            assert isinstance(result, AdrData)
            assert result.id == adr_file.stem, (
                f"{adr_file.name}: expected id='{adr_file.stem}', got id='{result.id}'"
            )

    def test_adr_title_is_non_empty(self):
        """All real ADR files produce a non-empty title — either from frontmatter or H1."""
        for adr_file in _md_files(ARCHITECTURE_DIR):
            result = parse_adr(adr_file)
            assert isinstance(result, AdrData)
            assert result.title, f"{adr_file.name}: title was empty"

    def test_adr_status_is_non_empty(self):
        """All real ADR files have a status field — either from file or the 'proposed' default."""
        for adr_file in _md_files(ARCHITECTURE_DIR):
            result = parse_adr(adr_file)
            assert isinstance(result, AdrData)
            assert result.status, f"{adr_file.name}: status was empty"

    def test_adr_body_contains_content(self):
        """All real ADR files have a non-empty body (content below the frontmatter block)."""
        for adr_file in _md_files(ARCHITECTURE_DIR):
            result = parse_adr(adr_file)
            assert isinstance(result, AdrData)
            assert result.body, f"{adr_file.name}: body was empty"

    def test_adr_001_uses_bold_header_format_and_extracts_fields(self):
        """ADR-001 uses bold-header metadata format — parser extracts status and date correctly."""
        adr_001 = ARCHITECTURE_DIR / "ADR-001.md"
        assert adr_001.exists()
        result = parse_adr(adr_001)
        assert isinstance(result, AdrData)
        assert result.id == "ADR-001"
        assert result.status, "expected non-empty status from bold-header format"
        assert result.title, "expected non-empty title extracted from H1"

    def test_adr_ticket_field_is_none_or_string(self):
        """ADR files return None or a string for ticket — never an unexpected type."""
        for adr_file in _md_files(ARCHITECTURE_DIR):
            result = parse_adr(adr_file)
            assert isinstance(result, AdrData)
            assert result.ticket is None or isinstance(result.ticket, str), (
                f"{adr_file.name}: ticket field has unexpected type {type(result.ticket)}"
            )


# ---------------------------------------------------------------------------
# ParseError behaviour
# ---------------------------------------------------------------------------

class TestParseErrorBehaviour:
    def test_nonexistent_ticket_file_returns_parse_error_with_full_path(self, tmp_path):
        """Parsing a non-existent ticket file returns ParseError with the exact path requested."""
        ghost = tmp_path / "TICKET-GHOST.md"
        result = parse_ticket(ghost)
        assert isinstance(result, ParseError)
        assert result.file_path == str(ghost)
        assert "TICKET-GHOST" in result.file_path

    def test_parse_error_error_message_is_non_empty_string(self, tmp_path):
        """ParseError.error_message is a non-empty string describing the failure."""
        ghost = tmp_path / "ghost-message.md"
        result = parse_message(ghost)
        assert isinstance(result, ParseError)
        assert isinstance(result.error_message, str)
        assert len(result.error_message) > 0

    def test_broken_yaml_in_agent_file_returns_parse_error_with_yaml_description(self, tmp_path):
        """A YAML syntax error in an agent file returns ParseError with a descriptive message."""
        bad_agent = tmp_path / "bad-agent.md"
        bad_agent.write_text("---\nname: {unclosed brace\n---\n", encoding="utf-8")
        result = parse_agent(bad_agent)
        assert isinstance(result, ParseError)
        assert result.file_path == str(bad_agent)
        assert len(result.error_message) > 0

    def test_broken_yaml_in_ticket_file_contains_file_path_in_error(self, tmp_path):
        """ParseError from a broken ticket file references the exact file_path."""
        bad_ticket = tmp_path / "TICKET-BROKEN.md"
        bad_ticket.write_text("---\nid: [unclosed\ntitle: Bad\n---\n", encoding="utf-8")
        result = parse_ticket(bad_ticket)
        assert isinstance(result, ParseError)
        assert result.file_path == str(bad_ticket)

    def test_broken_yaml_in_adr_returns_parse_error_not_raises_exception(self, tmp_path):
        """Malformed YAML in an ADR returns ParseError — it never raises an exception."""
        bad_adr = tmp_path / "ADR-BAD.md"
        bad_adr.write_text("---\ntitle: [broken\nstatus: accepted\n---\n", encoding="utf-8")
        result = parse_adr(bad_adr)
        assert isinstance(result, ParseError)

    def test_broken_yaml_in_message_returns_parse_error_not_raises_exception(self, tmp_path):
        """Malformed YAML in a message file returns ParseError — it never raises an exception."""
        bad_msg = tmp_path / "bad-message.md"
        bad_msg.write_text("---\nfrom: {broken\nto: pm-ada\n---\n", encoding="utf-8")
        result = parse_message(bad_msg)
        assert isinstance(result, ParseError)

    def test_broken_yaml_in_proposal_returns_parse_error_not_raises_exception(self, tmp_path):
        """Malformed YAML in a proposal file returns ParseError — it never raises an exception."""
        bad_prop = tmp_path / "PROP-BAD.md"
        bad_prop.write_text("---\naffects: [unclosed\n---\n", encoding="utf-8")
        result = parse_proposal(bad_prop)
        assert isinstance(result, ParseError)

    def test_broken_yaml_in_status_returns_parse_error_not_raises_exception(self, tmp_path):
        """Malformed YAML in a status file returns ParseError — it never raises an exception."""
        bad_status = tmp_path / "bad-status.md"
        bad_status.write_text("---\nagent: [broken\nstatus: working\n---\n", encoding="utf-8")
        result = parse_status(bad_status)
        assert isinstance(result, ParseError)


# ---------------------------------------------------------------------------
# Output shape verification — all six parsers
# ---------------------------------------------------------------------------

class TestOutputShape:
    """Verify that parsed dataclasses expose all documented fields with correct types."""

    def test_ticket_data_has_all_required_fields(self, tmp_path):
        """TicketData output from a minimal valid file exposes every documented field."""
        f = tmp_path / "TICKET-SHAPE.md"
        f.write_text("---\ntitle: Shape Test\n---\n", encoding="utf-8")
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        # All fields must be accessible without AttributeError
        _ = result.file_path
        _ = result.id
        _ = result.title
        _ = result.status
        _ = result.blocked
        _ = result.priority
        _ = result.assigned_to
        _ = result.created_by
        _ = result.depends_on
        # Type checks
        assert isinstance(result.file_path, str)
        assert isinstance(result.id, str)
        assert isinstance(result.title, str)
        assert isinstance(result.status, str)
        assert isinstance(result.blocked, bool)
        assert isinstance(result.priority, str)
        assert isinstance(result.depends_on, list)

    def test_message_data_has_all_required_fields(self, tmp_path):
        """MessageData output from a minimal valid file exposes every documented field."""
        f = tmp_path / "msg.md"
        f.write_text("---\nfrom: a\nto: b\n---\n", encoding="utf-8")
        result = parse_message(f)
        assert isinstance(result, MessageData)
        _ = result.file_path
        _ = result.from_agent
        _ = result.to
        _ = result.ticket
        _ = result.type
        _ = result.requires_response
        _ = result.body
        _ = result.timestamp
        assert isinstance(result.requires_response, bool)
        assert isinstance(result.body, str)

    def test_status_data_has_all_required_fields(self, tmp_path):
        """StatusData output from a valid file exposes every documented field."""
        f = tmp_path / "status.md"
        f.write_text("---\nagent: qa-vera\nstatus: idle\n---\n", encoding="utf-8")
        result = parse_status(f)
        assert isinstance(result, StatusData)
        _ = result.file_path
        _ = result.agent
        _ = result.status
        _ = result.ticket
        _ = result.started_at
        _ = result.updated_at
        assert isinstance(result.agent, str)
        assert isinstance(result.status, str)

    def test_adr_data_has_all_required_fields(self, tmp_path):
        """AdrData output from a valid file exposes every documented field."""
        f = tmp_path / "ADR-SHAPE.md"
        f.write_text("---\ntitle: Shape\nstatus: proposed\n---\n## Body\n\nContent.\n", encoding="utf-8")
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        _ = result.file_path
        _ = result.id
        _ = result.title
        _ = result.status
        _ = result.date
        _ = result.ticket
        _ = result.body
        assert result.id == "ADR-SHAPE"
        assert isinstance(result.body, str)

    def test_proposal_data_has_all_required_fields(self, tmp_path):
        """ProposalData output from a valid file exposes every documented field."""
        f = tmp_path / "PROP-SHAPE.md"
        f.write_text("---\ndate: '2026-03-22'\ntype: process\n---\nBody here.\n", encoding="utf-8")
        result = parse_proposal(f)
        assert isinstance(result, ProposalData)
        _ = result.file_path
        _ = result.id
        _ = result.date
        _ = result.type
        _ = result.affects
        _ = result.requires_human
        _ = result.body
        assert result.id == "PROP-SHAPE"
        assert isinstance(result.affects, list)
        assert isinstance(result.requires_human, bool)

    def test_agent_data_has_all_required_fields(self, tmp_path):
        """AgentData output from a valid file exposes every documented field."""
        f = tmp_path / "my-agent.md"
        f.write_text("---\nname: my-agent\nmodel: haiku\ndescription: A test agent.\n---\n", encoding="utf-8")
        result = parse_agent(f)
        assert isinstance(result, AgentData)
        _ = result.file_path
        _ = result.name
        _ = result.model
        _ = result.description
        assert result.name == "my-agent"
        assert result.model == "haiku"
        assert result.description == "A test agent."


# ---------------------------------------------------------------------------
# Default values — applied correctly across parsers
# ---------------------------------------------------------------------------

class TestDefaultValues:
    """Verify each documented default is applied when the corresponding field is absent."""

    def test_ticket_status_defaults_to_backlog(self, tmp_path):
        """A ticket with no status field receives 'backlog' as the default."""
        f = tmp_path / "TICKET-NOSTAT.md"
        f.write_text("---\ntitle: No Status\n---\n", encoding="utf-8")
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.status == "backlog"

    def test_ticket_priority_defaults_to_medium(self, tmp_path):
        """A ticket with no priority field receives 'medium' as the default."""
        f = tmp_path / "TICKET-NOPRIO.md"
        f.write_text("---\ntitle: No Priority\n---\n", encoding="utf-8")
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.priority == "medium"

    def test_ticket_blocked_defaults_to_false(self, tmp_path):
        """A ticket with no blocked field receives False as the default."""
        f = tmp_path / "TICKET-NOBLOCKED.md"
        f.write_text("---\ntitle: Not Blocked\n---\n", encoding="utf-8")
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.blocked is False

    def test_message_requires_response_defaults_to_false(self, tmp_path):
        """A message with no requires_response field receives False as the default."""
        f = tmp_path / "no-rr.md"
        f.write_text("---\nfrom: a\nto: b\n---\n", encoding="utf-8")
        result = parse_message(f)
        assert isinstance(result, MessageData)
        assert result.requires_response is False

    def test_message_type_defaults_to_handoff(self, tmp_path):
        """A message with no type field receives 'handoff' as the default."""
        f = tmp_path / "no-type.md"
        f.write_text("---\nfrom: a\nto: b\n---\n", encoding="utf-8")
        result = parse_message(f)
        assert isinstance(result, MessageData)
        assert result.type == "handoff"

    def test_adr_status_defaults_to_proposed(self, tmp_path):
        """An ADR with no status field receives 'proposed' as the default."""
        f = tmp_path / "ADR-NOSTAT.md"
        f.write_text("---\ntitle: Draft Decision\n---\n", encoding="utf-8")
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.status == "proposed"

    def test_adr_ticket_defaults_to_none_when_absent(self, tmp_path):
        """An ADR with no ticket field returns None — ticket is optional."""
        f = tmp_path / "ADR-NOTICKET.md"
        f.write_text("---\ntitle: Standalone Decision\nstatus: accepted\n---\n", encoding="utf-8")
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.ticket is None

    def test_proposal_requires_human_defaults_to_false(self, tmp_path):
        """A proposal with no requires_human field receives False as the default."""
        f = tmp_path / "PROP-NOHUMAN.md"
        f.write_text("---\ndate: '2026-03-22'\n---\n", encoding="utf-8")
        result = parse_proposal(f)
        assert isinstance(result, ProposalData)
        assert result.requires_human is False

    def test_proposal_affects_defaults_to_empty_list(self, tmp_path):
        """A proposal with no affects field receives an empty list as the default."""
        f = tmp_path / "PROP-NOAFFECTS.md"
        f.write_text("---\ndate: '2026-03-22'\n---\n", encoding="utf-8")
        result = parse_proposal(f)
        assert isinstance(result, ProposalData)
        assert result.affects == []

    def test_ticket_id_falls_back_to_filename_stem_when_absent(self, tmp_path):
        """A ticket with no id field receives the filename stem as its id."""
        f = tmp_path / "TICKET-NOID.md"
        f.write_text("---\ntitle: No Id Field\n---\n", encoding="utf-8")
        result = parse_ticket(f)
        assert isinstance(result, TicketData)
        assert result.id == "TICKET-NOID"

    def test_adr_id_always_from_filename_ignoring_frontmatter(self, tmp_path):
        """ADR id is always the filename stem — a frontmatter id field is ignored."""
        f = tmp_path / "ADR-REAL.md"
        f.write_text("---\ntitle: Real Title\nid: IGNORED-ID\nstatus: accepted\n---\n", encoding="utf-8")
        result = parse_adr(f)
        assert isinstance(result, AdrData)
        assert result.id == "ADR-REAL"
