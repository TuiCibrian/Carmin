import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { arcanaFrom, birthNumber, mainSource, signOf, SOURCES, type Profile, type Source } from '../lib/profile';
import { QUIZ, SELVES } from '../lib/quiz';
import { useStore } from '../lib/store';
import { ArcanaCard } from './card-art';
import { CardModal, CardPicker } from './card-picker';
import { useTheme } from './theme';
import { Button, Txt } from './ui';

export const SOURCE_NAMES: Record<Source, string> = { quiz: 'Personalidad', birth: 'Nacimiento', sign: 'Signo', favorite: 'Favorito' };
const WIDTH = 128;

function reason(source: Source, p: Profile): string {
  if (source === 'birth' && p.birth) {
    const { sum, card } = birthNumber(p.birth);
    const digits = [...p.birth.split('-').reverse().join('')].join(' + ');
    return sum === (card || 22) ? `Las cifras de tu fecha: ${digits} = ${sum}.` : `Las cifras de tu fecha: ${digits} = ${sum}, y ${[...String(sum)].join(' + ')} = ${card || 22}.`;
  }
  if (source === 'sign' && p.birth) return `Eres ${signOf(p.birth).name}, y esta es la carta que la tradición le da a tu signo.`;
  if (source === 'quiz' && p.result) return SELVES[Number(p.result.slice(2))]?.about ?? '';
  return source === 'favorite' ? 'El que elegiste porque sí.' : '';
}

function FavoriteModal({ value, onPick, onClose }: { value?: string; onPick: (id: string) => void; onClose: () => void }) {
  const { data } = useStore();
  const [id, setId] = useState(value);
  return (
    <CardPicker
      title="Tu arcano favorito"
      choices={data.arcana.map((a) => ({ id: a.id, name: a.name, card: (color) => <ArcanaCard arcana={a} width={84} color={color} /> }))}
      value={id}
      onChange={setId}
      hint="Toca el que más te guste."
      notes={[data.arcana.find((a) => a.id === id)?.meaning]}
      confirm="Elegir"
      onConfirm={onPick}
      onClose={onClose}
    />
  );
}

/** Tus cuatro arcanos. Al tocar uno se abre, se explica y se puede elegir para que te represente. */
export function ProfileArcana({ profile }: { profile: Profile }) {
  const { C } = useTheme();
  const { height } = useWindowDimensions();
  const { data, update } = useStore();
  const [open, setOpen] = useState<Source | null>(null);
  const [picking, setPicking] = useState(false);
  const main = mainSource(data);
  const save = (patch: Partial<Profile>) => update((d) => (d.profile ? { ...d, profile: { ...d.profile, ...patch } } : d));
  const begun = profile.quiz?.length ?? 0;
  const empty: Record<Source, { text: string; button: string; go: () => void }> = {
    quiz: { text: begun > 0 && begun < QUIZ.length ? `Llevas ${begun} de ${QUIZ.length} preguntas.` : `Un test de ${QUIZ.length} preguntas. No hay respuestas buenas ni malas.`, button: begun > 0 && begun < QUIZ.length ? 'Seguir el test' : 'Hacer el test', go: () => router.push('/test') },
    birth: { text: 'Sale de sumar las cifras de tu fecha de nacimiento.', button: 'Poner mi fecha', go: () => router.push('/mis-datos') },
    sign: { text: 'Cada signo tiene su carta. Falta tu fecha de nacimiento.', button: 'Poner mi fecha', go: () => router.push('/mis-datos') },
    favorite: { text: 'El que más te guste, sin más razón.', button: 'Elegir favorito', go: () => setPicking(true) },
  };
  // La pantalla que se abre no debe quedar tapada por el recuadro.
  const leave = (go: () => void) => { setOpen(null); go(); };
  const arcana = open ? arcanaFrom(data, open) : undefined;
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16 }}>
        {SOURCES.map((s) => {
          const a = arcanaFrom(data, s);
          return (
            <Pressable key={s} accessibilityRole="button" accessibilityLabel={`${SOURCE_NAMES[s]}: ${a?.name ?? 'sin descubrir'}`} onPress={() => setOpen(s)} style={({ pressed }) => ({ width: WIDTH, gap: 4, opacity: pressed ? 0.6 : 1 })}>
              {a ? <ArcanaCard arcana={a} width={WIDTH} color={s === main ? C.gold : C.text} /> : (
                <View style={{ width: WIDTH, height: WIDTH / 0.58, borderWidth: 3, borderStyle: 'dashed', borderColor: C.dim, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}><Txt kind="name" style={{ fontSize: 48, lineHeight: 64, color: C.dim }}>?</Txt></View>
              )}
              <Txt style={{ textAlign: 'center' }}>{SOURCE_NAMES[s]}</Txt>
              <Txt kind="dim" style={{ textAlign: 'center' }}>{a?.name ?? 'Sin descubrir'}{s === main ? ' ★' : ''}</Txt>
            </Pressable>
          );
        })}
      </View>
      {open && !picking && (
        <CardModal title={SOURCE_NAMES[open]} onClose={() => setOpen(null)}>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ alignItems: 'center', gap: 10, paddingVertical: 4 }}>
            {arcana && <ArcanaCard arcana={arcana} width={Math.min(170, height * 0.19)} color={open === main ? C.gold : C.text} />}
            {arcana && <Txt kind="name" style={{ textAlign: 'center' }}>{[arcana.number, arcana.name].filter(Boolean).join(' · ')}</Txt>}
            {!!arcana?.meaning && <Txt kind="dim" style={{ textAlign: 'center' }}>{arcana.meaning}</Txt>}
            <Txt style={{ textAlign: 'center' }}>{arcana ? reason(open, profile) : empty[open].text}</Txt>
            {arcana && open === main && <Txt style={{ textAlign: 'center', color: C.gold }}>★ Es el que te representa.</Txt>}
          </ScrollView>
          <View style={{ gap: 4 }}>
            {!arcana && <Button label={empty[open].button} onPress={() => (open === 'favorite' ? empty[open].go() : leave(empty[open].go))} />}
            {arcana && open !== main && <Button label="Que me represente" onPress={() => save({ main: open })} />}
            {arcana && open === 'favorite' && <Button quiet label="Cambiar favorito" onPress={() => setPicking(true)} />}
            {arcana && open === 'quiz' && <Button quiet label={begun < QUIZ.length ? 'Seguir el test' : 'Ver mi resultado'} onPress={() => leave(() => router.push('/test'))} />}
            <Button quiet label="Cerrar" onPress={() => setOpen(null)} />
          </View>
        </CardModal>
      )}
      {picking && <FavoriteModal value={profile.favorite} onClose={() => setPicking(false)} onPick={(favorite) => { save({ favorite }); setPicking(false); }} />}
    </>
  );
}
