import { useState } from 'react';
import { resetProgress, undoReset, type AppData } from '../lib/model';
import { useStore } from '../lib/store';
import { useTheme } from './theme';
import { Spot } from './tour';
import { Button, ConfirmButton, Slab, Txt } from './ui';

export function ResetPanel() {
  const { ui } = useTheme();
  const { data, update, wiped, wipe, unwipe } = useStore();
  const [undo, setUndo] = useState<AppData | null>(null);
  const count = data.log.length;
  return (
    <>
      <Spot id="start-over" style={{ gap: 14 }}><Txt kind="heading">Reiniciar progreso</Txt>
      <Slab style={ui.card}>
        <Txt kind="dim">
          Las estadísticas vuelven al rango 1 y los Social Links a su nivel base, o al 1 si son arcanos menores. Se vacía el historial, con todo lo que hayas escrito. Tus estadísticas, actividades, Social Links, arcanos y palos se quedan.
        </Txt>
        {count > 0 ? (
          <ConfirmButton label="Reiniciar progreso" confirm={count === 1 ? 'Sí, borrar 1 registro' : `Sí, borrar ${count} registros`} onConfirm={() => { setUndo(data); update(resetProgress); }} />
        ) : (
          !undo && <Txt>Aún no hay progreso que reiniciar.</Txt>
        )}
        {undo && (
          <>
            <Txt accessibilityLiveRegion="polite" >Progreso reiniciado. Puedes deshacerlo hasta que cierres la app.</Txt>
            <Button quiet label="Deshacer reinicio" onPress={() => { update((d) => undoReset(d, undo)); setUndo(null); }} />
          </>
        )}
      </Slab></Spot>
      <Txt kind="heading">Reiniciar todo</Txt>
      <Slab style={ui.card}>
        <Txt kind="dim">
          Borra tu perfil y todo lo que has creado: estadísticas, actividades, Social Links con sus fotos, arcanos, palos e historial. Carmin queda como recién instalada, con las cinco estadísticas del principio.
        </Txt>
        <Txt>Guarda antes una copia si crees que podrías echarlo de menos.</Txt>
        <ConfirmButton label="Reiniciar todo" confirm="Sí, borrar todo" onConfirm={wipe} />
        {wiped && (
          <>
            <Txt accessibilityLiveRegion="polite" >Todo borrado. Puedes deshacerlo hasta que cierres la app; perderías lo que registres mientras tanto.</Txt>
            <Button quiet label="Deshacer borrado" onPress={unwipe} />
          </>
        )}
      </Slab>
    </>
  );
}
