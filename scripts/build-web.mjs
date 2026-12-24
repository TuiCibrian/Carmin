// Genera en dist/ la versión web instalable, lista para usar sin conexión.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'dist';
rmSync(OUT, { recursive: true, force: true });
execSync(`npx expo export -p web --output-dir ${OUT}`, { stdio: 'inherit' });

const list = () => readdirSync(OUT, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name).replaceAll('\\', '/').slice(OUT.length));

// Algunos alojamientos no suben carpetas llamadas node_modules, y ahí va la fuente.
renameSync(`${OUT}/assets/node_modules`, `${OUT}/assets/vendor`);
for (const f of list().filter((x) => x.endsWith('.js'))) {
  const code = readFileSync(OUT + f, 'utf8');
  if (code.includes('/assets/node_modules/')) writeFileSync(OUT + f, code.replaceAll('/assets/node_modules/', '/assets/vendor/'));
}

rmSync(`${OUT}/metadata.json`, { force: true });
const files = list().sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(OUT + f));
const template = readFileSync('scripts/sw.js', 'utf8');
hash.update(template);
const version = hash.digest('hex').slice(0, 12);
// Se guarda «/» y no «/index.html», que muchos alojamientos redirigen.
const cached = files.map((f) => (f === '/index.html' ? '/' : f));
writeFileSync(`${OUT}/sw.js`, template.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(cached)));
console.log(`Versión web ${version}: ${cached.length} archivos en ${OUT}/`);
