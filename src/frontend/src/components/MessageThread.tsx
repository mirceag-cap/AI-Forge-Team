import MessageRow from "@/components/MessageRow";
import type { Message } from "@/lib/types";

interface MessageThreadProps {
  messages: Message[];
  /**
   * Map of agent_id → model string, used to render model badges.
   * Keys are agent IDs (e.g. "fe-maya"), values are model strings (e.g. "sonnet").
   */
  agentModelMap?: Record<string, string>;
}

function isUnread(message: Message): boolean {
  return (
    message.requires_response &&
    (message.type === "question" || message.type === "blocker")
  );
}

/**
 * Threaded-by-ticket message list.
 * Renders messages in chronological order with unread highlighting.
 *
 * Reusable in:
 * - TicketDrawer (Board page) — passes showTicketLink=false since ticket is already in scope
 * - Any future drawer or detail panel that needs a ticket-scoped thread
 *
 * The parent is responsible for fetching and passing the correct messages.
 */
export default function MessageThread({
  messages,
  agentModelMap = {},
}: MessageThreadProps) {
  if (messages.length === 0) {
    return (
      <p className="text-sm text-muted-foreground italic">
        No messages for this ticket yet.
      </p>
    );
  }

  return (
    <ol role="list" className="flex flex-col gap-2">
      {messages.map((msg) => (
        <li key={msg.id}>
          <MessageRow
            message={msg}
            agentModel={agentModelMap[msg.from_agent]}
            showTicketLink={false}
            unread={isUnread(msg)}
          />
        </li>
      ))}
    </ol>
  );
}
