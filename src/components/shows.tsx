import type { ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
import { burst, halftone, rays } from '../lib/shapes';
import type { ThemeId } from '../lib/themes';
import { Moving, type Move } from './effects';
import { TV_BARS } from './skin';

/** Lo que se celebra. Cada cosa tiene su animación y cada tema la monta a su manera. */
export type Show = 'world' | 'universe' | 'statUp' | 'statMax' | 'linkUp' | 'linkMax' | 'linkMaxReversed' | 'unlock' | 'stats' | 'links' | 'all' | 'invert' | 'restore' | 'change';
/** Una capa a pantalla completa (dibujada en 390 × 844) y cómo se mueve. */
type Layer = Move & { draw: ReactNode };

const fill = (color: string, d: string) => <Path d={d} fill={color} />;
const line = (color: string, d: string, width = 2) => <Path d={d} fill="none" stroke={color} strokeWidth={width} />;
const CX = 195, CY = 330; // centro de lo que se celebra
const MID = [CX, CY] as const;
const spin = (ms: number, sign = 1): Move => ({ loop: 'spin', ms, pivot: MID, to: { r: 360 * sign } });
const sway = (ms: number, to: Move['to'], pivot: Move['pivot'] = MID): Move => ({ loop: 'sway', ms, pivot, to });
const grow = (at: number, ms = 600, r = 0): Move => ({ at, ms, pivot: MID, from: { s: 0.05, o: 0, r } });
const slide = (at: number, x: number, y: number, ms = 480): Move => ({ at, ms, from: { x, y } });
/** Se va: solo está al principio. */
const leave = (at: number, to: Move['to'], ms = 650, pivot?: Move['pivot']): Move => ({ at, ms, to, pivot, ease: 'in' });

/** Estrellitas repartidas siempre igual. */
const dust = (n: number, size: number, seed: number) => Array.from({ length: n }, (_, i) => { const x = ((i + seed) * 137.5) % 390, y = ((i + seed) * 223.7) % 844, r = size * (0.5 + ((i * 7) % 5) / 5); return `M${x.toFixed(0)} ${(y - r).toFixed(1)}l${(r * 0.3).toFixed(1)} ${(r * 0.7).toFixed(1)}l${(r * 0.7).toFixed(1)} ${(r * 0.3).toFixed(1)}l${(-r * 0.7).toFixed(1)} ${(r * 0.3).toFixed(1)}l${(-r * 0.3).toFixed(1)} ${(r * 0.7).toFixed(1)}l${(-r * 0.3).toFixed(1)} ${(-r * 0.7).toFixed(1)}l${(-r * 0.7).toFixed(1)} ${(-r * 0.3).toFixed(1)}l${(r * 0.7).toFixed(1)} ${(-r * 0.3).toFixed(1)}Z`; }).join('');
/** Sale del centro hacia fuera una y otra vez. */
const outward = (at: number, ms: number, r = 0): Move => ({ loop: 'spin', at, ms, pivot: MID, from: { s: 0.12, o: 0.95 }, to: { s: 1.5, o: 0, r } });
/** Al revés que `outward`: se cierra sobre el centro una y otra vez. */
const inward = (at: number, ms: number, r = 0): Move => ({ loop: 'spin', at, ms, pivot: MID, from: { s: 1.5, o: 0 }, to: { s: 0.12, o: 0.9, r } });
const twinkle = (ms: number): Move => ({ loop: 'sway', ms, pivot: MID, to: { o: 0.35, s: 1.04 } });

const HALF = 'M0 -4C14 -46 62 -92 100 -86C130 -80 124 -30 96 -4C78 12 40 12 8 8C46 14 84 44 74 78C64 108 26 92 10 48C4 28 0 14 0 6Z';
const fly = (x: number, y: number, s: number, color: string, turn = 0, key?: number) => (
  <G key={key} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} fill={color}><Path d={HALF} /><G transform="scale(-1 1)"><Path d={HALF} /></G></G>
);
const around = (n: number, radius: number, draw: (x: number, y: number, deg: number, i: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n; return draw(CX + Math.sin(a) * radius, CY - Math.cos(a) * radius, (360 * i) / n, i); });
const diamond = (r: number) => `M${CX} ${CY - r}L${CX + r} ${CY}L${CX} ${CY + r}L${CX - r} ${CY}Z`;
const circle = (r: number, color: string, x = CX, y = CY) => <Circle cx={x} cy={y} r={r} fill={color} />;
const star = (color: string, n: number, inner: number, outer: number, width = 1) => <Polygon points={burst(CX, CY, n, inner, outer, outer, width)} fill={color} />;
const wave = (y: number, dip: number) => `M-120 ${y}C-60 ${y - dip} 0 ${y + dip} 70 ${y}S200 ${y - dip} 270 ${y}S420 ${y + dip} 510 ${y}V1200H-120Z`;
/** Una fila de púas; `dir` -1 apunta hacia arriba. */
const teeth = (y: number, h: number, n: number, dir: 1 | -1) => {
  const w = 390 / n, edge = dir === 1 ? -500 : 1344;
  let d = `M0 ${edge}L0 ${y}`;
  for (let i = 0; i < n; i++) d += `L${(i + 0.5) * w} ${y + dir * h * (i % 2 ? 0.55 : 1)}L${(i + 1) * w} ${y}`;
  return `${d}L390 ${edge}Z`;
};
const side = (dir: 1 | -1, reach: number) => {
  const x0 = dir === 1 ? -20 : 410;
  return [90, 230, 400, 560, 730].map((y, i) => `M${x0} ${y - 40}L${x0 + dir * (reach + (i % 2 ? 0 : 40))} ${y}L${x0} ${y + 40}Z`).join('');
};
const swirl = (() => {
  let d = '';
  for (let k = 0; k < 5; k++) {
    const at = (t: number, off: number) => { const a = (2 * Math.PI * k) / 5 + t * 2.6 + off; const r = 20 + t * 560; return `${(CX + Math.cos(a) * r).toFixed(0)} ${(CY + Math.sin(a) * r).toFixed(0)}`; };
    const steps = Array.from({ length: 13 }, (_, i) => i / 12);
    d += `M${steps.map((t) => at(t, 0)).join('L')}L${[...steps].reverse().map((t) => at(t, 0.55)).join('L')}Z`;
  }
  return d;
})();
const chain = (y: number) => Array.from({ length: 9 }, (_, i) => `M${i * 26 - 22} ${y}a14 9 0 1 0 28 0a14 9 0 1 0 -28 0`).join('');
const TV = (x: number, y: number, w: number, color: string, key?: number) => (
  <G key={key}><Rect x={x} y={y} width={w} height={w * 0.8} rx={w * 0.14} fill="#5A3A12" /><Rect x={x + w * 0.08} y={y + w * 0.08} width={w * 0.84} height={w * 0.58} rx={w * 0.12} fill={color} /></G>
);
const paper = (x: number, y: number, turn: number, back: string, front: string) => (
  <G transform={`translate(${x} ${y}) rotate(${turn})`}><Polygon points="-46,-62 52,-66 46,64 -52,60" fill={back} /><Polygon points="-40,-56 45,-59 40,57 -45,54" fill={front} /></G>
);

export const SHOWS: Record<ThemeId, Record<Show, { base: string; layers: Layer[] }>> = {
  mariposa: {
    // Los espejos se cierran sobre la carta y dos mariposas cuelgan dormidas.
    invert: { base: '#15102A', layers: [
      ...[0, 1, 2].map((k): Layer => ({ draw: line('#6D4CB3', diamond(330), 3), ...inward(k * 1300, 3900) })),
      { draw: <>{fly(48, 660, 0.42, '#4A3183', 180)}{fly(342, 100, 0.36, '#4A3183', 172)}{fly(330, 720, 0.26, '#6D4CB3', 188)}</>, ...sway(2600, { sx: 0.96, y: 12 }) }] },
    // Vuelve la luz y las mariposas suben en corro.
    restore: { base: '#573A9B', layers: [
      { draw: fill('#6D4CB3', rays(CX, CY, 14, 900)), ...spin(52000) },
      { draw: around(8, 215, (x, y, r, i) => fly(x, y, 0.42, i % 2 ? '#CDB9F7' : '#B79BF0', r, i)), at: 700, ms: 1300, pivot: MID, from: { s: 0.1, r: -160, o: 0 } }] },
    // Un ala de cada color: lo que era y lo que empieza.
    change: { base: '#221838', layers: [
      { draw: <G transform={`translate(${CX} ${CY}) scale(3)`}><Path d={HALF} fill="#6D4CB3" /><G transform="scale(-1 1)"><Path d={HALF} fill="#35235F" /></G></G>, at: 900, ms: 1000, pivot: MID, from: { sx: 0.02, o: 0 } },
      { draw: around(12, 255, (x, y, r, i) => fly(x, y, 0.22, i % 2 ? '#B79BF0' : '#6D4CB3', r, i)), ...spin(34000) }] },
    // Dos coronas de mariposas que giran al revés, como la de la carta.
    world: { base: '#2A1C4D', layers: [{ draw: fill('#35235F', rays(CX, CY, 12, 900)), ...spin(60000) }, { draw: around(14, 205, (x, y, r, i) => fly(x, y, 0.42, i % 2 ? '#6D4CB3' : '#9A7BE0', r, i)), ...spin(40000) }, { draw: around(10, 145, (x, y, r, i) => fly(x, y, 0.26, '#CDB9F7', r, i)), ...spin(28000, -1) }] },
    // Mariposas de luz que salen de la carta.
    universe: { base: '#0E0A18', layers: [{ draw: fill('#8E7BC2', dust(60, 5, 3)), ...twinkle(2600) }, ...[0, 1, 2].map((i): Layer => ({ draw: around(9, 330, (x, y, r, k) => fly(x, y, 0.6, ['#CDB9F7', '#F3F0F8', '#9A7BE0'][i], r + i * 13, k)), ...outward(i * 1500, 4500, 60) }))] },
    // Rombos de espejo que laten y dos mariposas que cruzan.
    statUp: { base: '#4A3183', layers: [
      { draw: fill('#3E2872', 'M-70 -70H460L195 230Z M-70 914H460L195 614Z'), ms: 500, pivot: MID, from: { sy: 1.5, o: 0 } },
      ...[0, 1, 2].map((k): Layer => ({ draw: line('#B79BF0', diamond(330), 3), loop: 'spin', at: k * 1100, ms: 3300, pivot: MID, from: { s: 0.3, o: 0.8 }, to: { s: 1.45, o: 0 } })),
      ...([[60, 660, 0.4, 25, 64, -120], [332, 110, 0.34, -20, -70, 90], [340, 640, 0.24, -30, -40, -90]] as const).map(([x, y, k, r, dx, dy], n): Layer => ({ draw: fly(x, y, k, '#B79BF0', r), at: 250 + n * 150, ms: 1000, pivot: [x, y], from: { x: x < CX ? -160 : 160, y: 220 }, idle: { x: dx, y: dy, r: n % 2 ? 24 : -24, ms: 4200 + n * 700 } }))] },
    // Caleidoscopio de alas que gira en los dos sentidos.
    statMax: { base: '#35235F', layers: [
      { draw: around(8, 190, (x, y, r, i) => fly(x, y, 1.15, i % 2 ? '#4A3183' : '#573A9B', r, i)), ...spin(46000) },
      { draw: around(6, 100, (x, y, r, i) => fly(x, y, 0.6, '#6D4CB3', r, i)), ...spin(30000, -1) }] },
    // Dos alas enormes se despliegan detrás de la carta.
    linkUp: { base: '#2A1C4D', layers: [
      { draw: fly(CX, CY - 10, 2.5, '#4A3183'), at: 60, ms: 900, pivot: MID, from: { sx: 0.02 } },
      { draw: fly(CX, CY - 10, 1.8, '#6D4CB3'), at: 260, ms: 900, pivot: MID, from: { sx: 0.02 } }] },
    // Un espejo tumbado: arriba la noche, abajo la luz, y una mariposa que abre las alas del revés.
    linkMaxReversed: { base: '#120C22', layers: [
      { draw: fill('#35235F', rays(CX, CY, 10, 900)), ...grow(1700, 1100, -120), idle: { r: 8, ms: 5200 } },
      { draw: fly(CX, CY, 2.7, '#6D4CB3', 180), at: 2100, ms: 700, pivot: MID, from: { sx: 0.02, o: 0 }, idle: { sx: 0.8, ms: 1500 } },
      ...[0, 1, 2].map((k): Layer => ({ draw: line('#B79BF0', diamond(330), 3), ...inward(k * 1300, 3900) })),
      { draw: around(10, 262, (x, y, r, i) => fly(x, y, 0.3, i % 2 ? '#CDB9F7' : '#9A7BE0', r + 180, i)), at: 2300, ms: 1200, pivot: MID, from: { s: 0.1, r: 160, o: 0 }, idle: { r: -12, s: 1.05, ms: 3400 } }] },
    // La crisálida: rombos que giran hasta abrirse, y las alas aletean.
    linkMax: { base: '#1E1438', layers: [
      { draw: <>{fill('#35235F', diamond(340))}{fill('#2A1C4D', diamond(270))}</>, ...grow(0, 1100, -180) },
      { draw: fly(CX, CY, 2.3, '#6D4CB3'), at: 1100, ms: 500, pivot: MID, from: { sx: 0.02, o: 0 } },
      { draw: line('#B79BF0', diamond(205) + diamond(228)), ...sway(1500, { sx: 0.55 }) }] },
    // El espejo se parte en dos.
    unlock: { base: '#CDB9F7', layers: [
      { draw: fill('#E6DBFC', rays(CX, CY, 14, 900)), ...spin(60000) },
      { draw: <>{fill('#191621', 'M-300 -300H195L240 130L160 260L232 420L168 560L215 700L195 1200H-300Z')}{line('#B79BF0', 'M195 -300L240 130L160 260L232 420L168 560L215 700L195 1200', 4)}</>, ...leave(1050, { x: -560, r: -8 }) },
      { draw: fill('#191621', 'M690 -300H195L240 130L160 260L232 420L168 560L215 700L195 1200H690Z'), ...leave(1050, { x: 560, r: 8 }) }] },
    // Un enjambre se ordena en corona.
    stats: { base: '#35235F', layers: [
      { draw: fill('#3E2872', diamond(420)), ...sway(4000, { s: 1.1 }) },
      { draw: around(12, 178, (x, y, r, i) => fly(x, y, 0.26, i % 2 ? '#B79BF0' : '#9A7BE0', r, i)), at: 100, ms: 1500, pivot: MID, from: { s: 3, r: -200, o: 0 } },
      { draw: around(16, 270, (x, y, r, i) => fly(x, y, 0.2, '#6D4CB3', r, i)), ...spin(50000, -1) }] },
    // Hilos de seda que bajan y se mecen.
    links: { base: '#221838', layers: [
      { draw: line('#6D4CB3', [20, 74, 120, 270, 322, 372].map((x, i) => `M${x} -20C${x + 60} 200 ${x - 60} 420 ${x + (i % 2 ? 30 : -30)} 900`).join(''), 2.5), at: 0, ms: 1300, pivot: [CX, 0], from: { sy: 0 } },
      { draw: line('#9A7BE0', [46, 98, 295, 348].map((x) => `M${x} -20C${x - 50} 260 ${x + 50} 520 ${x} 900`).join(''), 1.5), ...sway(5200, { x: 18 }) },
      { draw: <>{fly(46, 640, 0.3, '#B79BF0', 14)}{fly(344, 700, 0.36, '#9A7BE0', -14)}{fly(330, 90, 0.26, '#B79BF0', 20)}</>, ...sway(900, { sx: 0.93, y: -10 }) }] },
    // Una mariposa que ocupa la pantalla entera, sobre su caleidoscopio.
    all: { base: '#191621', layers: [
      { draw: around(10, 260, (x, y, r, i) => fly(x, y, 1, i % 2 ? '#2A1C4D' : '#35235F', r, i)), ...spin(40000) },
      { draw: fly(CX, CY, 3, '#6D4CB3'), at: 500, ms: 1200, pivot: MID, from: { s: 0.1, sx: 0.05, r: 180 } },
      { draw: fly(CX, CY, 1.9, '#9A7BE0'), ...sway(1100, { sx: 0.7 }) }] },
  },
  espinas: {
    // Las púas bajan del techo y una corona se cierra.
    invert: { base: '#140704', layers: [
      { draw: star('#33140A', 26, 215, 300, 0.7), ...spin(48000, -1) },
      { draw: fill('#6B2A0C', teeth(120, 230, 6, 1)), ...slide(300, 0, -620, 900) }, { draw: fill('#33140A', teeth(60, 180, 9, 1)), ...slide(600, 0, -520, 700) },
      { draw: fill('#8F330A', dust(24, 5, 9)), ...sway(2400, { y: 40, o: 0.3 }) }] },
    // El fuego prende y las púas se retiran.
    restore: { base: '#E8640F', layers: [
      { draw: fill('#F59331', rays(CX, CY, 22, 900)), ...spin(46000) },
      { draw: star('#D9560F', 24, 200, 262, 0.7), ...grow(900, 700, 90) },
      { draw: fill('#120805', teeth(230, 230, 7, 1)), ...leave(500, { y: -620 }, 900) }, { draw: fill('#120805', teeth(520, 230, 7, -1)), ...leave(500, { y: 720 }, 900) }] },
    // Una hoguera donde arde la carta de antes.
    change: { base: '#33140A', layers: ([['#8F330A', 430, 330, 4], ['#D9560F', 560, 280, 5], ['#F59331', 680, 210, 6], ['#120805', 790, 110, 9]] as const).map(([c, y, h, n], i): Layer => ({ draw: fill(c, teeth(y, h, n, -1)), at: 200 + i * 150, ms: 600, pivot: [CX, 844], from: { sy: 0 }, idle: { sy: i % 2 ? 0.86 : 1.1, x: i % 2 ? 9 : -9, ms: 900 + i * 260 } })) },
    // La corona de espinas se abre y deja pasar el sol.
    world: { base: '#8F330A', layers: [{ draw: fill('#D9560F', rays(CX, CY, 22, 900)), ...spin(46000) }, { draw: <><Circle cx={CX} cy={CY} r={250} fill="none" stroke="#120805" strokeWidth={26} />{star('#120805', 30, 236, 300, 0.7)}<Circle cx={CX} cy={CY} r={236} fill="#C24A0C" /></>, at: 200, ms: 900, pivot: MID, from: { s: 0.2, r: -140 }, idle: { r: 14, s: 1.03, ms: 4200 } }] },
    // Lanzas de luz.
    universe: { base: '#0A0402', layers: [{ draw: fill('#C98A4B', dust(60, 5, 5)), ...twinkle(1900) }, { draw: star('#5A210A', 16, 60, 640, 0.35), ...spin(40000) }, ...[0, 1].map((i): Layer => ({ draw: star(i ? '#F7E6D0' : '#E8640F', 24, 250, 330, 0.25), ...outward(i * 1400, 2800) }))] },
    // Púas que se clavan por los lados.
    statUp: { base: '#C24A0C', layers: [
      { draw: fill('#8F330A', rays(CX, 360, 18, 900)), ...spin(70000) },
      { draw: fill('#120805', 'M-70 -70H460V200H390L362 200L338 60L300 140L262 34L195 86L128 34L90 140L52 60L28 200H-70Z M-70 914H460V640H390L366 740L342 610L306 756L268 694L238 770L195 712L152 770L122 694L84 756L48 610L24 740L0 640H-70Z'), ms: 420, pivot: MID, from: { sy: 1.8 } },
     { draw: fill('#120805', side(1, 46)), ...slide(260, -140, 0, 260) }, { draw: fill('#120805', side(-1, 46)), ...slide(400, 140, 0, 260) }] },
    // El suelo se levanta en tres filas de lanzas.
    statMax: { base: '#5A210A', layers: [
      { draw: fill('#8F330A', rays(CX, CY, 20, 900)), ...spin(60000) },
      { draw: fill('#7A2C08', teeth(620, 420, 6, -1)), ...slide(120, 0, 640, 420) }, { draw: fill('#3B1608', teeth(690, 330, 9, -1)), ...slide(380, 0, 640, 420) }, { draw: fill('#120805', teeth(770, 220, 13, -1)), ...slide(640, 0, 640, 420) }] },
    // Zarzas que crecen en diagonal hasta cruzarse.
    linkUp: { base: '#2A0F06', layers: [
      { draw: fill('#8F3A0E', 'M-40 560C90 520 250 180 440 90C270 210 110 560 -40 580Z M70 478L52 430L98 446Z M150 372L128 322L176 344Z M236 262L226 208L266 236Z M112 460L150 486L140 436Z M200 344L244 366L228 316Z'), at: 60, ms: 700, pivot: [0, 560], from: { s: 0 } },
      { draw: fill('#6B2A0C', 'M430 620C300 560 140 220 -50 140C120 250 260 600 430 640Z M318 520L356 486L300 482Z M232 402L272 366L212 366Z M146 290L182 248L124 262Z M290 510L262 548L270 494Z'), at: 260, ms: 700, pivot: [390, 620], from: { s: 0 } }] },
    // El fuego cuelga del techo como una lámpara, y detrás se abre un sol de espinas.
    linkMaxReversed: { base: '#0E0503', layers: [
      { draw: <>{star('#8F330A', 24, 230, 390, 0.5)}{star('#D9560F', 24, 200, 290, 0.6)}{circle(190, '#1C0C06')}</>, ...grow(2100, 800, 120), idle: { r: -14, s: 1.04, ms: 4200 } },
      { draw: line('#6B2A0C', `M${CX} -70V${CY}`, 7) , at: 250, ms: 480, pivot: [CX, -70], from: { sy: 0 } },
      ...([['#6B2A0C', 90, 250, 5], ['#D9560F', 40, 210, 7], ['#F59331', 0, 150, 9]] as const).map(([c, y, h, n], i): Layer => ({ draw: fill(c, teeth(y, h, n, 1)), at: 1500 + i * 220, ms: 650, pivot: [CX, 0], from: { sy: 0 }, idle: { sy: i % 2 ? 0.8 : 1.14, x: i % 2 ? 8 : -8, ms: 900 + i * 260 } })),
      { draw: fill('#120805', teeth(790, 120, 9, -1)), ...slide(300, 0, 260, 500) }] },
    // Dos coronas de espinas que giran al revés una de otra.
    linkMax: { base: '#1C0C06', layers: [{ draw: star('#6B2A0C', 28, 215, 330, 0.8), ...spin(36000) }, { draw: <>{star('#A8460F', 20, 170, 262, 0.7)}{circle(166, '#120805')}</>, ...spin(24000, -1) }, { draw: fill('#120805', teeth(60, 130, 8, 1) + teeth(790, 130, 8, -1)), at: 300, ms: 500, pivot: MID, from: { sy: 1.9 } }] },
    // Unas fauces que se abren.
    unlock: { base: '#E8640F', layers: [
      { draw: fill('#F59331', rays(CX, CY, 24, 900)), ...spin(50000) },
      { draw: fill('#120805', teeth(320, 180, 7, 1)), ...leave(1050, { y: -720 }) }, { draw: fill('#1C0C06', teeth(420, 180, 7, -1)), ...leave(1050, { y: 720 }) }] },
    // Cuchillas que caen del cielo, una tras otra.
    stats: { base: '#3B1608', layers: [
      { draw: star('#5A210A', 9, 150, 700, 0.5), ...spin(80000) },
      ...[28, 92, 298, 362].map((x, i): Layer => ({ draw: fill(i % 2 ? '#A8460F' : '#D9560F', `M${x - 17} -400H${x + 17}V${300 + (i % 3) * 90}L${x} ${400 + (i % 3) * 90}L${x - 17} ${300 + (i % 3) * 90}Z`), ...slide(200 + i * 170, 0, -900, 300) }))] },
    // Cadenas que se rompen hacia los lados.
    links: { base: '#33140A', layers: [
      { draw: fill('#4A1C0A', side(1, 120) + side(-1, 120)), ...sway(3000, { sx: 0.85 }) },
      { draw: line('#D9560F', [150, 330, 510, 690].map(chain).join(''), 6), at: 900, ms: 700, to: { x: -170, r: 5 } },
      { draw: <G transform="translate(195 0)">{line('#D9560F', [150, 330, 510, 690].map(chain).join(''), 6)}</G>, at: 900, ms: 700, to: { x: 170, r: -5 } }] },
    // Eclipse: un sol negro con púas por los cuatro lados.
    all: { base: '#8F330A', layers: [
      { draw: fill('#C24A0C', rays(CX, CY, 26, 900)), ...spin(40000) },
      { draw: <>{star('#120805', 32, 205, 300, 0.95)}{circle(207, '#120805')}{circle(192, '#3B1608')}</>, at: 500, ms: 900, pivot: MID, from: { s: 4, r: 90, o: 0 } },
      { draw: fill('#120805', teeth(40, 150, 9, 1) + teeth(800, 190, 9, -1)), at: 1300, ms: 350, pivot: MID, from: { sy: 2 } }, { draw: fill('#120805', side(1, 30) + side(-1, 30)), at: 1500, ms: 350, pivot: MID, from: { sx: 1.8 } }] },
  },
  marea: {
    // El mar queda arriba: todo cuelga del revés.
    invert: { base: '#020A24', layers: [
      ...([['#08205F', 470, 40, 46], ['#0B2D80', 610, 34, -54], ['#0D3A9E', 720, 28, 40]] as const).map(([c, y, dip, x], i): Layer => ({ draw: <G transform="rotate(180 195 422)">{fill(c, wave(y, dip))}</G>, ...slide(200 + i * 160, 0, -520, 1100), idle: { x, y: i % 2 ? 10 : -10, ms: 4200 + i * 500 } })),
      { draw: line('#38D3F5', [[42, 640, 12], [96, 740, 7], [350, 690, 15], [320, 780, 8]].map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join(''), 2), ...sway(4200, { y: 44, o: 0.4 }) }] },
    // Se sale a la superficie, con el sol delante.
    restore: { base: '#38BDF0', layers: [
      { draw: <>{circle(285, '#7ADDF8')}{circle(215, '#BFF1FC')}</>, ...grow(500, 1000), idle: { s: 1.06, ms: 3400 } },
      { draw: fill('#0F6FE0', wave(560, 34)), at: 100, ms: 1300, pivot: [CX, 844], from: { sy: 3 }, idle: { x: 50, ms: 4200 } }, { draw: fill('#0B4BB3', wave(670, 30)), at: 0, ms: 1400, pivot: [CX, 844], from: { sy: 4.6 }, idle: { x: -54, ms: 3700 } }] },
    // Dos corrientes que se cruzan: una se lleva la carta y la otra trae la nueva.
    change: { base: '#051440', layers: [
      { draw: <G opacity={0.6}>{fill('#0B2D80', swirl)}</G>, ...spin(20000) },
      { draw: <G transform="rotate(180 195 422)">{fill('#0B4BB3', wave(640, 40))}</G>, ...slide(200, -60, -420, 1200), idle: { x: 60, ms: 3400 } },
      { draw: fill('#0F6FE0', wave(610, 40)), ...slide(500, 60, 420, 1200), idle: { x: -60, ms: 3400 } }] },
    // Un planeta con sus anillos sobre el mar.
    world: { base: '#041033', layers: [{ draw: fill('#5C86D6', dust(40, 4, 2)), ...twinkle(3000) }, { draw: <>{circle(200, '#0B4BB3')}{fill('#0F6FE0', `M${CX - 200} ${CY}C${CX - 120} ${CY - 60} ${CX - 40} ${CY + 50} ${CX + 40} ${CY - 10}S${CX + 160} ${CY - 50} ${CX + 200} ${CY}A200 200 0 0 1 ${CX - 200} ${CY}Z`)}</>, ...grow(100, 1000), idle: { r: 9, ms: 5200 } }, { draw: <Path d={`M${CX - 290} ${CY + 60}a290 70 -14 1 0 580 -120a290 70 -14 1 0 -580 120`} fill="none" stroke="#38D3F5" strokeWidth={6} />, at: 700, ms: 800, pivot: MID, from: { sx: 0, o: 0 }, idle: { sy: 0.7, ms: 4600 } }, { draw: fill('#08358C', wave(700, 34)), ...sway(3600, { x: 60 }) }] },
    // Ondas de luz sobre un mar de estrellas.
    universe: { base: '#020817', layers: [{ draw: fill('#A9EDFC', dust(80, 4.5, 1)), ...twinkle(3200) }, ...[0, 1, 2, 3].map((i): Layer => ({ draw: <Circle cx={CX} cy={CY} r={350} fill="none" stroke={i % 2 ? '#FFFFFF' : '#38D3F5'} strokeWidth={9} />, ...outward(i * 1100, 4400) })), { draw: fill('#08205F', wave(740, 26)), ...sway(4200, { x: -56 }) }] },
    // La marea sube y las olas no dejan de moverse.
    statUp: { base: '#051440', layers: [
      { draw: circle(118, '#1E4FA8', 258, 190), ...slide(0, 0, 260, 700), idle: { y: 12, ms: 5200 } },
      ...([['#0A5CC4', 376, 40, 62], ['#0B4BB3', 506, 36, -58], ['#0F6FE0', 610, 34, 54], ['#08358C', 710, 30, -50]] as const).map(([c, y, dip, x], i): Layer => ({ draw: fill(c, wave(y, dip)), ...slide(i * 70, 0, 420, 700), idle: { x, y: i % 2 ? 14 : -14, ms: 3600 + i * 500 } })),
      { draw: line('#A9EDFC', [[42, 640, 12], [66, 700, 6], [350, 590, 14], [328, 660, 7], [60, 790, 10], [336, 770, 8]].map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join(''), 1.5), ...sway(3400, { y: -46 }) }] },
    // La pantalla se inunda en tres niveles.
    statMax: { base: '#051440', layers: [
      { draw: fill('#08358C', wave(470, 40)), ...slide(100, -90, 560, 700) }, { draw: fill('#0B4BB3', wave(270, 40)), ...slide(600, 90, 760, 800) }, { draw: fill('#0A5CC4', wave(60, 40)), ...slide(1100, -90, 960, 900) },
      { draw: line('#38D3F5', [[40, 700, 16], [90, 500, 9], [350, 620, 20], [320, 180, 12], [60, 240, 14]].map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join('')), ...sway(2400, { y: -34 }) }] },
    // Ondas en el agua que se abren desde la carta.
    linkUp: { base: '#08205F', layers: [0, 1, 2].map((i): Layer => ({ draw: <Circle cx={CX} cy={CY} r={330} fill="none" stroke="#38D3F5" strokeWidth={5} />, loop: 'spin', at: i * 900, ms: 2700, pivot: MID, from: { s: 0.1, o: 0.7 }, to: { s: 1.4, o: 0 } })) },
    // Desde el fondo: el mar queda arriba y una luna hundida lo ilumina todo.
    linkMaxReversed: { base: '#030C29', layers: [
      { draw: <>{circle(262, '#0B2D80')}{circle(214, '#1553B8')}{circle(168, '#38BDF0')}</>, ...slide(500, 0, 760, 2000), idle: { s: 1.06, ms: 3400 } },
      ...[0, 1].map((i): Layer => ({ draw: <Circle cx={CX} cy={CY} r={282 + i * 34} fill="none" stroke="#A9EDFC" strokeWidth={4 - i} />, ...grow(2350 + i * 200, 800), idle: { s: 1.12, o: 0.35, ms: 2600 + i * 500 } })),
      ...([['#0A5CC4', 700, 34, 46], ['#0F6FE0', 770, 28, -50]] as const).map(([c, y, dip, x], i): Layer => ({ draw: <G transform="rotate(180 195 422)">{fill(c, wave(y, dip))}</G>, ...slide(200 + i * 200, 0, -420, 1100), idle: { x, y: i % 2 ? 10 : -10, ms: 3800 + i * 500 } })),
      { draw: line('#A9EDFC', [[42, 640, 12], [66, 740, 7], [350, 610, 15], [328, 700, 8], [96, 800, 10], [300, 790, 6]].map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join(''), 2), ...sway(2800, { y: -60, o: 0.5 }) }] },
    // Sale la luna llena y deja su reflejo en el mar.
    linkMax: { base: '#030C29', layers: [
      { draw: <>{circle(212, '#0D3A9E')}{circle(186, '#1E5FC8')}</>, ...slide(100, 0, 620, 1300) },
      { draw: fill('#08205F', wave(560, 20)), ...sway(4200, { x: 40 }) },
      { draw: line('#38D3F5', [590, 622, 654, 690, 730, 774].map((y, i) => `M${CX - 90 + i * 11} ${y}H${CX + 90 - i * 11}`).join(''), 5), at: 1100, ms: 700, pivot: [CX, 580], from: { sx: 0, o: 0 } }] },
    // El mar se abre en dos.
    unlock: { base: '#BFF1FC', layers: [
      { draw: <>{circle(300, '#D9F6FF')}{circle(225, '#FFFFFF')}</>, ...sway(3000, { s: 1.08 }) },
      { draw: fill('#0B4BB3', 'M-400 -200H195C250 -60 140 80 200 220S140 460 200 600S150 820 195 1100H-400Z'), ...leave(1050, { x: -620 }, 900) }, { draw: fill('#0F6FE0', 'M790 -200H195C250 -60 140 80 200 220S140 460 200 600S150 820 195 1100H790Z'), ...leave(1050, { x: 620 }, 900) }] },
    // Un remolino.
    stats: { base: '#051440', layers: [{ draw: fill('#0B2D80', swirl), ...spin(14000, -1) }, { draw: <G opacity={0.55}>{fill('#0F6FE0', swirl)}</G>, at: 0, ms: 1600, pivot: MID, from: { s: 0, r: 300 } }] },
    // Columnas de luz que bajan hasta el fondo.
    links: { base: '#051440', layers: [
      ...[[-10, 70], [96, 60], [226, 76], [326, 58]].map(([x, w], i): Layer => ({ draw: fill(i % 2 ? '#0D3A9E' : '#0B4BB3', `M${x + 40} -60H${x + 40 + w}L${x + w} 900H${x - 30}Z`), at: i * 180, ms: 800, pivot: [CX, 0], from: { sy: 0 } })),
      { draw: fill('#08358C', wave(720, 26)), ...sway(3000, { x: -46 }) }] },
    // Dos olas gigantes rompen a la vez bajo la luna.
    all: { base: '#030C29', layers: [
      { draw: <>{circle(265, '#0B2D80')}{circle(222, '#1553B8')}</>, ...grow(200, 1000) },
      { draw: fill('#0F6FE0', 'M-300 1100V260C-160 210 -30 250 40 350C76 402 60 452 22 460C64 520 60 640 190 1100Z'), ...slide(800, -420, 200, 900) }, { draw: fill('#0B4BB3', 'M690 1100V300C560 240 420 280 352 380C318 432 334 478 370 486C330 560 330 660 200 1100Z'), ...slide(1050, 420, 200, 900) },
      { draw: fill('#08358C', wave(690, 40)), ...sway(2600, { x: 60 }) }] },
  },
  sintonia: {
    // Se va la señal: colores apagados, nieve y una banda que no para.
    invert: { base: '#120B02', layers: [
      { draw: ['#5C5442', '#5A3A0C', '#1F4B50', '#2C4A26', '#5A2A46', '#58221A', '#22305C'].map((c, i) => <Path key={c} d={`M${(i * 390) / 7} ${470 + ((i * 3) % 4) * 40}H${((i + 1) * 390) / 7 + 1}V1000H${(i * 390) / 7}Z`} fill={c} />), at: 500, ms: 500, pivot: [CX, 844], from: { sy: 0 } },
      { draw: fill('#6B614C', Array.from({ length: 130 }, (_, i) => `M${(i * 97) % 390} ${(i * 211) % 844}h${3 + (i % 5) * 2}v3h-${3 + (i % 5) * 2}Z`).join('')), loop: 'spin', ms: 800, from: { o: 0.6 }, to: { y: -26, x: 14, o: 0.2 } },
      { draw: <Rect x={-70} y={-70} width={530} height={70} fill="#FFF8E1" opacity={0.1} />, loop: 'spin', ms: 5200, to: { y: 1100 } }] },
    // La imagen vuelve a color.
    restore: { base: '#FFCC00', layers: [
      { draw: fill('#FFB000', rays(CX, CY, 12, 900)), ...spin(44000) },
      ...TV_BARS.slice(0, 5).map((c, i): Layer => ({ draw: <Circle cx={CX} cy={CY} r={300 - i * 20} fill="none" stroke={c} strokeWidth={14} />, at: 700 + i * 110, ms: 420, pivot: MID, from: { s: 0.1, o: 0 } }))] },
    // Cambio de canal: las franjas ruedan y las teles se encienden a los lados.
    change: { base: '#241804', layers: [
      ...TV_BARS.map((c, i): Layer => ({ draw: <G opacity={0.6}>{fill(c, `M-70 ${i === 0 ? -70 : i * 121}H460V${i === 6 ? 914 : (i + 1) * 121 + 1}H-70Z`)}</G>, at: 500 + i * 70, ms: 420, pivot: [i % 2 ? 460 : -70, 422], from: { sx: 0 }, idle: { o: 0.6, ms: 1500 + i * 210 } })),
      { draw: <G opacity={0.22}>{fill('#241804', Array.from({ length: 50 }, (_, i) => `M-70 ${i * 24 - 120}H460V${i * 24 - 110}H-70Z`).join(''))}</G>, loop: 'spin', ms: 900, to: { y: 24 } },
      { draw: <>{TV(-34, 40, 120, '#34C6D3')}{TV(304, 660, 120, '#FF9100')}</>, at: 900, ms: 300, pivot: MID, from: { sy: 0.03, o: 0 } }] },
    // El globo terráqueo del parte del tiempo.
    world: { base: '#241804', layers: [{ draw: Array.from({ length: 14 }, (_, i) => { const a = (Math.PI * i) / 7, b = a + Math.PI / 14; return <Path key={i} d={`M${CX} ${CY}L${CX + Math.cos(a) * 900} ${CY + Math.sin(a) * 900}L${CX + Math.cos(b) * 900} ${CY + Math.sin(b) * 900}Z`} fill={TV_BARS[i % 7]} />; }), ...spin(44000) }, { draw: <>{circle(214, '#120B02')}{circle(200, '#34C6D3')}</>, ...grow(200, 700) }, ...[0, 1, 2].map((i): Layer => ({ draw: line('#FFF8E1', `M${CX} ${CY - 200}A200 200 0 0 1 ${CX} ${CY + 200}A200 200 0 0 1 ${CX} ${CY - 200}`, 4), at: 500, ms: 6000, loop: 'sway', pivot: MID, from: { sx: 1 - i * 0.66 }, to: { sx: -1 + i * 0.66 } }))] },
    // Nieve de la tele y barras de luz.
    universe: { base: '#0C0701', layers: [{ draw: fill('#FFF8E1', Array.from({ length: 150 }, (_, i) => `M${(i * 97) % 390} ${(i * 211) % 844}h${3 + (i % 5) * 2}v3h-${3 + (i % 5) * 2}Z`).join('')), loop: 'spin', ms: 700, from: { o: 0.5 }, to: { y: -30, x: 16, o: 0.15 } }, ...TV_BARS.map((c, i): Layer => ({ draw: <Circle cx={CX} cy={CY} r={340} fill="none" stroke={c} strokeWidth={20} />, ...outward(i * 600, 4200) }))] },
    // Barrido de líneas de la tele.
    statUp: { base: '#241804', layers: [
      ...TV_BARS.map((c, i): Layer => ({ draw: fill(c, `M${i === 0 ? -70 : (i * 390) / 7} -70H${i === 6 ? 460 : ((i + 1) * 390) / 7 + 1}V640H${i === 0 ? -70 : (i * 390) / 7}Z`), at: i * 40, ms: 380, pivot: [CX, 0], from: { sy: 0 }, idle: { sy: i % 2 ? 0.8 : 1.1, ms: 1300 + i * 170 } })),
     { draw: <G opacity={0.16}>{fill('#241804', Array.from({ length: 60 }, (_, i) => `M0 ${i * 24 - 300}H390V${i * 24 - 288}H0Z`).join(''))}</G>, loop: 'spin', ms: 700, to: { y: 24 } }] },
    // Ecualizador: siete barras que suben y rebotan.
    statMax: { base: '#241804', layers: TV_BARS.map((c, i): Layer => ({ draw: fill(c, Array.from({ length: 5 + ((i * 5) % 7) }, (_, k) => `M${i * 55 + 6} ${800 - k * 44}h47v36h-47Z`).join('')), at: i * 110, ms: 600, pivot: [CX, 844], from: { sy: 0 } })) },
    // Dos teles se acercan y se quedan juntas.
    linkUp: { base: '#4A2F08', layers: [{ draw: TV(-24, 84, 262, '#FF9100'), ...slide(60, -340, 0, 560) }, { draw: TV(152, 262, 262, '#34C6D3'), ...slide(240, 340, 0, 560) }, { draw: <G opacity={0.3}>{fill('#241804', Array.from({ length: 50 }, (_, i) => `M0 ${i * 18}h390v7H0Z`).join(''))}</G>, loop: 'sway', ms: 1200, to: { y: 9 } }] },
    // Sin señal hasta que la tele acierta el canal: entonces todo se vuelve amarillo y lo cruza una cinta de colores.
    linkMaxReversed: { base: '#120B02', layers: [
      { draw: fill('#6B614C', Array.from({ length: 130 }, (_, i) => `M${(i * 97) % 390} ${(i * 211) % 844}h${3 + (i % 5) * 2}v3h-${3 + (i % 5) * 2}Z`).join('')), loop: 'spin', ms: 800, from: { o: 0.6 }, to: { y: -26, x: 14, o: 0.2 } },
      { draw: fill('#FFCC00', 'M-70 -70H460V914H-70Z'), at: 2200, ms: 420, pivot: MID, from: { sy: 0 }, idle: { s: 1.01, ms: 4000 } },
      { draw: fill('#FFB000', rays(CX, CY, 12, 900)), at: 2560, ms: 500, pivot: MID, from: { o: 0 }, idle: { r: 12, ms: 4200 } },
      ...TV_BARS.map((c, i): Layer => ({ draw: line(c, `M-75 ${560 + i * 24}C110 ${330 + i * 24} 280 ${800 + i * 24} 465 ${560 + i * 24}`, 25), at: 2500 + i * 80, ms: 620, from: { x: i % 2 ? 560 : -560 }, idle: { y: i % 2 ? 12 : -12, ms: 1500 + i * 160 } }))] },
    // Un arcoíris de siete aros que se enciende de dentro afuera.
    linkMax: { base: '#241804', layers: TV_BARS.map((c, i): Layer => ({ draw: <Circle cx={CX} cy={CY} r={190 + i * 32} fill="none" stroke={c} strokeWidth={24} />, at: 200 + i * 130, ms: 420, pivot: MID, from: { s: 0.1, o: 0 } })) },
    // La tele se enciende: una línea blanca y después la imagen.
    unlock: { base: '#FFCC00', layers: [
      { draw: fill('#FFB000', rays(CX, CY, 12, 900)), ...spin(50000) },
      { draw: fill('#120B02', `M-20 -400H410V${CY + 1}H-20Z`), ...leave(1050, { sy: 0 }, 420, [CX, 0]) }, { draw: fill('#120B02', `M-20 ${CY}H410V1300H-20Z`), ...leave(1050, { sy: 0 }, 420, [CX, 844]) },
      { draw: <Rect x={-20} y={CY - 4} width={430} height={8} fill="#FFFFFF" />, at: 500, ms: 420, pivot: MID, from: { sx: 0 }, to: { sy: 0 }, ease: 'pass' }] },
    // Carta de ajuste que se monta y gira.
    stats: { base: '#4A2F08', layers: [
      { draw: <G opacity={0.5}>{line('#8A6A2A', Array.from({ length: 22 }, (_, i) => `M0 ${i * 39}H390M${i * 39} 0V844`).join(''), 2)}</G>, at: 0, ms: 500, from: { o: 0 } },
      { draw: TV_BARS.map((c, i) => { const a = (2 * Math.PI * i) / 7, b = a + (2 * Math.PI) / 7; return <Path key={c} d={`M${CX} ${CY}L${CX + Math.cos(a) * 192} ${CY + Math.sin(a) * 192}A192 192 0 0 1 ${CX + Math.cos(b) * 192} ${CY + Math.sin(b) * 192}Z`} fill={c} />; }), at: 200, ms: 1200, pivot: MID, from: { s: 0, r: 360 } },
      { draw: circle(166, '#241804'), ...grow(500, 500) }] },
    // Una pared de teles que se van encendiendo.
    links: { base: '#120B02', layers: Array.from({ length: 6 }, (_, i): Layer => ({ draw: [0, 1, 2].map((k) => TV(k * 130 + 4, i * 142 + 6, 122, ['#6B4E12', '#7A3F05', '#1C5F66', '#2E5F27', '#6E2C50', '#6E2217', '#213C74'][(i * 3 + k) % 7], k)), at: ((i * 5) % 6) * 160, ms: 260, pivot: [CX, i * 142 + 60], from: { sy: 0.03, o: 0 } })) },
    // Todos los canales a la vez: un disco de colores que ocupa la pantalla.
    all: { base: '#241804', layers: [
      { draw: Array.from({ length: 14 }, (_, i) => { const a = (Math.PI * i) / 7, b = a + Math.PI / 7; return <Path key={i} d={`M${CX} ${CY}L${CX + Math.cos(a) * 900} ${CY + Math.sin(a) * 900}L${CX + Math.cos(b) * 900} ${CY + Math.sin(b) * 900}Z`} fill={TV_BARS[i % 7]} />; }), ...spin(30000) },
      { draw: <>{circle(215, '#5A3A12')}{circle(200, '#241804')}</>, at: 500, ms: 700, pivot: MID, from: { s: 5 } },
      { draw: line('#FFCC00', `M${CX} 118V150M${CX} 510V542M-17 ${CY}H15M375 ${CY}H407`, 8), ...spin(9000, -1) }] },
  },
  golpe: {
    // Una estrella boca abajo y añicos que caen del borde de arriba.
    invert: { base: '#120A0C', layers: [
      { draw: <G transform={`rotate(180 ${CX} ${CY})`}><Polygon points={burst(CX, CY, 5, 170, 380)} fill="#5E0A1E" /></G>, ...grow(700, 420, 200) },
      { draw: fill('#E0123A', 'M-70 -70H460V70L396 190L350 60L290 240L236 50L170 160L120 40L56 210L20 70L-70 150Z'), ...slide(300, 0, -420, 300) },
      { draw: fill('#FFF6F2', 'M40 640L84 700L22 716Z M340 610L372 668L322 674Z M306 760L352 742L340 806Z M70 780L96 818L48 826Z'), at: 900, ms: 400, pivot: MID, from: { s: 0.1, r: -60 } }] },
    // Todo vuelve a su sitio de un golpe.
    restore: { base: '#E0123A', layers: [
      { draw: fill('#A80A2A', rays(CX, CY, 16, 900)), ...spin(36000) },
      { draw: star('#120A0C', 12, 236, 300), at: 1150, ms: 320, pivot: MID, from: { s: 0, r: -50 } }, { draw: star('#FFF6F2', 12, 214, 276), at: 1230, ms: 320, pivot: MID, from: { s: 0, r: 50 } }, { draw: star('#120A0C', 12, 200, 258), at: 1310, ms: 320, pivot: MID, from: { s: 0, r: -50 } }] },
    // El papel de antes se parte y debajo hay otro color.
    change: { base: '#1B2A6B', layers: [
      { draw: fill('#0E1740', halftone(384, 8, 20, 17, 7.5, 0.36)), ...sway(4000, { x: -12 }) },
      { draw: fill('#E0123A', 'M-300 -300H232L170 90L236 260L150 430L224 610L160 1200H-300Z'), at: 700, ms: 380, to: { x: -170, r: -3 } },
      { draw: fill('#FFC933', 'M700 -300H232L170 90L236 260L150 430L224 610L160 1200H700Z'), at: 700, ms: 380, to: { x: 190, r: 4 } },
      { draw: <>{paper(42, 90, -14, '#120A0C', '#FFF6F2')}{paper(350, 760, 12, '#FFF6F2', '#120A0C')}</>, at: 1300, ms: 300, pivot: MID, from: { s: 2.6, r: 30, o: 0 } }] },
    // Carteles en estrella, uno tras otro.
    world: { base: '#A80A2A', layers: [{ draw: fill('#E0123A', rays(CX, CY, 18, 900)), ...spin(26000) }, ...([['#120A0C', 330], ['#FFC933', 268], ['#120A0C', 250]] as const).map(([c, r], i): Layer => ({ draw: star(c, 10, r * 0.8, r), at: 150 + i * 160, ms: 460, pivot: MID, from: { s: 0, r: 120 }, idle: { r: i % 2 ? -10 : 10, s: 1.03, ms: 2600 } }))] },
    // Un túnel de estrellas.
    universe: { base: '#0A0506', layers: [{ draw: fill('#FFF6F2', dust(60, 6, 4)), ...twinkle(1700) }, ...['#E0123A', '#FFF6F2', '#120A0C', '#E0123A', '#FFC933'].map((c, i): Layer => ({ draw: <Polygon points={burst(CX, CY, 5, 170, 360)} fill="none" stroke={c} strokeWidth={26} />, ...outward(i * 800, 4000, 50) }))] },
    // Dos tajos en diagonal.
    statUp: { base: '#E0123A', layers: [
      { draw: fill('#A80A2A', rays(CX, CY, 14, 900)), ...spin(50000) },
      { draw: <>{fill('#120A0C', halftone(384, 8, 20, 17, 7.5, 0.36))}{fill('#120A0C', 'M-70 914V600L0 560L62 612L92 548L176 690L214 640L340 914Z')}</>, ...slide(0, 0, 320, 300) },
     { draw: fill('#120A0C', 'M-300 170L700 -70V-10L-300 260Z'), ...slide(80, -700, 170, 260) }, { draw: fill('#FFF6F2', 'M-300 800L700 540V566L-300 850Z'), ...slide(240, 700, -180, 260) }] },
    // El cristal estalla en añicos.
    statMax: { base: '#120A0C', layers: [
      { draw: fill('#5E0A1E', rays(CX, CY, 12, 900)), ...spin(50000) },
      { draw: fill('#E0123A', 'M195 330L20 60L130 -60Z M195 330L420 40L460 230Z M195 330L-60 480L-40 330Z M195 330L60 900L-60 700Z M195 330L460 620L380 860Z'), ...grow(350, 380, -30) },
      { draw: fill('#FFF6F2', 'M120 150L96 70L142 92Z M310 180L372 128L356 196Z M44 420L-6 452L34 486Z M330 520L402 546L352 590Z M150 620L118 706L180 672Z'), at: 420, ms: 700, pivot: MID, from: { s: 0.1, r: 60 }, to: { s: 1.12 } }] },
    // Tiras de papel rasgado que entran por turnos.
    linkUp: { base: '#1B2A6B', layers: [
      { draw: fill('#E0123A', 'M-200 470L100 380L140 398L330 318L600 250V460L320 520L280 508L60 590L-200 660Z'), ...slide(60, -640, 150, 380) }, { draw: fill('#0E1740', 'M-200 230L120 150L160 166L600 30V130L240 240L210 226L-200 340Z'), ...slide(220, 640, -150, 380) }] },
    // La estrella cae de punta y se clava boca abajo, dorada, entre tajos que suben.
    linkMaxReversed: { base: '#5E0A1E', layers: [
      { draw: fill('#120A0C', halftone(384, 8, 20, 17, 7.5, 0.36)), ...sway(4000, { x: -12 }) },
      { draw: fill('#120A0C', 'M-300 900L700 430V560L-300 1060Z'), ...slide(250, -700, 330, 280) }, { draw: fill('#E0123A', 'M-300 420L700 -60V60L-300 560Z'), ...slide(420, 700, -330, 280) },
      ...([['#120A0C', 520], ['#FFC933', 410], ['#120A0C', 380], ['#E0123A', 300]] as const).map(([c, r], i): Layer => ({ draw: <G transform={`rotate(180 ${CX} ${CY})`}>{star(c, 5, r * 0.5, r)}</G>, at: 1650 + i * 130, ms: 420, pivot: MID, from: { s: 3, o: 0, r: 60 }, idle: { r: i % 2 ? -5 : 5, s: 1.03, ms: 2400 } })),
      { draw: fill('#FFF6F2', 'M40 640L84 700L22 716Z M340 610L372 668L322 674Z M306 760L352 742L340 806Z M50 120L92 96L84 152Z M330 90L372 128L326 140Z'), at: 1950, ms: 400, pivot: MID, from: { s: 0.1, r: -60, o: 0 }, idle: { s: 1.08, ms: 1900 } }] },
    // Estrellas una dentro de otra, rojas y negras.
    linkMax: { base: '#120A0C', layers: [['#E0123A', 620], ['#120A0C', 500], ['#E0123A', 390], ['#120A0C', 300]].map(([c, r], i): Layer => ({ draw: star(c as string, 5, (r as number) * 0.5, r as number), at: i * 170, ms: 520, pivot: MID, from: { s: 0, r: -90 } })) },
    // El papel se rasga en diagonal.
    unlock: { base: '#FFC933', layers: [
      { draw: fill('#F2A900', halftone(400, 0, 26, 26, 12, 0.3)), ...sway(4000, { x: 12, y: 12 }) },
      { draw: <>{fill('#FFF6F2', 'M-400 -400H900V60L330 214L300 196L210 300L170 292L60 420L-400 560Z')}{fill('#E0123A', 'M-400 -400H900V42L330 196L300 178L210 282L170 274L60 402L-400 540Z')}</>, ...leave(1050, { x: -180, y: -760, r: -14 }) },
      { draw: fill('#120A0C', 'M-400 1300H900V60L330 214L300 196L210 300L170 292L60 420L-400 560Z'), ...leave(1050, { x: 180, y: 860, r: -14 }) }] },
    // Franjas que barren la pantalla desde lados alternos.
    stats: { base: '#A80A2A', layers: Array.from({ length: 6 }, (_, i): Layer => ({ draw: fill(i % 3 === 1 ? '#E0123A' : i % 3 === 2 ? '#C40F33' : '#120A0C', `M-300 ${i * 170 + 60}L700 ${i * 170 - 150}V${i * 170 - 60}L-300 ${i * 170 + 150}Z`), ...slide(i * 120, i % 2 ? 900 : -900, i % 2 ? -190 : 190, 340) })) },
    // Cartas de aviso lanzadas sobre la mesa.
    links: { base: '#8E0822', layers: [
      { draw: fill('#6E061A', halftone(400, 0, 22, 24, 11, 0.3)), ...sway(5000, { x: -10 }) },
      ...([[40, 80, -16, '#120A0C', '#FFF6F2'], [352, 110, 12, '#FFF6F2', '#120A0C'], [30, 640, 10, '#FFF6F2', '#120A0C'], [360, 600, -10, '#120A0C', '#E0123A'], [60, 800, -20, '#120A0C', '#FFF6F2'], [330, 790, 16, '#FFF6F2', '#E0123A']] as const).map(([x, y, r, a, b], i): Layer => ({ draw: paper(x, y, r, a, b), at: 150 + i * 150, ms: 320, pivot: [x, y], from: { s: 3.4, r: 140, o: 0 } }))] },
    // Todo a la vez: rayos, tajos y un estallido en blanco y negro.
    all: { base: '#E0123A', layers: [
      { draw: fill('#A80A2A', rays(CX, CY, 16, 900)), ...spin(24000) }, { draw: fill('#120A0C', 'M-300 150L700 -100V20L-300 270Z M-300 760L700 520V640L-300 900Z'), ...slide(300, -900, 220, 300) },
      { draw: star('#FFF6F2', 18, 210, 300), at: 800, ms: 420, pivot: MID, from: { s: 0, r: 60 } }, { draw: star('#120A0C', 18, 200, 280), at: 920, ms: 420, pivot: MID, from: { s: 0, r: -60 } }] },
  },
};

// Android pinta cada dibujo en una imagen de su mismo tamaño y recorta lo demás: va con margen
// para que al moverse no asome el borde, y algo reducida para no gastar memoria de más.
const EDGE = 70;
const SAVE = Platform.OS === 'android' ? { still: 0.75, round: 0.5 } : { still: 1, round: 1 };

/** El decorado animado de una celebración. */
export function Scenery({ theme, show }: { theme: ThemeId; show: Show }) {
  const { width, height } = useWindowDimensions();
  const unit = Math.max(width / 390, height / 844);
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', overflow: 'hidden' }]}>
      {SHOWS[theme][show].layers.map(({ draw, ...move }, i) => {
        // Lo que da vueltas necesita un cuadrado que cubra la pantalla en cualquier ángulo.
        const round = move.loop === 'spin' && !!move.to?.r;
        const [cx, cy] = move.pivot ?? [195, 422];
        const [x, y, w, h] = round ? [cx - 560, cy - 560, 1120, 1120] : [-EDGE, -EDGE, 390 + 2 * EDGE, 844 + 2 * EDGE];
        const save = round ? SAVE.round : SAVE.still;
        return (
          <Moving key={i} index={i} move={move}>
            <View style={{ position: 'absolute', left: width / 2 + (x - 195) * unit, top: height / 2 + (y - 422) * unit, width: w * unit * save, height: h * unit * save, transformOrigin: 'top left', transform: [{ scale: 1 / save }] }}>
              <Svg width="100%" height="100%" viewBox={`${x} ${y} ${w} ${h}`}>{draw}</Svg>
            </View>
          </Moving>
        );
      })}
    </View>
  );
}
