import { mkdir, copyFile, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
const files = [
  'index.html',
  'style.css',
  'app.js',
  'data.js',
  'domain.js',
  'ui.js',
  'editors.js',
  'backup.js',
  'i18n.js',
  'translations-en.js',
  'sw.js',
  'manifest.json',
  'brand.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable.png',
  '.nojekyll',
];
const output = path.resolve('dist');
if (output !== path.join(process.cwd(), 'dist')) throw Error('Unexpected build output path.');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) await copyFile(file, `dist/${file}`);
const manifest = JSON.parse((await readFile('manifest.json', 'utf8')).replace(/^\uFEFF/, ''));
if (manifest.start_url !== './' || manifest.scope !== './')
  throw Error('Pages deployment requires relative manifest paths.');
console.log(`Built ${files.length} static files in dist/. No dependencies or secrets bundled.`);
