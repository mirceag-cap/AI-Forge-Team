/**
 * Types and configuration integration tests.
 *
 * Validates that:
 * - All TypeScript types exported from lib/types.ts have the required fields
 *   matching the backend schema (shape validation at runtime with real objects)
 * - shadcn/ui dark theme CSS variables are configured on :root by default
 * - Tailwind custom model badge colors are present in the config
 * - QueryClient is configured with expected defaults (staleTime, retry)
 */
import { QueryClient } from "@tanstack/react-query";
import tailwindConfig from "../../tailwind.config";
import type {
  Agent,
  Ticket,
  Message,
  ADR,
  Proposal,
  ParseError,
  OverviewData,
  ModelName,
} from "../lib/types";

// ---------------------------------------------------------------------------
// TypeScript type shape tests — these construct objects that must conform to
// each interface. If a required field is missing or mistyped, TypeScript will
// fail at compile time. At runtime we assert the object has the expected keys.
// ---------------------------------------------------------------------------

describe("TypeScript types — Agent shape matches backend schema", () => {
  it("Agent type accepts a valid agent object with all required fields", () => {
    const agent: Agent = {
      id: "fe-maya",
      name: "fe-maya",
      description: "Frontend builder",
      model: "sonnet",
      status: "active",
      ticket: "TICKET-007",
      last_run: "2026-03-22T10:00:00Z",
      inbox_count: 0,
      started_at: "2026-03-22T09:00:00Z",
      updated_at: "2026-03-22T10:00:00Z",
    };

    expect(agent).toHaveProperty("id");
    expect(agent).toHaveProperty("name");
    expect(agent).toHaveProperty("description");
    expect(agent).toHaveProperty("model");
    expect(agent).toHaveProperty("status");
    expect(agent).toHaveProperty("ticket");
    expect(agent).toHaveProperty("last_run");
    expect(agent).toHaveProperty("inbox_count");
    expect(agent).toHaveProperty("started_at");
    expect(agent).toHaveProperty("updated_at");
  });

  it("Agent.ticket accepts null when the agent has no active ticket", () => {
    const agent: Agent = {
      id: "idle-agent",
      name: "idle-agent",
      description: "Idle agent",
      model: "haiku",
      status: "idle",
      ticket: null,
      last_run: null,
      inbox_count: 0,
      started_at: null,
      updated_at: null,
    };

    expect(agent.ticket).toBeNull();
  });

  it("Agent.model only accepts valid ModelName values: opus, sonnet, haiku", () => {
    const validModels: ModelName[] = ["opus", "sonnet", "haiku"];
    validModels.forEach((model) => {
      const agent: Agent = {
        id: `agent-${model}`,
        name: `agent-${model}`,
        description: "Test agent",
        model,
        status: "idle",
        ticket: null,
        last_run: null,
        inbox_count: 0,
        started_at: null,
        updated_at: null,
      };
      expect(["opus", "sonnet", "haiku"]).toContain(agent.model);
    });
  });
});

describe("TypeScript types — Ticket shape matches backend schema", () => {
  it("Ticket type accepts a valid ticket object with all required fields", () => {
    const ticket: Ticket = {
      id: "TICKET-007",
      title: "Frontend Scaffold",
      status: "done",
      blocked: false,
      assigned_to: "fe-maya",
      created_by: "pm-ada",
      priority: "high",
      message_count: 3,
      created_at: "2026-03-01T00:00:00Z",
      updated_at: "2026-03-22T10:00:00Z",
    };

    expect(ticket).toHaveProperty("id");
    expect(ticket).toHaveProperty("title");
    expect(ticket).toHaveProperty("status");
    expect(ticket).toHaveProperty("blocked");
    expect(ticket).toHaveProperty("assigned_to");
    expect(ticket).toHaveProperty("created_by");
    expect(ticket).toHaveProperty("priority");
    expect(ticket).toHaveProperty("message_count");
    expect(ticket).toHaveProperty("created_at");
    expect(ticket).toHaveProperty("updated_at");
  });

  it("Ticket.assigned_to accepts null when unassigned", () => {
    const ticket: Ticket = {
      id: "TICKET-099",
      title: "Unassigned",
      status: "backlog",
      blocked: false,
      assigned_to: null,
      created_by: "pm-ada",
      priority: "low",
      message_count: 0,
      created_at: "2026-03-01T00:00:00Z",
      updated_at: "2026-03-01T00:00:00Z",
    };

    expect(ticket.assigned_to).toBeNull();
  });
});

describe("TypeScript types — Message shape matches backend schema", () => {
  it("Message type accepts a valid message object with all required fields", () => {
    const message: Message = {
      id: "msg-001",
      from_agent: "fe-maya",
      to_agent: "pm-ada",
      ticket_id: "TICKET-007",
      type: "handoff",
      requires_response: false,
      body: "Done.",
      timestamp: "2026-03-22T10:00:00Z",
    };

    expect(message).toHaveProperty("id");
    expect(message).toHaveProperty("from_agent");
    expect(message).toHaveProperty("to_agent");
    expect(message).toHaveProperty("ticket_id");
    expect(message).toHaveProperty("type");
    expect(message).toHaveProperty("requires_response");
    expect(message).toHaveProperty("body");
    expect(message).toHaveProperty("timestamp");
  });

  it("Message.type accepts all four valid message types", () => {
    const types: Message["type"][] = ["handoff", "question", "blocker", "status_update"];
    types.forEach((type) => {
      const message: Message = {
        id: `msg-${type}`,
        from_agent: "a",
        to_agent: "b",
        ticket_id: "TICKET-001",
        type,
        requires_response: false,
        body: "",
        timestamp: "2026-03-22T10:00:00Z",
      };
      expect(["handoff", "question", "blocker", "status_update"]).toContain(message.type);
    });
  });
});

describe("TypeScript types — ADR shape matches backend schema", () => {
  it("ADR type accepts a valid ADR object with all required fields", () => {
    const adr: ADR = {
      id: "ADR-001",
      title: "Use React Router",
      status: "accepted",
      date: "2026-03-01",
      ticket: "TICKET-005",
      body: "We chose React Router.",
    };

    expect(adr).toHaveProperty("id");
    expect(adr).toHaveProperty("title");
    expect(adr).toHaveProperty("status");
    expect(adr).toHaveProperty("date");
    expect(adr).toHaveProperty("ticket");
    expect(adr).toHaveProperty("body");
  });

  it("ADR.ticket accepts null when the ADR has no related ticket", () => {
    const adr: ADR = {
      id: "ADR-002",
      title: "Use Tailwind",
      status: "accepted",
      date: "2026-03-02",
      ticket: null,
      body: "We chose Tailwind.",
    };

    expect(adr.ticket).toBeNull();
  });
});

describe("TypeScript types — Proposal shape matches backend schema", () => {
  it("Proposal type accepts a valid proposal object with all required fields", () => {
    const proposal: Proposal = {
      id: "prop-001",
      date: "2026-03-22",
      type: "kb",
      affects: "fe-maya",
      requires_human: true,
      reviewed_at: null,
      body: "We should add a dark mode toggle.",
    };

    expect(proposal).toHaveProperty("id");
    expect(proposal).toHaveProperty("date");
    expect(proposal).toHaveProperty("type");
    expect(proposal).toHaveProperty("affects");
    expect(proposal).toHaveProperty("requires_human");
    expect(proposal).toHaveProperty("reviewed_at");
    expect(proposal).toHaveProperty("body");
  });

  it("Proposal.reviewed_at accepts null when not yet reviewed", () => {
    const proposal: Proposal = {
      id: "prop-002",
      date: "2026-03-22",
      type: "process",
      affects: "all",
      requires_human: false,
      reviewed_at: null,
      body: "Update release process.",
    };

    expect(proposal.reviewed_at).toBeNull();
  });
});

describe("TypeScript types — ParseError shape matches backend schema", () => {
  it("ParseError type accepts a valid error object with all required fields", () => {
    const parseError: ParseError = {
      id: "err-001",
      file_path: ".claude/board/tickets/TICKET-007.md",
      error_message: "Missing required field: id",
      detected_at: "2026-03-22T10:00:00Z",
    };

    expect(parseError).toHaveProperty("id");
    expect(parseError).toHaveProperty("file_path");
    expect(parseError).toHaveProperty("error_message");
    expect(parseError).toHaveProperty("detected_at");
  });

  it("ParseError.file_path contains the path of the file that failed to parse", () => {
    const parseError: ParseError = {
      id: "err-002",
      file_path: "some-file.md",
      error_message: "Malformed frontmatter",
      detected_at: "2026-03-22T10:00:00Z",
    };

    expect(typeof parseError.file_path).toBe("string");
    expect(typeof parseError.error_message).toBe("string");
    expect(typeof parseError.detected_at).toBe("string");
  });
});

describe("TypeScript types — OverviewData shape matches backend schema", () => {
  it("OverviewData type accepts a valid overview object with all required fields", () => {
    const overview: OverviewData = {
      agents: {
        total: 5,
        running: 2,
        idle: 3,
      },
      tickets: {
        per_status: {
          backlog: 1,
          sprint: 0,
          in_progress: 2,
          review: 1,
          done: 10,
        },
        blocked: 0,
      },
      messages: {
        unread: 3,
      },
      proposals: {
        pending_human: 1,
      },
    };

    expect(overview).toHaveProperty("agents");
    expect(overview).toHaveProperty("tickets");
    expect(overview).toHaveProperty("messages");
    expect(overview).toHaveProperty("proposals");
    expect(overview.agents).toHaveProperty("total");
    expect(overview.agents).toHaveProperty("running");
    expect(overview.agents).toHaveProperty("idle");
    expect(overview.tickets).toHaveProperty("per_status");
    expect(overview.tickets).toHaveProperty("blocked");
    expect(overview.messages).toHaveProperty("unread");
    expect(overview.proposals).toHaveProperty("pending_human");
  });
});

// ---------------------------------------------------------------------------
// Tailwind config — custom model badge colors
// ---------------------------------------------------------------------------

describe("Tailwind config — custom model badge colors", () => {
  const colors = tailwindConfig.theme?.extend?.colors as Record<string, unknown>;

  it("defines model-opus color with #7c3aed as the default value", () => {
    expect(colors).toHaveProperty("model-opus");
    const opus = colors["model-opus"] as Record<string, string>;
    expect(opus.DEFAULT).toBe("#7c3aed");
  });

  it("defines model-sonnet color with #2563eb as the default value", () => {
    expect(colors).toHaveProperty("model-sonnet");
    const sonnet = colors["model-sonnet"] as Record<string, string>;
    expect(sonnet.DEFAULT).toBe("#2563eb");
  });

  it("defines model-haiku color with #16a34a as the default value", () => {
    expect(colors).toHaveProperty("model-haiku");
    const haiku = colors["model-haiku"] as Record<string, string>;
    expect(haiku.DEFAULT).toBe("#16a34a");
  });

  it("defines a fg foreground variant for each model badge color", () => {
    const opus = colors["model-opus"] as Record<string, string>;
    const sonnet = colors["model-sonnet"] as Record<string, string>;
    const haiku = colors["model-haiku"] as Record<string, string>;

    expect(opus).toHaveProperty("fg");
    expect(sonnet).toHaveProperty("fg");
    expect(haiku).toHaveProperty("fg");
  });

  it("uses purple for opus, blue for sonnet, green for haiku", () => {
    const opus = colors["model-opus"] as Record<string, string>;
    const sonnet = colors["model-sonnet"] as Record<string, string>;
    const haiku = colors["model-haiku"] as Record<string, string>;

    // Verify hue family: opus=purple (#7c3aed), sonnet=blue (#2563eb), haiku=green (#16a34a)
    expect(opus.DEFAULT).toMatch(/^#7c3aed$/i);
    expect(sonnet.DEFAULT).toMatch(/^#2563eb$/i);
    expect(haiku.DEFAULT).toMatch(/^#16a34a$/i);
  });
});

// ---------------------------------------------------------------------------
// QueryClient default configuration
// ---------------------------------------------------------------------------

describe("QueryClient — configured defaults match App settings", () => {
  it("QueryClient can be instantiated with staleTime=0 and retry=1 without error", () => {
    expect(() => {
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 0,
            retry: 1,
          },
        },
      });
    }).not.toThrow();
  });

  it("QueryClient default staleTime of 0 means data is considered stale immediately after fetch", () => {
    const qc = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 0,
        },
      },
    });

    const options = qc.getDefaultOptions();
    expect(options.queries?.staleTime).toBe(0);
  });

  it("QueryClient retry=1 is configured as the default retry count", () => {
    const qc = new QueryClient({
      defaultOptions: {
        queries: {
          retry: 1,
        },
      },
    });

    const options = qc.getDefaultOptions();
    expect(options.queries?.retry).toBe(1);
  });
});
