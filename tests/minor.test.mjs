import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as m from '../src/lib/model.ts';
import * as g from '../src/lib/game.ts';
import * as n from '../src/lib/minor.ts';

const T0 = new Date(2026, 0, 5, 12).getTime();
const luz = { id: 'luz', name: 'Luz', card: 'copas-3', createdAt: T0 };
const base = { ...m.DEFAULT_DATA, minors: [luz] };
const up = (d, i, extra = {}) => n.addRaise(d, g.raise(d, luz, { story: '', points: {}, ...extra }, `u${i}`, T0 + i).entry);
const times = (d, k, from = 0) => Array.from({ length: k }).reduce((x, _, i) => up(x, from + i), d);

test('cada registro sube un nivel, hasta el 5 y ni uno más', () => {
  assert.equal(n.minorView(base, 'luz').level, 1);
  let d = base;
  for (const level of [2, 3, 4, 5]) {
    const o = g.raise(d, luz, { story: '', points: {} }, `n${level}`, T0 + level);
    assert.deepEqual([o.minor.level, o.goals, o.entry.points, 'memory' in o.entry], [level, [], {}, false]);
    d = n.addRaise(d, o.entry);
    assert.equal(n.minorView(d, 'luz').level, level);
  }
  assert.equal(up(d, 99), d);
  assert.deepEqual(n.minorView(d, 'luz').ups.map((u) => u.level), [2, 3, 4, 5]);
});
test('puede dar puntos y guardar lo que pasó', () => {
  const o = g.raise(base, luz, { story: ' Me ayudó con la mudanza ', points: { agallas: 2 } }, 'a', T0);
  assert.equal(o.entry.points.agallas - (o.entry.bonus === 'agallas' ? 1 : 0), 2);
  assert.equal(o.entry.memory, 'Me ayudó con la mudanza');
});
test('no cuenta para las metas ni las estorba', () => {
  const ana = { id: 'ana', name: 'Ana', arcana: 'rw3', base: 9, createdAt: T0 }, leo = { ...ana, id: 'leo', arcana: 'rw4', base: 10 };
  const d = { ...base, links: [ana, ...[4, 5, 6, 7, 8].map((i) => ({ ...leo, id: `leo${i}`, arcana: `rw${i}` }))] };
  assert.deepEqual(g.raise(times(d, 3), luz, { story: '', points: {} }, 'z', T0 + 9).goals, []);
  // Con un menor sin completar, los mayores siguen llegando a su meta.
  assert.deepEqual(g.advance(d, ana, 'x', 'y', T0 + 9).goals, ['links']);
  assert.equal(g.linkView(times(d, 4), ana, T0 + 9).rank, 9);
});
test('cada carta es de una persona y salen por palo, del as al rey', () => {
  const p = (id, card) => ({ ...luz, id, card });
  const d = { ...m.DEFAULT_DATA, suits: [{ id: 'q1', name: 'Lunas', symbol: 'luna', color: '#9B7BFF' }], minors: [p('a', 'q1-1'), p('b', 'oros-10'), p('c', 'oros-2'), p('d', 'bastos-14')] };
  assert.equal(n.minorsByCard(d).map((x) => x.id).join(''), 'dcba');
  assert.equal(n.freeCards(d, 'oros').length, 12);
  assert.ok(n.freeCards(d, 'oros', 'c').includes(2) && !n.freeCards(d, 'oros', 'c').includes(10));
  assert.deepEqual([n.cardName(d, 'q1-1'), n.cardName(d, 'copas-14'), n.cardName(d, 'copas-15'), n.cardName(d, 'nada-1')], ['As de Lunas', 'Rey de Copas', 'Carta', 'Carta']);
  assert.equal(n.suitClash(d, '', ' lúnas ').id, 'q1');
  assert.equal(n.removeSuit(d, 'q1'), d);
  const free = { ...d, minors: [], cardPhotos: { 'q1-3': 'f1', 'oros-1': 'f2' } };
  assert.deepEqual([n.removeSuit(free, 'q1').suits, n.removeSuit(free, 'q1').cardPhotos], [[], { 'oros-1': 'f2' }]);
  assert.deepEqual(m.photoIds({ ...free, minors: [{ ...luz, photo: 'f3' }] }).sort(), ['f1', 'f2', 'f3']);
  assert.deepEqual(n.setCardPhoto(free, 'oros-1').cardPhotos, { 'q1-3': 'f1' });
});
test('borrar a la persona deja los puntos; reiniciar la devuelve al 1 y se puede deshacer', () => {
  const d = up(times(base, 2), 5, { story: 'Hola', points: { agallas: 1 } });
  const gone = m.removeMinor(d, 'luz');
  assert.ok(gone.minors.length === 0 && gone.log.length === 3 && gone.log.every((l) => !l.minor && !l.memory) && gone.log[0].points.agallas >= 1);
  const reset = m.resetProgress(d);
  assert.equal(n.minorView(reset, 'luz').level, 1);
  assert.equal(n.minorView(m.undoReset(reset, d), 'luz').level, 4);
  assert.ok(m.undoReset(m.removeMinor(reset, 'luz'), d).log.every((l) => !l.minor));
});
test('los datos de antes se abren igual y las copias con cartas imposibles se rechazan', () => {
  const { minors: _a, suits: _b, cardPhotos: _c, ...old } = m.DEFAULT_DATA;
  assert.deepEqual(m.parseData(JSON.stringify(old)), m.DEFAULT_DATA);
  const d = { ...times(base, 2), suits: [{ id: 'q1', name: 'Lunas', symbol: 'luna', color: '#9B7BFF' }], cardPhotos: { 'q1-3': 'f1' } };
  assert.deepEqual(m.parseData(JSON.stringify(d)), d);
  for (const bad of [{ minors: [{ ...luz, card: 'copas-15' }] }, { minors: [{ ...luz, card: 'nada-1' }] }, { minors: [luz, luz] }, { suits: [{ id: 'copas', name: 'X', symbol: 'luna', color: '#9B7BFF' }] }, { suits: [{ id: 'q', name: 'X', symbol: 'luna', color: 'rojo' }] }])
    assert.throws(() => m.parseData(JSON.stringify({ ...base, ...bad })), /Formato/, JSON.stringify(bad));
});
test('hay una ilustración para cada carta de los cuatro palos', () => {
  const code = readFileSync(new URL('../src/components/minor-card.tsx', import.meta.url), 'utf8');
  for (const s of n.SUITS) for (let i = 1; i <= 14; i++) {
    const file = `assets/tarot/${s.id}-${String(i).padStart(2, '0')}.jpg`;
    assert.ok(code.includes(`'${s.id}-${i}': require('../../${file}')`) && existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
});
test('las 56 cartas tienen su propio significado, y los palos inventados uno por número', () => {
  const d = { ...m.DEFAULT_DATA, suits: [{ id: 'q1', name: 'Lunas', symbol: 'luna', color: '#9B7BFF' }] };
  const of = (suit) => n.CARDS.map((_, i) => n.cardMeaning(d, n.cardId(suit, i + 1)));
  const all = n.SUITS.flatMap((s) => of(s.id));
  assert.ok(all.length === 56 && all.every(Boolean) && new Set(all).size === 56);
  assert.ok(of('q1').every(Boolean) && new Set(of('q1')).size === 14);
  assert.equal(n.cardMeaning(d, 'nada-1'), '');
});
