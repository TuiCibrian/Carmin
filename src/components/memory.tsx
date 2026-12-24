import { useState } from 'react';
import { TextInput, View } from 'react-native';
import type { LogEntry } from '../lib/model';
import { useTheme } from './theme';
import { Button, Slab, Txt } from './ui';

/** Un avance de la historia con alguien, con su recuerdo editable. */
export function Memory({ title, entry, onSave }: { title: string; entry: LogEntry; onSave: (text: string) => void }) {
  const { C, ui } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Slab edge={C.gold} style={ui.card}>
      <Txt kind="name">{title}</Txt>
      <Txt kind="dim">{new Date(entry.at).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })} · {entry.name}</Txt>
      {draft === null ? (
        <>
          {entry.memory && <Txt>«{entry.memory}»</Txt>}
          <View style={ui.row}><Button quiet label={entry.memory ? 'Editar recuerdo' : 'Escribir recuerdo'} accessibilityLabel={`${entry.memory ? 'Editar' : 'Escribir'} recuerdo del ${title.toLowerCase()}`} onPress={() => setDraft(entry.memory ?? '')} /></View>
        </>
      ) : (
        <>
          <TextInput multiline style={[ui.input, ui.area]} accessibilityLabel={`Recuerdo del ${title.toLowerCase()}`} value={draft} onChangeText={setDraft} />
          <View style={ui.row}>
            <Button label="Guardar" disabled={!draft.trim()} onPress={() => { onSave(draft); setDraft(null); }} />
            <Button quiet label="Cancelar" onPress={() => setDraft(null)} />
          </View>
        </>
      )}
    </Slab>
  );
}
