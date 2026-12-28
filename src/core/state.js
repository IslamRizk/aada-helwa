// حالة اللعبة كلها في كائن واحد اسمه state، وبتتحفظ على الموبايل بعد كل شاشة
import { DEFAULT_QUESTIONS } from './config.js';
import { getCategory } from '../questions/index.js';
import { migrateV5 } from './migrate.js';

const STORAGE_KEY = 'family-quiz-6';
const V5_KEY = 'family-quiz-5';

const newPlayer = (name, avatar) => ({ name, members: '', avatar });

function initialState() {
  return {
    screen: 'setup',

    // الإعدادات
    mode: 'solo', // solo فردي، team فرق
    questionsPerPlayer: DEFAULT_QUESTIONS,
    turnOrder: 'all', // all: كل واحد يخلّص أسئلته ورا بعض، one: سؤال بالدور
    timeLimit: 0, // بالثواني، 0 من غير وقت
    maxSteals: 999,
    noRepeatCategory: 0,
    soundOn: 1,
    readAloud: 0, // 0 لا، 1 السؤال، 2 السؤال والاختيارات
    settingsOpen: 0,

    // اللعب
    players: [newPlayer('إسلام', 0), newPlayer('بابا', 1), newPlayer('ماما', 2), newPlayer('', 3), newPlayer('', 4)],
    // أسامي الطريقة التانية (فردي أو فرق) عشان ترجع لما نبدّل بينهم
    savedPlayers: {
      team: [
        newPlayer('فريق النجوم', 0),
        newPlayer('فريق الأبطال', 1),
        newPlayer('فريق العباقرة', 2),
        newPlayer('', 4),
      ],
    },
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

export const isTeamMode = () => state.mode === 'team' && state.screen !== 'room';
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
  const inGame = !['setup', 'password'].includes(saved.screen);
  if (inGame && !Array.isArray(saved.stealQueue)) return false;
  const q = saved.question;
  return !q || Boolean(q.wrongPicks && getCategory(q.category)?.questions[q.level]?.[q.index]);
}

// screens: أسامي الشاشات الموجودة، عشان ما نفتحش على شاشة اتشالت
export function restoreState(screens) {
  restored = true;
  const old = read(V5_KEY);
  const saved = read(STORAGE_KEY) ?? (old && migrateV5(old));
  if (isUsable(saved, screens)) state = saved;
}
