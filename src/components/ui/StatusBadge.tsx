import { cn } from "@/lib/utils";
import { ReactNode } from "react";

type Tone = "success" | "danger" | "muted" | "warning" | "info";

const tones: Record<Tone, string> = {
  success: "bg-success/10 text-success border-success/20",
  danger: "bg-destructive/10 text-destructive border-destructive/20",
  muted: "bg-muted text-muted-foreground border-border",
  warning: "bg-warning/10 text-warning border-warning/20",
  info: "bg-primary-soft text-primary border-primary/20",
};

export default function StatusBadge({
  status,
  className,
  children,
}: {
  status?: "Paid" | "Unpaid" | "Draft" | string;
  className?: string;
  children?: ReactNode;
}) {
  let tone: Tone = "muted";
  if (status === "Paid") tone = "success";
  else if (status === "Unpaid") tone = "danger";
  else if (status === "Draft") tone = "muted";
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
        tones[tone],
        className
      )}
    >
      {children ?? status}
    </span>
  );
}
