import { useState } from 'react';
import { DEFAULT_DATA, resetProgress, undoReset, type AppData } from '../lib/model';
import { clearLeftovers, useStore } from '../lib/store';
import { useTheme } from './theme';
import { Button, ConfirmButton, Slab, Txt } from './ui';

export function ResetPanel() {
  const { ui } = useTheme();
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
      <Txt kind="heading">Reiniciar progreso</Txt>
      <Slab style={ui.card}>
        <Txt kind="dim">
          Las estadísticas vuelven al rango 1 y los Social Links a su nivel base, o al 1 si son arcanos menores. Se vacía el historial, con todo lo que hayas escrito. Tus estadísticas, actividades, Social Links, arcanos y palos se quedan.
        </Txt>
        {count > 0 ? (
          <ConfirmButton label="Reiniciar progreso" confirm={count === 1 ? 'Sí, borrar 1 registro' : `Sí, borrar ${count} registros`} onConfirm={() => reset('progress')} />
        ) : (
          !undo && <Txt>Aún no hay progreso que reiniciar.</Txt>
        )}
        {undo?.kind === 'progress' && (
          <>
            <Txt accessibilityLiveRegion="polite" >Progreso reiniciado. Puedes deshacerlo hasta que cierres la app.</Txt>
            <Button quiet label="Deshacer reinicio" onPress={() => { update((d) => undoReset(d, undo.previous)); setUndo(null); }} />
          </>
        )}
      </Slab>
      <Txt kind="heading">Reiniciar todo</Txt>
      <Slab style={ui.card}>
        <Txt kind="dim">
          Borra todo lo que has creado: estadísticas, actividades, Social Links con sus fotos, arcanos, palos e historial. Carmin queda como recién instalada, con las cinco estadísticas del principio.
        </Txt>
        <Txt>Guarda antes una copia si crees que podrías echarlo de menos.</Txt>
        <ConfirmButton label="Reiniciar todo" confirm="Sí, borrar todo" onConfirm={() => reset('all')} />
        {undo?.kind === 'all' && (
          <>
            <Txt accessibilityLiveRegion="polite" >Todo borrado. Puedes deshacerlo hasta que cierres la app; perderías lo que registres mientras tanto.</Txt>
            <Button quiet label="Deshacer borrado" onPress={() => { update(() => undo.previous); setUndo(null); }} />
          </>
        )}
      </Slab>
    </>
  );
}
