import { NavLink } from "react-router-dom";
import {
  Home,
  Bot,
  ClipboardList,
  MessageSquare,
  BookOpen,
  Repeat2,
} from "lucide-react";
import type { LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { OverviewData } from "@/lib/types";

interface NavItemConfig {
  to: string;
  label: string;
  Icon: React.ComponentType<LucideProps>;
  end?: boolean;
  badgeKey?: keyof NavBadges;
}

interface NavBadges {
  messages: number;
  board: number;
  process: number;
}

function deriveBadges(data: OverviewData | undefined): NavBadges {
  if (!data) return { messages: 0, board: 0, process: 0 };
  return {
    messages: data.messages.unread,
    board: data.tickets.blocked,
    process: data.proposals.pending_human,
  };
}

const NAV_ITEMS: NavItemConfig[] = [
  { to: "/", label: "Overview", Icon: Home, end: true },
  { to: "/agents", label: "Agents", Icon: Bot },
  { to: "/board", label: "Board", Icon: ClipboardList, badgeKey: "board" },
  {
    to: "/messages",
    label: "Messages",
    Icon: MessageSquare,
    badgeKey: "messages",
  },
  { to: "/adrs", label: "ADRs", Icon: BookOpen },
  { to: "/process", label: "Process", Icon: Repeat2, badgeKey: "process" },
];

interface BadgePillProps {
  count: number;
  label: string;
}

function BadgePill({ count, label }: BadgePillProps) {
  if (count === 0) return null;
  return (
    <span
      className="ml-auto shrink-0 min-w-[1.25rem] h-5 rounded-full bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center px-1"
      aria-label={`${count} ${label}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

interface SidebarNavItemProps extends NavItemConfig {
  badgeCount: number;
  badgeLabel: string;
}

function SidebarNavItem({
  to,
  label,
  Icon,
  end,
  badgeKey,
  badgeCount,
  badgeLabel,
}: SidebarNavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2.5 rounded-md px-2 py-2 text-sm transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "bg-accent text-accent-foreground font-medium"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className="shrink-0 h-4 w-4" aria-hidden="true" />
          {/* Screen reader label always accessible (sr-only) */}
          <span className="sr-only">{label}</span>
          {/* Visual label visible on md+ */}
          <span className="hidden md:block truncate" aria-hidden="true">
            {label}
          </span>
          {/* Badge visible on md+ */}
          {badgeKey && (
            <span className="hidden md:flex ml-auto">
              <BadgePill count={badgeCount} label={badgeLabel} />
            </span>
          )}
          {/* Announce active state to screen readers */}
          {isActive && <span className="sr-only">(current page)</span>}
        </>
      )}
    </NavLink>
  );
}

/**
 * Sidebar navigation component.
 * - Polls /api/overview every 5 seconds for live badge counts.
 * - Collapses to icon-only on small screens (below md breakpoint).
 * - Highlights the active route visually and for screen readers.
 * - Fully keyboard navigable with visible focus states.
 */
export default function Sidebar() {
  const { data } = usePolling<OverviewData>({
    queryKey: "overview",
    fetcher: api.overview,
    interval: 5000,
  });

  const badges = deriveBadges(data);

  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        "flex flex-col shrink-0 border-r border-border",
        // Narrow on small screens (icon-only), wider on md+
        "w-12 md:w-52",
        "py-3"
      )}
    >
      {/* Brand label — aria-label on the nav already describes it,
          this visible span adds the visual brand identity. */}
      <span
        className="text-sm font-bold text-muted-foreground px-4 pb-3 shrink-0"
        aria-hidden="true"
      >
        AI Forge
      </span>

      <ul role="list" className="flex flex-col gap-0.5 px-2">
        {NAV_ITEMS.map(({ to, label, Icon, end, badgeKey }) => {
          const badgeCount = badgeKey ? badges[badgeKey] : 0;
          const badgeLabel =
            badgeKey === "messages"
              ? "unread messages"
              : badgeKey === "board"
              ? "blocked tickets"
              : "pending proposals";

          return (
            <li key={to}>
              <SidebarNavItem
                to={to}
                label={label}
                Icon={Icon}
                end={end}
                badgeKey={badgeKey}
                badgeCount={badgeCount}
                badgeLabel={badgeLabel}
              />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
