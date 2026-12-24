import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { freeArcana, LINK_RANK, type Link } from '../lib/model';
import { useStore } from '../lib/store';
import { ArcanaCard, Portrait } from './card-art';
import { PhotoButton } from './photo-button';
import { Button, C, Slab, ui } from './ui';

export type LinkDraft = Pick<Link, 'name' | 'arcana' | 'base' | 'stat' | 'photo'>;

/** Crea o edita un Social Link. Nada se guarda hasta pulsar el botón. */
export function LinkForm({ link, onSave, onCancel }: { link?: Link; onSave: (draft: LinkDraft) => void; onCancel: () => void }) {
  const { data } = useStore();
  const [name, setName] = useState(link?.name ?? '');
  const [photo, setPhoto] = useState(link?.photo);
  const [stat, setStat] = useState(link?.stat);
  const [base, setBase] = useState(link?.base ?? 1);
  // Cada arcano es de una sola persona: solo se ofrecen los que no tiene nadie más.
  const free = freeArcana(data, link?.id);
  const [arcana, setArcana] = useState(link?.arcana ?? free[0]?.id);
  const chosen = free.find((a) => a.id === arcana);
  const ready = !!name.trim() && !!chosen;
  return (
    <Slab tall edge={C.accent} style={ui.card}>
      <TextInput style={ui.input} placeholder="¿Quién es?" accessibilityLabel="Nombre de la persona o grupo" placeholderTextColor={C.dim} value={name} onChangeText={setName} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Portrait name={name} photo={photo} size={84} />
        <View style={{ flex: 1, gap: 8 }}><PhotoButton photo={photo} aspect={[1, 1]} onChange={setPhoto} /></View>
      </View>
      <Text style={ui.text}>¿Qué estadística sube al verse?</Text>
      <View style={ui.row}>
        <Button quiet={stat !== undefined} selected={stat === undefined} label="Ninguna" onPress={() => setStat(undefined)} />
        {data.stats.map((s) => (
          <Button key={s.id} quiet={stat !== s.id} selected={stat === s.id} label={s.name} onPress={() => setStat(s.id)} />
        ))}
      </View>
      <View style={ui.between}>
        <Text style={ui.text}>Nivel base</Text>
        <View style={ui.row}>
          <Button quiet label="−" accessibilityLabel="Bajar el nivel base" disabled={base <= 1} onPress={() => setBase(base - 1)} />
          <Text accessibilityLabel={`Nivel base ${base}`} style={[ui.name, { minWidth: 24, textAlign: 'center' }]}>{base}</Text>
          <Button quiet label="+" accessibilityLabel="Subir el nivel base" disabled={base >= LINK_RANK} onPress={() => setBase(base + 1)} />
        </View>
      </View>
      <Text style={ui.dim}>{link ? 'Sus avances se suman a este nivel.' : 'Si ya se conocen bien, no hace falta empezar en el 1.'}</Text>
      <Text style={ui.text}>Arcano: {chosen ? chosen.name : free.length > 0 ? 'elige uno' : 'no queda ninguno libre. Inventa uno en Arcanos'}</Text>
      {!!chosen?.meaning && <Text style={ui.dim}>{chosen.meaning}</Text>}
      <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        {free.map((a) => (
          <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Elegir ${a.name}`} accessibilityState={{ selected: a.id === arcana }} onPress={() => setArcana(a.id)} style={{ opacity: a.id === arcana ? 1 : 0.55 }}>
            <ArcanaCard arcana={a} width={82} color={a.id === arcana ? C.accent : C.line} />
          </Pressable>
        ))}
      </ScrollView>
      {!ready && <Text style={ui.dim}>Ponle nombre y elige un arcano.</Text>}
      <View style={ui.row}>
        <Button label={link ? 'Guardar' : 'Crear Social Link'} disabled={!ready} onPress={() => chosen && onSave({ name: name.trim(), arcana: chosen.id, base, stat, photo })} />
        <Button quiet label="Cancelar" onPress={onCancel} />
      </View>
    </Slab>
  );
}
