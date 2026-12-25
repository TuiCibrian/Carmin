import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { BackupPanel } from '../components/backup-panel';
import { Celebration } from '../components/celebration';
import { TaskForm } from '../components/points-form';
import { ResetPanel } from '../components/reset-panel';
import { StatForm } from '../components/stat-form';
import { ThemePicker } from '../components/theme-picker';
import { useTheme } from '../components/theme';
import { Spot, Tour } from '../components/tour';
import { Button, Screen, Slab, Txt } from '../components/ui';
import { WebUpdates } from '../components/web-app';
import { dropStat, type Outcome } from '../lib/game';
import { addStat, editStat, MAX_STATS, MIN_STATS, newId, type Points } from '../lib/model';
import { useStore } from '../lib/store';

const NEW = 'new';

export default function Ajustes() {
  const { ui } = useTheme();
  const { data, update } = useStore();
  const [form, setForm] = useState<string | null>(null);
  const [statForm, setStatForm] = useState<string | null>(null);
  const [awake, setAwake] = useState<Outcome | null>(null);

  const stat = data.stats.find((s) => s.id === statForm);
  const activity = data.activities.find((a) => a.id === form);
  const saveActivity = (name: string, points: Points) => {
    update((d) => ({ ...d, activities: activity ? d.activities.map((a) => (a.id === activity.id ? { ...a, name, points } : a)) : [{ id: newId(), name, points }, ...d.activities] }));
    setForm(null);
  };

  return (
    <Screen back title="Ajustes">
      <Spot id="theme" style={{ gap: 14 }}><ThemePicker /></Spot>

      <Spot id="set-stats" style={{ gap: 14 }}>
        <Txt kind="heading">Estadísticas</Txt>
        <Txt kind="dim">Entre {MIN_STATS} y {MAX_STATS}. Cambia su nombre, su color y cómo se llaman sus rangos.</Txt>
      </Spot>
      {data.stats.map((s) => (
        <Slab key={s.id} edge={s.color} style={[ui.card, ui.between]}>
          <Txt kind="name">{s.name}</Txt>
          <Button quiet label="Editar" accessibilityLabel={`Editar ${s.name}`} onPress={() => setStatForm(s.id)} />
        </Slab>
      ))}
      {stat && (
        <StatForm
          key={stat.id}
          stat={stat}
          onSave={(draft) => { update((d) => editStat(d, stat.id, draft)); setStatForm(null); }}
          onCancel={() => setStatForm(null)}
          onDelete={data.stats.length > MIN_STATS ? () => { const { next, outcome } = dropStat(data, stat.id); update(() => next); setAwake(outcome); setStatForm(null); } : undefined}
        />
      )}
      {statForm === NEW && <StatForm onSave={(draft) => { update((d) => addStat(d, draft)); setStatForm(null); }} onCancel={() => setStatForm(null)} />}
      {data.stats.length < MAX_STATS && <View style={ui.row}><Button label="Nueva estadística" onPress={() => setStatForm(NEW)} /></View>}

      <Spot id="set-activities" style={{ gap: 14 }}>
        <Txt kind="heading">Actividades</Txt>
        <View style={ui.row}><Button label="Nueva actividad" onPress={() => setForm(NEW)} /></View>
      </Spot>
      {(activity || form === NEW) && (
        <TaskForm
          key={form}
          title={activity ? 'Editar actividad' : 'Nueva actividad'}
          stats={data.stats}
          task={activity}
          onSave={saveActivity}
          onCancel={() => setForm(null)}
          onDelete={activity && (() => { update((d) => ({ ...d, activities: d.activities.filter((a) => a.id !== activity.id) })); setForm(null); })}
        />
      )}
      {data.activities.map((a) => (
        <Slab key={a.id} style={[ui.card, ui.between]}>
          <Txt>{a.name}</Txt>
          <Button quiet label="Editar" accessibilityLabel={`Editar ${a.name}`} onPress={() => setForm(a.id)} />
        </Slab>
      ))}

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
