export type Points = Record<string, number>;
export type Stat = { id: string; name: string; color: string; ranks: string[] };
export type Activity = { id: string; name: string; points: Points };
/** Guarda una copia del nombre y los puntos: editar una actividad no altera el pasado. */
export type LogEntry = { id: string; at: number; name: string; points: Points };
export type AppData = { version: 1; stats: Stat[]; activities: Activity[]; log: LogEntry[] };

export const THRESHOLDS = [0, 20, 50, 100, 180];
export const MAX_RANK = THRESHOLDS.length;
export const MIN_STATS = 3; // el radar necesita al menos un triángulo
export const MAX_STATS = 8;
export const MAX_POINTS = 5;
export const COLORS = ['#3FA9F5', '#FF5A36', '#2ED3A2', '#FFC933', '#F56BD0', '#9B7BFF', '#B6E24A', '#FF9F45'];
const GENERIC_RANKS = ['Novato', 'Aprendiz', 'Competente', 'Experto', 'Maestro'];

export const DEFAULT_DATA: AppData = {
  version: 1,
  stats: [
    { id: 'conocimiento', name: 'Conocimiento', color: COLORS[0], ranks: ['Curioso', 'Aplicado', 'Instruido', 'Erudito', 'Sabio'] },
    { id: 'agallas', name: 'Agallas', color: COLORS[1], ranks: ['Prudente', 'Decidido', 'Audaz', 'Temerario', 'Indomable'] },
    { id: 'destreza', name: 'Destreza', color: COLORS[2], ranks: ['Torpe', 'Mañoso', 'Hábil', 'Virtuoso', 'Prodigioso'] },
    { id: 'amabilidad', name: 'Amabilidad', color: COLORS[3], ranks: ['Cordial', 'Atento', 'Generoso', 'Compasivo', 'Bondadoso'] },
    { id: 'encanto', name: 'Encanto', color: COLORS[4], ranks: ['Discreto', 'Simpático', 'Carismático', 'Magnético', 'Irresistible'] },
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
  log: [],
};

export function totals(log: LogEntry[]): Points {
  const out: Points = {};
  for (const entry of log)
    for (const [id, n] of Object.entries(entry.points)) out[id] = (out[id] ?? 0) + n;
  return out;
}

/** Rango de 1 a MAX_RANK. */
export function rankFor(points: number): number {
  let rank = 1;
  THRESHOLDS.forEach((min, i) => { if (points >= min) rank = i + 1; });
  return rank;
}

export function progress(points: number) {
  const rank = rankFor(points);
  if (rank === MAX_RANK) return { rank, ratio: 1, remaining: 0 };
  const from = THRESHOLDS[rank - 1];
  const to = THRESHOLDS[rank];
  return { rank, ratio: (points - from) / (to - from), remaining: to - points };
}

/** Radio del radar (0..1): el rango 1 vacío ya se ve, y el máximo toca el borde. */
export function radarValue(points: number): number {
  const { rank, ratio } = progress(points);
  return rank === MAX_RANK ? 1 : (rank + ratio) / MAX_RANK;
}

export type Gain = { stat: Stat; points: number; before: number; after: number };

export function gains(data: AppData, points: Points): Gain[] {
  const now = totals(data.log);
  return data.stats
    .filter((s) => (points[s.id] ?? 0) > 0)
    .map((stat) => {
      const have = now[stat.id] ?? 0;
      return { stat, points: points[stat.id], before: rankFor(have), after: rankFor(have + points[stat.id]) };
    });
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function addStat(data: AppData, name: string): AppData {
  if (data.stats.length >= MAX_STATS) return data;
  const color = COLORS.find((c) => !data.stats.some((s) => s.color === c)) ?? COLORS[0];
  return { ...data, stats: [...data.stats, { id: newId(), name, color, ranks: GENERIC_RANKS }] };
}

export function removeStat(data: AppData, id: string): AppData {
  if (data.stats.length <= MIN_STATS) return data;
  const strip = (points: Points) => Object.fromEntries(Object.entries(points).filter(([k]) => k !== id));
  return {
    ...data,
    stats: data.stats.filter((s) => s.id !== id),
    activities: data.activities.map((a) => ({ ...a, points: strip(a.points) })),
    log: data.log.map((l) => ({ ...l, points: strip(l.points) })),
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isPoints = (v: unknown) => isObject(v) && Object.values(v).every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX_POINTS);
const uniqueIds = (list: { id: string }[]) => new Set(list.map((x) => x.id)).size === list.length;

/** Valida a fondo: también lee copias de seguridad, que pueden venir de cualquier archivo. */
export function parseData(raw: string | null): AppData {
  if (!raw) return DEFAULT_DATA;
  const d: unknown = JSON.parse(raw);
  const ok =
    isObject(d) && d.version === 1 &&
    Array.isArray(d.stats) && d.stats.length >= MIN_STATS && d.stats.length <= MAX_STATS &&
    d.stats.every((s) => isObject(s) && isText(s.id) && isText(s.name) && isText(s.color) && /^#[0-9a-f]{6}$/i.test(s.color) &&
      Array.isArray(s.ranks) && s.ranks.length === MAX_RANK && s.ranks.every(isText)) &&
    Array.isArray(d.activities) && d.activities.every((a) => isObject(a) && isText(a.id) && isText(a.name) && isPoints(a.points)) &&
    Array.isArray(d.log) && d.log.every((l) => isObject(l) && isText(l.id) && isText(l.name) && Number.isFinite(l.at) && isPoints(l.points)) &&
    uniqueIds(d.stats) && uniqueIds(d.activities) && uniqueIds(d.log);
  if (!ok) throw new Error('Formato de datos no reconocido');
  return d as unknown as AppData;
}
