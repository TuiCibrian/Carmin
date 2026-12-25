import { WORLD, type Finale } from './dialogues.ts';
import { allSuits, readCard, type Minor, type Suit } from './minor.ts';
import { isProfile, type Profile } from './profile.ts';
import { DECK, type Arcana } from './tarot.ts';

export type Points = Record<string, number>;
export type Stat = { id: string; name: string; color: string; /** Diez nombres; las creadas antes de abrirse los niveles extra empiezan con cinco. */ ranks: string[]; createdAt?: number };
export type Activity = { id: string; name: string; points: Points };
/** Actividad de una vez: al completarla pasa al historial y deja de estar pendiente. */
export type Task = Activity;
/** Guarda una copia del nombre y los puntos: editar una actividad no altera el pasado. */
export type LogEntry = { id: string; at: number; name: string; points: Points; /** Estadística que recibió el punto extra de la semana. */ bonus?: string; /** Con él quedó todo al máximo: carta que te llevaste. */ finale?: Finale; /** Con él se completaron todos los Social Links: se celebra una sola vez. */ gathered?: true; /** Persona con arcano menor a la que sube un nivel. */ minor?: string; /** Giro o cambio de la carta de alguien. */ turn?: Turn } & Partial<Moment>;
/** Una carta que se invierte, se endereza o cambia. Los nombres se guardan como eran ese día. */
export type Turn = { who: string; kind: 'invert' | 'restore' | 'change'; from: string; to: string; /** Rango o nivel con el que quedó. */ rank?: number; major?: boolean };
/** Lo que un registro aporta a un Social Link. */
export type Moment = { link: string; affinity: number; /** Lo que pasó, contado por ti. */ memory: string; /** Marca un avance: sube un rango. */ up: true };
/** Una persona o un grupo. Su rango es el nivel base más los avances del historial. */
export type Link = { id: string; name: string; arcana: string; /** Rango con el que empieza. */ base: number; /** Estadística que sube al verse; puede no haber ninguna. */ stat?: string; photo?: string; createdAt: number; /** Boca abajo. */ reversed?: true; /** Rangos que suma o resta haber pasado por un arcano menor. */ shift?: number };
/** Rastro de una estadística borrada: hace falta para que los rangos ya ganados no cambien. */
export type RemovedStat = { id: string; createdAt?: number; removedAt: number };
export type AppData = {
  version: 1;
  stats: Stat[];
  removed: RemovedStat[];
  activities: Activity[];
  tasks: Task[];
  log: LogEntry[];
  links: Link[];
  arcana: Arcana[];
  /** Arcanos menores: van aparte y no cuentan para ninguna meta. */
  minors: Minor[];
  /** Palos inventados. */
  suits: Suit[];
  /** Fotos propias para cartas menores, por carta. */
  cardPhotos: Record<string, string>;
  /** La dificultad solo se adapta desde aquí: lo ganado antes de la 1.3 conserva su rango. */
  adaptiveFrom: number;
  /** Aspecto elegido en Ajustes; sin él, el de siempre. */
  theme?: string;
  /** Tus datos; sin ellos, la app empieza por la bienvenida. */
  profile?: Profile;
  /** Pantallas cuyo tutorial ya has visto o saltado. */
  tour?: string[];
};

export const BASE_TITLES = 5;
export const ALL_TITLES = 10;
export const LINK_RANK = 10;
export const MIN_STATS = 3; // la estrella necesita al menos tres puntas
export const MAX_STATS = 8;
export const MAX_POINTS = 5;
export const MAX_AFFINITY = 3;
export const EVENT_POINTS = 3; // por estadística, en un evento personalizado
export const EVENT_STATS = 3; // estadísticas distintas en un mismo evento
export const COLORS = ['#3FA9F5', '#FF5A36', '#2ED3A2', '#FFC933', '#F56BD0', '#9B7BFF', '#B6E24A', '#FF9F45'];
export const GENERIC_RANKS = ['Novato', 'Aprendiz', 'Competente', 'Experto', 'Maestro'];

/** Nombres por defecto hasta la 1.1; los id no cambian porque el historial los usa. */
const OLD_NAMES: Record<string, [string, string]> = { agallas: ['Agallas', 'Valor'], encanto: ['Encanto', 'Carisma'] };

/** Rangos 6 a 10 de las cinco estadísticas de fábrica. */
const HIGH_TITLES: Record<string, string[]> = {
  conocimiento: ['Lúcido', 'Visionario', 'Iluminado', 'Oráculo', 'Omnisciente'],
  agallas: ['Intrépido', 'Heroico', 'Épico', 'Titánico', 'Legendario'],
  destreza: ['Preciso', 'Magistral', 'Fulgurante', 'Sublime', 'Perfecto'],
  amabilidad: ['Protector', 'Altruista', 'Inspirador', 'Angelical', 'Santo'],
  encanto: ['Cautivador', 'Deslumbrante', 'Hipnótico', 'Icónico', 'Mítico'],
};

export const DEFAULT_DATA: AppData = {
  version: 1,
  stats: [
    { id: 'conocimiento', name: 'Conocimiento', color: COLORS[0], ranks: ['Curioso', 'Aplicado', 'Instruido', 'Erudito', 'Sabio', ...HIGH_TITLES.conocimiento] },
    { id: 'agallas', name: 'Valor', color: COLORS[1], ranks: ['Prudente', 'Decidido', 'Audaz', 'Temerario', 'Indomable', ...HIGH_TITLES.agallas] },
    { id: 'destreza', name: 'Destreza', color: COLORS[2], ranks: ['Torpe', 'Mañoso', 'Hábil', 'Virtuoso', 'Prodigioso', ...HIGH_TITLES.destreza] },
    { id: 'amabilidad', name: 'Amabilidad', color: COLORS[3], ranks: ['Cordial', 'Atento', 'Generoso', 'Compasivo', 'Bondadoso', ...HIGH_TITLES.amabilidad] },
    { id: 'encanto', name: 'Carisma', color: COLORS[4], ranks: ['Discreto', 'Simpático', 'Carismático', 'Magnético', 'Irresistible', ...HIGH_TITLES.encanto] },
  ],
  activities: [
    { id: 'leer', name: 'Leer un rato', points: { conocimiento: 2 } },
    { id: 'estudiar', name: 'Sesión de estudio', points: { conocimiento: 3 } },
    { id: 'entrenar', name: 'Entrenar', points: { agallas: 2, encanto: 1 } },
    { id: 'miedo', name: 'Hacer algo que me daba miedo', points: { agallas: 3 } },
    { id: 'cocinar', name: 'Cocinar', points: { destreza: 2, amabilidad: 1 } },
    { id: 'ayudar', name: 'Ayudar a alguien', points: { amabilidad: 3 } },
    { id: 'salir', name: 'Quedar con amigos', points: { encanto: 2, amabilidad: 1 } },
  ],
  removed: [],
  tasks: [],
  log: [],
  links: [],
  arcana: DECK,
  minors: [],
  suits: [],
  cardPhotos: {},
  adaptiveFrom: 0,
};

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** El registro reutiliza el id de la actividad: un doble toque no puede sumar los puntos dos veces. */
export function completeTask(data: AppData, entry: LogEntry): AppData {
  if (!data.tasks.some((t) => t.id === entry.id)) return data;
  return {
    ...data,
    tasks: data.tasks.filter((t) => t.id !== entry.id),
    log: [entry, ...data.log.filter((l) => l.id !== entry.id)],
  };
}

export function undoTask(data: AppData, task: Task): AppData {
  return {
    ...data,
    tasks: [task, ...data.tasks.filter((t) => t.id !== task.id)],
    log: data.log.filter((l) => l.id !== task.id),
  };
}

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();
/** Cada persona cuenta una vez al día: importa verse, no acumular mensajes. Los avances van aparte. */
export function metToday(data: AppData, linkId: string, at: number): boolean {
  return data.log.some((l) => l.link === linkId && !l.up && sameDay(l.at, at));
}
export function addMoment(data: AppData, entry: LogEntry): AppData {
  return entry.link && !entry.up && metToday(data, entry.link, entry.at) ? data : { ...data, log: [entry, ...data.log] };
}
export function setMemory(data: AppData, entryId: string, memory: string): AppData {
  return { ...data, log: data.log.map((l) => (l.id === entryId ? { ...l, memory: memory.trim() || undefined } : l)) };
}
const forget = ({ link: _link, minor: _minor, affinity: _affinity, memory: _memory, up: _up, turn: _turn, ...rest }: LogEntry): LogEntry => rest;
const isAbout = (l: LogEntry, id: string) => l.link === id || l.minor === id || l.turn?.who === id;
const forgetAll = (log: LogEntry[], id: string) => log.map((l) => (isAbout(l, id) ? forget(l) : l));
/** Quita a la persona y sus recuerdos. Los puntos ganados juntos se quedan. */
export function removeLink(data: AppData, id: string): AppData {
  return { ...data, links: data.links.filter((k) => k.id !== id), log: forgetAll(data.log, id) };
}
export function removeMinor(data: AppData, id: string): AppData {
  return { ...data, minors: data.minors.filter((k) => k.id !== id), log: forgetAll(data.log, id) };
}
/** Un arcano en uso no se puede borrar, y siempre queda al menos uno. */
export function removeArcana(data: AppData, id: string): AppData {
  if (data.arcana.length <= 1 || data.links.some((k) => k.arcana === id)) return data;
  return { ...data, arcana: data.arcana.filter((a) => a.id !== id) };
}
const plain = (text: string) => text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ');
const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };
/** «13», «013» y «XIII» son el mismo número. */
function numeral(text: string): string {
  const n = plain(text);
  if (/^\d+$/.test(n)) return String(Number(n));
  if (!/^(c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/.test(n) || !n) return n;
  return String([...n].reduce((sum, c, i) => sum + (ROMAN[c] < (ROMAN[n[i + 1]] ?? 0) ? -ROMAN[c] : ROMAN[c]), 0));
}
/** Qué repite este arcano de otro de la baraja. Se admiten varios sin número. */
export function arcanaClash(deck: Arcana[], draft: Arcana): { field: 'name' | 'number'; other: Arcana } | null {
  const others = deck.filter((a) => a.id !== draft.id);
  const name = others.find((a) => plain(a.name) === plain(draft.name));
  if (name) return { field: 'name', other: name };
  const number = numeral(draft.number) && others.find((a) => numeral(a.number) === numeral(draft.number));
  return number ? { field: 'number', other: number } : null;
}
/** «El Universo» es la carta que aparece al completarlo todo: nadie puede inventarla antes. */
export function reservedArcana(name: string): boolean {
  return /^(el|un|the)?univers(o|e)s?$/.test(plain(name).replace(/[^a-z]/g, ''));
}
/** Los Social Links por número de arcano; los de cartas sin número, al final. A igual número, por orden de creación. */
export function linksByArcana(data: AppData): Link[] {
  const order = new Map(data.arcana.map((a) => [a.id, arcanaOrder(a)]));
  const at = (link: Link) => order.get(link.arcana) ?? Number.MAX_VALUE;
  return [...data.links].sort((a, b) => at(a) - at(b));
}
export function arcanaOrder({ number }: Pick<Arcana, 'number'>): number {
  const n = numeral(number);
  return /^\d+$/.test(n) ? Number(n) : Number.MAX_VALUE;
}
/** Originales borrados que se pueden recuperar sin repetir nombre ni número. */
export function missingArcana(data: AppData): Arcana[] {
  return DECK.filter((o) => !data.arcana.some((a) => a.id === o.id) && !arcanaClash(data.arcana, o));
}
/** Devuelve a la baraja los arcanos originales borrados, sin tocar los que hayas editado. */
export function restoreDeck(data: AppData): AppData {
  const own = data.arcana.filter((a) => !DECK.some((o) => o.id === a.id));
  const back = missingArcana(data);
  return { ...data, arcana: [...DECK.flatMap((o) => data.arcana.find((a) => a.id === o.id) ?? back.find((a) => a.id === o.id) ?? []), ...own] };
}
/** Cartas que son tuyas por haberlo completado todo, sin repetir. Salen del historial: si borras el registro, se van. */
export function ownCards(data: AppData): Finale[] {
  return (['world', 'universe'] as const).filter((c) => data.log.some((l) => l.finale === c));
}
/** Cada arcano es de una sola persona, y El Mundo puede ser tuyo. */
export function freeArcana(data: AppData, linkId?: string): Arcana[] {
  const mine = ownCards(data).includes('world');
  return data.arcana.filter((a) => (!(mine && a.id === WORLD) && !data.links.some((k) => k.arcana === a.id && k.id !== linkId)) || data.links.some((k) => k.id === linkId && k.arcana === a.id));
}
/** Identificadores de todas las fotos en uso. */
export function photoIds(data: AppData): string[] {
  return [...[...data.links, ...data.arcana, ...data.minors].flatMap((x) => (x.photo ? [x.photo] : [])), ...Object.values(data.cardPhotos), ...(data.profile?.photo ? [data.profile.photo] : [])];
}

export function resetProgress(data: AppData): AppData {
  // Lo que se ganó o perdió al cambiar de carta también es progreso.
  return {
    ...data, log: [], removed: [], adaptiveFrom: 0,
    links: data.links.map((k) => (k.shift ? { ...k, shift: undefined } : k)),
    minors: data.minors.map((k) => (k.shift || k.past ? { ...k, shift: undefined, past: k.past && { ...k.past, rank: k.past.base } } : k)),
  };
}

/** Deshace un reinicio sin perder ni duplicar lo registrado después. */
export function undoReset(data: AppData, previous: AppData): AppData {
  const merge = <T extends { id: string }>(now: T[], old: T[]) => [...now, ...old.filter((o) => !now.some((n) => n.id === o.id))];
  const alive = new Set([...data.links, ...data.minors].map((k) => k.id));
  const gone = (l: LogEntry) => [l.link, l.minor, l.turn?.who].some((id) => id && !alive.has(id));
  return {
    ...data,
    links: data.links.map((k) => { const old = previous.links.find((x) => x.id === k.id); return old?.shift ? { ...k, shift: old.shift } : k; }),
    minors: data.minors.map((k) => { const old = previous.minors.find((x) => x.id === k.id); return old?.shift || old?.past ? { ...k, shift: old.shift, past: old.past } : k; }),
    log: merge(data.log, previous.log).map((l) => (gone(l) ? forget(l) : l)),
    removed: merge(data.removed, previous.removed),
    adaptiveFrom: previous.adaptiveFrom,
  };
}

export type StatDraft = Pick<Stat, 'name' | 'color' | 'ranks'>;
/** El primer color de siempre que aún no use ninguna estadística. */
export function freeColor(data: AppData): string {
  return COLORS.find((c) => !data.stats.some((s) => s.color.toUpperCase() === c)) ?? COLORS[0];
}
export function addStat(data: AppData, draft: StatDraft, createdAt = Date.now()): AppData {
  if (data.stats.length >= MAX_STATS) return data;
  return { ...data, stats: [...data.stats, { ...draft, id: newId(), createdAt }] };
}
/** Si solo se han editado los cinco primeros nombres, los demás se quedan como estaban. */
export function editStat(data: AppData, id: string, draft: StatDraft): AppData {
  return { ...data, stats: data.stats.map((s) => (s.id === id ? { ...s, ...draft, ranks: [...draft.ranks, ...s.ranks.slice(draft.ranks.length)] } : s)) };
}

export function removeStat(data: AppData, id: string, removedAt = Date.now()): AppData {
  const stat = data.stats.find((s) => s.id === id);
  if (!stat || data.stats.length <= MIN_STATS) return data;
  const strip = (points: Points) => Object.fromEntries(Object.entries(points).filter(([k]) => k !== id));
  return {
    ...data,
    stats: data.stats.filter((s) => s.id !== id),
    removed: [...data.removed, { id, createdAt: stat.createdAt, removedAt }],
    activities: data.activities.map((a) => ({ ...a, points: strip(a.points) })),
    tasks: data.tasks.map((t) => ({ ...t, points: strip(t.points) })),
    links: data.links.map((k) => (k.stat === id ? { ...k, stat: undefined } : k)),
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isMaybeText = (v: unknown) => v === undefined || isText(v);
const isPoints = (v: unknown, max = MAX_POINTS) => isObject(v) && Object.values(v).every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max);
const isTime = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 8.64e15; // el máximo que admite Date
const isMaybeTime = (v: unknown) => v === undefined || isTime(v);
const isRank = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= LINK_RANK;
const isTurned = (k: Record<string, unknown>) => (k.reversed === undefined || k.reversed === true) && (k.shift === undefined || Number.isInteger(k.shift));
const isTurn = (t: unknown) => t === undefined || (isObject(t) && isText(t.who) && ['invert', 'restore', 'change'].includes(t.kind as string) && isText(t.from) && isText(t.to) && (t.rank === undefined || isRank(t.rank)) && (t.major === undefined || typeof t.major === 'boolean'));
const uniqueIds = (list: { id: string }[]) => new Set(list.map((x) => x.id)).size === list.length;

/** Valida a fondo: también lee copias de seguridad, que pueden venir de cualquier archivo. */
export function parseData(raw: string | null): AppData {
  return raw ? checkData(JSON.parse(raw)) : DEFAULT_DATA;
}

const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
export type Photos = Record<string, string>;
/** Una copia son los datos más las fotos, que en la app se guardan aparte. */
export function parseBackup(raw: string): { data: AppData; photos: Photos } {
  const parsed: unknown = JSON.parse(raw);
  if (!isObject(parsed)) throw new Error('Formato de datos no reconocido');
  const { photos = {}, ...rest } = parsed;
  if (!isObject(photos) || !Object.values(photos).every((p) => typeof p === 'string' && PHOTO.test(p))) throw new Error('Fotos no reconocidas');
  return { data: checkData(rest), photos: photos as Photos };
}

/** En la 1.4 el rango salía de la afinidad: marca los momentos que ya subieron de rango para no perder ninguno. */
function markOldRanks(data: AppData): AppData {
  const old = data.links.filter((k) => (k as Partial<Link>).base === undefined);
  if (old.length === 0) return data;
  const costs = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const ups = new Set<string>();
  for (const { id } of old) {
    let rank = 0;
    let have = 0;
    for (const l of data.log.filter((x) => x.link === id).reverse().sort((a, b) => a.at - b.at)) {
      have += l.affinity ?? 0;
      while (rank < costs.length && have >= costs[rank]) { have -= costs[rank++]; ups.add(l.id); }
    }
  }
  return { ...data, links: data.links.map((k) => ({ ...k, base: k.base ?? 1 })), log: data.log.map((l) => (ups.has(l.id) ? { ...l, up: true } : l)) };
}

function checkData(d: unknown): AppData {
  // Los datos y copias anteriores a la 1.2 no tienen actividades de una vez.
  if (isObject(d) && d.tasks === undefined) d.tasks = [];
  // Ni los anteriores a la 1.3, dificultad adaptable.
  if (isObject(d) && d.removed === undefined) d.removed = [];
  if (isObject(d) && d.adaptiveFrom === undefined && Array.isArray(d.log))
    d.adaptiveFrom = d.log.reduce((max: number, l) => (isObject(l) && isTime(l.at) ? Math.max(max, l.at + 1) : max), 0);
  // Ni los anteriores a la 1.4, Social Links.
  if (isObject(d) && d.links === undefined) d.links = [];
  if (isObject(d) && d.arcana === undefined) d.arcana = DECK;
  // Ni los anteriores a la 1.8, arcanos menores.
  if (isObject(d)) { d.minors ??= []; d.suits ??= []; d.cardPhotos ??= {}; }
  const ok =
    isObject(d) && d.version === 1 &&
    Array.isArray(d.stats) && d.stats.length >= MIN_STATS && d.stats.length <= MAX_STATS &&
    d.stats.every((s) => isObject(s) && isText(s.id) && isText(s.name) && isText(s.color) && /^#[0-9a-f]{6}$/i.test(s.color) &&
      Array.isArray(s.ranks) && (s.ranks.length === BASE_TITLES || s.ranks.length === ALL_TITLES) && s.ranks.every(isText) && isMaybeTime(s.createdAt)) &&
    isTime(d.adaptiveFrom) && isMaybeText(d.theme) && (d.profile === undefined || isProfile(d.profile)) &&
    (d.tour === undefined || (Array.isArray(d.tour) && d.tour.every(isText))) &&
    Array.isArray(d.removed) && d.removed.every((r) => isObject(r) && isText(r.id) && isTime(r.removedAt) && isMaybeTime(r.createdAt)) &&
    Array.isArray(d.activities) && d.activities.every((a) => isObject(a) && isText(a.id) && isText(a.name) && isPoints(a.points)) &&
    Array.isArray(d.tasks) && d.tasks.every((t) => isObject(t) && isText(t.id) && isText(t.name) && isPoints(t.points)) &&
    Array.isArray(d.log) && d.log.every((l) => isObject(l) && isText(l.id) && isText(l.name) && isTime(l.at) && isPoints(l.points, MAX_POINTS + 1) &&
      isMaybeText(l.bonus) && (l.finale === undefined || l.finale === 'world' || l.finale === 'universe') && (l.gathered === undefined || l.gathered === true) && isMaybeText(l.link) && isMaybeText(l.minor) && isMaybeText(l.memory) && isTurn(l.turn) && (l.up === undefined || l.up === true) &&
      (l.affinity === undefined || (Number.isInteger(l.affinity) && (l.affinity as number) >= 0 && (l.affinity as number) <= MAX_AFFINITY))) &&
    Array.isArray(d.arcana) && d.arcana.length > 0 && d.arcana.every((a) => isObject(a) && isText(a.id) && isText(a.name) &&
      typeof a.number === 'string' && typeof a.meaning === 'string' && isMaybeText(a.photo) && isMaybeText(a.reversed)) &&
    Array.isArray(d.links) && d.links.every((k) => isObject(k) && isText(k.id) && isText(k.name) && isMaybeText(k.stat) && isMaybeText(k.photo) && isTurned(k) &&
      (k.base === undefined || (Number.isInteger(k.base) && (k.base as number) >= 1 && (k.base as number) <= LINK_RANK)) &&
      isTime(k.createdAt) && (d.arcana as Arcana[]).some((a) => a.id === k.arcana)) &&
    Array.isArray(d.suits) && d.suits.every((s) => isObject(s) && isText(s.id) && isText(s.name) && isText(s.symbol) && isText(s.color) && /^#[0-9a-f]{6}$/i.test(s.color)) &&
    Array.isArray(d.minors) && d.minors.every((k) => isObject(k) && isText(k.id) && isText(k.name) && isMaybeText(k.photo) && isTime(k.createdAt) && isTurned(k) &&
      (k.past === undefined || (isObject(k.past) && isRank(k.past.rank) && isRank(k.past.base) && isMaybeText(k.past.stat))) &&
      isText(k.card) && readCard(allSuits(d as unknown as AppData), k.card)) &&
    isObject(d.cardPhotos) && Object.values(d.cardPhotos).every(isText) &&
    uniqueIds(d.links) && uniqueIds(d.arcana) && uniqueIds(d.minors) && uniqueIds(allSuits(d as unknown as AppData)) &&
    uniqueIds([...d.stats, ...d.removed]) && uniqueIds(d.activities) && uniqueIds(d.tasks) && uniqueIds(d.log);
  if (!ok) throw new Error('Formato de datos no reconocido');
  const data = d as unknown as AppData;
  // Solo cambia los nombres que siguen siendo los de fábrica.
  const stats = data.stats.map((s) => ({
    ...s,
    name: OLD_NAMES[s.id]?.[0] === s.name ? OLD_NAMES[s.id][1] : s.name,
    // Hasta la 1.4 las de fábrica solo guardaban cinco nombres.
    ranks: s.ranks.length === BASE_TITLES && HIGH_TITLES[s.id] ? [...s.ranks, ...HIGH_TITLES[s.id]] : s.ranks,
  }));
  return markOldRanks({ ...data, stats });
}
