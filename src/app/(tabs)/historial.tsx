import { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { ConfirmButton, Screen, Slab, Txt } from '../../components/ui';
import { useStore } from '../../lib/store';

const PAGE = 20;

export default function Historial() {
  const { ui } = useTheme();
  const { data, update } = useStore();
  // Dibujar cientos de tarjetas a la vez tarda: se añaden según se baja.
  const [count, setCount] = useState(PAGE);
  return (
    <Screen title="Historial" onNearEnd={() => { if (count < data.log.length) setCount(count + PAGE); }}>
      {data.log.length === 0 && <Spot id="history"><Txt kind="dim">Lo que registres aparecerá aquí.</Txt></Spot>}
      {data.log.slice(0, count).map((l, i) => {
        const row = <Slab key={l.id} style={ui.card}>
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
        </Slab>;
        return i === 0 ? <Spot key={l.id} id="history">{row}</Spot> : row;
      })}
      <Tour id="historial" />
    </Screen>
  );
}
