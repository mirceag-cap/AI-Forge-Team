"""
Unit tests for all FastAPI routers after the SQLite removal (TICKET-035).

All tests use temporary directories populated with minimal markdown files.
The live .claude/ directories are never touched.

Routing tests use HTTPX AsyncClient against the real FastAPI app with
monkeypatched directory paths.
"""
from __future__ import annotations

from pathlib import Path
from typing import AsyncGenerator

import pytest
from httpx import AsyncClient, ASGITransport
from main import app
import api.agents as agents_module
import api.tickets as tickets_module
import api.messages as messages_module
import api.adrs as adrs_module
import api.process as process_module
import api.overview as overview_module
import api.errors as errors_module


# ---------------------------------------------------------------------------
# Helpers — write minimal markdown files
# ---------------------------------------------------------------------------

def write_agent(dir: Path, agent_id: str, name: str, model: str = "sonnet") -> Path:
    """Write a minimal agent definition file."""
    f = dir / f"{agent_id}.md"
    f.write_text(
        f"---\nname: {name}\nmodel: {model}\ndescription: Test agent {agent_id}\n---\n",
        encoding="utf-8",
    )
    return f


def write_ticket(
    dir: Path,
    ticket_id: str,
    title: str,
    status: str = "backlog",
    blocked: bool = False,
    assigned_to: str = "",
    priority: str = "medium",
) -> Path:
    """Write a minimal ticket file."""
    f = dir / f"{ticket_id}.md"
    blocked_str = "true" if blocked else "false"
    assigned_line = f"assigned_to: {assigned_to}" if assigned_to else "assigned_to:"
    f.write_text(
        f"---\n"
        f"id: {ticket_id}\n"
        f"title: {title}\n"
        f"status: {status}\n"
        f"blocked: {blocked_str}\n"
        f"priority: {priority}\n"
        f"{assigned_line}\n"
        f"---\n",
        encoding="utf-8",
    )
    return f


def write_message(
    dir: Path,
    filename: str,
    from_agent: str,
    to: str,
    ticket: str = "",
    msg_type: str = "handoff",
    requires_response: bool = False,
    body: str = "Message body.",
) -> Path:
    """Write a minimal message file into dir."""
    dir.mkdir(parents=True, exist_ok=True)
    f = dir / filename
    ticket_line = f"ticket: {ticket}" if ticket else "ticket:"
    rr = "true" if requires_response else "false"
    f.write_text(
        f"---\n"
        f"from: {from_agent}\n"
        f"to: {to}\n"
        f"{ticket_line}\n"
        f"type: {msg_type}\n"
        f"requires_response: {rr}\n"
        f"---\n"
        f"{body}\n",
        encoding="utf-8",
    )
    return f


def write_adr(
    dir: Path,
    adr_id: str,
    title: str,
    status: str = "accepted",
    date: str = "2026-03-22",
    ticket: str = "",
) -> Path:
    """Write a minimal ADR file."""
    f = dir / f"{adr_id}.md"
    ticket_line = f"ticket: {ticket}" if ticket else "ticket:"
    f.write_text(
        f"---\n"
        f"title: {title}\n"
        f"status: {status}\n"
        f"date: {date}\n"
        f"{ticket_line}\n"
        f"---\n"
        f"# {adr_id} — {title}\n",
        encoding="utf-8",
    )
    return f


def write_proposal(
    dir: Path,
    prop_id: str,
    prop_type: str = "workflow_gate",
    requires_human: bool = False,
    date: str = "2026-03-22",
    reviewed_at: str = "",
) -> Path:
    """Write a minimal proposal file."""
    f = dir / f"{prop_id}.md"
    rh = "true" if requires_human else "false"
    reviewed_line = f"reviewed_at: {reviewed_at}" if reviewed_at else ""
    f.write_text(
        f"---\n"
        f"type: {prop_type}\n"
        f"requires_human: {rh}\n"
        f"date: {date}\n"
        f"{reviewed_line}\n"
        f"---\n"
        f"Proposal body.\n",
        encoding="utf-8",
    )
    return f


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture()
def tmp_dirs(tmp_path: Path) -> dict[str, Path]:
    """Create all needed temp subdirectories and return a dict of them."""
    dirs = {
        "agents": tmp_path / "agents",
        "tickets": tmp_path / "tickets",
        "messages": tmp_path / "messages",
        "adrs": tmp_path / "adrs",
        "proposals": tmp_path / "proposals",
    }
    for d in dirs.values():
        d.mkdir()
    return dirs


@pytest.fixture()
def patched_dirs(tmp_dirs: dict[str, Path], monkeypatch: pytest.MonkeyPatch) -> dict[str, Path]:
    """Monkeypatch all module-level directory getters to use tmp dirs."""
    monkeypatch.setattr(agents_module, "_AGENTS_DIR", tmp_dirs["agents"])
    monkeypatch.setattr(agents_module, "_TICKETS_DIR", tmp_dirs["tickets"])
    monkeypatch.setattr(tickets_module, "_TICKETS_DIR", tmp_dirs["tickets"])
    monkeypatch.setattr(tickets_module, "_MESSAGES_DIR", tmp_dirs["messages"])
    monkeypatch.setattr(tickets_module, "_ADRS_DIR", tmp_dirs["adrs"])
    monkeypatch.setattr(messages_module, "_MESSAGES_DIR", tmp_dirs["messages"])
    monkeypatch.setattr(messages_module, "_AGENTS_DIR", tmp_dirs["agents"])
    monkeypatch.setattr(adrs_module, "_ADRS_DIR", tmp_dirs["adrs"])
    monkeypatch.setattr(adrs_module, "_TICKETS_DIR", tmp_dirs["tickets"])
    monkeypatch.setattr(process_module, "_PROPOSALS_DIR", tmp_dirs["proposals"])
    monkeypatch.setattr(overview_module, "_AGENTS_DIR", tmp_dirs["agents"])
    monkeypatch.setattr(overview_module, "_TICKETS_DIR", tmp_dirs["tickets"])
    monkeypatch.setattr(overview_module, "_MESSAGES_DIR", tmp_dirs["messages"])
    monkeypatch.setattr(overview_module, "_PROPOSALS_DIR", tmp_dirs["proposals"])
    monkeypatch.setattr(errors_module, "_PROJECT_ROOT", tmp_dirs["agents"].parent)
    return tmp_dirs


@pytest.fixture()
async def client(patched_dirs: dict[str, Path]) -> AsyncGenerator[AsyncClient, None]:
    """Return an httpx AsyncClient backed by the FastAPI app with patched dirs."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac


# ---------------------------------------------------------------------------
# GET /api/agents
# ---------------------------------------------------------------------------

class TestGetAgents:

    async def test_returns_200_with_data_envelope(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/agents returns HTTP 200 with a {data, error} envelope."""
        response = await client.get("/api/agents")
        assert response.status_code == 200
        body = response.json()
        assert "data" in body
        assert body["error"] is None

    async def test_returns_empty_list_when_no_agents(self, client: AsyncClient):
        """GET /api/agents returns empty list when agents directory is empty."""
        response = await client.get("/api/agents")
        assert response.json()["data"] == []

    async def test_returns_all_parsed_agents(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/agents returns one entry per agent markdown file."""
        write_agent(patched_dirs["agents"], "be-silas", "be-silas")
        write_agent(patched_dirs["agents"], "pm-ada", "pm-ada", model="opus")

        response = await client.get("/api/agents")
        agents = response.json()["data"]
        assert len(agents) == 2

    async def test_agents_have_required_fields(self, client: AsyncClient, patched_dirs: dict):
        """Every agent has id, name, model, description, status."""
        write_agent(patched_dirs["agents"], "test-agent", "Test Agent")

        response = await client.get("/api/agents")
        agent = response.json()["data"][0]
        for field in ("id", "name", "model", "description", "status"):
            assert field in agent, f"missing field '{field}'"

    async def test_agent_id_is_filename_stem(self, client: AsyncClient, patched_dirs: dict):
        """Agent id is derived from the filename stem, not frontmatter."""
        write_agent(patched_dirs["agents"], "arch-leo", "arch-leo")

        response = await client.get("/api/agents")
        assert response.json()["data"][0]["id"] == "arch-leo"

    async def test_idle_agent_has_no_assigned_ticket(self, client: AsyncClient, patched_dirs: dict):
        """Agent with no assigned ticket gets status 'idle'."""
        write_agent(patched_dirs["agents"], "idle-agent", "idle-agent")

        response = await client.get("/api/agents")
        agent = response.json()["data"][0]
        assert agent["status"] == "idle"

    async def test_agent_with_in_progress_ticket_returns_running(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Agent assigned an in_progress ticket gets status 'running'."""
        write_agent(patched_dirs["agents"], "run-agent", "run-agent")
        write_ticket(
            patched_dirs["tickets"], "TICKET-001", "Work",
            status="in_progress", assigned_to="run-agent"
        )

        response = await client.get("/api/agents")
        agents = response.json()["data"]
        assert agents[0]["status"] == "running"

    async def test_agent_with_review_ticket_returns_review(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Agent assigned a review ticket gets status 'review'."""
        write_agent(patched_dirs["agents"], "rev-agent", "rev-agent")
        write_ticket(
            patched_dirs["tickets"], "TICKET-002", "Review Work",
            status="review", assigned_to="rev-agent"
        )

        response = await client.get("/api/agents")
        assert response.json()["data"][0]["status"] == "review"

    async def test_agent_with_blocked_ticket_returns_blocked(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Agent assigned a blocked ticket gets status 'blocked'."""
        write_agent(patched_dirs["agents"], "blk-agent", "blk-agent")
        write_ticket(
            patched_dirs["tickets"], "TICKET-003", "Blocked Work",
            status="backlog", blocked=True, assigned_to="blk-agent"
        )

        response = await client.get("/api/agents")
        assert response.json()["data"][0]["status"] == "blocked"

    async def test_blocked_priority_over_in_progress(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """When agent has blocked and in_progress tickets, status is 'blocked'."""
        write_agent(patched_dirs["agents"], "multi-agent", "multi-agent")
        write_ticket(
            patched_dirs["tickets"], "TICKET-010", "In Progress",
            status="in_progress", assigned_to="multi-agent"
        )
        write_ticket(
            patched_dirs["tickets"], "TICKET-011", "Blocked",
            status="backlog", blocked=True, assigned_to="multi-agent"
        )

        response = await client.get("/api/agents")
        assert response.json()["data"][0]["status"] == "blocked"

    async def test_in_progress_priority_over_review(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """When agent has in_progress and review tickets, status is 'running'."""
        write_agent(patched_dirs["agents"], "multi2-agent", "multi2-agent")
        write_ticket(
            patched_dirs["tickets"], "TICKET-020", "Running",
            status="in_progress", assigned_to="multi2-agent"
        )
        write_ticket(
            patched_dirs["tickets"], "TICKET-021", "Review",
            status="review", assigned_to="multi2-agent"
        )

        response = await client.get("/api/agents")
        assert response.json()["data"][0]["status"] == "running"

    async def test_all_status_values_are_valid(self, client: AsyncClient, patched_dirs: dict):
        """All agents in response have one of the four valid status values."""
        valid = {"running", "idle", "blocked", "review"}
        write_agent(patched_dirs["agents"], "agent-a", "agent-a")
        write_agent(patched_dirs["agents"], "agent-b", "agent-b")
        write_ticket(
            patched_dirs["tickets"], "TICKET-050", "T",
            status="in_progress", assigned_to="agent-a"
        )

        response = await client.get("/api/agents")
        for agent in response.json()["data"]:
            assert agent["status"] in valid


# ---------------------------------------------------------------------------
# GET /api/tickets
# ---------------------------------------------------------------------------

class TestGetTickets:

    async def test_returns_200_with_data_envelope(self, client: AsyncClient):
        """GET /api/tickets returns HTTP 200 with {data, error} envelope."""
        response = await client.get("/api/tickets")
        assert response.status_code == 200
        assert response.json()["error"] is None

    async def test_returns_all_tickets(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/tickets returns all parsed ticket files."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "First")
        write_ticket(patched_dirs["tickets"], "TICKET-002", "Second")

        response = await client.get("/api/tickets")
        assert len(response.json()["data"]) == 2

    async def test_filter_by_status(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/tickets?status=backlog returns only backlog tickets."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "Backlog one", status="backlog")
        write_ticket(patched_dirs["tickets"], "TICKET-002", "Sprint one", status="sprint")

        response = await client.get("/api/tickets?status=backlog")
        tickets = response.json()["data"]
        assert len(tickets) == 1
        assert tickets[0]["status"] == "backlog"

    async def test_filter_by_blocked_true(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/tickets?blocked=true returns only blocked tickets."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "Blocked", blocked=True)
        write_ticket(patched_dirs["tickets"], "TICKET-002", "Not blocked", blocked=False)

        response = await client.get("/api/tickets?blocked=true")
        tickets = response.json()["data"]
        assert len(tickets) == 1
        assert tickets[0]["blocked"] is True

    async def test_filter_by_blocked_false(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/tickets?blocked=false returns only non-blocked tickets."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "Blocked", blocked=True)
        write_ticket(patched_dirs["tickets"], "TICKET-002", "Not blocked", blocked=False)

        response = await client.get("/api/tickets?blocked=false")
        tickets = response.json()["data"]
        assert len(tickets) == 1
        assert tickets[0]["blocked"] is False

    async def test_filter_combined_status_and_blocked(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/tickets?status=backlog&blocked=true returns only matching tickets."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "Blocked backlog", status="backlog", blocked=True)
        write_ticket(patched_dirs["tickets"], "TICKET-002", "Backlog not blocked", status="backlog", blocked=False)
        write_ticket(patched_dirs["tickets"], "TICKET-003", "Blocked sprint", status="sprint", blocked=True)

        response = await client.get("/api/tickets?status=backlog&blocked=true")
        tickets = response.json()["data"]
        assert len(tickets) == 1
        assert tickets[0]["id"] == "TICKET-001"

    async def test_blocked_field_is_boolean_in_response(self, client: AsyncClient, patched_dirs: dict):
        """The blocked field in responses is a Python bool, not int."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "T", blocked=True)
        write_ticket(patched_dirs["tickets"], "TICKET-002", "U", blocked=False)

        response = await client.get("/api/tickets")
        for t in response.json()["data"]:
            assert isinstance(t["blocked"], bool)

    async def test_unknown_status_returns_empty_list(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/tickets?status=nonexistent returns empty list."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "T")

        response = await client.get("/api/tickets?status=nonexistent")
        assert response.json()["data"] == []

    async def test_empty_directory_returns_empty_list(self, client: AsyncClient):
        """GET /api/tickets returns empty list when directory has no ticket files."""
        response = await client.get("/api/tickets")
        assert response.json()["data"] == []


# ---------------------------------------------------------------------------
# GET /api/tickets/{id}
# ---------------------------------------------------------------------------

class TestGetTicketById:

    async def test_returns_ticket_with_messages_and_adrs(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/tickets/TICKET-001 returns the ticket with messages and adrs keys."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "Test ticket")
        msg_dir = patched_dirs["messages"] / "TICKET-001"
        write_message(msg_dir, "001-msg.md", "be-silas", "pm-ada", ticket="TICKET-001")

        response = await client.get("/api/tickets/TICKET-001")
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["id"] == "TICKET-001"
        assert "messages" in data
        assert "adrs" in data

    async def test_returns_404_for_missing_ticket(self, client: AsyncClient):
        """GET /api/tickets/TICKET-MISSING returns 404."""
        response = await client.get("/api/tickets/TICKET-MISSING")
        assert response.status_code == 404

    async def test_includes_messages_from_ticket_subdirectory(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Ticket detail includes messages from .claude/board/messages/{ticket_id}/."""
        write_ticket(patched_dirs["tickets"], "TICKET-002", "With messages")
        msg_dir = patched_dirs["messages"] / "TICKET-002"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada", ticket="TICKET-002")
        write_message(msg_dir, "002.md", "qa-vera", "pm-ada", ticket="TICKET-002")

        response = await client.get("/api/tickets/TICKET-002")
        messages = response.json()["data"]["messages"]
        assert len(messages) == 2

    async def test_includes_related_adrs(self, client: AsyncClient, patched_dirs: dict):
        """Ticket detail includes ADRs that reference this ticket id."""
        write_ticket(patched_dirs["tickets"], "TICKET-003", "With ADR")
        write_adr(patched_dirs["adrs"], "ADR-001", "Some Decision", ticket="TICKET-003")
        write_adr(patched_dirs["adrs"], "ADR-002", "Other Decision", ticket="TICKET-999")

        response = await client.get("/api/tickets/TICKET-003")
        adrs = response.json()["data"]["adrs"]
        assert len(adrs) == 1
        assert adrs[0]["id"] == "ADR-001"

    async def test_message_requires_response_is_boolean(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """requires_response in messages is a bool."""
        write_ticket(patched_dirs["tickets"], "TICKET-004", "T")
        msg_dir = patched_dirs["messages"] / "TICKET-004"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada", requires_response=True)

        response = await client.get("/api/tickets/TICKET-004")
        for msg in response.json()["data"]["messages"]:
            assert isinstance(msg["requires_response"], bool)

    async def test_ticket_with_no_messages_returns_empty_messages_list(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Ticket with no matching message directory returns empty messages list."""
        write_ticket(patched_dirs["tickets"], "TICKET-005", "No messages")

        response = await client.get("/api/tickets/TICKET-005")
        assert response.json()["data"]["messages"] == []


# ---------------------------------------------------------------------------
# GET /api/messages
# ---------------------------------------------------------------------------

class TestGetMessages:

    async def test_returns_200_with_data_envelope(self, client: AsyncClient):
        """GET /api/messages returns HTTP 200 with {data, error} envelope."""
        response = await client.get("/api/messages")
        assert response.status_code == 200
        assert response.json()["error"] is None

    async def test_response_is_grouped_by_from_agent(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/messages returns list of groups each with agent_id, agent_name, messages."""
        msg_dir = patched_dirs["messages"] / "TICKET-001"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada", ticket="TICKET-001")

        response = await client.get("/api/messages")
        groups = response.json()["data"]
        assert isinstance(groups, list)
        assert len(groups) == 1
        group = groups[0]
        assert "agent_id" in group
        assert "agent_name" in group
        assert "model" in group
        assert "messages" in group

    async def test_messages_within_group_all_from_same_agent(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Messages in a group all have from_agent equal to the group's agent_id."""
        msg_dir = patched_dirs["messages"] / "TICKET-001"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada", ticket="TICKET-001")
        write_message(msg_dir, "002.md", "be-silas", "pm-ada", ticket="TICKET-001")

        response = await client.get("/api/messages")
        for group in response.json()["data"]:
            for msg in group["messages"]:
                assert msg["from_agent"] == group["agent_id"]

    async def test_multiple_agents_produce_multiple_groups(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Messages from different agents form separate groups."""
        dir1 = patched_dirs["messages"] / "TICKET-001"
        write_message(dir1, "001.md", "be-silas", "pm-ada")
        write_message(dir1, "002.md", "qa-vera", "pm-ada")

        response = await client.get("/api/messages")
        groups = response.json()["data"]
        agent_ids = {g["agent_id"] for g in groups}
        assert "be-silas" in agent_ids
        assert "qa-vera" in agent_ids

    async def test_agent_name_and_model_from_agent_file(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """When agent file exists, agent_name and model come from it."""
        write_agent(patched_dirs["agents"], "be-silas", "be-silas", model="sonnet")
        msg_dir = patched_dirs["messages"] / "TICKET-001"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada")

        response = await client.get("/api/messages")
        groups = {g["agent_id"]: g for g in response.json()["data"]}
        assert groups["be-silas"]["model"] == "sonnet"

    async def test_empty_messages_dir_returns_empty_list(self, client: AsyncClient):
        """GET /api/messages returns empty list when no message files exist."""
        response = await client.get("/api/messages")
        assert response.json()["data"] == []


# ---------------------------------------------------------------------------
# GET /api/messages/ticket/{id}
# ---------------------------------------------------------------------------

class TestGetMessagesForTicket:

    async def test_returns_messages_for_ticket(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/messages/ticket/TICKET-001 returns messages from that ticket subdirectory."""
        msg_dir = patched_dirs["messages"] / "TICKET-001"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada", ticket="TICKET-001")
        write_message(msg_dir, "002.md", "qa-vera", "pm-ada", ticket="TICKET-001")

        response = await client.get("/api/messages/ticket/TICKET-001")
        assert response.status_code == 200
        assert len(response.json()["data"]) == 2

    async def test_returns_empty_list_for_unknown_ticket(self, client: AsyncClient):
        """GET /api/messages/ticket/TICKET-NONE returns empty list, not 404."""
        response = await client.get("/api/messages/ticket/TICKET-NONE")
        assert response.status_code == 200
        assert response.json()["data"] == []

    async def test_requires_response_is_boolean(self, client: AsyncClient, patched_dirs: dict):
        """requires_response in messages/ticket/{id} response is a bool."""
        msg_dir = patched_dirs["messages"] / "TICKET-001"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada", requires_response=True)

        response = await client.get("/api/messages/ticket/TICKET-001")
        for msg in response.json()["data"]:
            assert isinstance(msg["requires_response"], bool)


# ---------------------------------------------------------------------------
# GET /api/adrs
# ---------------------------------------------------------------------------

class TestGetAdrs:

    async def test_returns_200_with_data_envelope(self, client: AsyncClient):
        """GET /api/adrs returns HTTP 200 with {data, error} envelope."""
        response = await client.get("/api/adrs")
        assert response.status_code == 200
        assert response.json()["error"] is None

    async def test_returns_all_adrs(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/adrs returns all parsed ADR markdown files."""
        write_adr(patched_dirs["adrs"], "ADR-001", "First Decision")
        write_adr(patched_dirs["adrs"], "ADR-002", "Second Decision")

        response = await client.get("/api/adrs")
        assert len(response.json()["data"]) == 2

    async def test_filter_by_status(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/adrs?status=accepted returns only accepted ADRs."""
        write_adr(patched_dirs["adrs"], "ADR-001", "Accepted", status="accepted")
        write_adr(patched_dirs["adrs"], "ADR-002", "Proposed", status="proposed")

        response = await client.get("/api/adrs?status=accepted")
        adrs = response.json()["data"]
        assert len(adrs) == 1
        assert adrs[0]["status"] == "accepted"

    async def test_filter_unknown_status_returns_empty(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/adrs?status=nonexistent returns empty list."""
        write_adr(patched_dirs["adrs"], "ADR-001", "Some ADR")

        response = await client.get("/api/adrs?status=nonexistent")
        assert response.json()["data"] == []

    async def test_empty_directory_returns_empty_list(self, client: AsyncClient):
        """GET /api/adrs returns empty list when no ADR files exist."""
        response = await client.get("/api/adrs")
        assert response.json()["data"] == []


# ---------------------------------------------------------------------------
# GET /api/adrs/{id}
# ---------------------------------------------------------------------------

class TestGetAdrById:

    async def test_returns_adr_with_related_ticket(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/adrs/ADR-001 includes related_ticket when ticket field is set."""
        write_ticket(patched_dirs["tickets"], "TICKET-005", "Referenced Ticket")
        write_adr(patched_dirs["adrs"], "ADR-001", "Decision", ticket="TICKET-005")

        response = await client.get("/api/adrs/ADR-001")
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["id"] == "ADR-001"
        assert data["related_ticket"] is not None
        assert data["related_ticket"]["id"] == "TICKET-005"

    async def test_returns_404_for_unknown_adr(self, client: AsyncClient):
        """GET /api/adrs/ADR-999 returns 404."""
        response = await client.get("/api/adrs/ADR-999")
        assert response.status_code == 404

    async def test_adr_without_ticket_has_null_related_ticket(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """ADR with no ticket field has related_ticket: null."""
        write_adr(patched_dirs["adrs"], "ADR-002", "Standalone ADR")

        response = await client.get("/api/adrs/ADR-002")
        assert response.status_code == 200
        assert response.json()["data"]["related_ticket"] is None

    async def test_adr_has_expected_fields(self, client: AsyncClient, patched_dirs: dict):
        """ADR response has id, title, status, date, ticket, body, related_ticket."""
        write_adr(patched_dirs["adrs"], "ADR-003", "Field Test ADR")

        response = await client.get("/api/adrs/ADR-003")
        data = response.json()["data"]
        for field in ("id", "title", "status", "date", "ticket", "body", "related_ticket"):
            assert field in data


# ---------------------------------------------------------------------------
# GET /api/process
# ---------------------------------------------------------------------------

class TestGetProcess:

    async def test_returns_200_with_data_envelope(self, client: AsyncClient):
        """GET /api/process returns HTTP 200 with {data, error} envelope."""
        response = await client.get("/api/process")
        assert response.status_code == 200
        assert response.json()["error"] is None

    async def test_returns_all_proposals(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/process returns all parsed proposal files."""
        write_proposal(patched_dirs["proposals"], "last-review")
        write_proposal(patched_dirs["proposals"], "PROP-002", requires_human=True)

        response = await client.get("/api/process")
        assert len(response.json()["data"]) == 2

    async def test_filter_requires_human_true(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/process?requires_human=true returns only human-required proposals."""
        write_proposal(patched_dirs["proposals"], "PROP-001", requires_human=False)
        write_proposal(patched_dirs["proposals"], "PROP-002", requires_human=True)

        response = await client.get("/api/process?requires_human=true")
        proposals = response.json()["data"]
        assert len(proposals) == 1
        assert proposals[0]["requires_human"] is True

    async def test_filter_requires_human_false(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/process?requires_human=false returns only non-human-required proposals."""
        write_proposal(patched_dirs["proposals"], "PROP-001", requires_human=False)
        write_proposal(patched_dirs["proposals"], "PROP-002", requires_human=True)

        response = await client.get("/api/process?requires_human=false")
        proposals = response.json()["data"]
        assert len(proposals) == 1
        assert proposals[0]["requires_human"] is False

    async def test_filter_reviewed_true(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/process?reviewed=true returns only reviewed proposals."""
        write_proposal(patched_dirs["proposals"], "PROP-001", reviewed_at="2026-03-22T10:00:00")
        write_proposal(patched_dirs["proposals"], "PROP-002")

        response = await client.get("/api/process?reviewed=true")
        proposals = response.json()["data"]
        assert len(proposals) == 1
        assert proposals[0]["reviewed_at"] is not None

    async def test_filter_reviewed_false(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/process?reviewed=false returns only unreviewed proposals."""
        write_proposal(patched_dirs["proposals"], "PROP-001", reviewed_at="2026-03-22T10:00:00")
        write_proposal(patched_dirs["proposals"], "PROP-002")

        response = await client.get("/api/process?reviewed=false")
        proposals = response.json()["data"]
        assert len(proposals) == 1
        assert proposals[0]["reviewed_at"] is None

    async def test_requires_human_is_boolean_in_response(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """requires_human in proposal responses is a Python bool."""
        write_proposal(patched_dirs["proposals"], "PROP-001", requires_human=True)

        response = await client.get("/api/process")
        for p in response.json()["data"]:
            assert isinstance(p["requires_human"], bool)

    async def test_empty_proposals_dir_returns_empty_list(self, client: AsyncClient):
        """GET /api/process returns empty list when directory has no files."""
        response = await client.get("/api/process")
        assert response.json()["data"] == []


# ---------------------------------------------------------------------------
# POST /api/process/{id}/review
# ---------------------------------------------------------------------------

class TestReviewProposal:

    async def test_review_existing_proposal_returns_200(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """POST /api/process/PROP-001/review returns 200 with reviewed_at."""
        write_proposal(patched_dirs["proposals"], "PROP-001")

        response = await client.post("/api/process/PROP-001/review")
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["id"] == "PROP-001"
        assert data["reviewed_at"] is not None

    async def test_review_writes_reviewed_at_to_markdown_file(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """POST /api/process/PROP-001/review persists reviewed_at to the markdown file."""
        import frontmatter

        write_proposal(patched_dirs["proposals"], "PROP-001")

        await client.post("/api/process/PROP-001/review")

        post = frontmatter.load(str(patched_dirs["proposals"] / "PROP-001.md"))
        assert "reviewed_at" in post.metadata
        assert post["reviewed_at"] is not None

    async def test_review_unknown_proposal_returns_404(self, client: AsyncClient):
        """POST /api/process/PROP-999/review returns 404."""
        response = await client.post("/api/process/PROP-999/review")
        assert response.status_code == 404

    async def test_reviewed_at_is_iso_format_string(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """reviewed_at in the review response is an ISO-formatted timestamp string."""
        write_proposal(patched_dirs["proposals"], "PROP-002")

        response = await client.post("/api/process/PROP-002/review")
        reviewed_at = response.json()["data"]["reviewed_at"]
        # Should match YYYY-MM-DDTHH:MM:SS pattern
        assert "T" in reviewed_at
        assert len(reviewed_at) >= 19

    async def test_proposal_appears_as_reviewed_in_get_after_review(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """After POST /review, GET /api/process?reviewed=true includes the proposal."""
        write_proposal(patched_dirs["proposals"], "PROP-003")

        await client.post("/api/process/PROP-003/review")

        response = await client.get("/api/process?reviewed=true")
        ids = [p["id"] for p in response.json()["data"]]
        assert "PROP-003" in ids


# ---------------------------------------------------------------------------
# GET /api/overview
# ---------------------------------------------------------------------------

class TestGetOverview:

    async def test_returns_200_with_data_envelope(self, client: AsyncClient):
        """GET /api/overview returns HTTP 200 with {data, error} envelope."""
        response = await client.get("/api/overview")
        assert response.status_code == 200
        assert response.json()["error"] is None

    async def test_overview_has_all_top_level_keys(self, client: AsyncClient):
        """GET /api/overview response has agents, tickets, messages, proposals keys."""
        response = await client.get("/api/overview")
        data = response.json()["data"]
        for key in ("agents", "tickets", "messages", "proposals"):
            assert key in data

    async def test_agent_counts_are_correct(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/overview counts agents and derives running/idle correctly."""
        write_agent(patched_dirs["agents"], "agent-a", "agent-a")
        write_agent(patched_dirs["agents"], "agent-b", "agent-b")
        write_ticket(
            patched_dirs["tickets"], "TICKET-001", "T",
            status="in_progress", assigned_to="agent-a"
        )

        response = await client.get("/api/overview")
        agents = response.json()["data"]["agents"]
        assert agents["total"] == 2
        assert agents["running"] == 1
        assert agents["idle"] == 1

    async def test_ticket_per_status_counts(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/overview counts tickets per status correctly."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "T", status="backlog")
        write_ticket(patched_dirs["tickets"], "TICKET-002", "T", status="backlog")
        write_ticket(patched_dirs["tickets"], "TICKET-003", "T", status="sprint")
        write_ticket(patched_dirs["tickets"], "TICKET-004", "T", status="in_progress")

        response = await client.get("/api/overview")
        per_status = response.json()["data"]["tickets"]["per_status"]
        assert per_status["backlog"] == 2
        assert per_status["sprint"] == 1
        assert per_status["in_progress"] == 1

    async def test_blocked_ticket_count(self, client: AsyncClient, patched_dirs: dict):
        """GET /api/overview counts blocked tickets."""
        write_ticket(patched_dirs["tickets"], "TICKET-001", "T", blocked=True)
        write_ticket(patched_dirs["tickets"], "TICKET-002", "T", blocked=True)
        write_ticket(patched_dirs["tickets"], "TICKET-003", "T", blocked=False)

        response = await client.get("/api/overview")
        assert response.json()["data"]["tickets"]["blocked"] == 2

    async def test_per_status_has_all_five_columns(self, client: AsyncClient):
        """GET /api/overview tickets.per_status has all 5 kanban columns."""
        response = await client.get("/api/overview")
        per_status = response.json()["data"]["tickets"]["per_status"]
        for col in ("backlog", "sprint", "in_progress", "review", "done"):
            assert col in per_status

    async def test_unread_messages_counts_question_and_blocker_with_requires_response(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """overview.messages.unread counts question/blocker messages with requires_response=True."""
        msg_dir = patched_dirs["messages"] / "TICKET-001"
        write_message(msg_dir, "001.md", "be-silas", "pm-ada",
                      msg_type="question", requires_response=True)
        write_message(msg_dir, "002.md", "qa-vera", "pm-ada",
                      msg_type="blocker", requires_response=True)
        write_message(msg_dir, "003.md", "doc-hugo", "pm-ada",
                      msg_type="handoff", requires_response=False)

        response = await client.get("/api/overview")
        assert response.json()["data"]["messages"]["unread"] == 2

    async def test_pending_human_proposals_count(self, client: AsyncClient, patched_dirs: dict):
        """overview.proposals.pending_human counts unreviewed human-required proposals."""
        write_proposal(patched_dirs["proposals"], "PROP-001", requires_human=True)
        write_proposal(patched_dirs["proposals"], "PROP-002", requires_human=True,
                       reviewed_at="2026-03-22T10:00:00")
        write_proposal(patched_dirs["proposals"], "PROP-003", requires_human=False)

        response = await client.get("/api/overview")
        assert response.json()["data"]["proposals"]["pending_human"] == 1

    async def test_zero_counts_when_empty(self, client: AsyncClient):
        """GET /api/overview returns zero counts when no files exist."""
        response = await client.get("/api/overview")
        data = response.json()["data"]
        assert data["agents"]["total"] == 0
        assert data["tickets"]["blocked"] == 0
        assert data["messages"]["unread"] == 0
        assert data["proposals"]["pending_human"] == 0


# ---------------------------------------------------------------------------
# GET /api/errors
# ---------------------------------------------------------------------------

class TestGetErrors:

    async def test_returns_200_with_data_envelope(self, client: AsyncClient):
        """GET /api/errors returns HTTP 200 with {data, error} envelope."""
        response = await client.get("/api/errors")
        assert response.status_code == 200
        assert response.json()["error"] is None

    async def test_returns_empty_list_when_no_errors(self, client: AsyncClient):
        """GET /api/errors returns empty list when all markdown files are valid."""
        response = await client.get("/api/errors")
        assert response.json()["data"] == []


# ---------------------------------------------------------------------------
# GET /api/health
# ---------------------------------------------------------------------------

class TestHealth:

    async def test_health_returns_ok(self, client: AsyncClient):
        """GET /api/health returns {status: ok}."""
        response = await client.get("/api/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"


# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

class TestCORSMiddleware:

    async def test_options_preflight_from_vite_dev_server_returns_cors_headers(
        self, client: AsyncClient
    ):
        """OPTIONS preflight from localhost:5173 returns Access-Control-Allow-Origin."""
        response = await client.options(
            "/api/agents",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        assert response.status_code == 200
        assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"

    async def test_get_from_vite_origin_includes_cors_header(self, client: AsyncClient):
        """Regular GET from localhost:5173 receives Access-Control-Allow-Origin."""
        response = await client.get(
            "/api/agents",
            headers={"Origin": "http://localhost:5173"},
        )
        assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
