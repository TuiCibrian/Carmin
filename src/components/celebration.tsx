import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';
import { FIRST_CAP, recap, titleFor, type Gain, type LinkGain, type Outcome, type RankUp as Rise } from '../lib/game';
import { BASE_TITLES, LINK_RANK, type LogEntry } from '../lib/model';
import { fitSize } from '../lib/fit';
import { useStore } from '../lib/store';
import { ArcanaCard, Portrait } from './card-art';
import { NameAllRanks } from './rank-names';
import { Button, C, DISPLAY, Slab, ui } from './ui';

/** Va de 0 a 1 al montarse; con «reducir movimiento» activado salta directamente al final. */
function useEntrance(delay: number, duration = 320) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduced) => {
      if (!alive) return;
      if (reduced) value.setValue(1);
      else Animated.timing(value, { toValue: 1, delay, duration, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
    });
    return () => { alive = false; value.stopAnimation(); };
  }, [value, delay, duration]);
  return value;
}

const RAYS = Array.from({ length: 12 }, (_, i) => {
  const at = (a: number, r: number) => `${100 + Math.cos(a) * r},${100 + Math.sin(a) * r}`;
  const a = (i * Math.PI) / 6;
  return `100,100 ${at(a, 150)} ${at(a + 0.24, 150)}`;
});

/** Una nota por cada punto de estadística; una estrella por cada punto de un Social Link. */
function Note({ index, color, symbol = '♪' }: { index: number; color: string; symbol?: string }) {
  const v = useEntrance(150 + index * 160);
  return (
    <Animated.Text style={{ color, fontSize: 40, lineHeight: 52, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }, { rotate: index % 2 ? '10deg' : '-10deg' }] }}>
      {symbol}
    </Animated.Text>
  );
}

function GainRow({ gain }: { gain: Gain }) {
  return (
    <View accessible accessibilityLabel={`${gain.stat.name}, ${gain.points} puntos`}>
      <Text style={[ui.name, { color: gain.stat.color, fontSize: 26, lineHeight: 40 }]}>{gain.stat.name}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {Array.from({ length: gain.points }, (_, i) => <Note key={i} index={i} color={gain.stat.color} />)}
      </View>
    </View>
  );
}

function RankUp({ gain, onNext }: { gain: Rise; onNext: () => void }) {
  const { data } = useStore();
  const { width } = useWindowDimensions();
  // Los nombres pueden haber cambiado hace un momento, al abrirse los niveles extra.
  const stat = data.stats.find((s) => s.id === gain.stat.id) ?? gain.stat;
  const burst = useEntrance(0, 420);
  const slam = useEntrance(180, 300);
  const reveal = useEntrance(520, 320);
  return (
    <View style={{ flex: 1, backgroundColor: C.accent, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: burst, transform: [{ scale: 1.5 }, { rotate: burst.interpolate({ inputRange: [0, 1], outputRange: ['-35deg', '0deg'] }) }] }]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
          {RAYS.map((points) => <Polygon key={points} points={points} fill="#A80A2A" />)}
        </Svg>
      </Animated.View>
      <SafeAreaView style={styles.center}>
        <Animated.View style={{ alignItems: 'center', opacity: slam, transform: [{ rotate: '-6deg' }, { scale: slam.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }] }}>
          <Slab color={C.ink} style={{ paddingHorizontal: 26, paddingVertical: 4 }}>
            <Text numberOfLines={1} style={[styles.stat, { color: gain.stat.color, fontSize: fitSize(gain.stat.name, width - 110, 34, 14) }]}>{gain.stat.name}</Text>
          </Slab>
          <Text accessibilityRole="header" style={styles.rank}>Rango {gain.after}</Text>
        </Animated.View>
        <Animated.View style={{ alignItems: 'center', gap: 6, opacity: reveal, transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
          <Text style={styles.old}>{titleFor(stat, gain.before)}</Text>
          <Slab color={C.text} style={{ paddingHorizontal: 28, paddingVertical: 6, marginBottom: 34 }}>
            <Text numberOfLines={1} style={[styles.title, { fontSize: fitSize(titleFor(stat, gain.after), width - 112, 40, 14) }]}>{titleFor(stat, gain.after)}</Text>
          </Slab>
          <Button light label="Continuar" onPress={onNext} />
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

/** Todas las estadísticas han llegado al 5: se abren los niveles 6 a 10. */
function Unlock({ log, onNext }: { log: LogEntry[]; onNext: () => void }) {
  const burst = useEntrance(0, 420);
  const slam = useEntrance(180, 300);
  const reveal = useEntrance(620, 320);
  const { days, count, favorite } = recap(log);
  return (
    <View style={{ flex: 1, backgroundColor: C.gold, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: burst, transform: [{ scale: 1.5 }, { rotate: burst.interpolate({ inputRange: [0, 1], outputRange: ['35deg', '0deg'] }) }] }]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
          {RAYS.map((points) => <Polygon key={points} points={points} fill="#F2A900" />)}
        </Svg>
      </Animated.View>
      <SafeAreaView style={styles.center}>
        <Animated.View style={{ alignItems: 'center', opacity: slam, transform: [{ rotate: '-6deg' }, { scale: slam.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }] }}>
          <Slab color={C.ink} style={{ paddingHorizontal: 26, paddingVertical: 4 }}>
            <Text style={[styles.stat, { color: C.gold }]}>Todas al {FIRST_CAP}</Text>
          </Slab>
          <Text accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} style={[styles.rank, { color: C.ink, fontSize: 68, lineHeight: 104 }]}>Despertar</Text>
        </Animated.View>
        <Animated.View style={{ gap: 18, alignItems: 'center', opacity: reveal, transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
          <Slab color={C.ink} style={{ padding: 24, gap: 8 }}>
            <Text style={ui.name}>Se abren los niveles 6 a 10</Text>
            <Text style={ui.text}>{days === 1 ? '1 día' : `${days} días`} de camino y {count} registros.</Text>
            <Text style={ui.text}>Lo que más has hecho: {favorite}.</Text>
            <Text style={ui.dim}>Lo que seguiste haciendo mientras esperabas también contaba.</Text>
          </Slab>
          <Button label="Continuar" onPress={onNext} />
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

/** Con los niveles 6 a 10 abiertos, toca ponerles nombre. */
function Naming({ onNext }: { onNext: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.screen}>
            <NameAllRanks onDone={onNext} />
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Un Social Link sube de rango: la carta cae sobre la mesa con lo que has contado. */
function LinkUp({ gain, story, onNext, onUndo }: { gain: LinkGain; story?: string; onNext: () => void; onUndo: () => void }) {
  const { data } = useStore();
  const { width } = useWindowDimensions();
  const slam = useEntrance(120, 380);
  const reveal = useEntrance(520, 320);
  const { link, after } = gain;
  const arcana = data.arcana.find((a) => a.id === link.arcana);
  const full = after === LINK_RANK;
  const color = full ? C.gold : C.text;
  return (
    <View style={{ flex: 1, backgroundColor: full ? '#5A3A00' : '#1B2A6B' }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 }}>
            <Animated.View style={{ flexDirection: 'row', alignItems: 'flex-end', opacity: slam, transform: [{ rotate: '-5deg' }, { scale: slam.interpolate({ inputRange: [0, 1], outputRange: [1.8, 1] }) }] }}>
              {arcana && <ArcanaCard arcana={arcana} width={150} color={color} />}
              <View style={{ marginLeft: -36, marginBottom: -12 }}><Portrait name={link.name} photo={link.photo} size={110} color={color} /></View>
            </Animated.View>
            <Text numberOfLines={1} style={[styles.stat, { color, fontSize: fitSize(link.name, width - 60, 34, 14) }]}>{link.name}</Text>
            <Text accessibilityRole="header" style={[styles.rank, { color, fontSize: 60, lineHeight: 92 }]}>Rango {after}</Text>
            <Animated.View style={{ width: '100%', maxWidth: 480, gap: 12, opacity: reveal }}>
              {full && <Text style={[ui.text, { textAlign: 'center' }]}>Vínculo completo. Este lazo ya no se rompe.</Text>}
              {story && <Text style={[ui.text, { textAlign: 'center' }]}>«{story}»</Text>}
              <View style={[ui.row, { justifyContent: 'center' }]}>
                <Button light label="Continuar" onPress={onNext} />
                <Button quiet label="Deshacer" onPress={onUndo} />
              </View>
            </Animated.View>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Los puntos ganados, después el desbloqueo si toca y cada subida de rango a pantalla completa. */
export function Celebration({ outcome, log, onUndo, onClose }: { outcome: Outcome; log: LogEntry[]; onUndo: () => void; onClose: () => void }) {
  const { entry, gains, rankUps, unlocked, link } = outcome;
  // Un avance no da puntos: va directo a su pantalla.
  const [step, setStep] = useState(entry.up ? 1 : 0);
  // Las de fábrica ya traen sus diez nombres. Se decide al abrir: nombrarlas no debe mover las pantallas.
  const { data } = useStore();
  const [naming] = useState(() => unlocked && data.stats.some((s) => s.ranks.length === BASE_TITLES));
  // El rango 5 que abre el resto va antes del desbloqueo; los que suben gracias a él, después.
  const opener = unlocked ? rankUps.filter((r) => r.before < FIRST_CAP).map((r) => ({ ...r, after: Math.min(r.after, FIRST_CAP) })) : rankUps;
  const later = unlocked ? rankUps.filter((r) => r.after > FIRST_CAP).map((r) => ({ ...r, before: FIRST_CAP })) : [];
  const screens: (Rise | 'unlock' | 'names' | 'link')[] = [...(entry.up ? (['link'] as const) : []), ...opener, ...(unlocked ? (['unlock'] as const) : []), ...(naming ? (['names'] as const) : []), ...later];
  const next = () => (step < screens.length ? setStep(step + 1) : onClose());
  const screen = screens[step - 1];
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={next}>
      {step === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000D' }}>
          <Slab edge={C.accent} style={{ padding: 26, gap: 14, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
            <Text style={ui.text}>{entry.name}</Text>
            {link && (
              <View accessible accessibilityLabel={`${link.link.name}, ${link.affinity === 1 ? '1 estrella' : `${link.affinity} estrellas`}`}>
                <Text style={[ui.name, { fontSize: 26, lineHeight: 40 }]}>{link.link.name}</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {Array.from({ length: link.affinity }, (_, i) => <Note key={i} index={i} color={C.gold} symbol="★" />)}
                </View>
              </View>
            )}
            {gains.map((g) => <GainRow key={g.stat.id} gain={g} />)}
            {entry.bonus && <Text style={ui.dim}>Incluye +1 por la stat de la semana.</Text>}
            <View style={ui.row}>
              <Button label="Continuar" onPress={next} />
              <Button quiet label="Deshacer" onPress={onUndo} />
            </View>
          </Slab>
        </View>
      ) : (
        screen === 'link' ? <LinkUp gain={link!} story={entry.memory} onNext={next} onUndo={onUndo} /> : screen === 'unlock' ? <Unlock key={step} log={log} onNext={next} /> : screen === 'names' ? <Naming onNext={next} /> : <RankUp key={step} gain={screen} onNext={next} />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 30 },
  stat: { fontFamily: DISPLAY, fontSize: 34, lineHeight: 52 },
  rank: { color: C.text, fontFamily: DISPLAY, fontSize: 88, lineHeight: 130, textTransform: 'uppercase' },
  old: { color: C.text, fontSize: 18, fontWeight: '700', textDecorationLine: 'line-through' },
  title: { color: C.ink, fontFamily: DISPLAY, fontSize: 40, lineHeight: 60 },
});
