import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { isTooDark, PALETTE, readColor } from '../lib/colors';
import { allTitles } from '../lib/game';
import { ALL_TITLES, BASE_TITLES, freeColor, MIN_STATS, type Stat, type StatDraft } from '../lib/model';
import { useStore } from '../lib/store';
import { FormModal } from './form-modal';
import { cleanNames, RankFields, suggestNames } from './rank-names';
import { useTheme } from './theme';
import { Button, ConfirmButton, Txt } from './ui';

export function ColorPicker({ color, onChange }: { color: string; onChange: (color: string) => void }) {
  const { C, ui } = useTheme();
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
      {!typed && <Txt kind="dim">Escribe un color como #3FA9F5, o toca uno de la lista.</Txt>}
      {typed && isTooDark(typed) && <Txt kind="dim">Es muy oscuro: casi no se verá sobre el fondo.</Txt>}
    </>
  );
}

/** Crea o edita una estadística. Nada se guarda hasta pulsar el botón. */
export function StatForm({ stat, onSave, onCancel, onDelete }: { stat?: Stat; onSave: (draft: StatDraft) => void; onCancel: () => void; onDelete?: () => void }) {
  const { C, ui } = useTheme();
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
    <FormModal title={stat ? 'Editar estadística' : 'Nueva estadística'} edge={color} draft={{ name, color, names }} hint={ready ? undefined : 'Ponle nombre a la estadística y a todos sus rangos.'} save={stat ? 'Guardar' : 'Crear estadística'} disabled={!ready} onSave={() => onSave({ name: name.trim(), color, ranks: cleanNames(names) })} onClose={onCancel}>
      <TextInput style={ui.input} placeholder="¿Cómo se llama?" accessibilityLabel="Nombre de la estadística" placeholderTextColor={C.dim} maxLength={40} value={name} onChangeText={setName} />
      <Txt>Color</Txt>
      <ColorPicker color={color} onChange={setColor} />
      <Txt>Nombres de los {names.length} rangos</Txt>
      <Txt kind="dim">Arrástralos por las tres rayas para cambiar el orden.</Txt>
      <RankFields names={names} onChange={setNames} color={color} />
      {!named && <View style={ui.row}><Button quiet label="Sugerir nombres" onPress={() => setNames(suggestNames(names))} /></View>}
      {stat && (onDelete
        ? <><Txt kind="dim">Al borrarla se pierden también sus puntos.</Txt><ConfirmButton label="Borrar estadística" onConfirm={onDelete} /></>
        : <Txt kind="dim">No se puede borrar: hacen falta al menos {MIN_STATS}.</Txt>)}
    </FormModal>
  );
}
