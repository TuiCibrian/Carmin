import { router } from 'expo-router';
import { View } from 'react-native';
import { StarChart } from '../../components/star-chart';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { Badge, Bar, Button, Screen, Slab, Txt } from '../../components/ui';
import { WebNotices } from '../../components/web-app';
import { titleFor, type Glow, type StatView } from '../../lib/game';
import { BASE_TITLES } from '../../lib/model';
import { useStore } from '../../lib/store';

const GLOW: Record<Glow, string> = { on: '✦ Brilla', fading: '✧ Se está apagando', off: 'Apagada: una actividad la reenciende' };

function difficulty({ adjust }: StatView): string | null {
  if (adjust > 0) return `Cuesta un ${adjust} % más: iba por delante`;
  if (adjust < 0) return `Cuesta un ${-adjust} % menos: necesita atención`;
  return null;
}

export default function Stats() {
  const { C, ui } = useTheme();
  const { game } = useStore();
  const { stats, cap, unlocked, weekly } = game;
  const maxed = stats.filter((s) => s.rank === cap).length;
  return (
    <Screen title="Stats">
      <WebNotices />
      <Spot id="star"><StarChart game={game} /></Spot>
      {unlocked && stats.some((s) => s.stat.ranks.length === BASE_TITLES) && (
        <Slab edge={C.gold} style={ui.card}>
          <Txt kind="name">Tienes rangos por nombrar</Txt>
          <Txt>Se han abierto los niveles 6 a 10. Decide cómo se llaman en las estadísticas que creaste y reordena los que ya tenían.</Txt>
          <View style={ui.row}><Button label="Nombrar rangos" onPress={() => router.push('/rangos')} /></View>
        </Slab>
      )}
      {weekly?.ready && (
        <Slab edge={weekly.stat.color} style={ui.card}>
          <Txt>Stat de la semana: <Txt style={{ color: weekly.stat.color }}>{weekly.stat.name}</Txt></Txt>
        </Slab>
      )}
      {maxed > 0 && !unlocked && <Txt>{maxed} de {stats.length} al máximo</Txt>}
      {stats.map((view, i) => {
        const { stat: s, rank, ratio, remaining, glow } = view;
        const note = difficulty(view);
        const lit = glow === 'on';
        const row = (
          <Slab key={s.id} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16 }]}>
            <Badge rank={rank} color={s.color} glow={glow} label={`Rango ${rank} de ${cap}`} />
            <View style={{ flex: 1, gap: 4 }}>
              <View>
                <Txt kind="name">{s.name}</Txt>
                <Txt style={{ color: s.color }}>{titleFor(s, rank)}</Txt>
              </View>
              <Bar value={ratio} color={s.color} />
              <Txt kind="dim">{remaining ? `Faltan ${remaining} para el rango ${rank + 1}` : 'Rango máximo'}</Txt>
              {note && <Txt kind="dim">{note}</Txt>}
              {glow && <Txt kind="dim" style={lit && { color: s.color }}>{GLOW[glow]}</Txt>}
            </View>
          </Slab>
        );
        return i === 0 ? <Spot key={s.id} id="stat">{row}</Spot> : row;
      })}
      <Tour id="stats" />
    </Screen>
  );
}
