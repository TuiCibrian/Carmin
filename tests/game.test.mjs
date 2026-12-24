import test from 'node:test';
import assert from 'node:assert/strict';
import { addStat, DEFAULT_DATA, parseData, removeStat, undoReset, resetProgress } from '../src/lib/model.ts';
import * as g from '../src/lib/game.ts';

const DAY = 86_400_000;
const T0 = new Date(2026, 0, 5, 12).getTime(); // lunes a mediodía
const IDS = DEFAULT_DATA.stats.map((s) => s.id);
let n = 0;
const e = (day, points) => ({ id: `e${n++}`, at: T0 + day * DAY, name: 'x', points });
/** El historial se guarda del más nuevo al más antiguo. */
const make = (entries, extra) => ({ ...DEFAULT_DATA, log: [...entries].reverse(), ...extra });
const many = (day, id, total) => Array.from({ length: total / 5 }, () => e(day, { [id]: 5 }));
const at = (data, day) => g.play(data, T0 + day * DAY);
const stat = (game, id) => game.stats.find((s) => s.stat.id === id);
const FIXED = { adaptiveFrom: T0 + 9999 * DAY }; // sin dificultad adaptable

test('los rangos 1 a 5 cuestan lo mismo que siempre', () => {
  for (const [points, rank] of [[0, 1], [15, 1], [20, 2], [45, 2], [50, 3], [100, 4], [175, 4], [180, 5]])
    assert.equal(stat(at(make(many(0, 'agallas', points)), 0), 'agallas').rank, rank, `${points}`);
  const s = stat(at(make(many(0, 'agallas', 35)), 0), 'agallas');
  assert.deepEqual([s.ratio, s.remaining, s.adjust], [0.5, 15, 0]);
});
test('una stat al 5 espera a las demás sin revelar lo que guarda', () => {
  const s = stat(at(make(many(0, 'agallas', 400)), 0), 'agallas');
  assert.deepEqual([s.rank, s.ratio, s.remaining, s.adjust], [5, 1, 0, 0]);
});
test('al llegar todas al 5 se abre el 6 y lo guardado sube un solo nivel', () => {
  const rest = IDS.slice(1);
  const before = make([...many(0, IDS[0], 900), ...rest.flatMap((id) => many(0, id, id === 'encanto' ? 175 : 180))], FIXED);
  assert.equal(at(before, 0).unlocked, false);
  const out = g.register(before, { id: 'a', name: 'a', points: { encanto: 5 } }, 'z', T0 + 1);
  assert.equal(out.unlocked, true);
  assert.deepEqual(out.rankUps.map((r) => [r.stat.id, r.before, r.after]), [[IDS[0], 5, 6], ['encanto', 4, 5]]);
  const after = g.play({ ...before, log: [out.entry, ...before.log] }, T0 + 1);
  assert.deepEqual([after.cap, stat(after, IDS[0]).remaining], [10, 120]);
  // Deshacer el registro lo vuelve a cerrar.
  assert.equal(at(before, 1).unlocked, false);
});
test('se puede llegar al 10 y ahí se queda', () => {
  const game = at(make(IDS.flatMap((id) => many(0, id, 2000)).concat(IDS.flatMap((id) => many(1, id, 2000))), FIXED), 1);
  assert.ok(game.stats.every((s) => s.rank === 10 && s.remaining === 0 && g.titleFor(s.stat, 10)));
});
test('los rangos nuevos llevan propuesta hasta que les pones nombre', () => {
  assert.ok(DEFAULT_DATA.stats.every((x) => new Set(x.ranks).size === 10));
  const s = { ...DEFAULT_DATA.stats[0], id: 'mia', ranks: [...'12345'] };
  assert.deepEqual([g.allTitles(s).length, g.titleFor(s, 1), g.titleFor(s, 6)], [10, '1', 'Virtuoso']);
  assert.equal(g.titleFor({ ...s, ranks: [...'abcdefghij'] }, 6), 'f');
});
test('añadir una estadística no vuelve a cerrar los niveles ni baja rangos', () => {
  const d = make(IDS.flatMap((id) => many(0, id, 180)), FIXED);
  const more = at(addStat(d, { name: 'Paciencia', color: '#FFFFFF', ranks: [...'abcdefghij'] }, T0 + DAY), 2);
  assert.equal(more.unlocked, true);
  assert.deepEqual(more.stats.map((s) => s.rank), [5, 5, 5, 5, 5, 1]);
});
/** 8 semanas centradas en una estadística, con otra casi abandonada. */
const uneven = () => make(Array.from({ length: 56 }, (_, d) => [e(d, { conocimiento: 4 }), ...(d % 2 ? [e(d, { destreza: 2, amabilidad: 1 })] : []), ...(d % 9 ? [] : [e(d, { encanto: 1 })])]).flat());

test('la que más avanza se encarece y la descuidada se abarata, dentro de los límites', () => {
  const game = at(uneven(), 56);
  assert.ok(stat(game, 'encanto').adjust < 0);
  const costs = Array.from({ length: 57 }, (_, d) => { const u = uneven(); return at({ ...u, log: u.log.filter((l) => l.at <= T0 + d * DAY) }, d); }).flatMap((x) => x.stats.map((s) => s.adjust));
  assert.ok(Math.max(...costs) >= 20 && Math.max(...costs) <= 31, `${Math.max(...costs)}`);
  assert.ok(Math.min(...costs) >= -27, `${Math.min(...costs)}`);
});
test('la meta nunca se aleja: los puntos que faltan solo bajan dentro de un rango', () => {
  const all = uneven().log.toReversed();
  let last = {};
  for (let i = 0; i < all.length; i++)
    for (const now of [all[i].at, (all[i + 1]?.at ?? all[i].at + 60 * DAY) - 1]) {
      const game = g.play(make(all.slice(0, i + 1)), now);
      for (const s of game.stats) {
        const prev = last[s.stat.id];
        if (prev) assert.ok(s.rank > prev.rank || (s.rank === prev.rank && s.remaining <= prev.remaining), `${s.stat.id} ${i}`);
      }
      last = Object.fromEntries(game.stats.map((s) => [s.stat.id, s]));
    }
});
test('ningún rango sube solo al cambiar de semana', () => {
  const d = make([...uneven().log.toReversed(), e(56, { agallas: 5 }), e(56, { agallas: 5 }), e(56, { agallas: 5 }), e(56, { agallas: 4 })]);
  const ranks = (day) => at(d, day).stats.map((s) => s.rank);
  assert.deepEqual(ranks(120), ranks(56));
});
test('borrar una estadística no cambia los rangos de las demás', () => {
  const d = uneven();
  const without = at(removeStat(d, 'conocimiento', T0 + 56 * DAY), 56);
  for (const s of without.stats) assert.equal(s.rank, stat(at(d, 56), s.stat.id).rank);
});
test('actualizar desde la 1.2 conserva los rangos', () => {
  const { removed, adaptiveFrom, ...old } = uneven();
  const total = {};
  for (const l of old.log) for (const [k, v] of Object.entries(l.points)) total[k] = (total[k] ?? 0) + v;
  const rank = (p) => [0, 20, 50, 100, 180].filter((x) => p >= x).length;
  for (const s of g.play(parseData(JSON.stringify(old)), T0 + 60 * DAY).stats) assert.equal(s.rank, rank(total[s.stat.id] ?? 0), s.stat.id);
});
test('el brillo se apaga con el tiempo y vuelve con una actividad', () => {
  const d = make([e(0, { agallas: 1 })]);
  assert.deepEqual([0, 6, 8, 20, 22].map((day) => stat(at(d, day), 'agallas').glow), ['on', 'on', 'fading', 'fading', 'off']);
  assert.equal(stat(at(d, 0), 'encanto').glow, null);
  assert.equal(stat(at(make([e(0, { agallas: 1 }), e(30, { agallas: 1 })]), 30), 'agallas').glow, 'on');
});
test('la stat de la semana es la más floja y da un solo punto extra por semana', () => {
  assert.equal(at(make([e(0, { agallas: 1 })]), 1).weekly, null);
  let d = make(IDS.filter((id) => id !== 'destreza').map((id) => e(0, { [id]: 2 })));
  assert.deepEqual([at(d, 8).weekly.stat.id, at(d, 8).weekly.ready], ['destreza', true]);
  const cook = { id: 'c', name: 'Cocinar', points: { destreza: 5 } };
  const first = g.register(d, cook, 'a', T0 + 8 * DAY);
  assert.deepEqual([first.entry.points, first.entry.bonus], [{ destreza: 6 }, 'destreza']);
  assert.deepEqual(cook.points, { destreza: 5 });
  d = { ...d, log: [first.entry, ...d.log] };
  assert.doesNotThrow(() => parseData(JSON.stringify(d)));
  assert.equal(at(d, 9).weekly.ready, false);
  assert.equal(g.register(d, cook, 'b', T0 + 9 * DAY).entry.bonus, undefined);
  assert.equal(at(d, 15).weekly.ready, true);
});
test('reiniciar y deshacer devuelve la misma partida', () => {
  const d = uneven();
  assert.ok(at(resetProgress(d), 56).stats.every((s) => s.rank === 1));
  assert.deepEqual(at(undoReset(resetProgress(d), d), 56), at(d, 56));
});
test('va rápido con años de historial', () => {
  const log = Array.from({ length: 11000 }, (_, i) => e(i / 10, { [IDS[i % 5]]: 2 }));
  const start = performance.now();
  at(make(log), 1100);
  const ms = performance.now() - start;
  assert.ok(ms < 500, `${ms} ms`);
});
