import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { StarChart } from '../../components/star-chart';
import { Button, C, DISPLAY, Screen, Slab, ui } from '../../components/ui';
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

export default function Perfil() {
  const { game } = useStore();
  const { stats, cap, unlocked, weekly } = game;
  const maxed = stats.filter((s) => s.rank === cap).length;
  return (
    <Screen title="Perfil">
      <WebNotices />
      <StarChart game={game} />
      {unlocked && stats.some((s) => s.stat.ranks.length === BASE_TITLES) && (
        <Slab edge={C.gold} style={ui.card}>
          <Text style={ui.name}>Tienes rangos por nombrar</Text>
          <Text style={ui.text}>Se han abierto los niveles 6 a 10. Decide cómo se llaman en las estadísticas que creaste y reordena los que ya tenían.</Text>
          <View style={ui.row}><Button label="Nombrar rangos" onPress={() => router.push('/rangos')} /></View>
        </Slab>
      )}
      {weekly?.ready && (
        <Text style={ui.text}>
          Stat de la semana: <Text style={{ color: weekly.stat.color }}>{weekly.stat.name}</Text>
        </Text>
      )}
      {maxed > 0 && !unlocked && <Text style={ui.text}>{maxed} de {stats.length} al máximo</Text>}
      {stats.map((view) => {
        const { stat: s, rank, ratio, remaining, glow } = view;
        const note = difficulty(view);
        const lit = glow === 'on';
        return (
          <Slab key={s.id} edge={s.color} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <Text
              accessibilityLabel={`Rango ${rank} de ${cap}`}
              style={[
                { color: s.color, fontFamily: DISPLAY, fontSize: 48, lineHeight: 70, minWidth: 54, textAlign: 'center' },
                lit && { textShadowColor: s.color, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },
                glow === 'fading' && { opacity: 0.75 },
                glow === 'off' && { opacity: 0.4 },
              ]}>
              {rank}
            </Text>
            <View style={{ flex: 1, gap: 4 }}>
              <View>
                <Text style={ui.name}>{s.name}</Text>
                <Text style={[ui.text, { color: s.color }]}>{titleFor(s, rank)}</Text>
              </View>
              <View style={[ui.skewMore, { height: 10, backgroundColor: C.bg }]}>
                <View style={{ height: 10, width: `${ratio * 100}%`, backgroundColor: s.color }} />
              </View>
              <Text style={ui.dim}>{remaining ? `Faltan ${remaining} para el rango ${rank + 1}` : 'Rango máximo'}</Text>
              {note && <Text style={ui.dim}>{note}</Text>}
              {glow && <Text style={[ui.dim, lit && { color: s.color }]}>{GLOW[glow]}</Text>}
            </View>
          </Slab>
        );
      })}
    </Screen>
  );
}
