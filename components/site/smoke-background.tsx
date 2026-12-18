/**
 * Decorative layer of slow, faint coffee steam that rises in the site background.
 * Purely visual: no pointer events, hidden from assistive tech, CSS-only animation.
 */
export function SmokeBackground() {
  return (
    <div className="smoke-bg" aria-hidden="true">
      <span className="smoke-wisp smoke-wisp-1" />
      <span className="smoke-wisp smoke-wisp-2" />
      <span className="smoke-wisp smoke-wisp-3" />
      <span className="smoke-wisp smoke-wisp-4" />
      <span className="smoke-wisp smoke-wisp-5" />
      <span className="smoke-wisp smoke-wisp-6" />
    </div>
  );
}
