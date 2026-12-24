import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Celebration } from '../../components/celebration';
import { TaskForm } from '../../components/points-form';
import { Button, C, Screen, Slab, ui } from '../../components/ui';
import { register, suggestion, type Outcome } from '../../lib/game';
import { completeTask, newId, undoTask, type Activity, type Points, type Task } from '../../lib/model';
import { useStore } from '../../lib/store';

const NEW = 'new';

export default function Registrar() {
  const { data, game, update } = useStore();
  const [result, setResult] = useState<{ outcome: Outcome; task?: Task } | null>(null);
  const [form, setForm] = useState<string | null>(null);

  const add = (a: Activity) => {
    const outcome = register(data, a, newId());
    setResult({ outcome });
    update((d) => ({ ...d, log: [outcome.entry, ...d.log] }));
  };
  const complete = (task: Task) => {
    const outcome = register(data, task, task.id);
    setResult({ outcome, task });
    update((d) => completeTask(d, outcome.entry));
  };
  const undo = () => {
    if (!result) return;
    const { outcome, task } = result;
    update((d) => (task ? undoTask(d, task) : { ...d, log: d.log.filter((l) => l.id !== outcome.entry.id) }));
    setResult(null);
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
          <Text key={s.id} style={{ color: s.color, fontWeight: '700' }}>{s.name} +{points[s.id]}</Text>
        ))}
        {stats.length === 0 && <Text style={ui.dim}>Sin puntos asignados</Text>}
      </View>
    );
  };
  const weekly = game.weekly;
  const idea = weekly && suggestion(data, weekly.stat.id);
  const mainStat = (points: Points) => data.stats.find((s) => points[s.id] > 0);

  return (
    <Screen title="Registrar">
      {weekly && (
        <Slab edge={weekly.stat.color} style={ui.card}>
          <Text style={ui.dim}>Stat de la semana</Text>
          <Text style={[ui.name, { color: weekly.stat.color }]}>{weekly.stat.name}</Text>
          <Text style={ui.text}>
            {!weekly.ready
              ? 'Hecho: ya tienes el punto extra de esta semana.'
              : `Es la que menos has trabajado. La primera vez que la subas esta semana te da +1.${idea ? ` Prueba con «${idea.name}».` : ' Crea en Editar una actividad que la suba.'}`}
          </Text>
        </Slab>
      )}
      <Text style={ui.heading}>Actividades de una vez</Text>
      <Text style={ui.dim}>Dan sus puntos al completarlas y desaparecen de la lista.</Text>
      {form === NEW ? (
        <TaskForm stats={data.stats} onSave={(name, points) => saveTask(null, name, points)} onCancel={() => setForm(null)} />
      ) : (
        <View style={ui.row}>
          <Button label="Nueva actividad de una vez" onPress={() => setForm(NEW)} />
        </View>
      )}
      {data.tasks.map((t) =>
        form === t.id ? (
          <TaskForm
            key={t.id}
            stats={data.stats}
            task={t}
            onSave={(name, points) => saveTask(t.id, name, points)}
            onCancel={() => setForm(null)}
            onDelete={() => { update((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== t.id) })); setForm(null); }}
          />
        ) : (
          <Slab key={t.id} edge={mainStat(t.points)?.color ?? C.line} style={ui.card}>
            <Text style={ui.name}>{t.name}</Text>
            {rewards(t.points)}
            <View style={ui.row}>
              <Button label="Completar" accessibilityLabel={`Completar ${t.name}`} disabled={!mainStat(t.points)} onPress={() => complete(t)} />
              <Button quiet label="Editar" accessibilityLabel={`Editar ${t.name}`} onPress={() => setForm(t.id)} />
            </View>
          </Slab>
        ),
      )}

      <Text style={ui.heading}>Actividades</Text>
      <Text style={ui.dim}>Toca lo que acabas de hacer.</Text>
      {data.activities.length === 0 && <Text style={ui.text}>No hay actividades. Crea una en Editar.</Text>}
      {data.activities.map((a) => {
        const main = mainStat(a.points);
        return (
          <Pressable key={a.id} accessibilityRole="button" disabled={!main} onPress={() => add(a)}>
            {({ pressed }) => (
              <Slab pressed={pressed} edge={main?.color ?? C.line} style={ui.card}>
                <Text style={ui.name}>{a.name}</Text>
                {rewards(a.points)}
              </Slab>
            )}
          </Pressable>
        );
      })}

      {result && <Celebration key={result.outcome.entry.id} outcome={result.outcome} log={data.log} onUndo={undo} onClose={() => setResult(null)} />}
    </Screen>
  );
}
