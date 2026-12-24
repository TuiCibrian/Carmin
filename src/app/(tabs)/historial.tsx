import { View } from 'react-native';
import { useTheme } from '../../components/theme';
import { ConfirmButton, Screen, Slab, Txt } from '../../components/ui';
import { useStore } from '../../lib/store';

export default function Historial() {
  const { ui } = useTheme();
  const { data, update } = useStore();
  return (
    <Screen title="Historial">
      {data.log.length === 0 && <Txt kind="dim">Lo que registres aparecerá aquí.</Txt>}
      {data.log.map((l) => (
        <Slab key={l.id} style={ui.card}>
          <Txt kind="name">{l.name}</Txt>
          <Txt kind="dim">
            {new Date(l.at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </Txt>
          <View style={ui.row}>
            {data.stats.filter((s) => l.points[s.id] > 0).map((s) => (
              <Txt key={s.id} style={{ color: s.color, fontWeight: '700' }}>{s.name} +{l.points[s.id]}</Txt>
            ))}
          </View>
          {l.memory && <Txt>«{l.memory}»</Txt>}
          <ConfirmButton label="Borrar" onConfirm={() => update((d) => ({ ...d, log: d.log.filter((x) => x.id !== l.id) }))} />
        </Slab>
      ))}
    </Screen>
  );
}
