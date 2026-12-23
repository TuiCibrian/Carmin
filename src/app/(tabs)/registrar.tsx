import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Celebration } from '../../components/celebration';
import { C, Screen, Slab, ui } from '../../components/ui';
import { gains, newId, type Activity, type Gain } from '../../lib/model';
import { useStore } from '../../lib/store';

export default function Registrar() {
  const { data, update } = useStore();
  const [result, setResult] = useState<{ id: string; name: string; gains: Gain[] } | null>(null);

  const register = (a: Activity) => {
    const id = newId();
    setResult({ id, name: a.name, gains: gains(data, a.points) });
    update((d) => ({ ...d, log: [{ id, at: Date.now(), name: a.name, points: a.points }, ...d.log] }));
  };
  const undo = () => {
    update((d) => ({ ...d, log: d.log.filter((l) => l.id !== result?.id) }));
    setResult(null);
  };

  return (
    <Screen title="Registrar">
      <Text style={ui.dim}>Toca lo que acabas de hacer.</Text>
      {data.activities.length === 0 && <Text style={ui.text}>No hay actividades. Crea una en Editar.</Text>}
      {data.activities.map((a) => {
        const stats = data.stats.filter((s) => a.points[s.id] > 0);
        return (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            disabled={stats.length === 0}
            onPress={() => register(a)}>
            {({ pressed }) => (
              <Slab pressed={pressed} edge={stats[0]?.color ?? C.line} style={ui.card}>
            <Text style={ui.name}>{a.name}</Text>
            <View style={ui.row}>
              {stats.map((s) => (
                <Text key={s.id} style={{ color: s.color, fontWeight: '700' }}>{s.name} +{a.points[s.id]}</Text>
              ))}
              {stats.length === 0 && <Text style={ui.dim}>Sin puntos asignados</Text>}
            </View>
              </Slab>
            )}
          </Pressable>
        );
      })}

      {result && <Celebration key={result.id} name={result.name} gains={result.gains} onUndo={undo} onClose={() => setResult(null)} />}
    </Screen>
  );
}
