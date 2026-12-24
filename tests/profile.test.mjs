import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/lib/model.ts';
import * as p from '../src/lib/profile.ts';

const at = (y, mo, d, h = 12) => new Date(y, mo - 1, d, h).getTime();
const me = { name: 'Alex', likes: [] };
const withMe = (extra) => ({ ...m.DEFAULT_DATA, profile: { ...me, ...extra } });

test('solo acepta fechas que existen', () => {
  const now = at(2026, 12, 24);
  assert.equal(p.birthDate('4', '7', '1998', now), '1998-07-04');
  assert.equal(p.birthDate('29', '2', '2000', now), '2000-02-29');
  for (const bad of [['29', '2', '2001'], ['31', '4', '1990'], ['0', '1', '1990'], ['1', '13', '1990'], ['1', '1', '98'], ['25', '12', '2026'], ['', '1', '1990'], ['a', '1', '1990']]) assert.equal(p.birthDate(...bad, now), null, bad.join('/'));
});
test('edad y cumpleaños, también el 29 de febrero', () => {
  assert.deepEqual([p.age('1998-07-04', at(2026, 7, 3)), p.age('1998-07-04', at(2026, 7, 4))], [27, 28]);
  assert.ok(p.isBirthday('1998-07-04', at(2026, 7, 4)) && !p.isBirthday('1998-07-04', at(2026, 7, 5)));
  assert.ok(p.isBirthday('2000-02-29', at(2026, 2, 28)) && !p.isBirthday('2000-02-29', at(2028, 2, 28)) && p.isBirthday('2000-02-29', at(2028, 2, 29)));
});
test('arcano de nacimiento y signo', () => {
  assert.deepEqual(p.birthNumber('1998-07-04'), { sum: 38, card: 11 }); // 38 → 11
  assert.deepEqual(p.birthNumber('1990-01-02'), { sum: 22, card: 0 }); // el 22 es El Loco
  assert.deepEqual(p.birthNumber('2000-01-01'), { sum: 4, card: 4 });
  const signs = { '2000-01-19': 'Capricornio', '2000-01-20': 'Acuario', '2000-03-20': 'Piscis', '2000-03-21': 'Aries', '2000-12-21': 'Sagitario', '2000-12-22': 'Capricornio', '2000-07-04': 'Cáncer' };
  for (const [day, name] of Object.entries(signs)) assert.equal(p.signOf(day).name, name, day);
  for (let y = 1900; y < 2027; y++) for (let mo = 1; mo < 13; mo++) { const { card } = p.birthNumber(`${y}-${String(mo).padStart(2, '0')}-17`); assert.ok(card >= 0 && card < 22); }
});
test('te representa el que elijas y, si falta, el primero que haya', () => {
  assert.equal(p.mainSource(withMe({})), undefined);
  assert.equal(p.mainSource(withMe({ birth: '2000-01-01' })), 'birth');
  assert.equal(p.mainSource(withMe({ birth: '2000-01-01', result: 'rw7' })), 'quiz');
  assert.equal(p.mainSource(withMe({ birth: '2000-01-01', main: 'favorite' })), 'birth');
  const d = withMe({ favorite: 'mio', main: 'favorite' });
  assert.equal(p.mainSource(d), undefined); // el inventado que era favorito ya no existe
  assert.equal(p.arcanaFrom({ ...withMe({ favorite: 'rw3' }), arcana: m.DEFAULT_DATA.arcana.slice(0, 1) }, 'favorite').name, 'La Emperatriz');
});
test('el perfil se guarda, viaja en las copias y se valida', () => {
  const full = withMe({ photo: 'f1', birth: '1998-07-04', motto: 'Hola', job: 'x', goal: 'y', likes: ['cine'], favorite: 'rw3', quiz: [0, 3], result: 'rw9', main: 'sign' });
  assert.deepEqual(m.parseData(JSON.stringify(full)), full);
  assert.equal(m.parseData(JSON.stringify(m.DEFAULT_DATA)).profile, undefined);
  assert.ok(m.photoIds(full).includes('f1'));
  assert.deepEqual(m.resetProgress(full).profile, full.profile);
  for (const bad of [{ name: ' ' }, { name: 'x'.repeat(41) }, { likes: 'cine' }, { birth: '1998-02-30' }, { birth: 'ayer' }, { quiz: [4] }, { quiz: Array(25).fill(0) }, { main: 'otro' }, { motto: 3 }])
    assert.throws(() => m.parseData(JSON.stringify(withMe(bad))), /Formato/, JSON.stringify(bad));
  assert.throws(() => m.parseData(JSON.stringify({ ...m.DEFAULT_DATA, profile: [] })), /Formato/);
  assert.deepEqual(p.readLikes(' cine, café ,, Cine,'), ['cine', 'café']);
});
test('gráficas: semanas, días y rachas', () => {
  const now = at(2026, 12, 24); // jueves
  const e = (y, mo, d, points = { agallas: 2 }, h = 12) => ({ id: `${y}${mo}${d}${h}`, name: 'x', at: at(y, mo, d, h), points });
  const log = [e(2026, 12, 24), e(2026, 12, 23, { agallas: 1, encanto: 3 }), e(2026, 12, 22, {}), e(2026, 12, 20), e(2026, 11, 2, { agallas: 5 }), e(2026, 11, 1, { agallas: 5 })];
  const weeks = p.weeklyPoints(log, now);
  assert.deepEqual(weeks.map((w) => w.value), [5, 0, 0, 0, 0, 0, 2, 6]); // el 1 de noviembre queda fuera
  assert.equal(new Date(weeks[7].from).getDate(), 21);
  assert.deepEqual(p.weekdays(log), [1, 1, 1, 1, 0, 0, 2]);
  assert.deepEqual([p.pointsOf(log, 'agallas'), p.pointsOf(log, 'nada')], [15, 0]);
  assert.deepEqual(p.streaks(log, now), { now: 3, best: 3 });
  assert.deepEqual(p.streaks(log, at(2026, 12, 25)), { now: 3, best: 3 }); // aún queda día para seguirla
  assert.deepEqual(p.streaks(log, at(2026, 12, 26)), { now: 0, best: 3 });
  assert.deepEqual(p.streaks([], now), { now: 0, best: 0 });
});
