/**
 * Decorative static layer of faint warm coffee steam in the site background.
 * Painted once as gradients: no blur filters and no animation, so it never costs frames while scrolling.
 */
export function SmokeBackground() {
  return <div className="smoke-bg" aria-hidden="true" />;
}
