// API Contract — TICKET-020
// Endpoint: GET /api/agents
// Request:  (none)
// Response: { data: Agent[], error: null }
// Errors:   500
//
// API Contract — TICKET-022
// Endpoint: GET /api/messages/ticket/{id}
// Request:  (none — ticket id in path)
// Response: { data: Message[], error: null }
// Errors:   404 | 500
//
// API Contract — TICKET-024
// Endpoint: GET /api/process
// Request:  ?requires_human=true|false  (optional)
//           ?reviewed=true|false        (optional)
// Response: { data: Proposal[], error: null }
// Errors:   500
//
// API Contract — TICKET-031
// Endpoint: POST /api/process/{id}/review
// Request:  (none — proposal id in path)
// Response: { data: { id: string, reviewed_at: string }, error: null }
// Errors:   404 | 500
//
// All backend endpoints return the { data, error } envelope.
// Named api.* helpers unwrap this envelope and return the payload directly.

// API base URL: empty string in dev (Vite proxy handles /api/*),
// configurable via VITE_API_BASE_URL env var for production.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly statusText: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    ...init,
  });

  if (!res.ok) {
    throw new ApiError(
      res.status,
      res.statusText,
      `API request failed: ${res.status} ${res.statusText} — ${url}`
    );
  }

  return res.json() as Promise<T>;
}

export function get<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function put<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function del<T>(path: string): Promise<T> {
  return request<T>(path, { method: "DELETE" });
}

/**
 * Backend envelope shape — every endpoint returns { data: T, error: string | null }.
 * Use apiGet() to fetch and unwrap in one step.
 */
interface ApiEnvelope<T> {
  data: T;
  error: string | null;
}

/**
 * GET with automatic envelope unwrapping.
 * Resolves with the inner `data` payload, not the raw { data, error } object.
 */
async function apiGet<T>(path: string): Promise<T> {
  const envelope = await get<ApiEnvelope<T>>(path);
  return envelope.data;
}

/**
 * POST with automatic envelope unwrapping.
 * Resolves with the inner `data` payload, not the raw { data, error } object.
 */
async function apiPost<T>(path: string, body: unknown = null): Promise<T> {
  const envelope = await post<ApiEnvelope<T>>(path, body);
  return envelope.data;
}

// Named API endpoints — all use apiGet()/apiPost() to unwrap the { data, error } envelope
export const api = {
  overview: () => apiGet<import("./types").OverviewData>("/api/overview"),
  agents: () => apiGet<import("./types").Agent[]>("/api/agents"),
  tickets: () => apiGet<import("./types").Ticket[]>("/api/tickets"),
  ticket: (id: string) => apiGet<import("./types").Ticket>(`/api/tickets/${id}`),
  messages: () => apiGet<import("./types").MessageGroup[]>("/api/messages"),
  ticketMessages: (id: string) =>
    apiGet<import("./types").Message[]>(`/api/messages/ticket/${encodeURIComponent(id)}`),
  adrs: () => apiGet<import("./types").ADR[]>("/api/adrs"),
  proposals: () => apiGet<import("./types").Proposal[]>("/api/proposals"),
  errors: () => apiGet<import("./types").ParseError[]>("/api/errors"),
  // TICKET-024: fetch process proposals with optional server-side filtering
  process: (params?: { requires_human?: boolean; reviewed?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.requires_human !== undefined) qs.set("requires_human", String(params.requires_human));
    if (params?.reviewed !== undefined) qs.set("reviewed", String(params.reviewed));
    const query = qs.toString();
    return apiGet<import("./types").Proposal[]>(`/api/process${query ? `?${query}` : ""}`);
  },
  // TICKET-031: mark a process proposal as reviewed
  reviewProposal: (id: string) =>
    apiPost<{ id: string; reviewed_at: string }>(`/api/process/${encodeURIComponent(id)}/review`, null),
} as const;

export { ApiError };
