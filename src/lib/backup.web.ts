import * as DocumentPicker from 'expo-document-picker';

export async function saveBackup(name: string, json: string): Promise<void> {
  // En iPhone, una app instalada no siempre puede descargar: se usa la hoja de compartir.
  const file = new File([json], name, { type: 'application/json' });
  if ('standalone' in navigator && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function pickBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
  return result.canceled ? null : (result.assets[0].file?.text() ?? null);
}
