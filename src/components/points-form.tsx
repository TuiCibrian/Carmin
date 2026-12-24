import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { EVENT_POINTS, EVENT_STATS, MAX_AFFINITY, MAX_POINTS, type Points, type Stat, type Task } from '../lib/model';
import type { LinkEvent } from '../lib/game';
import { useTheme } from './theme';
import { Button, ConfirmButton, Slab, Txt } from './ui';

/** Un contador de 0 a `max` por cada estadística. Con `limit`, solo esas pueden tener puntos a la vez. */
export function PointsPicker({ stats, points, max = MAX_POINTS, limit = Infinity, onStep }: { stats: Stat[]; points: Points; max?: number; limit?: number; onStep: (statId: string, by: number) => void }) {
  const { ui } = useTheme();
  const full = stats.filter((s) => points[s.id] > 0).length >= limit;
  return stats.map((s) => {
    const n = points[s.id] ?? 0;
    return (
      <View key={s.id} style={ui.between}>
        <Txt style={{ color: s.color }}>{s.name}</Txt>
        <View style={ui.row}>
          <Button quiet label="−" accessibilityLabel={`Quitar un punto de ${s.name}`} disabled={n <= 0} onPress={() => onStep(s.id, -1)} />
          <Txt style={{ minWidth: 16, textAlign: 'center' }}>{n}</Txt>
          <Button quiet label="+" accessibilityLabel={`Añadir un punto de ${s.name}`} disabled={n >= max || (full && n === 0)} onPress={() => onStep(s.id, 1)} />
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
  const { C, ui } = useTheme();
  const [name, setName] = useState(task?.name ?? '');
  const [points, setPoints] = useState<Points>(task?.points ?? {});
  const ready = !!name.trim() && stats.some((s) => points[s.id] > 0);
  return (
    <Slab style={ui.card}>
      <TextInput style={ui.input} placeholder="¿Qué tienes que hacer?" accessibilityLabel="Nombre de la actividad" placeholderTextColor={C.dim} value={name} onChangeText={setName} />
      <PointsPicker
        stats={stats}
        points={points}
        onStep={(id, by) => setPoints((p) => ({ ...p, [id]: Math.min(MAX_POINTS, Math.max(0, (p[id] ?? 0) + by)) }))}
      />
      {!ready && <Txt kind="dim">Ponle nombre y al menos un punto.</Txt>}
      <View style={ui.row}>
        <Button label={task ? 'Guardar' : 'Crear actividad'} disabled={!ready} onPress={() => onSave(name.trim(), points)} />
        <Button quiet label="Cancelar" onPress={onCancel} />
      </View>
      {onDelete && <ConfirmButton label="Borrar actividad" onConfirm={onDelete} />}
    </Slab>
  );
}

/** Un evento a medida con alguien, solo para esta vez. Las estrellas son obligatorias; las estadísticas, no. */
export function EventForm({ stats, points: start, onSave, onCancel }: {
  stats: Stat[];
  /** Puntos con los que empieza. */
  points: Points;
  onSave: (event: LinkEvent) => void;
  onCancel: () => void;
}) {
  const { C, ui } = useTheme();
  const [name, setName] = useState('');
  const [affinity, setAffinity] = useState(1);
  const [points, setPoints] = useState(start);
  return (
    <Slab style={ui.card}>
      <TextInput style={ui.input} placeholder="¿Qué hicieron?" accessibilityLabel="Nombre del evento" placeholderTextColor={C.dim} value={name} onChangeText={setName} />
      <Txt>¿Cuánto brillo da?</Txt>
      <View style={ui.row}>
        {Array.from({ length: MAX_AFFINITY }, (_, i) => i + 1).map((n) => (
          <Button key={n} quiet={affinity !== n} selected={affinity === n} label={'★'.repeat(n)} accessibilityLabel={n === 1 ? 'Dar 1 estrella' : `Dar ${n} estrellas`} onPress={() => setAffinity(n)} />
        ))}
      </View>
      <Txt>¿Qué estadísticas sube?</Txt>
      <Txt kind="dim">Hasta {EVENT_STATS} estadísticas, con {EVENT_POINTS} puntos como máximo en cada una.</Txt>
      <PointsPicker
        stats={stats}
        points={points}
        max={EVENT_POINTS}
        limit={EVENT_STATS}
        onStep={(id, by) => setPoints((p) => ({ ...p, [id]: Math.min(EVENT_POINTS, Math.max(0, (p[id] ?? 0) + by)) }))}
      />
      {!name.trim() && <Txt kind="dim">Ponle nombre.</Txt>}
      <View style={ui.row}>
        <Button label="Registrar evento" disabled={!name.trim()} onPress={() => onSave({ name: name.trim(), affinity, points: Object.fromEntries(Object.entries(points).filter(([, n]) => n > 0)) })} />
        <Button quiet label="Cancelar" onPress={onCancel} />
      </View>
    </Slab>
  );
}
