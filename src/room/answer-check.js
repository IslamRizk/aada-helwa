// تصحيح الإجابة المكتوبة. النتيجة: right صح، wrong غلط، unsure الباقيين يصوّتوا

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const NUMBER_WORDS = {
  واحد: 1,
  اتنين: 2,
  اثنين: 2,
  اثنان: 2,
  تلاته: 3,
  ثلاثه: 3,
  اربعه: 4,
  خمسه: 5,
  سته: 6,
  سبعه: 7,
  تمانيه: 8,
  ثمانيه: 8,
  تسعه: 9,
  عشره: 10,
  حداشر: 11,
  اتناشر: 12,
  تلتاشر: 13,
  اربعتاشر: 14,
  خمستاشر: 15,
  ستاشر: 16,
  سبعتاشر: 17,
  تمنتاشر: 18,
  تسعتاشر: 19,
  عشرين: 20,
  تلاتين: 30,
  ثلاثين: 30,
  اربعين: 40,
  خمسين: 50,
  ستين: 60,
  سبعين: 70,
  تمانين: 80,
  ثمانين: 80,
  تسعين: 90,
  ميه: 100,
  مايه: 100,
  الف: 1000,
};
// كلمات ما بتغيّرش الإجابة
const FILLERS = new Set([
  'سيدنا',
  'السيده',
  'سيده',
  'الصحابي',
  'الفنان',
  'الفنانه',
  'النبي',
  'الملك',
  'سوره',
  'مدينه',
  'دوله',
  'فيلم',
  'مسلسل',
  'هو',
  'هي',
  'يا',
  'سنه',
]);

const simplify = (text) =>
  text
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => ARABIC_DIGITS.indexOf(d))
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '') // التشكيل والتطويل
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim();

function toWords(text) {
  const words = simplify(text).split(/\s+/).filter(Boolean);
  const useful = words.filter((w) => !FILLERS.has(w));
  return (useful.length ? useful : words).map((w) => (w.length > 4 ? w.replace(/^ال/, '') : w));
}

const compact = (words) => words.join('');

// كام حرف لازم يتغير عشان الكلمتين يبقوا زي بعض (Levenshtein)
export function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

// كل ما الكلمة أطول، نسامح في غلطات أكتر
const allowedMistakes = (length) => (length >= 8 ? 2 : length >= 5 ? 1 : 0);

function readNumber(text) {
  const words = simplify(text).split(/\s+/);
  const digits = words.join(' ').match(/\d+([.]\d+)?/);
  if (digits) return Number(digits[0]);
  const known = words.map((w) => NUMBER_WORDS[w.replace(/^و/, '')] ?? NUMBER_WORDS[w]);
  return known.length && known.every((n) => n !== undefined) ? known.reduce((a, b) => a + b, 0) : null;
}

function compareNumbers(typed, answer) {
  const number = readNumber(typed);
  if (number === null) return 'unsure';
  return number === Number(simplify(answer)) ? 'right' : 'wrong';
}

function compareText(typedWords, answer, wrongWords) {
  const answerWords = toWords(answer);
  const typed = compact(typedWords);
  const target = compact(answerWords);
  if (typed === target) return 'right';

  const mistakes = editDistance(typed, target);
  if (mistakes <= allowedMistakes(target.length)) return 'right';

  // كتب الإجابة ومعاها كلام زيادة
  if (typedWords.length > answerWords.length && answerWords.every((w) => typedWords.includes(w))) {
    return typedWords.length - answerWords.length <= 2 ? 'right' : 'unsure';
  }

  // كتب جزء منها. الاسم الأخير لوحده يكفي («حافظ») لو مفيش اختيار تاني بنفس الاسم
  const close = (a, b) => editDistance(a, b) <= allowedMistakes(b.length);
  const isPart = typedWords.every((t) => answerWords.some((w) => close(t, w)));
  if (isPart && typed.length >= 3) {
    const last = answerWords.at(-1);
    const shared = wrongWords.some((words) => words.at(-1) === last);
    return typedWords.length === 1 && close(typedWords[0], last) && last.length >= 4 && !shared ? 'right' : 'unsure';
  }

  const similarity = 1 - mistakes / Math.max(typed.length, target.length);
  return similarity >= 0.6 ? 'unsure' : 'wrong';
}

// accepted: كل الإجابات الصح. wrongChoices: الاختيارات الغلط، عشان «مالي» ما تتحسبش «بالي»
export function checkAnswer(typed, accepted, wrongChoices = []) {
  if (!simplify(typed)) return 'wrong';
  const typedWords = toWords(typed);
  const wrongWords = wrongChoices.map(toWords);
  const verdicts = accepted.map((answer) => {
    if (/^[\d.%]+$/.test(answer)) return compareNumbers(typed, answer.replace('%', ''));
    // كتب بالإنجليزي والإجابة بالعربي أو العكس: الناس تحكم
    if (/[a-z]/.test(simplify(typed)) !== /[a-z]/.test(simplify(answer))) return 'unsure';
    return compareText(typedWords, answer, wrongWords);
  });
  const exact = accepted.some((answer) => compact(toWords(answer)) === compact(typedWords));
  if (exact) return 'right';
  if (wrongWords.some((words) => compact(words) === compact(typedWords))) return 'wrong';
  if (verdicts.includes('right')) return 'right';
  return verdicts.includes('unsure') ? 'unsure' : 'wrong';
}
