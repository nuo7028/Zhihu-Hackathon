import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
const assets = {};
for (const [url, file, type] of [
  ['/', 'index.html', 'text/html'],
  ['/style.css', 'style.css', 'text/css'],
  ['/pk-type.css', 'pk-type.css', 'text/css'],
  ['/pk-theme.css', 'pk-theme.css', 'text/css'],
  ['/riemann.js', 'riemann.js', 'text/javascript'],
  ['/programmer.js', 'programmer.js', 'text/javascript'],
  ['/nvidia.js', 'nvidia.js', 'text/javascript'],
  ['/stage.js', 'stage.js', 'text/javascript'],
  ['/gta6.js', 'gta6.js', 'text/javascript'],
  ['/fish.js', 'fish.js', 'text/javascript'],
  ['/riemann-pk.js', 'riemann-pk.js', 'text/javascript'],
  ['/debates.js', 'debates.js', 'text/javascript'],
  ['/app.js', 'app.js', 'text/javascript']
]) {
  assets[url] = [type, await readFile(new URL('../dist/' + file, import.meta.url), 'utf8')];
}
const page = assets['/'];
for (const [url, [, body]] of Object.entries(assets)) {
  if (url === '/') continue;
  const file = url.slice(1);
  const fingerprint = createHash('sha256').update(body).digest('hex').slice(0, 12);
  page[1] = page[1].replaceAll(`"${file}"`, `"${file}?v=${fingerprint}"`);
}
const service = await readFile(new URL('./service.mjs', import.meta.url), 'utf8');
const demoFeeds = JSON.parse(await readFile(new URL('./demo-feeds.json', import.meta.url), 'utf8'));
const output = new URL('../dist/server/', import.meta.url);
await mkdir(output, {recursive: true});
await writeFile(new URL('index.js', output), service + '\nexport default createWorker(' +
  JSON.stringify(assets) + ', ' + JSON.stringify(demoFeeds) + ');\n');
