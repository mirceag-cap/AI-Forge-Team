// Types matching the AI Forge Team backend schema
// Backend is the source of truth — never change backend to match these types.

export type ModelName = "opus" | "sonnet" | "haiku";

export interface Agent {
  id: string;
  name: string;
  description: string;
  model: ModelName;
  status: "active" | "idle" | "blocked";
  ticket: string | null;
  last_run: string | null;
  inbox_count: number;
  started_at: string | null;
  updated_at: string | null;
}

export interface Ticket {
  id: string;
  title: string;
  status: "backlog" | "sprint" | "in_progress" | "review" | "done";
  blocked: boolean;
  assigned_to: string | null;
  created_by: string;
  priority: "low" | "medium" | "high" | "critical";
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  from_agent: string;
  to_agent: string;
  ticket_id: string;
  type: "handoff" | "question" | "blocker" | "status_update";
  requires_response: boolean;
  body: string;
  timestamp: string;
}

/** Group returned by GET /api/messages (inbox view, grouped by from_agent) */
export interface MessageGroup {
  agent_id: string;
  agent_name: string;
  model: string;
  messages: Message[];
}

export interface ADR {
  id: string;
  title: string;
  status: "proposed" | "accepted" | "deprecated" | "superseded";
  date: string;
  ticket: string | null;
  body: string;
}

export interface Proposal {
  id: string;
  date: string;
  type: "process" | "kb" | "architecture";
  affects: string;
  requires_human: boolean;
  reviewed_at: string | null;
  body: string;
}

export interface ParseError {
  id: string;
  file_path: string;
  error_message: string;
  detected_at: string;
}

export interface OverviewData {
  agents: {
    total: number;
    running: number;
    idle: number;
  };
  tickets: {
    per_status: {
      backlog: number;
      sprint: number;
      in_progress: number;
      review: number;
      done: number;
    };
    blocked: number;
  };
  messages: {
    unread: number;
  };
  proposals: {
    pending_human: number;
  };
}
