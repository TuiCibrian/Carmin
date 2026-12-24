/** Geometría de los temas: solo números y textos, para poder probarla sin la app. */
type Point = [number, number];
const n = (v: number) => Math.round(v * 10) / 10;
export const points = (list: Point[]): string => list.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');

/** Rectángulo con las esquinas cortadas. */
export function chamfer(w: number, h: number, cut: number, inset = 0): string {
  const c = Math.min(cut, w / 2, h / 2), a = inset, r = w - inset, b = h - inset;
  return points([[a + c, a], [r - c, a], [r, a + c], [r, b - c], [r - c, b], [a + c, b], [a, b - c], [a, a + c]]);
}

/** Rectángulo cuyos lados se hunden `depth` y cuyas esquinas salen como púas. */
export function thorn(w: number, h: number, depth: number, length: number): string {
  const d = depth, x = Math.min(length, w * 0.3), y = Math.min(length, h * 0.3);
  // En piezas estrechas no cabe la púa del centro.
  const top: Point[] = w > 90 ? [[w / 2 - 13, d], [w / 2, 1], [w / 2 + 13, d]] : [];
  const bottom: Point[] = w > 90 ? [[w / 2 + 13, h - d], [w / 2, h - 1], [w / 2 - 13, h - d]] : [];
  return points([[1, 1], [x, d], ...top, [w - x, d], [w - 1, 1], [w - d, y], [w - d, h - y], [w - 1, h - 1], [w - x, h - d], ...bottom, [x, h - d], [1, h - 1], [d, h - y], [d, y]]);
}

/** Paralelogramo: la inclinación va en píxeles para que las piezas altas no se tuerzan. */
export const slant = (w: number, h: number, by: number, x = 0, width = w - by): string => points([[x + by, 0], [x + by + width, 0], [x + width, h], [x, h]]);

/** Estrella de `count` púas alternando dos alturas. */
export function burst(cx: number, cy: number, count: number, inner: number, long: number, short = long, width = 1): string {
  const step = Math.PI / count;
  return points(Array.from({ length: count }, (_, i): Point[] => {
    const a = 2 * step * i - Math.PI / 2;
    const at = (t: number, r: number): Point => [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
    return [at(a - step * width, inner), at(a, i % 2 ? short : long), at(a + step * width, inner)];
  }).flat());
}

/** Rayos que salen de un punto hasta fuera de la pantalla. */
export function rays(cx: number, cy: number, count: number, radius: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count + 0.1, b = a + Math.PI / count;
    d += `M${n(cx)} ${n(cy)}L${n(cx + Math.cos(a) * radius)} ${n(cy + Math.sin(a) * radius)}L${n(cx + Math.cos(b) * radius)} ${n(cy + Math.sin(b) * radius)}Z`;
  }
  return d;
}

/** Trama de puntos de cómic que mengua desde la esquina superior derecha. */
export function halftone(right: number, top: number, count: number, step: number, size: number, fall: number): string {
  let d = '';
  for (let j = 0; j < count; j++)
    for (let i = 0; i < count; i++) {
      const r = size - (i + j) * fall;
      if (r > 0.7) d += `M${n(right - i * step - (j % 2) * step * 0.5 - r)} ${n(top + j * step * 0.86)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;
    }
  return d;
}

const CUTS: number[][] = [[2, 5, -4, 0, 0, -7, 6, 0], [0, 0, -2, 6, -7, 0, 3, -5], [5, 3, 0, 1, -4, -5, 0, 0]];
/** Recorte de papel: un rectángulo con las esquinas movidas unos píxeles, de tres formas distintas. */
export function scrap(w: number, h: number, variant: number, dx = 0, dy = 0): string {
  const c = CUTS[Math.abs(variant) % 3];
  return points([[dx + c[0], dy + c[1]], [dx + w + c[2], dy + c[3]], [dx + w + c[4], dy + h + c[5]], [dx + c[6], dy + h + c[7]]]);
}
