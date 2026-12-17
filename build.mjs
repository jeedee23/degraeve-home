import { readFileSync, mkdirSync, writeFileSync, copyFileSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const source = readFileSync('home.json', 'utf8');
const home = JSON.parse(source);
const template = readFileSync('index.html', 'utf8');
const latest = readdirSync('.').filter(name => /^structure-\d{10}\.json$/.test(name)).sort().at(-1);
assert.equal(latest, `structure-${home.structure}.json`);
assert(source === readFileSync(latest, 'utf8'), 'home.json must match the latest snapshot');
assert.deepEqual(home.pages.home.tiles.slice(0, 3), ['huis', 'tuinhuis', 'buitenhuis']);

const icons = {
  house: 'M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10',
  shed: 'M2 9 12 4l10 5M4 9v12h16V9M8 21V11h8v10M8 14h8m-8 3h8',
  tree: 'M12 2 5 11h3l-5 6h18l-5-6h3ZM12 17v5',
  bulb: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM9 20h6m-5 2h4',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  battery: 'M2 6h17v12H2ZM22 10v4M6 10v4m4-4v4',
  archive: 'M3 3h18v18H3ZM3 12h18M10 7h4m-4 9h4',
  tools: 'M14 4a6 6 0 0 0-6 8l-6 6 4 4 6-6a6 6 0 0 0 8-7l-4 4-5-5Z',
  sofa: 'M5 11V6h14v5M3 10h4v4h10v-4h4v9H3ZM6 19v2m12-2v2',
  thermometer: 'M9 13V5a3 3 0 1 1 6 0v8a5 5 0 1 1-6 0ZM12 9v9',
  snowflake: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
  air: 'M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 17h5a2 2 0 1 1-2 2',
  laser: 'M7 3h10v6l-5 4-5-4ZM12 13v5M3 21h18M6 15l2 2m10-2-2 2',
  mill: 'M3 21V3h18v18M2 21h20M8 3v6h8V3M12 9v5M7 17h10'
};
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const output = new Map();
const redirects = new Map();
const internalPath = /^\/(?:[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*)?$/;
function screen(route, label, body) {
  assert(internalPath.test(route), `Invalid path: ${route}`);
  const heading = escape(label);
  const nav = route === '/'
    ? '<svg class="brand" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="13"/><path d="M8 29 20 9l12 20M14 29l6-10 6 10"/></svg>'
    : '<nav><a id="back" href="/"><span aria-hidden="true">‹</span> Terug</a><a href="/">Start</a></nav>';
  const html = template.replaceAll('{{title}}', () => heading)
    .replace('<!-- navigation -->', () => nav)
    .replace('<!-- content -->', () => body);
  assert(!output.has(route) || output.get(route) === html, `Conflicting pages at ${route}`);
  output.set(route, html);
}

function tile(id, page) {
  const item = home.tiles[id];
  assert(item, `Unknown tile: ${id}`);
  if (item.visible === false || item.roles) return '';
  const { type, target, icon } = item;
  let route, label;
  if (type === 'area' || type === 'page') {
    const destination = type === 'area' ? home.areas[target].page : target;
    assert(home.pages[destination], `Unknown page: ${destination}`);
    route = destination === 'home' ? '/' : `/${destination}`;
    label = type === 'area' ? home.areas[target].label : home.pages[target].label;
  } else if (type === 'application') {
    const app = home.applications[target];
    ({ path: route, label } = app);
    if (app.redirect) {
      const url = new URL(app.redirect);
      assert(url.protocol === 'https:' && !url.username && !url.password && !/\s/.test(app.redirect),
        `Invalid application redirect: ${target}`);
      for (const path of [route, ...(app.aliases ?? [])]) {
        assert(internalPath.test(path) && path !== '/', `Invalid application path: ${path}`);
        assert(!redirects.has(path) || redirects.get(path) === url.href, `Conflicting redirect: ${path}`);
        redirects.set(path, url.href);
      }
    } else {
      screen(route, label, '<p>Niet beschikbaar in de openbare versie.</p>');
    }
  } else {
    assert(['function', 'status'].includes(type), `Unsupported public tile: ${id}`);
    const fn = home.functions[target];
    label = fn.label;
    const scope = fn.areas.length > 1 && fn.areas.find(area => home.areas[area].page === page);
    route = scope ? `/${page}/${target}` : `/${target}`;
    const controls = (fn.controls ?? []).map(({ type, label }) => {
      const name = escape(label);
      if (type === 'toggle') return `<div class="control">${name}<button disabled>Aan / Uit</button></div>`;
      assert.equal(type, 'brightness');
      return `<label>Helderheid<input aria-label="${name} helderheid" type="range" disabled></label>`;
    }).join('');
    screen(route, scope ? `${home.areas[scope].label} · ${label}` : label, `<p>Niet gekoppeld</p>${controls}`);
  }
  return `<a class="tile" href="${route}"><svg class="icon ${escape(icon)}" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[icon] ?? icons.house}"/></svg><span>${escape(label)}</span></a>`;
}

for (const [id, page] of Object.entries(home.pages)) {
  const cards = page.tiles.map(key => tile(key, id));
  if (id === 'home') {
    const shortcuts = cards.slice(3).join('');
    screen('/', home.site.title, `<div class="grid areas">${cards.slice(0, 3).join('')}</div>
      ${shortcuts ? `<h2>Snelkoppelingen</h2><div class="grid">${shortcuts}</div>` : ''}`);
  } else {
    screen(`/${id}`, page.label, cards.some(Boolean) ? `<div class="grid">${cards.join('')}</div>` : '<p>Nog geen functies.</p>');
  }
}

mkdirSync('dist', { recursive: true });
const rules = Array.from(redirects, ([path, destination]) => {
  assert(!output.has(path), `Redirect conflicts with page: ${path}`);
  return `${path} ${destination} 302\n`;
});
writeFileSync('dist/_redirects', rules.join(''));
for (const file of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (file.isFile() && (file.name.endsWith('.html') || file.name === 'style.css')) unlinkSync(join(file.parentPath, file.name));
}
for (const [route, html] of output) {
  const file = join('dist', route === '/' ? 'index.html' : `${route.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
for (const asset of ['css/style.css', 'jscript/navigation.js']) {
  mkdirSync(join('dist', dirname(asset)), { recursive: true });
  copyFileSync(asset, join('dist', asset));
}
console.log(`Generated ${output.size} public screens for ${home.structure}`);
