"""
Integration tests for TICKET-035b — Remove SQLite + Read Markdown Directly.

These tests verify the full cross-boundary flow: HTTP request → file-system
parser → API response. They treat each endpoint as a black box and use the
real project files where it strengthens the signal, and temp dirs where
isolation is needed (write-back, status derivation round-trips).

What is NOT tested here (covered by be-silas unit tests in test_api_markdown.py):
- Individual route handlers with temp-dir fixtures (those are unit tests)
- _derive_status logic in isolation (test_agents_status_markdown.py)
- Parser-level shape and default values (test_parsers_integration.py)
"""
from __future__ import annotations

import time
from pathlib import Path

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
# Project root — four levels above src/backend/tests/test_integration_035b.py
# ---------------------------------------------------------------------------
_THIS_FILE = Path(__file__).resolve()
_PROJECT_ROOT = _THIS_FILE.parents[3]  # tests/ -> backend/ -> src/ -> project root

_REAL_AGENTS_DIR = _PROJECT_ROOT / ".claude" / "agents"
_REAL_TICKETS_DIR = _PROJECT_ROOT / ".claude" / "board" / "tickets"
_REAL_MESSAGES_DIR = _PROJECT_ROOT / ".claude" / "board" / "messages"
_REAL_ADRS_DIR = _PROJECT_ROOT / "architecture"
_REAL_PROPOSALS_DIR = _PROJECT_ROOT / ".claude" / "process"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _write_agent(d: Path, agent_id: str, name: str, model: str = "sonnet") -> None:
    (d / f"{agent_id}.md").write_text(
        f"---\nname: {name}\nmodel: {model}\ndescription: Integration test agent.\n---\n",
        encoding="utf-8",
    )


def _write_ticket(
    d: Path,
    ticket_id: str,
    title: str,
    *,
    status: str = "backlog",
    blocked: bool = False,
    assigned_to: str = "",
) -> None:
    blocked_str = "true" if blocked else "false"
    assigned_line = f"assigned_to: {assigned_to}" if assigned_to else "assigned_to:"
    (d / f"{ticket_id}.md").write_text(
        f"---\n"
        f"id: {ticket_id}\n"
        f"title: {title}\n"
        f"status: {status}\n"
        f"blocked: {blocked_str}\n"
        f"priority: medium\n"
        f"{assigned_line}\n"
        f"---\n",
        encoding="utf-8",
    )


def _write_proposal(
    d: Path,
    prop_id: str,
    *,
    requires_human: bool = True,
    reviewed_at: str = "",
) -> None:
    rh = "true" if requires_human else "false"
    ra_line = f"reviewed_at: {reviewed_at}\n" if reviewed_at else ""
    (d / f"{prop_id}.md").write_text(
        f"---\n"
        f"type: workflow_gate\n"
        f"requires_human: {rh}\n"
        f"date: 2026-03-22\n"
        f"{ra_line}"
        f"---\n"
        f"Integration test proposal body.\n",
        encoding="utf-8",
    )


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture()
def tmp_dirs(tmp_path: Path) -> dict[str, Path]:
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
    """Monkeypatch all directory globals to temp dirs — no real files touched."""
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
async def client(patched_dirs: dict[str, Path]) -> AsyncClient:
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac


@pytest.fixture()
async def real_client() -> AsyncClient:
    """Client that reads real project files — not monkeypatched."""
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac


# ===========================================================================
# 1. API CONTRACT TESTS — real project files, cross-boundary
# ===========================================================================

class TestApiContractRealFiles:
    """Every endpoint returns the correct JSON envelope from real project data.

    These tests hit the app with no monkeypatching — the real .claude/ and
    architecture/ directories are the data source. They verify:
    - HTTP 200
    - {data, error} envelope shape
    - data is non-empty (real files exist)
    - error field is null
    """

    async def test_get_agents_returns_200_with_non_empty_data_from_real_files(
        self, real_client: AsyncClient
    ):
        """GET /api/agents returns HTTP 200 with real agent data from .claude/agents/."""
        response = await real_client.get("/api/agents")
        assert response.status_code == 200
        body = response.json()
        assert body["error"] is None
        assert isinstance(body["data"], list)
        # Real project has 12 agent definition files — at least some must parse
        assert len(body["data"]) > 0, "Expected real agents to be returned"

    async def test_get_tickets_returns_200_with_non_empty_data_from_real_files(
        self, real_client: AsyncClient
    ):
        """GET /api/tickets returns HTTP 200 with real ticket data from .claude/board/tickets/."""
        response = await real_client.get("/api/tickets")
        assert response.status_code == 200
        body = response.json()
        assert body["error"] is None
        assert isinstance(body["data"], list)
        assert len(body["data"]) > 0, "Expected real tickets to be returned"

    async def test_get_messages_returns_200_with_non_empty_data_from_real_files(
        self, real_client: AsyncClient
    ):
        """GET /api/messages returns HTTP 200 with real message data from .claude/board/messages/."""
        response = await real_client.get("/api/messages")
        assert response.status_code == 200
        body = response.json()
        assert body["error"] is None
        assert isinstance(body["data"], list)
        assert len(body["data"]) > 0, "Expected real messages to be returned"

    async def test_get_adrs_returns_200_with_non_empty_data_from_real_files(
        self, real_client: AsyncClient
    ):
        """GET /api/adrs returns HTTP 200 with real ADR data from architecture/."""
        response = await real_client.get("/api/adrs")
        assert response.status_code == 200
        body = response.json()
        assert body["error"] is None
        assert isinstance(body["data"], list)
        assert len(body["data"]) > 0, "Expected real ADRs to be returned"

    async def test_get_process_returns_200_with_data_envelope_from_real_files(
        self, real_client: AsyncClient
    ):
        """GET /api/process returns HTTP 200 with a valid {data, error} envelope."""
        response = await real_client.get("/api/process")
        assert response.status_code == 200
        body = response.json()
        assert body["error"] is None
        assert isinstance(body["data"], list)
        # .claude/process/ may have 0 parseable proposals — that is valid

    async def test_get_overview_returns_200_with_data_envelope_from_real_files(
        self, real_client: AsyncClient
    ):
        """GET /api/overview returns HTTP 200 with a valid {data, error} envelope."""
        response = await real_client.get("/api/overview")
        assert response.status_code == 200
        body = response.json()
        assert body["error"] is None
        assert isinstance(body["data"], dict)


class TestApiEnvelopeShape:
    """Response shapes match what the frontend TypeScript types expect."""

    async def test_agent_response_fields_match_frontend_interface(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Agent response includes id, name, model, description, status — as TypeScript Agent type expects."""
        _write_agent(patched_dirs["agents"], "test-kai", "test-kai", model="sonnet")
        response = await client.get("/api/agents")
        agent = response.json()["data"][0]
        # Fields the frontend Agent interface reads
        for field in ("id", "name", "model", "description", "status"):
            assert field in agent, f"agent response missing field '{field}'"
        assert isinstance(agent["id"], str)
        assert isinstance(agent["name"], str)
        assert isinstance(agent["status"], str)

    async def test_ticket_response_fields_match_frontend_interface(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Ticket response includes id, title, status, blocked, priority, assigned_to, created_by."""
        _write_ticket(patched_dirs["tickets"], "TICKET-100", "Shape test ticket")
        response = await client.get("/api/tickets")
        ticket = response.json()["data"][0]
        for field in ("id", "title", "status", "blocked", "priority", "assigned_to"):
            assert field in ticket, f"ticket response missing field '{field}'"
        assert isinstance(ticket["blocked"], bool)
        assert isinstance(ticket["status"], str)

    async def test_message_group_response_fields_match_frontend_interface(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Message group response includes agent_id, agent_name, model, messages list."""
        _write_agent(patched_dirs["agents"], "be-silas", "be-silas", model="sonnet")
        ticket_msg_dir = patched_dirs["messages"] / "TICKET-100"
        ticket_msg_dir.mkdir()
        (ticket_msg_dir / "100-be-silas-to-pm-ada.md").write_text(
            "---\nfrom: be-silas\nto: pm-ada\nticket: TICKET-100\n"
            "type: handoff\nrequires_response: false\n---\nBody.\n",
            encoding="utf-8",
        )
        response = await client.get("/api/messages")
        group = response.json()["data"][0]
        for field in ("agent_id", "agent_name", "model", "messages"):
            assert field in group, f"message group missing field '{field}'"
        assert isinstance(group["messages"], list)

    async def test_individual_message_fields_match_frontend_interface(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Individual message item has ticket_id, from_agent, to_agent, type, requires_response, body."""
        ticket_msg_dir = patched_dirs["messages"] / "TICKET-101"
        ticket_msg_dir.mkdir()
        (ticket_msg_dir / "101-qa-vera-to-pm-ada.md").write_text(
            "---\nfrom: qa-vera\nto: pm-ada\nticket: TICKET-101\n"
            "type: handoff\nrequires_response: false\n---\nBody.\n",
            encoding="utf-8",
        )
        response = await client.get("/api/messages/ticket/TICKET-101")
        msg = response.json()["data"][0]
        for field in ("ticket_id", "from_agent", "to_agent", "type", "requires_response", "body"):
            assert field in msg, f"message item missing field '{field}'"
        assert isinstance(msg["requires_response"], bool)

    async def test_adr_response_fields_match_frontend_interface(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """ADR response includes id, title, status, date, ticket, body."""
        (patched_dirs["adrs"] / "ADR-001.md").write_text(
            "---\ntitle: Test Decision\nstatus: accepted\ndate: 2026-03-22\n---\n## Body\n",
            encoding="utf-8",
        )
        response = await client.get("/api/adrs")
        adr = response.json()["data"][0]
        for field in ("id", "title", "status", "date", "ticket", "body"):
            assert field in adr, f"ADR response missing field '{field}'"

    async def test_overview_response_shape_matches_frontend_interface(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Overview response has agents{total,running,idle}, tickets{per_status,blocked}, messages{unread}, proposals{pending_human}."""
        response = await client.get("/api/overview")
        data = response.json()["data"]
        assert "agents" in data
        assert "tickets" in data
        assert "messages" in data
        assert "proposals" in data
        agents_shape = data["agents"]
        for field in ("total", "running", "idle"):
            assert field in agents_shape, f"overview.agents missing '{field}'"
        tickets_shape = data["tickets"]
        assert "per_status" in tickets_shape
        assert "blocked" in tickets_shape
        per_status = tickets_shape["per_status"]
        for field in ("backlog", "sprint", "in_progress", "review", "done"):
            assert field in per_status, f"overview.tickets.per_status missing '{field}'"
        assert "unread" in data["messages"]
        assert "pending_human" in data["proposals"]


# ===========================================================================
# 2. AGENT STATUS DERIVATION — end-to-end via HTTP
# ===========================================================================

class TestAgentStatusDerivationEndToEnd:
    """Status derivation flows end-to-end: ticket file on disk → parser → HTTP response.

    Unit tests cover _derive_status in isolation. These tests cover the full
    path: file written to temp dir → monkeypatched dir → FastAPI route reads
    it → derives status → returns via HTTP.
    """

    async def test_agent_with_no_assigned_ticket_shows_idle_via_http(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Agent with no assigned ticket file returns status 'idle' through the full HTTP stack."""
        _write_agent(patched_dirs["agents"], "idle-agent", "Idle Agent")
        # No ticket assigned to this agent
        _write_ticket(patched_dirs["tickets"], "TICKET-001", "Other work", assigned_to="other-agent")

        response = await client.get("/api/agents")
        agents = response.json()["data"]
        idle_agent = next(a for a in agents if a["id"] == "idle-agent")
        assert idle_agent["status"] == "idle"

    async def test_agent_with_in_progress_ticket_file_shows_running_via_http(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Agent assigned an in_progress ticket file returns status 'running' through HTTP."""
        _write_agent(patched_dirs["agents"], "worker-agent", "Worker Agent")
        _write_ticket(
            patched_dirs["tickets"], "TICKET-002", "Active work",
            status="in_progress", assigned_to="worker-agent",
        )

        response = await client.get("/api/agents")
        agents = response.json()["data"]
        worker = next(a for a in agents if a["id"] == "worker-agent")
        assert worker["status"] == "running"

    async def test_agent_with_blocked_ticket_file_shows_blocked_via_http(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Agent assigned a blocked=true ticket file returns status 'blocked' through HTTP."""
        _write_agent(patched_dirs["agents"], "stuck-agent", "Stuck Agent")
        _write_ticket(
            patched_dirs["tickets"], "TICKET-003", "Blocked work",
            status="backlog", blocked=True, assigned_to="stuck-agent",
        )

        response = await client.get("/api/agents")
        agents = response.json()["data"]
        stuck = next(a for a in agents if a["id"] == "stuck-agent")
        assert stuck["status"] == "blocked"

    async def test_blocked_ticket_beats_in_progress_ticket_via_http(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """When agent has both a blocked and in_progress ticket, status is 'blocked' via HTTP."""
        _write_agent(patched_dirs["agents"], "multi-agent", "Multi Agent")
        _write_ticket(
            patched_dirs["tickets"], "TICKET-010", "In progress work",
            status="in_progress", assigned_to="multi-agent",
        )
        _write_ticket(
            patched_dirs["tickets"], "TICKET-011", "Blocked work",
            status="backlog", blocked=True, assigned_to="multi-agent",
        )

        response = await client.get("/api/agents")
        agents = response.json()["data"]
        multi = next(a for a in agents if a["id"] == "multi-agent")
        assert multi["status"] == "blocked"

    async def test_in_progress_beats_review_ticket_via_http(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """When agent has both in_progress and review tickets, status is 'running' via HTTP."""
        _write_agent(patched_dirs["agents"], "busy-agent", "Busy Agent")
        _write_ticket(
            patched_dirs["tickets"], "TICKET-020", "Review work",
            status="review", assigned_to="busy-agent",
        )
        _write_ticket(
            patched_dirs["tickets"], "TICKET-021", "Active work",
            status="in_progress", assigned_to="busy-agent",
        )

        response = await client.get("/api/agents")
        agents = response.json()["data"]
        busy = next(a for a in agents if a["id"] == "busy-agent")
        assert busy["status"] == "running"

    async def test_multiple_agents_derive_status_independently_via_http(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Two agents each derive their own status from their own tickets independently via HTTP."""
        _write_agent(patched_dirs["agents"], "agent-alpha", "Alpha")
        _write_agent(patched_dirs["agents"], "agent-beta", "Beta")
        _write_ticket(
            patched_dirs["tickets"], "TICKET-030", "Alpha work",
            status="in_progress", assigned_to="agent-alpha",
        )
        _write_ticket(
            patched_dirs["tickets"], "TICKET-031", "Beta work",
            status="backlog", blocked=True, assigned_to="agent-beta",
        )

        response = await client.get("/api/agents")
        agents = {a["id"]: a for a in response.json()["data"]}
        assert agents["agent-alpha"]["status"] == "running"
        assert agents["agent-beta"]["status"] == "blocked"

    async def test_deleted_ticket_file_causes_agent_to_revert_to_idle_via_http(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Removing a ticket file causes the agent's status to revert to idle on the next request."""
        _write_agent(patched_dirs["agents"], "revert-agent", "Revert Agent")
        ticket_file = patched_dirs["tickets"] / "TICKET-040.md"
        _write_ticket(
            patched_dirs["tickets"], "TICKET-040", "Temp work",
            status="in_progress", assigned_to="revert-agent",
        )

        # Confirm running before deletion
        response = await client.get("/api/agents")
        agents = {a["id"]: a for a in response.json()["data"]}
        assert agents["revert-agent"]["status"] == "running"

        # Delete the ticket file — simulates ticket removed from board
        ticket_file.unlink()

        response = await client.get("/api/agents")
        agents = {a["id"]: a for a in response.json()["data"]}
        assert agents["revert-agent"]["status"] == "idle"


# ===========================================================================
# 3. OVERVIEW COUNTS MATCH FILE COUNTS
# ===========================================================================

class TestOverviewCountsMatchFileCounts:
    """Counts returned by /api/overview match the actual markdown files on disk.

    These tests count real project files and compare against the API response.
    This is a cross-boundary test: it verifies the full pipeline from file
    system → parser → aggregation → HTTP response produces consistent numbers.
    """

    async def test_agent_total_count_matches_parseable_agent_files(
        self, real_client: AsyncClient
    ):
        """overview.agents.total equals the number of parseable agent .md files in .claude/agents/."""
        from parsers import parse_agent, AgentData
        parseable = sum(
            1 for f in _REAL_AGENTS_DIR.glob("*.md")
            if isinstance(parse_agent(f), AgentData)
        )

        response = await real_client.get("/api/overview")
        total = response.json()["data"]["agents"]["total"]
        assert total == parseable, (
            f"overview.agents.total={total} but {parseable} agent files parse successfully"
        )

    async def test_ticket_per_status_counts_match_real_ticket_files(
        self, real_client: AsyncClient
    ):
        """overview.tickets.per_status counts equal file-system counts grouped by status field."""
        from parsers import parse_ticket, TicketData

        expected: dict[str, int] = {
            "backlog": 0, "sprint": 0, "in_progress": 0, "review": 0, "done": 0,
        }
        for f in _REAL_TICKETS_DIR.glob("TICKET-*.md"):
            result = parse_ticket(f)
            if isinstance(result, TicketData) and result.status in expected:
                expected[result.status] += 1

        response = await real_client.get("/api/overview")
        per_status = response.json()["data"]["tickets"]["per_status"]
        for status, count in expected.items():
            assert per_status[status] == count, (
                f"overview.tickets.per_status[{status!r}]={per_status[status]} "
                f"but counted {count} from files"
            )

    async def test_ticket_blocked_count_matches_real_ticket_files(
        self, real_client: AsyncClient
    ):
        """overview.tickets.blocked equals the number of ticket files with blocked=true."""
        from parsers import parse_ticket, TicketData

        expected_blocked = sum(
            1 for f in _REAL_TICKETS_DIR.glob("TICKET-*.md")
            if isinstance(parse_ticket(f), TicketData) and parse_ticket(f).blocked
        )

        response = await real_client.get("/api/overview")
        blocked = response.json()["data"]["tickets"]["blocked"]
        assert blocked == expected_blocked, (
            f"overview.tickets.blocked={blocked} but counted {expected_blocked} blocked tickets from files"
        )

    async def test_overview_counts_are_consistent_across_two_sequential_requests(
        self, real_client: AsyncClient
    ):
        """Two back-to-back GET /api/overview calls return identical counts (files not changing)."""
        r1 = await real_client.get("/api/overview")
        r2 = await real_client.get("/api/overview")
        assert r1.json()["data"] == r2.json()["data"], (
            "Overview counts differed between two sequential requests against unchanged files"
        )

    async def test_overview_agent_running_plus_idle_does_not_exceed_total(
        self, real_client: AsyncClient
    ):
        """overview.agents.running + idle never exceeds total (blocked agents not double-counted)."""
        response = await real_client.get("/api/overview")
        agents = response.json()["data"]["agents"]
        assert agents["running"] + agents["idle"] <= agents["total"], (
            f"running({agents['running']}) + idle({agents['idle']}) > total({agents['total']})"
        )

    async def test_overview_counts_match_with_controlled_temp_data(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """Overview counts match exactly when the data set is fully controlled via temp dirs."""
        # 3 agents: 1 running, 1 blocked, 1 idle
        _write_agent(patched_dirs["agents"], "agent-running", "Running")
        _write_agent(patched_dirs["agents"], "agent-blocked", "Blocked")
        _write_agent(patched_dirs["agents"], "agent-idle", "Idle")
        _write_ticket(
            patched_dirs["tickets"], "TICKET-001", "Active",
            status="in_progress", assigned_to="agent-running",
        )
        _write_ticket(
            patched_dirs["tickets"], "TICKET-002", "Stuck",
            status="backlog", blocked=True, assigned_to="agent-blocked",
        )
        # 1 additional done ticket
        _write_ticket(patched_dirs["tickets"], "TICKET-003", "Done", status="done")
        # 1 proposal pending human
        _write_proposal(patched_dirs["proposals"], "PROP-001", requires_human=True)

        response = await client.get("/api/overview")
        data = response.json()["data"]

        assert data["agents"]["total"] == 3
        assert data["agents"]["running"] == 1
        assert data["agents"]["idle"] == 1  # blocked agent not counted as idle
        assert data["tickets"]["per_status"]["in_progress"] == 1
        assert data["tickets"]["per_status"]["done"] == 1
        assert data["tickets"]["blocked"] == 1
        assert data["proposals"]["pending_human"] == 1


# ===========================================================================
# 4. POST /api/process/{id}/review WRITE-BACK
# ===========================================================================

class TestProcessReviewWriteback:
    """POST /api/process/{id}/review writes reviewed_at to the markdown file
    and the subsequent GET /api/process returns it.

    This is the only write path in the API. These tests verify the full cycle:
    POST → file modified → GET reflects the change.
    """

    async def test_post_review_returns_200_with_id_and_reviewed_at(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """POST /api/process/{id}/review returns 200 with id and reviewed_at timestamp."""
        _write_proposal(patched_dirs["proposals"], "PROP-001", requires_human=True)

        response = await client.post("/api/process/PROP-001/review")
        assert response.status_code == 200
        body = response.json()
        assert body["error"] is None
        data = body["data"]
        assert data["id"] == "PROP-001"
        assert data["reviewed_at"] is not None
        assert len(data["reviewed_at"]) > 0

    async def test_post_review_writes_reviewed_at_to_markdown_file_on_disk(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """After POST /api/process/{id}/review the proposal markdown file contains reviewed_at in its frontmatter."""
        import frontmatter as fm
        _write_proposal(patched_dirs["proposals"], "PROP-002", requires_human=False)
        proposal_file = patched_dirs["proposals"] / "PROP-002.md"

        # Confirm not yet reviewed
        post_before = fm.loads(proposal_file.read_text(encoding="utf-8"))
        assert post_before.metadata.get("reviewed_at") is None

        await client.post("/api/process/PROP-002/review")

        # File on disk must now have reviewed_at
        post_after = fm.loads(proposal_file.read_text(encoding="utf-8"))
        assert post_after.metadata.get("reviewed_at") is not None, (
            "reviewed_at was not written to the markdown frontmatter after POST"
        )

    async def test_get_process_returns_reviewed_at_after_post_review(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """After POST /api/process/{id}/review, GET /api/process returns that proposal with reviewed_at set."""
        _write_proposal(patched_dirs["proposals"], "PROP-003", requires_human=True)

        # Before review — no reviewed_at
        response_before = await client.get("/api/process")
        proposals_before = response_before.json()["data"]
        prop = next((p for p in proposals_before if p["id"] == "PROP-003"), None)
        assert prop is not None
        assert prop["reviewed_at"] is None

        # POST review
        await client.post("/api/process/PROP-003/review")

        # After review — reviewed_at must be set
        response_after = await client.get("/api/process")
        proposals_after = response_after.json()["data"]
        prop_after = next((p for p in proposals_after if p["id"] == "PROP-003"), None)
        assert prop_after is not None
        assert prop_after["reviewed_at"] is not None, (
            "GET /api/process did not reflect reviewed_at after POST review"
        )

    async def test_post_review_returns_404_for_nonexistent_proposal(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """POST /api/process/{id}/review returns 404 when the proposal file does not exist."""
        response = await client.post("/api/process/NONEXISTENT-999/review")
        assert response.status_code == 404

    async def test_get_process_filters_reviewed_proposals_via_query_param(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/process?reviewed=false excludes already-reviewed proposals."""
        _write_proposal(patched_dirs["proposals"], "PROP-010", requires_human=True)
        _write_proposal(patched_dirs["proposals"], "PROP-011", requires_human=True)

        # Review PROP-010
        await client.post("/api/process/PROP-010/review")

        response = await client.get("/api/process?reviewed=false")
        unreviewed = [p["id"] for p in response.json()["data"]]
        assert "PROP-011" in unreviewed
        assert "PROP-010" not in unreviewed, "Reviewed proposal should be excluded by ?reviewed=false"


# ===========================================================================
# 5. NO SQLITE ARTIFACTS IN THE CODEBASE
# ===========================================================================

class TestNoSqliteArtifacts:
    """Verify that SQLite and sync-watcher code has been fully removed from the
    application source tree (TICKET-035 acceptance criteria).

    These tests scan the non-test source files at test time — if SQLite
    re-appears in a new application file, these tests catch it immediately.
    Test files are excluded because they reference these strings as search
    terms in the assertions themselves.
    """

    def test_no_sqlite_import_in_backend_application_files(self):
        """No non-test Python source file under src/backend/ imports sqlite3 or aiosqlite."""
        backend_src = _PROJECT_ROOT / "src" / "backend"
        offenders: list[str] = []
        for py_file in backend_src.rglob("*.py"):
            # Exclude test files — they reference these strings as search terms
            if "test_" in py_file.name:
                continue
            text = py_file.read_text(encoding="utf-8")
            if "import sqlite3" in text or "import aiosqlite" in text:
                offenders.append(str(py_file.relative_to(_PROJECT_ROOT)))
        assert offenders == [], (
            f"SQLite imports found in application files: {offenders}\n"
            "TICKET-035 removed SQLite — these files must not re-introduce it."
        )

    def test_no_watchdog_import_in_backend_application_files(self):
        """No non-test Python source file under src/backend/ imports watchdog (sync watcher removed)."""
        backend_src = _PROJECT_ROOT / "src" / "backend"
        offenders: list[str] = []
        for py_file in backend_src.rglob("*.py"):
            # Exclude test files — they reference these strings as search terms
            if "test_" in py_file.name:
                continue
            text = py_file.read_text(encoding="utf-8")
            if "watchdog" in text:
                offenders.append(str(py_file.relative_to(_PROJECT_ROOT)))
        assert offenders == [], (
            f"watchdog references found in application files: {offenders}\n"
            "TICKET-035 removed the sync watcher — watchdog must not appear in any application file."
        )

    def test_no_database_module_in_backend(self):
        """No database.py or db.py module exists under src/backend/."""
        backend_src = _PROJECT_ROOT / "src" / "backend"
        db_files = list(backend_src.rglob("database.py")) + list(backend_src.rglob("db.py"))
        assert db_files == [], (
            f"Database module files found: {db_files}\n"
            "TICKET-035 removed the database — these files must be gone."
        )

    def test_no_sync_worker_module_in_backend(self):
        """No sync_worker.py or watcher.py module exists under src/backend/."""
        backend_src = _PROJECT_ROOT / "src" / "backend"
        watcher_files = (
            list(backend_src.rglob("sync_worker.py"))
            + list(backend_src.rglob("watcher.py"))
            + list(backend_src.rglob("sync_watcher.py"))
        )
        assert watcher_files == [], (
            f"Sync worker files found: {watcher_files}\n"
            "TICKET-035 removed the sync watcher — these files must not exist."
        )

    def test_pyproject_toml_has_no_sqlite_or_watchdog_dependency(self):
        """pyproject.toml lists no sqlite or watchdog packages as dependencies."""
        pyproject = _PROJECT_ROOT / "pyproject.toml"
        assert pyproject.exists()
        content = pyproject.read_text(encoding="utf-8")
        assert "aiosqlite" not in content, "aiosqlite should not be in pyproject.toml"
        assert "watchdog" not in content, "watchdog should not be in pyproject.toml"
        assert "sqlalchemy" not in content.lower(), "SQLAlchemy should not be in pyproject.toml"


# ===========================================================================
# 6. MAKE DEV PROCESS COUNT
# ===========================================================================

class TestMakeDevProcesses:
    """Verify that the dev startup config defines exactly 2 processes: api + frontend.

    The sync worker was a third process — TICKET-035 removed it. These tests
    verify the Procfile and Makefile reflect that removal.

    Note: Procfile.dev delegates to Makefile targets (make dev-api, make dev-frontend).
    The uvicorn/vite assertions therefore check the Makefile target definitions,
    not the Procfile line itself.
    """

    def test_procfile_dev_has_exactly_two_process_entries(self):
        """Procfile.dev defines exactly 2 processes (api and frontend) — no sync worker."""
        procfile = _PROJECT_ROOT / "Procfile.dev"
        assert procfile.exists(), "Procfile.dev not found at project root"
        lines = [
            line.strip()
            for line in procfile.read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.startswith("#")
        ]
        assert len(lines) == 2, (
            f"Expected exactly 2 process lines in Procfile.dev, found {len(lines)}: {lines}\n"
            "TICKET-035 removed the sync worker — only api and frontend should remain."
        )

    def test_procfile_dev_defines_api_process_name(self):
        """Procfile.dev has an 'api:' process entry."""
        procfile = _PROJECT_ROOT / "Procfile.dev"
        content = procfile.read_text(encoding="utf-8")
        assert "api:" in content, "Procfile.dev must have an 'api:' process"

    def test_procfile_dev_defines_frontend_process_name(self):
        """Procfile.dev has a 'frontend:' process entry."""
        procfile = _PROJECT_ROOT / "Procfile.dev"
        content = procfile.read_text(encoding="utf-8")
        assert "frontend:" in content, "Procfile.dev must have a 'frontend:' process"

    def test_makefile_api_target_runs_uvicorn(self):
        """Makefile dev-api target runs uvicorn — the API server process."""
        makefile = _PROJECT_ROOT / "Makefile"
        assert makefile.exists(), "Makefile not found at project root"
        content = makefile.read_text(encoding="utf-8")
        assert "uvicorn" in content, "Makefile dev-api target must run uvicorn"

    def test_makefile_frontend_target_runs_vite(self):
        """Makefile dev-frontend target runs vite — the frontend dev server process."""
        makefile = _PROJECT_ROOT / "Makefile"
        content = makefile.read_text(encoding="utf-8")
        assert "vite" in content, "Makefile dev-frontend target must run vite"

    def test_procfile_dev_has_no_sync_worker_process(self):
        """Procfile.dev does not contain any sync worker, db, or watcher process entry."""
        procfile = _PROJECT_ROOT / "Procfile.dev"
        content = procfile.read_text(encoding="utf-8")
        for disallowed in ("sync", "worker", "watcher", "sqlite", "db:"):
            assert disallowed not in content.lower(), (
                f"Procfile.dev contains '{disallowed}' — TICKET-035 removed the sync worker"
            )

    def test_makefile_dev_target_uses_honcho_with_procfile(self):
        """Makefile 'dev' target uses honcho with Procfile.dev — no direct db or sync commands."""
        makefile = _PROJECT_ROOT / "Makefile"
        assert makefile.exists(), "Makefile not found at project root"
        content = makefile.read_text(encoding="utf-8")
        assert "honcho" in content, "Makefile 'dev' target should use honcho"
        assert "Procfile.dev" in content, "Makefile should reference Procfile.dev"

    def test_makefile_has_no_db_or_sync_targets(self):
        """Makefile has no db-migrate, db-init, sync, or watcher targets."""
        makefile = _PROJECT_ROOT / "Makefile"
        content = makefile.read_text(encoding="utf-8")
        for disallowed in ("db-migrate", "db-init", "sync-worker", "run-watcher"):
            assert disallowed not in content, (
                f"Makefile still has '{disallowed}' target — should be removed by TICKET-035"
            )


# ===========================================================================
# 7. TICKET FILTERING AND SINGLE-TICKET ENDPOINT
# ===========================================================================

class TestTicketEndpointIntegration:
    """Integration tests for ticket filtering and detail endpoint."""

    async def test_get_tickets_status_filter_returns_only_matching_tickets(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/tickets?status=in_progress returns only in_progress tickets."""
        _write_ticket(patched_dirs["tickets"], "TICKET-001", "Active", status="in_progress")
        _write_ticket(patched_dirs["tickets"], "TICKET-002", "Waiting", status="backlog")
        _write_ticket(patched_dirs["tickets"], "TICKET-003", "Done", status="done")

        response = await client.get("/api/tickets?status=in_progress")
        assert response.status_code == 200
        tickets = response.json()["data"]
        assert len(tickets) == 1
        assert tickets[0]["id"] == "TICKET-001"
        assert tickets[0]["status"] == "in_progress"

    async def test_get_tickets_blocked_filter_returns_only_blocked_tickets(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/tickets?blocked=true returns only blocked tickets."""
        _write_ticket(patched_dirs["tickets"], "TICKET-001", "Stuck", blocked=True)
        _write_ticket(patched_dirs["tickets"], "TICKET-002", "Fine", blocked=False)

        response = await client.get("/api/tickets?blocked=true")
        tickets = response.json()["data"]
        assert len(tickets) == 1
        assert tickets[0]["blocked"] is True

    async def test_get_single_ticket_returns_ticket_with_messages_and_adrs_keys(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/tickets/{id} returns the ticket with empty messages and adrs lists when none exist."""
        _write_ticket(patched_dirs["tickets"], "TICKET-001", "Solo ticket")

        response = await client.get("/api/tickets/TICKET-001")
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["id"] == "TICKET-001"
        assert "messages" in data
        assert "adrs" in data
        assert isinstance(data["messages"], list)
        assert isinstance(data["adrs"], list)

    async def test_get_single_ticket_returns_404_for_missing_ticket(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/tickets/{id} returns 404 when the ticket file does not exist."""
        response = await client.get("/api/tickets/TICKET-GHOST")
        assert response.status_code == 404

    async def test_get_single_ticket_includes_messages_from_matching_directory(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/tickets/{id} includes messages found in .claude/board/messages/{id}/."""
        _write_ticket(patched_dirs["tickets"], "TICKET-050", "With messages")
        msg_dir = patched_dirs["messages"] / "TICKET-050"
        msg_dir.mkdir()
        (msg_dir / "050-test-kai-to-pm-ada.md").write_text(
            "---\nfrom: test-kai\nto: pm-ada\nticket: TICKET-050\n"
            "type: handoff\nrequires_response: false\n---\nTest message.\n",
            encoding="utf-8",
        )

        response = await client.get("/api/tickets/TICKET-050")
        data = response.json()["data"]
        assert len(data["messages"]) == 1
        assert data["messages"][0]["from_agent"] == "test-kai"


# ===========================================================================
# 8. ADR DETAIL ENDPOINT
# ===========================================================================

class TestAdrEndpointIntegration:
    """Integration tests for ADR list and detail endpoints."""

    async def test_get_adrs_status_filter_returns_only_matching_adrs(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/adrs?status=accepted returns only accepted ADRs."""
        (patched_dirs["adrs"] / "ADR-001.md").write_text(
            "---\ntitle: Accepted\nstatus: accepted\ndate: 2026-03-01\n---\nBody.\n",
            encoding="utf-8",
        )
        (patched_dirs["adrs"] / "ADR-002.md").write_text(
            "---\ntitle: Proposed\nstatus: proposed\ndate: 2026-03-02\n---\nBody.\n",
            encoding="utf-8",
        )

        response = await client.get("/api/adrs?status=accepted")
        adrs = response.json()["data"]
        assert len(adrs) == 1
        assert adrs[0]["status"] == "accepted"

    async def test_get_single_adr_returns_404_for_missing_adr(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/adrs/{id} returns 404 when the ADR file does not exist."""
        response = await client.get("/api/adrs/ADR-GHOST")
        assert response.status_code == 404

    async def test_get_single_adr_includes_related_ticket_when_ticket_field_set(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/adrs/{id} includes related_ticket when the ADR references a known ticket."""
        _write_ticket(patched_dirs["tickets"], "TICKET-060", "The referenced ticket")
        (patched_dirs["adrs"] / "ADR-010.md").write_text(
            "---\ntitle: Related\nstatus: accepted\ndate: 2026-03-22\nticket: TICKET-060\n---\nBody.\n",
            encoding="utf-8",
        )

        response = await client.get("/api/adrs/ADR-010")
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["related_ticket"] is not None
        assert data["related_ticket"]["id"] == "TICKET-060"

    async def test_get_single_adr_related_ticket_is_none_when_no_ticket_field(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/adrs/{id} returns related_ticket=null when ADR has no ticket reference."""
        (patched_dirs["adrs"] / "ADR-011.md").write_text(
            "---\ntitle: Standalone\nstatus: accepted\ndate: 2026-03-22\n---\nBody.\n",
            encoding="utf-8",
        )

        response = await client.get("/api/adrs/ADR-011")
        data = response.json()["data"]
        assert data["related_ticket"] is None


# ===========================================================================
# 9. MESSAGES ENDPOINT
# ===========================================================================

class TestMessagesEndpointIntegration:
    """Integration tests for the messages grouped and thread endpoints."""

    async def test_get_messages_ticket_thread_returns_messages_sorted_by_timestamp(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/messages/ticket/{id} returns messages sorted chronologically."""
        msg_dir = patched_dirs["messages"] / "TICKET-070"
        msg_dir.mkdir()
        # Write two files — filesystem mtime determines timestamp ordering
        f1 = msg_dir / "001-agent-a-to-pm-ada.md"
        f1.write_text(
            "---\nfrom: agent-a\nto: pm-ada\nticket: TICKET-070\ntype: handoff\n"
            "requires_response: false\n---\nFirst.\n",
            encoding="utf-8",
        )
        time.sleep(0.05)  # ensure distinct mtimes
        f2 = msg_dir / "002-agent-b-to-pm-ada.md"
        f2.write_text(
            "---\nfrom: agent-b\nto: pm-ada\nticket: TICKET-070\ntype: handoff\n"
            "requires_response: false\n---\nSecond.\n",
            encoding="utf-8",
        )

        response = await client.get("/api/messages/ticket/TICKET-070")
        messages = response.json()["data"]
        assert len(messages) == 2
        # Sorted by timestamp ascending — earlier file first
        assert messages[0]["from_agent"] == "agent-a"
        assert messages[1]["from_agent"] == "agent-b"

    async def test_get_messages_ticket_thread_returns_empty_list_for_unknown_ticket(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/messages/ticket/{id} returns empty list (not 404) for a ticket with no messages."""
        response = await client.get("/api/messages/ticket/TICKET-NOMESSAGES")
        assert response.status_code == 200
        assert response.json()["data"] == []

    async def test_get_messages_grouped_uses_agent_name_from_agent_file(
        self, client: AsyncClient, patched_dirs: dict
    ):
        """GET /api/messages groups messages and uses the agent_name from the agent definition file."""
        _write_agent(patched_dirs["agents"], "qa-vera", "qa-vera", model="haiku")
        msg_dir = patched_dirs["messages"] / "TICKET-080"
        msg_dir.mkdir()
        (msg_dir / "080-qa-vera-to-pm-ada.md").write_text(
            "---\nfrom: qa-vera\nto: pm-ada\nticket: TICKET-080\n"
            "type: handoff\nrequires_response: false\n---\nBody.\n",
            encoding="utf-8",
        )

        response = await client.get("/api/messages")
        groups = response.json()["data"]
        vera_group = next((g for g in groups if g["agent_id"] == "qa-vera"), None)
        assert vera_group is not None
        assert vera_group["agent_name"] == "qa-vera"
        assert vera_group["model"] == "haiku"
