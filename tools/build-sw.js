// بيكتب قايمة ملفات اللعبة ورقم الإصدار جوه sw.js: npm run release
// رقم الإصدار بصمة لمحتوى الملفات، فبيتغير لوحده مع أي تعديل
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FOLDERS = ['assets', 'src', 'styles'];

const filesIn = (folder) =>
  readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesIn(`${folder}/${entry.name}`) : `${folder}/${entry.name}`,
  );

const files = ['index.html', 'manifest.webmanifest', ...FOLDERS.flatMap(filesIn).sort()];
const hash = createHash('sha256');
for (const file of files) hash.update(file).update(readFileSync(join(ROOT, file)));
const version = hash.digest('hex').slice(0, 10);

const list = ['./', ...files].map((file) => `  '${file}',\n`).join('');
const worker = readFileSync(join(ROOT, 'sw.js'), 'utf8')
  .replace(/const VERSION = '.*';/, `const VERSION = '${version}';`)
  .replace(/const FILES = \[[^\]]*\];/, `const FILES = [\n${list}];`);
writeFileSync(join(ROOT, 'sw.js'), worker);
console.log(`sw.js: ${files.length} ملف، إصدار ${version}`);
