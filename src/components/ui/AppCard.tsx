import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function AppCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("bg-card border border-border rounded-xl shadow-sm", className)}>
      {children}
    </div>
  );
}
