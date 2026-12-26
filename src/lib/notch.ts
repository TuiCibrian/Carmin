/** Lo que difumina iOS por debajo de la hora y la batería. */
const BLUR = 8;
/** La franja de la hora y la batería en los iPhone más altos, y en los que tienen botón. */
const TALL = 62, SHORT = 20;

/**
 * El margen de arriba en la app instalada desde Safari. iOS 26 y 27 a veces dicen que la franja de la hora mide 0,
 * y la página queda debajo de ella (WebKit 301994 y 313800). Entonces recortan por abajo justo esa altura, y así se sabe cuánto mide.
 */
export function topInset(reported: number, screen: { width: number; height: number }, viewport: { width: number; height: number }) {
  if (viewport.width > viewport.height) return reported;
  if (reported > 0) return reported + BLUR;
  const tall = Math.max(screen.width, screen.height), cut = tall - viewport.height;
  const bar = cut >= SHORT && cut <= TALL ? cut : tall / Math.min(screen.width, screen.height) > 2 ? TALL : SHORT;
  return bar + BLUR;
}
