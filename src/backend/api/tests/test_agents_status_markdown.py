"""
Unit tests for the _derive_status function in api/agents.py (TICKET-035).

These tests exercise the status derivation logic directly — without HTTP or
any filesystem — by constructing TicketData instances in memory.

Priority: blocked > in_progress (running) > review > idle.
"""
from __future__ import annotations

import pytest
from parsers.models import TicketData
from api.agents import _derive_status


def _make_ticket(
    ticket_id: str,
    assigned_to: str,
    status: str = "backlog",
    blocked: bool = False,
) -> TicketData:
    """Construct a minimal TicketData for testing."""
    return TicketData(
        file_path=f"/fake/{ticket_id}.md",
        id=ticket_id,
        title=ticket_id,
        status=status,
        blocked=blocked,
        priority="medium",
        assigned_to=assigned_to,
    )


class TestDeriveStatusCoreRules:

    def test_agent_with_in_progress_ticket_returns_running(self):
        """Agent with an in_progress ticket derives status 'running'."""
        tickets = [_make_ticket("T-001", "agent-x", status="in_progress")]
        assert _derive_status("agent-x", tickets) == "running"

    def test_agent_with_review_ticket_returns_review(self):
        """Agent with a review ticket derives status 'review'."""
        tickets = [_make_ticket("T-002", "agent-x", status="review")]
        assert _derive_status("agent-x", tickets) == "review"

    def test_agent_with_blocked_ticket_returns_blocked(self):
        """Agent with a blocked ticket derives status 'blocked'."""
        tickets = [_make_ticket("T-003", "agent-x", status="backlog", blocked=True)]
        assert _derive_status("agent-x", tickets) == "blocked"

    def test_agent_with_no_ticket_returns_idle(self):
        """Agent with no assigned tickets derives status 'idle'."""
        assert _derive_status("agent-x", []) == "idle"

    def test_agent_with_backlog_non_blocked_ticket_returns_idle(self):
        """Agent with a non-blocked backlog ticket derives status 'idle'."""
        tickets = [_make_ticket("T-004", "agent-x", status="backlog", blocked=False)]
        assert _derive_status("agent-x", tickets) == "idle"

    def test_agent_with_done_ticket_returns_idle(self):
        """Agent with a done ticket derives status 'idle'."""
        tickets = [_make_ticket("T-005", "agent-x", status="done")]
        assert _derive_status("agent-x", tickets) == "idle"


class TestDeriveStatusPriority:

    def test_blocked_over_in_progress(self):
        """blocked > in_progress: when both exist, returns 'blocked'."""
        tickets = [
            _make_ticket("T-010", "agent-x", status="in_progress", blocked=False),
            _make_ticket("T-011", "agent-x", status="backlog", blocked=True),
        ]
        assert _derive_status("agent-x", tickets) == "blocked"

    def test_blocked_over_review(self):
        """blocked > review: when both exist, returns 'blocked'."""
        tickets = [
            _make_ticket("T-012", "agent-x", status="review", blocked=False),
            _make_ticket("T-013", "agent-x", status="backlog", blocked=True),
        ]
        assert _derive_status("agent-x", tickets) == "blocked"

    def test_in_progress_over_review(self):
        """in_progress > review: when both exist, returns 'running'."""
        tickets = [
            _make_ticket("T-014", "agent-x", status="in_progress", blocked=False),
            _make_ticket("T-015", "agent-x", status="review", blocked=False),
        ]
        assert _derive_status("agent-x", tickets) == "running"

    def test_all_three_blocked_wins(self):
        """blocked > in_progress > review: when all three exist, returns 'blocked'."""
        tickets = [
            _make_ticket("T-020", "agent-x", status="review"),
            _make_ticket("T-021", "agent-x", status="in_progress"),
            _make_ticket("T-022", "agent-x", status="backlog", blocked=True),
        ]
        assert _derive_status("agent-x", tickets) == "blocked"


class TestDeriveStatusIsolation:

    def test_other_agent_tickets_do_not_affect_status(self):
        """Tickets assigned to other agents do not influence the queried agent's status."""
        tickets = [
            _make_ticket("T-030", "other-agent", status="in_progress"),
        ]
        assert _derive_status("agent-x", tickets) == "idle"

    def test_mixed_agents_derive_independently(self):
        """Two agents with different ticket states derive independent statuses."""
        tickets = [
            _make_ticket("T-040", "agent-a", status="in_progress"),
            _make_ticket("T-041", "agent-b", status="review"),
        ]
        assert _derive_status("agent-a", tickets) == "running"
        assert _derive_status("agent-b", tickets) == "review"

    def test_multiple_in_progress_tickets_still_running(self):
        """Multiple in_progress tickets for same agent still yields 'running'."""
        tickets = [
            _make_ticket("T-050", "agent-x", status="in_progress"),
            _make_ticket("T-051", "agent-x", status="in_progress"),
        ]
        assert _derive_status("agent-x", tickets) == "running"

    def test_empty_ticket_list_returns_idle(self):
        """An empty ticket list always yields 'idle'."""
        assert _derive_status("any-agent", []) == "idle"
