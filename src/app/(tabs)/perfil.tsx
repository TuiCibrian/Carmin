import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ArcanaCard, Portrait } from '../../components/card-art';
import { Columns, StatBars } from '../../components/charts';
import { ProfileArcana } from '../../components/profile-arcana';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { Button, FitText, Plate, Screen, Slab, Txt } from '../../components/ui';
import { linkView, recap, titleFor } from '../../lib/game';
import { age, arcanaFrom, isBirthday, mainSource, pointsOf, streaks, weekdays, weeklyPoints } from '../../lib/profile';
import { useStore } from '../../lib/store';

const DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const GEAR = 'M10.300 2h3.400l.5 2.700 1.900.8 2.300-1.600 2.400 2.400-1.600 2.300.8 1.900 2.700.5v3.400l-2.700.5-.8 1.900 1.600 2.300-2.400 2.400-2.300-1.600-1.900.8-.5 2.700h-3.400l-.5-2.700-1.900-.8-2.300 1.600-2.400-2.400 1.600-2.300-.8-1.900L1.300 14.400V11l2.700-.5.8-1.900-1.600-2.300 2.400-2.400 2.300 1.600 1.900-.8z';

function Gear() {
  const { theme } = useTheme();
  const { line, face, text } = theme.buttons.ground.main;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Ajustes" onPress={() => router.push('/editar')} style={({ pressed }) => ({ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: face, borderWidth: 2, borderColor: line ?? text, opacity: pressed ? 0.6 : 1 })}>
      <Svg width={28} height={28} viewBox="0 0 24 25.4"><Path d={GEAR} fill="none" stroke={text} strokeWidth={2} strokeLinejoin="round" /><Path d="M12 9.200a3.500 3.500 0 1 0 .01 0Z" fill="none" stroke={text} strokeWidth={2} /></Svg>
    </Pressable>
  );
}

/** Un dato tuyo con hechuras de carta: rótulo arriba, el dato grande y una nota debajo. */
function Fact({ label, value, note, color, width }: { label: string; value: string; note: string; color: string; width: number }) {
  const { theme, C } = useTheme();
  const inner = width - 30;
  return (
    <View accessible accessibilityLabel={`${label}: ${value}. ${note}`} style={{ width, minHeight: width * 1.25, borderWidth: 3, borderColor: color, borderRadius: theme.id === 'sintonia' ? 16 : 0, backgroundColor: C.card, padding: 5 }}>
      <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: theme.id === 'sintonia' ? 9 : 0, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 6, gap: 6 }}>
        <Txt style={{ fontSize: 13, textAlign: 'center', color: C.dim }}>{label}</Txt>
        <FitText text={value} width={inner} max={52} color={C.text} />
        <Txt style={{ fontSize: 13, textAlign: 'center', color: C.text }}>{note}</Txt>
      </View>
    </View>
  );
}

export default function Perfil() {
  const { theme, C, ui } = useTheme();
  const { data, game, now } = useStore();
  const { width } = useWindowDimensions();
  const profile = data.profile;
  if (!profile) return null;
  const main = mainSource(data);
  const arcana = main && arcanaFrom(data, main);
  const { log } = data;

  const { days, count, favorite } = recap(log);
  const streak = streaks(log, now);
  const best = game.stats.reduce((a, b) => (b.rank > a.rank || (b.rank === a.rank && b.ratio > a.ratio) ? b : a));
  const links = data.links.map((link) => ({ link, rank: linkView(data, link, now).rank })).sort((a, b) => b.rank - a.rank);
  const byDay = weekdays(log);
  const strong = byDay.indexOf(Math.max(...byDay));
  const weeks = weeklyPoints(log, now);
  const times = log.filter((l) => l.name === favorite).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  // Dos por fila en cualquier teléfono; en pantallas anchas, tres.
  const inside = Math.min(width, 560) - 40;
  const card = inside > 440 ? (inside - 28) / 3 : (inside - 14) / 2;
  const facts = [
    { label: 'En el camino', value: String(days), note: days === 1 ? 'día' : 'días', color: C.gold },
    { label: 'Mejor racha', value: String(streak.best), note: `${streak.best === 1 ? 'día' : 'días'} · ahora, ${streak.now}`, color: theme.star.fill },
    { label: 'Tu mejor estadística', value: best.stat.name, note: `${titleFor(best.stat, best.rank)} · rango ${best.rank}`, color: best.stat.color },
    ...(links[0] ? [{ label: 'Tu vínculo más fuerte', value: links[0].link.name, note: `Rango ${links[0].rank}`, color: C.gold }] : []),
    { label: 'Tu día fuerte', value: DAYS[strong][0].toUpperCase() + DAYS[strong].slice(1), note: plural(byDay[strong], 'registro', 'registros'), color: theme.star.fill },
    { label: 'Registros', value: String(count), note: `${plural(data.links.length + data.minors.length, 'Social Link', 'Social Links')}`, color: C.gold },
  ];
  const today = isBirthday(profile.birth ?? '0-0-0', now);

  return (
    <Screen title="Perfil" action={<Spot id="gear"><Gear /></Spot>}>
      <Slab edge={C.gold} style={[ui.card, { gap: 14 }]}>
        <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
          <View style={{ width: arcana ? 164 : 124 }}>
            <Portrait name={profile.name} photo={profile.photo} size={124} color={C.gold} />
            {arcana && <View style={{ position: 'absolute', right: 0, bottom: -8 }}><ArcanaCard arcana={arcana} width={58} color={C.gold} /></View>}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt kind="name" style={{ fontSize: ui.name.fontSize * 1.25, lineHeight: ui.name.lineHeight * 1.25 }}>{profile.name}</Txt>
            {arcana && <Txt style={{ color: C.gold }}>{arcana.name}</Txt>}
            {profile.job && <Txt kind="dim">{profile.job}</Txt>}
            {profile.birth && <Txt kind="dim">{today ? '¡Feliz cumpleaños! ' : ''}{plural(age(profile.birth, now), 'año', 'años')}</Txt>}
          </View>
        </View>
        {profile.motto && <Txt style={{ fontStyle: 'italic', marginTop: 6 }}>«{profile.motto}»</Txt>}
        {profile.goal && <View><Txt kind="dim">Tu meta</Txt><Txt>{profile.goal}</Txt></View>}
        {profile.likes.length > 0 && (
          <View accessible accessibilityLabel={`Gustos: ${profile.likes.join(', ')}`} style={[ui.row, { gap: 8 }]}>
            {profile.likes.map((x) => <Plate key={x} face={C.press} style={{ paddingHorizontal: 14, paddingVertical: 5, maxWidth: '100%' }}><Txt style={{ fontSize: 14, color: C.text }}>{x}</Txt></Plate>)}
          </View>
        )}
        <View style={ui.row}><Button quiet label="Editar mis datos" onPress={() => router.push('/mis-datos')} /></View>
      </Slab>

      <Txt kind="heading">Tus arcanos</Txt>
      <Txt kind="dim">Toca una carta para saber de dónde sale o para que te represente.</Txt>
      <Spot id="my-arcana" style={{ gap: 14 }}><ProfileArcana profile={profile} /></Spot>

      <Txt kind="heading">Tus cartas</Txt>
      {count === 0 ? <Txt>Cuando registres algo, aquí saldrán tus datos y tus gráficas.</Txt> : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>{facts.map((f) => <Fact key={f.label} {...f} width={card} />)}</View>
          <Slab style={ui.card}><Txt kind="dim">Lo que más repites</Txt><Txt kind="name">{favorite}</Txt><Txt kind="dim">{plural(times, 'vez', 'veces')}</Txt></Slab>

          <Txt kind="heading">Tus gráficas</Txt>
          <Columns key={weeks[7].from} title="Puntos por semana" start={7} columns={weeks.map(({ from, value }, i) => {
            const day = new Date(from);
            return { label: i === 7 ? 'Ahora' : `${day.getDate()}/${day.getMonth() + 1}`, value, detail: `${i === 7 ? 'Esta semana' : `Semana del ${day.toLocaleDateString('es', { day: 'numeric', month: 'long' })}`}: ${plural(value, 'punto', 'puntos')}` };
          })} />
          <StatBars title="Puntos por estadística" rows={data.stats.map((stat) => ({ stat, value: pointsOf(log, stat.id) }))} />
          <Columns title="Qué días registras más" start={strong} columns={byDay.map((value, i) => ({ label: 'LMXJVSD'[i], value, detail: `Los ${DAYS[i].replace(/([^s])$/, '$1s')}: ${plural(value, 'registro', 'registros')}` }))} />
        </>
      )}
      <Tour id="perfil" />
    </Screen>
  );
}
