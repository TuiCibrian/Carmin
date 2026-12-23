import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function saveBackup(name: string, json: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Guardar copia de Carmin' });
}

/** Devuelve el contenido del archivo elegido, o null si se cancela. */
export async function pickBackup(): Promise<string | null> {
  // Sin filtro: Drive y otros a menudo no etiquetan los .json como tales.
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return result.canceled ? null : new File(result.assets[0].uri).text();
}
