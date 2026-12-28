// وشوش اللاعيبة: كل وش لون بشرة ولون هدوم وشكل
const YELLOW = '#ffcb2e';
const CREAM = '#fff8e6';

const DARK = '#2a1210';

export const AVATARS = [
  { skin: '#d99a6c', clothes: '#c2281a', style: 'hair' },
  { skin: '#c98a5c', clothes: '#2a4a6b', style: 'tarboosh' },
  { skin: '#e3ab80', clothes: '#8a2a5b', style: 'hijab' },
  { skin: '#e3ab80', clothes: '#0b6b50', style: 'hijab' },
  { skin: '#e0a375', clothes: '#1b5f8c', style: 'cap' },
  { skin: '#c98a5c', clothes: '#4b4a9c', style: 'beard' },
  { skin: '#d99a6c', clothes: '#8f5410', style: 'glasses' },
  { skin: '#e3ab80', clothes: '#b8420f', style: 'girl' },
];

// اللي بيترسم فوق الوش: شعر أو طربوش أو دقن
const HEADWEAR = {
  hair: `<path d="M25 46Q22 16 50 16t25 30Q70 32 58 32 40 36 32 32q-6 4-7 14" fill="${DARK}"/>`,
  girl: `<path d="M27 42Q30 20 50 20t23 22Q54 38 46 28 40 40 27 42" fill="${DARK}"/>`,
  tarboosh: `<path d="M30 30 34 5h32l4 25q-20 7-40 0" fill="#c2281a"/><path d="M50 5q18 0 20 18" stroke="${DARK}" stroke-width="3" fill="none"/><path d="M36 58q7-8 14-2 7-6 14 2-7 5-14 1-7 4-14-1" fill="${DARK}"/>`,
  cap: `<path d="M25 36Q26 14 50 14t25 22z" fill="${YELLOW}"/><path d="M22 34h42v6H18q0-6 4-6" fill="#c2281a"/>`,
  beard: `<path d="M26 48q0 30 24 32 24-2 24-32-5 10-12 9-12-4-24 0-7 1-12-9" fill="${DARK}"/><path d="M26 42Q24 18 50 18t24 24Q66 30 50 31t-24 11" fill="${DARK}"/>`,
  glasses: `<path d="M26 42Q24 18 50 18t24 24Q70 32 50 32t-24 10" fill="#8b8078"/>`,
  hijab: '',
};

const hijabBack = (color) =>
  `<path d="M20 86Q14 12 50 12t30 74Q50 98 20 86" fill="${color}"/><path d="M50 12q36 0 30 74-8 4-16 6 10-50-14-80" fill="#0002"/>`;
const longHair = `<path d="M22 78Q12 14 50 14t28 64z" fill="${DARK}"/>`;
const neckAndEars = (skin) =>
  `<path d="M41 66h18v12q-9 8-18 0z" fill="${skin}"/><circle cx="26" cy="50" r="6" fill="${skin}"/><circle cx="74" cy="50" r="6" fill="${skin}"/>`;
const eyes = `<circle cx="41" cy="48" r="3.2" fill="${DARK}"/><circle cx="59" cy="48" r="3.2" fill="${DARK}"/>`;
const glasses = `<g fill="none" stroke="${DARK}" stroke-width="2.5"><circle cx="41" cy="48" r="8"/><circle cx="59" cy="48" r="8"/></g>`;

export function face(index) {
  const { skin, clothes, style } = AVATARS[index % AVATARS.length];
  const hijab = style === 'hijab';
  return [
    '<svg viewBox="0 0 100 100" aria-hidden="true">',
    `<path d="M12 100q2-28 38-28t38 28z" fill="${clothes}"/>`,
    hijab ? hijabBack(clothes) : '',
    style === 'girl' ? longHair : '',
    hijab ? '' : neckAndEars(skin),
    `<ellipse cx="50" cy="48" rx="${hijab ? 21 : 24}" ry="${hijab ? 25 : 28}" fill="${skin}"/>`,
    HEADWEAR[style],
    eyes,
    style === 'glasses' ? glasses : '',
    `<path d="M42 62q8 7 16 0" stroke="${style === 'beard' ? CREAM : DARK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    '</svg>',
  ].join('');
}

// وشين جنب بعض، للفرق
export function teamFace(index) {
  const front = face(index).replace('<svg ', '<svg x="38" y="14" width="62" height="62" ');
  const back = face(index + 3).replace('<svg ', '<svg x="0" y="32" width="68" height="68" ');
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${front}${back}</svg>`;
}
