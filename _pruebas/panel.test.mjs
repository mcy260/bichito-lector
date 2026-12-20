// Prueba del panel (admin.html) y del catalogo publico (script.js).
// La carpeta empieza con "_" para que GitHub Pages (Jekyll) no la publique.
// Correr: node --test "_pruebas/*.test.mjs"
// Prueba de punta a punta (con Chrome y GitHub simulado): ver el informe de seguridad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const admin = fs.readFileSync(path.join(repo, 'admin.html'), 'utf8');
const script = fs.readFileSync(path.join(repo, 'script.js'), 'utf8');

// Saca del panel las dos funciones de seguridad y las corre aparte.
const fuente = admin.match(/const esc = [^\r\n]+/)[0] + '\n' + admin.match(/function urlImagenSegura\(u\) \{[\s\S]*?\r?\n    \}/)[0];
const ctx = { location: { href: 'https://bichitolector.com/admin.html' }, URL };
vm.runInNewContext(fuente + '\nthis.esc = esc; this.urlImagenSegura = urlImagenSegura;', ctx);

test('esc() escapa lo que podria abrir una etiqueta o un atributo', () => {
  assert.equal(ctx.esc('x" onerror="alert(1)'), 'x&quot; onerror=&quot;alert(1)');
  assert.equal(ctx.esc("<img src=x onerror='a'>&"), '&lt;img src=x onerror=&#39;a&#39;&gt;&amp;');
  assert.equal(ctx.esc(undefined), '');
});

test('la portada solo acepta rutas del sitio, http(s) o la foto achicada', () => {
  assert.equal(ctx.urlImagenSegura('img/portada.jpg'), 'img/portada.jpg');
  assert.equal(ctx.urlImagenSegura('img/libros/a-1.jpg'), 'img/libros/a-1.jpg');
  assert.equal(ctx.urlImagenSegura('https://bichitolector.com/img/x.jpg'), 'https://bichitolector.com/img/x.jpg');
  assert.equal(ctx.urlImagenSegura('data:image/jpeg;base64,AAAA'), 'data:image/jpeg;base64,AAAA');
  assert.equal(ctx.urlImagenSegura('javascript:alert(1)'), '');
  assert.equal(ctx.urlImagenSegura(' java\tscript:alert(1)'), '');
  assert.equal(ctx.urlImagenSegura('data:text/html,<script>'), '');
});

test('el panel pinta la portada escapada y no interpola datos del libro sin esc()', () => {
  assert.match(admin, /<img src="\$\{esc\(portada\)\}"/);
  // el unico ${libro.…} permitido es el si/no del audiolibro (no pinta texto)
  assert.doesNotMatch(admin, /\$\{libro\.(?!audiolibro \?)/);
});

test('el panel pide un token con vencimiento y lo avisa en pantalla', () => {
  assert.doesNotMatch(admin, /la más larga/);
  assert.match(admin, /Expiración: <strong>90 días<\/strong>/);
  assert.match(admin, /token <strong>con vencimiento<\/strong>/);
});

test('el catalogo publico no acepta links javascript: ni data:', () => {
  const chequeo = script.match(/try \{ linkSeguro = ([^;]+); \}/)[1];
  const seguro = (link) => vm.runInNewContext(chequeo, { libro: { link }, location: { href: 'https://bichitolector.com/' }, URL });
  assert.equal(seguro('https://www.amazon.com/dp/B0GFK696QH'), true);
  assert.equal(seguro('cordelia.html'), true);
  assert.equal(seguro('javascript:alert(1)'), false);
  assert.equal(seguro(' java\tscript:alert(1)'), false);
  assert.equal(seguro('data:text/html,hola'), false);
  assert.equal(seguro(''), false);
});
