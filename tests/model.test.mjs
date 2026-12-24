import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/lib/model.ts';
import { fitLines } from '../src/lib/fit.ts';
import { isTooDark, PALETTE, readColor } from '../src/lib/colors.ts';

const entry = (points) => ({ id: m.newId(), at: 0, name: 'x', points });

test('añadir respeta el máximo y no repite color', () => {
  let d = m.DEFAULT_DATA;
  for (let i = 0; i < 6; i++) d = m.addStat(d, { name: `n${i}`, color: m.freeColor(d), ranks: m.GENERIC_RANKS });
  assert.equal(d.stats.length, m.MAX_STATS);
  assert.equal(new Set(d.stats.map((s) => s.color)).size, m.MAX_STATS);
});
test('editar cinco nombres de rango conserva los otros cinco', () => {
  const ten = [...'abcdefghij'];
  let d = m.editStat(m.DEFAULT_DATA, 'agallas', { name: 'Valor', color: '#ABCDEF', ranks: ten });
  assert.deepEqual(m.parseData(JSON.stringify(d)).stats[1].ranks, ten);
  d = m.editStat(d, 'agallas', { name: 'V', color: '#ABCDEF', ranks: [...'12345'] });
  assert.deepEqual([d.stats[1].name, d.stats[1].ranks.join('')], ['V', '12345fghij']);
});
test('las de fábrica completan sus diez nombres al actualizar; las creadas siguen con cinco', () => {
  const old = structuredClone(m.DEFAULT_DATA);
  old.stats[0].ranks = [...'12345'];
  old.stats.push({ id: 'mia', name: 'Mía', color: '#FFFFFF', ranks: [...'abcde'] });
  const d = m.parseData(JSON.stringify(old));
  assert.deepEqual([d.stats[0].ranks.slice(0, 6).join(), d.stats[0].ranks.length, d.stats[5].ranks.length], ['1,2,3,4,5,Lúcido', 10, 5]);
});
test('los nombres largos se encogen o se parten antes de recortarse', () => {
  assert.deepEqual(fitLines('Valor', 80, 15, 10), { lines: ['Valor'], size: 15 });
  assert.deepEqual(fitLines('Autodisciplina', 80, 15, 10).lines, ['Autodisciplina']);
  assert.deepEqual(fitLines('Inteligencia emocional', 80, 15, 10).lines, ['Inteligencia', 'emocional']);
  assert.deepEqual(fitLines('Autoconocimiento', 60, 15, 10).lines, ['Autocono-', 'cimiento']);
  const cut = fitLines('W'.repeat(40), 80, 15, 10);
  assert.ok(cut.lines[0].endsWith('…') && cut.size === 10);
});
test('lee colores escritos a mano', () => {
  assert.deepEqual(['#3fa9f5', '3FA9F5', ' #fa0 ', 'rojo', '#12', ''].map(readColor), ['#3FA9F5', '#3FA9F5', '#FFAA00', null, null, null]);
  assert.equal(new Set(PALETTE).size, PALETTE.length);
  assert.ok(PALETTE.every((c) => readColor(c) === c) && isTooDark('#101010') && !m.COLORS.some(isTooDark));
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
    (d) => { d.log[0].at = null; }, (d) => { d.activities[0].name = ''; }, (d) => { delete d.log; }, (d) => { d.log[0].at = 1e18; }, (d) => { d.adaptiveFrom = 'x'; }, (d) => { d.removed = [{ id: 'agallas', removedAt: 1 }]; }, (d) => { d.tasks = 'x'; }, (d) => { d.tasks = [{ id: 't', name: 'x', points: { agallas: 9 } }]; },
  ]) assert.throws(() => m.parseData(broken(fn)), undefined, fn.toString());
  assert.throws(() => m.parseData('no es json'));
  assert.throws(() => m.parseData('null'));
});
test('borrar una estadística respeta el mínimo y deja rastro para el historial', () => {
  let d = { ...m.DEFAULT_DATA, tasks: [{ id: 't', name: 'x', points: { agallas: 3 } }] };
  d = m.removeStat(d, 'agallas', 7);
  assert.ok([...d.activities, ...d.tasks].every((a) => !('agallas' in a.points)));
  assert.deepEqual(d.removed, [{ id: 'agallas', createdAt: undefined, removedAt: 7 }]);
  d = m.removeStat(m.removeStat(d, 'encanto'), 'destreza');
  assert.equal(d.stats.length, m.MIN_STATS);
  assert.doesNotThrow(() => m.parseData(JSON.stringify(d)));
});
test('una actividad de una vez se registra una sola vez y se puede deshacer', () => {
  const task = { id: 't1', name: 'Renovar el DNI', points: { agallas: 3 } };
  const start = { ...m.DEFAULT_DATA, tasks: [task], log: [entry({ agallas: 1 })] };
  const done = { id: 't1', at: 5, name: task.name, points: task.points };
  const d = m.completeTask(m.completeTask(start, done), { ...done, at: 6 });
  assert.deepEqual([d.tasks.length, d.log.length, d.log[0].at], [0, 2, 5]);
  assert.deepEqual(m.parseData(JSON.stringify(d)), d);
  assert.deepEqual(m.undoTask(d, task), start);
});
test('reiniciar solo borra el progreso y se puede deshacer sin duplicar', () => {
  const old = entry({ agallas: 4 }), later = entry({ encanto: 1 });
  const start = { ...m.DEFAULT_DATA, tasks: [{ id: 't', name: 'x', points: { encanto: 1 } }], log: [old], adaptiveFrom: 9 };
  const d = m.resetProgress(start);
  assert.deepEqual(d, { ...start, log: [], adaptiveFrom: 0 });
  assert.deepEqual(m.undoReset({ ...d, log: [later] }, start).log, [later, old]);
  assert.deepEqual(m.undoReset(start, start), start);
});
test('lee datos anteriores: sin actividades de una vez, sin dificultad adaptable y con los nombres antiguos', () => {
  const { tasks, removed, adaptiveFrom, ...old } = structuredClone(m.DEFAULT_DATA);
  old.stats[1].name = 'Agallas';
  old.stats[4].name = 'Mi encanto';
  old.log = [{ ...entry({ agallas: 4 }), at: 500 }];
  const d = m.parseData(JSON.stringify(old));
  assert.deepEqual([d.tasks, d.removed, d.adaptiveFrom], [[], [], 501]);
  assert.deepEqual(d.stats.map((s) => s.name), ['Conocimiento', 'Valor', 'Destreza', 'Amabilidad', 'Mi encanto']);
});
