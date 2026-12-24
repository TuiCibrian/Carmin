import { useState } from 'react';
import { Animated, Platform, TextInput, View } from 'react-native';
import { allTitles, FIRST_CAP } from '../lib/game';
import { ALL_TITLES, BASE_TITLES, editStat, GENERIC_RANKS } from '../lib/model';
import { useStore } from '../lib/store';
import { useTheme } from './theme';
import { Button, Slab, Txt } from './ui';

export const cleanNames = (names: string[]) => names.map((n) => n.trim());

const ROW = 46;
const STEP = ROW + 8;
// Sin esto, en el iPhone el dedo desplazaría la página en lugar de arrastrar.
const GRIP = Platform.select<object>({ web: { touchAction: 'none', cursor: 'grab', userSelect: 'none' }, default: {} });

function move(names: string[], from: number, to: number): string[] {
  const rest = names.filter((_, i) => i !== from);
  return [...rest.slice(0, to), names[from], ...rest.slice(to)];
}

/** Un campo por rango. Los números no se mueven: se arrastra cada nombre por su asa. */
export function RankFields({ names, onChange, color }: { names: string[]; onChange: (names: string[]) => void; color: string }) {
  const { C, type, ui } = useTheme();
  const [drag, setDrag] = useState<{ from: number; to: number; startY: number } | null>(null);
  const [offset] = useState(() => new Animated.Value(0));
  const place = (i: number) => Math.min(names.length - 1, Math.max(0, i));
  const follow = (y: number) => {
    if (!drag) return;
    const by = Math.min((names.length - 1 - drag.from) * STEP, Math.max(-drag.from * STEP, y - drag.startY));
    offset.setValue(by);
    const to = place(drag.from + Math.round(by / STEP));
    if (to !== drag.to) setDrag({ ...drag, to });
  };
  const drop = () => {
    if (drag && drag.to !== drag.from) onChange(move(names, drag.from, drag.to));
    setDrag(null);
  };
  /** Las demás filas dejan hueco donde caería la que se arrastra. */
  const shift = (i: number) => {
    if (!drag || i === drag.from) return 0;
    if (i > drag.from && i <= drag.to) return -STEP;
    return i < drag.from && i >= drag.to ? STEP : 0;
  };
  return (
    <View style={{ gap: STEP - ROW }}>
      {names.map((name, i) => {
        const held = drag?.from === i;
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: ROW, zIndex: held ? 1 : 0 }}>
            <Txt style={{ ...type(20), color, width: 28, textAlign: 'center' }}>{i + 1}</Txt>
            <Animated.View style={{ flex: 1, flexDirection: 'row', height: ROW, elevation: held ? 6 : 0, transform: [{ translateY: held ? offset : shift(i) }] }}>
              <TextInput style={[ui.input, held && { borderColor: color }]} accessibilityLabel={`Nombre del rango ${i + 1}`} placeholder={`Rango ${i + 1}`} placeholderTextColor={C.dim} maxLength={24} value={name} onChangeText={(text) => onChange(names.map((n, k) => (k === i ? text : n)))} />
              <View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={`Mover el nombre del rango ${i + 1}`}
                accessibilityActions={[{ name: 'increment', label: 'Subir' }, { name: 'decrement', label: 'Bajar' }]}
                onAccessibilityAction={(e) => onChange(move(names, i, place(i + (e.nativeEvent.actionName === 'increment' ? -1 : 1))))}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(e) => {
                  offset.setValue(0);
                  setDrag({ from: i, to: i, startY: e.nativeEvent.pageY });
                  return true; // impide que la lista se desplace mientras se arrastra
                }}
                onResponderMove={(e) => follow(e.nativeEvent.pageY)}
                onResponderRelease={drop}
                onResponderTerminationRequest={() => false}
                onResponderTerminate={() => setDrag(null)}
                style={[{ width: 50, height: ROW, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: held ? color : C.line }, GRIP]}>
                {[0, 1, 2].map((k) => <View key={k} style={{ width: 20, height: 3, backgroundColor: held ? C.ink : C.text }} />)}
              </View>
            </Animated.View>
          </View>
        );
      })}
    </View>
  );
}

/** Rellena los huecos con nombres genéricos, sin tocar lo ya escrito ni repetirlo. */
export function suggestNames(names: string[]): string[] {
  const pool = allTitles({ ranks: GENERIC_RANKS });
  const used = new Set(cleanNames(names));
  return names.map((n, i) => {
    if (n.trim()) return n;
    const pick = [pool[i], ...pool.slice(0, names.length)].find((p) => !used.has(p)) ?? pool[i];
    used.add(pick);
    return pick;
  });
}

/** Al abrirse los niveles extra: repasa los diez nombres de cada estadística creada por ti, una a una. */
export function NameAllRanks({ onDone }: { onDone: () => void }) {
  const { type, ui } = useTheme();
  const { data, update } = useStore();
  // La lista se fija al entrar: guardar una no debe mover a las demás.
  const [ids] = useState(() => {
    const pending = data.stats.filter((s) => s.ranks.length === BASE_TITLES);
    return (pending.length > 0 ? pending : data.stats).map((s) => s.id);
  });
  const [step, setStep] = useState(0);
  const stat = data.stats.find((s) => s.id === ids[step]);
  const [names, setNames] = useState(() => (stat ? allTitles(stat) : []));
  if (!stat) return null;
  const last = step === ids.length - 1;
  const next = () => {
    update((d) => editStat(d, stat.id, { name: stat.name, color: stat.color, ranks: cleanNames(names) }));
    if (last) return onDone();
    setNames(allTitles(data.stats.find((s) => s.id === ids[step + 1])!));
    setStep(step + 1);
  };
  return (
    <Slab edge={stat.color} style={ui.card}>
      <Txt kind="dim">{step + 1} de {ids.length}</Txt>
      <Txt accessibilityRole="header" kind="name" style={{ ...type(26), color: stat.color }}>{stat.name}</Txt>
      <Txt>Ahora hay {ALL_TITLES} rangos. Los {FIRST_CAP} primeros son los tuyos y los demás, una propuesta: cámbialos o arrástralos por las tres rayas para reordenarlos.</Txt>
      <RankFields names={names} onChange={setNames} color={stat.color} />
      <View style={ui.row}><Button label={last ? 'Terminar' : 'Guardar y seguir'} disabled={names.some((n) => !n.trim())} onPress={next} /></View>
      <Txt kind="dim">Podrás cambiarlos cuando quieras en Ajustes.</Txt>
    </Slab>
  );
}
