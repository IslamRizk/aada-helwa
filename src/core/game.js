// قواعد اللعب: سحب السؤال، حساب النقط، الخطف، والدور
import { COMFORT, HARD, IMPOSSIBLE_LEVEL, LEVELS, MAX_PLAYERS, PRAISE } from './config.js';
import { categories, getCategory } from '../questions/index.js';
import { playSound } from '../services/sound.service.js';
import { currentPlayer, state } from './state.js';

const CHOICES = 4;
export const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

export function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ---------- بداية اللعبة ----------

// بيظهروا ورا زرار «ضيف حد لعب قبل كده»
function rememberPlayers(players) {
  const names = players.map((p) => p.name);
  const others = (state.knownPlayers ?? []).filter((p) => !names.includes(p.name));
  state.knownPlayers = [...players.map(({ name, avatar }) => ({ name, avatar })), ...others].slice(0, MAX_PLAYERS);
}

export function startGame(players) {
  state.players = players.map((p) => ({
    name: p.name.trim(),
    avatar: p.avatar,
    score: 0,
    answered: 0, // كام سؤال خلص من أسئلته
    steals: 0,
    passes: 0, // مرات لبّس فيها حد
    impossibleCount: 0,
    usedCategories: [],
    usedHelps: {},
    history: [], // { category, level, correct, points, via }
  }));
  rememberPlayers(state.players);
  state.turn = 0;
  state.penaltyLog = [];
  state.stealQueue = state.players.map((_, i) => (i + 1) % state.players.length);
  state.screen = 'category';
}

// ---------- السؤال ----------

// سؤال ما اتسألش قبل كده؛ لما يخلصوا يبدأوا من الأول
export function drawQuestion(category, level) {
  const key = category + level;
  const total = getCategory(category).questions[level].length;
  let used = state.usedQuestions[key] || [];
  if (used.length >= total) used = used.slice(-1);
  const index = randomItem([...Array(total).keys()].filter((i) => !used.includes(i)));
  state.usedQuestions[key] = [...used, index];

  state.question = {
    category,
    level,
    index,
    order: shuffle([0, 1, 2, 3]), // ترتيب عرض الاختيارات، و0 هي الإجابة الصح
    hidden: [], // اختيارات اتشالت بـ«حذف إجابتين»
    wrongPicks: [], // اختيارات طلعت غلط
    withoutChoices: level >= HARD ? 1 : 0,
    timeLeft: state.timeLimit,
    answeredBy: state.turn,
    askedToSteal: [], // اللي اتسألوا عايزين يخطفوا ولا لأ
    via: undefined, // steal لو اتخطف، passOn لو اتلبّس لحد
  };
  state.screen = 'question';
}

// الأقسام المتاحة للي عليه الدور؛ لو خلصوا كلهم يرجعوا من الأول
export function availableCategories() {
  const player = currentPlayer();
  if (!state.noRepeatCategory) return categories;
  if (player.usedCategories.length >= categories.length) player.usedCategories = [];
  return categories.filter((c) => !player.usedCategories.includes(c.id));
}

// اللاعب بيجاوب بصوته من غير اختيارات. الخطف دايمًا بالاختيارات
export const isSpokenAnswer = (q) => Boolean(q.level >= HARD && q.withoutChoices && q.via !== 'steal');

export function questionValue(q) {
  const level = LEVELS[q.level];
  if (q.level === IMPOSSIBLE_LEVEL && q.via === 'passOn') return level.passedPoints;
  return q.withoutChoices ? level.points : level.choicePoints;
}

// رجوع من سؤال لسه ما حصلش فيه حاجة: ما يتحسبش على اللاعب
export function canChangeQuestion() {
  const q = state.question;
  if (!q || q.via || q.answerShown || q.doubled || q.call) return false;
  return !q.hidden.length && !q.wrongPicks.length;
}

// ---------- الإجابة ----------

function addScore(playerIndex, correct, points, via) {
  const player = state.players[playerIndex];
  const { category, level } = state.question;
  player.score += points;
  player.history.push({ category, level, correct, points, via });
}

export function finishQuestion(correct, points) {
  Object.assign(state.question, { correct, points, comment: randomItem(correct ? PRAISE : COMFORT) });
  currentPlayer().answered++;
  state.screen = 'result';
}

// reason: 'time' لو الوقت خلص
export function answerQuestion(correct, reason = '') {
  const q = state.question;
  q.reason = reason;
  playSound(correct ? 'right' : reason === 'time' ? 'timeUp' : 'wrong');
  if (q.via) answerForOwner(q, correct);
  else answerOwnQuestion(q, correct);
}

function answerOwnQuestion(q, correct) {
  if (correct) {
    const points = questionValue(q) * (q.doubled ? 2 : 1);
    addScore(state.turn, true, points);
    finishQuestion(true, points);
    return;
  }
  q.points = -LEVELS[q.level].ownPenalty;
  addScore(state.turn, false, q.points);
  if (q.picked) q.wrongPicks.push(q.picked);
  q.picked = undefined;
  offerSteal();
}

// السؤال مع حد غير صاحب الدور: خطفه أو اتلبّس له
function answerForOwner(q, correct) {
  const points = correct ? questionValue(q) : -LEVELS[q.level].otherPenalty;
  addScore(q.answeredBy, correct, points, q.via);
  if (correct || q.via !== 'steal') {
    finishQuestion(correct, points);
    return;
  }
  // خطف وغلط: يتحرم من سؤال، والسؤال يتعرض على اللي بعده
  const thief = state.players[q.answeredBy];
  if (thief.answered < state.questionsPerPlayer) {
    thief.answered++;
    q.lostTurn = 1;
  }
  q.points = points;
  if (q.picked) q.wrongPicks.push(q.picked);
  offerSteal();
}

// ---------- الخطف ----------

// اللي لسه ينفع يخطفوا، بترتيب الأولوية
export function possibleThieves() {
  const q = state.question;
  if (CHOICES - q.hidden.length - q.wrongPicks.length < 2) return [];
  return state.stealQueue.filter(
    (i) => i !== state.turn && !q.askedToSteal.includes(i) && state.players[i].steals < state.maxSteals,
  );
}

export function offerSteal() {
  if (possibleThieves().length) state.screen = 'steal';
  else finishQuestion(false, state.question.points || 0);
}

export function stealQuestion(playerIndex) {
  const q = state.question;
  // اللي يخطف يروح آخر الطابور
  state.stealQueue = [...state.stealQueue.filter((i) => i !== playerIndex), playerIndex];
  state.players[playerIndex].steals++;
  q.askedToSteal.push(playerIndex);
  handOver(q, playerIndex, 'steal');
  Object.assign(q, { withoutChoices: 0, picked: undefined, lostTurn: 0, reason: '' });
  state.screen = 'question';
}

export function passQuestionTo(playerIndex) {
  handOver(state.question, playerIndex, 'passOn');
  currentPlayer().passes++;
}

function handOver(q, playerIndex, via) {
  Object.assign(q, { via, answeredBy: playerIndex, timeLeft: state.timeLimit, paused: 0, call: null });
}

// ---------- الدور ----------

// مين عليه الدور بعد السؤال ده؟ -1 يعني اللعبة خلصت
export function nextPlayerIndex() {
  const { players, turn, questionsPerPlayer } = state;
  const hasQuestions = (i) => players[i].answered < questionsPerPlayer;
  if (state.turnOrder === 'all' && hasQuestions(turn)) return turn;
  for (let step = 1; step <= players.length; step++) {
    const i = (turn + step) % players.length;
    if (hasQuestions(i)) return i;
  }
  return -1;
}

export function goToNextTurn() {
  const next = nextPlayerIndex();
  if (next < 0) {
    endGame();
    return;
  }
  state.turn = next;
  state.screen = 'category';
}

export function endGame() {
  state.screen = 'final';
  playSound('win');
}
