import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';
import 'expo-sqlite/localStorage/install';
import { newId, photoIds, type AppData, type Photos } from './model';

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
  const context = ImageManipulator.manipulate(uri);
  // Sin altura: con height: null la versión web falla.
  if (width === 0 || width > WIDTH) context.resize({ width: WIDTH });
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({ base64: true, compress: 0.75, format: SaveFormat.JPEG });
  if (!base64) throw new Error('La foto no se pudo leer');
  const id = newId();
  // En web el resultado ya puede traer la cabecera.
  localStorage.setItem(PREFIX + id, base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`);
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
