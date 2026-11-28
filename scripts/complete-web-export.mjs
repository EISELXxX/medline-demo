import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { doctors } from '../src/medline/catalog.ts';

// Give static hosts a copy of the Expo entry point for each directly opened demo route.
const index = resolve('dist/index.html');
const html = (await readFile(index, 'utf8'))
  .replace('<html lang="en">', '<html lang="ru">')
  .replace('shrink-to-fit=no', 'interactive-widget=resizes-content');
await writeFile(index, html);

const routes = ['doctors', 'appointments', 'chats', 'access', 'settings', 'notifications'];
for (const { id } of doctors) {
  routes.push('doctor/' + id, 'payment/' + id, 'chat/' + id);
}

for (const route of routes) {
  const page = resolve('dist', route + '.html');
  await mkdir(dirname(page), { recursive: true });
  await writeFile(page, html);
}
