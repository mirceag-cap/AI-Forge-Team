import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { LucideProps } from "lucide-react";

export interface OverviewCardSubStat {
  label: string;
  value: number;
  /** Optional color class for the count (e.g. "text-yellow-400") */
  colorClass?: string;
}

export interface OverviewCardProps {
  /** Card heading */
  title: string;
  /** Primary numeric value displayed prominently */
  value: number;
  /** Label for the primary value (used in aria) */
  valueLabel: string;
  /** Lucide icon component */
  Icon: React.ComponentType<LucideProps>;
  /** Route to navigate to when clicked */
  href: string;
  /** Secondary breakdown stats shown beneath the primary value */
  subStats?: OverviewCardSubStat[];
  /** Alert badge — shown as a colored pill (e.g. "2 blocked") */
  alert?: { count: number; label: string };
  /** Additional accessible label for the card (appended to title + value) */
  ariaDescription?: string;
}

/**
 * Reusable summary card for the Overview page.
 * - Keyboard navigable (role=button, tabIndex=0, Enter/Space triggers navigate)
 * - Subtle hover and focus-visible ring for discoverability
 * - Color is never the only signal — text labels accompany all color indicators
 */
export default function OverviewCard({
  title,
  value,
  valueLabel,
  Icon,
  href,
  subStats,
  alert,
  ariaDescription,
}: OverviewCardProps) {
  const navigate = useNavigate();

  function handleClick() {
    navigate(href);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      navigate(href);
    }
  }

  const ariaLabel = [
    title,
    `${value} ${valueLabel}`,
    alert && alert.count > 0 ? `${alert.count} ${alert.label}` : null,
    ariaDescription ?? null,
    "Navigate to details",
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative flex flex-col gap-3 rounded-lg border border-border bg-card p-4 cursor-pointer",
        "transition-colors hover:bg-accent/40 hover:border-accent",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      )}
    >
      {/* Header row: icon + title + optional alert badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium uppercase tracking-wide">
            {title}
          </span>
        </div>

        {alert && alert.count > 0 && (
          <span
            className="rounded-full bg-destructive/20 text-destructive text-xs font-semibold px-2 py-0.5"
            aria-label={`${alert.count} ${alert.label}`}
          >
            {alert.count} {alert.label}
          </span>
        )}
      </div>

      {/* Primary value */}
      <p
        className="text-3xl font-bold tabular-nums leading-none"
        aria-hidden="true"
      >
        {value}
      </p>

      {/* Sub-stats breakdown */}
      {subStats && subStats.length > 0 && (
        <ul
          className="flex flex-wrap gap-x-3 gap-y-1"
          aria-label={`${title} breakdown`}
        >
          {subStats.map((stat) => (
            <li
              key={stat.label}
              className="flex items-center gap-1 text-xs text-muted-foreground"
            >
              <span
                className={cn("font-semibold tabular-nums", stat.colorClass)}
                aria-label={`${stat.value} ${stat.label}`}
              >
                {stat.value}
              </span>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
