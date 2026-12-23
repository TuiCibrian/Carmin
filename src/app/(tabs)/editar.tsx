import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { BackupPanel } from '../../components/backup-panel';
import { Button, C, ConfirmButton, Screen, Slab, ui } from '../../components/ui';
import { addStat, MAX_POINTS, MAX_STATS, MIN_STATS, newId, removeStat, type Activity, type Stat } from '../../lib/model';
import { useStore } from '../../lib/store';

/** Guarda al salir del campo; si queda vacío, recupera el nombre anterior. */
function NameInput({ value, label, onSave }: { value: string; label: string; onSave: (name: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <TextInput
      style={ui.input}
      accessibilityLabel={label}
      value={text}
      onChangeText={setText}
      onBlur={() => {
        const name = text.trim();
        setText(name || value);
        if (name && name !== value) onSave(name);
      }}
    />
  );
}

function NewItem({ label, onAdd, disabled }: { label: string; onAdd: (name: string) => void; disabled?: boolean }) {
  const [text, setText] = useState('');
  const add = () => {
    if (!text.trim() || disabled) return;
    onAdd(text.trim());
    setText('');
  };
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <TextInput style={ui.input} placeholder={label} accessibilityLabel={label} placeholderTextColor={C.dim} value={text} onChangeText={setText} onSubmitEditing={add} />
      <Button label="Añadir" onPress={add} disabled={disabled || !text.trim()} />
    </View>
  );
}

export default function Editar() {
  const { data, update } = useStore();
  const [open, setOpen] = useState<string | null>(null);

  const patchStat = (id: string, patch: Partial<Stat>) =>
    update((d) => ({ ...d, stats: d.stats.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const patchActivity = (id: string, patch: (a: Activity) => Partial<Activity>) =>
    update((d) => ({ ...d, activities: d.activities.map((a) => (a.id === id ? { ...a, ...patch(a) } : a)) }));
  const step = (id: string, statId: string, by: number) =>
    patchActivity(id, (a) => ({
      points: { ...a.points, [statId]: Math.min(MAX_POINTS, Math.max(0, (a.points[statId] ?? 0) + by)) },
    }));

  return (
    <Screen title="Editar">
      <Text style={ui.heading}>Estadísticas</Text>
      <Text style={ui.dim}>Entre {MIN_STATS} y {MAX_STATS}. Al borrar una se pierden también sus puntos.</Text>
      {data.stats.map((s) => (
        <Slab key={s.id} edge={s.color} style={ui.card}>
          <NameInput value={s.name} label={`Nombre de ${s.name}`} onSave={(name) => patchStat(s.id, { name })} />
          {data.stats.length > MIN_STATS && (
            <ConfirmButton label="Borrar" onConfirm={() => update((d) => removeStat(d, s.id))} />
          )}
        </Slab>
      ))}
      <NewItem label="Nueva estadística" disabled={data.stats.length >= MAX_STATS} onAdd={(name) => update((d) => addStat(d, name))} />

      <Text style={ui.heading}>Actividades</Text>
      <NewItem
        label="Nueva actividad"
        onAdd={(name) => {
          const id = newId();
          update((d) => ({ ...d, activities: [{ id, name, points: {} }, ...d.activities] }));
          setOpen(id);
        }}
      />
      {data.activities.map((a) =>
        open === a.id ? (
          <Slab key={a.id} edge={C.accent} style={ui.card}>
            <NameInput value={a.name} label={`Nombre de ${a.name}`} onSave={(name) => patchActivity(a.id, () => ({ name }))} />
            {data.stats.map((s) => (
              <View key={s.id} style={ui.between}>
                <Text style={[ui.text, { color: s.color }]}>{s.name}</Text>
                <View style={ui.row}>
                  <Button quiet label="−" onPress={() => step(a.id, s.id, -1)} />
                  <Text style={[ui.text, { minWidth: 16, textAlign: 'center' }]}>{a.points[s.id] ?? 0}</Text>
                  <Button quiet label="+" onPress={() => step(a.id, s.id, 1)} />
                </View>
              </View>
            ))}
            <View style={ui.row}>
              <Button label="Listo" onPress={() => setOpen(null)} />
              <ConfirmButton
                label="Borrar"
                onConfirm={() => update((d) => ({ ...d, activities: d.activities.filter((x) => x.id !== a.id) }))}
              />
            </View>
          </Slab>
        ) : (
          <Slab key={a.id} style={[ui.card, ui.between]}>
            <Text style={ui.text}>{a.name}</Text>
            <Button quiet label="Editar" onPress={() => setOpen(a.id)} />
          </Slab>
        ),
      )}

      <BackupPanel />
    </Screen>
  );
}
