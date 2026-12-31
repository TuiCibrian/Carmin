import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { allSuits, cardId, cardMeaning, cardName, CARDS, removeSuit, setCardPhoto, suitClash, suitUsers, SYMBOLS, type Suit } from '../lib/minor';
import { COLORS, newId } from '../lib/model';
import { useStore } from '../lib/store';
import { sideMeaning } from '../lib/turns';
import { CardModal } from './card-picker';
import { FormModal } from './form-modal';
import { MinorCard, SuitSymbol } from './minor-card';
import { PhotoButton } from './photo-button';
import { ColorPicker } from './stat-form';
import { useTheme } from './theme';
import { Spot } from './tour';
import { Button, ConfirmButton, Txt } from './ui';

/** Mayores o Menores. */
export function DeckTabs({ minor, onChange }: { minor: boolean; onChange: (minor: boolean) => void }) {
  const { ui } = useTheme();
  return (
    <View style={ui.row}>
      <Button quiet={minor} selected={!minor} label="Mayores" accessibilityLabel="Arcanos mayores" onPress={() => onChange(false)} />
      <Button quiet={!minor} selected={minor} label="Menores" accessibilityLabel="Arcanos menores" onPress={() => onChange(true)} />
    </View>
  );
}

/** Un botón por palo. */
export function SuitPicker({ value, onChange }: { value: string; onChange: (suit: string) => void }) {
  const { ui } = useTheme();
  const { data } = useStore();
  return (
    <View style={ui.row}>
      {allSuits(data).map((s) => <Button key={s.id} quiet={s.id !== value} selected={s.id === value} label={s.name} accessibilityLabel={`Palo ${s.name}`} onPress={() => onChange(s.id)} />)}
    </View>
  );
}

function SuitForm({ suit, onDone }: { suit?: Suit; onDone: (id?: string) => void }) {
  const { C, ui } = useTheme();
  const { data, update } = useStore();
  const [draft, setDraft] = useState<Suit>(suit ?? { id: '', name: '', symbol: 'luna', color: COLORS[data.suits.length % COLORS.length] });
  const clash = suitClash(data, draft.id, draft.name);
  const users = suit ? suitUsers(data, suit.id) : [];
  const save = () => {
    const next = { ...draft, id: draft.id || newId(), name: draft.name.trim() };
    update((d) => ({ ...d, suits: suit ? d.suits.map((s) => (s.id === suit.id ? next : s)) : [...d.suits, next] }));
    onDone(next.id);
  };
  return (
    <FormModal title={suit ? 'Editar palo' : 'Nuevo palo'} edge={draft.color} draft={draft} hint={draft.name.trim() ? undefined : 'Ponle nombre.'} save={suit ? 'Guardar' : 'Crear palo'} disabled={!draft.name.trim() || !!clash} onSave={save} onClose={() => onDone(suit?.id)}>
      <TextInput style={ui.input} placeholder="Nombre del palo" accessibilityLabel="Nombre del palo" placeholderTextColor={C.dim} maxLength={20} value={draft.name} onChangeText={(name) => setDraft((d) => ({ ...d, name }))} />
      <Txt kind="dim">Sus cartas serán «As de {draft.name.trim() || '…'}», «Rey de {draft.name.trim() || '…'}»…</Txt>
      <Txt>Símbolo</Txt>
      <View style={ui.row}>
        {Object.entries(SYMBOLS).map(([id, { name }]) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Símbolo ${name}`} accessibilityState={{ selected: draft.symbol === id }} onPress={() => setDraft((d) => ({ ...d, symbol: id }))}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: draft.symbol === id ? C.text : 'transparent' }}>
            <SuitSymbol symbol={id} color={draft.color} size={32} />
          </Pressable>
        ))}
      </View>
      <Txt>Color</Txt>
      <ColorPicker color={draft.color} onChange={(color) => setDraft((d) => ({ ...d, color }))} />
      {clash && <Txt accessibilityLiveRegion="polite">Ya hay un palo llamado «{clash.name}». Elige otro.</Txt>}
      {suit && (users.length > 0
        ? <Txt kind="dim">Lo usan {users.map((m) => m.name).join(', ')}. Para borrarlo, cambia antes su carta.</Txt>
        : <ConfirmButton label="Borrar palo" onConfirm={() => { update((d) => removeSuit(d, suit.id)); onDone(); }} />)}
    </FormModal>
  );
}

/** Una carta de la baraja. El tutorial señala la primera. */
export function DeckCard({ first, children }: { first: boolean; children: ReactNode }) {
  return first ? <Spot id="deck-card">{children}</Spot> : children;
}

/** La baraja menor, palo a palo. Al tocar una carta se le puede poner una foto. */
export function MinorDeck() {
  const { C, ui } = useTheme();
  const { data, update } = useStore();
  const [chosen, setSuit] = useState('bastos');
  const [form, setForm] = useState<'new' | 'edit' | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const { height } = useWindowDimensions();
  const suit = allSuits(data).find((s) => s.id === chosen) ?? allSuits(data)[0];
  const own = data.suits.some((s) => s.id === suit.id);
  const owner = data.minors.find((m) => m.card === open);
  return (
    <>
      <Txt kind="dim">Cada palo va del as al rey. Toca una carta para ver qué significa o ponerle una foto tuya, o inventa tus propios palos.</Txt>
      {form && <SuitForm key={form} suit={form === 'edit' ? suit : undefined} onDone={(id) => { setForm(null); if (id) setSuit(id); }} />}
      <SuitPicker value={suit.id} onChange={setSuit} />
      <Spot id="deck-new" style={ui.row}>
        <Button label="Inventar palo" onPress={() => setForm('new')} />
        {own && <Button quiet label={`Editar ${suit.name}`} onPress={() => setForm('edit')} />}
      </Spot>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        {CARDS.map((name, i) => {
          const card = cardId(suit.id, i + 1);
          return (
            <DeckCard key={card} first={i === 0}><Pressable accessibilityRole="button" accessibilityLabel={`Ver ${cardName(data, card)}`} onPress={() => setOpen(card)} style={({ pressed }) => ({ width: 98, gap: 4, opacity: pressed ? 0.6 : 1 })}>
              <MinorCard card={card} width={98} color={C.line} />
              <Txt kind="dim" style={{ textAlign: 'center' }}>{name}</Txt>
            </Pressable></DeckCard>
          );
        })}
      </View>
      {open && (
        <CardModal title={cardName(data, open)} onClose={() => setOpen(null)}>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ alignItems: 'center', gap: 10, paddingVertical: 4 }}>
            <MinorCard card={open} width={Math.min(190, height * 0.22)} />
            <Txt style={{ textAlign: 'center' }}><Txt style={{ fontWeight: '700' }}>Derecha:</Txt> {cardMeaning(data, open)}</Txt>
            <Txt style={{ textAlign: 'center' }}><Txt style={{ fontWeight: '700', color: C.gold }}>Invertida:</Txt> {sideMeaning(data, { card: open }, true)}</Txt>
            {owner && <Txt kind="dim" style={{ textAlign: 'center' }}>Es la carta de {owner.name}.</Txt>}
            <PhotoButton center photo={data.cardPhotos[open]} aspect={[7, 12]} clearLabel="Usar la original" onChange={(photo) => update((d) => setCardPhoto(d, open, photo))} />
          </ScrollView>
          <Button label="Listo" onPress={() => setOpen(null)} />
        </CardModal>
      )}
    </>
  );
}
