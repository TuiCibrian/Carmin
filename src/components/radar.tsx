import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { MAX_RANK, radarValue, rankFor, type Points, type Stat } from '../lib/model';
import { C, DISPLAY } from './ui';

const W = 360, H = 320, R = 108;

export function Radar({ stats, points }: { stats: Stat[]; points: Points }) {
  const at = (i: number, r: number) => {
    const a = (2 * Math.PI * i) / stats.length - Math.PI / 2;
    return { x: W / 2 + Math.cos(a) * R * r, y: H / 2 + Math.sin(a) * R * r };
  };
  const shape = (r: (i: number) => number) =>
    stats.map((_, i) => at(i, r(i))).map((p) => `${p.x},${p.y}`).join(' ');
  const value = (i: number) => radarValue(points[stats[i].id] ?? 0);

  return (
    <Svg
      width="100%"
      viewBox={`0 0 ${W} ${H}`}
      style={{ aspectRatio: W / H }}
      accessibilityLabel={stats.map((s) => `${s.name}, rango ${rankFor(points[s.id] ?? 0)}`).join('. ')}>
      {Array.from({ length: MAX_RANK }, (_, k) => (
        <Polygon key={k} points={shape(() => (k + 1) / MAX_RANK)} fill="none" stroke={k + 1 === MAX_RANK ? C.text : C.line} strokeWidth={k + 1 === MAX_RANK ? 2.5 : 1} />
      ))}
      {stats.map((s, i) => {
        const p = at(i, 1);
        return <Line key={s.id} x1={W / 2} y1={H / 2} x2={p.x} y2={p.y} stroke={C.line} strokeWidth={1} />;
      })}
      <Polygon points={shape(value)} fill={C.accent} fillOpacity={0.85} stroke={C.text} strokeWidth={2.5} strokeLinejoin="round" />
      {stats.map((s, i) => {
        const p = at(i, value(i));
        const l = at(i, 1.16);
        const dx = l.x - W / 2;
        const label = s.name.length > 13 ? `${s.name.slice(0, 12)}…` : s.name;
        // Los nombres laterales se centran sobre el vértice para no salirse del lienzo.
        const half = label.length * 3.9;
        const x = Math.abs(dx) < 1 ? l.x : Math.min(W - half - 2, Math.max(half + 2, l.x + Math.sign(dx) * 14));
        return [
          <Circle key={`c${s.id}`} cx={p.x} cy={p.y} r={5} fill={s.color} />,
          <SvgText key={`t${s.id}`} x={x} y={l.y + 4} fill={C.text} fontFamily={DISPLAY} fontSize={15} textAnchor="middle">{label}</SvgText>,
        ];
      })}
    </Svg>
  );
}
