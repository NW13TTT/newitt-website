import { readFile, writeFile } from 'node:fs/promises';
import { showcase } from './showcase.mjs';

const markup = showcase();
const page = new URL('../public/skyline.html', import.meta.url);
const existing = await readFile(page, 'utf8');
const fragment = /<section class="flight-showcase(?: cinema)?" id="explore-flights"[\s\S]*?<!-- end cinematic flights -->|<section class="flight-showcase" id="explore-flights"[\s\S]*?<\/section>/;
if (!fragment.test(existing)) throw Error('Skyline collection section was not found.');
let updated = existing.replace(fragment, () => markup + '\n<!-- end cinematic flights -->');
if (!updated.includes('/skyline-explorer/collection-player.js')) {
  updated = updated.replace('</head>', '    <script defer src="/skyline-explorer/collection-player.js"></script>\n</head>');
}
await writeFile(page, updated);
await writeFile(new URL('./public/skyline-links.html', import.meta.url), markup + '\n');
