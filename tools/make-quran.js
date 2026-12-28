// بيولّد assets/questions/quran-ayat.json من حزمة quran-json (الرسم العثماني)، والتنوين المتتابع بيتحوّل للتنوين العادي عشان يظهر في كل الخطوط. قبل التشغيل: npm i --no-save quran-json
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const q = createRequire(import.meta.url)('quran-json/dist/quran.json');
const plain = (t) =>
  t
    .normalize('NFD')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[ٱأإآ]/g, 'ا');
const cnt = {};
q.forEach((s) => s.verses.forEach((v) => (cnt[plain(v.text)] = (cnt[plain(v.text)] || 0) + 1)));
const firsts = {};
q.forEach((s) => {
  const k = plain(s.verses[0].text);
  firsts[k] = (firsts[k] || 0) + 1;
});
const FAM = [18, 19, 20, 36, 55, 56, 57, 59, 67, 68, 71, 73, 76];
const out = q.map((s) => {
  const o = {
      n: { النبإ: 'النبأ', الإنشقاق: 'الانشقاق', الإنفطار: 'الانفطار', الإنسان: 'الإنسان' }[s.name] || s.name,
      c: s.total_verses,
    },
    v = s.verses.map((x) =>
      x.text
        .replace(/\u0657/g, '\u064b')
        .replace(/\u065e/g, '\u064c')
        .replace(/\u0656/g, '\u064d'),
    );
  const f = v[0];
  if (f.length <= 130 && firsts[plain(f)] === 1 && s.id !== 1)
    o.o = { t: f, k: plain(f).includes(plain(s.name).replace(/^ال/, '')) ? 1 : 0 };
  if (s.id >= 78 || s.id === 1) {
    const ok = [];
    for (let i = 0; i < v.length - 1; i++)
      if (cnt[plain(v[i])] === 1 && v[i].length < 95 && v[i + 1].length < 95) {
        const w = [
          ...new Set(v.filter((x, j) => j !== i && j !== i + 1 && x.length < 95 && plain(x) !== plain(v[i + 1]))),
        ];
        if (w.length >= 3)
          ok.push([
            v[i],
            v[i + 1],
            w.sort((a, b) => Math.abs(a.length - v[i + 1].length) - Math.abs(b.length - v[i + 1].length)).slice(0, 3),
          ]);
      }
    const m = 6,
      st = Math.max(1, ok.length / m);
    o.nx = [];
    for (let k = 0; k < Math.min(m, ok.length); k++) o.nx.push(ok[Math.floor(k * st)]);
  }
  if (FAM.includes(s.id)) {
    const c = v.filter(
      (x, j) => j > 0 && cnt[plain(x)] === 1 && x.length > 40 && x.length < 150 && !plain(x).includes(plain(s.name)),
    );
    const st = Math.max(1, c.length / 8);
    o.v = [];
    for (let k = 0; k < Math.min(8, c.length); k++) o.v.push(c[Math.floor(k * st)]);
  }
  // للمستحيل: رقم الآية، واختيارات من نفس السورة
  if ([18, 36, 55, 56, 67, 19, 50, 53].includes(s.id)) {
    const c = v.map((x, j) => [x, j + 1]).filter(([x, n]) => n > 9 && cnt[plain(x)] === 1 && x.length < 90);
    o.no = [2, 5, 8, 11, 14]
      .map((d) => Math.min(c.length - 2, Math.max(2, Math.floor((c.length * d) / 16))))
      .filter((i, k, a) => i > 1 && a.indexOf(i) === k)
      .map((i) => {
        const [x, n] = c[i];
        return [n, x, [c[i - 2], c[i + 1], c[i - 1]].map((z) => z[0])];
      });
  }
  return o;
});
writeFileSync(
  new URL('../assets/questions/quran-ayat.json', import.meta.url),
  '[\n' + out.map((s) => JSON.stringify(s)).join(',\n') + '\n]\n',
);
