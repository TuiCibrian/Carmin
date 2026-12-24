import { useState } from 'react';
import { Text } from 'react-native';
import { DEFAULT_DATA, resetProgress, undoReset, type AppData } from '../lib/model';
import { clearLeftovers, useStore } from '../lib/store';
import { Button, C, ConfirmButton, Slab, ui } from './ui';

export function ResetPanel() {
  const { data, update } = useStore();
  const [undo, setUndo] = useState<{ kind: 'progress' | 'all'; previous: AppData } | null>(null);
  const count = data.log.length;
  const reset = (kind: 'progress' | 'all') => {
    setUndo({ kind, previous: data });
    if (kind === 'all') clearLeftovers();
    update(kind === 'all' ? () => DEFAULT_DATA : resetProgress);
  };
  return (
    <>
      <Text style={ui.heading}>Reiniciar progreso</Text>
      <Slab edge={C.accent} style={ui.card}>
        <Text style={ui.dim}>
          Las estadísticas vuelven al rango 1 y los Social Links a su nivel base. Se vacía el historial, con todo lo que hayas escrito. Tus estadísticas, actividades, Social Links y arcanos se quedan.
        </Text>
        {count > 0 ? (
          <ConfirmButton label="Reiniciar progreso" confirm={count === 1 ? 'Sí, borrar 1 registro' : `Sí, borrar ${count} registros`} onConfirm={() => reset('progress')} />
        ) : (
          !undo && <Text style={ui.text}>Aún no hay progreso que reiniciar.</Text>
        )}
        {undo?.kind === 'progress' && (
          <>
            <Text accessibilityLiveRegion="polite" style={ui.text}>Progreso reiniciado. Puedes deshacerlo hasta que cierres la app.</Text>
            <Button quiet label="Deshacer reinicio" onPress={() => { update((d) => undoReset(d, undo.previous)); setUndo(null); }} />
          </>
        )}
      </Slab>
      <Text style={ui.heading}>Reiniciar todo</Text>
      <Slab edge={C.accent} style={ui.card}>
        <Text style={ui.dim}>
          Borra todo lo que has creado: estadísticas, actividades, Social Links con sus fotos, arcanos e historial. Carmin queda como recién instalada, con las cinco estadísticas del principio.
        </Text>
        <Text style={ui.text}>Guarda antes una copia si crees que podrías echarlo de menos.</Text>
        <ConfirmButton label="Reiniciar todo" confirm="Sí, borrar todo" onConfirm={() => reset('all')} />
        {undo?.kind === 'all' && (
          <>
            <Text accessibilityLiveRegion="polite" style={ui.text}>Todo borrado. Puedes deshacerlo hasta que cierres la app; perderías lo que registres mientras tanto.</Text>
            <Button quiet label="Deshacer borrado" onPress={() => { update(() => undo.previous); setUndo(null); }} />
          </>
        )}
      </Slab>
    </>
  );
}
