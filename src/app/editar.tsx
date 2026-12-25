import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { BackupPanel } from '../components/backup-panel';
import { Celebration } from '../components/celebration';
import { PointsPicker } from '../components/points-form';
import { ResetPanel } from '../components/reset-panel';
import { StatForm } from '../components/stat-form';
import { ThemePicker } from '../components/theme-picker';
import { useTheme } from '../components/theme';
import { Spot, Tour } from '../components/tour';
import { Button, ConfirmButton, Screen, Slab, Txt } from '../components/ui';
import { WebUpdates } from '../components/web-app';
import { dropStat, type Outcome } from '../lib/game';
import { addStat, editStat, MAX_POINTS, MAX_STATS, MIN_STATS, newId, type Activity } from '../lib/model';
import { useStore } from '../lib/store';

const NEW = 'new';

/** Guarda al salir del campo; si queda vacío, recupera el nombre anterior. */
function NameInput({ value, label, onSave }: { value: string; label: string; onSave: (name: string) => void }) {
  const { ui } = useTheme();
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

function NewItem({ label, onAdd }: { label: string; onAdd: (name: string) => void }) {
  const { C, ui } = useTheme();
  const [text, setText] = useState('');
  const add = () => {
    if (!text.trim()) return;
    onAdd(text.trim());
    setText('');
  };
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <TextInput style={ui.input} placeholder={label} accessibilityLabel={label} placeholderTextColor={C.dim} value={text} onChangeText={setText} onSubmitEditing={add} />
      <Button label="Añadir" onPress={add} disabled={!text.trim()} />
    </View>
  );
}

export default function Ajustes() {
  const { ui } = useTheme();
  const { data, update } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [statForm, setStatForm] = useState<string | null>(null);
  const [awake, setAwake] = useState<Outcome | null>(null);

  const patchActivity = (id: string, patch: (a: Activity) => Partial<Activity>) =>
    update((d) => ({ ...d, activities: d.activities.map((a) => (a.id === id ? { ...a, ...patch(a) } : a)) }));
  const step = (id: string, statId: string, by: number) =>
    patchActivity(id, (a) => ({
      points: { ...a.points, [statId]: Math.min(MAX_POINTS, Math.max(0, (a.points[statId] ?? 0) + by)) },
    }));

  return (
    <Screen back title="Ajustes">
      <Spot id="theme" style={{ gap: 14 }}><ThemePicker /></Spot>

      <Spot id="set-stats" style={{ gap: 14 }}>
        <Txt kind="heading">Estadísticas</Txt>
        <Txt kind="dim">Entre {MIN_STATS} y {MAX_STATS}. Cambia su nombre, su color y cómo se llaman sus rangos.</Txt>
      </Spot>
      {data.stats.map((s) =>
        statForm === s.id ? (
          <StatForm
            key={s.id}
            stat={s}
            onSave={(draft) => { update((d) => editStat(d, s.id, draft)); setStatForm(null); }}
            onCancel={() => setStatForm(null)}
            onDelete={data.stats.length > MIN_STATS ? () => { const { next, outcome } = dropStat(data, s.id); update(() => next); setAwake(outcome); setStatForm(null); } : undefined}
          />
        ) : (
          <Slab key={s.id} edge={s.color} style={[ui.card, ui.between]}>
            <Txt kind="name">{s.name}</Txt>
            <Button quiet label="Editar" accessibilityLabel={`Editar ${s.name}`} onPress={() => setStatForm(s.id)} />
          </Slab>
        ),
      )}
      {statForm === NEW ? (
        <StatForm onSave={(draft) => { update((d) => addStat(d, draft)); setStatForm(null); }} onCancel={() => setStatForm(null)} />
      ) : (
        data.stats.length < MAX_STATS && <View style={ui.row}><Button label="Nueva estadística" onPress={() => setStatForm(NEW)} /></View>
      )}

      <Spot id="set-activities" style={{ gap: 14 }}><Txt kind="heading">Actividades</Txt>
      <NewItem
        label="Nueva actividad"
        onAdd={(name) => {
          const id = newId();
          update((d) => ({ ...d, activities: [{ id, name, points: {} }, ...d.activities] }));
          setOpen(id);
        }}
      /></Spot>
      {data.activities.map((a) =>
        open === a.id ? (
          <Slab key={a.id} style={ui.card}>
            <NameInput value={a.name} label={`Nombre de ${a.name}`} onSave={(name) => patchActivity(a.id, () => ({ name }))} />
            <PointsPicker stats={data.stats} points={a.points} onStep={(statId, by) => step(a.id, statId, by)} />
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
            <Txt>{a.name}</Txt>
            <Button quiet label="Editar" accessibilityLabel={`Editar ${a.name}`} onPress={() => setOpen(a.id)} />
          </Slab>
        ),
      )}

      <Spot id="backup" style={{ gap: 14 }}><BackupPanel /></Spot>
      <WebUpdates />
      <Txt kind="heading">Tutorial</Txt>
      <Slab style={ui.card}>
        <Txt kind="dim">Vuelve a ver las explicaciones de cada pantalla. No cambia nada de lo tuyo.</Txt>
        <View style={ui.row}><Button quiet label="Ver el tutorial otra vez" onPress={() => { router.dismissTo('/'); update((d) => ({ ...d, tour: [] })); }} /></View>
      </Slab>
      <ResetPanel />
      <Tour id="ajustes" />
      {awake && <Celebration key={awake.entry.id} outcome={awake} log={data.log} onUndo={() => setAwake(null)} onClose={() => setAwake(null)} />}
    </Screen>
  );
}
