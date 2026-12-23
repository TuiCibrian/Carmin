import { DECK, type Arcana } from './tarot.ts';

export type Points = Record<string, number>;
export type Stat = { id: string; name: string; color: string; ranks: string[]; createdAt?: number };
export type Activity = { id: string; name: string; points: Points };
/** Tarea de una vez: al completarla pasa al historial y deja de estar pendiente. */
export type Task = Activity;
/** Guarda una copia del nombre y los puntos: editar una actividad no altera el pasado. */
export type LogEntry = { id: string; at: number; name: string; points: Points; /** Estadística que recibió el punto extra de la semana. */ bonus?: string } & Partial<Moment>;
/** Lo que un registro aporta a un Social Link. */
export type Moment = { link: string; affinity: number; /** Recuerdo de la subida de rango. */ memory: string };
/** Una persona o un grupo. Su rango no se guarda: sale de los momentos del historial. */
export type Link = { id: string; name: string; arcana: string; /** Estadística que sube al verse. */ stat?: string; photo?: string; createdAt: number };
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
  /** La dificultad solo se adapta desde aquí: lo ganado antes de la 1.3 conserva su rango. */
  adaptiveFrom: number;
};

const RANK_TITLES = 5; // los títulos de los rangos 6 a 10 están en game.ts
export const MIN_STATS = 3; // la estrella necesita al menos tres puntas
export const MAX_STATS = 8;
export const MAX_POINTS = 5;
export const MAX_AFFINITY = 3;
export const COLORS = ['#3FA9F5', '#FF5A36', '#2ED3A2', '#FFC933', '#F56BD0', '#9B7BFF', '#B6E24A', '#FF9F45'];
const GENERIC_RANKS = ['Novato', 'Aprendiz', 'Competente', 'Experto', 'Maestro'];

/** Nombres por defecto hasta la 1.1; los id no cambian porque el historial los usa. */
const OLD_NAMES: Record<string, [string, string]> = { agallas: ['Agallas', 'Valor'], encanto: ['Encanto', 'Carisma'] };

export const DEFAULT_DATA: AppData = {
  version: 1,
  stats: [
    { id: 'conocimiento', name: 'Conocimiento', color: COLORS[0], ranks: ['Curioso', 'Aplicado', 'Instruido', 'Erudito', 'Sabio'] },
    { id: 'agallas', name: 'Valor', color: COLORS[1], ranks: ['Prudente', 'Decidido', 'Audaz', 'Temerario', 'Indomable'] },
    { id: 'destreza', name: 'Destreza', color: COLORS[2], ranks: ['Torpe', 'Mañoso', 'Hábil', 'Virtuoso', 'Prodigioso'] },
    { id: 'amabilidad', name: 'Amabilidad', color: COLORS[3], ranks: ['Cordial', 'Atento', 'Generoso', 'Compasivo', 'Bondadoso'] },
    { id: 'encanto', name: 'Carisma', color: COLORS[4], ranks: ['Discreto', 'Simpático', 'Carismático', 'Magnético', 'Irresistible'] },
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
  adaptiveFrom: 0,
};

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** El registro reutiliza el id de la tarea: un doble toque no puede sumar los puntos dos veces. */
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
/** Cada persona cuenta una vez al día: importa verse, no acumular mensajes. */
export function metToday(data: AppData, linkId: string, at: number): boolean {
  return data.log.some((l) => l.link === linkId && sameDay(l.at, at));
}
export function addMoment(data: AppData, entry: LogEntry): AppData {
  return entry.link && metToday(data, entry.link, entry.at) ? data : { ...data, log: [entry, ...data.log] };
}
export function setMemory(data: AppData, entryId: string, memory: string): AppData {
  return { ...data, log: data.log.map((l) => (l.id === entryId ? { ...l, memory: memory.trim() || undefined } : l)) };
}
const forget = ({ link: _link, affinity: _affinity, memory: _memory, ...rest }: LogEntry): LogEntry => rest;
/** Quita a la persona y sus recuerdos. Los puntos ganados juntos se quedan. */
export function removeLink(data: AppData, id: string): AppData {
  return { ...data, links: data.links.filter((k) => k.id !== id), log: data.log.map((l) => (l.link === id ? forget(l) : l)) };
}
/** Un arcano en uso no se puede borrar, y siempre queda al menos uno. */
export function removeArcana(data: AppData, id: string): AppData {
  if (data.arcana.length <= 1 || data.links.some((k) => k.arcana === id)) return data;
  return { ...data, arcana: data.arcana.filter((a) => a.id !== id) };
}
/** Devuelve a la baraja los arcanos originales borrados, sin tocar los que hayas editado. */
export function restoreDeck(data: AppData): AppData {
  const own = data.arcana.filter((a) => !DECK.some((o) => o.id === a.id));
  return { ...data, arcana: [...DECK.map((o) => data.arcana.find((a) => a.id === o.id) ?? o), ...own] };
}
/** Identificadores de todas las fotos en uso. */
export function photoIds(data: AppData): string[] {
  return [...data.links, ...data.arcana].flatMap((x) => (x.photo ? [x.photo] : []));
}

export function resetProgress(data: AppData): AppData {
  return { ...data, log: [], removed: [], adaptiveFrom: 0 };
}

/** Deshace un reinicio sin perder ni duplicar lo registrado después. */
export function undoReset(data: AppData, previous: AppData): AppData {
  const merge = <T extends { id: string }>(now: T[], old: T[]) => [...now, ...old.filter((o) => !now.some((n) => n.id === o.id))];
  return {
    ...data,
    log: merge(data.log, previous.log).map((l) => (l.link && !data.links.some((k) => k.id === l.link) ? forget(l) : l)),
    removed: merge(data.removed, previous.removed),
    adaptiveFrom: previous.adaptiveFrom,
  };
}

export function addStat(data: AppData, name: string, createdAt = Date.now()): AppData {
  if (data.stats.length >= MAX_STATS) return data;
  const color = COLORS.find((c) => !data.stats.some((s) => s.color === c)) ?? COLORS[0];
  return { ...data, stats: [...data.stats, { id: newId(), name, color, ranks: GENERIC_RANKS, createdAt }] };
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

function checkData(d: unknown): AppData {
  // Los datos y copias anteriores a la 1.2 no tienen tareas.
  if (isObject(d) && d.tasks === undefined) d.tasks = [];
  // Ni los anteriores a la 1.3, dificultad adaptable.
  if (isObject(d) && d.removed === undefined) d.removed = [];
  if (isObject(d) && d.adaptiveFrom === undefined && Array.isArray(d.log))
    d.adaptiveFrom = d.log.reduce((max: number, l) => (isObject(l) && isTime(l.at) ? Math.max(max, l.at + 1) : max), 0);
  // Ni los anteriores a la 1.4, Social Links.
  if (isObject(d) && d.links === undefined) d.links = [];
  if (isObject(d) && d.arcana === undefined) d.arcana = DECK;
  const ok =
    isObject(d) && d.version === 1 &&
    Array.isArray(d.stats) && d.stats.length >= MIN_STATS && d.stats.length <= MAX_STATS &&
    d.stats.every((s) => isObject(s) && isText(s.id) && isText(s.name) && isText(s.color) && /^#[0-9a-f]{6}$/i.test(s.color) &&
      Array.isArray(s.ranks) && s.ranks.length === RANK_TITLES && s.ranks.every(isText) && isMaybeTime(s.createdAt)) &&
    isTime(d.adaptiveFrom) &&
    Array.isArray(d.removed) && d.removed.every((r) => isObject(r) && isText(r.id) && isTime(r.removedAt) && isMaybeTime(r.createdAt)) &&
    Array.isArray(d.activities) && d.activities.every((a) => isObject(a) && isText(a.id) && isText(a.name) && isPoints(a.points)) &&
    Array.isArray(d.tasks) && d.tasks.every((t) => isObject(t) && isText(t.id) && isText(t.name) && isPoints(t.points)) &&
    Array.isArray(d.log) && d.log.every((l) => isObject(l) && isText(l.id) && isText(l.name) && isTime(l.at) && isPoints(l.points, MAX_POINTS + 1) &&
      isMaybeText(l.bonus) && isMaybeText(l.link) && isMaybeText(l.memory) &&
      (l.affinity === undefined || (Number.isInteger(l.affinity) && (l.affinity as number) >= 0 && (l.affinity as number) <= MAX_AFFINITY))) &&
    Array.isArray(d.arcana) && d.arcana.length > 0 && d.arcana.every((a) => isObject(a) && isText(a.id) && isText(a.name) &&
      typeof a.number === 'string' && typeof a.meaning === 'string' && isMaybeText(a.photo)) &&
    Array.isArray(d.links) && d.links.every((k) => isObject(k) && isText(k.id) && isText(k.name) && isMaybeText(k.stat) && isMaybeText(k.photo) &&
      isTime(k.createdAt) && (d.arcana as Arcana[]).some((a) => a.id === k.arcana)) &&
    uniqueIds(d.links) && uniqueIds(d.arcana) &&
    uniqueIds([...d.stats, ...d.removed]) && uniqueIds(d.activities) && uniqueIds(d.tasks) && uniqueIds(d.log);
  if (!ok) throw new Error('Formato de datos no reconocido');
  const data = d as unknown as AppData;
  // Solo cambia los nombres que siguen siendo los de fábrica.
  const stats = data.stats.map((s) => (OLD_NAMES[s.id]?.[0] === s.name ? { ...s, name: OLD_NAMES[s.id][1] } : s));
  return { ...data, stats };
}
