import { Animated, Easing, Modal, Text, useWindowDimensions, View } from 'react-native';
import { sideMeaning, sideName, type Side, type Turned } from '../lib/turns';
import type { ThemeId } from '../lib/themes';
import { useStore } from '../lib/store';
import { ArcanaCard, Portrait, RATIO } from './card-art';
import { Banner, Stage } from './celebration';
import { Burst, Chill, Flash, Float, Flurry, Play, Rise, Slam, track, useEntrance, type Gesture } from './effects';
import { MinorCard } from './minor-card';
import { useTheme } from './theme';
import { Button, FitText, Plate, Slab, Txt } from './ui';

/** La carta de alguien, sea mayor o menor. */
export function SideCard({ side, width, color, reversed }: { side: Side; width: number; color?: string; reversed?: boolean }) {
  const { data } = useStore();
  if ('card' in side) return <MinorCard card={side.card} width={width} color={color} reversed={reversed} />;
  const arcana = data.arcana.find((a) => a.id === side.arcana);
  return arcana ? <ArcanaCard arcana={arcana} width={width} color={color} reversed={reversed} /> : null;
}

/** Cómo se invierte la carta en cada tema. Todas acaban boca abajo. */
const INVERT: Record<ThemeId, Gesture> = {
  // Se pliega como un ala y al abrirse está del revés.
  mariposa: { ms: 2200, sx: [[0, 1], [0.1, 0.7], [0.2, 1], [0.42, 0.02], [0.66, 1], [0.76, 0.72], [0.88, 1], [1, 1]], r: [[0, 0], [0.42, 0], [0.421, 180], [1, 180]], y: [[0, 0], [0.42, -0.12], [0.8, 0], [1, 0]] },
  // Se suelta un clavo y se queda colgando como un péndulo.
  espinas: { ms: 2600, r: [[0, 0], [0.06, -5], [0.12, 5], [0.18, -7], [0.24, 6], [0.46, 222], [0.6, 150], [0.72, 198], [0.83, 170], [0.92, 184], [1, 180]], y: [[0, 0], [0.24, 0], [0.42, 0.1], [0.6, 0], [1, 0]] },
  // Se hunde dando la vuelta despacio.
  marea: { ms: 2900, r: [[0, 0], [0.18, -12], [0.78, 192], [1, 180]], y: [[0, 0], [0.15, -0.06], [0.6, 0.34], [1, 0]], s: [[0, 1], [0.6, 0.78], [1, 1]] },
  // Pierde la señal, se apaga en una línea y vuelve al revés.
  sintonia: { ms: 1900, x: [[0, 0], [0.06, -0.06], [0.1, 0.06], [0.15, -0.05], [0.2, 0.05], [0.26, 0], [1, 0]], sy: [[0, 1], [0.28, 1], [0.36, 0.02], [0.5, 0.02], [0.6, 1.1], [0.68, 1], [1, 1]], sx: [[0, 1], [0.28, 1], [0.36, 1.4], [0.5, 1.4], [0.6, 1], [1, 1]], r: [[0, 0], [0.42, 0], [0.421, 180], [1, 180]] },
  // Salta, da vueltas y cae de cabeza.
  golpe: { ms: 1500, r: [[0, 0], [0.16, 16], [0.62, -540], [0.72, -530], [0.82, -544], [0.92, -540], [1, -540]], s: [[0, 1], [0.16, 0.9], [0.42, 1.75], [0.62, 0.9], [0.74, 1.05], [0.84, 1], [1, 1]] },
};
/** Cómo se endereza: no es la misma animación hacia atrás. */
const RESTORE: Record<ThemeId, Gesture> = {
  // Planea hacia arriba en círculo, aleteando.
  mariposa: { ms: 2600, r: [[0, 180], [0.1, 172], [0.8, 368], [1, 360]], y: [[0, 0], [0.45, -0.42], [1, 0]], x: [[0, 0], [0.25, -0.2], [0.65, 0.2], [1, 0]], sx: [[0, 1], [0.12, 0.55], [0.24, 1], [0.36, 0.55], [0.48, 1], [0.6, 0.55], [0.72, 1], [0.84, 0.75], [1, 1]] },
  // Un tirón de cadena la levanta de golpe.
  espinas: { ms: 2100, y: [[0, 0], [0.2, 0.14], [0.5, -0.4], [0.72, 0.06], [0.86, -0.03], [1, 0]], r: [[0, 180], [0.2, 176], [0.52, 372], [0.7, 352], [0.86, 364], [1, 360]] },
  // Coge impulso y salta fuera del agua.
  marea: { ms: 2500, y: [[0, 0], [0.25, 0.3], [0.58, -0.46], [0.84, 0.08], [1, 0]], r: [[0, 180], [0.25, 188], [0.6, 340], [0.84, 366], [1, 360]], s: [[0, 1], [0.25, 0.85], [0.58, 1.12], [1, 1]] },
  // Gira a saltos, como el mando de una tele vieja.
  sintonia: { ms: 2300, r: [[0, 180], [0.14, 180], [0.18, 216], [0.28, 216], [0.32, 252], [0.42, 252], [0.46, 288], [0.56, 288], [0.6, 324], [0.7, 324], [0.75, 364], [0.8, 360], [1, 360]], sy: [[0, 1], [0.75, 1], [0.8, 1.14], [0.88, 1], [1, 1]] },
  // Sale despedida como una moneda y aterriza de pie.
  golpe: { ms: 1600, y: [[0, 0], [0.4, -0.7], [0.74, 0], [1, 0]], sx: [[0, 1], [0.12, 0.04], [0.24, 1], [0.36, 0.04], [0.48, 1], [0.6, 0.04], [0.72, 1], [1, 1]], r: [[0, 180], [0.36, 180], [0.361, 360], [1, 360]], s: [[0, 1], [0.4, 1.25], [0.74, 1.22], [0.8, 0.92], [0.88, 1.03], [1, 1]] },
};
/** La carta de antes se va y llega la nueva. En Golpe la vieja se rasga en dos mitades. */
const CHANGE: Record<ThemeId, { out: Gesture; in: Gesture; /** Cuándo entra la nueva. */ at: number }> = {
  mariposa: { out: { ms: 1100, sx: [[0, 1], [0.2, 0.6], [0.4, 1], [1, 0.02]], y: [[0, 0], [1, -0.18]], o: [[0, 1], [0.97, 1], [1, 0]] }, at: 1150, in: { ms: 1200, sx: [[0, 0.02], [0.5, 1], [0.66, 0.7], [0.82, 1], [1, 1]], y: [[0, -0.18], [1, 0]] } },
  espinas: { out: { ms: 1300, sy: [[0, 1], [0.2, 1.05], [1, 0.02]], y: [[0, 0], [0.2, -0.04], [1, 0.52]], r: [[0, 0], [0.2, -4], [1, 9]], o: [[0, 1], [0.9, 1], [1, 0]] }, at: 1250, in: { ms: 800, y: [[0, -2.4], [0.55, 0.05], [0.75, -0.04], [1, 0]], sy: [[0, 1.5], [0.55, 0.9], [1, 1]] } },
  marea: { out: { ms: 1500, x: [[0, 0], [0.2, -0.08], [1, 2.2]], y: [[0, 0], [0.5, -0.1], [1, 0.2]], r: [[0, 0], [1, 38]] }, at: 1000, in: { ms: 1700, x: [[0, -2.2], [0.8, 0.06], [1, 0]], y: [[0, 0.2], [0.45, -0.1], [1, 0]], r: [[0, -38], [0.8, 4], [1, 0]] } },
  sintonia: { out: { ms: 900, y: [[0, 0], [0.12, 0], [0.24, -0.14], [0.36, 0], [1, -1.2]] }, at: 1070, in: { ms: 900, y: [[0, 1.2], [0.7, -0.05], [0.85, 0.02], [1, 0]] } },
  golpe: { out: { ms: 900, r: [[0, 0], [0.1, 3], [0.2, -3], [0.3, 0], [1, 0]], o: [[0, 1], [0.8, 1], [1, 0]] }, at: 1150, in: { ms: 620, s: [[0, 3], [0.6, 0.9], [0.8, 1.05], [1, 1]], r: [[0, -26], [0.6, 3], [1, 0]], o: [[0, 0], [0.2, 1], [1, 1]] } },
};
const START = 700;

/** Media carta, para rasgarla. */
function Half({ side, width, color, left }: { side: Side; width: number; color: string; left: boolean }) {
  const v = useEntrance(START + 300, 620, Easing.in(Easing.cubic));
  const go = (to: number) => v.interpolate({ inputRange: [0, 1], outputRange: [0, to] });
  return (
    <Animated.View style={{ width: width / 2, height: width / RATIO, overflow: 'hidden', transform: [{ translateX: go(left ? -width * 1.9 : width * 1.9) }, { translateY: go(left ? 70 : -50) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', left ? '-46deg' : '40deg'] }) }] }}>
      <View style={{ position: 'absolute', left: left ? 0 : -width / 2 }}><SideCard side={side} width={width} color={color} /></View>
    </Animated.View>
  );
}

function Swap({ from, to, width }: { from: Side; to: Side; width: number }) {
  const { theme, C } = useTheme();
  const height = width / RATIO, { out, at, in: enter } = CHANGE[theme.id];
  const old = theme.id === 'golpe'
    ? <View style={{ flexDirection: 'row' }}><Half left side={from} width={width} color={C.text} /><Half left={false} side={from} width={width} color={C.text} /></View>
    : <SideCard side={from} width={width} color={C.text} />;
  return (
    // En Sintonía las cartas ruedan dentro de su marco, como una tele que cambia de canal.
    <View style={[{ width, height }, theme.id === 'sintonia' && { overflow: 'hidden', borderRadius: width * 0.12, backgroundColor: '#120B02' }]}>
      <View style={{ position: 'absolute' }}><Play gesture={out} delay={START} height={height}>{old}</Play></View>
      {/* Hasta su momento no se ve: plegada o a un lado, asomaría. */}
      <Play gesture={{ o: [[0, 0], [0.01, 1], [1, 1]], ...enter }} delay={START + at} height={height}><SideCard side={to} width={width} color={C.gold} /></Play>
    </View>
  );
}

/** El significado de antes se apaga y deja sitio al nuevo. */
function Meaning({ before, after, delay }: { before: string; after: string; delay: number }) {
  const { C } = useTheme();
  const v = useEntrance(delay, 500, Easing.linear);
  const text = { fontSize: 18, lineHeight: 25, textAlign: 'center', fontWeight: '600' } as const;
  return (
    <View accessible accessibilityLabel={after} style={{ minHeight: 52, alignSelf: 'stretch', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, opacity: track(v, [[0, 1], [0.45, 0], [1, 0]]) }}><Text style={[text, { color: C.dim }]}>{before}</Text></Animated.View>
      <Animated.View style={{ opacity: track(v, [[0, 0], [0.5, 0], [1, 1]]) }}><Text style={[text, { color: C.text }]}>{after}</Text></Animated.View>
    </View>
  );
}

const TITLES = { invert: 'Carta invertida', restore: 'De nuevo derecha', change: 'Nuevo arcano' } as const;

/** Pantalla completa para una carta que se invierte, se endereza o cambia. Se queda viva hasta que aceptas. */
export function Turning({ turned, onUndo, onClose }: { turned: Turned; onUndo: () => void; onClose: () => void }) {
  const { data } = useStore();
  const { theme, C, ui } = useTheme();
  const { width: screen, height } = useWindowDimensions();
  const { entry, name, photo, from, to, fromRank, toRank } = turned;
  const kind = entry.turn!.kind;
  const w = Math.min(172, height * 0.2), tall = w / RATIO;
  const gesture = kind === 'invert' ? INVERT[theme.id] : RESTORE[theme.id];
  const swap = CHANGE[theme.id];
  // El golpe de efecto: cuando la carta ya está en su sitio.
  const boom = START + (kind === 'change' ? swap.at + swap.in.ms * 0.6 : gesture.ms * 0.74);
  const light = kind === 'invert' ? [C.dim, C.text] : [C.gold, '#FFFFFF'];
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Stage show={kind} bits={kind === 'invert' ? undefined : <Flurry count={12} colors={light} />} front={kind === 'restore' ? <Flash delay={boom} color={C.gold} /> : undefined}>
        <Slam delay={120}><Banner text={TITLES[kind]} max={44} color={kind === 'invert' ? C.text : C.gold} /></Slam>
        <View style={{ marginVertical: 26, width: w, height: tall }}>
          <Burst delay={kind === 'change' ? START + swap.at * 0.8 : boom} count={kind === 'invert' ? 10 : 18} colors={light} reach={w * 1.35} />
          <Float delay={boom + 700}>
            {kind === 'change' ? <Swap from={from} to={to} width={w} /> : (
              <Play gesture={gesture} delay={START} height={tall}>
                <SideCard side={to} width={w} color={kind === 'invert' ? C.text : C.gold} />
                <Chill delay={START} ms={gesture.ms} width={w} height={tall} leaving={kind === 'restore'} />
              </Play>
            )}
          </Float>
          <View style={{ position: 'absolute', right: -w * 0.32, bottom: -w * 0.16 }}><Slam delay={360}><Portrait name={name} photo={photo} size={w * 0.56} color={C.gold} /></Slam></View>
        </View>
        <Rise delay={420}>
          <Plate face={C.ink}><FitText text={kind === 'change' ? `${sideName(data, from)} → ${sideName(data, to)}` : `${name} · ${sideName(data, to)}`} width={screen - 110} max={26} color={C.gold} /></Plate>
          <Slab style={[ui.card, { width: Math.min(screen - 48, 380), alignItems: 'center' }]}>
            <Meaning before={sideMeaning(data, from, kind === 'restore')} after={sideMeaning(data, to, kind === 'invert')} delay={boom} />
            {kind === 'change' && <Txt style={{ color: C.gold, textAlign: 'center', fontWeight: '700' }}>{fromRank === toRank ? `${name} conserva su ${toRank.toLowerCase()}` : `${name}: ${fromRank} → ${toRank}`}</Txt>}
          </Slab>
        </Rise>
        <Rise delay={boom + 500}>
          <View style={[ui.row, { justifyContent: 'center' }]}><Button light label="Continuar" onPress={onClose} /><Button quiet label="Deshacer" onPress={onUndo} /></View>
        </Rise>
      </Stage>
    </Modal>
  );
}
