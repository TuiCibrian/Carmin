import { Text, View } from 'react-native';
import { Radar } from '../../components/radar';
import { C, DISPLAY, Screen, Slab, ui } from '../../components/ui';
import { MAX_RANK, progress, totals } from '../../lib/model';
import { useStore } from '../../lib/store';

export default function Perfil() {
  const { data } = useStore();
  const points = totals(data.log);
  return (
    <Screen title="Perfil">
      <Radar stats={data.stats} points={points} />
      {data.stats.map((s) => {
        const { rank, ratio, remaining } = progress(points[s.id] ?? 0);
        return (
          <Slab key={s.id} edge={s.color} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
            <Text accessibilityLabel={`Rango ${rank} de ${MAX_RANK}`} style={{ color: s.color, fontFamily: DISPLAY, fontSize: 48, lineHeight: 70, minWidth: 30, textAlign: 'center' }}>{rank}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={ui.between}>
                <Text style={ui.name}>{s.name}</Text>
                <Text style={ui.text}>{s.ranks[rank - 1]}</Text>
              </View>
              <View style={[ui.skewMore, { height: 10, backgroundColor: C.bg }]}>
                <View style={{ height: 10, width: `${ratio * 100}%`, backgroundColor: s.color }} />
              </View>
              <Text style={ui.dim}>{remaining ? `Faltan ${remaining} para el rango ${rank + 1}` : 'Rango máximo'}</Text>
            </View>
          </Slab>
        );
      })}
    </Screen>
  );
}
