import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { Link } from '../lib/model';
import { useStore } from '../lib/store';
import { ArcanaCard, Portrait } from './card-art';
import { PhotoButton } from './photo-button';
import { Button, C, Slab, ui } from './ui';

export type LinkDraft = Pick<Link, 'name' | 'arcana' | 'stat' | 'photo'>;

/** Crea o edita un Social Link. Nada se guarda hasta pulsar el botón. */
export function LinkForm({ link, onSave, onCancel }: { link?: Link; onSave: (draft: LinkDraft) => void; onCancel: () => void }) {
  const { data } = useStore();
  const [name, setName] = useState(link?.name ?? '');
  const [photo, setPhoto] = useState(link?.photo);
  const [stat, setStat] = useState(link?.stat);
  // Propone el primer arcano que aún no tenga nadie.
  const [arcana, setArcana] = useState(link?.arcana ?? (data.arcana.find((a) => !data.links.some((k) => k.arcana === a.id)) ?? data.arcana[0]).id);
  const chosen = data.arcana.find((a) => a.id === arcana);
  const ready = !!name.trim() && !!stat && !!chosen;
  return (
    <Slab edge={C.accent} style={ui.card}>
      <TextInput style={ui.input} placeholder="¿Quién es?" accessibilityLabel="Nombre de la persona o grupo" placeholderTextColor={C.dim} value={name} onChangeText={setName} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Portrait name={name} photo={photo} size={84} />
        <View style={{ flex: 1, gap: 8 }}><PhotoButton photo={photo} aspect={[1, 1]} onChange={setPhoto} /></View>
      </View>
      <Text style={ui.text}>¿Qué te hace crecer?</Text>
      <View style={ui.row}>
        {data.stats.map((s) => (
          <Button key={s.id} quiet={stat !== s.id} selected={stat === s.id} label={s.name} onPress={() => setStat(s.id)} />
        ))}
      </View>
      <Text style={ui.text}>Arcano: {chosen ? chosen.name : 'elige uno'}</Text>
      {!!chosen?.meaning && <Text style={ui.dim}>{chosen.meaning}</Text>}
      <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        {data.arcana.map((a) => (
          <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Elegir ${a.name}`} accessibilityState={{ selected: a.id === arcana }} onPress={() => setArcana(a.id)} style={{ opacity: a.id === arcana ? 1 : 0.55 }}>
            <ArcanaCard arcana={a} width={82} color={a.id === arcana ? C.accent : C.line} />
          </Pressable>
        ))}
      </ScrollView>
      {!ready && <Text style={ui.dim}>Ponle nombre y elige una estadística.</Text>}
      <View style={ui.row}>
        <Button label={link ? 'Guardar' : 'Crear Link'} disabled={!ready} onPress={() => onSave({ name: name.trim(), arcana, stat, photo })} />
        <Button quiet label="Cancelar" onPress={onCancel} />
      </View>
    </Slab>
  );
}
