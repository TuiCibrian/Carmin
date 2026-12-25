import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { allSuits } from '../lib/minor';
import { newId, type AppData } from '../lib/model';
import { useStore } from '../lib/store';
import { changeCard, flipCard, freeSides, rankAfter, sideMeaning, sideName, type Side, type Turned } from '../lib/turns';
import { CardPicker } from './card-picker';
import { useTheme } from './theme';
import { Spot } from './tour';
import { SideCard, Turning } from './turning';
import { Button, Slab, Txt } from './ui';

const keyOf = (side: Side) => ('card' in side ? `m:${side.card}` : `a:${side.arcana}`);
type Shown = { turned: Turned; before: AppData };

/** Girar o cambiar la carta de alguien. La pantalla de la persona lo guarda, porque al cambiar de baraja ella misma deja de existir. */
export function useTurning(id: string) {
  const { data, update } = useStore();
  const [shown, setShown] = useState<Shown | null>(null);
  const show = (turned: Turned) => { setShown({ turned, before: data }); update(() => turned.next); };
  const view = shown && (
    <Turning
      turned={shown.turned}
      onUndo={() => { update(() => shown.before); setShown(null); }}
      onClose={() => {
        const { from, to } = shown.turned;
        setShown(null);
        if ('card' in from !== 'card' in to) router.replace({ pathname: 'card' in to ? '/menor/[id]' : '/link/[id]', params: { id } });
      }}
    />
  );
  return { show, view };
}

function ChangeModal({ id, onPick, onClose }: { id: string; onPick: (side: Side) => void; onClose: () => void }) {
  const { ui } = useTheme();
  const { data } = useStore();
  const [deck, setDeck] = useState(() => data.minors.find((k) => k.id === id)?.card.replace(/-\d+$/, '') ?? 'major');
  const [value, setValue] = useState<string>();
  const free = freeSides(data, id);
  const sides = deck === 'major' ? free.major : free.minor[deck] ?? [];
  const side = sides.find((s) => keyOf(s) === value);
  const { before, after, major, wasMajor, back } = side ? rankAfter(data, id, side) : { before: 0, after: 0, major: true, wasMajor: true, back: false };
  const note = major === wasMajor ? `Conserva su ${major ? 'rango' : 'nivel'} ${after}.` : back ? `Recupera su rango ${after}.` : major ? `Su nivel ${before} pasa a ser rango ${after}.` : `Su rango ${before} pasa a ser nivel ${after}. Si vuelve a un arcano mayor, lo recupera.`;
  return (
    <CardPicker
      title="Cambiar de arcano"
      choices={sides.map((s) => ({ id: keyOf(s), name: sideName(data, s), card: (color) => <SideCard side={s} width={84} color={color} /> }))}
      value={value}
      onChange={setValue}
      tabs={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={[ui.row, { flexWrap: 'nowrap', gap: 4, paddingVertical: 2 }]}>
          {[{ id: 'major', name: 'Mayores' }, ...allSuits(data)].map((d) => <Button key={d.id} quiet={d.id !== deck} selected={d.id === deck} label={d.name} onPress={() => { setDeck(d.id); setValue(undefined); }} />)}
        </ScrollView>
      }
      hint="Elige su nueva carta."
      notes={side ? [sideMeaning(data, side), note] : []}
      confirm="Cambiar"
      onConfirm={() => side && onPick(side)}
      onClose={onClose}
    />
  );
}

/** Los botones de la carta, en la pantalla de cada persona. */
export function CardActions({ id, onTurn }: { id: string; onTurn: (turned: Turned) => void }) {
  const { C, ui } = useTheme();
  const { data } = useStore();
  const [open, setOpen] = useState<'flip' | 'change' | null>(null);
  const [story, setStory] = useState('');
  const { reversed, name } = [...data.links, ...data.minors].find((k) => k.id === id)!;
  const close = () => { setOpen(null); setStory(''); };
  return (
    <>
      <Txt kind="heading">Su carta</Txt>
      <Spot id="link-card"><Slab style={ui.card}>
        {open === 'flip' ? (
          <>
            <Txt>¿Qué pasó con {name} para que su carta se {reversed ? 'enderece' : 'invierta'}?</Txt>
            <TextInput multiline style={[ui.input, ui.area]} accessibilityLabel="Qué pasa con la carta" placeholder="Cuéntalo con tus palabras" placeholderTextColor={C.dim} value={story} onChangeText={setStory} />
            <View style={ui.row}>
              <Button label={reversed ? 'Enderezar' : 'Invertir'} disabled={!story.trim()} onPress={() => { onTurn(flipCard(data, id, story, newId())); close(); }} />
              <Button quiet label="Cancelar" onPress={close} />
            </View>
          </>
        ) : (
          <>
            <Txt kind="dim">{reversed ? 'Está invertida: es la misma carta, vivida de otra manera. Puede quedarse así o volver a estar derecha.' : 'Cada carta tiene dos caras, y ninguna es la mala. Invertirla cambia lo que significa, no el rango ni el nivel.'}</Txt>
            <View style={ui.row}>
              <Button quiet label={reversed ? 'Enderezar carta' : 'Invertir carta'} onPress={() => setOpen('flip')} />
              <Button quiet label="Cambiar de arcano" onPress={() => setOpen('change')} />
            </View>
          </>
        )}
      </Slab></Spot>
      {open === 'change' && <ChangeModal id={id} onClose={close} onPick={(side) => { onTurn(changeCard(data, id, side, newId())); close(); }} />}
    </>
  );
}
