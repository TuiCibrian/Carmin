import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { fitLines } from '../lib/fit';
import { titleFor, type Game } from '../lib/game';
import type { Theme } from '../lib/themes';
import { burst } from '../lib/shapes';
import { Shape } from './skin';
import { useTheme } from './theme';

const W = 400, H = 340, R = 116;
const NOTCH = 0.52; // profundidad del hueco entre puntas
const MIN = 0.32; // en el rango 1 la figura ya se reconoce

type LabelLine = { line: string; x: number; y: number; size: number; color: string; anchor: 'start' | 'middle' | 'end' };

/** Coloca el nombre y el rango junto a una punta, sin pisarla ni salirse del lienzo. */
function label(tip: { x: number; y: number }, name: string, title: string, color: string, theme: Theme): LabelLine[] {
  const dx = tip.x - W / 2;
  const dy = tip.y - H / 2;
  const lateral = Math.abs(dy) < R * 0.6;
  // A los lados el texto va por fuera de la punta; arriba y abajo, centrado sobre ella.
  const x = lateral ? tip.x + Math.sign(dx) * 8 : Math.abs(dx) < 1 ? tip.x : tip.x + Math.sign(dx) * 14;
  // El recorte de papel de Golpe se come parte de los lados.
  const room = lateral ? W / 2 - Math.abs(dx) - (theme.id === 'golpe' ? 19 : 10) : Math.min(130, 2 * (W / 2 - Math.abs(x - W / 2)) - 4);
  const anchor = !lateral ? 'middle' : dx < 0 ? 'end' : 'start';
  const top = fitLines(name, room / theme.wide, 15 * theme.scale, 10);
  const low = fitLines(title, room / theme.wide, 12 * theme.scale, 9);
  const lines = [...top.lines.map((line) => ({ line, size: top.size, color: theme.C.text })), ...low.lines.map((line) => ({ line, size: low.size, color }))];
  const height = lines.reduce((sum, l) => sum + l.size * 1.22, 0);
  let y = lateral ? tip.y - height / 2 : dy < 0 ? tip.y - 7 - height : tip.y + 5;
  return lines.map((l) => {
    y += l.size * 1.22;
    return { ...l, x, y: y - l.size * 0.22, anchor };
  });
}

/** Lo que hay detrás de la estrella en cada tema. No llega a los nombres, que van por fuera. */
function Behind({ theme }: { theme: Theme }): ReactNode {
  if (theme.id === 'espinas') return <><Polygon points={burst(200, 170, 20, 84, 112, 102, 0.5)} fill="#8F3A0E" /><Circle cx={200} cy={170} r={86} fill="#8F3A0E" /><Circle cx={200} cy={170} r={76} fill="#120805" /></>;
  if (theme.id === 'marea') return <><Circle cx={200} cy={170} r={82} fill="#0D3A9E" />{[94, 105, 114].map((r, i) => <Circle key={r} cx={200} cy={170} r={r} fill="none" stroke="#1D5CD0" strokeWidth={2.5 - i * 0.5} />)}</>;
  if (theme.id === 'sintonia') return <Path d={Array.from({ length: 42 }, (_, i) => `M0 ${i * 8 + 4}H400`).join('')} stroke="#2E2009" strokeWidth={3} />;
  return null;
}

/** Marco de la estrella: una tele en Sintonía y un recorte de papel en Golpe. */
function Frame({ theme, children }: { theme: Theme; children: ReactNode }) {
  if (theme.id === 'sintonia')
    return (
      <View style={{ backgroundColor: '#5A3A12', borderRadius: 26, padding: 10, paddingBottom: 0 }}>
        <View style={{ backgroundColor: '#241804', borderRadius: 38, borderWidth: 3, borderColor: '#1A1003', overflow: 'hidden' }}>{children}</View>
        <View style={{ height: 32, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 }}>
          <View style={{ gap: 4, width: 90, marginRight: 'auto' }}>{[0, 1, 2].map((i) => <View key={i} style={{ height: 2, backgroundColor: '#2E1D06' }} />)}</View>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#E5432D' }} />
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF8E1', alignItems: 'center' }}><View style={{ width: 4, height: 13, marginTop: 1, backgroundColor: '#241804' }} /></View>
        </View>
      </View>
    );
  if (theme.id === 'golpe')
    return (
      <View style={{ paddingVertical: 8 }}>
        <Shape bleed={6} draw={(w, h) => <><Polygon points={`0,22 ${w * 0.46},7 ${w},0 ${w - 5},${h * 0.48} ${w},${h - 10} ${w * 0.4},${h - 4} 3,${h} 5,${h * 0.52}`} fill="#FFF6F2" /><Polygon points={`8,29 ${w * 0.46},14 ${w - 8},8 ${w - 11},${h * 0.48} ${w - 8},${h - 17} ${w * 0.4},${h - 11} 10,${h - 8} 11,${h * 0.52}`} fill="#120A0C" /></>} />
        {/* En web, un dibujo suelto queda por debajo de lo que tiene posición absoluta: la caja lo pone encima. */}
        <View>{children}</View>
      </View>
    );
  return children;
}

/** Una estrella con una punta por estadística. Con los diez niveles abiertos se convierte en un sol. */
export function StarChart({ game }: { game: Game }) {
  const { theme, C } = useTheme();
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
    <Frame theme={theme}>
    <Svg
      width="100%"
      viewBox={`0 0 ${W} ${H}`}
      style={{ aspectRatio: W / H }}
      accessibilityLabel={stats.map((s) => `${s.stat.name}, rango ${s.rank}, ${titleFor(s.stat, s.rank)}`).join('. ')}>
      <Behind theme={theme} />
      {Array.from({ length: cap }, (_, k) => (
        <Polygon key={k} points={shape(() => radius(k + 1))} fill={k + 1 === cap ? theme.star.base : 'none'} fillOpacity={0.7} stroke={k + 1 === cap ? frame : C.line} strokeWidth={k + 1 === cap ? 3 : 1} strokeLinejoin="round" />
      ))}
      {stats.map((s, i) => {
        const p = at(i, 1);
        return <Line key={s.stat.id} x1={W / 2} y1={H / 2} x2={p.x} y2={p.y} stroke={C.line} strokeWidth={1} />;
      })}
      {theme.id === 'golpe' && <G transform="translate(6 7)"><Polygon points={shape(value)} fill={C.accent} /></G>}
      <Polygon points={shape(value)} fill={unlocked ? theme.star.sun : theme.star.fill} stroke={frame} strokeWidth={3} strokeLinejoin="round" />
      {stats.map(({ stat, glow, rank }, i) => {
        const p = at(i, value(i));
        const text = label(at(i, 1), stat.name, titleFor(stat, rank), stat.color, theme);
        return (
          <G key={stat.id}>
            {glow === 'on' && <>{[24, 17, 11].map((r, k) => <Circle key={r} cx={p.x} cy={p.y} r={r} fill={stat.color} fillOpacity={0.16 + k * 0.12} />)}<Path d={`M${p.x} ${p.y - 21}l3 18l18 3l-18 3l-3 18l-3 -18l-18 -3l18 -3Z`} fill="#FFFFFF" /></>}
            <Circle cx={p.x} cy={p.y} r={5.5} fill={glow === 'off' ? C.bg : stat.color} stroke={glow === 'off' ? stat.color : C.bg} strokeWidth={2} />
            {text.map((t) => (
              <SvgText key={t.y} x={t.x} y={t.y} fill={t.color} fontFamily={theme.font} fontSize={t.size} textAnchor={t.anchor}>{t.line}</SvgText>
            ))}
          </G>
        );
      })}
    </Svg>
    </Frame>
  );
}
