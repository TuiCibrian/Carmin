import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/lib/model.ts';
import * as g from '../src/lib/game.ts';

const DAY = 86_400_000;
const T0 = new Date(2026, 0, 5, 12).getTime();
const ana = { id: 'ana', name: 'Ana', arcana: 'rw3', stat: 'amabilidad', createdAt: T0 };
const base = { ...m.DEFAULT_DATA, links: [ana] };
const [charla, plan, especial] = g.MOMENTS;
let n = 0;
const meet = (d, moment, day) => m.addMoment(d, g.meet(d, ana, moment, `m${n++}`, T0 + day * DAY).entry);
const view = (d, day) => g.linkView(d, ana, T0 + day * DAY);

test('un momento da afinidad y un punto; el rango guarda el recuerdo', () => {
  const o = g.meet(base, ana, plan, 'a', T0);
  assert.deepEqual([o.link.before, o.link.after, o.entry.points], [1, 2, { amabilidad: 1 }]);
  const d = m.setMemory(m.addMoment(base, o.entry), 'a', ' Fuimos al mar ');
  assert.deepEqual(view(d, 0).ups.map((u) => [u.rank, u.entry.memory]), [[2, 'Fuimos al mar']]);
});
test('cada persona cuenta una vez al día', () => {
  const one = meet(base, charla, 0);
  assert.equal(meet(one, especial, 0.2), one);
  assert.equal(meet(one, charla, 1).log.length, 2);
});
test('viéndose cada semana, el rango 10 llega en unos seis meses y no pasa de ahí', () => {
  let d = base; let week = 0;
  while (view(d, week * 7).rank < 10) d = meet(d, plan, week++ * 7);
  assert.equal(week, 27);
  const last = view(meet(d, especial, week * 7), week * 7);
  assert.deepEqual([last.rank, last.ratio, last.remaining, last.ups.length], [10, 1, 0, 9]);
});
test('el brillo se apaga despacio y el rango no baja', () => {
  const d = meet(base, plan, 0);
  assert.deepEqual([0, 13, 14, 29, 30, 400].map((x) => view(d, x).glow), ['on', 'on', 'fading', 'fading', 'off', 'off']);
  assert.equal(view(d, 400).rank, 2);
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
  for (const bad of [{ ...d, photos: { p1: 'https://x.com/a.jpg' } }, { ...d, photos: [] }, { ...d, links: [{ ...ana, arcana: 'nada' }] }, { ...d, links: [ana, ana] }, { ...d, arcana: [] }, { ...d, log: [{ ...d.log[0], affinity: 99 }] }])
    assert.throws(() => m.parseBackup(JSON.stringify(bad)));
});
