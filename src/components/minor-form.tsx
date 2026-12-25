import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { allSuits, cardId, cardMeaning, cardName, freeCards, readCard, type Minor } from '../lib/minor';
import { useStore } from '../lib/store';
import { Portrait } from './card-art';
import { FormModal } from './form-modal';
import { MinorCard } from './minor-card';
import { SuitPicker } from './minor-deck';
import { PhotoButton } from './photo-button';
import { useTheme } from './theme';
import { Txt } from './ui';

export type MinorDraft = Pick<Minor, 'name' | 'card' | 'photo'>;

/** Crea o edita un Social Link con arcano menor. Nada se guarda hasta pulsar el botón. */
export function MinorForm({ minor, onSave, onCancel }: { minor?: Minor; onSave: (draft: MinorDraft) => void; onCancel: () => void }) {
  const { C, ui } = useTheme();
  const { data } = useStore();
  const suits = allSuits(data);
  const [name, setName] = useState(minor?.name ?? '');
  const [photo, setPhoto] = useState(minor?.photo);
  // Se abre en un palo donde quede sitio.
  const [suit, setSuit] = useState(() => (minor && readCard(suits, minor.card)?.suit.id) ?? suits.find((s) => freeCards(data, s.id).length > 0)?.id ?? suits[0].id);
  const free = freeCards(data, suit, minor?.id).map((n) => cardId(suit, n));
  const [picked, setCard] = useState(minor?.card);
  const card = picked && free.includes(picked) ? picked : free.at(0);
  return (
    <FormModal title={minor ? 'Editar Social Link' : 'Nuevo Social Link'} draft={{ name, photo, picked, suit }} hint={name.trim() ? undefined : 'Ponle nombre.'} save={minor ? 'Guardar' : 'Crear Social Link'} disabled={!name.trim() || !card} onSave={() => card && onSave({ name: name.trim(), card, photo })} onClose={onCancel}>
      <TextInput style={ui.input} placeholder="¿Quién es?" accessibilityLabel="Nombre de la persona o grupo" placeholderTextColor={C.dim} value={name} onChangeText={setName} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Portrait name={name} photo={photo} size={84} />
        <View style={{ flex: 1, gap: 8 }}><PhotoButton photo={photo} aspect={[1, 1]} onChange={setPhoto} /></View>
      </View>
      {!minor && <><Txt>Palo</Txt>
      <SuitPicker value={suit} onChange={setSuit} />
      <Txt>Carta: {card ? cardName(data, card) : 'no queda ninguna libre en este palo'}</Txt>
      {card && <Txt kind="dim">{cardMeaning(data, card)}</Txt>}
      <ScrollView key={suit} horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        {free.map((c) => (
          <Pressable key={c} accessibilityRole="button" accessibilityLabel={`Elegir ${cardName(data, c)}`} accessibilityState={{ selected: c === card }} onPress={() => setCard(c)} style={{ opacity: c === card ? 1 : 0.55 }}>
            <MinorCard card={c} width={82} color={c === card ? C.accent : C.line} />
          </Pressable>
        ))}
      </ScrollView></>}
    </FormModal>
  );
}
