import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';
import type { Gain } from '../lib/model';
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

function Note({ index, color }: { index: number; color: string }) {
  const v = useEntrance(150 + index * 160);
  return (
    <Animated.Text style={{ color, fontSize: 40, lineHeight: 52, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }, { rotate: index % 2 ? '10deg' : '-10deg' }] }}>
      ♪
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

function RankUp({ gain, onNext }: { gain: Gain; onNext: () => void }) {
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
            <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.stat, { color: gain.stat.color }]}>{gain.stat.name}</Text>
          </Slab>
          <Text accessibilityRole="header" style={styles.rank}>Rango {gain.after}</Text>
        </Animated.View>
        <Animated.View style={{ alignItems: 'center', gap: 6, opacity: reveal, transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
          <Text style={styles.old}>{gain.stat.ranks[gain.before - 1]}</Text>
          <Slab color={C.text} style={{ paddingHorizontal: 28, paddingVertical: 6, marginBottom: 34 }}>
            <Text adjustsFontSizeToFit numberOfLines={1} style={styles.title}>{gain.stat.ranks[gain.after - 1]}</Text>
          </Slab>
          <Button light label="Continuar" onPress={onNext} />
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

/** Primero los puntos ganados y después, si los hay, cada subida de rango a pantalla completa. */
export function Celebration({ name, gains, onUndo, onClose }: { name: string; gains: Gain[]; onUndo: () => void; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const rankUps = gains.filter((g) => g.after > g.before);
  const next = () => (step < rankUps.length ? setStep(step + 1) : onClose());
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={next}>
      {step === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000D' }}>
          <Slab edge={C.accent} style={{ padding: 26, gap: 14, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
            <Text style={ui.text}>{name}</Text>
            {gains.map((g) => <GainRow key={g.stat.id} gain={g} />)}
            <View style={ui.row}>
              <Button label="Continuar" onPress={next} />
              <Button quiet label="Deshacer" onPress={onUndo} />
            </View>
          </Slab>
        </View>
      ) : (
        <RankUp key={step} gain={rankUps[step - 1]} onNext={next} />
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
