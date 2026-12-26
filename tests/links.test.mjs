import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/lib/model.ts';
import * as g from '../src/lib/game.ts';

const DAY = 86_400_000;
const T0 = new Date(2026, 0, 5, 12).getTime();
const ana = { id: 'ana', name: 'Ana', arcana: 'rw3', base: 1, stat: 'amabilidad', createdAt: T0 };
const base = { ...m.DEFAULT_DATA, links: [ana] };
const [charla, plan, especial] = g.MOMENTS;
let n = 0;
const meet = (d, moment, day) => m.addMoment(d, g.meet(d, ana, moment, `m${n++}`, T0 + day * DAY).entry);
const view = (d, day) => g.linkView(d, ana, T0 + day * DAY);

const tell = (d, story, day, link = ana) => m.addMoment(d, g.advance(d, link, story, `m${n++}`, T0 + day * DAY).entry);
test('los puntos nunca suben el rango; contar un avance sí', () => {
  const o = g.meet(base, ana, plan, 'a', T0);
  assert.deepEqual([o.link.before, o.link.after, o.entry.points], [1, 1, { amabilidad: 1 }]);
  let d = base;
  for (let i = 0; i < 200; i++) d = meet(d, especial, i);
  assert.equal(view(d, 200).rank, 1);
  const up = g.advance(d, ana, ' Me contó un secreto ', 'u', T0);
  assert.deepEqual([up.link.after, up.entry.memory, up.entry.points], [2, 'Me contó un secreto', {}]);
  assert.deepEqual(view(tell(base, 'x', 0), 0).ups.map((u) => [u.rank, u.entry.memory]), [[2, 'x']]);
});
test('se puede avanzar sin puntos y el mismo día de un momento', () => {
  const d = tell(meet(base, charla, 0), 'x', 0.1);
  assert.deepEqual([view(d, 0.1).rank, d.log.length, m.metToday(d, 'ana', T0)], [2, 2, true]);
  assert.equal(m.metToday(tell(base, 'x', 0), 'ana', T0), false);
});
test('cada persona cuenta una vez al día', () => {
  const one = meet(base, charla, 0);
  assert.equal(meet(one, especial, 0.2), one);
  assert.equal(meet(one, charla, 1).log.length, 2);
});
test('el nivel base se suma y nunca se pasa del 10', () => {
  const eva = { ...ana, id: 'eva', base: 8 };
  let d = { ...base, links: [eva] };
  assert.equal(g.linkView(d, eva, T0).rank, 8);
  for (let i = 0; i < 4; i++) d = tell(d, `h${i}`, i, eva);
  assert.equal(g.linkView(d, eva, T0).rank, 10);
  assert.equal(g.linkView(m.resetProgress(d), eva, T0).rank, 8);
});
test('el brillo depende de los puntos recientes, se apaga despacio y el rango no baja', () => {
  const glow = (d) => [0, 13, 15, 27, 29, 43, 50].map((x) => view(d, x).glow[1]).join('');
  assert.equal(glow(base), 'naaffff');
  assert.deepEqual([view(meet(base, especial, 0), 25).glow, view(meet(base, charla, 0), 25).glow], ['on', 'fading']);
  const d = tell(base, 'x', 0);
  assert.deepEqual([view(d, 27).glow, view(d, 29).glow, view(d, 43).glow, view(d, 400).rank], ['on', 'fading', 'off', 2]);
  let many = base;
  for (let i = 0; i < 20; i++) many = meet(many, especial, i);
  assert.deepEqual([view(many, 48).glow, view(many, 64).glow], ['on', 'off']);
});
test('borrar a alguien quita sus recuerdos y conserva los puntos, también al deshacer un reinicio', () => {
  const d = m.setMemory(meet(base, plan, 0), `m${n - 1}`, 'zanahoria');
  const gone = m.removeLink(d, 'ana');
  assert.deepEqual([gone.links.length, gone.log[0].points, JSON.stringify(gone).includes('zanahoria')], [0, { amabilidad: 1 }, false]);
  assert.ok(!JSON.stringify(m.undoReset(m.removeLink(m.resetProgress(d), 'ana'), d)).includes('zanahoria'));
  assert.equal(view(m.resetProgress(d), 0).rank, 1);
});
test('borrar la estadística de un Link no lo rompe', () => {
  const d = m.removeStat(base, 'amabilidad', T0);
  assert.equal(d.links[0].stat, undefined);
  assert.deepEqual(g.meet(d, d.links[0], charla, 'z', T0).entry.points, {});
  assert.doesNotThrow(() => m.parseData(JSON.stringify(d)));
});
test('la baraja: no se borra un arcano en uso y recuperar respeta lo editado', () => {
  assert.equal(m.removeArcana(base, 'rw3'), base);
  const own = { id: 'x', number: '★', name: 'El Gato', meaning: '' };
  let d = { ...base, arcana: [...base.arcana.map((a) => (a.id === 'rw0' ? { ...a, name: 'El Viajero' } : a)), own] };
  d = m.restoreDeck(m.removeArcana(d, 'rw5'));
  assert.equal(d.arcana.length, 23);
  assert.deepEqual([d.arcana[0].name, d.arcana[5].id, d.arcana[22]], ['El Viajero', 'rw5', own]);
});
test('un arcano no repite nombre ni número, aunque se escriban distinto', () => {
  const make = (name, number, id = 'new') => ({ id, name, number, meaning: '' });
  const clash = (a) => m.arcanaClash(m.DEFAULT_DATA.arcana, a)?.field ?? null;
  for (const [a, want] of [[make(' el  LOCO ', '99'), 'name'], [make('La Sacerdótisa', ''), 'name'], [make('Gato', 'XIII'), 'number'], [make('Gato', '13'), 'number'], [make('Gato', '0'), 'number'], [make('Gato', '22'), null], [make('Gato', ''), null], [make('Gato', '★'), null], [make('El Loco', '0', 'rw0'), null]])
    assert.equal(clash(a), want, a.name + a.number);
  const own = { ...m.DEFAULT_DATA, arcana: [...m.DEFAULT_DATA.arcana, make('Uno', '', 'x')] };
  assert.equal(m.arcanaClash(own.arcana, make('Dos', '')), null);
});
test('recuperar originales no crea repetidos', () => {
  let d = m.removeArcana(m.removeArcana(m.DEFAULT_DATA, 'rw15'), 'rw0');
  d = m.restoreDeck({ ...d, arcana: [...d.arcana, { id: 'x', number: '15', name: 'Gato', meaning: '' }] });
  assert.deepEqual([d.arcana.some((a) => a.id === 'rw15'), d.arcana[0].id, d.arcana.length], [false, 'rw0', 22]);
});
test('un arcano con dueño no está libre para otra persona', () => {
  assert.ok(!m.freeArcana(base).some((a) => a.id === 'rw3'));
  assert.ok(m.freeArcana(base, 'ana').some((a) => a.id === 'rw3'));
  const twins = { ...base, links: [ana, { ...ana, id: 'leo' }] };
  assert.ok(m.freeArcana(twins, 'leo').some((a) => a.id === 'rw3'));
  assert.ok(!m.freeArcana(twins).some((a) => a.id === 'rw3'));
});
test('los rangos ganados en la 1.4 se conservan con sus recuerdos', () => {
  const { base: _b, ...old } = ana;
  const log = Array.from({ length: 27 }, (_, i) => ({ id: `o${i}`, at: T0 + i * 7 * DAY, name: 'Plan', points: {}, link: 'ana', affinity: 2, ...(i === 0 && { memory: 'mar' }) })).reverse();
  const open = (list) => { const d = m.parseData(JSON.stringify({ ...base, links: [old], log: list })); return [d, g.linkView(d, d.links[0], T0)]; };
  const [d, v] = open(log);
  assert.deepEqual([v.rank, v.ups.length, v.ups[0].entry.memory, d.links[0].base], [10, 9, 'mar', 1]);
  assert.equal(open(log.slice(-3))[1].rank, 3);
  assert.deepEqual(m.parseData(JSON.stringify(d)), d);
});
test('los datos de la 1.3 se abren con la baraja completa y sin Links', () => {
  const { links, arcana, ...old } = structuredClone(m.DEFAULT_DATA);
  const d = m.parseData(JSON.stringify(old));
  assert.deepEqual([d.links, d.arcana.length], [[], 22]);
});
test('la copia lleva las fotos aparte y rechaza lo que no lo es', () => {
  const d = meet({ ...base, links: [{ ...ana, photo: 'p1' }] }, plan, 0);
  const photos = { p1: 'data:image/jpeg;base64,AAAA' };
  assert.deepEqual(m.photoIds(d), ['p1']);
  assert.deepEqual(m.parseBackup(JSON.stringify({ ...d, photos })), { data: JSON.parse(JSON.stringify(d)), photos });
  assert.deepEqual(m.parseBackup(JSON.stringify(base)).photos, {});
  for (const bad of [{ ...d, photos: { p1: 'https://x.com/a.jpg' } }, { ...d, photos: [] }, { ...d, links: [{ ...ana, arcana: 'nada' }] }, { ...d, links: [ana, ana] }, { ...d, arcana: [] }, { ...d, links: [{ ...ana, base: 11 }] }, { ...d, log: [{ ...d.log[0], up: 1 }] }, { ...d, log: [{ ...d.log[0], affinity: 99 }] }])
    assert.throws(() => m.parseBackup(JSON.stringify(bad)));
});
test('los Social Links van por número de arcano, y los de cartas sin número al final', () => {
  const card = (id, number) => ({ id, name: id, number, meaning: '' });
  const link = (id, arcana) => ({ ...ana, id, arcana });
  const d = { ...base, arcana: [...m.DEFAULT_DATA.arcana, card('suelta', ''), card('raro', '∞'), card('veintidos', '22')],
    links: [link('a', 'suelta'), link('b', 'rw10'), link('c', 'veintidos'), link('d', 'rw9'), link('e', 'raro'), link('f', 'rw0'), link('g', 'rw4')] };
  assert.equal(m.linksByArcana(d).map((k) => k.id).join(''), 'fgdbcae');
  assert.equal(d.links[0].id, 'a');
});
test('un evento personalizado da sus estrellas y sus puntos, y no se queda guardado', () => {
  const cena = { name: 'Cena', affinity: 3, points: { agallas: 2, encanto: 3 } };
  const o = g.meet(base, ana, cena, 'a', T0);
  // El punto extra de la semana, si toca, va aparte.
  const extra = o.entry.bonus ? { [o.entry.bonus]: 1 } : {};
  assert.deepEqual(o.entry.points, { agallas: 2 + (extra.agallas ?? 0), encanto: 3 + (extra.encanto ?? 0) });
  assert.deepEqual([o.entry.name, o.entry.affinity, o.link.before, o.link.after], ['Cena con Ana', 3, 1, 1]);
  assert.equal(g.meet(base, ana, { ...cena, name: 'Cena con Ana' }, 'b', T0).entry.name, 'Cena con Ana');
  assert.deepEqual(g.meet(base, ana, { ...cena, points: {} }, 'c', T0).entry.points, {});
  const d = m.addMoment(base, o.entry);
  assert.equal(m.metToday(d, 'ana', T0), true);
  assert.deepEqual(d.links, base.links);
  assert.deepEqual(m.parseData(JSON.stringify(d)), d);
});
test('El Universo no se puede inventar, pero nombres parecidos sí', () => {
  for (const name of ['El Universo', ' universo ', 'EL  UNIVERSO', 'El Univérso!', 'Universo.', 'The Universe']) assert.ok(m.reservedArcana(name), name);
  for (const name of ['El Universitario', 'Multiverso', 'El Universo de Ana', 'El Mundo', '']) assert.ok(!m.reservedArcana(name), name);
});
test('las estrellas se juntan, piden cada vez más y se reinician con cada rango', () => {
  let d = meet(base, plan, 0);
  assert.deepEqual([view(d, 0).stars, view(d, 0).ready], [2, false]);
  d = meet(d, plan, 1);
  assert.deepEqual([view(d, 1).stars, view(d, 1).ready, view(d, 1).rank], [3, true, 1]);
  assert.equal(view(meet(d, charla, 2), 2).ready, true, 'si dices que todavía no, siguen llenas');
  d = tell(d, 'x', 3);
  assert.deepEqual([view(d, 3).stars, view(d, 3).ready, view(d, 3).rank], [0, false, 2]);
  const need = Array.from({ length: 9 }, (_, i) => { const link = { ...ana, base: i + 1 }; let e = { ...base, links: [link] }, k = 0; while (!g.linkView(e, link, T0).ready) e = meet(e, charla, k++); return k; });
  assert.deepEqual(need, [3, 3, 4, 5, 5, 6, 7, 8, 9]);
  const full = { ...ana, base: 10 };
  assert.deepEqual([g.linkView(meet({ ...base, links: [full] }, especial, 0), full, T0).stars, g.linkView(meet({ ...base, links: [full] }, especial, 0), full, T0).ready], [0, false]);
});
