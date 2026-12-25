import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Celebration } from '../../components/celebration';
import { TaskForm } from '../../components/points-form';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { Button, Screen, Slab, Txt } from '../../components/ui';
import { register, suggestion, type Outcome } from '../../lib/game';
import { completeTask, newId, undoTask, type Activity, type Points, type Task } from '../../lib/model';
import { useShown } from '../../lib/shown';
import { useStore } from '../../lib/store';

const NEW = 'new';

export default function Registrar() {
  const { C, ui } = useTheme();
  const { data, game, update } = useStore();
  const [result, show, clear] = useShown<{ outcome: Outcome; task?: Task }>();
  const [form, setForm] = useState<string | null>(null);

  const add = (a: Activity) => {
    const outcome = register(data, a, newId());
    if (show({ outcome })) update((d) => ({ ...d, log: [outcome.entry, ...d.log] }));
  };
  const complete = (task: Task) => {
    const outcome = register(data, task, task.id);
    if (show({ outcome, task })) update((d) => completeTask(d, outcome.entry));
  };
  const undo = () => {
    if (!result) return;
    const { outcome, task } = result;
    update((d) => (task ? undoTask(d, task) : { ...d, log: d.log.filter((l) => l.id !== outcome.entry.id) }));
    clear();
  };
  const saveTask = (id: string | null, name: string, points: Points) => {
    const task = { id: id ?? newId(), name, points };
    update((d) => ({ ...d, tasks: id ? d.tasks.map((t) => (t.id === id ? task : t)) : [task, ...d.tasks] }));
    setForm(null);
  };

  const rewards = (points: Points) => {
    const stats = data.stats.filter((s) => points[s.id] > 0);
    return (
      <View style={ui.row}>
        {stats.map((s) => (
          <Txt key={s.id} style={{ color: s.color, fontWeight: '700' }}>{s.name} +{points[s.id]}</Txt>
        ))}
        {stats.length === 0 && <Txt kind="dim">Sin puntos asignados</Txt>}
      </View>
    );
  };
  const editing = data.tasks.find((t) => t.id === form);
  const weekly = game.weekly;
  const idea = weekly && suggestion(data, weekly.stat.id);
  const mainStat = (points: Points) => data.stats.find((s) => points[s.id] > 0);

  return (
    <Screen title="Registrar">
      {weekly && (
        <Spot id="weekly"><Slab edge={weekly.stat.color} style={ui.card}>
          <Txt kind="dim">Estadística de la semana</Txt>
          <Txt kind="name" style={{ color: weekly.stat.color }}>{weekly.stat.name}</Txt>
          <Txt>
            {!weekly.ready
              ? 'Hecho: ya tienes el punto extra de esta semana.'
              : `Es la que menos has trabajado. La primera vez que la subas esta semana te da +1.${idea ? ` Prueba con «${idea.name}».` : ' Crea en Ajustes una actividad que la suba.'}`}
          </Txt>
        </Slab></Spot>
      )}
      <Txt kind="heading">Actividades de una vez</Txt>
      <Txt kind="dim">Dan sus puntos al completarlas y desaparecen de la lista.</Txt>
      {form === NEW && <TaskForm title="Nueva actividad de una vez" stats={data.stats} onSave={(name, points) => saveTask(null, name, points)} onCancel={() => setForm(null)} />}
      {editing && (
        <TaskForm
          key={editing.id}
          title="Editar actividad de una vez"
          stats={data.stats}
          task={editing}
          onSave={(name, points) => saveTask(editing.id, name, points)}
          onCancel={() => setForm(null)}
          onDelete={() => { update((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== editing.id) })); setForm(null); }}
        />
      )}
      <Spot id="once" style={ui.row}>
        <Button label="Nueva actividad de una vez" onPress={() => setForm(NEW)} />
      </Spot>
      {data.tasks.map((t) => (
        <Slab key={t.id} edge={mainStat(t.points)?.color ?? C.line} style={ui.card}>
          <Txt kind="name">{t.name}</Txt>
          {rewards(t.points)}
          <View style={ui.row}>
            <Button label="Completar" accessibilityLabel={`Completar ${t.name}`} disabled={!mainStat(t.points)} onPress={() => complete(t)} />
            <Button quiet label="Editar" accessibilityLabel={`Editar ${t.name}`} onPress={() => setForm(t.id)} />
          </View>
        </Slab>
      ))}

      <Txt kind="heading">Actividades</Txt>
      <Txt kind="dim">Toca lo que acabas de hacer.</Txt>
      {data.activities.length === 0 && <Txt>No hay actividades. Crea una en Ajustes.</Txt>}
      {data.activities.map((a, i) => {
        const main = mainStat(a.points);
        const row = (
          <Pressable key={a.id} accessibilityRole="button" disabled={!main} onPress={() => add(a)}>
            {({ pressed }) => (
              <Slab pressed={pressed} edge={main?.color ?? C.line} style={ui.card}>
                <Txt kind="name">{a.name}</Txt>
                {rewards(a.points)}
              </Slab>
            )}
          </Pressable>
        );
        return i === 0 ? <Spot key={a.id} id="activity">{row}</Spot> : row;
      })}

      <Tour id="registrar" />
      {result && <Celebration key={result.outcome.entry.id} outcome={result.outcome} log={data.log} onUndo={undo} onClose={clear} />}
    </Screen>
  );
}
