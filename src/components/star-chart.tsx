import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { titleFor, type Game } from '../lib/game';
import { C, DISPLAY } from './ui';

const W = 360, H = 330, R = 116;
const NOTCH = 0.52; // profundidad del hueco entre puntas
const MIN = 0.32; // en el rango 1 la figura ya se reconoce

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
        const l = at(i, 1.15);
        const dx = l.x - W / 2;
        const label = stat.name.length > 13 ? `${stat.name.slice(0, 12)}…` : stat.name;
        // Los nombres laterales se centran sobre la punta para no salirse del lienzo.
        const title = titleFor(stat, rank);
        const short = title.length > 18 ? `${title.slice(0, 17)}…` : title;
        const half = Math.max(label.length * 3.9, short.length * 3.2);
        // Arriba el texto se separa de la punta; abajo hay sitio de sobra.
        const y = l.y + (l.y < H / 2 ? -8 : 4);
        const x = Math.abs(dx) < 1 ? l.x : Math.min(W - half - 2, Math.max(half + 2, l.x + Math.sign(dx) * 14));
        return (
          <G key={stat.id}>
            {glow === 'on' && <Circle cx={p.x} cy={p.y} r={11} fill={stat.color} fillOpacity={0.35} />}
            <Circle cx={p.x} cy={p.y} r={5.5} fill={glow === 'off' ? C.bg : stat.color} stroke={glow === 'off' ? stat.color : C.bg} strokeWidth={2} />
            <SvgText x={x} y={y} fill={C.text} fontFamily={DISPLAY} fontSize={15} textAnchor="middle">{label}</SvgText>
            <SvgText x={x} y={y + 15} fill={stat.color} fontFamily={DISPLAY} fontSize={12} textAnchor="middle">{short}</SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
