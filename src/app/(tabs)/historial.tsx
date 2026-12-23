import { Text, View } from 'react-native';
import { C, ConfirmButton, Screen, Slab, ui } from '../../components/ui';
import { useStore } from '../../lib/store';

export default function Historial() {
  const { data, update } = useStore();
  return (
    <Screen title="Historial">
      {data.log.length === 0 && <Text style={ui.dim}>Lo que registres aparecerá aquí.</Text>}
      {data.log.map((l) => (
        <Slab key={l.id} edge={C.accent} style={ui.card}>
          <Text style={ui.name}>{l.name}</Text>
          <Text style={ui.dim}>
            {new Date(l.at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </Text>
          <View style={ui.row}>
            {data.stats.filter((s) => l.points[s.id] > 0).map((s) => (
              <Text key={s.id} style={{ color: s.color, fontWeight: '700' }}>{s.name} +{l.points[s.id]}</Text>
            ))}
          </View>
          {l.memory && <Text style={ui.text}>«{l.memory}»</Text>}
          <ConfirmButton label="Borrar" onConfirm={() => update((d) => ({ ...d, log: d.log.filter((x) => x.id !== l.id) }))} />
        </Slab>
      ))}
    </Screen>
  );
}
