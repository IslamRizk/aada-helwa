// بيبني الأسئلة من الملفات في Node، للفحص والاختبارات
import { readFileSync } from 'node:fs';
import { CATEGORIES } from '../src/core/config.js';
import { buildQuestions } from '../src/questions/index.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../assets/questions/${name}.json`, import.meta.url), 'utf8'));

export const buildFromDisk = () =>
  buildQuestions(
    CATEGORIES.map((c) => read(c.id)),
    read('quran-ayat'),
  );
