import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../worker/index.mjs';

const CODIGO = 'codigo-de-prueba';
const env = (extra) => ({ CODIGO, ASSETS: { fetch: async (r) => new Response('archivo ' + new URL(r.url).pathname, { headers: { 'Cache-Control': 'public' } }) }, ...extra });
const get = (path, cookie, e = env(), method = 'GET') => worker.fetch(new Request('https://carmin.test' + path, { method, headers: cookie ? { Cookie: cookie } : {} }), e);
const enter = (codigo, e = env()) => {
  const body = new URLSearchParams({ codigo }).toString();
  return worker.fetch(new Request('https://carmin.test/entrar', { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': String(body.length) } }), e);
};
const cookieOf = (r) => r.headers.get('Set-Cookie').split(';')[0];

test('sin sesión no se entrega ningún archivo de la app', async () => {
  for (const path of ['/', '/index.html', '/sw.js', '/links', '/_expo/static/js/web/a.js', '/assets/x.jpg', '//', '/entrar/', '/%65ntrar', '/ENTRAR', '/manifest.json/../sw.js', '/manifest.json%2f..%2fsw.js']) {
    for (const method of ['GET', 'HEAD']) {
      const r = await get(path, undefined, env(), method);
      assert.equal(r.status, 303, path);
      assert.equal(r.headers.get('Location'), '/entrar');
    }
  }
  assert.equal((await get('/', undefined, env(), 'PUT')).status, 405);
});
test('el icono y el manifiesto sí están abiertos', async () => {
  assert.equal((await get('/apple-touch-icon.png')).status, 200);
  assert.equal((await get('/icon-marea.png')).status, 200);
  assert.equal((await get('/manifest.json')).status, 200);
});
test('el código correcto abre la app y la sesión se renueva', async () => {
  const r = await enter(` ${CODIGO} `);
  assert.equal(r.status, 303);
  assert.equal(r.headers.get('Location'), '/');
  assert.match(r.headers.get('Set-Cookie'), /Max-Age=31536000; HttpOnly; Secure; SameSite=Lax/);
  const app = await get('/', cookieOf(r));
  assert.equal(await app.text(), 'archivo /');
  assert.equal(app.headers.get('Cache-Control'), 'private, no-cache');
  assert.ok((await get('/sw.js', cookieOf(r))).headers.get('Set-Cookie'));
  assert.equal((await get('/entrar', cookieOf(r))).headers.get('Location'), '/');
});
test('un código incorrecto no abre nada', async () => {
  for (const code of ['', 'otro', CODIGO + 'x', CODIGO.toUpperCase(), 'x'.repeat(5000)]) {
    const r = await enter(code);
    assert.ok([401, 413].includes(r.status));
    assert.equal(r.headers.get('Set-Cookie'), null);
  }
});
test('no valen sesiones inventadas, alargadas, caducadas ni de otro código', async (t) => {
  const good = cookieOf(await enter(CODIGO));
  const [until, sign] = good.split('=')[1].split('.');
  const other = cookieOf(await enter('otro-codigo-largo', env({ CODIGO: 'otro-codigo-largo' })));
  for (const bad of [`carmin_sesion=${Number(until) + 1}.${sign}`, `carmin_sesion=${until}.${'0'.repeat(64)}`, 'carmin_sesion=1', other]) {
    assert.equal((await get('/', bad)).status, 303);
  }
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 366 * 864e5 });
  assert.equal((await get('/', good)).status, 303);
});
test('sin código configurado, o si es corto, no entra nadie', async () => {
  for (const c of [undefined, '', 'corto', ' con-espacio-delante']) {
    assert.equal((await get('/', undefined, env({ CODIGO: c }))).status, 503);
    assert.equal((await enter(c ?? '', env({ CODIGO: c }))).status, 503);
  }
});
test('demasiados intentos se frenan aunque el código sea correcto', async () => {
  const r = await enter(CODIGO, env({ INTENTOS: { limit: async () => ({ success: false }) } }));
  assert.equal(r.status, 429);
  assert.equal(r.headers.get('Set-Cookie'), null);
});
test('los archivos con @ en el nombre llegan sin redirección', async () => {
  const cookie = cookieOf(await enter(CODIGO));
  const ASSETS = { fetch: async (r) => {
    const { pathname } = new URL(r.url);
    const to = pathname === '/index.html' ? '/' : pathname.replaceAll('@', '%40');
    return to === pathname ? new Response(pathname) : new Response(null, { status: 307, headers: { Location: to } });
  } };
  const r = await get('/a/icono@2x.png', cookie, env({ ASSETS }));
  assert.equal(r.status, 200);
  assert.equal(await r.text(), '/a/icono%402x.png');
  assert.equal((await get('/index.html', cookie, env({ ASSETS }))).status, 307);
});
