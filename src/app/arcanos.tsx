import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ArcanaCard } from '../components/card-art';
import { DeckCard, DeckTabs, MinorDeck } from '../components/minor-deck';
import { FormModal } from '../components/form-modal';
import { PhotoButton } from '../components/photo-button';
import { useTheme } from '../components/theme';
import { Spot, Tour } from '../components/tour';
import { Button, ConfirmButton, Screen, Txt } from '../components/ui';
import { arcanaClash, missingArcana, newId, removeArcana, reservedArcana, restoreDeck } from '../lib/model';
import { useStore } from '../lib/store';
import { DECK, type Arcana } from '../lib/tarot';
import { reversedOf } from '../lib/turns';

const NEW: Arcana = { id: 'new', number: '', name: '', meaning: '' };

function ArcanaForm({ arcana, usedBy, onSave, onCancel, onDelete }: { arcana: Arcana; usedBy: string[]; onSave: (a: Arcana) => void; onCancel: () => void; onDelete?: () => void }) {
  const { C, ui } = useTheme();
  const { data } = useStore();
  const [draft, setDraft] = useState(arcana);
  const clash = arcanaClash(data.arcana, draft);
  // Sin explicar por qué: sería desvelar una sorpresa. Quien ya lo tuviera puede seguir editándolo.
  const reserved = reservedArcana(draft.name) && draft.name !== arcana.name;
  const original = DECK.find((o) => o.id === arcana.id);
  const changed = original && (['number', 'name', 'meaning'] as const).some((key) => draft[key] !== original[key]) || (original && !!draft.reversed);
  const edit = (patch: Partial<Arcana>) => setDraft((d) => ({ ...d, ...patch }));
  const field = (key: 'name' | 'number' | 'meaning' | 'reversed', label: string, maxLength: number) => (
    <TextInput style={ui.input} placeholder={label} accessibilityLabel={label} placeholderTextColor={C.dim} maxLength={maxLength} value={draft[key] ?? ''} onChangeText={(text) => edit({ [key]: text })} />
  );
  return (
    <FormModal title={arcana === NEW ? 'Nuevo arcano' : 'Editar arcano'} draft={draft} hint={draft.name.trim() ? undefined : 'Ponle nombre.'} save="Guardar" disabled={!draft.name.trim() || !!clash || reserved} onSave={() => onSave({ ...draft, name: draft.name.trim(), number: draft.number.trim(), meaning: draft.meaning.trim(), reversed: draft.reversed?.trim() || undefined })} onClose={onCancel}>
      <View style={{ alignItems: 'center', gap: 12, marginBottom: 6 }}>
        <ArcanaCard arcana={draft} width={170} />
        <PhotoButton center photo={draft.photo} aspect={[7, 12]} clearLabel={original ? 'Usar la original' : 'Quitar foto'} onChange={(photo) => edit({ photo })} />
      </View>
      {field('name', 'Nombre del arcano', 40)}
      {field('number', 'Número o símbolo', 6)}
      {field('meaning', 'Qué significa para ti', 80)}
      {field('reversed', `Invertida: ${draft.name.trim() || draft.meaning.trim() ? reversedOf({ ...draft, reversed: undefined }) : 'qué significa'}`, 80)}
      {changed && <View style={{ alignItems: 'center' }}><Button quiet label="Volver al texto original" onPress={() => edit({ number: original.number, name: original.name, meaning: original.meaning, reversed: undefined })} /></View>}
      {clash && <Txt accessibilityLiveRegion="polite" >{clash.field === 'name' ? `Ya hay un arcano llamado «${clash.other.name}».` : `El número ${clash.other.number} ya es de «${clash.other.name}».`} Elige otro.</Txt>}
      {reserved && <Txt accessibilityLiveRegion="polite">Ese nombre no se puede usar. Elige otro.</Txt>}
      {usedBy.length > 0 ? <Txt kind="dim">Es el arcano de {usedBy.join(', ')}. Para borrarlo, cámbialo antes en su Social Link.</Txt> : onDelete && (
        <View style={{ alignItems: 'center', marginTop: 8, paddingTop: 14, borderTopWidth: 1, borderColor: C.line }}><ConfirmButton label="Borrar arcano" onConfirm={onDelete} /></View>
      )}
    </FormModal>
  );
}

export default function Arcanos() {
  const { C, ui } = useTheme();
  const { data, update } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const { baraja } = useLocalSearchParams<{ baraja?: string }>();
  const [minor, setMinor] = useState(baraja === 'menores');
  const missing = missingArcana(data).length;
  const editing = open === NEW.id ? NEW : data.arcana.find((a) => a.id === open);
  const save = (a: Arcana) => {
    update((d) => ({ ...d, arcana: a.id === NEW.id ? [...d.arcana, { ...a, id: newId() }] : d.arcana.map((x) => (x.id === a.id ? a : x)) }));
    setOpen(null);
  };
  if (minor)
    return (
      <Screen back title="Arcanos">
        <DeckTabs minor onChange={setMinor} />
        <MinorDeck />
        <Tour id="arcanos" />
      </Screen>
    );
  return (
    <Screen back title="Arcanos">
      <DeckTabs minor={false} onChange={setMinor} />
      {editing && (
        <ArcanaForm
          key={editing.id}
          arcana={editing}
          usedBy={data.links.filter((k) => k.arcana === editing.id).map((k) => k.name)}
          onSave={save}
          onCancel={() => setOpen(null)}
          onDelete={editing === NEW || data.arcana.length === 1 ? undefined : () => { update((d) => removeArcana(d, editing.id)); setOpen(null); }}
        />
      )}
      <Txt kind="dim">Los 22 arcanos mayores del Rider-Waite. Toca uno para cambiarlo, o inventa los tuyos.</Txt>
      <Spot id="deck-new" style={ui.row}>
        <Button label="Inventar arcano" onPress={() => setOpen(NEW.id)} />
        {missing > 0 && <Button quiet label={`Recuperar originales (${missing})`} onPress={() => update(restoreDeck)} />}
      </Spot>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        {data.arcana.map((a, i) => (
          <DeckCard key={a.id} first={i === 0}><Pressable accessibilityRole="button" accessibilityLabel={`Editar ${a.name}`} onPress={() => setOpen(a.id)} style={({ pressed }) => ({ width: 98, gap: 4, opacity: pressed ? 0.6 : 1 })}>
            <ArcanaCard arcana={a} width={98} color={C.line} />
            <Txt kind="dim" style={{ textAlign: 'center' }}>{[a.number, a.name].filter(Boolean).join(' · ')}</Txt>
          </Pressable></DeckCard>
        ))}
      </View>
      <Tour id="arcanos" />
    </Screen>
  );
}
