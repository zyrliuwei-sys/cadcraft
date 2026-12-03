import type { ReactNode } from 'react';

/** A drawing sheet: hairline graphite border, paper margin. */
export function SheetFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="border-foreground/80 bg-sheet border p-1.5 shadow-[0_40px_80px_-40px_oklch(0.22_0.012_255/0.45)] sm:p-2.5">
        {children}
      </div>
    </div>
  );
}
