import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as m from '../src/lib/model.ts';
import { CARDS, TOURS } from '../src/lib/tour.ts';

const texts = [...Object.values(CARDS).flatMap((c) => [c.title, ...c.points.flatMap((p) => [p.head, p.text])]), ...Object.values(TOURS).flat().flatMap((s) => ('spot' in s ? [s.title, s.text] : []))];
test('el tutorial no desvela ninguna sorpresa', () => {
  const spoilers = /despert|desbloq|mundo|universo|máxim|\bmax\b|tope|secret|sorpres|realizad|transformad|entregad|(rango|nivel)(es)? ?(5|6|7|8|9|10|cinco|seis|diez)|última carta|completar?lo todo/i;
  for (const t of texts) assert.ok(!spoilers.test(t), t);
});
test('cada tarjeta se enseña una vez y cada foco existe en alguna pantalla', () => {
  const steps = Object.values(TOURS).flat();
  assert.deepEqual(steps.flatMap((s) => ('card' in s ? [s.card] : [])).sort(), Object.keys(CARDS).sort());
  const root = new URL('../src/', import.meta.url);
  const code = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.tsx')).map((f) => readFileSync(new URL(f.replaceAll('\\', '/').replaceAll('[', '%5B').replaceAll(']', '%5D'), root), 'utf8')).join('\n');
  for (const s of steps) if ('spot' in s) assert.ok(code.includes(`id="${s.spot}"`), s.spot);
  for (const id of Object.keys(TOURS)) assert.ok(code.includes(`<Tour id="${id}" />`), id);
});
test('lo visto se guarda con los datos, y los de antes empiezan sin ver nada', () => {
  assert.deepEqual(m.parseData(JSON.stringify({ ...m.DEFAULT_DATA, tour: ['stats'] })).tour, ['stats']);
  assert.equal(m.parseData(JSON.stringify(m.DEFAULT_DATA)).tour, undefined);
  assert.throws(() => m.parseData(JSON.stringify({ ...m.DEFAULT_DATA, tour: 'stats' })), /Formato/);
});
test('el tutorial habla en español neutro', () => {
  for (const t of texts) assert.ok(!/vuestr|vosotr|\bos\b|[aeé]is\b/i.test(t.replace(/seis/gi, '')), t);
});
