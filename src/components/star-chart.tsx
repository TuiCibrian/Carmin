import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { fitLines } from '../lib/fit';
import { titleFor, type Game } from '../lib/game';
import { C, DISPLAY } from './ui';

const W = 400, H = 340, R = 116;
const NOTCH = 0.52; // profundidad del hueco entre puntas
const MIN = 0.32; // en el rango 1 la figura ya se reconoce

type LabelLine = { line: string; x: number; y: number; size: number; color: string; anchor: 'start' | 'middle' | 'end' };

/** Coloca el nombre y el rango junto a una punta, sin pisarla ni salirse del lienzo. */
function label(tip: { x: number; y: number }, name: string, title: string, color: string): LabelLine[] {
  const dx = tip.x - W / 2;
  const dy = tip.y - H / 2;
  const lateral = Math.abs(dy) < R * 0.6;
  // A los lados el texto va por fuera de la punta; arriba y abajo, centrado sobre ella.
  const x = lateral ? tip.x + Math.sign(dx) * 8 : Math.abs(dx) < 1 ? tip.x : tip.x + Math.sign(dx) * 14;
  const room = lateral ? W / 2 - Math.abs(dx) - 10 : Math.min(130, 2 * (W / 2 - Math.abs(x - W / 2)) - 4);
  const anchor = !lateral ? 'middle' : dx < 0 ? 'end' : 'start';
  const top = fitLines(name, room, 15, 10);
  const low = fitLines(title, room, 12, 9);
  const lines = [...top.lines.map((line) => ({ line, size: top.size, color: C.text as string })), ...low.lines.map((line) => ({ line, size: low.size, color }))];
  const height = lines.reduce((sum, l) => sum + l.size * 1.22, 0);
  let y = lateral ? tip.y - height / 2 : dy < 0 ? tip.y - 7 - height : tip.y + 5;
  return lines.map((l) => {
    y += l.size * 1.22;
    return { ...l, x, y: y - l.size * 0.22, anchor };
  });
}

/** Una estrella con una punta por estadística. Con los diez niveles abiertos se convierte en un sol. */
export function StarChart({ game }: { game: Game }) {
  const { stats, cap, unlocked } = game;
  const n = stats.length;
  const at = (turn: number, r: number) => {
    const a = (2 * Math.PI * turn) / n - Math.PI / 2;
    return { x: W / 2 + Math.cos(a) * R * r, y: H / 2 + Math.sin(a) * R * r };
  };
  const radius = (level: number) => MIN + ((1 - MIN) * (level - 1)) / (cap - 1);
  const value = (i: number) => radius(stats[i].rank + (stats[i].rank < cap ? stats[i].ratio : 0));
  const shape = (r: (i: number) => number) =>
    stats
      .flatMap((_, i) => {
        const middle = (r(i) + r((i + 1) % n)) / 2;
        // El sol añade un rayo corto entre cada dos puntas.
        return unlocked
          ? [at(i, r(i)), at(i + 0.25, middle * 0.6), at(i + 0.5, middle * 0.8), at(i + 0.75, middle * 0.6)]
          : [at(i, r(i)), at(i + 0.5, middle * NOTCH)];
      })
      .map((p) => `${p.x},${p.y}`)
      .join(' ');
  const frame = unlocked ? C.gold : C.text;

  return (
    <Svg
      width="100%"
      viewBox={`0 0 ${W} ${H}`}
      style={{ aspectRatio: W / H }}
      accessibilityLabel={stats.map((s) => `${s.stat.name}, rango ${s.rank}, ${titleFor(s.stat, s.rank)}`).join('. ')}>
      {Array.from({ length: cap }, (_, k) => (
        <Polygon key={k} points={shape(() => radius(k + 1))} fill={k + 1 === cap ? C.card : 'none'} fillOpacity={0.6} stroke={k + 1 === cap ? frame : C.line} strokeWidth={k + 1 === cap ? 3 : 1} strokeLinejoin="round" />
      ))}
      {stats.map((s, i) => {
        const p = at(i, 1);
        return <Line key={s.stat.id} x1={W / 2} y1={H / 2} x2={p.x} y2={p.y} stroke={C.line} strokeWidth={1} />;
      })}
      <Polygon points={shape(value)} fill={unlocked ? '#F28C00' : C.gold} stroke={frame} strokeWidth={3} strokeLinejoin="round" />
      {stats.map(({ stat, glow, rank }, i) => {
        const p = at(i, value(i));
        const text = label(at(i, 1), stat.name, titleFor(stat, rank), stat.color);
        return (
          <G key={stat.id}>
            {glow === 'on' && <Circle cx={p.x} cy={p.y} r={11} fill={stat.color} fillOpacity={0.35} />}
            <Circle cx={p.x} cy={p.y} r={5.5} fill={glow === 'off' ? C.bg : stat.color} stroke={glow === 'off' ? stat.color : C.bg} strokeWidth={2} />
            {text.map((t) => (
              <SvgText key={t.y} x={t.x} y={t.y} fill={t.color} fontFamily={DISPLAY} fontSize={t.size} textAnchor={t.anchor}>{t.line}</SvgText>
            ))}
          </G>
        );
      })}
    </Svg>
  );
}
