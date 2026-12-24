import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ArcanaCard } from '../components/card-art';
import { Spark } from '../components/effects';
import { useTheme } from '../components/theme';
import { Bar, Button, goBack, Screen, Slab, Txt } from '../components/ui';
import { arcanaById } from '../lib/profile';
import { leaders, QUIZ, runnersUp, SELVES } from '../lib/quiz';
import { useStore } from '../lib/store';

function Choice({ text, selected, onPress }: { text: string; selected?: boolean; onPress: () => void }) {
  const { C, ui } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={text} accessibilityState={{ selected: !!selected }} onPress={onPress}>
      {({ pressed }) => <Slab pressed={pressed} edge={selected ? C.gold : undefined} style={[ui.card, { paddingVertical: 18 }]}><Txt>{text}</Txt></Slab>}
    </Pressable>
  );
}

/** El test, pregunta a pregunta. Lo contestado se guarda: se puede dejar a medias. */
export default function Test() {
  const { C, ui } = useTheme();
  const { data, update } = useStore();
  const profile = data.profile!;
  const answers = profile.quiz ?? [];
  // Con el test ya hecho se entra al resultado.
  const [at, setAt] = useState(answers.length);
  const save = (patch: Partial<typeof profile>) => update((d) => (d.profile ? { ...d, profile: { ...d.profile, ...patch } } : d));
  const pick = (option: number) => {
    const next = [...answers.slice(0, at), option, ...answers.slice(at + 1)];
    const done = next.length === QUIZ.length, top = leaders(next);
    // Repetir el test no borra el resultado anterior hasta terminarlo; si hay empate, lo decides tú.
    save({ quiz: next, ...(done && { result: top.length === 1 ? `rw${top[0]}` : undefined }) });
    setAt(at + 1);
  };
  const restart = () => { save({ quiz: undefined }); setAt(0); };

  if (at < QUIZ.length) {
    const { ask, options } = QUIZ[at];
    return (
      <Screen key={at} back title="Test">
        <Txt kind="dim">Pregunta {at + 1} de {QUIZ.length}</Txt>
        <Bar value={at / QUIZ.length} color={C.gold} track="#0006" />
        <Txt kind="name" style={{ marginTop: 8 }}>{ask}</Txt>
        {options.map((o, i) => <Choice key={o.text} text={o.text} selected={answers[at] === i} onPress={() => pick(i)} />)}
        <Txt kind="dim">{at === 0 ? 'No hay respuestas mejores que otras. Elige lo que harías de verdad, no lo que te gustaría hacer.' : 'Puedes salir y seguir luego donde lo dejaste.'}</Txt>
        {at > 0 && <View style={ui.row}><Button quiet label="Pregunta anterior" onPress={() => setAt(at - 1)} /></View>}
      </Screen>
    );
  }

  const top = leaders(answers);
  const won = top.find((n) => `rw${n}` === profile.result);
  if (won === undefined)
    return (
      <Screen back title="La última">
        <Txt>Te pareces por igual a más de un arcano. ¿Cuál de estas frases podría ser tuya?</Txt>
        {/* Sin el orden de la baraja, que daría pistas. */}
        {[...top].sort((a, b) => ((a * 7) % 22) - ((b * 7) % 22)).map((n) => <Choice key={n} text={`«${SELVES[n].line}»`} onPress={() => save({ result: `rw${n}` })} />)}
        <View style={ui.row}><Button quiet label="Pregunta anterior" onPress={() => setAt(at - 1)} /></View>
      </Screen>
    );
  const arcana = arcanaById(data, `rw${won}`)!;
  return (
    <Screen key={won} back title="Tu arcano">
      <Slab edge={C.gold} style={[ui.card, { alignItems: 'center' }]}>
        <Spark width={280} height={330} colors={[C.gold, C.text]}><ArcanaCard arcana={arcana} width={160} color={C.gold} /></Spark>
        <Txt kind="name">{arcana.name}</Txt>
        <Txt kind="dim">{arcana.meaning}</Txt>
        <Txt style={{ textAlign: 'center' }}>{SELVES[won].about}</Txt>
      </Slab>
      <Txt kind="heading">También tienes algo de</Txt>
      {runnersUp(answers, won).map((n) => {
        const other = arcanaById(data, `rw${n}`)!;
        return (
          <Slab key={n} style={[ui.card, { flexDirection: 'row', gap: 16 }]}>
            <ArcanaCard arcana={other} width={70} color={C.line} />
            <View style={{ flex: 1, gap: 4 }}><Txt kind="name">{other.name}</Txt><Txt kind="dim">{SELVES[n].about}</Txt></View>
          </Slab>
        );
      })}
      <View style={ui.row}>
        <Button label={profile.main === 'quiz' ? 'Listo' : 'Que me represente'} onPress={() => { save({ main: 'quiz' }); goBack(); }} />
        {profile.main !== 'quiz' && <Button quiet label="Ahora no" onPress={goBack} />}
        <Button quiet label="Repetir el test" onPress={restart} />
      </View>
    </Screen>
  );
}
