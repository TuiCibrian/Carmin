import { launchImageLibraryAsync } from 'expo-image-picker';
import 'expo-sqlite/localStorage/install';
import { newId, photoIds, type AppData, type Photos } from './model';
import { hasRoom, shrink } from './shrink';

// Cada foto va en su propia clave: así registrar algo no reescribe todas las imágenes.
const PREFIX = 'carmin.photo.';
const WIDTH = 480;

export function photoUri(id: string): string | null {
  return localStorage.getItem(PREFIX + id);
}

/** Abre la galería, reduce la foto elegida y la guarda. Devuelve su id, o null si se cancela. */
export async function pickPhoto(aspect: [number, number]): Promise<string | null> {
  const picked = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect });
  if (picked.canceled) return null;
  const { uri, width } = picked.assets[0];
  const small = await shrink(uri, width, WIDTH, aspect);
  const id = newId();
  try {
    localStorage.setItem(PREFIX + id, small);
    if (!hasRoom()) throw new Error('Sin espacio');
  } catch (e) {
    localStorage.removeItem(PREFIX + id);
    throw e;
  }
  return id;
}

export function exportPhotos(data: AppData): Photos {
  return Object.fromEntries(photoIds(data).flatMap((id) => { const uri = photoUri(id); return uri ? [[id, uri]] : []; }));
}

export function importPhotos(photos: Photos): void {
  for (const [id, uri] of Object.entries(photos)) localStorage.setItem(PREFIX + id, uri);
}

/** Borra las fotos que ya nadie usa. Solo al abrir la app: hasta entonces se puede deshacer. */
export function sweepPhotos(data: AppData): void {
  const used = new Set(photoIds(data).map((id) => PREFIX + id));
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) if (key?.startsWith(PREFIX) && !used.has(key)) localStorage.removeItem(key);
}
