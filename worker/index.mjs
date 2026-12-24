// Puerta de la versión web: sin el código secreto no se entrega ningún archivo de la app.
// El código se guarda en Cloudflare como secreto CODIGO; nunca en este repositorio.
const COOKIE = 'carmin_sesion';
const YEAR = 365 * 86400; // segundos
const MIN_CODE = 10;
// El iPhone puede pedir el icono y el manifiesto sin la sesión. No contienen nada privado.
const OPEN = ['/manifest.json', '/favicon.ico', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/icon-mariposa.png', '/icon-espinas.png', '/icon-marea.png', '/icon-sintonia.png'];

const bytes = (text) => new TextEncoder().encode(text);
const keyFor = (code) => crypto.subtle.importKey('raw', bytes(code), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function sessionCookie(key) {
  const until = Math.floor(Date.now() / 1000) + YEAR;
  const sign = new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes(`sesion:${until}`)));
  const hex = [...sign].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${COOKIE}=${until}.${hex}; Path=/; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax`;
}

async function hasSession(request, key) {
  const found = (request.headers.get('Cookie') ?? '').match(/(?:^|;\s*)carmin_sesion=(\d{1,12})\.([0-9a-f]{64})(?:;|$)/);
  if (!found || Number(found[1]) < Date.now() / 1000) return false;
  const sign = Uint8Array.from(found[2].match(/../g), (h) => parseInt(h, 16));
  return crypto.subtle.verify('HMAC', key, sign, bytes(`sesion:${found[1]}`));
}

/** Compara sin que el tiempo de respuesta delate cuántos caracteres coinciden. */
async function sameCode(key, code, attempt) {
  return crypto.subtle.verify('HMAC', key, await crypto.subtle.sign('HMAC', key, bytes(attempt)), bytes(code));
}

function secure(response, cookie) {
  const out = new Response(response.body, response);
  out.headers.set('Cache-Control', 'private, no-cache');
  out.headers.set('X-Robots-Tag', 'noindex');
  out.headers.set('X-Content-Type-Options', 'nosniff');
  out.headers.set('X-Frame-Options', 'DENY');
  out.headers.set('Referrer-Policy', 'same-origin');
  if (cookie) out.headers.append('Set-Cookie', cookie);
  return out;
}

/** Cloudflare redirige los nombres con @ o corchetes a su forma codificada, y la app no guarda redirecciones. */
async function asset(request, env) {
  const response = await env.ASSETS.fetch(request);
  const to = response.headers.get('Location');
  if (response.status !== 307 || !to) return response;
  const from = new URL(request.url);
  const next = new URL(to, from);
  const same = next.origin === from.origin && next.pathname !== from.pathname && plain(next.pathname) === plain(from.pathname);
  return same ? env.ASSETS.fetch(new Request(next, request)) : response;
}
function plain(path) {
  try { return decodeURIComponent(path); } catch { return path; }
}

const goTo = (path, cookie) => secure(new Response(null, { status: 303, headers: { Location: path } }), cookie);

function page(message, status) {
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Carmin</title><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#120A0C">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#120A0C;color:#fff;font:17px/1.4 system-ui,sans-serif}
main{width:100%;max-width:340px}img{display:block;width:88px;height:88px;border-radius:20px}h1{margin:16px 0 4px;font-size:32px}p{margin:0 0 20px;color:#d8c9cc}
label{display:block;margin-bottom:6px;font-weight:600}input,button{width:100%;min-height:50px;border:0;border-radius:4px;font:inherit}
input{padding:0 14px;background:#fff;color:#120A0C}button{margin-top:14px;background:#C8102E;color:#fff;font-weight:700}
:focus-visible{outline:3px solid #F2C14E;outline-offset:2px}.error{margin:12px 0 0;color:#F2C14E}
</style></head><body><main><img src="/icon-192.png" alt=""><h1>Carmin</h1><p>Escribe el código que te han dado.</p>
<form method="post" action="/entrar"><label for="codigo">Código</label>
<input id="codigo" name="codigo" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="200" required>
${message ? `<p class="error" role="alert">${message}</p>` : ''}<button>Entrar</button></form></main></body></html>`;
  return secure(new Response(html, { status, headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  } }));
}

async function login(request, env, key) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'sin-ip';
  if (env.INTENTOS && !(await env.INTENTOS.limit({ key: ip })).success) {
    return page('Demasiados intentos. Espera un minuto y vuelve a probar.', 429);
  }
  if (!(Number(request.headers.get('Content-Length')) <= 2000)) return page('Ese código no es correcto.', 413);
  const form = await request.formData().catch(() => null);
  const attempt = form?.get('codigo');
  if (typeof attempt !== 'string' || !(await sameCode(key, env.CODIGO, attempt.trim()))) {
    return page('Ese código no es correcto.', 401);
  }
  return goTo('/', await sessionCookie(key));
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' && url.hostname.endsWith('.workers.dev')) {
      url.protocol = 'https:';
      return Response.redirect(url.href, 301);
    }
    // Sin un código válido configurado no entra nadie.
    if (typeof env.CODIGO !== 'string' || env.CODIGO.trim() !== env.CODIGO || env.CODIGO.length < MIN_CODE) {
      return secure(new Response('Carmin todavía no está disponible.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    }
    const key = await keyFor(env.CODIGO);
    const isLogin = url.pathname === '/entrar';
    if (isLogin && request.method === 'POST') return login(request, env, key);
    if (request.method !== 'GET' && request.method !== 'HEAD') return secure(new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } }));
    if (OPEN.includes(url.pathname)) return secure(await asset(request, env));
    if (!(await hasSession(request, key))) return isLogin ? page('', 200) : goTo('/entrar');
    if (isLogin) return goTo('/');
    // La app pide sw.js cada vez que se abre: así la sesión se alarga sola mientras se use.
    const renew = url.pathname === '/sw.js' || url.pathname === '/';
    return secure(await asset(request, env), renew ? await sessionCookie(key) : undefined);
  },
};
export default worker;
