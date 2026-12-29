// حالة اللعبة كلها في كائن واحد اسمه state، وبتتحفظ على الموبايل بعد كل شاشة
import { presetAvatar } from '../shared/avatars.js';
import { DEFAULT_QUESTIONS } from './config.js';
import { getCategory } from '../questions/index.js';
import { migrateV5 } from './migrate.js';

// بيزيد لو ترتيب الأسئلة اتغير: الأرقام المحفوظة ساعتها تبقى لأسئلة تانية
const QUESTIONS_VERSION = 2;
const STORAGE_KEY = 'family-quiz-6';
const V5_KEY = 'family-quiz-5';

export const emptyPlayer = (index = 0) => ({ name: '', avatar: presetAvatar(index) });

function initialState() {
  return {
    screen: 'home',
    questionsVersion: QUESTIONS_VERSION,

    // الإعدادات
    questionsPerPlayer: DEFAULT_QUESTIONS,
    turnOrder: 'all', // all: كل واحد يخلّص أسئلته ورا بعض، one: سؤال بالدور
    timeLimit: 0, // بالثواني، 0 من غير وقت
    maxSteals: 999,
    noRepeatCategory: 0,
    soundOn: 1,
    readAloud: 0, // 0 لا، 1 السؤال، 2 السؤال والاختيارات

    categories: null, // الأقسام المختارة، و null يعني كله

    // اللعب
    players: [emptyPlayer(0), emptyPlayer(1)], // لاعيبة أو فرق، نفس القواعد
    knownPlayers: [], // { name, avatar } اللي لعبوا قبل كده، الأحدث الأول
    turn: 0, // رقم اللاعب اللي عليه الدور
    question: null, // السؤال الحالي، شوف drawQuestion في game.js
    stealQueue: [], // أولوية الخطف بالترتيب
    usedQuestions: {}, // أرقام الأسئلة اللي اتسألت، والمفتاح القسم + المستوى زي geo1
  };
}

export let state = initialState();

// لاعيبة الروم جايين من موبايل صاحب الروم، ومش محفوظين في state
let roomPlayers = null;
export const setRoomPlayers = (players) => {
  roomPlayers = players;
};
const inRoom = () => state.screen === 'room' && roomPlayers !== null;
export const activePlayers = () => (inRoom() ? roomPlayers : state.players);

export const currentPlayer = () => state.players[state.turn];
// [السؤال، الصح، غلط، غلط، غلط]
export const questionText = () => {
  const { category, level, index } = state.question;
  return getCategory(category).questions[level][index];
};

// ما نحفظش قبل ما اللعبة المحفوظة ترجع، عشان ما نمسحهاش
let restored = false;
export const isReady = () => restored;

export function saveState() {
  if (!restored) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // التخزين مقفول أو مليان: اللعبة تكمل من غير حفظ
  }
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function isUsable(saved, screens) {
  if (!saved || !screens.includes(saved.screen) || !Array.isArray(saved.players)) return false;
  const inGame = Array.isArray(saved.players[0]?.history);
  if (inGame && !Array.isArray(saved.stealQueue)) return false;
  // من قبل ما الأسئلة تتغير: السؤال نفسه هيتشال في newQuestions، واللعبة تكمّل
  if (saved.questionsVersion !== QUESTIONS_VERSION) return true;
  const q = saved.question;
  return !q || Boolean(q.wrongPicks && getCategory(q.category)?.questions[q.level]?.[q.index]);
}

// screens: أسامي الشاشات الموجودة، عشان ما نفتحش على شاشة اتشالت
export function restoreState(screens) {
  restored = true;
  const old = read(V5_KEY);
  const saved = read(STORAGE_KEY) ?? (old && migrateV5(old));
  if (isUsable(saved, screens)) state = { ...initialState(), questionsVersion: 1, ...saved };
  if (state.questionsVersion !== QUESTIONS_VERSION) newQuestions();
  state.photoProblem = '';
  // كان بيغيّر شكله في الأونلاين: نرجّعه للقعدة نفسها
  if (state.screen === 'face' && state.faceOf === 'me') state.screen = 'room';
}

// الأسئلة اتغيرت واللعبة محفوظة: النقط زي ما هي، والسؤال اللي كان مفتوح يتختار من جديد
function newQuestions() {
  Object.assign(state, { questionsVersion: QUESTIONS_VERSION, usedQuestions: {} });
  if (!state.question) return;
  state.question = null;
  if (Array.isArray(state.players[0]?.history) && !['final', 'room'].includes(state.screen)) state.screen = 'category';
  state.beforeOverlay = '';
}

// لعبة الموبايل الواحد اللي ما خلصتش، لو سابها وفتح لينك دعوة
const unfinishedAt = () => {
  const at = state.screen === 'resume' ? state.resumeTo : state.screen;
  return Array.isArray(state.players[0]?.history) && !['final', 'room', 'home'].includes(at) ? at : '';
};
export function openInvitedRoom() {
  if (state.screen !== 'room') state.pausedAt = unfinishedAt();
  state.screen = 'room';
}

// خارج من الأونلاين: لو كان سايب لعبة نسأله يكمّلها، غير كده شاشة البداية
export function leaveRoomScreen() {
  const { pausedAt } = state;
  if (!pausedAt) return startFresh();
  Object.assign(state, { screen: 'resume', resumeTo: pausedAt, pausedAt: '', invite: '' });
}

// لعبة على نضيف: من غير أسامي ولا نقط ولا إعدادات قديمة. الأسئلة اللي اتسألت بتفضل عشان ما تتكررش
export function startFresh(screen = 'home') {
  const { usedQuestions, knownPlayers, soundOn } = state;
  state = { ...initialState(), usedQuestions, knownPlayers, soundOn, screen };
}
