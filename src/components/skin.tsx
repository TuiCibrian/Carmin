import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
import { burst, chamfer, halftone, points, scrap, slant, thorn } from '../lib/shapes';
import type { Theme, ThemeId } from '../lib/themes';

type Draw = (w: number, h: number) => ReactNode;

/** Un dibujo que ocupa el fondo de su contenedor y, si hace falta, sobresale `bleed` por cada lado. */
export function Shape({ draw, bleed = 0 }: { draw: Draw; bleed?: number }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      style={{ position: 'absolute', top: -bleed, left: -bleed, right: -bleed, bottom: -bleed, pointerEvents: 'none' }}
      onLayout={({ nativeEvent: { layout } }) => setSize((s) => (s && s.w === layout.width && s.h === layout.height ? s : { w: layout.width, h: layout.height }))}>
      {size && size.w > 0 && size.h > 0 && <Svg width={size.w} height={size.h}>{draw(size.w, size.h)}</Svg>}
    </View>
  );
}

/** Un dibujo hecho para una pantalla de 390 × 844. */
const Full = ({ children, stretch }: { children: ReactNode; stretch?: boolean }) => (
  <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio={stretch ? 'none' : 'xMidYMid slice'} pointerEvents="none">{children}</Svg>
);

export const TV_BARS = ['#FFF8E1', '#FF9100', '#34C6D3', '#5BBF4A', '#E85DA8', '#E5432D', '#2F55C8'];

/** Fondo de cada pantalla. */
export const GROUND: Record<ThemeId, () => ReactNode> = {
  mariposa: () => <Full stretch><Path d="M0 0H390L195 84Z M0 844H390L195 740Z" fill="#2A2438" /><Path d="M195 410V740" stroke="#3A334A" /></Full>,
  espinas: () => (
    <Full stretch>
      <Path d="M0 0H390V60L372 160L352 74L322 214L296 66L262 130L232 40L195 90L160 36L128 142L98 62L66 200L38 76L18 164L0 90Z M0 844H390V690L368 772L344 640L318 780L280 712L250 794L195 734L142 796L108 700L74 782L46 634L22 772L0 676Z" fill="#33140A" />
      <Path d="M0 0H390V24L364 82L340 26L300 100L268 22L195 50L120 20L92 94L58 26L26 88L0 30Z M0 300L46 320L0 340Z M390 390L334 412L390 434Z M0 500L58 524L0 548Z M390 590L346 608L390 626Z" fill="#6B2A0C" />
    </Full>
  ),
  marea: () => (
    <Full stretch>
      <Path d="M0 170C70 146 120 196 200 174S330 142 390 166V844H0Z" fill="#08205F" />
      <Path d="M0 372C80 344 130 404 220 378S340 350 390 370V844H0Z" fill="#0B2D80" />
      <Path d="M0 610C60 586 140 638 210 614S330 588 390 608V844H0Z" fill="#0F3FA8" />
    </Full>
  ),
  sintonia: () => (
    <Full>
      <Path d="M390 0V150A230 230 0 0 1 160 0Z M0 844V594A250 250 0 0 1 250 844Z" fill="#FFB000" />
      <Path d="M390 0V95A175 175 0 0 1 215 0Z M0 844V664A180 180 0 0 1 180 844Z" fill="#FF9100" />
    </Full>
  ),
  golpe: () => (
    <Full>
      <Path d="M0 0H390V330L346 356L322 316L262 398L236 352L150 440L128 392L60 452L42 414L0 446Z" fill="#E0123A" />
      <Path d="M390 0V210L300 0Z M0 844V640L58 672L82 628L170 734L206 702L300 844Z" fill="#A80A2A" />
      <Path d={halftone(384, 10, 15, 15, 6, 0.42)} fill="#120A0C" />
    </Full>
  ),
};

type SlabLook = { edge?: string; pressed?: boolean; variant: number };
/** Fondo de una tarjeta. `edge` marca el lado izquierdo con un color. */
export const SLAB: Record<ThemeId, { bleed: number; draw: (t: Theme, look: SlabLook) => Draw }> = {
  mariposa: {
    bleed: 0,
    draw: ({ C }, { edge, pressed }) => (w, h) => (
      <>
        <Polygon points={chamfer(w, h, 12, 0.8)} fill={pressed ? C.press : C.card} stroke={C.line} strokeWidth={1.5} />
        {edge && <Polygon points={points([[0, 12], [5, 7], [5, h - 7], [0, h - 12]])} fill={edge} />}
      </>
    ),
  },
  espinas: {
    bleed: 8,
    draw: ({ C }, { edge, pressed }) => (w, h) => (
      <>
        <Polygon points={thorn(w, h, 9, 36)} fill={pressed ? C.press : C.card} stroke="#A8460F" strokeWidth={2} />
        {edge && <Polygon points={points([[9, h / 2 - 20], [20, h / 2], [9, h / 2 + 20]])} fill={edge} />}
      </>
    ),
  },
  marea: {
    bleed: 5,
    draw: ({ C }, { edge, pressed }) => (w, h) => {
      const s = Math.min(12, h * 0.09);
      const x = (s * 13) / h;
      return (
        <>
          <Polygon points={slant(w, h, s)} fill={pressed ? C.press : C.card} />
          <Path d={`M${x} ${h - 13}C${w * 0.28} ${h - 26} ${w * 0.55} ${h - 1} ${w - s + x} ${h - 14}L${w - s} ${h}H0Z`} fill="#0B2A78" />
          {edge && <Polygon points={slant(w, h, s, 0, 6)} fill={edge} />}
        </>
      );
    },
  },
  sintonia: {
    bleed: 0,
    draw: ({ C }, { edge, pressed }) => (w, h) => {
      const face = pressed ? C.press : C.card;
      if (!edge) return <Rect width={w} height={h} rx={18} fill={face} />;
      return (
        <>
          <Rect width={40} height={h} rx={18} fill={edge} />
          <Path d={`M8 0H${w - 18}Q${w} 0 ${w} 18V${h - 18}Q${w} ${h} ${w - 18} ${h}H8Z`} fill={face} />
        </>
      );
    },
  },
  golpe: {
    bleed: 5,
    draw: ({ C }, { edge, pressed, variant }) => (w, h) => (
      <>
        <Polygon points={scrap(w - 6, h - 5, variant + 1, 6, 5)} fill={variant % 2 ? C.text : C.accent} />
        <Polygon points={scrap(w - 6, h - 5, variant)} fill={pressed ? C.press : C.card} />
        {edge && <Polygon points={points([[5, 5], [13, 5], [11, h - 8], [6, h - 8]])} fill={edge} />}
      </>
    ),
  },
};

type FaceLook = { face: string; line?: string; shadow?: string };
/** Fondo de botones y rótulos. */
export const FACE: Record<ThemeId, { bleed: number; draw: (look: FaceLook) => Draw }> = {
  mariposa: { bleed: 0, draw: ({ face, line }) => (w, h) => <Polygon points={chamfer(w, h, 10, 0.8)} fill={face} stroke={line ?? face} strokeWidth={1.5} /> },
  espinas: { bleed: 3, draw: ({ face, line }) => (w, h) => <Polygon points={thorn(w, h, 6, 18)} fill={face} stroke={line} strokeWidth={line ? 2 : 0} /> },
  marea: { bleed: 0, draw: ({ face, line }) => (w, h) => <Polygon points={slant(w, h, Math.min(12, h * 0.24))} fill={face} stroke={line} strokeWidth={line ? 1.5 : 0} /> },
  sintonia: { bleed: 0, draw: ({ face, line }) => (w, h) => <Rect x={1.25} y={1.25} width={w - 2.5} height={h - 2.5} rx={13} fill={face} stroke={line} strokeWidth={line ? 2.5 : 0} /> },
  golpe: {
    bleed: 3,
    draw: ({ face, line, shadow }) => (w, h) => (
      <>
        {shadow && <Polygon points={scrap(w - 5, h - 5, 2, 5, 5)} fill={shadow} />}
        <Polygon points={scrap(w - 5, h - 5, 1, 1, 1)} fill={face} stroke={line} strokeWidth={line ? 1.5 : 0} />
      </>
    ),
  },
};

/** Barra de progreso: `value` va de 0 a 1. */
export const BAR: Record<ThemeId, (value: number, color: string, track: string) => Draw> = {
  mariposa: (v, color, track) => (w, h) => <><Polygon points={chamfer(w, h, 3)} fill={track} />{v > 0 && <Polygon points={chamfer(Math.max(6, w * v), h, 3)} fill={color} />}</>,
  espinas: (v, color, track) => (w, h) => {
    const spear = (x: number) => points([[0, 0], [x - h, 0], [x, h / 2], [x - h, h], [0, h], [h / 2, h / 2]]);
    return <><Polygon points={spear(w)} fill={track === '#120805' ? '#4A200D' : track} />{v > 0 && <Polygon points={spear(Math.max(h * 1.6, w * v))} fill={color} />}</>;
  },
  marea: (v, color, track) => (w, h) => {
    const x = Math.max(h, w * v);
    return <><Rect width={w} height={h} rx={h / 2} fill={track} />{v > 0 && <><Rect width={x} height={h} rx={h / 2} fill={color} /><Circle cx={x - h / 2} cy={h / 2} r={h * 0.28} fill="#FFFFFF" /></>}</>;
  },
  sintonia: (v, color) => (w, h) => {
    const n = 12, on = v > 0 ? Math.max(1, Math.round(v * n)) : 0, step = (w + 3) / n;
    return Array.from({ length: n }, (_, i) => <Rect key={i} x={i * step} width={step - 3} height={h} rx={2} fill={i < on ? color : '#4A380F'} />);
  },
  golpe: (v, color, track) => (w, h) => {
    const s = h * 0.45, x = (w - s) * v;
    return <><Polygon points={slant(w, h, s)} fill={track} />{v > 0 && <><Polygon points={slant(w, h, s, 0, x)} fill={color} /><Polygon points={slant(w, h, s, Math.max(0, x - 4), 4)} fill="#FFF6F2" /></>}</>;
  },
};

/** Marco del número de rango, dibujado en un cuadro de 64. `ink`: el número va oscuro sobre el color. */
export const BADGE: Record<ThemeId, { ink?: boolean; size: number; draw: (color: string) => ReactNode }> = {
  mariposa: { size: 22, draw: (c) => <Polygon points="32,3 61,32 32,61 3,32" fill="#191621" stroke={c} strokeWidth={2.5} /> },
  espinas: { size: 23, draw: (c) => <><Polygon points={burst(32, 32, 12, 23, 32, 29)} fill={c} /><Circle cx={32} cy={32} r={21} fill="#120805" /></> },
  marea: { size: 52, draw: () => null },
  sintonia: { size: 36, ink: true, draw: (c) => <Rect x={3} y={3} width={58} height={58} rx={16} fill={c} /> },
  golpe: { size: 38, ink: true, draw: (c) => <><Polygon points="9,12 64,6 60,64 12,61" fill={c} /><Polygon points="6,2 56,0 60,55 2,60" fill="#FFF6F2" /></> },
};

/** Marco de un retrato. La foto va en un círculo o en un cuadro, y el marco asoma alrededor. */
export const PORTRAIT: Record<ThemeId, { round: number; inset: number; turn: number; draw: (color: string) => Draw }> = {
  mariposa: { round: 0.5, inset: 0.07, turn: 0, draw: (c) => (w, h) => <Polygon points={chamfer(w, h, w * 0.25)} fill={c} /> },
  espinas: { round: 0.5, inset: 0.13, turn: 0, draw: (c) => (w, h) => <Polygon points={burst(w / 2, h / 2, 16, w * 0.4, w * 0.5)} fill={c} /> },
  marea: { round: 0.5, inset: 0.05, turn: 0, draw: (c) => (w) => <Circle cx={w / 2} cy={w / 2} r={w / 2} fill={c} /> },
  sintonia: { round: 0.22, inset: 0.05, turn: 0, draw: (c) => (w, h) => <Rect width={w} height={h} rx={w * 0.26} fill={c} /> },
  golpe: { round: 0, inset: 0.05, turn: 4, draw: (c) => (w, h) => <Rect width={w} height={h} fill={c} /> },
};

const WING = 'M200 150C214 96 262 28 340 22C392 20 396 84 366 132C346 162 292 174 214 172C268 178 334 204 322 262C312 312 254 306 230 250C216 218 206 190 200 176Z';
const VEIN = 'M206 158C246 118 290 70 352 44M208 164C262 146 314 138 366 118M210 180C250 208 284 238 306 280';
const Wing = () => <><Path d={WING} fill="#6D4CB3" /><Path d={VEIN} fill="none" stroke="#9A7BE0" strokeWidth={1.5} /></>;

type Scene = {
  /** Dibujo tras el nombre y el rango, en un cuadro de 400. */
  emblem?: () => ReactNode;
  /** Color del texto «Rango N» y, si el nombre necesita rótulo propio, su fondo. */
  text: string;
  chip?: string;
};
/** Subida de rango de una estadística, a pantalla completa. */
export const SCENE: Record<ThemeId, Scene> = {
  mariposa: {
    text: '#F3F0F8', chip: '#191621',
    emblem: () => <G transform="translate(-50 0) scale(1.25)"><Wing /><G transform="translate(400 0) scale(-1 1)"><Wing /></G></G>,
  },
  espinas: {
    text: '#F7E6D0',
    emblem: () => <><Polygon points={burst(200, 200, 24, 150, 199, 176, 0.95)} fill="#120805" /><Circle cx={200} cy={200} r={156} fill="#120805" /><Circle cx={200} cy={200} r={145} fill="none" stroke="#D9560F" strokeWidth={2} /></>,
  },
  marea: {
    text: '#FFFFFF', chip: '#051440',
  },
  sintonia: {
    text: '#241804', chip: '#241804',
    emblem: () => <><Circle cx={200} cy={200} r={198} fill="#241804" /><Circle cx={200} cy={200} r={185} fill="#FFCC00" /><Path d={Array.from({ length: 24 }, (_, i) => { const a = (Math.PI * i) / 12, r = i % 6 ? 172 : 152; return `M${200 + Math.cos(a) * 183} ${200 + Math.sin(a) * 183}L${200 + Math.cos(a) * r} ${200 + Math.sin(a) * r}`; }).join('')} stroke="#241804" strokeWidth={5} /></>,
  },
  golpe: {
    text: '#FFF6F2',
    emblem: () => <><Polygon points={burst(200, 200, 16, 152, 199, 174)} fill="#FFF6F2" /><Polygon points={burst(200, 200, 16, 145, 187, 165)} fill="#120A0C" /></>,
  },
};
