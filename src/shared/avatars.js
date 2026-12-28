// وشوش اللاعيبة. الشكل بيتحفظ وبيتبعت كنص من 7 أرقام، رقم لكل جزء بالترتيب اللي في PARTS
// عايز تضيف اختيار؟ ضيفه في آخر القايمة بتاعته، عشان الأشكال المحفوظة ما تتلخبطش (لحد 10 لكل جزء)

export const PARTS = [
  {
    id: 'top',
    name: 'الشعر',
    options: [
      { name: 'قصير', value: 'short' },
      { name: 'لورا', value: 'back' },
      { name: 'خفيف', value: 'thin' },
      { name: 'طويل', value: 'long' },
      { name: 'لحد الكتف', value: 'bob' },
      { name: 'حجاب', value: 'hijab' },
    ],
  },
  {
    id: 'hair',
    name: 'لونه',
    options: [
      { name: 'أسود', value: '#1d1614' },
      { name: 'بني', value: '#5a3826' },
      { name: 'رمادي', value: '#4d4a4a' },
      { name: 'أبيض', value: '#c4c6ca' },
    ],
  },
  {
    id: 'skin',
    name: 'البشرة',
    options: [
      { name: 'فاتحة', value: ['#efc8a8', '#cf9c79', '#c07468'] },
      { name: 'قمحي', value: ['#e2b08c', '#bd8460', '#b4695a'] },
      { name: 'أسمر', value: ['#c68f68', '#9c6845', '#96503f'] },
      { name: 'أسمر غامق', value: ['#8d5a3e', '#69402b', '#6f3a30'] },
    ],
  },
  {
    id: 'face',
    name: 'الدقن',
    options: [
      { name: 'من غير', value: '' },
      { name: 'شنب', value: 'stache' },
      { name: 'دقن', value: 'beard' },
    ],
  },
  {
    id: 'glasses',
    name: 'نضارة',
    options: [
      { name: 'من غير', value: false },
      { name: 'نضارة', value: true },
    ],
  },
  {
    id: 'wear',
    name: 'اللبس',
    options: [
      { name: 'بدلة كحلي', value: ['suit', '#1f3a5a', '#7d2f2b'] },
      { name: 'بدلة سودا', value: ['suit', '#2b2f3a', '#b98530'] },
      { name: 'قميص رمادي', value: ['open', '#3b4654'] },
      { name: 'قميص أبيض', value: ['open', '#e9e6df'] },
      { name: 'قميص بني', value: ['open', '#6b5138'] },
      { name: 'أخضر', value: ['crew', '#2f5d50'] },
      { name: 'نبيتي', value: ['crew', '#8a3a3a'] },
      { name: 'بنفسجي', value: ['crew', '#5d4560'] },
    ],
  },
  {
    id: 'bg',
    name: 'خلفية',
    options: [
      { name: 'أزرق', value: '#c9d3de' },
      { name: 'رملي', value: '#d9cdb8' },
      { name: 'وردي', value: '#dccfd3' },
      { name: 'أخضر', value: '#d5dccf' },
    ],
  },
];

// أشكال جاهزة للي ما عملش وشه
const PRESETS = ['0010000', '1221021', '5010072', '3100053', '0022030', '2312143', '5020151', '1032011', '4100060'];
export const presetAvatar = (index) => PRESETS[index % PRESETS.length];

const isValid = (code) =>
  typeof code === 'string' &&
  code.length === PARTS.length &&
  PARTS.every(({ options }, i) => /\d/.test(code[i]) && options[code[i]]);

// أي حاجة جاية من موبايل تاني أو من لعبة قديمة (كان رقم من 0 لـ7) بتعدي من هنا قبل ما تترسم
export const cleanAvatar = (code) => (isValid(code) ? code : presetAvatar(Math.abs(Math.trunc(Number(code))) || 0));

export const withPart = (code, part, option) => {
  const digits = [...cleanAvatar(code)];
  digits[part] = option;
  return digits.join('');
};
// الدقن والشنب مع الشعر القصير بس
export function randomAvatar() {
  const digits = PARTS.map(({ options }) => Math.floor(Math.random() * options.length));
  if (['long', 'bob', 'hijab'].includes(PARTS[0].options[digits[0]].value)) digits[3] = 0;
  return digits.join('');
}

// الرسم طبقات فوق بعض، وكل طبقة بتظهر لو شرطها اتحقق
/* prettier-ignore */
const LAYERS = [
  (c) => `<rect width="120" height="120" fill="${c.bg}"/><path d="M72 0h48v120H92C104 84 98 34 72 0z" fill="#000000" fill-opacity="0.05"/>`,
  (c) => c.top === 'long' && `<path d="M38 50C35 26 45 12 61 12c17 0 26 14 23.5 38-1 14 3 24 7 34-8 8-20 10-31 10S36 92 29 84c5-10 10-20 9-34z" fill="${c.hair}"/><path d="M74 60c4 12 3 24 0 33 7-1 13-4 17-9-4-10-8-20-7-34z" fill="#000000" fill-opacity="0.2"/>`,
  (c) => c.top === 'bob' && `<path d="M37 60C33 30 43 12 61 12c18 0 27 18 23 48-1 7-3 11-6 14H43c-4-3-5-8-6-14z" fill="${c.hair}"/>`,
  (c) => `<path d="M51 60v20q9 12 18 0V60z" fill="${c.shade}"/><path d="M51 66c6 9 13 9 18 3v7c-6 6-13 4-18-3z" fill="#000000" fill-opacity="0.12"/>`,
  (c) => `<path d="M12 122c1-24 9-32 26-36l13-6q9 13 18 0l13 6c17 4 25 12 26 36z" fill="${c.shirt}"/>`,
  (c) => !c.hijab && c.wear === 'suit' && `<path d="M49.5 77q10.5 15 21 0l6.5 7-9 38H52l-9-38z" fill="#f4f6f9"/><path d="M56.5 87.5q3.5 1.5 7 0l1 5-2.5 4 4 26H54l4-26-2.5-4z" fill="${c.tie}"/><path d="M50 79l-7 4 6 14 11-4zM70 79l7 4-6 14-11-4z" fill="#ffffff"/><path d="M43 83l-6 4 1 11 6 1-4 5 15 18h-3zM77 83l6 4-1 11-6 1 4 5-15 18h3z" fill="${c.shirt}"/><path d="M37 87l1 11 6 1-4 5 15 18M83 87l-1 11-6 1 4 5-15 18" fill="none" stroke="#000000" stroke-opacity="0.28" stroke-width="1"/>`,
  (c) => !c.hijab && c.wear === 'open' && `<path d="M51 80l9 20 9-20q-9 13-18 0z" fill="${c.skin}"/><path d="M60 84c4 0 7-2 9-4l-9 20z" fill="${c.shade}"/><path d="M51 78l-8 6 7 14 10 3zM69 78l8 6-7 14-10 3z" fill="${c.shirt}"/><path d="M51 78l-8 6 7 14 10 3zM69 78l8 6-7 14-10 3z" fill="#ffffff" fill-opacity="0.16"/><path d="M60 101v21" stroke="#000000" stroke-opacity="0.2" stroke-width="1"/>`,
  (c) => !c.hijab && c.wear === 'crew' && `<path d="M50 79.5q10 15 20 0l2.5 2q-12.5 18-25 0z" fill="#ffffff" fill-opacity="0.22"/>`,
  (c) => `<path d="M84 88c14 4 22 12 23 34H90c2-14 0-25-6-34z" fill="#000000" fill-opacity="0.13"/>`,
  (c) => c.ears && `<ellipse cx="42.5" cy="48" rx="3" ry="5" fill="${c.skin}"/><ellipse cx="77.5" cy="48" rx="3" ry="5" fill="${c.shade}"/>`,
  (c) => `<path d="M43 44c0-16 8-24 17-24s17 8 17 24c0 11-1.5 17-5.5 22.5C68 71 64 73.5 60 73.5S52 71 48.5 66.5C44.5 61 43 55 43 44z" fill="${c.skin}"/><path d="M64 20.5C72.5 22 77 31 77 44c0 11-1.5 17-5.5 22.5C68 71 64 73.5 60 73.5c6-3 9.5-9 10-17 .6-9 1-24-6-36z" fill="${c.shade}" fill-opacity="0.55"/>`,
  (c) => !c.hijab && c.face === 'beard' && `<path d="M43 46c.5 4 1 8 3 11 3 2 6 0 9-1.5 3-1 7-1 10 0 3 1.5 6 3.5 9 1.5 2-3 2.5-7 3-11 1 12-1 18-5 23.5-3.5 5-8 7.5-12 7.5s-8.5-2.5-12-7.5C44 64 42 58 43 46z" fill="${c.hair}"/>`,
  (c) => !c.hijab && c.face === 'stache' && `<path d="M60 57.5c-3-1.6-7.5-.6-9.5 3.5 3 .8 6.5.3 9.5-1 3 1.3 6.5 1.8 9.5 1-2-4.1-6.5-5.1-9.5-3.5z" fill="${c.hair}"/>`,
  (c) => `<path d="M54.5 62.4q3-.8 5.5 0 2.5-.8 5.5 0-5.5 5.6-11 0z" fill="${c.lip}"/><path d="M54 62.2q6 2.8 12 0" fill="none" stroke="#3a1712" stroke-opacity="0.55" stroke-width="0.7" stroke-linecap="round"/>`,
  (c) => `<path d="M61.5 44c.3 4 1.3 7 2.3 9.5-.8 1.8-2.5 2.3-4.8 2.1 1.7-3 2-7 2.5-11.6z" fill="${c.shade}"/><path d="M57 55.3q2.7 1.7 6 .3" fill="none" stroke="#3a1712" stroke-opacity="0.35" stroke-width="0.8" stroke-linecap="round"/>`,
  (c) => `<path d="M48.5 46q3.7-3.3 7.2.2-3.6 2.2-7.2-.2zM64.3 46.2q3.5-3.5 7.2-.2-3.6 2.4-7.2.2z" fill="#f7f3ee"/><circle cx="52.2" cy="45.8" r="1.7" fill="#2b1a14"/><circle cx="68" cy="45.8" r="1.7" fill="#2b1a14"/><path d="M48.2 46q3.8-3.7 7.6.2M64.2 46.2q3.8-3.9 7.6-.2" fill="none" stroke="#24140f" stroke-width="1.1" stroke-linecap="round"/><path d="M47.5 41.2q4-2.6 8.6-.8M63.9 40.4q4.6-1.8 8.6.8" fill="none" stroke="${c.brow}" stroke-width="1.5" stroke-linecap="round"/>`,
  (c) => c.top === 'short' && `<path d="M41.5 47C38 29 46 14 62 14c15 0 21 13 17 33-1-5-2-9-4.5-13C68 35 57 33 51 27c-3 5-7 9-7.5 13-.4 3-1 5-2 7z" fill="${c.hair}"/><path d="M51 27c3-5 9-8 17-8-6 1-10 4-12 8.5-2 .5-3.5.3-5-.5z" fill="#ffffff" fill-opacity="0.13"/>`,
  (c) => c.top === 'back' && `<path d="M42 45C39 26 47 14 60 14s21 12 18 31c-.8-6-2.5-12-5.5-15-7-3.5-18-3.5-25 0-3 3-4.7 9-5.5 15z" fill="${c.hair}"/><path d="M50 28c1-5 4-9 8-11M57 27c0-4 2-8 5-10M65 27.5c0-3 1-6 3-8" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.2" stroke-linecap="round"/>`,
  (c) => c.top === 'thin' && `<path d="M41.5 48c-2-8-1-15 3-20 .5 5 .3 9-.7 13zM78.5 48c2-8 1-15-3-20-.5 5-.3 9 .7 13z" fill="${c.hair}"/>`,
  (c) => c.top === 'long' && `<path d="M42 50C39 29 47 17 58 17c-2 13-8 22-16 33zM58 17c13 0 22 12 20 33-6-8-14-19-20-33z" fill="${c.hair}"/><path d="M44 38c2-8 6-14 11-18" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.4" stroke-linecap="round"/>`,
  (c) => c.top === 'bob' && `<path d="M41 54C38 28 47 17 66 18c10 2 14 14 13 36-3-9-6-18-12-25-7 7-16 9-22 11-2 4-3 9-4 14z" fill="${c.hair}"/><path d="M47 33c5-6 12-9 19-10" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.4" stroke-linecap="round"/>`,
  (c) => c.hijab && `<path fill-rule="evenodd" d="M34 58C31 28 42 11 60 11s29 17 26 47c1 10 6 18 12 26 4 12 4 26 3 38H19c-1-12-1-26 3-38 6-8 11-16 12-26zM60 24c-10 0-16 7-16 20 0 11 1.5 17 5.5 22.5C53 71 56 73 60 73s7-2 10.5-6.5C74.5 61 76 55 76 44c0-13-6-20-16-20z" fill="${c.shirt}"/><path d="M44 44c0-13 6-20 16-20s16 7 16 20c0-15-5-23.5-16-23.5S44 29 44 44z" fill="#000000" fill-opacity="0.22"/><path d="M75 58c-3 12-9 18-15 18-14 1-26 8-33 22 12-8 26-10 38-14 10-4 14-12 17-22 3-24-4-42-16-50 20 4 23 26 20 46 1 10 6 18 12 26 4 12 4 26 3 38H84c3-20 0-42-9-64z" fill="#000000" fill-opacity="0.13"/><path d="M36 92c10-7 24-8 34-14M42 104c12-6 22-8 32-18" fill="none" stroke="#000000" stroke-opacity="0.15" stroke-width="1.2" stroke-linecap="round"/><path d="M41 34c3-9 9-15 17-17" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.5" stroke-linecap="round"/>`,
  (c) => c.glasses && `<g fill="none" stroke="#1d2430" stroke-width="1.3"><rect x="46.3" y="41.8" width="11.2" height="8.8" rx="3.6"/><rect x="62.5" y="41.8" width="11.2" height="8.8" rx="3.6"/><path d="M57.5 45q2.5-1.5 5 0M46.3 44.5l-3-1M73.7 44.5l3-1"/></g>`,
];

function colorsOf(code) {
  const c = Object.fromEntries(PARTS.map(({ id, options }, i) => [id, options[cleanAvatar(code)[i]].value]));
  const [skin, shade, lip] = c.skin;
  const [wear, shirt, tie] = c.wear;
  return {
    ...c,
    ...{ skin, shade, lip, wear, shirt, tie },
    hijab: c.top === 'hijab',
    ears: ['short', 'back', 'thin'].includes(c.top),
    brow: c.hair === '#c4c6ca' ? '#9a9b9e' : c.hair,
  };
}

export function face(code) {
  const c = colorsOf(code);
  const layers = LAYERS.map((layer) => layer(c) || '');
  return `<svg class="face" viewBox="12 5 96 96" aria-hidden="true">${layers.join('')}</svg>`;
}
