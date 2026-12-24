import type { AppData, LogEntry, Points } from './model';
import { QUIZ } from './quiz.ts';
import { DECK, type Arcana } from './tarot.ts';

/** De dónde puede salir el arcano que te representa. */
export type Source = 'quiz' | 'birth' | 'sign' | 'favorite';
export const SOURCES: Source[] = ['quiz', 'birth', 'sign', 'favorite'];
/** Tus datos. Solo el nombre es obligatorio; `birth` es AAAA-MM-DD. */
export type Profile = {
  name: string; photo?: string; birth?: string; motto?: string; job?: string; goal?: string; likes: string[];
  favorite?: string; /** Respuestas del test, y el arcano que salió. */ quiz?: number[]; result?: string;
  /** El elegido para representarte; sin él, el primero que haya. */ main?: Source;
};
export const NAME_MAX = 40, TEXT_MAX = 120, LIKES_MAX = 10;

/** La fecha si existe de verdad y no es futura. */
export function birthDate(day: string, month: string, year: string, now = Date.now()): string | null {
  if (![day, month, year].every((x) => /^\d+$/.test(x.trim()))) return null;
  const [d, m, y] = [day, month, year].map(Number);
  const date = new Date(y, m - 1, d);
  if (y < 1900 || date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d || date.getTime() > now) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
const parts = (birth: string) => birth.split('-').map(Number) as [number, number, number];
export function age(birth: string, now: number): number {
  const [y, m, d] = parts(birth), t = new Date(now);
  return t.getFullYear() - y - (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d) ? 1 : 0);
}
export function isBirthday(birth: string, now: number): boolean {
  const [, m, d] = parts(birth), t = new Date(now);
  // Quien nació un 29 de febrero lo celebra el 28 los años que no lo hay.
  const leap = new Date(t.getFullYear(), 1, 29).getMonth() === 1;
  return t.getMonth() + 1 === m && t.getDate() === (m === 2 && d === 29 && !leap ? 28 : d);
}

const digits = (n: number) => [...String(n)].reduce((sum, c) => sum + Number(c), 0);
/** Suma de todas las cifras de la fecha, reducida hasta 22 o menos. El 22 es El Loco. */
export function birthNumber(birth: string): { sum: number; card: number } {
  const sum = digits(Number(birth.replaceAll('-', '')));
  let n = sum;
  while (n > 22) n = digits(n);
  return { sum, card: n % 22 };
}

/** Signo, primer día (mes × 100 + día) y el arcano que le da la tradición de la Golden Dawn. */
const SIGNS: [number, string, number][] = [
  [120, 'Acuario', 17], [219, 'Piscis', 18], [321, 'Aries', 4], [420, 'Tauro', 5], [521, 'Géminis', 6], [621, 'Cáncer', 7],
  [723, 'Leo', 8], [823, 'Virgo', 9], [923, 'Libra', 11], [1023, 'Escorpio', 13], [1122, 'Sagitario', 14], [1222, 'Capricornio', 15],
];
export function signOf(birth: string): { name: string; card: number } {
  const [, m, d] = parts(birth);
  const [, name, card] = SIGNS.findLast(([from]) => m * 100 + d >= from) ?? SIGNS[11];
  return { name, card };
}

/** El arcano tal como está en tu baraja; si lo borraste, el original. */
export const arcanaById = (data: AppData, id: string): Arcana | undefined => data.arcana.find((a) => a.id === id) ?? DECK.find((a) => a.id === id);
export function arcanaFrom(data: AppData, source: Source): Arcana | undefined {
  const p = data.profile;
  if (!p) return undefined;
  const id = source === 'favorite' ? p.favorite : source === 'quiz' ? p.result : p.birth && `rw${(source === 'birth' ? birthNumber(p.birth) : signOf(p.birth)).card}`;
  return id ? arcanaById(data, id) : undefined;
}
export function mainSource(data: AppData): Source | undefined {
  const main = data.profile?.main;
  return main && arcanaFrom(data, main) ? main : SOURCES.find((s) => arcanaFrom(data, s));
}

const isText = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
export function isProfile(v: unknown): v is Profile {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const p = v as Record<string, unknown>;
  const maybe = (key: string, max: number) => p[key] === undefined || isText(p[key], max);
  const birth = p.birth === undefined || (typeof p.birth === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.birth) && birthDate(...(p.birth.split('-').reverse() as [string, string, string]), Infinity) === p.birth);
  return isText(p.name, NAME_MAX) && birth && ['motto', 'job', 'goal'].every((k) => maybe(k, TEXT_MAX)) && ['photo', 'favorite', 'result'].every((k) => maybe(k, 200)) &&
    Array.isArray(p.likes) && p.likes.length <= LIKES_MAX && p.likes.every((x) => isText(x, TEXT_MAX)) &&
    (p.quiz === undefined || (Array.isArray(p.quiz) && p.quiz.length <= QUIZ.length && p.quiz.every((n) => Number.isInteger(n) && n >= 0 && n < 4))) &&
    (p.main === undefined || SOURCES.includes(p.main as Source));
}

/** «cine, café , cine» → cine y café. */
export function readLikes(text: string): string[] {
  const all = text.split(',').map((x) => x.trim()).filter(Boolean);
  return all.filter((x, i) => all.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i).slice(0, LIKES_MAX);
}

const startOf = (at: number) => { const d = new Date(at); d.setHours(0, 0, 0, 0); return d; };
const shift = (at: number, days: number) => { const d = startOf(at); d.setDate(d.getDate() + days); return d.getTime(); };
const total = (points: Points) => Object.values(points).reduce((a, b) => a + b, 0);

/** Puntos de las últimas ocho semanas, de lunes a domingo; la última es la de ahora. */
export function weeklyPoints(log: LogEntry[], now: number, weeks = 8): { from: number; value: number }[] {
  const monday = shift(now, -((new Date(now).getDay() + 6) % 7));
  return Array.from({ length: weeks }, (_, i) => {
    const from = shift(monday, (i - weeks + 1) * 7), to = shift(from, 7);
    return { from, value: log.filter((l) => l.at >= from && l.at < to).reduce((sum, l) => sum + total(l.points), 0) };
  });
}
/** Registros por día de la semana, de lunes a domingo. */
export function weekdays(log: LogEntry[]): number[] {
  const count = Array<number>(7).fill(0);
  for (const l of log) count[(new Date(l.at).getDay() + 6) % 7]++;
  return count;
}
export function pointsOf(log: LogEntry[], stat: string): number {
  return log.reduce((sum, l) => sum + (l.points[stat] ?? 0), 0);
}
/** Días seguidos con algún registro: la racha de ahora, que aguanta hasta que acabe el día, y la mejor. */
export function streaks(log: LogEntry[], now: number): { now: number; best: number } {
  const days = new Set(log.map((l) => startOf(l.at).getTime()));
  const run = (from: number) => { let n = 0; for (let at = from; days.has(at); at = shift(at, -1)) n++; return n; };
  const today = startOf(now).getTime();
  return { now: run(days.has(today) ? today : shift(today, -1)), best: Math.max(0, ...[...days].map(run)) };
}
