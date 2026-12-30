// وشوش اللاعيبة. الشكل بيتحفظ وبيتبعت كنص قصير:
//   p073           الشخصية 07 (assets/people/07.webp) على الخلفية رقم 3
//   s4f0c91b2a7de  صورة حقيقية حطها اللاعب بنفسه، شوف services/photos.service.js
// شخصية جديدة؟ صورة في assets/people بالرقم اللي بعده، وزوّد PEOPLE. الترتيب القديم ما يتغيرش
import { photoUrl } from '../services/photos.service.js';
import { escapeHtml } from './text.js';

export const PEOPLE = 26;
export const BACKGROUNDS = ['#f8d99b', '#b5dcc0', '#f3c6ba', '#b9d9e2', '#d8c4de'];

const person = (index, background) => `p${String(index).padStart(2, '0')}${background}`;
export const presetAvatar = (index) => person(index % PEOPLE, (index * 2) % BACKGROUNDS.length);

export const isPhoto = (code) => /^s[0-9a-f]{12}$/.test(code);
const isPerson = (code) => /^p\d\d[0-4]$/.test(code) && Number(code.slice(1, 3)) < PEOPLE;

// الوشوش القديمة المرسومة كانت 7 أرقام: أولهم الشعر (3 و4 طويل، 5 حجاب)، والتالت البشرة
const OLD = { men: [0, 2, 4, 6, 8, 10], women: [3, 5, 7, 11, 13], hijab: [1, 9, 24, 25] };
function fromOldFace(code) {
  const group = code[0] === '5' ? OLD.hijab : '34'.includes(code[0]) ? OLD.women : OLD.men;
  const sum = [...code].reduce((total, digit) => total + Number(digit), 0);
  return person(group[sum % group.length], sum % BACKGROUNDS.length);
}

// أي حاجة جاية من موبايل تاني أو من لعبة قديمة بتعدي من هنا قبل ما تترسم
export function cleanAvatar(code) {
  if (typeof code === 'string') {
    if (isPerson(code) || isPhoto(code)) return code;
    if (/^\d{7}$/.test(code)) return fromOldFace(code);
  }
  return presetAvatar(Math.abs(Math.trunc(Number(code))) || 0);
}

export const personOf = (code) => (isPhoto(cleanAvatar(code)) ? -1 : Number(cleanAvatar(code).slice(1, 3)));
export const backgroundOf = (code) => (isPhoto(cleanAvatar(code)) ? 0 : Number(cleanAvatar(code)[3]));
export const withPerson = (code, index) => person(index, backgroundOf(code));
export const withBackground = (code, background) => person(Math.max(0, personOf(code)), background);
export const randomAvatar = () =>
  person(Math.floor(Math.random() * PEOPLE), Math.floor(Math.random() * BACKGROUNDS.length));

// id: اللاعب ده في الأونلاين، عشان وشه ينوّر وهو بيتكلم
export function face(code, id = '') {
  const clean = cleanAvatar(code);
  const photo = isPhoto(clean);
  const src = photo ? photoUrl(clean.slice(1)) : `assets/people/${clean.slice(1, 3)}.webp`;
  return `<img class="face"${id ? ` data-voice="${escapeHtml(id)}"` : ''} src="${src}" style="background-color:${BACKGROUNDS[backgroundOf(clean)]}" alt="" draggable="false">`;
}
