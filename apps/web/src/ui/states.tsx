import type { ReactNode } from "react";

export function Loading({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted flex items-center gap-3 py-8" aria-live="polite">
      <span className="border-line border-t-primary h-5 w-5 animate-spin rounded-full border-2" />
      {children}
    </p>
  );
}

export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="panel text-muted space-y-2 border-dashed p-8 text-center">
      <p className="text-fg text-lg font-semibold">{title}</p>
      {children}
    </div>
  );
}
