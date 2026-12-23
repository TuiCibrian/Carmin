import { useState } from 'react';
import { Text } from 'react-native';
import { resetProgress, undoReset, type AppData } from '../lib/model';
import { useStore } from '../lib/store';
import { Button, C, ConfirmButton, Slab, ui } from './ui';

export function ResetPanel() {
  const { data, update } = useStore();
  const [previous, setPrevious] = useState<AppData | null>(null);
  const count = data.log.length;
  return (
    <>
      <Text style={ui.heading}>Reiniciar progreso</Text>
      <Slab edge={C.accent} style={ui.card}>
        <Text style={ui.dim}>
          Las estadísticas y los Links vuelven al rango 1 y se vacía el historial, con los recuerdos escritos. Tus estadísticas, actividades, tareas pendientes, personas y arcanos se quedan.
        </Text>
        {count > 0 ? (
          <ConfirmButton
            label="Reiniciar progreso"
            confirm={count === 1 ? 'Sí, borrar 1 registro' : `Sí, borrar ${count} registros`}
            onConfirm={() => { setPrevious(data); update(resetProgress); }}
          />
        ) : (
          !previous && <Text style={ui.text}>Aún no hay progreso que reiniciar.</Text>
        )}
        {previous && (
          <>
            <Text accessibilityLiveRegion="polite" style={ui.text}>Progreso reiniciado. Puedes deshacerlo hasta que cierres la app.</Text>
            <Button quiet label="Deshacer reinicio" onPress={() => { update((d) => undoReset(d, previous)); setPrevious(null); }} />
          </>
        )}
      </Slab>
    </>
  );
}
