/** Ancho aproximado de un texto en Anton, en unidades de su tamaño de letra. */
function units(text: string): number {
  return [...text].reduce((sum, c) => sum + (/[mwMW@%]/.test(c) ? 0.78 : /[A-ZÁÉÍÓÚÑ0-9]/.test(c) ? 0.54 : /[iljI.,' ]/.test(c) ? 0.28 : 0.47), 0);
}

/** El tamaño más grande, hasta `max`, con el que el texto cabe en una línea. */
export function fitSize(text: string, width: number, max: number, min = 0): number {
  return Math.max(min, Math.min(max, width / Math.max(0.1, units(text))));
}

/** Reparte un texto en una o dos líneas, para que se lea lo más grande posible. Solo recorta si ni así cabe. */
export function fitLines(text: string, width: number, max: number, min: number): { lines: string[]; size: number } {
  const words = text.split(' ');
  let best = { lines: [text], size: fitSize(text, width, max) };
  for (let i = 1; i < words.length && best.size < max * 0.8; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const size = Math.min(...lines.map((l) => fitSize(l, width, max)));
    if (size > best.size) best = { lines, size };
  }
  if (best.size < min) {
    // Una palabra que no cabe se parte con guion, a ser posible entre sílabas y cerca del centro.
    const cuts = Array.from({ length: Math.max(0, text.length - 5) }, (_, i) => i + 3).filter((i) => !/\s/.test(text.slice(i - 3, i + 3)));
    const soft = cuts.filter((i) => /[aeiouáéíóú][^aeiouáéíóúlr][aeiouáéíóú]/i.test(text.slice(i - 1, i + 2)));
    let widest = best.size;
    for (const i of soft.length > 0 ? soft : cuts) {
      const lines = [`${text.slice(0, i)}-`, text.slice(i)];
      const size = Math.min(...lines.map((l) => fitSize(l, width, Infinity)));
      if (size > widest) { widest = size; best = { lines, size: Math.min(size, max * 0.8) }; }
    }
  }
  if (best.size >= min) return best;
  const cut = (line: string) => {
    let out = line;
    while (out.length > 1 && fitSize(`${out}…`, width, max) < min) out = out.slice(0, -1).trimEnd();
    return out === line ? line : `${out}…`;
  };
  return { lines: best.lines.map((l) => (fitSize(l, width, max) < min ? cut(l) : l)), size: min };
}
