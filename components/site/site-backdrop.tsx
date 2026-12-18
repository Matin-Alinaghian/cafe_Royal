/** 
 * Decorative fixed layer: a real, warm photo of the cafe interior behind all content.
 * Purely visual: no pointer events, hidden from assistive tech, static.
 */
export function SiteBackdrop() {
  return <div className="site-backdrop" aria-hidden="true" />;
}
