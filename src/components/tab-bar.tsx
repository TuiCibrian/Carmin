import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ReactNode } from 'react';
import { Animated, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
import { fitSize } from '../lib/fit';
import { burst, points, slant, thorn } from '../lib/shapes';
import type { Theme, ThemeId } from '../lib/themes';
import { useEntrance } from './effects';
import { Shape, TV_BARS } from './skin';
import { Spot } from './tour';
import { useTheme } from './theme';

/** Las pestañas en orden. «Registrar» va en el centro, con su propio botón. */
export const TABS = [
  { name: 'index', title: 'Estadísticas', d: 'M12 2.500l2.800 6.200 6.700.7-5 4.500 1.400 6.600-5.900-3.400-5.900 3.400 1.400-6.600-5-4.500 6.700-.7z' },
  { name: 'links', title: 'Social Links', d: 'M12 20.500C5 15.500 3 12 3 8.800 3 6 5 4 7.500 4 9.500 4 11.200 5.200 12 7c.8-1.800 2.500-3 4.500-3C19 4 21 6 21 8.800c0 3.200-2 6.700-9 11.700z' },
  { name: 'registrar', title: 'Registrar', d: 'M12 4v16M4 12h16' },
  { name: 'historial', title: 'Historial', d: 'M4 6h16M4 12h16M4 18h10' },
  { name: 'perfil', title: 'Perfil', d: 'M12 12a4.500 4.500 0 1 0 0-9a4.500 4.500 0 0 0 0 9zM4 21c0-4.500 3.500-6.500 8-6.500s8 2 8 6.500' },
];

const HEIGHT = 64, CORE = 66, LIFT = 30; // lo que sobresale el botón central
type Draw = (w: number, h: number) => ReactNode;
type Look = {
  /** Fondo de la barra. Puede sobresalir `rise` por arriba. */
  rise: number;
  band: (t: Theme) => Draw;
  /** Marca de la pestaña activa, y el color del dibujo y el texto sobre ella. */
  mark: (t: Theme) => Draw;
  ink: (t: Theme) => string;
  /** Botón de Registrar, en un cuadro de 100, y el color de su cruz. */
  core: (t: Theme) => ReactNode;
  plus: (t: Theme) => string;
  /** Cómo entra la marca al cambiar de pestaña. */
  enter: { y?: number; r?: number; sx?: number; s?: number };
};

const WING = 'M50 50C52 26 66 8 84 6C96 6 97 24 88 38C82 46 68 50 56 50C70 52 84 58 82 74C78 88 62 86 56 70C52 62 51 56 50 52Z';
const BAR: Record<ThemeId, Look> = {
  // Vitral: bordes cortados, un cristal para la activa y una mariposa en el centro.
  mariposa: {
    rise: 12,
    band: ({ C, tab }) => (w, h) => <><Path d={`M0 ${h}V12H${w * 0.3}L${w * 0.38} 2H${w * 0.62}L${w * 0.7} 12H${w}V${h}Z`} fill={tab.bg} stroke={C.line} strokeWidth={1.5} /><Path d={`M0 17H${w * 0.31}L${w * 0.39} 7H${w * 0.61}L${w * 0.69} 17H${w}`} fill="none" stroke={C.line} strokeOpacity={0.45} /></>,
    mark: ({ tab }) => (w, h) => <Polygon points={points([[17, 1], [w - 17, 1], [w - 1, h / 2], [w - 17, h - 1], [17, h - 1], [1, h / 2]])} fill={tab.on} stroke="#B79BF0" strokeWidth={1.5} />,
    ink: ({ tab }) => tab.onText,
    core: ({ C }) => <><G opacity={0.95}><Path d={WING} fill="#B79BF0" /><G transform="translate(100 0) scale(-1 1)"><Path d={WING} fill="#B79BF0" /></G></G><Polygon points="50,14 82,50 50,86 18,50" fill={C.accent} stroke={C.text} strokeWidth={3} /></>,
    plus: ({ C }) => C.text, enter: { sx: 0.1 },
  },
  // Hierro y púas: el borde pincha y la activa queda dentro de una zarza encendida.
  espinas: {
    rise: 16,
    band: ({ C, tab }) => (w, h) => {
      const n = 14, step = w / n;
      const top = Array.from({ length: n }, (_, i): [number, number][] => [[i * step, 15], [(i + 0.5) * step - 5, 13], [(i + 0.5) * step, i % 2 ? 6 : 1], [(i + 0.5) * step + 5, 13]]).flat();
      return <Polygon points={points([...top, [w, 15], [w, h], [0, h]])} fill={C.card} stroke={tab.line} strokeWidth={2} />;
    },
    mark: ({ tab }) => (w, h) => <Polygon points={thorn(w, h, 5, 16)} fill={tab.on} />,
    ink: ({ tab }) => tab.onText,
    core: ({ C }) => <><Polygon points={burst(50, 50, 16, 34, 50, 42)} fill={C.accent} /><Circle cx={50} cy={50} r={31} fill={C.ink} stroke={C.accent} strokeWidth={3} /></>,
    plus: ({ star }) => star.fill, enter: { s: 0.4 },
  },
  // Mar de noche: olas por borde, la activa emerge y la luna llena es Registrar.
  marea: {
    rise: 16,
    band: () => (w, h) => <><Path d={`M0 12C${w * 0.12} 0 ${w * 0.22} 20 ${w * 0.36} 9S${w * 0.62} 0 ${w * 0.74} 9S${w * 0.92} 14 ${w} 5V${h}H0Z`} fill="#1560D8" /><Path d={`M0 18C${w * 0.14} 8 ${w * 0.26} 26 ${w * 0.4} 16S${w * 0.66} 8 ${w * 0.78} 17S${w * 0.94} 20 ${w} 13V${h}H0Z`} fill="#051440" /></>,
    mark: ({ tab }) => (w, h) => <Polygon points={slant(w, h, 9)} fill={tab.on} />,
    ink: ({ tab }) => tab.onText,
    core: ({ C }) => <><Circle cx={50} cy={50} r={49} fill={C.accent} /><Circle cx={50} cy={50} r={43} fill={C.bg} /><Circle cx={50} cy={50} r={38} fill="#F4FBFF" /><Path d="M18 60C30 52 40 66 52 58S72 52 82 58A38 38 0 0 1 18 60Z" fill="#BFE9F7" /></>,
    plus: ({ C }) => C.ink, enter: { y: 40 },
  },
  // Televisor: carcasa redonda con la carta de ajuste, y la activa se enciende como un canal.
  sintonia: {
    rise: 8,
    band: ({ tab }) => (w, h) => <><Path d={`M0 ${h}V22Q0 0 22 0H${w - 22}Q${w} 0 ${w} 22V${h}Z`} fill={tab.bg} />{TV_BARS.map((c, i) => <Rect key={c} x={24 + (i * (w - 48)) / 7} y={4} width={(w - 48) / 7 + 0.5} height={5} fill={c} />)}</>,
    mark: ({ tab }) => (w, h) => <Rect x={2} y={1} width={w - 4} height={h - 2} rx={14} fill={tab.on} />,
    ink: ({ tab }) => tab.onText,
    core: ({ C }) => <><Circle cx={50} cy={50} r={49} fill={C.ink} /><Circle cx={50} cy={50} r={43} fill="#FF9100" /><Path d={Array.from({ length: 12 }, (_, i) => { const a = (Math.PI * i) / 6; return `M${50 + Math.cos(a) * 40} ${50 + Math.sin(a) * 40}L${50 + Math.cos(a) * 34} ${50 + Math.sin(a) * 34}`; }).join('')} stroke={C.ink} strokeWidth={4} /></>,
    plus: ({ C }) => C.ink, enter: { sx: 0.05 },
  },
  // Collage: papel rasgado sobre papel, y la activa es un recorte pegado de golpe.
  golpe: {
    rise: 14,
    band: ({ C }) => (w, h) => <><Polygon points={points([[0, 8], [w * 0.22, 2], [w * 0.47, 9], [w * 0.7, 0], [w, 7], [w, h], [0, h]])} fill={C.text} /><Polygon points={points([[0, 13], [w * 0.24, 8], [w * 0.5, 14], [w * 0.72, 6], [w, 12], [w, h], [0, h]])} fill={C.ink} /></>,
    mark: ({ C, tab }) => (w, h) => <><Polygon points={points([[6, 6], [w, 2], [w - 1, h], [3, h]])} fill={C.text} /><Polygon points={points([[1, 5], [w - 3, 0], [w - 4, h - 4], [0, h - 2]])} fill={tab.on} /></>,
    ink: ({ tab }) => tab.onText,
    core: ({ C }) => <><Polygon points={burst(50, 50, 11, 34, 50, 43)} fill={C.text} /><Polygon points={burst(50, 50, 11, 29, 43, 37)} fill={C.accent} /></>,
    plus: ({ C }) => C.text, enter: { s: 1.8, r: -14 },
  },
};

/** El fondo de la pestaña activa: se monta al llegar a ella y entra a la manera del tema. */
function Mark() {
  const { theme } = useTheme();
  const v = useEntrance(0, 260);
  const { mark, enter: { y = 0, r = 0, sx = 1, s = 1 } } = BAR[theme.id];
  const go = (from: number, to: number) => v.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  return (
    <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 1, right: 1, pointerEvents: 'none', opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: go(y, 0) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${r}deg`, '0deg'] }) }, { scaleX: go(sx * s, 1) }, { scaleY: go(s, 1) }] }}>
      <Shape draw={mark(theme)} />
    </Animated.View>
  );
}

export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { theme, C, type } = useTheme();
  const { width } = useWindowDimensions();
  const look = BAR[theme.id];
  const room = Math.min(width, 560) / TABS.length;
  const label = type(12);
  // Todos los nombres al mismo tamaño: el que permita que el más largo quepa entero.
  const fontSize = Math.min(...TABS.map((t) => fitSize(t.title, (room - 14) / theme.wide, label.fontSize)));
  const text = { ...label, fontSize, lineHeight: Math.ceil(label.fontSize * 1.5) };
  return (
    <Spot id="tabs" style={{ height: HEIGHT + insets.bottom, zIndex: 1 }}>
      <View style={{ position: 'absolute', top: -look.rise, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}><Shape draw={look.band(theme)} /></View>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center', height: HEIGHT }}>
        {TABS.map(({ name, title, d }) => {
          const index = state.routes.findIndex((r) => r.name === name);
          const route = state.routes[index];
          const on = state.index === index;
          const go = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!on && !event.defaultPrevented) navigateToTab(route.key);
          };
          const core = name === 'registrar';
          const color = on ? look.ink(theme) : theme.tab.off;
          return (
            <Pressable key={name} accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: on }} aria-selected={on} onPress={go} hitSlop={core ? { top: LIFT } : undefined}
              style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: core ? 10 : 6, opacity: pressed ? 0.6 : 1 })}>
              {core ? (
                <>
                  <View style={{ position: 'absolute', top: -LIFT, width: CORE, height: CORE, transform: [{ scale: on ? 1.08 : 1 }] }}>
                    <Svg width={CORE} height={CORE} viewBox="0 0 100 100">{look.core(theme)}<Path d="M50 34V66M34 50H66" stroke={look.plus(theme)} strokeWidth={8} /></Svg>
                  </View>
                  <Text allowFontScaling={false} numberOfLines={1} style={[text, { color: on ? C.gold : theme.tab.off }]}>{title}</Text>
                </>
              ) : (
                <View style={{ alignSelf: 'stretch', height: 54, alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                  {on && <Mark />}
                  {/* Dentro de un View: en web, un Svg suelto queda debajo de la marca. */}
                  <View><Svg width={24} height={24} viewBox="0 0 24 24"><Path d={d} stroke={color} strokeWidth={2.4} strokeLinejoin="round" fill={on ? color : 'none'} fillOpacity={0.25} /></Svg></View>
                  <Text allowFontScaling={false} numberOfLines={1} style={[text, { color }]}>{title}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </Spot>
  );
}
