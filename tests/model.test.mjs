import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/lib/model.ts';

const entry = (points) => ({ id: m.newId(), at: 0, name: 'x', points });

test('los rangos cambian justo en el umbral', () => {
  assert.deepEqual([0, 19, 20, 49, 50, 100, 179, 180, 999].map(m.rankFor), [1, 1, 2, 2, 3, 4, 4, 5, 5]);
});
test('progreso y radar', () => {
  assert.deepEqual(m.progress(35), { rank: 2, ratio: 0.5, remaining: 15 });
  assert.deepEqual(m.progress(500), { rank: 5, ratio: 1, remaining: 0 });
  assert.equal(m.radarValue(0), 0.2);
  assert.equal(m.radarValue(180), 1);
});
test('detecta la subida de rango', () => {
  const data = { ...m.DEFAULT_DATA, log: [entry({ agallas: 19 })] };
  const [g] = m.gains(data, { agallas: 2 });
  assert.deepEqual([g.before, g.after, g.points], [1, 2, 2]);
});
test('borrar una estadística limpia sus puntos y respeta el mínimo', () => {
  let d = { ...m.DEFAULT_DATA, log: [entry({ agallas: 2, encanto: 1 })] };
  d = m.removeStat(d, 'agallas');
  assert.deepEqual(m.totals(d.log), { encanto: 1 });
  assert.ok(d.activities.every((a) => !('agallas' in a.points)));
  d = m.removeStat(m.removeStat(d, 'encanto'), 'destreza');
  assert.equal(d.stats.length, m.MIN_STATS);
});
test('añadir respeta el máximo y no repite color', () => {
  let d = m.DEFAULT_DATA;
  for (let i = 0; i < 6; i++) d = m.addStat(d, `n${i}`);
  assert.equal(d.stats.length, m.MAX_STATS);
  assert.equal(new Set(d.stats.map((s) => s.color)).size, m.MAX_STATS);
});
test('los datos sobreviven a guardar y cargar; los inválidos fallan', () => {
  assert.deepEqual(m.parseData(JSON.stringify(m.DEFAULT_DATA)), m.DEFAULT_DATA);
  assert.equal(m.parseData(null), m.DEFAULT_DATA);
  assert.throws(() => m.parseData('{"version":9}'));
});
test('rechaza copias de seguridad dañadas', () => {
  const broken = (fn) => { const d = structuredClone(m.DEFAULT_DATA); d.log = [entry({ agallas: 2 })]; fn(d); return JSON.stringify(d); };
  assert.doesNotThrow(() => m.parseData(broken(() => {})));
  for (const fn of [
    (d) => { d.stats = d.stats.slice(0, 2); }, (d) => { d.stats[0].ranks.pop(); }, (d) => { d.stats[1].id = d.stats[0].id; },
    (d) => { d.stats[0].color = 'red'; }, (d) => { d.log[0].points.agallas = '9'; }, (d) => { d.log[0].points.agallas = -1; },
    (d) => { d.log[0].at = null; }, (d) => { d.activities[0].name = ''; }, (d) => { delete d.log; },
  ]) assert.throws(() => m.parseData(broken(fn)), undefined, fn.toString());
  assert.throws(() => m.parseData('no es json'));
  assert.throws(() => m.parseData('null'));
});
