// اختيار الإجابات الغلط لكل سؤال

// عشوائية ثابتة: نفس النص بيدي نفس الترتيب كل مرة، فالاختيارات ما بتتغيرش بين مرة والتانية
function seededRandom(text) {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.codePointAt(0), 16777619) >>> 0;
  return () => {
    h = (Math.imul(h ^ (h >>> 15), h | 1) + 0x6d2b79f5) >>> 0;
    const t = h ^ (h >>> 14);
    return (t >>> 0) / 4294967296;
  };
}

function shuffled(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// لو الإجابة رقم، ناخد أقرب 5 أرقام ليها
function nearest(answer, pool) {
  if (!/^\d/.test(answer)) return pool;
  const distance = (x) => Math.abs(parseInt(x) - parseInt(answer));
  return [...pool].sort((x, y) => distance(x) - distance(y)).slice(0, 5);
}

const FEMALE_NAMES =
  /^(السيدة|أم(?! القرى)|سمية|نسيبة|أسماء|تماضر|رُفيدة|فاطمة|صفية|خديجة|عائشة|حفصة|سودة|زينب|جويرية|ميمونة|آمنة|حليمة|رقية|ثويبة|الشيماء|هاجر|سارة|آسية|بلقيس|هند|لبابة|خولة|مارية|أمامة|أميمة|شادية|وردة|نجاة|صباح|فايزة|ليلى|أسمهان|عفاف|شريفة|هدى|عايدة|رجاء|فيروز|سعاد|فاتن|سناء|آمال|بوسي|سهير|إسعاد|صابرين|نادية|منى|عبلة|نجوى|تحية|نجمة|زوزو|إنعام|لطيفة|حتشبسوت|كليوباترا|نفرتيتي|نفرتاري|تي$|شجر الدر|ماري كوري|سيرينا|أنس جابر|فريال|جيانا|هداية|نور الشربيني|رنيم|فريدة|سيمون|ناديا|عبير|نيكول|كاتي|لاريسا|نوال|غادة|نيللي|يسرا|ياسمين|دنيا|منة|زينة|مي |حنان|نور$|مايا|رحمة|سماح)/;

// الاختيارات الغلط من نفس النوع (ست مع ستات وراجل مع رجالة) عشان الإجابة ما تبانش
export function sameGender(answer, pool, nameOf = (x) => x) {
  const female = FEMALE_NAMES.test(answer);
  const matching = pool.filter((x) => FEMALE_NAMES.test(nameOf(x)) === female);
  return new Set(matching.map(nameOf)).size >= 3 ? matching : pool;
}

// بترجع 3 إجابات غلط، أو أقل لو الاختيارات مش كفاية
export function pickWrongAnswers(question, answer, pool) {
  const candidates = [...new Set(pool)].filter((x) => x !== answer);
  return shuffled(nearest(answer, sameGender(answer, candidates)), seededRandom(question + answer)).slice(0, 3);
}
