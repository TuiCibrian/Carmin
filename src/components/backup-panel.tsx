import { useState } from 'react';
import { View } from 'react-native';
import { markBackup } from '../lib/backup-date';
import { pickBackup, saveBackup } from '../lib/backup';
import { parseBackup, type AppData, type Photos } from '../lib/model';
import { exportPhotos, importPhotos } from '../lib/photos';
import { useStore } from '../lib/store';
import { useTheme } from './theme';
import { Button, Slab, Txt } from './ui';

const describe = (d: AppData) => `${d.stats.length} estadísticas, ${d.activities.length} actividades, ${d.tasks.length} actividades de una vez, ${d.links.length + d.minors.length} Social Links y ${d.log.length} registros`;

export function BackupPanel() {
  const { ui } = useTheme();
  const { data, update } = useStore();
  const [message, setMessage] = useState('');
  const [candidate, setCandidate] = useState<{ data: AppData; photos: Photos } | null>(null);
  const [previous, setPrevious] = useState<AppData | null>(null);

  const save = async () => {
    setMessage('');
    try {
      const now = new Date();
      const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
      await saveBackup(`carmin-${day}.json`, JSON.stringify({ ...data, photos: exportPhotos(data) }, null, 2));
      markBackup();
    } catch (e) {
      console.warn(e);
      setMessage('No se pudo crear la copia. Inténtalo de nuevo.');
    }
  };
  const pick = async () => {
    setMessage('');
    setCandidate(null);
    let raw: string | null;
    try {
      raw = await pickBackup();
    } catch (e) {
      console.warn(e);
      return setMessage('No se pudo abrir el archivo.');
    }
    if (raw === null) return;
    try {
      if (!raw) throw new Error('vacío');
      setCandidate(parseBackup(raw));
    } catch {
      setMessage('Ese archivo no es una copia válida de Carmin. Tus datos no han cambiado.');
    }
  };
  const restore = ({ data: next, photos }: { data: AppData; photos: Photos }) => {
    try {
      importPhotos(photos);
    } catch (e) {
      console.warn(e);
      return setMessage('No hay espacio para las fotos de la copia. Tus datos no han cambiado.');
    }
    // Las copias anteriores a los temas no traen ninguno: se queda el que tienes puesto.
    replace({ ...next, theme: next.theme ?? data.theme }, data, 'Copia restaurada.');
  };
  const replace = (next: AppData, undo: AppData | null, text: string) => {
    update(() => next);
    setPrevious(undo);
    setCandidate(null);
    setMessage(text);
  };

  return (
    <>
      <Txt kind="heading">Copia de seguridad</Txt>
      <Slab style={ui.card}>
        <Txt kind="dim">Guarda un archivo con todo tu progreso, por ejemplo en Drive, y recupéralo en cualquier móvil.</Txt>
        {data.links.length + data.minors.length > 0 && <Txt kind="dim">Incluye los nombres, fotos y recuerdos de tus Social Links: guárdalo en un sitio privado.</Txt>}
        {candidate ? (
          <>
            <Txt>La copia tiene {describe(candidate.data)}.</Txt>
            <Txt kind="dim">Sustituirá lo que tienes ahora: {describe(data)}.</Txt>
            <View style={ui.row}>
              <Button label="Restaurar" onPress={() => restore(candidate)} />
              <Button quiet label="Cancelar" onPress={() => setCandidate(null)} />
            </View>
          </>
        ) : (
          <View style={ui.row}>
            <Button label="Guardar copia" onPress={save} />
            <Button quiet label="Restaurar copia" onPress={pick} />
          </View>
        )}
        {!!message && <Txt accessibilityLiveRegion="polite" >{message}</Txt>}
        {previous && !candidate && (
          <Button quiet label="Deshacer restauración" onPress={() => replace(previous, null, 'Has vuelto a tus datos anteriores.')} />
        )}
      </Slab>
    </>
  );
}
