/**
 * La web no ofrece recortar, así que centra la foto en la proporción pedida. Dibuja directamente
 * en pequeño: las fotos grandes de iPhone superan el tamaño máximo de lienzo de Safari.
 */
export async function shrink(uri: string, _width: number, max: number, [w, h]: [number, number]): Promise<string> {
  const image = new Image();
  image.src = uri;
  await image.decode();
  const side = Math.min(image.naturalWidth / w, image.naturalHeight / h);
  const [sw, sh] = [side * w, side * h];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(Math.min(max, sw));
  canvas.height = Math.round((canvas.width * h) / w);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Sin lienzo');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.75);
}

const PROBE = 'carmin.probe';
/** El navegador da pocos MB: comprueba que, tras la foto, aún cabe el historial de años. */
export function hasRoom(): boolean {
  try {
    localStorage.setItem(PROBE, 'x'.repeat(400_000));
    return true;
  } catch {
    return false;
  } finally {
    localStorage.removeItem(PROBE);
  }
}
