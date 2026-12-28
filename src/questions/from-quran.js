// أسئلة الآيات والسور. النص منقول من assets/questions/quran-ayat.json من غير أي تعديل في الآيات.
// حقول كل سورة: n الاسم، c عدد الآيات، o أول آية، nx آيات ورا بعض، v آيات للتعرف على السورة، no آيات بأرقامها
const EASY = 0;
const MEDIUM = 1;
const HARD = 2;
const IMPOSSIBLE = 3;

const ayah = (text) => `<span class="ay">﴿${text}﴾</span>`;

const WELL_KNOWN = [18, 36, 55, 67]; // الكهف ويس والرحمن والملك
const COUNT_IMPOSSIBLE = [
  'النساء',
  'المائدة',
  'الأنعام',
  'الأعراف',
  'التوبة',
  'هود',
  'النحل',
  'طه',
  'المؤمنون',
  'الشعراء',
  'الصافات',
  'ص',
];
const ORDER_IMPOSSIBLE = [25, 28, 32, 34, 39, 41, 43, 45, 46, 51, 58, 61, 64, 66, 70, 74, 77];
const COUNT_NORMAL = [1, 2, 3, 12, 18, 36, 55, 56, 67, 78, 93, 94, 95, 97, 99, 103, 105, 108, 110, 112, 113, 114];

function nextSurahLevel(n) {
  if (n >= 93) return EASY;
  return n <= 20 || n >= 78 ? MEDIUM : HARD;
}
function nextAyahLevel(n) {
  if (n >= 105 || n === 1) return EASY;
  return n >= 93 ? MEDIUM : HARD;
}

export function addQuranQuestions(surahs, add) {
  const nameOf = (s) => s.n;
  const around = (i) => surahs.slice(Math.max(0, i - 9), i + 10).map(nameOf); // السور القريبة في الترتيب
  const countsNear = (c) => [c + 1, c + 2, c - 1, c + 3, c - 2];
  const quran = (level, question, answer, pool) => add({ category: 'quran', level, question, answer, pool });
  const impossible = (question, answer, pool) => add({ category: 'imp', level: IMPOSSIBLE, question, answer, pool });

  const withSamples = surahs.filter((s) => s.v).map(nameOf);
  surahs.forEach((s, i) => {
    const n = i + 1;
    if (s.o) {
      const level = s.o.k ? EASY : n >= 78 ? MEDIUM : HARD; // k: اسم السورة موجود في الآية
      quran(level, `أنهي سورة بتبدأ بـ ${ayah(s.o.t)}`, s.n, around(i));
    }
    if (i < surahs.length - 1) {
      const pool = around(i + 1).filter((x) => x !== s.n);
      quran(nextSurahLevel(n), `إيه السورة اللي بعد سورة ${s.n} في المصحف؟`, surahs[i + 1].n, pool);
    }
    for (const [current, next, wrong] of s.nx ?? []) {
      quran(nextAyahLevel(n), `في سورة ${s.n}، إيه الآية اللي بعد ${ayah(current)}`, ayah(next), wrong.map(ayah));
    }
    for (const text of s.v ?? []) {
      quran(WELL_KNOWN.includes(n) ? MEDIUM : HARD, `الآية دي من أنهي سورة؟ ${ayah(text)}`, s.n, withSamples);
    }
  });

  for (const name of COUNT_IMPOSSIBLE) {
    const { c } = surahs.find((s) => s.n === name);
    impossible(`سورة ${name} كام آية؟`, String(c), countsNear(c).map(String));
  }
  for (const s of surahs) {
    for (const [number, text, wrong] of s.no ?? []) {
      impossible(`إيه الآية رقم ${number} في سورة ${s.n}؟`, ayah(text), wrong.map(ayah));
    }
  }
  for (const n of ORDER_IMPOSSIBLE) {
    const pool = [n - 3, n - 2, n, n + 1].map((k) => surahs[k].n);
    impossible(`السورة رقم ${n} في المصحف اسمها إيه؟`, surahs[n - 1].n, pool);
  }
  for (const n of COUNT_NORMAL) {
    const { n: name, c } = surahs[n - 1];
    const pool = countsNear(c)
      .filter((x) => x > 2)
      .map(String);
    quran(n >= 93 || n === 1 ? MEDIUM : HARD, `سورة ${name} كام آية؟`, String(c), pool);
  }
}
