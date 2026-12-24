import { useState } from 'react';
import { View } from 'react-native';
import { AboutFields, applyDraft, BirthFields, birthFine, draftOf, NameFields } from '../components/profile-form';
import { useTheme } from '../components/theme';
import { Button, goBack, Screen, Slab, Txt } from '../components/ui';
import { useStore } from '../lib/store';

export default function MisDatos() {
  const { ui } = useTheme();
  const { data, update } = useStore();
  const [draft, setDraft] = useState(() => draftOf(data.profile));
  const fields = { draft, onChange: (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch })) };
  return (
    <Screen back title="Mis datos">
      <Slab style={ui.card}><NameFields {...fields} /></Slab>
      <Slab style={ui.card}><BirthFields {...fields} /></Slab>
      <Slab style={ui.card}><AboutFields {...fields} /></Slab>
      {!draft.name.trim() && <Txt kind="dim">Ponte un nombre para poder guardar.</Txt>}
      <View style={ui.row}>
        <Button label="Guardar" disabled={!draft.name.trim() || !birthFine(draft)} onPress={() => { update((d) => ({ ...d, profile: applyDraft(draft, d.profile) })); goBack(); }} />
        <Button quiet label="Cancelar" onPress={goBack} />
      </View>
    </Screen>
  );
}
