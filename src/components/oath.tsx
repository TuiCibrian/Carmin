import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { spoken, words, type Verses } from '../lib/dialogues';
import type { ThemeId } from '../lib/themes';
import { useAppear, useLoop } from './effects';
import { useTheme } from './theme';

/** Cómo suenan las voces de los arcanos en cada entrega: letra, color de las palabras clave, velo y forma de entrar. */
type Voice = {
  font: string;
  /** Ancho medio de una letra respecto a su tamaño. */
  em: number;
  text: string;
  key: string;
  /** Tamaño de las palabras clave frente al resto. */
  big: number;
  /** Color que cubre la app, de arriba abajo. */
  veil: [string, string];
  /** Hasta dónde baja el brillo que recorre las palabras. */
  low: number;
  /** Escalonado y línea a línea, en vez de centrado y por estrofas. */
  steps?: boolean;
  enter: (v: Animated.Value) => object;
};
const go = (v: Animated.Value, from: number, to: number) => v.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
const VOICE: Record<ThemeId, Voice> = {
  mariposa: { font: 'Almendra', em: 0.47, text: '#F3F0F8', key: '#C9A9FF', big: 1, veil: ['#0B0716', '#1A1033'], low: 0.72, enter: (v) => ({ transform: [{ scaleX: go(v, 0.7, 1) }] }) },
  espinas: { font: 'MetalMania', em: 0.5, text: '#FBE9D6', key: '#FF7A1F', big: 1.08, veil: ['#0A0403', '#1E0B04'], low: 0.66, enter: (v) => ({ transform: [{ translateY: go(v, -18, 0) }, { scaleY: go(v, 1.35, 1) }] }) },
  marea: { font: 'InstrumentSerif', em: 0.41, text: '#EAF2FF', key: '#FFFFFF', big: 1.42, veil: ['#020820', '#123A9C'], low: 0.8, steps: true, enter: () => ({}) },
  sintonia: { font: 'Overlock', em: 0.49, text: '#FFFFFF', key: '#FFD21F', big: 1, veil: ['#04040F', '#0B0B2A'], low: 0.78, enter: () => ({}) },
  golpe: { font: 'InstrumentSerif', em: 0.41, text: '#FFFFFF', key: '#FF1F2E', big: 1, veil: ['#000000', '#000000'], low: 0.6, enter: () => ({}) },
};

const STEPS = Array.from({ length: 13 }, (_, i) => i / 12);
/** Una línea del mensaje, palabra a palabra: así puede recorrerla el brillo y crecer cada clave. */
function Line({ line, voice, size, shine, from }: { line: string; voice: Voice; size: number; shine?: Animated.Value; from: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: voice.steps ? 'flex-start' : 'center' }}>
      {words(line).map((parts, i) => {
        // En la 3 cada palabra tiene su tamaño, no solo las claves.
        const k = voice.steps ? [0.86, 1, 0.92, 1.06][(i * 7 + from) % 4] : 1;
        const opacity = shine?.interpolate({ inputRange: STEPS, outputRange: STEPS.map((t) => { const wave = (1 + Math.cos(2 * Math.PI * (t - (from + i) * 0.045))) / 2; return voice.low + (1 - voice.low) * wave; }) });
        return (
          <Animated.Text key={i} style={{ fontFamily: voice.font, fontSize: size * k, lineHeight: size * 1.24 * (voice.steps ? 1.12 : 1), color: voice.text, marginRight: size * 0.23, opacity }}>
            {parts.map(({ text, key }, j) => (key ? <Text key={j} style={{ color: voice.key, fontSize: size * voice.big }}>{text}</Text> : text))}
          </Animated.Text>
        );
      })}
    </View>
  );
}

/** Lo que aparece de una vez: una estrofa o, en la 3, una línea que entra desdoblada y se enfoca. */
function Piece({ on, voice, indent, children }: { on: boolean; voice: Voice; indent: number; children: (shining: boolean) => ReactNode }) {
  const v = useAppear(on, voice.steps ? 620 : 850);
  const ghost = (dx: number, dy: number) => (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 0.35, 0.8, 1], outputRange: [0, 0.5, 0.3, 0] }), transform: [{ translateX: go(v, dx, 0) }, { translateY: go(v, dy, 0) }] }]}>{children(false)}</Animated.View>
  );
  return (
    <View style={{ marginLeft: indent }}>
      {voice.steps && <>{ghost(-12, -14)}{ghost(12, 14)}</>}
      <Animated.View style={[{ opacity: voice.steps ? v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.2, 1] }) : v }, voice.enter(v)]}>{children(true)}</Animated.View>
    </View>
  );
}

/** Aro fino que se abre en un sitio distinto cada vez, como en la 3. */
function Ripple({ i }: { i: number }) {
  const { width, height } = useWindowDimensions();
  const v = useLoop(5200, 700 + i * 1700);
  const size = width * 0.62;
  return <Animated.View style={{ position: 'absolute', left: width * [0.02, 0.5, 0.2][i] , top: height * [0.12, 0.36, 0.62][i], width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: '#7FC4FF', opacity: v.interpolate({ inputRange: [0, 0.08, 0.7, 1], outputRange: [0, 0.4, 0.12, 0] }), transform: [{ scale: go(v, 0.15, 1.25) }] }} />;
}
/** Destello de cuatro puntas que parpadea, como en la 4. */
function Glint({ i }: { i: number }) {
  const { width, height } = useWindowDimensions();
  const v = useLoop(2600 + ((i * 7) % 5) * 520, (i % 8) * 330);
  const size = 8 + ((i * 5) % 4) * 5;
  return (
    <Animated.View style={{ position: 'absolute', left: ((i * 61.8) % 100) / 100 * width, top: ((i * 38.2 + 7) % 100) / 100 * height, opacity: v.interpolate({ inputRange: [0, 0.4, 0.6, 1], outputRange: [0, 0.75, 0.75, 0] }), transform: [{ translateY: go(v, 14, -14) }] }}>
      <Svg width={size} height={size} viewBox="0 0 20 20"><Path d="M10 0L11.6 8.4L20 10L11.6 11.6L10 20L8.4 11.6L0 10L8.4 8.4Z" fill={['#FFFFFF', '#9FB8FF', '#FFE27A'][i % 3]} /></Svg>
    </Animated.View>
  );
}

/**
 * El juramento de un arcano, como en los juegos: la escena se oscurece sin irse, las estrofas aparecen solas y se quedan,
 * y al aceptar se desvanece todo. Un primer toque termina de mostrarlo. Completo, se queda ahí hasta que se toca.
 */
export function Oath({ verses, dim, onNext }: { verses: Verses; /** Oscurece la app poco a poco; tras otra animación ya se empieza a oscuras. */ dim?: boolean; onNext: () => void }) {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const [box, setBox] = useState({ width, height });
  const voice = VOICE[theme.id];
  const dark = useAppear(true, 700);
  const shine = useLoop(theme.id === 'golpe' ? 3200 : 4600);
  const [out] = useState(() => new Animated.Value(1));
  const pieces = useMemo(() => (voice.steps ? verses.flatMap((v) => v.map((l) => [l])) : verses), [verses, voice]);
  const [shown, setShown] = useState(0);
  const leaving = useRef(false);
  const complete = useRef(Infinity);
  useEffect(() => {
    if (shown >= pieces.length) {
      complete.current = Date.now();
      return;
    }
    // La siguiente espera a que dé tiempo a leer la anterior.
    const wait = shown ? (voice.steps ? 750 : 900) + spoken([pieces[shown - 1]]).length * (voice.steps ? 19 : 25) : dim ? 750 : 300;
    const timer = setTimeout(() => setShown(shown + 1), wait);
    return () => clearTimeout(timer);
  }, [shown, pieces, dim, voice]);
  const next = () => {
    if (leaving.current) return;
    if (shown < pieces.length) return setShown(pieces.length);
    // Quien tocaba para acelerarlo no debe saltárselo si se completa justo entonces.
    if (Date.now() - complete.current < 1000) return;
    leaving.current = true;
    Animated.timing(out, { toValue: 0, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start(onNext);
  };
  const said = spoken(verses);
  const wide = Math.min(width - 44, 600);
  // Todo tiene que caber a la vez: se reparte el alto entre las letras que hay.
  const size = Math.max(17, Math.min(37 * Math.min(1.3, width / 390), Math.sqrt((wide * height * 0.6) / (said.length * voice.em * 1.24 * (voice.steps ? 1.5 : 1.18)))));
  const from = pieces.map((_, i) => pieces.slice(0, i).flat().reduce((n, l) => n + words(l).length, 0));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={said} accessibilityHint="Toca para continuar" onPress={next} onLayout={(e) => setBox(e.nativeEvent.layout)} style={{ flex: 1, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: dim ? dark : 1 }]}>
        {/* En Android la ventana crece al abrirse, y un dibujo al «100%» se queda con el alto de antes. */}
        <Svg key={`${box.width}x${box.height}`} width={box.width} height={box.height}><Defs><LinearGradient id="velo" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.25" stopColor={voice.veil[0]} stopOpacity={0.955} /><Stop offset="1" stopColor={voice.veil[1]} stopOpacity={0.92} /></LinearGradient></Defs><Rect width={box.width} height={box.height} fill="url(#velo)" /></Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: out, pointerEvents: 'none' }]}>
        {theme.id === 'marea' && [0, 1, 2].map((i) => <Ripple key={i} i={i} />)}
        {theme.id === 'sintonia' && Array.from({ length: 26 }, (_, i) => <Glint key={i} i={i} />)}
      </Animated.View>
      <Animated.View style={{ width: wide, gap: size * (voice.steps ? 0.5 : 0.95), opacity: out, pointerEvents: 'none' }}>
        {pieces.map((lines, i) => (
          <Piece key={i} on={i < shown} voice={voice} indent={voice.steps ? [0, 26, 12][i % 3] : 0}>
            {(shining) => lines.map((line, j) => <Line key={j} line={line} voice={voice} size={size} shine={shining ? shine : undefined} from={from[i] + j * 5} />)}
          </Piece>
        ))}
      </Animated.View>
    </Pressable>
  );
}
