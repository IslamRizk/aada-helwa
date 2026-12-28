// كل قواعد اللعبة وأرقامها في مكان واحد. عايز تغيّر نقط أو خصم أو تضيف قسم؟ ابدأ من هنا

// ترتيب الأقسام بيظهر كده في اللعبة. الاسم والأسئلة في assets/questions/<id>.json والأيقونة في assets/icons/categories/<id>.svg
export const CATEGORIES = [
  { id: 'quran', group: 'islamic', color: '#0b6b50' },
  { id: 'sira', group: 'islamic', color: '#a3301c' },
  { id: 'khulafa', group: 'islamic', color: '#1c5a3c' },
  { id: 'bayt', group: 'islamic', color: '#7a3a12' },
  { id: 'anbia', group: 'islamic', color: '#1b5f8c' },
  { id: 'fiqh', group: 'islamic', color: '#3b2a24' },
  { id: 'film', group: 'general', color: '#c2281a' },
  { id: 'song', group: 'general', color: '#8a2a5b' },
  { id: 'hist', group: 'general', color: '#8f5410' },
  { id: 'geo', group: 'general', color: '#17697a' },
  { id: 'sci', group: 'general', color: '#4b4a9c' },
  { id: 'foot', group: 'general', color: '#1d6b2e' },
  { id: 'sport', group: 'general', color: '#a5390c' },
  { id: 'imp', group: 'impossible', color: '#3a0d3f' },
];
export const GROUPS = [
  { id: 'islamic', title: 'إسلاميات' },
  { id: 'general', title: 'منوعات' },
  { id: 'impossible', title: 'للجامدين بس' },
];
export const IMPOSSIBLE = 'imp';

export const HARD = 2;
export const IMPOSSIBLE_LEVEL = 3;
// points: من غير اختيارات (أو السهل والمتوسط العاديين). choicePoints: بعد ما الاختيارات تظهر
// ownPenalty: خصم صاحب الدور لو غلط. otherPenalty: خصم اللي يخطف أو يتلبّس
export const LEVELS = [
  {
    name: 'سهل',
    hint: 'نقطة، والغلط من غير خصم',
    color: '#16794a',
    points: 1,
    choicePoints: 1,
    ownPenalty: 0,
    otherPenalty: 1,
  },
  {
    name: 'متوسط',
    hint: '3 نقط، والغلط −1',
    color: '#a85a00',
    points: 3,
    choicePoints: 3,
    ownPenalty: 1,
    otherPenalty: 2,
  },
  {
    name: 'صعب',
    hint: '5 نقط، و4 بالاختيارات. الغلط −2',
    color: '#c2281a',
    points: 5,
    choicePoints: 4,
    ownPenalty: 2,
    otherPenalty: 3,
  },
  {
    name: 'مستحيل',
    hint: '',
    color: '#3a0d3f',
    points: 10,
    choicePoints: 8,
    passedPoints: 5,
    ownPenalty: 5,
    otherPenalty: 5,
  },
];

export const MAX_IMPOSSIBLE = 2; // أقصى عدد أسئلة مستحيل لكل لاعب
export const MAX_PLAYERS = 12;
export const CALL_SECONDS = 30;
export const DEFAULT_QUESTIONS = 10;
export const QUESTION_COUNTS = [5, 10, 15, 20];
export const PENALTY_AMOUNTS = [1, 2, 3, 4, 5, 10];
export const PENALTY_REASONS = ['غش', 'غشّش حد', 'دوشة', 'عطّل اللعبة'];

export const PRAISE = ['الله عليك!', 'دماغ ألماظ!', 'ولا غلطة!', 'كده الكلام!', 'إيه الحلاوة دي!', 'حد يوقفه بقى!'];
export const COMFORT = [
  'يا خسارة، كانت قريبة!',
  'ولا يهمك، اللي جاي أحلى.',
  'دي كانت محتاجة تركيز.',
  'القعدة كلها كانت عارفاها!',
  'نشرب شاي ونرجع نركز.',
  'معلش، بتحصل للكبار.',
];

// بصمة الباسورد (PBKDF2) مش الباسورد نفسه؛ فاضية = من غير باسورد. طريقة تغييرها في README
export const PASSWORD_HASH = '5699dd37bf7808151cd548af990186980be37607f397d3e395c7c0232742e30c';
export const PASSWORD_SALT = 'soal-el3eila';

// ---------- الروم (كل واحد من موبايله) ----------
export const ROOM_ENABLED = false; // false = زرار الروم ما يظهرش
// رابط Realtime Database بتاع مشروع Firebase. مش سر: الحماية في firebase.rules.json
export const FIREBASE_DATABASE_URL = 'https://aada-helwa-default-rtdb.europe-west1.firebasedatabase.app';

// المتوسط والصعب بالكتابة، واللي يطلب اختيارات ياخد النقط دي بدل points
export const ROOM_CHOICE_POINTS = [1, 2, 4, 8];
export const ROOM_MAX_PLAYERS = 12;
export const ROOM_TIME_LIMITS = [30, 60, 90];
export const ROOM_SECONDS = { steal: 10, stealAnswer: 20, vote: 10 };
