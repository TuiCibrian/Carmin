import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Reduce una foto ya recortada y la devuelve como data URI. */
export async function shrink(uri: string, width: number, max: number, _aspect: [number, number]): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (width === 0 || width > max) context.resize({ width: max });
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({ base64: true, compress: 0.75, format: SaveFormat.JPEG });
  if (!base64) throw new Error('La foto no se pudo leer');
  return `data:image/jpeg;base64,${base64}`;
}

/** En el móvil no hay un límite de espacio que vigilar. */
export function hasRoom(): boolean {
  return true;
}
