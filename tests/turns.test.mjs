import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/lib/model.ts';
import * as g from '../src/lib/game.ts';
import * as n from '../src/lib/minor.ts';
import * as t from '../src/lib/turns.ts';

const T0 = new Date(2026, 0, 5, 12).getTime(), DAY = 864e5;
const ana = { id: 'ana', name: 'Ana', arcana: 'rw7', base: 3, stat: 'agallas', createdAt: T0 };
const luz = { id: 'luz', name: 'Luz', card: 'copas-3', createdAt: T0 };
const base = { ...m.DEFAULT_DATA, links: [ana], minors: [luz] };
let id = 0;
const grow = (d, who, k) => { for (let i = 0; i < k; i++) { const link = d.links.find((x) => x.id === who); d = link ? { ...d, log: [g.advance(d, link, 'x', `e${++id}`, T0 + ++id).entry, ...d.log] } : n.addRaise(d, g.raise(d, d.minors.find((x) => x.id === who), { story: '', points: {} }, `e${++id}`, T0 + ++id).entry); } return d; };
const change = (d, who, to) => t.changeCard(d, who, to, `e${++id}`, T0 + ++id);
const rank = (d, who) => { const k = d.links.find((x) => x.id === who); return k ? g.linkView(d, k, T0).rank : n.minorView(d, who).level; };
const ok = (d) => assert.deepEqual(m.parseData(JSON.stringify(d)), JSON.parse(JSON.stringify(d)));

test('invertir solo cambia la carta y su significado, y se puede enderezar', () => {
  const a = t.flipCard(base, 'ana', ' Discutimos ', 'a', T0), k = a.next.links[0];
  assert.deepEqual([k.reversed, a.entry.turn.kind, a.entry.memory, rank(a.next, 'ana')], [true, 'invert', 'Discutimos', 3]);
  assert.deepEqual(g.linkView(a.next, k, T0 + DAY), { ...g.linkView(base, ana, T0 + DAY), link: k });
  assert.equal(m.metToday(a.next, 'ana', T0), false); // no gasta el momento del día
  assert.notEqual(t.sideMeaning(base, a.to, true), t.sideMeaning(base, a.to));
  const b = t.flipCard(a.next, 'ana', '', 'b', T0 + 1);
  assert.deepEqual([b.entry.turn.kind, b.next.links[0].reversed], ['restore', undefined]);
  assert.equal(t.flipCard(base, 'luz', '', 'c', T0).next.minors[0].reversed, true);
  ok(a.next); ok(b.next);
});
test('de mayor a menor va a escala, y al volver recupera su rango', () => {
  for (const [from, to] of [[1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [6, 3], [7, 4], [8, 4], [9, 5], [10, 5]]) {
    // Da igual si el rango viene del nivel base o de los avances.
    for (const start of [{ ...base, links: [{ ...ana, base: from }] }, grow({ ...base, links: [{ ...ana, base: 1 }] }, 'ana', from - 1)]) {
      const down = change(start, 'ana', { card: 'oros-1' });
      assert.deepEqual([rank(down.next, 'ana'), down.fromRank, down.toRank, down.next.links.length], [to, `Rango ${from}`, `Nivel ${to}`, 0]);
      const up = change(down.next, 'ana', { arcana: 'rw17' });
      assert.deepEqual([rank(up.next, 'ana'), up.next.links[0].stat, up.next.minors.length], [from, 'agallas', 1]);
      if (from < 10) assert.equal(rank(grow(up.next, 'ana', 1), 'ana'), from + 1);
      ok(down.next); ok(up.next);
    }
  }
});
test('de menor a mayor pasa tal cual y puede ir y volver muchas veces', () => {
  for (let k = 0; k < 5; k++) assert.equal(rank(change(grow(base, 'luz', k), 'luz', { arcana: 'rw1' }).next, 'luz'), k + 1);
  // Si como menor creció más que antes, se queda con lo mejor.
  let d = change({ ...base, links: [{ ...ana, base: 3 }] }, 'ana', { card: 'oros-1' }).next;
  d = change(grow(d, 'ana', 3), 'ana', { arcana: 'rw7' }).next;
  assert.equal(rank(d, 'ana'), 5);
  d = grow(d, 'ana', 2); assert.equal(rank(d, 'ana'), 7);
  d = change(d, 'ana', { card: 'oros-2' }).next; assert.equal(rank(d, 'ana'), 4);
  d = grow(d, 'ana', 1); assert.equal(rank(d, 'ana'), 5);
  d = change(d, 'ana', { arcana: 'rw0' }).next; assert.equal(rank(d, 'ana'), 7);
  assert.deepEqual(t.storyOf(d, 'ana').map((s) => s.title), ['Nuevo arcano', 'Nivel 3', 'Nivel 4', 'Nivel 5', 'Nuevo arcano', 'Rango 6', 'Rango 7', 'Nuevo arcano', 'Nivel 5', 'Nuevo arcano']);
  ok(d);
});
test('la carta nueva sale derecha, brilla y deja libre la anterior', () => {
  const inv = t.flipCard(base, 'ana', '', 'i', T0).next;
  const same = change(inv, 'ana', { arcana: 'rw17' });
  assert.deepEqual([same.next.links[0].reversed, same.entry.name, rank(same.next, 'ana')], [undefined, 'Ana: El Carro → La Estrella', 3]);
  assert.ok(t.freeSides(same.next, 'luz').major.some((s) => s.arcana === 'rw7') && !t.freeSides(same.next, 'luz').major.some((s) => s.arcana === 'rw17'));
  assert.ok(!t.freeSides(base, 'ana').minor.copas.some((s) => s.card === 'copas-3') && !t.freeSides(base, 'ana').major.some((s) => s.arcana === 'rw7'));
  const at = T0 + 90 * DAY, back = t.changeCard(t.changeCard(grow(base, 'ana', 2), 'ana', { card: 'oros-1' }, 'x', at).next, 'ana', { arcana: 'rw7' }, 'y', at + 1).next;
  assert.equal(g.linkView(back, back.links[0], at + DAY).glow, 'on');
});
test('borrar, reiniciar y deshacer respetan los cambios de carta', () => {
  const d = change(grow({ ...base, links: [{ ...ana, base: 2 }] }, 'ana', 6), 'ana', { card: 'oros-1' }).next;
  assert.equal(rank(d, 'ana'), 4);
  assert.ok(m.removeMinor(d, 'ana').log.every((l) => !l.link && !l.turn && !l.memory));
  const reset = m.resetProgress(d);
  assert.deepEqual([rank(reset, 'ana'), rank(change(reset, 'ana', { arcana: 'rw7' }).next, 'ana')], [1, 2]);
  const undone = m.undoReset(reset, d);
  assert.deepEqual([rank(undone, 'ana'), rank(change(undone, 'ana', { arcana: 'rw7' }).next, 'ana')], [4, 8]);
  ok(reset); ok(undone);
  assert.throws(() => m.parseData(JSON.stringify({ ...d, log: [{ ...d.log[0], turn: { kind: 'x' } }] })), /Formato/);
});
test('todas las cartas tienen significado invertido, distinto del suyo y del de las demás', () => {
  const { MAJOR, MINOR, ANY } = t.TABLES;
  assert.deepEqual([MAJOR.length, ANY.length, ...n.SUITS.map((s) => MINOR[s.id].length)], [22, 14, 14, 14, 14, 14]);
  const all = [...MAJOR, ...Object.values(MINOR).flat()];
  assert.equal(new Set(all).size, 78);
  for (const text of all) assert.ok(!/despert|mundo|universo|vuestr/i.test(text), text);
  const own = { id: 'q', number: '', name: 'El Faro', meaning: 'Guía y luz' };
  assert.equal(t.reversedOf(own), 'A su manera: guía y luz');
  assert.equal(t.reversedOf({ ...own, reversed: 'A oscuras' }), 'A oscuras');
});
test('la lista dice qué cartas están invertidas, con su género', () => {
  const said = ['El Mago', 'La Rueda de la Fortuna', 'Los Enamorados', 'Reina de Copas', '3 de Oros'].map((x) => t.listName(x, true));
  assert.deepEqual(said, ['El Mago Invertido', 'La Rueda de la Fortuna Invertida', 'Los Enamorados Invertidos', 'Reina de Copas Invertida', '3 de Oros Invertido']);
  assert.equal(t.listName('El Mago'), 'El Mago');
});
