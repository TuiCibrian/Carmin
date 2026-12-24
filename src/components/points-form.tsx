import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { MAX_POINTS, type Points, type Stat, type Task } from '../lib/model';
import { Button, C, ConfirmButton, Slab, ui } from './ui';

/** Un contador de 0 a MAX_POINTS por cada estadística. */
export function PointsPicker({ stats, points, onStep }: { stats: Stat[]; points: Points; onStep: (statId: string, by: number) => void }) {
  return stats.map((s) => {
    const n = points[s.id] ?? 0;
    return (
      <View key={s.id} style={ui.between}>
        <Text style={[ui.text, { color: s.color }]}>{s.name}</Text>
        <View style={ui.row}>
          <Button quiet label="−" accessibilityLabel={`Quitar un punto de ${s.name}`} disabled={n <= 0} onPress={() => onStep(s.id, -1)} />
          <Text style={[ui.text, { minWidth: 16, textAlign: 'center' }]}>{n}</Text>
          <Button quiet label="+" accessibilityLabel={`Añadir un punto de ${s.name}`} disabled={n >= MAX_POINTS} onPress={() => onStep(s.id, 1)} />
        </View>
      </View>
    );
  });
}

/** Crea o edita una actividad de una vez. Nada se guarda hasta pulsar el botón. */
export function TaskForm({ stats, task, onSave, onCancel, onDelete }: {
  stats: Stat[];
  task?: Task;
  onSave: (name: string, points: Points) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(task?.name ?? '');
  const [points, setPoints] = useState<Points>(task?.points ?? {});
  const ready = !!name.trim() && stats.some((s) => points[s.id] > 0);
  return (
    <Slab tall edge={C.accent} style={ui.card}>
      <TextInput style={ui.input} placeholder="¿Qué tienes que hacer?" accessibilityLabel="Nombre de la actividad" placeholderTextColor={C.dim} value={name} onChangeText={setName} />
      <PointsPicker
        stats={stats}
        points={points}
        onStep={(id, by) => setPoints((p) => ({ ...p, [id]: Math.min(MAX_POINTS, Math.max(0, (p[id] ?? 0) + by)) }))}
      />
      {!ready && <Text style={ui.dim}>Ponle nombre y al menos un punto.</Text>}
      <View style={ui.row}>
        <Button label={task ? 'Guardar' : 'Crear actividad'} disabled={!ready} onPress={() => onSave(name.trim(), points)} />
        <Button quiet label="Cancelar" onPress={onCancel} />
      </View>
      {onDelete && <ConfirmButton label="Borrar actividad" onConfirm={onDelete} />}
    </Slab>
  );
}
