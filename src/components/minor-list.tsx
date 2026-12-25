import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { cardName, MINOR_LEVEL, minorsByCard, minorView, readCard, allSuits } from '../lib/minor';
import { newId } from '../lib/model';
import { useStore } from '../lib/store';
import { listName } from '../lib/turns';
import { Portrait } from './card-art';
import { MinorCard } from './minor-card';
import { MinorForm } from './minor-form';
import { useTheme } from './theme';
import { Button, Slab, Txt } from './ui';

/** Los Social Links con arcano menor, por palo y del as al rey. */
export function MinorList() {
  const { C, type, ui } = useTheme();
  const { data, update } = useStore();
  const [creating, setCreating] = useState(false);
  const suits = allSuits(data);
  const rows = minorsByCard(data).map((m) => ({ m, suit: readCard(suits, m.card)?.suit }));
  return (
    <>
      {creating && <MinorForm onCancel={() => setCreating(false)} onSave={(draft) => { update((d) => ({ ...d, minors: [...d.minors, { ...draft, id: newId(), createdAt: Date.now() }] })); setCreating(false); }} />}
      <View style={ui.row}>
        <Button label="Nuevo Social Link" onPress={() => setCreating(true)} />
        <Button quiet label="Arcanos" onPress={() => router.push({ pathname: '/arcanos', params: { baraja: 'menores' } })} />
      </View>
      {data.minors.length === 0 && <Txt>Los arcanos menores son para la gente que también está ahí: compañeros, vecinos, conocidos. Suben de nivel cuando tú lo decides y van aparte de los mayores.</Txt>}
      {rows.map(({ m, suit }, i) => {
        const { level } = minorView(data, m.id);
        const color = level === MINOR_LEVEL ? C.gold : suit?.color ?? C.text;
        return (
          <View key={m.id} style={{ gap: 14 }}>
            {suit?.id !== rows[i - 1]?.suit?.id && <Txt kind="heading">{suit?.name}</Txt>}
            <Pressable accessibilityRole="button" accessibilityLabel={`${m.name}, ${listName(cardName(data, m.card), m.reversed)}, nivel ${level}`} onPress={() => router.push({ pathname: '/menor/[id]', params: { id: m.id } })}>
              {({ pressed }) => (
                <Slab pressed={pressed} edge={color} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
                  <View style={{ width: 86, height: 102 }}>
                    <MinorCard card={m.card} width={58} color={color} reversed={m.reversed} />
                    <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Portrait name={m.name} photo={m.photo} size={52} color={color} /></View>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Txt kind="name">{m.name}</Txt>
                    <Txt kind="dim">{listName(cardName(data, m.card), m.reversed)}</Txt>
                    <View style={[ui.row, { gap: 10 }]}>
                      <Txt style={{ ...type(22), color }}>Nivel {level}</Txt>
                      <Txt accessibilityElementsHidden importantForAccessibility="no" style={{ color: C.gold }}>{'★'.repeat(level)}</Txt>
                    </View>
                  </View>
                </Slab>
              )}
            </Pressable>
          </View>
        );
      })}
    </>
  );
}
