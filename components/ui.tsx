import type { CSSProperties, ReactNode } from "react";

/**
 * Lightweight entrance animation: pure CSS keyframes on the compositor (opacity + transform).
 * No JS observers and no scroll listeners, so long pages stay smooth while scrolling.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  y = 20,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  const style = { "--reveal-delay": `${delay}s`, "--reveal-y": `${y}px` } as CSSProperties;
  return (
    <div className={className ? `reveal ${className}` : "reveal"} style={style}>
      {children}
    </div>
  );
}
