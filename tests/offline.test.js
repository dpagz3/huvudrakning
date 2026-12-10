import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const sw = readFileSync('sw.js', 'utf8');
const list = [...sw.match(/ASSETS = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
test('allt i cachelistan finns', () => { for (const f of list) assert.ok(f === './' || existsSync(f), f); });
test('alla filer appen använder finns i cachelistan', () => {
  const need = ['index.html', 'styles.css', 'manifest.webmanifest', 'fonts/lexend.woff2',
    ...readdirSync('js').map(f => 'js/' + f), ...readdirSync('icons').map(f => 'icons/' + f)];
  for (const f of need) assert.ok(list.includes(f), f);
});
test('raderar bara egna cachar och tar inte över en öppen app', () => {
  assert.match(sw, /startsWith\(PREFIX\)/); assert.doesNotMatch(sw, /skipWaiting/);
});
test('manifestet har relativa adresser', () => {
  const m = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(m.start_url, './'); assert.equal(m.scope, './'); assert.equal(m.display, 'standalone'); assert.equal(m.lang, 'sv');
  for (const i of m.icons) assert.ok(existsSync(i.src));
});
