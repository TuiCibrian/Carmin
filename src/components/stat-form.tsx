import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { isTooDark, PALETTE, readColor } from '../lib/colors';
import { allTitles } from '../lib/game';
import { ALL_TITLES, BASE_TITLES, freeColor, MIN_STATS, type Stat, type StatDraft } from '../lib/model';
import { useStore } from '../lib/store';
import { cleanNames, RankFields, suggestNames } from './rank-names';
import { Button, C, ConfirmButton, Slab, ui } from './ui';

function ColorPicker({ color, onChange }: { color: string; onChange: (color: string) => void }) {
  const [text, setText] = useState(color);
  const typed = readColor(text);
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {PALETTE.map((c) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={`Color ${c}`}
            accessibilityState={{ selected: c === color }}
            onPress={() => { setText(c); onChange(c); }}
            style={{ width: 40, height: 40, backgroundColor: c, borderWidth: 4, borderColor: c === color ? C.text : c, borderRadius: c === color ? 20 : 0 }}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 46, height: 46, backgroundColor: color }} />
        <TextInput
          style={ui.input}
          accessibilityLabel="Color propio"
          placeholder="#3FA9F5"
          placeholderTextColor={C.dim}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          value={text}
          onChangeText={(t) => { setText(t); const c = readColor(t); if (c) onChange(c); }}
        />
      </View>
      {!typed && <Text style={ui.dim}>Escribe un color como #3FA9F5, o toca uno de la lista.</Text>}
      {typed && isTooDark(typed) && <Text style={ui.dim}>Es muy oscuro: casi no se verá sobre el fondo.</Text>}
    </>
  );
}

/** Crea o edita una estadística. Nada se guarda hasta pulsar el botón. */
export function StatForm({ stat, onSave, onCancel, onDelete }: { stat?: Stat; onSave: (draft: StatDraft) => void; onCancel: () => void; onDelete?: () => void }) {
  const { data, game } = useStore();
  const [name, setName] = useState(stat?.name ?? '');
  const [color, setColor] = useState(stat?.color ?? freeColor(data));
  // Los niveles extra no se mencionan hasta que se abren.
  const [names, setNames] = useState(() => {
    const count = game.unlocked ? ALL_TITLES : BASE_TITLES;
    return stat ? allTitles(stat).slice(0, count) : Array.from({ length: count }, () => '');
  });
  const named = names.every((n) => n.trim());
  const ready = !!name.trim() && named;
  return (
    <Slab tall edge={color} style={ui.card}>
      <TextInput style={ui.input} placeholder="¿Cómo se llama?" accessibilityLabel="Nombre de la estadística" placeholderTextColor={C.dim} maxLength={40} value={name} onChangeText={setName} />
      <Text style={ui.text}>Color</Text>
      <ColorPicker color={color} onChange={setColor} />
      <Text style={ui.text}>Nombres de los {names.length} rangos</Text>
      <Text style={ui.dim}>Arrástralos por las tres rayas para cambiar el orden.</Text>
      <RankFields names={names} onChange={setNames} color={color} />
      {!named && <View style={ui.row}><Button quiet label="Sugerir nombres" onPress={() => setNames(suggestNames(names))} /></View>}
      {!ready && <Text style={ui.dim}>Ponle nombre a la estadística y a todos sus rangos.</Text>}
      <View style={ui.row}>
        <Button label={stat ? 'Guardar' : 'Crear estadística'} disabled={!ready} onPress={() => onSave({ name: name.trim(), color, ranks: cleanNames(names) })} />
        <Button quiet label="Cancelar" onPress={onCancel} />
      </View>
      {stat && (onDelete
        ? <><Text style={ui.dim}>Al borrarla se pierden también sus puntos.</Text><ConfirmButton label="Borrar estadística" onConfirm={onDelete} /></>
        : <Text style={ui.dim}>No se puede borrar: hacen falta al menos {MIN_STATS}.</Text>)}
    </Slab>
  );
}
