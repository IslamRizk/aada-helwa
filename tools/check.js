// بيفحص كل الأسئلة: npm run check
// node tools/check.js 5 بيطبع كمان 5 عينات من كل مستوى
import { categories, countQuestions } from '../src/questions/index.js';
import { buildFromDisk } from './questions.js';

const samples = Number(process.argv[2] ?? 0);
const skipped = buildFromDisk();
let problems = 0;
const report = (kind, question) => {
  problems++;
  console.log(kind, question.join(' | '));
};

const isBroken = (q) =>
  q.length !== 5 || new Set(q.slice(1)).size !== 4 || q.some((text) => !text || /undefined|\{\}|NaN/.test(text));

for (const category of categories) {
  const all = category.questions.flat();
  console.log(category.id, category.questions.map((level) => level.length).join('/'), all.length);
  for (const q of all) if (isBroken(q)) report('BAD', q);

  // نفس السؤال موجود مرتين، وإجابة واحد منهم محطوطة كغلط في التاني
  const answers = new Map();
  for (const [question, answer] of all) answers.set(question, (answers.get(question) ?? new Set()).add(answer));
  for (const q of all) if (q.slice(2).some((wrong) => answers.get(q[0]).has(wrong))) report('CONFLICT', q);

  for (const level of category.questions) {
    for (let i = 0; i < samples && level.length; i++) {
      console.log('  ', level[Math.floor(Math.random() * level.length)].join(' | '));
    }
  }
}
console.log('TOTAL', countQuestions());
if (skipped.length) console.log('اتشالت عشان اختياراتها قليلة:\n' + skipped.map((q) => '  ' + q).join('\n'));
if (problems) process.exitCode = 1;
