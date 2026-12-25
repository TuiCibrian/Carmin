import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/lib/model.ts';
import * as g from '../src/lib/game.ts';
import * as shapes from '../src/lib/shapes.ts';
import { dialogue, farewell, opening, FINALE_VERSES, spoken, words } from '../src/lib/dialogues.ts';
import { DECK } from '../src/lib/tarot.ts';
import { DEFAULT_THEME, themeFor, THEMES } from '../src/lib/themes.ts';

const light = (hex) => {
  const [r, gr, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * gr + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('el tema se guarda con los datos y uno desconocido no rompe nada', () => {
  assert.equal(themeFor().id, DEFAULT_THEME);
  assert.equal(themeFor('del futuro').id, DEFAULT_THEME);
  assert.equal(m.parseData(JSON.stringify({ ...m.DEFAULT_DATA, theme: 'marea' })).theme, 'marea');
  assert.equal(m.parseData(JSON.stringify(m.DEFAULT_DATA)).theme, undefined);
  assert.throws(() => m.parseData(JSON.stringify({ ...m.DEFAULT_DATA, theme: 7 })));
  assert.equal(m.resetProgress({ ...m.DEFAULT_DATA, theme: 'marea' }).theme, 'marea');
});
test('todos los textos de cada tema se leen', () => {
  // El fondo de pantalla de algunos temas mezcla varios colores: el texto tiene que leerse en todos.
  const grounds = { mariposa: ['#2A2438'], espinas: ['#33140A', '#6B2A0C'], marea: ['#08205F', '#0B2D80', '#0F3FA8'], sintonia: ['#FFB000', '#FF9100'], golpe: ['#E0123A', '#A80A2A'] };
  for (const t of THEMES) {
    const pairs = [[t.C.text, t.C.card], [t.C.dim, t.C.card], [t.C.text, t.C.bg], [t.C.dim, t.C.bg], [t.tab.onText, t.tab.on], [t.tab.off, t.tab.bg]];
    for (const bg of [t.ground, ...grounds[t.id]]) pairs.push([t.onGround, bg], [t.onGroundDim, bg]);
    for (const set of Object.values(t.buttons)) for (const { face, text } of Object.values(set)) pairs.push([text, face]);
    for (const [a, b] of pairs) assert.ok(contrast(a, b) >= 4.5, `${t.name}: ${a} sobre ${b} = ${contrast(a, b).toFixed(2)}`);
    for (const s of m.DEFAULT_DATA.stats) assert.ok(contrast(s.color, t.C.card) >= 4.5, `${t.name}: ${s.name}`);
  }
});
test('las formas salen bien incluso en piezas diminutas', () => {
  for (const [w, h] of [[46, 46], [12, 4], [350, 900]])
    for (const p of [shapes.chamfer(w, h, 12), shapes.thorn(w, h, 6, 18), shapes.slant(w, h, 8), shapes.scrap(w, h, 2), shapes.burst(w, h, 5, 8, 19), shapes.rays(w, h, 6, 50), shapes.halftone(w, 0, 5, 15, 6, 0.4)])
      assert.ok(p.length > 0 && !/NaN|Infinity|undefined/.test(p), p);
});

const T0 = new Date(2026, 0, 5, 12).getTime();
const link = (id, base) => ({ id, name: id, arcana: `rw${id.length}`, base, createdAt: T0 });
/** Una partida a un punto de tener todas las estadísticas al 10. */
const almost = () => {
  const log = [];
  // Primero todas al 5: hasta entonces lo que sobra de un nivel no cuenta.
  for (const [from, to] of [[0, g.FIRST_CAP - 1], [g.FIRST_CAP - 1, g.COSTS.length]])
    m.DEFAULT_DATA.stats.forEach((s, i) => {
      const total = g.COSTS.slice(from, to).reduce((a, c) => a + c);
      for (let left = total - (i === 0 && from > 0 ? 1 : 0); left > 0; left -= 5) log.unshift({ id: `${s.id}${from}-${left}`, at: T0, name: 'x', points: { [s.id]: Math.min(5, left) } });
    });
  return { ...m.DEFAULT_DATA, log };
};
const last = { id: 'a', name: 'a', points: { conocimiento: 1 } };
test('celebra cada meta solo cuando se completa', () => {
  const d = almost();
  assert.deepEqual(g.register(d, last, 'z', T0 + 1).goals, ['stats']);
  assert.deepEqual(g.register({ ...d, links: [link('a', 9)] }, last, 'z', T0 + 1).goals, ['stats']);
  assert.deepEqual(g.register({ ...d, links: [link('a', 10)] }, last, 'z', T0 + 1).goals, ['stats', 'all']);
  const done = { ...d, log: [g.register(d, last, 'z', T0 + 1).entry, ...d.log] };
  assert.deepEqual(g.register(done, last, 'y', T0 + 2).goals, []);
});
test('los Social Links completan su meta entre todos', () => {
  const two = { ...m.DEFAULT_DATA, links: [link('a', 9), link('bb', 10)] };
  assert.deepEqual(g.advance(two, two.links[0], 'x', 'u', T0 + 1).goals, ['links']);
  assert.deepEqual(g.advance({ ...two, links: [link('a', 9), link('bb', 8)] }, two.links[0], 'x', 'u', T0 + 1).goals, []);
  assert.deepEqual(g.advance({ ...two, links: [link('a', 9)] }, two.links[0], 'x', 'u', T0 + 1).goals, []);
  assert.deepEqual(g.advance({ ...two, links: [link('a', 8), link('bb', 10)] }, link('a', 8), 'x', 'u', T0 + 1).goals, []);
  const d = almost();
  const all = { ...two, log: [g.register(d, last, 'z', T0 + 1).entry, ...d.log] };
  assert.deepEqual(g.advance(all, all.links[0], 'x', 'u', T0 + 2).goals, ['links', 'all']);
});
test('con todo al máximo te llevas El Mundo, o El Universo si ya tiene dueño', () => {
  const d = almost();
  const withLink = (id) => ({ ...d, links: [{ ...link('a', 10), arcana: id }] });
  const world = g.register(withLink('rw1'), last, 'z', T0 + 1);
  assert.equal(world.entry.finale, 'world');
  assert.equal(g.register(withLink('rw21'), last, 'z', T0 + 1).entry.finale, 'universe');
  assert.equal(g.register(d, last, 'z', T0 + 1).entry.finale, undefined);
  const mine = m.parseData(JSON.stringify({ ...withLink('rw1'), log: [world.entry, ...d.log] }));
  assert.deepEqual(m.ownCards(mine), ['world']);
  assert.ok(!m.freeArcana(mine).some((a) => a.id === 'rw21'));
  // Alguien nuevo que llega al máximo cuando El Mundo ya es tuyo.
  const more = { ...mine, links: [...mine.links, link('bbb', 9)] };
  assert.equal(g.advance(more, more.links[1], 'x', 'u', T0 + 2).entry.finale, 'universe');
  assert.deepEqual(m.ownCards({ ...mine, log: d.log }), []);
});
test('cada arcano se presenta con lo suyo y no cuenta qué hay al final', () => {
  const seen = new Set(), spoiler = /máxim|completar|despert|universo|invert|revés|rango|(el|del) final/i;
  for (const a of DECK) {
    const [[vow], [one, two], [end]] = opening(a, 'Ana $& {a} *');
    assert.ok(vow && two.includes('Ana $& {a} *') && end.includes(a.name) && !/\{[namr]\}/.test(one + end), a.name);
    for (const l of [one, two]) assert.ok(words(l).flat().some((p) => p.key) && l.split('\u0001').length % 2, l);
    seen.add(one).add(two).add(end.replace(a.name, ''));
    for (const l of dialogue(a, 'Ana $& {a} *')[1]) assert.ok(l !== one && l !== two);
  }
  assert.equal(seen.size, 66);
  const own = { id: 'x', number: '', name: 'El Faro', meaning: 'Guía.' };
  for (const a of [...DECK, own, { ...own, meaning: '' }]) {
    const said = spoken(opening(a, 'Ana'));
    assert.ok(!spoiler.test(said) && !/vuestr|vosotr|\bos\b|«»|undefined|[{}*]/i.test(said), said);
  }
  assert.ok(spoken(opening(own, 'Ana')).includes('«Guía»'));
  assert.ok(spoken(opening({ ...DECK[0], name: 'El Faro' }, 'Ana')).includes('Mi nombre es El Faro'));
});
test('cada arcano de fábrica tiene su diálogo y los demás usan la plantilla', () => {
  const seen = new Set(), say = (a, n) => spoken(dialogue(a, n));
  for (const a of DECK) {
    const [[vow], [one, two], [end]] = dialogue(a, 'Ana $& {a} *');
    assert.ok(vow && two.includes('Ana $& {a} *') && end.includes(a.name) && !one.includes('{n}'), a.name);
    // Cada línea propia destaca algo y ninguna marca se queda abierta.
    for (const l of [one, two]) assert.ok(words(l).flat().some((p) => p.key) && l.split('\u0001').length % 2, l);
    seen.add(one).add(two).add(end.replace(a.name, '')).add(farewell(a));
  }
  assert.equal(seen.size, 88);
  // Con la carta invertida todo es distinto, también la fórmula.
  for (const a of DECK) {
    const [[vow], [one, two], [end]] = dialogue(a, 'Ana $& {a} *', true);
    assert.ok(vow !== dialogue(a, 'Ana')[0][0] && two.includes('Ana $& {a} *') && end.includes(a.name) && !/\{[namrg]\}/.test(one + end), a.name);
    for (const l of [one, two]) assert.ok(words(l).flat().some((p) => p.key) && l.split('\u0001').length % 2, l);
    assert.ok(!/vuestr|vosotr|\bos\b/i.test(spoken([[one, two, end, farewell(a, true)]])), a.name);
    seen.add(one).add(two).add(end.replace(a.name, '')).add(farewell(a, true));
  }
  assert.equal(seen.size, 176);
  const own = { id: 'x', number: '', name: 'El Faro', meaning: 'Guía.' };
  assert.ok(spoken(dialogue({ ...own, reversed: 'A oscuras.' }, 'Ana', true)).includes('«A oscuras»'));
  assert.ok(!/«|undefined|[{}*]/.test(spoken(dialogue(own, 'Ana', true))));
  assert.ok(say({ id: 'x', number: '', name: 'El Faro', meaning: 'Guía.' }, 'Ana').includes('«Guía»'));
  assert.ok(say({ ...DECK[0], name: 'El Faro' }, 'Ana').includes('Mi nombre es El Faro'));
  assert.ok(!/«»|undefined|[{}*]/.test(say({ id: 'x', number: '', name: 'El Faro', meaning: '' }, 'Ana')));
  assert.deepEqual(words('un \u0001amor\u0001, ya').map((w) => w.map((p) => p.text).join('')), ['un', 'amor,', 'ya']);
  for (const v of Object.values(FINALE_VERSES)) assert.ok(!spoken(v).includes('*'));
});
