/**
 * Decorative fixed layer: slowly drifting coffee beans in the background.
 * Purely visual: no pointer events, hidden from assistive tech, CSS-only animation.
 */
export function CoffeeBeansBackdrop() {
  return (
    <div className="coffee-beans-bg" aria-hidden="true">
      {Array.from({ length: 14 }).map((_, i) => (
        <span key={i} className={`coffee-bean coffee-bean-${i + 1}`} />
      ))}
    </div>
  );
}
