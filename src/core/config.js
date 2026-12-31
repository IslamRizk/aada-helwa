// كل قواعد اللعبة وأرقامها في مكان واحد. عايز تغيّر نقط أو خصم أو تضيف قسم؟ ابدأ من هنا

// القسم الرئيسي تحته أقسام فرعية. الترتيب هنا هو اللي بيظهر في اللعبة.
// كل قسم فرعي: الاسم والأسئلة في assets/questions/<id>.json والأيقونة في assets/icons/categories/<id>.svg
export const GROUPS = [
  { id: 'islamic', title: 'إسلاميات', icon: 'quran' },
  { id: 'football', title: 'كورة', icon: 'foot' },
  { id: 'art', title: 'فن', icon: 'film' },
  { id: 'info', title: 'معلومات', icon: 'geo' },
  { id: 'life', title: 'منوعات', icon: 'riddles' },
  { id: 'impossible', title: 'للجامدين بس', icon: 'imp' },
];
const inGroup = (group, ids) => ids.map((id) => ({ id, group }));
export const CATEGORIES = [
  ...inGroup('islamic', ['quran', 'sira', 'khulafa', 'bayt', 'anbia', 'fiqh']),
  ...inGroup('football', [
    'wcup',
    'ucl',
    'epl',
    'liga',
    'calcio',
    'bundes',
    'ligue1',
    'messi',
    'cr7',
    'egyfoot',
    'afarab',
    'legends',
    'whoami',
    'foot',
  ]),
  ...inGroup('art', ['film', 'series', 'play', 'fforeign', 'song', 'songnew']),
  ...inGroup('info', ['geo', 'flags', 'hist', 'sci', 'animals', 'sport']),
  ...inGroup('life', ['anime', 'food', 'tech', 'proverbs', 'brands', 'riddles']),
  ...inGroup('impossible', ['imp']),
];
export const IMPOSSIBLE = 'imp';

// اختيارات جاهزة في شاشة «هتلعبوا في إيه؟». groups أقسام رئيسية كلها، و ids أقسام فرعية لوحدها
export const PRESETS = [
  { id: 'all', name: 'كله', groups: GROUPS.map((g) => g.id) },
  {
    id: 'family',
    name: 'مع العيلة',
    groups: ['islamic', 'impossible'],
    ids: ['film', 'series', 'play', 'song', 'geo', 'flags', 'hist', 'sci', 'animals', 'food', 'proverbs', 'riddles'],
  },
  {
    id: 'friends',
    name: 'مع الصحاب',
    groups: ['football', 'life', 'impossible'],
    ids: ['film', 'series', 'fforeign', 'songnew', 'flags', 'animals', 'sport'],
  },
  { id: 'football', name: 'كورة بس', groups: ['football', 'impossible'] },
];
// لو الأقسام أكتر من كده، بتتعرض وقت اللعب قسم رئيسي قسم رئيسي
export const MAX_TILES = 12;

export const HARD = 2;
export const IMPOSSIBLE_LEVEL = 3;
// points: من غير اختيارات (أو السهل والمتوسط العاديين). choicePoints: بعد ما الاختيارات تظهر
// ownPenalty: خصم صاحب الدور لو غلط. otherPenalty: خصم اللي يخطف أو يتلبّس
export const LEVELS = [
  {
    name: 'سهل',
    points: 1,
    choicePoints: 1,
    ownPenalty: 0,
    otherPenalty: 1,
  },
  {
    name: 'متوسط',
    points: 3,
    choicePoints: 3,
    ownPenalty: 1,
    otherPenalty: 2,
  },
  {
    name: 'صعب',
    points: 5,
    choicePoints: 4,
    ownPenalty: 2,
    otherPenalty: 3,
  },
  {
    name: 'مستحيل',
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
// الشاشة لسه متغيرة؟ الدوسة دي كانت على اللي قبلها، فبنتجاهلها. بالملي ثانية
export const TAP_GUARD = 400;
export const LAST_SECONDS = 5; // العد التنازلي بصوت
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
export const ROOM_ENABLED = true; // false = زرار الروم ما يظهرش
// رابط Realtime Database بتاع مشروع Firebase. مش سر: الحماية في firebase.rules.json
export const FIREBASE_DATABASE_URL = 'https://aada-helwa-default-rtdb.europe-west1.firebasedatabase.app';

// المتوسط والصعب بالكتابة، واللي يطلب اختيارات ياخد النقط دي بدل points
export const ROOM_CHOICE_POINTS = [1, 2, 4, 8];
export const ROOM_MAX_PLAYERS = 12;
export const ROOM_TIME_LIMITS = [30, 60, 90];
export const ROOM_CHOOSE_TIMES = [15, 30, 60]; // وقت اختيار القسم والصعوبة
// reveal: الكل يشوف الإجابة الغلط قبل ما «اخطف» يظهر
// absent: أقصى انتظار لحد نته فاصل وعليه الدور. danger: إنذار «لبّسك السؤال»، وبيتزود على وقته. offline: يتحسب فصل. takeover: لو صاحب القعدة ما رجعش، موبايل تاني يمسكها
export const ROOM_SECONDS = {
  offline: 28,
  takeover: 60,
  reveal: 1.8,
  danger: 2,
  absent: 10,
  steal: 10,
  stealAnswer: 20,
  vote: 10,
};

// منع الغش: اللي يخرج من اللعبة وعليه سؤال. الكل بيعرف إنه بره في ساعتها، والسماح للعقاب بس
export const ANTI_CHEAT = { off: 0, notify: 1, lose: 2 };
export const AWAY_GRACE = 3;

// الشات: بيقف وقت السؤال عشان محدش يبعت الإجابة فيه
export const CHAT = { length: 80, keep: 30, every: 1000, closedIn: ['question', 'reveal', 'steal', 'vote'] };

// الكلام في القعدة. الأوقات بالملي ثانية
export const VOICE = {
  maxMics: 6, // مايكات مفتوحة في نفس الوقت. اللي قافل بيسمع عادي
  bitrate: 48000,
  speakingLevel: 0.03,
  gatherFor: 800,
  connectWithin: 12000,
  dropAfter: 4000,
  warnAfter: 2, // بعد كام محاولة نقول لهم إنهم مش سامعين بعض
  releaseAfter: 20000, // المايك نفسه بيتساب بعد القفل بكده
  // سيرفر وسيط (TURN) للشبكات اللي بتمنع الاتصال المباشر. اللينك بيرجّع قايمة iceServers، زي بتاع metered.ca:
  // https://<app>.metered.live/api/v1/turn/credentials?apiKey=<key>
  // فاضي يعني من غير وسيط
  turnUrl: '',
  // STUN بيعرّف الموبايل عنوانه، ومجاني
  iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }],
};

// ردود الفعل اللي بتطير على شاشة الكل. اللي بيتبعت رقمها، فالجديد في الآخر
const EMOJIS = ['😂', '👏', '🔥', '😱', '💔', '😡', '🤡', '👑', '😴'];
const WORDS = ['هههه', 'برافو', 'يا ساتر', 'بسرعة', 'يلا البس'];
export const REACTIONS = [...WORDS, ...EMOJIS];
export const FIRST_EMOJI = WORDS.length; // الكلام تحت، والإيموجي في الزرار العايم

// فرق الأونلاين بالترتيب. الاسم ده لو صاحب القعدة ما كتبش اسم، واللون للتمييز بس
export const TEAM_NAME_LENGTH = 18;
export const ROOM_TEAMS = [
  { name: 'الفريق الأول', color: '#00704f', text: '#fff' },
  { name: 'الفريق التاني', color: '#ff7350', text: '#06291f' },
  { name: 'الفريق التالت', color: '#fbd382', text: '#06291f' },
  { name: 'الفريق الرابع', color: '#2f6f8f', text: '#fff' },
  { name: 'الفريق الخامس', color: '#7a4f8c', text: '#fff' },
  { name: 'الفريق السادس', color: '#8c4a2a', text: '#fff' },
];
