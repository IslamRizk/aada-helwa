// صور اللاعيبة («حط صورتك»). الصورة بتتصغّر على الموبايل نفسه قبل ما تروح أي مكان.
// بتتحفظ على موبايل صاحبها، وفي الأونلاين بتتبعت للي معاه في القعدة بس (شوف sharePhotos في room.service.js)
//
// النص المحفوظ: النوع وبعده base64، زي jpeg:/9j/4AAQ...
const STORAGE_KEY = 'aada-photos';
const SIZE = 200;
const MAX_LENGTH = 16000;
const FORMAT = /^(jpeg|webp):[A-Za-z0-9+/]+=*$/;
const EMPTY = 'assets/people/none.svg'; // لسه بتتحمل، أو صاحبها خرج

const texts = {}; // رقم الصورة ← النص
const urls = {}; // رقم الصورة ← عنوانها جوه الصفحة

function saved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}
let mine = saved();

export const isPhotoText = (text) => typeof text === 'string' && text.length <= MAX_LENGTH && FORMAT.test(text);
export const photoText = (id) => mine[id] ?? texts[id];
export const hasPhoto = (id) => Boolean(photoText(id));

// صورة وصلت من موبايل تاني: في الذاكرة بس، من غير حفظ
export function receivePhoto(id, text) {
  if (!isPhotoText(text)) return false;
  texts[id] = text;
  return true;
}

export function photoUrl(id) {
  if (urls[id]) return urls[id];
  const text = photoText(id);
  if (!isPhotoText(text)) return EMPTY;
  const [type, body] = text.split(':');
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  urls[id] = URL.createObjectURL(new Blob([bytes], { type: `image/${type}` }));
  return urls[id];
}

// canvas: الجزء اللي اللاعب اختاره. بترجع رقم الصورة. used: الأرقام اللي لسه مستخدمة، والباقي بيتمسح
export function keepPhoto(canvas, used) {
  const small = document.createElement('canvas');
  small.width = small.height = SIZE;
  small.getContext('2d').drawImage(canvas, 0, 0, SIZE, SIZE);
  let text = '';
  for (const quality of [0.8, 0.65, 0.5, 0.35]) {
    text = small.toDataURL('image/jpeg', quality).replace(/^data:image\/(\w+);base64,/, '$1:');
    if (text.length <= 11000) break;
  }
  if (!isPhotoText(text)) return '';
  const id = [...crypto.getRandomValues(new Uint8Array(6))].map((n) => n.toString(16).padStart(2, '0')).join('');
  mine = { ...Object.fromEntries(Object.entries(saved()).filter(([old]) => used.includes(old))), [id]: text };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mine));
  } catch {
    // التخزين مليان: الصورة تفضل لحد ما الصفحة تتقفل
  }
  return id;
}
