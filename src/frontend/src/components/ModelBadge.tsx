import { cn } from "@/lib/utils";
import type { ModelName } from "@/lib/types";

interface ModelBadgeProps {
  /** The model identifier string. Accepts ModelName values. */
  model: ModelName | string;
  className?: string;
}

const MODEL_STYLES: Record<string, { label: string; className: string }> = {
  opus: {
    label: "opus",
    className:
      "bg-purple-900/60 text-purple-200 border border-purple-700/50",
  },
  sonnet: {
    label: "sonnet",
    className:
      "bg-blue-900/60 text-blue-200 border border-blue-700/50",
  },
  haiku: {
    label: "haiku",
    className:
      "bg-green-900/60 text-green-200 border border-green-700/50",
  },
};

const FALLBACK_STYLE = {
  label: "unknown",
  className: "bg-muted text-muted-foreground border border-border",
};

/**
 * Renders a colored pill badge for a given model name.
 * opus = purple, sonnet = blue, haiku = green.
 * Reusable wherever an agent's model is displayed.
 */
export default function ModelBadge({ model, className }: ModelBadgeProps) {
  const resolved = MODEL_STYLES[model] ?? { ...FALLBACK_STYLE, label: model };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        resolved.className,
        className
      )}
      aria-label={`Model: ${resolved.label}`}
    >
      {resolved.label}
    </span>
  );
}
