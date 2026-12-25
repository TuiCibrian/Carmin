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
  assert.deepEqual(g.register({ ...d, links: crew(5) }, last, 'z', T0 + 1).goals, ['stats']);
  assert.deepEqual(g.register({ ...d, links: crew(6) }, last, 'z', T0 + 1).goals, ['stats', 'all']);
  assert.deepEqual(g.register({ ...d, links: [...crew(6), link('nueva', 1)] }, last, 'z', T0 + 1).goals, ['stats']);
  const done = { ...d, log: [g.register(d, last, 'z', T0 + 1).entry, ...d.log] };
  assert.deepEqual(g.register(done, last, 'y', T0 + 2).goals, []);
});
/** Gente con su rango; la primera, el que se diga. */
const crew = (n, first = 10) => Array.from({ length: n }, (_, i) => ({ ...link(`p${i}`, i ? 10 : first), arcana: `rw${i + 1}` }));
const up = (d, k = d.links[0], id = 'u') => g.advance(d, k, 'x', id, T0 + 2);
test('los Social Links completan su meta entre todos, una sola vez', () => {
  const base = m.DEFAULT_DATA;
  for (const n of [1, 2, 5]) assert.deepEqual(up({ ...base, links: crew(n, 9) }).goals, [], `con ${n}`);
  const d = { ...base, links: crew(6, 9) };
  const first = up(d);
  assert.deepEqual([first.goals, first.entry.gathered], [['links'], true]);
  assert.deepEqual(up({ ...base, links: crew(6, 8) }).goals, []);
  assert.deepEqual(up({ ...d, links: [...d.links, link('nueva', 9)] }).goals, []);
  // Ya celebrada, no se repite con quien llega después; si se borra el registro, sí.
  const eva = link('nueva', 9), later = { ...d, links: [...d.links, eva], log: [first.entry] };
  assert.deepEqual(up(later, eva, 'v').goals, []);
  assert.deepEqual(up({ ...later, links: [...crew(6), eva], log: [] }, eva, 'v').goals, ['links']);
  assert.equal(m.parseData(JSON.stringify(later)).log[0].gathered, true);
  assert.equal(m.removeLink(later, 'p0').log[0].gathered, true);
  assert.throws(() => m.parseData(JSON.stringify({ ...later, log: [{ ...first.entry, gathered: 1 }] })), /Formato/);
  const full = almost();
  const all = { ...d, log: [g.register(full, last, 'z', T0 + 1).entry, ...full.log] };
  assert.deepEqual(up(all).goals, ['links', 'all']);
});
test('las metas enseñan cartas completas, distintas y en orden', () => {
  const d = { ...m.DEFAULT_DATA, links: [...crew(12), { ...link('baja', 3), arcana: 'rw20' }] };
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const ids = g.gathering(d).map((k) => k.arcana);
    assert.equal(new Set(ids).size, 6);
    assert.ok(!ids.includes('rw20'));
    assert.deepEqual(ids, [...ids].sort((x, y) => Number(x.slice(2)) - Number(y.slice(2))));
    ids.forEach((x) => seen.add(x));
  }
  assert.equal(seen.size, 12);
});
test('con todo al máximo te llevas El Mundo, o El Universo si ya tiene dueño', () => {
  const d = almost();
  const withLinks = (id) => ({ ...d, links: crew(6).map((k, i) => (i ? k : { ...k, arcana: id })) });
  const world = g.register(withLinks('rw1'), last, 'z', T0 + 1);
  assert.equal(world.entry.finale, 'world');
  assert.equal(g.register(withLinks('rw21'), last, 'z', T0 + 1).entry.finale, 'universe');
  assert.equal(g.register(d, last, 'z', T0 + 1).entry.finale, undefined);
  const mine = m.parseData(JSON.stringify({ ...withLinks('rw1'), log: [world.entry, ...d.log] }));
  assert.deepEqual(m.ownCards(mine), ['world']);
  assert.ok(!m.freeArcana(mine).some((a) => a.id === 'rw21'));
  // Alguien nuevo que llega al máximo no vuelve a dispararlo.
  const eva = { ...link('nueva', 9), arcana: 'rw15' }, more = { ...mine, links: [...mine.links, eva] };
  const o = up(more, eva);
  assert.deepEqual([o.goals.includes('all'), o.entry.finale], [false, undefined]);
  assert.deepEqual(m.ownCards({ ...mine, log: d.log }), []);
});
test('borrar la estadística que faltaba abre los niveles extra y se celebra', () => {
  const log = m.DEFAULT_DATA.stats.flatMap((s, i) => Array.from({ length: i ? 60 : 2 }, (_, k) => ({ id: `${s.id}${k}`, at: T0, name: 'x', points: { [s.id]: 5 } })));
  const d = { ...m.DEFAULT_DATA, log }, slow = d.stats[0].id;
  const { next, outcome } = g.dropStat(d, slow, T0 + 1);
  assert.deepEqual([next.stats.length, outcome.unlocked, g.play(next, T0 + 1).unlocked], [4, true, true]);
  assert.ok(outcome.rankUps.length > 0 && outcome.rankUps.every((x) => x.before === 5 && x.after > 5));
  // Ni antes de tiempo ni dos veces.
  assert.equal(g.dropStat(d, d.stats[1].id, T0 + 1).outcome, null);
  assert.equal(g.dropStat(next, next.stats[0].id, T0 + 2).outcome, null);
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
