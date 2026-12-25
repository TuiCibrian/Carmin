import { useIsFocused } from 'expo-router';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { burst, scrap } from '../lib/shapes';
import type { ThemeId } from '../lib/themes';
import { TV_BARS } from './skin';
import { useTheme } from './theme';

/** En web no hay controlador nativo, y pedirlo hace que `Animated.loop` dé una sola vuelta y se pare. */
const NATIVE = Platform.OS !== 'web';

/** Arranca una animación al montarse. Con «reducir movimiento» activado llama a `still` en su lugar. */
function useMotion(value: Animated.Value, start: () => Animated.CompositeAnimation, still: () => void, deps: unknown[]) {
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduced) => {
      if (!alive) return;
      if (reduced) still();
      else start().start();
    });
    return () => { alive = false; value.stopAnimation(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Va de 0 a 1 una vez, con un pequeño rebote; sin movimiento salta directamente al final. */
export function useEntrance(delay: number, duration = 320, easing = Easing.out(Easing.back(1.6))) {
  const [value] = useState(() => new Animated.Value(0));
  useMotion(value, () => Animated.timing(value, { toValue: 1, delay, duration, easing, useNativeDriver: NATIVE }), () => value.setValue(1), [value, delay, duration]);
  return value;
}

/** Va de 0 a 1 cuando `on` se cumple; hasta entonces espera en 0. */
export function useAppear(on: boolean, duration: number) {
  const [value] = useState(() => new Animated.Value(0));
  useMotion(value, () => Animated.timing(value, { toValue: on ? 1 : 0, duration: on ? duration : 0, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }), () => value.setValue(on ? 1 : 0), [value, on, duration]);
  return value;
}

/** Va de 0 a 1 sin parar; sin movimiento se queda en `rest`. */
export function useLoop(duration: number, delay = 0, rest = 0) {
  const [value] = useState(() => new Animated.Value(rest));
  useMotion(value, () => {
    value.setValue(0);
    return Animated.sequence([Animated.delay(delay), Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: NATIVE }))]);
  }, () => value.setValue(rest), [value, duration, delay, rest]);
  return value;
}

type Pose = { /** En píxeles de una pantalla de 390 × 844. */ x?: number; y?: number; s?: number; sx?: number; sy?: number; r?: number; o?: number };
export type Move = {
  at?: number;
  ms: number;
  from?: Pose;
  to?: Pose;
  /** `spin` vuelve a empezar; `sway` va y viene. */
  loop?: 'spin' | 'sway';
  /** `in` acelera al irse; `pass` está a la vista solo a mitad de camino. */
  ease?: 'in' | 'pass';
  /** Punto alrededor del cual gira y crece. */
  pivot?: readonly [number, number];
  /** Vaivén que se queda hasta que aceptas. Sin él, el del tema; las capas que se van no tienen. */
  idle?: Pose & { ms?: number };
};

/** Cómo respira cada tema cuando ya ha entrado todo: aletea, late, flota, parpadea o se ladea. */
const IDLE: Record<ThemeId, Pose & { ms: number }> = {
  mariposa: { sx: 0.95, y: -6, ms: 2200 },
  espinas: { s: 1.05, ms: 1500 },
  marea: { x: 14, y: -9, ms: 3800 },
  sintonia: { y: 5, o: 0.84, ms: 1700 },
  golpe: { r: 1.8, s: 1.03, ms: 1900 },
};

const STEPS = Array.from({ length: 13 }, (_, i) => i / 12);
type Value = Animated.Value;
/** Transforma un valor de 0 a 1 en el paso de una postura a otra. En `sway`, ida y vuelta suave. */
function between(value: Value, from: Pose, to: Pose, unit: number, mode?: 'sway' | 'pass') {
  const go = (key: keyof Pose, rest: number, k = 1) => {
    const a = (from[key] ?? rest) * k, b = (to[key] ?? rest) * k;
    if (mode === 'sway') return value.interpolate({ inputRange: STEPS, outputRange: STEPS.map((t) => a + ((b - a) * (1 - Math.cos(2 * Math.PI * t))) / 2) });
    if (mode === 'pass') return value.interpolate({ inputRange: [0, 0.7, 1], outputRange: [a, rest * k, b] });
    return value.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  };
  const turn = go('r', 0).interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] });
  return { opacity: go('o', 1), transform: [{ translateX: go('x', 0, unit) }, { translateY: go('y', 0, unit) }, { rotate: turn }, { scaleX: go('sx', 1) }, { scaleY: go('sy', 1) }, { scale: go('s', 1) }] };
}

/** Capa a pantalla completa que va de una postura a otra y después se queda viva. */
export function Moving({ move, index, children }: { move: Move; index: number; children: ReactNode }) {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const { at = 0, ms, from = {}, to = {}, loop, ease, pivot = [195, 422] } = move;
  const [value] = useState(() => new Animated.Value(0));
  useMotion(value, () => {
    const run = Animated.timing(value, { toValue: 1, duration: ms, easing: loop ? Easing.linear : ease === 'in' ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic), useNativeDriver: NATIVE });
    return Animated.sequence([Animated.delay(at), loop ? Animated.loop(run) : run]);
  }, () => value.setValue(loop ? 0 : 1), []);
  const unit = Math.max(width / 390, height / 844);
  // El dibujo se recorta para llenar la pantalla: el eje se corrige igual.
  const box: StyleProp<ViewStyle> = [StyleSheet.absoluteFill, { transformOrigin: [width / 2 + (pivot[0] - 195) * unit, height / 2 + (pivot[1] - 422) * unit, 0] }];
  const moved = <Animated.View style={[box, between(value, from, to, unit, loop === 'sway' ? 'sway' : ease === 'pass' ? 'pass' : undefined)]}>{children}</Animated.View>;
  if (loop || ease) return moved;
  // Capas vecinas se mueven en sentidos contrarios.
  const { ms: beat = 2600, ...pose } = move.idle ?? IDLE[theme.id];
  const sign = index % 2 ? -1 : 1;
  return <Swaying pose={move.idle ? pose : { ...pose, x: (pose.x ?? 0) * sign, r: (pose.r ?? 0) * sign }} ms={beat + (index % 3) * 260} delay={at + ms} unit={unit} style={box}>{moved}</Swaying>;
}

function Swaying({ pose, ms, delay, unit, style, children }: { pose: Pose; ms: number; delay: number; unit: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const v = useLoop(ms, delay);
  return <Animated.View style={[style, between(v, {}, pose, unit, 'sway')]}>{children}</Animated.View>;
}

/** Vaivén a medida para una pieza suelta. */
export function Sway({ to, ms, delay = 0, style, children }: { to: Pose; ms: number; delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <Swaying pose={to} ms={ms} delay={delay} unit={1} style={style}>{children}</Swaying>;
}

/** Mantiene vivo lo que se celebra con el vaivén del tema, desde que termina de entrar. */
export function Float({ delay, children }: { delay: number; children: ReactNode }) {
  const { theme } = useTheme();
  const { ms, ...pose } = IDLE[theme.id];
  return <Swaying pose={{ ...pose, x: 0, o: 1 }} ms={ms} delay={delay} unit={1}>{children}</Swaying>;
}

/** Aparece con el gesto de cada tema: se despliega, cae, emerge, se enciende o golpea. */
export function Slam({ delay = 0, turn = 0, duration = 340, style, children }: { delay?: number; turn?: number; duration?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { theme } = useTheme();
  const v = useEntrance(delay, duration);
  const go = (from: number, to = 1) => v.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const gesture = {
    mariposa: [{ scaleX: go(0.02) }],
    espinas: [{ translateY: go(-420, 0) }, { scaleY: go(1.6) }],
    marea: [{ translateY: go(180, 0) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['9deg', '0deg'] }) }],
    sintonia: [{ scaleX: go(1.5) }, { scaleY: go(0.03) }],
    golpe: [{ scale: go(2.4) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-22deg', '0deg'] }) }],
  }[theme.id];
  return <Animated.View style={[{ alignItems: 'center', opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: [{ rotate: `${turn}deg` }, ...gesture] }, style]}>{children}</Animated.View>;
}

/** Sube y aparece. */
export function Rise({ delay = 0, by = 40, children }: { delay?: number; by?: number; children: ReactNode }) {
  const v = useEntrance(delay);
  return <Animated.View style={{ alignItems: 'center', gap: 12, maxWidth: '100%', opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [by, 0] }) }] }}>{children}</Animated.View>;
}

/** Destello que se apaga. */
export function Flash({ delay, color = '#FFFFFF' }: { delay: number; color?: string }) {
  const v = useEntrance(delay, 700, Easing.linear);
  return <Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 0.08, 1], outputRange: [0, 0.75, 0] }) }]} />;
}

/** Onda que se abre desde el centro de su contenedor. */
export function Ring({ delay, color, size }: { delay: number; color: string; size: number }) {
  const v = useEntrance(delay, 900, Easing.out(Easing.quad));
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 8, borderColor: color, opacity: v.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.9, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.2] }) }] }} />
    </View>
  );
}

const WING = 'M10 9C12 3 19 0 19 5C19 10 14 11 10 10C15 11 17 18 13 17C11 16 10 12 10 10Z';
/** Lo que vuela en cada tema, en un cuadro de 20. */
const BIT: Record<ThemeId, { up: boolean; draw: (i: number, color: string) => ReactNode }> = {
  mariposa: { up: true, draw: (_, c) => <G fill={c}><Path d={WING} /><G transform="translate(20 0) scale(-1 1)"><Path d={WING} /></G></G> },
  espinas: { up: true, draw: (_, c) => <Polygon points="10,0 13,10 10,20 7,10" fill={c} /> },
  marea: { up: true, draw: (_, c) => <><Circle cx={10} cy={10} r={8} fill="none" stroke={c} strokeWidth={1.8} /><Path d="M5 9A5 5 0 0 1 9 5" fill="none" stroke={c} strokeWidth={1.8} /></> },
  sintonia: { up: false, draw: (i) => <Rect x={3} y={6} width={14} height={8} fill={TV_BARS[i % TV_BARS.length]} /> },
  golpe: { up: false, draw: (i, c) => (i % 2 ? <Polygon points={burst(10, 10, 5, 4, 10)} fill={c} /> : <Polygon points={scrap(16, 16, i, 2, 2)} fill={i % 4 ? '#FFF6F2' : '#E0123A'} />) },
};

function Bit({ i, color, width, height }: { i: number; color: string; width: number; height: number }) {
  const { theme } = useTheme();
  const { up, draw } = BIT[theme.id];
  // Reparto fijo pero irregular: cada una con su columna, su tamaño y su ritmo.
  const x = ((i * 61.8) % 100) / 100, size = 14 + ((i * 7) % 5) * 5, time = 3600 + ((i * 53) % 9) * 420;
  const v = useLoop(time, 300 + (i % 6) * 260, (i * 0.37) % 1);
  const from = up ? height + 40 : -40, to = up ? -40 : height + 40;
  return (
    <Animated.View
      style={{ position: 'absolute', left: x * (width - size), top: 0, width: size, height: size, opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 0.95, 0.8, 0] }), transform: [
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
        { translateX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 16, 0, -16, 0] }) },
        // Las mariposas aletean; lo demás gira.
        theme.id === 'mariposa'
          ? { scaleX: v.interpolate({ inputRange: Array.from({ length: 13 }, (_, k) => k / 12), outputRange: Array.from({ length: 13 }, (_, k) => (k % 2 ? 0.25 : 1)) }) }
          : { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', theme.id === 'golpe' || theme.id === 'sintonia' ? '540deg' : '0deg'] }) },
      ] }}>
      <Svg width={size} height={size} viewBox="0 0 20 20">{draw(i, color)}</Svg>
    </Animated.View>
  );
}

/** Mariposas, ascuas, burbujas, confeti o recortes, según el tema. */
export function Flurry({ count, colors }: { count: number; colors: string[] }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', overflow: 'hidden' }]}>
      {Array.from({ length: count }, (_, i) => <Bit key={i} i={i} color={colors[i % colors.length]} width={width} height={height} />)}
    </View>
  );
}

type Key = readonly [number, number];
/** Recorre una lista de [momento, valor] suavizando cada tramo. Dos momentos casi iguales son un salto. */
export function track(v: Animated.Value, keys: readonly Key[], unit?: 'deg') {
  const at: number[] = [], out: number[] = [];
  keys.forEach(([t, x], i) => {
    const [t0, x0] = keys[i - 1] ?? [t, x];
    if (i && t - t0 > 0.02 && x !== x0) for (const k of [0.2, 0.4, 0.6, 0.8]) { at.push(t0 + (t - t0) * k); out.push(x0 + (x - x0) * k * k * (3 - 2 * k)); }
    at.push(t); out.push(x);
  });
  return unit ? v.interpolate({ inputRange: at, outputRange: out.map((x) => `${x}deg`) }) : v.interpolate({ inputRange: at, outputRange: out });
}

type Keys = readonly Key[];
/** Un gesto entero, de 0 a 1. Los desplazamientos van en alturas de carta. */
export type Gesture = { ms: number; r?: Keys; x?: Keys; y?: Keys; s?: Keys; sx?: Keys; sy?: Keys; o?: Keys };

/** Mueve la carta. Todo sale de un solo reloj, para que con «reducir movimiento» quede en su postura final. */
export function Play({ gesture, delay, height, children }: { gesture: Gesture; delay: number; height: number; children: ReactNode }) {
  const v = useEntrance(delay, gesture.ms, Easing.linear);
  const go = (keys: Keys | undefined, rest: number, k = 1) => track(v, (keys ?? [[0, rest], [1, rest]]).map(([t, x]) => [t, x * k] as const));
  return (
    <Animated.View style={{ opacity: go(gesture.o, 1), transform: [{ translateX: go(gesture.x, 0, height) }, { translateY: go(gesture.y, 0, height) }, { scaleX: go(gesture.sx, 1) }, { scaleY: go(gesture.sy, 1) }, { scale: go(gesture.s, 1) }, { rotate: track(v, gesture.r ?? [[0, 0], [1, 0]], 'deg') }] }}>
      {children}
    </Animated.View>
  );
}

/** Una luz fría cae sobre la carta al invertirse y se retira al enderezarse. Al terminar, la carta queda como es. */
export function Chill({ delay, ms, width, height, leaving }: { delay: number; ms: number; width: number; height: number; leaving: boolean }) {
  const { theme } = useTheme();
  const v = useEntrance(delay, ms + 900, Easing.linear);
  return <Animated.View style={{ position: 'absolute', pointerEvents: 'none', width, height, borderRadius: theme.id === 'sintonia' ? width * 0.12 : 0, backgroundColor: '#16204F', opacity: track(v, leaving ? [[0, 0.45], [0.3, 0.45], [0.7, 0], [1, 0]] : [[0, 0], [0.35, 0.5], [0.7, 0.45], [1, 0]]) }} />;
}

/** Forma de la luz en cada tema, en un cuadro de 100 × 100, y cuánto gira por vuelta: lo justo para que encaje al repetirse. */
const LIGHT: Record<ThemeId, { turn: number; draw: (color: string) => ReactNode }> = {
  mariposa: { turn: 90, draw: (c) => <><Rect x={22} y={22} width={56} height={56} fill={c} fillOpacity={0.28} stroke={c} strokeWidth={2.5} /><Rect x={22} y={22} width={56} height={56} fill="none" stroke={c} strokeWidth={2.5} transform="rotate(45 50 50)" /></> },
  espinas: { turn: 30, draw: (c) => <Polygon points={burst(50, 50, 12, 30, 50, 42, 0.6)} fill={c} fillOpacity={0.75} /> },
  marea: { turn: 0, draw: (c) => <><Circle cx={50} cy={50} r={47} fill="none" stroke={c} strokeWidth={3} /><Circle cx={50} cy={50} r={39} fill="none" stroke={c} strokeWidth={1.8} /></> },
  sintonia: { turn: 45, draw: (c) => <Polygon points={burst(50, 50, 8, 20, 50, 50, 1)} fill={c} fillOpacity={0.6} /> },
  golpe: { turn: 72, draw: (c) => <><Polygon points={burst(50, 50, 10, 34, 50, 43)} fill={c} fillOpacity={0.8} /><Polygon points={burst(50, 50, 5, 20, 40)} fill="#FFF6F2" fillOpacity={0.35} /></> },
};
/** Un vaivén que da `times` vueltas enteras por ciclo, de `low` a `high`. */
const wave = (v: Animated.Value, low: number, high: number, times = 1, shift = 0) => v.interpolate({ inputRange: FINE, outputRange: FINE.map((t) => low + ((high - low) * (1 - Math.cos(2 * Math.PI * (t * times + shift)))) / 2) });
const FINE = Array.from({ length: 25 }, (_, i) => i / 24);

/**
 * Lo que cuidas brilla de verdad: una luz de su color late detrás, suelta destellos y un reflejo cruza la carta.
 * Si se está apagando queda una luz débil que tiembla; apagado, nada.
 */
export function Glow({ level, color, width, height, card, children }: { level?: 'on' | 'fading' | 'off' | null; color: string; width: number; height: number; /** Ancho y alto de la carta, si la hay: por ella pasa el reflejo. */ card?: { width: number; height: number }; children: ReactNode }) {
  // Las pestañas siguen montadas detrás: solo se anima lo que se está viendo.
  const focused = useIsFocused();
  const alive = level === 'on' || level === 'fading';
  return (
    <View style={{ width, height }}>
      {alive && focused && <Halo lit={level === 'on'} color={color} width={card?.width ?? width} height={card?.height ?? height} />}
      <View style={{ width, height, opacity: level === 'off' ? 0.4 : level === 'fading' ? 0.8 : 1 }}>{children}</View>
      {level === 'on' && focused && <Sparkle color={color} width={width} height={height} card={card} />}
    </View>
  );
}
const PULSE = 3600;
function Halo({ lit, color, width, height }: { lit: boolean; color: string; width: number; height: number }) {
  const { theme } = useTheme();
  const id = `halo${useId().replace(/\W/g, '')}`;
  const v = useLoop(PULSE, 0, 0.25);
  // La luz sigue la silueta: redonda en un número, alargada en una carta. Así no invade el texto de al lado.
  const reach = width > 100 ? 1.5 : 1;
  const size = width + (height > width ? 46 * reach : lit ? 28 : 20) * 2, shape = width + (height > width ? 28 * reach : 14) * 2;
  const { turn, draw } = LIGHT[theme.id];
  const center = { position: 'absolute', left: 0, top: 0, width, height, alignItems: 'center', justifyContent: 'center' } as const;
  const tall = (w: number) => ({ width: w, height: w, transform: [{ scaleY: (w - width + height) / w }] });
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      {/* La vela: dos ritmos a la vez para que el temblor no parezca un latido. */}
      <View style={center}><View style={tall(size)}><Animated.View style={lit ? { opacity: wave(v, 0.7, 1, 2), transform: [{ scale: wave(v, 0.9, 1.08, 2) }] } : { opacity: Animated.multiply(wave(v, 0.25, 0.6, 5), wave(v, 0.6, 1, 2, 0.3)) }}>
        <Svg width={size} height={size} viewBox="0 0 100 100"><Defs><RadialGradient id={id} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={color} stopOpacity={0.95} /><Stop offset="0.5" stopColor={color} stopOpacity={0.55} /><Stop offset="1" stopColor={color} stopOpacity={0} /></RadialGradient></Defs><Circle cx={50} cy={50} r={50} fill={`url(#${id})`} /></Svg>
      </Animated.View></View></View>
      {lit && <View style={center}><View style={tall(shape)}>{theme.id === 'marea'
        // En Marea la luz se abre en ondas.
        ? <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.95, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.4] }) }] }}><Svg width={shape} height={shape} viewBox="0 0 100 100">{draw(color)}</Svg></Animated.View>
        : <Animated.View style={{ opacity: theme.id === 'sintonia' ? wave(v, 0.5, 1, 6) : 0.95, transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${turn}deg`] }) }, { scale: wave(v, 0.94, 1.08, 2) }] }}><Svg width={shape} height={shape} viewBox="0 0 100 100">{draw(color)}</Svg></Animated.View>}</View></View>}
    </View>
  );
}
function Sparkle({ color, width, height, card }: { color: string; width: number; height: number; card?: { width: number; height: number } }) {
  const { theme } = useTheme();
  const v = useLoop(PULSE, 0, 0.25);
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      {card && (
        <View style={{ position: 'absolute', width: card.width, height: card.height, overflow: 'hidden', borderRadius: theme.id === 'sintonia' ? card.width * 0.12 : 0 }}>
          <Animated.View style={{ position: 'absolute', top: -card.height * 0.2, width: card.width * 0.42, height: card.height * 1.4, backgroundColor: '#FFFFFF', opacity: 0.5, transform: [{ translateX: v.interpolate({ inputRange: [0, 0.3, 0.62, 1], outputRange: [-card.width, -card.width, card.width * 1.6, card.width * 1.6] }) }, { rotate: '18deg' }] }} />
        </View>
      )}
      {[[0.02, 0.1], [0.98, 0.24], [0.1, 0.94]].map(([x, y], i) => {
        const size = Math.max(16, width * 0.2);
        return (
          <Animated.View key={i} style={{ position: 'absolute', left: width * x - size / 2, top: height * y - size / 2, opacity: wave(v, 0, 1, 2, i / 3), transform: [{ scale: wave(v, 0.4, 1.25, 2, i / 3) }, { rotate: `${i * 24 - 20}deg` }] }}>
            <Svg width={size} height={size} viewBox="0 0 20 20">{theme.id === 'golpe' || theme.id === 'sintonia' ? <Path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8Z" fill={i % 2 ? color : '#FFFFFF'} /> : BIT[theme.id].draw(i, i % 2 ? color : '#FFFFFF')}</Svg>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Adornos del tema que saltan del centro hacia fuera y se apagan. */
export function Burst({ delay, count = 16, colors, reach }: { delay: number; count?: number; colors: string[]; reach: number }) {
  return <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', alignItems: 'center', justifyContent: 'center' }]}>{Array.from({ length: count }, (_, i) => <Shard key={i} i={i} count={count} delay={delay} color={colors[i % colors.length]} reach={reach} />)}</View>;
}
function Shard({ i, count, delay, color, reach }: { i: number; count: number; delay: number; color: string; reach: number }) {
  const { theme } = useTheme();
  const v = useEntrance(delay + (i % 4) * 50, 1100 + (i % 3) * 160, Easing.out(Easing.cubic));
  const a = (2 * Math.PI * i) / count + (i % 2) * 0.2, far = reach * (0.7 + ((i * 7) % 5) / 10), size = 20 + (i % 4) * 7;
  const go = (to: number) => v.interpolate({ inputRange: [0, 1], outputRange: [0, to] });
  return (
    <Animated.View style={{ position: 'absolute', opacity: v.interpolate({ inputRange: [0, 0.05, 0.6, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateX: go(Math.cos(a) * far) }, { translateY: go(Math.sin(a) * far) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i % 2 ? 260 : -260}deg`] }) }] }}>
      <Svg width={size} height={size} viewBox="0 0 20 20">{BIT[theme.id].draw(i, color)}</Svg>
    </Animated.View>
  );
}

/** De dónde llega una carta menor en cada tema: se posa, brota, emerge, se enciende o cae de golpe. */
const ENTER: Record<ThemeId, Pose> = {
  mariposa: { sx: 0.05, y: -30, o: 0 },
  espinas: { y: 60, sy: 0.2, o: 0 },
  marea: { y: 90, x: -24, r: -8, o: 0 },
  sintonia: { sy: 0.03, sx: 1.25, o: 0 },
  golpe: { s: 2.1, r: -16, o: 0 },
};
/** Celebración pequeña: la pieza entra a la manera del tema, suelta su corro de adornos y se queda viva. */
export function Spark({ width, height, colors, children }: { width: number; height: number; colors: string[]; children: ReactNode }) {
  const { theme } = useTheme();
  const v = useEntrance(120, 520, Easing.out(Easing.cubic));
  return (
    <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 10 }, (_, i) => <Spoke key={i} i={i} color={colors[i % colors.length]} rx={width / 2} ry={height / 2 - 14} />)}
      <Animated.View style={between(v, ENTER[theme.id], {}, 1)}><Float delay={700}>{children}</Float></Animated.View>
    </View>
  );
}
function Spoke({ i, color, rx, ry }: { i: number; color: string; rx: number; ry: number }) {
  const { theme } = useTheme();
  const v = useEntrance(520 + (i % 5) * 60, 520);
  const a = (2 * Math.PI * (i + 0.5)) / 10, size = 18 + (i % 3) * 5;
  const go = (to: number) => v.interpolate({ inputRange: [0, 1], outputRange: [to * 0.3, to] });
  return (
    <Animated.View style={{ position: 'absolute', opacity: v, transform: [{ translateX: go(Math.cos(a) * rx) }, { translateY: go(Math.sin(a) * ry) }] }}>
      <Sway to={theme.id === 'mariposa' ? { sx: 0.3 } : { y: i % 2 ? 7 : -7, r: i % 2 ? 24 : -24, s: 0.85 }} ms={theme.id === 'mariposa' ? 700 + i * 40 : 1800 + i * 130} delay={1100}>
        <Svg width={size} height={size} viewBox="0 0 20 20">{BIT[theme.id].draw(i, color)}</Svg>
      </Sway>
    </Animated.View>
  );
}
