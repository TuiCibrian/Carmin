import { WORLD, type Finale } from './dialogues.ts';
import { ALL_TITLES, LINK_RANK, linksByArcana, MAX_AFFINITY, ownCards, removeStat, type Activity, type AppData, type Link, type LogEntry, type Moment, type Points, type Stat } from './model.ts';
import { MINOR_LEVEL, minorView, type Minor } from './minor.ts';

/** Puntos para pasar de cada nivel al siguiente, antes de ajustar la dificultad. */
export const COSTS = [20, 30, 50, 80, 100, 120, 140, 160, 180];
export const FIRST_CAP = 5; // techo hasta que todas las estadísticas llegan a él
export const LAST_RANK = COSTS.length + 1;
const DAY = 86_400_000;
const WINDOW = 28 * DAY;
const WARM_UP = 14 * DAY; // antes de esto no hay datos para comparar
const MIN_POINTS = 20;
const GLOW_FULL = 7 * DAY;
const GLOW_OFF = 21 * DAY;

const GENERIC_HIGH = ['Virtuoso', 'Gran maestro', 'Élite', 'Leyenda', 'Mito'];

/** Los diez nombres de rango: los tuyos y, donde aún no los haya, una propuesta. */
export function allTitles(stat: Pick<Stat, 'ranks'>): string[] {
  return [...stat.ranks, ...GENERIC_HIGH].slice(0, ALL_TITLES);
}
export function titleFor(stat: Stat, rank: number): string {
  return allTitles(stat)[rank - 1];
}

export type Glow = 'on' | 'fading' | 'off';
export type StatView = {
  stat: Stat;
  rank: number;
  /** Avance hacia el siguiente rango, de 0 a 1. */
  ratio: number;
  /** Puntos que faltan; 0 si está en su techo. */
  remaining: number;
  /** Porcentaje que se suma o resta al coste del siguiente rango. */
  adjust: number;
  /** null si aún no se ha trabajado nunca. */
  glow: Glow | null;
};
export type Game = {
  stats: StatView[];
  unlocked: boolean;
  cap: number;
  /** Estadística de la semana, y si su punto extra sigue disponible. */
  weekly: { stat: Stat; ready: boolean } | null;
};

/** Lunes a las 00:00, hora local, de la semana de `at`. */
export function weekStart(at: number): number {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
function nextWeek(at: number): number {
  const d = new Date(at);
  d.setDate(d.getDate() + 7);
  return d.getTime();
}

/** Puntos de cada estadística en los 28 días anteriores a `end`. */
function recent(log: LogEntry[], end: number, inclusive: boolean): Points {
  const out: Points = {};
  for (let i = log.length - 1; i >= 0; i--) {
    const { at, points } = log[i];
    if (inclusive ? at > end : at >= end) continue;
    if (at < end - WINDOW) break;
    for (const [id, n] of Object.entries(points)) out[id] = (out[id] ?? 0) + n;
  }
  return out;
}

type Life = { id: string; createdAt?: number; removedAt?: number };
type Slot = { rank: number; have: number; cost: number };

/**
 * Recalcula la partida entera desde el historial. Nada de esto se guarda, así que
 * deshacer, borrar un registro o reiniciar siempre dejan un estado coherente.
 */
export function play(data: AppData, now: number): Game {
  const log = [...data.log].reverse().sort((a, b) => a.at - b.at);
  const lives: Life[] = [...data.stats, ...data.removed];
  const slots = new Map<string, Slot>(lives.map((s) => [s.id, { rank: 1, have: 0, cost: COSTS[0] }]));
  const alive = (at: number) => lives.filter((s) => (s.createdAt ?? 0) <= at && (s.removedAt === undefined || at < s.removedAt));
  let unlocked = false;

  /** De 0,75 (descuidada) a 1,3 (la que más avanza), según su parte de los puntos recientes. */
  const factors = (at: number, inclusive: boolean) => {
    const live = alive(at);
    const points = recent(log, at, inclusive);
    const total = live.reduce((sum, s) => sum + (points[s.id] ?? 0), 0);
    const known = at >= data.adaptiveFrom && log.length > 0 && log[0].at <= at - WARM_UP && total >= MIN_POINTS;
    return (id: string) => {
      if (!known) return 1;
      const ratio = ((points[id] ?? 0) / total) * live.length;
      return Math.round(Math.min(1.3, Math.max(0.75, Math.sqrt(ratio))) * 20) / 20;
    };
  };
  const price = (rank: number, factor: number) => (rank === LAST_RANK ? 0 : Math.round(COSTS[rank - 1] * factor));

  /** Sube los rangos que toquen. Con el techo puesto, lo que sobra se guarda hasta llenar un nivel. */
  const settle = (at: number) => {
    let factor: ((id: string) => number) | null = null;
    const climb = (cap: number) => {
      for (const [id, s] of slots) {
        while (s.rank < cap && s.have >= s.cost) {
          s.have -= s.cost;
          s.rank++;
          s.cost = price(s.rank, (factor ??= factors(at, true))(id));
        }
        if (s.rank === cap) s.have = Math.min(s.have, s.cost);
      }
    };
    climb(unlocked ? LAST_RANK : FIRST_CAP);
    if (!unlocked && alive(at).every((s) => slots.get(s.id)!.rank === FIRST_CAP)) {
      unlocked = true;
      climb(LAST_RANK);
    }
  };

  const events: { at: number; order: number; run: () => void }[] = [];
  for (const e of log)
    events.push({ at: e.at, order: 2, run: () => {
      for (const [id, n] of Object.entries(e.points)) { const s = slots.get(id); if (s) s.have += n; }
      settle(e.at);
    } });
  for (const { removedAt } of data.removed) events.push({ at: removedAt, order: 1, run: () => settle(removedAt) });
  if (log.length > 0)
    for (let w = nextWeek(weekStart(Math.max(log[0].at, data.adaptiveFrom))); w <= now; w = nextWeek(w)) {
      const at = w;
      // La revisión semanal solo abarata: la meta nunca se aleja a mitad de un rango.
      // Deja al menos un punto por ganar, para que ningún rango suba sin que lo celebres.
      events.push({ at, order: 0, run: () => {
        const f = factors(at, false);
        for (const [id, s] of slots) s.cost = Math.min(s.cost, Math.max(s.have + 1, price(s.rank, f(id))));
      } });
    }
  events.sort((a, b) => a.at - b.at || a.order - b.order).forEach((e) => e.run());

  const cap = unlocked ? LAST_RANK : FIRST_CAP;
  const stats = data.stats.map((stat): StatView => {
    const s = slots.get(stat.id)!;
    const last = log.findLast((e) => e.points[stat.id] > 0)?.at;
    const idle = last === undefined ? 0 : now - last;
    const glow = last === undefined ? null : idle < GLOW_FULL ? 'on' : idle < GLOW_OFF ? 'fading' : 'off';
    if (s.rank >= cap) return { stat, rank: s.rank, ratio: 1, remaining: 0, adjust: 0, glow };
    return { stat, rank: s.rank, ratio: s.have / s.cost, remaining: s.cost - s.have, adjust: Math.round((s.cost / COSTS[s.rank - 1] - 1) * 100), glow };
  });
  return { stats, unlocked, cap, weekly: weeklyStat(log, stats, cap, now) };
}

/** La más floja de las últimas semanas entre las que aún pueden subir. Cambia los lunes. */
function weeklyStat(log: LogEntry[], stats: StatView[], cap: number, now: number): Game['weekly'] {
  const monday = weekStart(now);
  if (log.length === 0 || log[0].at >= monday) return null;
  const given = log.find((e) => e.bonus !== undefined && e.at >= monday && e.at < nextWeek(monday));
  const chosen = given && stats.find((s) => s.stat.id === given.bonus);
  if (chosen) return { stat: chosen.stat, ready: false };
  const points = recent(log, monday, false);
  const [first] = stats.filter((s) => s.rank < cap).sort((a, b) => (points[a.stat.id] ?? 0) - (points[b.stat.id] ?? 0));
  return first ? { stat: first.stat, ready: !given } : null;
}

/** La actividad que más sube una estadística. */
export function suggestion(data: AppData, statId: string): Activity | undefined {
  return data.activities.filter((a) => a.points[statId] > 0).sort((a, b) => b.points[statId] - a.points[statId])[0];
}

/** Lo que se puede hacer juntos y cuántas estrellas da: son días de brillo, y al juntar bastantes la app pregunta. No suben el rango. */
export const MOMENTS = [
  { id: 'charla', name: 'Charla', hint: 'Una llamada o un café', affinity: 1 },
  { id: 'plan', name: 'Plan juntos', hint: 'Quedar y pasar un rato', affinity: 2 },
  { id: 'especial', name: 'Momento especial', hint: 'Algo para recordar siempre', affinity: 3 },
] as const;
// El brillo se mide en días: cada punto de afinidad da una semana y no se acumula más de un mes.
const GLOW_PER_POINT = 7 * DAY;
const GLOW_MAX = 30 * DAY;
const GLOW_FADE = 14 * DAY;

/** Estrellas para que la app pregunte si la relación avanzó, desde cada rango: cada vez más. */
const STARS = [3, 3, 4, 5, 5, 6, 7, 8, 9];

export type LinkView = {
  link: Link;
  /** Nivel base más los avances que has contado. */
  rank: number;
  glow: Glow;
  /** Días desde el último momento; null si aún no hay ninguno. */
  idle: number | null;
  /** Avances, del más antiguo al más nuevo. */
  ups: { rank: number; entry: LogEntry }[];
  /** Estrellas de los momentos desde el último avance. Con cada rango vuelven a empezar. */
  stars: number;
  /** Ya hay bastantes para preguntar si la relación avanzó. */
  ready: boolean;
};

export function linkView(data: AppData, link: Link, now: number): LinkView {
  const moments = data.log.filter((l) => l.link === link.id).reverse().sort((a, b) => a.at - b.at);
  const at = (n: number) => Math.min(LINK_RANK, Math.max(1, link.base + (link.shift ?? 0) + n));
  const ups = moments.filter((l) => l.up).map((entry, i) => ({ rank: at(i + 1), entry }));
  let until = link.createdAt + GLOW_PER_POINT;
  // Lo de antes de cambiar de carta es historia: el brillo empieza de nuevo.
  for (const { at: day, affinity = 0 } of moments) if (day >= link.createdAt) until = Math.min(day + GLOW_MAX, Math.max(until, day) + affinity * GLOW_PER_POINT);
  const last = moments.at(-1)?.at;
  const rank = at(ups.length);
  const enough = STARS[rank - 1] ?? 0;
  const since = moments.slice(moments.findLastIndex((l) => l.up) + 1).reduce((sum, l) => sum + (l.affinity ?? 0), 0);
  return {
    link, ups, rank,
    stars: Math.min(enough, since),
    ready: rank < LINK_RANK && since >= enough,
    glow: now < until ? 'on' : now < until + GLOW_FADE ? 'fading' : 'off',
    idle: last === undefined ? null : Math.max(0, Math.floor((now - last) / DAY)),
  };
}

/** Un momento de la lista o, con sus propios puntos, uno inventado para esta vez. */
export type LinkEvent = { name: string; affinity: number; points?: Points };
export type LinkGain = { link: Link; affinity: number; before: number; after: number };
/** Registra un momento con alguien: da brillo y, si tiene estadística, un punto. Un evento personalizado trae los suyos. */
export function meet(data: AppData, link: Link, moment: LinkEvent, id: string, at = Date.now()): Outcome {
  const { rank } = linkView(data, link, at);
  // «Cena con Ana» no debe quedar como «Cena con Ana con Ana».
  const named = ` ${moment.name.toLowerCase()} `.includes(` ${link.name.toLowerCase()} `);
  const item = { id, name: named ? moment.name : `${moment.name} con ${link.name}`, points: moment.points ?? (link.stat ? { [link.stat]: 1 } : {}) };
  return { ...register(data, item, id, at, { link: link.id, affinity: moment.affinity }), link: { link, affinity: moment.affinity, before: rank, after: rank } };
}

/** Lo único que sube de rango a un Social Link: contar qué hizo avanzar la relación. */
export function advance(data: AppData, link: Link, story: string, id: string, at = Date.now()): Outcome {
  const { rank } = linkView(data, link, at);
  const entry: LogEntry = { id, at, name: `Avance con ${link.name}`, points: {}, link: link.id, affinity: MAX_AFFINITY, memory: story.trim(), up: true };
  const gain = { link, affinity: MAX_AFFINITY, before: rank, after: Math.min(LINK_RANK, rank + 1) };
  const goals = goalsOf({ ...data, log: [entry, ...data.log] }, [], gain, at);
  if (goals.includes('links')) entry.gathered = true;
  if (goals.includes('all')) entry.finale = finaleOf(data);
  return { entry, gains: [], rankUps: [], unlocked: false, cap: play(data, at).cap, goals, link: gain };
}

export type Gain = { stat: Stat; points: number };
export type RankUp = { stat: Stat; before: number; after: number };
/** Metas que abarcan varias cosas a la vez: todas las estadísticas, todos los Social Links o las dos. */
export type Goal = 'stats' | 'links' | 'all';
export type Outcome = { entry: LogEntry; gains: Gain[]; rankUps: RankUp[]; unlocked: boolean; /** Techo que había antes de registrar. */ cap: number; goals: Goal[]; link?: LinkGain; minor?: MinorGain };

/** Con todo al máximo: El Mundo es para ti si nadie lo tiene; si ya tiene dueño, El Universo. */
const finaleOf = (data: AppData): Finale => (data.links.some((k) => k.arcana === WORLD) || ownCards(data).includes('world') ? 'universe' : 'world');

/** Cuántas cartas reúnen las metas de los Social Links. La app no lo cuenta en ningún sitio. */
const GATHERING = 6;
/** Las cartas que salen en esas metas: unas cuantas al azar entre las completas, en el orden de la baraja. */
export function gathering(data: AppData, random = Math.random): Link[] {
  const full = linksByArcana(data).filter((k) => linkView(data, k, 0).rank === LINK_RANK);
  const chosen = new Set(full.map((k) => ({ k, at: random() })).sort((a, b) => a.at - b.at).slice(0, GATHERING).map((x) => x.k));
  return full.filter((k) => chosen.has(k));
}

/** Qué metas acaba de completar un registro. Las de los Social Links, una sola vez cada una. */
function goalsOf(data: AppData, rankUps: RankUp[], link: LinkGain | undefined, at: number): Goal[] {
  const statTop = rankUps.some((r) => r.after === LAST_RANK);
  const linkTop = !!link && link.before < LINK_RANK && link.after === LINK_RANK;
  if (!statTop && !linkTop) return [];
  const stats = play(data, at).stats.every((s) => s.rank === LAST_RANK);
  const links = data.links.length >= GATHERING && data.links.every((k) => linkView(data, k, at).rank === LINK_RANK);
  return [...(statTop && stats ? ['stats' as const] : []), ...(linkTop && links && !data.log.some((l) => l.gathered) ? ['links' as const] : []), ...(stats && links && !data.log.some((l) => l.finale) ? ['all' as const] : [])];
}

export type MinorGain = { minor: Minor; /** Nivel al que llega. */ level: number };
/** Sube un nivel a alguien con arcano menor. Puede llevar puntos de estadísticas y lo que pasó. */
export function raise(data: AppData, minor: Minor, { story, points }: { story: string; points: Points }, id: string, at = Date.now()): Outcome {
  const { level } = minorView(data, minor.id);
  const memory = story.trim();
  return {
    ...register(data, { id, name: `Avance con ${minor.name}`, points }, id, at, { minor: minor.id, ...(memory && { memory }) }),
    minor: { minor, level: Math.min(MINOR_LEVEL, level + 1) },
  };
}

/** Prepara el registro de algo recién hecho, con el punto extra de la semana si toca, y qué provoca. */
export function register(data: AppData, item: Activity, id: string, at = Date.now(), moment?: Partial<Moment> & Pick<LogEntry, 'minor'>): Outcome {
  const before = play(data, at);
  const { weekly } = before;
  const entry: LogEntry = { id, at, name: item.name, points: item.points, ...moment };
  if (weekly?.ready && item.points[weekly.stat.id] > 0) {
    entry.points = { ...item.points, [weekly.stat.id]: item.points[weekly.stat.id] + 1 };
    entry.bonus = weekly.stat.id;
  }
  const next = { ...data, log: [entry, ...data.log] };
  const after = play(next, at);
  const rankUps = after.stats
    .map((s, i) => ({ stat: s.stat, before: before.stats[i].rank, after: s.rank }))
    .filter((r) => r.after > r.before);
  const goals = goalsOf(next, rankUps, undefined, at);
  if (goals.includes('all')) entry.finale = finaleOf(data);
  return {
    entry,
    gains: data.stats.filter((s) => entry.points[s.id] > 0).map((stat) => ({ stat, points: entry.points[stat.id] })),
    rankUps,
    unlocked: after.unlocked && !before.unlocked,
    cap: before.cap,
    goals,
  };
}

/** Borrar la única estadística que faltaba también abre los niveles extra: lo que hay que celebrar, o null. */
export function dropStat(data: AppData, id: string, at = Date.now()): { next: AppData; outcome: Outcome | null } {
  const next = removeStat(data, id, at);
  const before = play(data, at), after = play(next, at);
  if (before.unlocked || !after.unlocked) return { next, outcome: null };
  const rankUps = after.stats.map((s) => ({ stat: s.stat, before: before.stats.find((b) => b.stat.id === s.stat.id)!.rank, after: s.rank })).filter((x) => x.after > x.before);
  return { next, outcome: { entry: { id: `sin-${id}`, at, name: '', points: {} }, gains: [], rankUps, unlocked: true, cap: before.cap, goals: [] } };
}

/** Repaso del camino recorrido, para la pantalla de desbloqueo. */
export function recap(log: LogEntry[]): { days: number; count: number; favorite: string } {
  const times = log.map((e) => e.at);
  const counts = new Map<string, number>();
  for (const e of log) counts.set(e.name, (counts.get(e.name) ?? 0) + 1);
  const [favorite = ''] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
  const days = log.length ? Math.floor((Math.max(...times) - Math.min(...times)) / DAY) + 1 : 0;
  return { days, count: log.length, favorite };
}
