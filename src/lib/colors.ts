import { COLORS } from './model.ts';

function hsl(h: number, s: number, l: number): string {
  const part = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${part(0)}${part(8)}${part(4)}`.toUpperCase();
}

/** Los ocho de siempre y doce tonos, en claro y en intenso. */
export const PALETTE = [...COLORS, ...[0.78, 0.55].flatMap((l) => Array.from({ length: 12 }, (_, i) => hsl(i * 30, 0.85, l)))];

/** Lee «#3FA9F5», «3fa9f5» o «#fa0». Devuelve null si no es un color. */
export function readColor(text: string): string | null {
  const hex = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) return `#${[...hex].map((c) => c + c).join('')}`.toUpperCase();
  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex}`.toUpperCase() : null;
}

/** Los colores muy oscuros se pierden sobre el fondo de la app. */
export function isTooDark(color: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.12;
}
