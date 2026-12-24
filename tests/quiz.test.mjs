import test from 'node:test';
import assert from 'node:assert/strict';
import { leaders, QUIZ, runnersUp, scores, SELVES } from '../src/lib/quiz.ts';
import { DECK } from '../src/lib/tarot.ts';

test('en cada pregunta están los 22 arcanos una sola vez, en grupos parecidos', () => {
  for (const { ask, options } of QUIZ) {
    assert.equal(options.length, 4, ask);
    assert.deepEqual(options.flatMap((o) => o.to).sort((a, b) => a - b), DECK.map((_, i) => i), ask);
    assert.ok(options.every((o) => o.to.length === 5 || o.to.length === 6), ask);
  }
  assert.equal(SELVES.length, 22);
});
const ideal = (n) => QUIZ.map((q) => q.options.findIndex((o) => o.to.includes(n)));
test('cada arcano se puede sacar sin empate y ninguno se confunde con otro', () => {
  let worst = 0;
  for (let n = 0; n < 22; n++) {
    assert.deepEqual(leaders(ideal(n)), [n]);
    const near = Math.max(...scores(ideal(n)).filter((_, i) => i !== n));
    worst = Math.max(worst, near);
    assert.ok(near <= QUIZ.length * 0.7, `${n} se parece demasiado a otro: ${near}`);
    assert.ok(!runnersUp(ideal(n), n).includes(n));
  }
  if (process.env.VER) console.log('parecido máximo', worst);
});
test('respondiendo al azar, todos salen con una frecuencia parecida', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const count = Array(22).fill(0), N = 40000; let ties = 0, most = 0;
  for (let i = 0; i < N; i++) {
    const top = leaders(QUIZ.map(() => Math.floor(rnd() * 4)));
    if (top.length > 1) ties++;
    most = Math.max(most, top.length);
    for (const n of top) count[n] += 1 / top.length;
  }
  const share = count.map((c) => (100 * c) / N);
  if (process.env.VER) console.log(share.map((s, i) => `${i}:${s.toFixed(1)}`).join(' '), 'empates', ties / N, 'máx', most);
  assert.ok(Math.min(...share) > 3 && Math.max(...share) < 6.5, share.map((s) => s.toFixed(1)).join(' '));
});
test('las preguntas no delatan el arcano', () => {
  const words = DECK.map((a) => a.name.replace(/^(El|La|Los) /, '').toLowerCase());
  for (const { ask, options } of QUIZ) for (const text of [ask, ...options.map((o) => o.text)])
    for (const w of words) assert.ok(!new RegExp(`(^|[^a-záéíóúñ])${w}([^a-záéíóúñ]|$)`).test(text.toLowerCase().replaceAll('todo el mundo', '')), `«${text}» nombra ${w}`);
});
