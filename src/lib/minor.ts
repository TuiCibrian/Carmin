import type { AppData, LogEntry } from './model';

/** Un palo de los arcanos menores. Los inventados se guardan; los cuatro de siempre, no. */
export type Suit = { id: string; name: string; /** Dibujo de sus cartas, de SYMBOLS. */ symbol: string; color: string };
/** Alguien con un arcano menor. No cuenta para ninguna meta, y su nivel sale del historial. */
export type Minor = { id: string; name: string; /** Palo y número: «copas-3». */ card: string; photo?: string; createdAt: number; /** Boca abajo. */ reversed?: true; /** Niveles que suma o resta haber cambiado de carta. */ shift?: number; /** Lo que tenía como arcano mayor, por si vuelve. */ past?: { rank: number; base: number; stat?: string } };

/** Hasta aquí llega un arcano menor. La app no lo anuncia: solo se ve el nivel que ya se tiene. */
export const MINOR_LEVEL = 5;
export const SUITS: Suit[] = [
  { id: 'bastos', name: 'Bastos', symbol: 'llama', color: '#FF7A45' },
  { id: 'copas', name: 'Copas', symbol: 'gota', color: '#3FA9F5' },
  { id: 'espadas', name: 'Espadas', symbol: 'rayo', color: '#B9C4D6' },
  { id: 'oros', name: 'Oros', symbol: 'estrella', color: '#FFC933' },
];
/** Todos los palos van del as al rey, también los inventados. */
export const CARDS = ['As', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Paje', 'Caballero', 'Reina', 'Rey'];

export const allSuits = (data: AppData): Suit[] => [...SUITS, ...data.suits];
export const cardId = (suit: string, n: number) => `${suit}-${n}`;
/** El palo y el número de una carta, o null si su palo ya no existe. */
export function readCard(suits: Suit[], card: string): { suit: Suit; n: number } | null {
  const cut = card.lastIndexOf('-');
  const suit = suits.find((s) => s.id === card.slice(0, cut));
  const n = Number(card.slice(cut + 1));
  return suit && Number.isInteger(n) && n >= 1 && n <= CARDS.length ? { suit, n } : null;
}
export function cardName(data: AppData, card: string): string {
  const read = readCard(allSuits(data), card);
  return read ? `${CARDS[read.n - 1]} de ${read.suit.name}` : 'Carta';
}

/** Significado tradicional de cada carta, del as al rey. */
const MEANINGS: Record<string, string[]> = {
  bastos: ['Chispa e inspiración', 'Planes y decisiones', 'Expansión y visión de futuro', 'Celebración y hogar', 'Competencia y roces', 'Victoria y reconocimiento', 'Defender lo propio', 'Rapidez y noticias', 'Resistencia', 'Carga y responsabilidad', 'Entusiasmo por descubrir', 'Aventura e impulso', 'Calidez y confianza', 'Liderazgo y visión'],
  copas: ['Amor que empieza', 'Unión y complicidad', 'Amistad y alegría compartida', 'Desgana y reflexión', 'Pérdida y duelo', 'Nostalgia y recuerdos', 'Ilusiones y opciones', 'Dejar atrás y seguir', 'Deseos cumplidos', 'Felicidad en familia', 'Ternura e imaginación', 'Romance e ideales', 'Empatía e intuición', 'Calma en las emociones'],
  espadas: ['Claridad y verdad', 'Duda e indecisión', 'Corazón roto', 'Descanso y recuperación', 'Conflicto y derrota', 'Transición y alivio', 'Astucia y secretos', 'Sentirse sin salida', 'Angustia y desvelo', 'Un final doloroso', 'Curiosidad y mente alerta', 'Decisión y prisa', 'Franqueza e independencia', 'Razón y autoridad'],
  oros: ['Oportunidad y prosperidad', 'Equilibrio entre muchas cosas', 'Trabajo en equipo', 'Ahorro y control', 'Carencia y dificultades', 'Generosidad', 'Paciencia y cosecha', 'Oficio y dedicación', 'Disfrutar de lo logrado', 'Herencia y estabilidad', 'Aprendizaje y ambición', 'Constancia', 'Cuidado y sentido práctico', 'Éxito y seguridad'],
};
/** En un palo inventado, lo que suele significar cada número en cualquier palo. */
const ANY_SUIT = ['Un comienzo', 'Encuentro', 'Crecimiento', 'Estabilidad', 'Cambio y conflicto', 'Armonía', 'Búsqueda y reflexión', 'Movimiento y fuerza', 'Casi en la meta', 'Cierre de un ciclo', 'Curiosidad', 'Acción', 'Cuidado', 'Maestría'];
export function cardMeaning(data: AppData, card: string): string {
  const read = readCard(allSuits(data), card);
  return read ? (MEANINGS[read.suit.id] ?? ANY_SUIT)[read.n - 1] : '';
}

/** Cada carta es de una sola persona. */
export function freeCards(data: AppData, suit: string, minorId?: string): number[] {
  return CARDS.map((_, i) => i + 1).filter((n) => !data.minors.some((m) => m.card === cardId(suit, n) && m.id !== minorId));
}
/** Por palo y, dentro de él, del as al rey. */
export function minorsByCard(data: AppData): Minor[] {
  const suits = allSuits(data);
  const at = ({ card }: Minor) => { const c = readCard(suits, card); return c ? suits.indexOf(c.suit) * 100 + c.n : Infinity; };
  return [...data.minors].sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)));
}

/** Su nivel es 1 más los avances registrados, que se devuelven del más antiguo al más nuevo. */
export function minorView(data: AppData, id: string): { level: number; ups: { level: number; entry: LogEntry }[] } {
  const start = 1 + (data.minors.find((k) => k.id === id)?.shift ?? 0);
  const at = (n: number) => Math.min(MINOR_LEVEL, Math.max(1, start + n));
  const ups = data.log.filter((l) => l.minor === id).reverse().sort((a, b) => a.at - b.at)
    .map((entry, i) => ({ level: at(i + 1), entry }));
  return { level: at(ups.length), ups };
}
/** Al llegar al tope se cierra: un toque de más no añade nada. */
export function addRaise(data: AppData, entry: LogEntry): AppData {
  return entry.minor && minorView(data, entry.minor).level >= MINOR_LEVEL ? data : { ...data, log: [entry, ...data.log] };
}

const plain = (text: string) => text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const suitClash = (data: AppData, id: string, name: string) => allSuits(data).find((s) => s.id !== id && plain(s.name) === plain(name));
export const suitUsers = (data: AppData, suit: string) => data.minors.filter((m) => readCard(allSuits(data), m.card)?.suit.id === suit);
/** Un palo con gente no se puede borrar. Se lleva las fotos de sus cartas. */
export function removeSuit(data: AppData, id: string): AppData {
  if (suitUsers(data, id).length > 0) return data;
  return { ...data, suits: data.suits.filter((s) => s.id !== id), cardPhotos: Object.fromEntries(Object.entries(data.cardPhotos).filter(([card]) => card.slice(0, card.lastIndexOf('-')) !== id)) };
}
export function setCardPhoto(data: AppData, card: string, photo?: string): AppData {
  const { [card]: _old, ...rest } = data.cardPhotos;
  return { ...data, cardPhotos: photo ? { ...rest, [card]: photo } : rest };
}

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** Dibujos para los palos inventados, en un cuadro de 20 y con relleno «evenodd». */
export const SYMBOLS: Record<string, { name: string; d: string }> = {
  estrella: { name: 'Estrella', d: 'M10 1L12.6 7.2L19.300 7.800L14.200 12.200L15.800 18.800L10 15.300L4.200 18.800L5.800 12.200L0.700 7.800L7.400 7.200Z' },
  luna: { name: 'Luna', d: 'M12.500 2A8.300 8.300 0 1 0 18 13.500A7.200 7.200 0 0 1 12.500 2Z' },
  llama: { name: 'Llama', d: 'M10.500 1C12 6 16 8 16 13A6 6 0 0 1 4 13C4 10 6 9 7 6C8.500 8 10 7 10.500 1Z' },
  gota: { name: 'Gota', d: 'M10 1C14 7 16 10 16 13A6 6 0 0 1 4 13C4 10 6 7 10 1Z' },
  rayo: { name: 'Rayo', d: 'M12.500 1L3 12H9L7 19L17 8H11Z' },
  hoja: { name: 'Hoja', d: 'M18 2C18 12 12 18 5.500 16.300L3.500 18.500L2 17L4 15C2 8 8 2 18 2Z' },
  flor: { name: 'Flor', d: [0, 1, 2, 3, 4].map((i) => circle(+(10 + 5.4 * Math.sin(i * 1.2566)).toFixed(2), +(10 - 5.4 * Math.cos(i * 1.2566)).toFixed(2), 3.1)).join('') + circle(10, 10, 1.9) },
  llave: { name: 'Llave', d: `${circle(6, 6, 5)}${circle(6, 6, 2.2)}M10 9L18 17L17 18L15 16L13.500 17.500L12.500 16.500L14 15L9 10Z` },
  corona: { name: 'Corona', d: 'M2 17V5L6.500 10L10 3L13.500 10L18 5V17Z' },
  ojo: { name: 'Ojo', d: `M1 10C5 3.500 15 3.500 19 10C15 16.500 5 16.500 1 10Z${circle(10, 10, 3.2)}` },
  gema: { name: 'Gema', d: 'M5 3H15L19 8L10 18L1 8Z' },
  huella: { name: 'Huella', d: `${circle(10, 14, 4.2)}${circle(3.4, 9.6, 2)}${circle(7.4, 5, 2.1)}${circle(12.6, 5, 2.1)}${circle(16.6, 9.6, 2)}` },
};
