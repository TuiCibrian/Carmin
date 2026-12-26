import assert from 'node:assert/strict';
import test from 'node:test';
import { topInset } from '../src/lib/notch.ts';

const phone = (width, height, cut = 0) => [{ width, height }, { width, height: height - cut }];

test('si iOS dice que la franja mide 0, se deduce de lo que recorta por abajo', () => {
  assert.equal(topInset(0, ...phone(430, 932, 59)), 67);
  assert.equal(topInset(0, ...phone(414, 896, 48)), 56);
});
test('sin recorte, cada iPhone usa la medida de su tipo', () => {
  assert.equal(topInset(0, ...phone(393, 852)), 70);
  assert.equal(topInset(0, ...phone(375, 667)), 28);
});
test('con el teclado abierto no se dispara', () => assert.equal(topInset(0, ...phone(430, 932, 400)), 70));
test('si iOS da la medida, se respeta', () => assert.equal(topInset(59, ...phone(430, 932, 59)), 67));
test('tumbado no hay franja arriba', () => assert.equal(topInset(0, { width: 430, height: 932 }, { width: 932, height: 430 }), 0));
