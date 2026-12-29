// قواعد الروم. موبايل صاحب الروم هو اللي بيشغّلها، والباقيين بيبعتوا اللي عايزين يعملوه.
// كل دالة بتاخد الوقت (now) من بره، عشان تتختبر من غير انتظار
import {
  ANTI_CHEAT,
  AWAY_GRACE,
  CHAT,
  COMFORT,
  GROUPS,
  HARD,
  IMPOSSIBLE,
  IMPOSSIBLE_LEVEL,
  LEVELS,
  MAX_IMPOSSIBLE,
  PRAISE,
  REACTIONS,
  ROOM_CHOICE_POINTS,
  ROOM_MAX_PLAYERS,
  ROOM_SECONDS,
  ROOM_TEAMS,
  TEAM_NAME_LENGTH,
} from '../core/config.js';
import { acceptedAnswers, canBeTyped, getCategory } from '../questions/index.js';
import { chosenCategories, cleanTopics, nextQuestion, normalCount } from '../questions/topics.js';
import { cleanAvatar } from '../shared/avatars.js';
import { checkAnswer } from './answer-check.js';
import {
  NO_TEAM,
  activeTeams,
  inTeams,
  membersOf,
  mostTeams,
  nextPlayer,
  quotas,
  sameTeam,
  smallestTeam,
  teamsProblem,
  usedHelpsOf,
} from './teams.js';

const STEAL_GRACE = 700; // بنستنى شوية بعد أول «اخطف»، عشان اللي نته أبطأ ما يتظلمش
const REACTION_EVERY = 900;
const RIGHT = 0; // الإجابة الصح دايمًا أول واحدة، و order هو اللي بيلخبطها

const pick = (list) => list[Math.floor(Math.random() * list.length)];
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const createRoom = (code) => ({
  code,
  phase: 'lobby', // lobby ثم choosing ثم question ثم (steal أو vote) ثم result، وفي الآخر final
  players: [],
  host: 0, // رقم اللي القعدة شغالة من موبايله
  epoch: 0, // بيزيد كل ما القعدة تتنقل لموبايل تاني، فالأحدث هو الصح
  asked: {}, // الأسئلة اللي طلعت هنا، عشان ما تتكررش لو القعدة اتنقلت
  turn: 0,
  settings: {
    questionsPerPlayer: 5,
    timeLimit: 60,
    chooseTime: 30, // لو خلص، السيستم يختار له
    maxSteals: 999,
    noRepeatCategory: 0,
    antiCheat: ANTI_CHEAT.lose,
    teams: 0, // 1: فرق، شوف teams.js
    teamCount: 2,
    teamQuestions: 10, // كل فرقة، والرقم الفعلي أقرب واحد يتقسم بالتساوي
  },
  teamNames: ROOM_TEAMS.map(() => ''), // اللي صاحب القعدة كتبه. الفاضي ياخد الاسم الجاهز
  leftScores: {}, // نقط اللي خرجوا، لكل فرقة
  lastInTeam: {}, // آخر واحد لعب من كل فرقة
  question: null,
  deadline: 0,
  categories: null, // الأقسام المختارة، و null يعني كله
  browsingGroup: '', // القسم الرئيسي المفتوح عند صاحب الدور
  browsing: '', // القسم اللي صاحب الدور داس عليه ولسه بيختار الصعوبة
  chat: [], // آخر الرسايل: { id, by, name, text }، وby هو id اللاعب. بتتمسح مع القعدة
  reactions: [], // آخر كام رد فعل: { id, by, kind }
});

const freshScore = () => ({
  score: 0,
  answered: 0,
  quota: 0, // هياخد كام سؤال
  steals: 0,
  passes: 0,
  impossibleCount: 0,
  usedCategories: [], // لو منع تكرار القسم مفتوح
  usedHelps: {},
  history: [],
  exits: 0, // خرج من اللعبة كام مرة وهي شغالة
});

// key سري بين اللاعب وصاحب الروم، و id ظاهر للكل. الروم بتحفظ بصمة الـkey بس،
// عشان النسخة اللي عند الباقيين ما ينفعش حد يدخل بيها باسم حد تاني
export function hashKey(key) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const char of String(key)) {
    a = Math.imul(a ^ char.charCodeAt(0), 2654435761);
    b = Math.imul(b ^ char.charCodeAt(0), 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `h${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}
export const playerByKey = (room, key) => room.players.findIndex((p) => p.key === hashKey(key));

export function joinRoom(room, { key: secret, id, name, avatar }, now = 0) {
  const key = hashKey(secret);
  const known = room.players.find((p) => p.key === key);
  const cleanName =
    String(name ?? '')
      .trim()
      .slice(0, 18) || 'لاعب';
  if (known) {
    Object.assign(known, { name: cleanName, avatar: cleanAvatar(avatar) });
    comeBack(room, room.players.indexOf(known), now); // قفل اللعبة وفتحها تاني
    setOnline(room, room.players.indexOf(known), true, now);
    return true;
  }
  if (room.players.length >= ROOM_MAX_PLAYERS) return false;
  // اللي يدخل في النص يبدأ بعدد أسئلة زي أقل واحد فاضله، عشان اللعبة ما تطولش
  const playing = room.phase !== 'lobby';
  const player = {
    key,
    id,
    name: cleanName,
    avatar: cleanAvatar(avatar),
    online: true,
    team: NO_TEAM,
    ...freshScore(),
  };
  if (playing && inTeams(room)) {
    // أسئلة الفرقة متوزعة خلاص، فيساعدهم ويخطف لحد الدور الجاي
    player.team = smallestTeam(room);
  } else if (playing) {
    player.answered = Math.min(...room.players.map((p) => p.answered));
    player.quota = room.settings.questionsPerPlayer;
  }
  room.players.push(player);
  return true;
}

const text = (q) => getCategory(q.category).questions[q.level][q.index];
const owner = (room) => room.players[room.turn];
const visibleChoices = (q) => q.order.filter((i) => !q.hidden.includes(i) && !q.wrongPicks.includes(i));

export function pointsFor(q) {
  if (q.level === IMPOSSIBLE_LEVEL && q.via === 'passOn') return LEVELS[q.level].passedPoints;
  const reduced = q.showChoices && !q.mustChoose;
  return (reduced ? ROOM_CHOICE_POINTS[q.level] : LEVELS[q.level].points) * (q.doubled ? 2 : 1);
}

// ---------- الدور ----------

// الأقسام اللي اللاعب يقدر يختارها. لو منع التكرار مفتوح وخلصوا كلهم، يرجعوا من الأول
export function availableCategories({ settings, categories: chosen }, player) {
  const all = chosenCategories(chosen);
  if (!settings.noRepeatCategory) return all;
  const left = all.filter(
    (c) => !player.usedCategories.includes(c.id) && !(c.id === IMPOSSIBLE && player.impossibleCount >= MAX_IMPOSSIBLE),
  );
  return left.length ? left : all;
}

function startGame(room, now) {
  const counts = quotas(room);
  room.players.forEach((p, i) => Object.assign(p, freshScore(), { quota: counts[i] }));
  room.lastInTeam = {};
  room.leftScores = {};
  // آخر واحد في آخر فرقة، فاللي بعده هو أول واحد في الأولى
  room.turn = inTeams(room) ? membersOf(room, activeTeams(room).at(-1)).at(-1) : room.players.length - 1;
  nextTurn(room, now);
}

// اللي عليه الدور نته فاصل: ما نستناش الوقت كله
function hurryAbsent(room, now) {
  if (!['choosing', 'question'].includes(room.phase)) return;
  const waitingFor = room.phase === 'choosing' ? room.turn : room.question.answeredBy;
  if (!room.players[waitingFor].online) room.deadline = Math.min(room.deadline, now + ROOM_SECONDS.absent * 1000);
}

function startChoosing(room, now) {
  room.phase = 'choosing';
  room.deadline = now + room.settings.chooseTime * 1000;
  hurryAbsent(room, now);
}

// وقت الاختيار خلص: القسم اللي كان داس عليه أو أي قسم، ومستوى سهل. واللي مش موجود دوره يعدّي
function chooseForHim(room, now, used) {
  const player = owner(room);
  if (!player.online || player.away) {
    player.answered++;
    nextTurn(room, now);
    return;
  }
  const easy = (list) => list.filter((c) => c.id !== IMPOSSIBLE);
  let list = easy(availableCategories(room, player));
  if (!list.length) {
    player.usedCategories = [];
    list = easy(chosenCategories(room.categories));
  }
  const category = (list.find((c) => c.id === room.browsing) ?? pick(list)).id;
  player.usedCategories.push(category);
  drawQuestion(room, category, 0, used, now);
  room.question.auto = true;
}

function nextTurn(room, now) {
  giveTurnTo(room, nextPlayer(room), now);
}

function giveTurnTo(room, next, now) {
  room.question = null;
  room.browsing = '';
  room.browsingGroup = '';
  room.deadline = 0;
  if (next < 0) {
    room.phase = 'final';
    return;
  }
  room.turn = next;
  room.lastInTeam[room.players[next].team] = next;
  startChoosing(room, now);
}

function drawQuestion(room, category, level, used, now) {
  const key = category + level;
  const already = [...new Set([...(used[key] || []), ...(room.asked[key] || [])])];
  const { index, seen } = nextQuestion(category, level, already, room.categories);
  used[key] = seen;
  room.asked[key] = [...(room.asked[key] || []), index];

  const mustChoose = !canBeTyped(getCategory(category).questions[level][index]);
  room.question = {
    category,
    level,
    index,
    mustChoose,
    order: shuffle([0, 1, 2, 3]),
    showChoices: level === 0 || mustChoose,
    hidden: [],
    wrongPicks: [],
    answeredBy: room.turn,
    tried: [], // اللي خطفوا قبل كده في السؤال ده
    claims: [],
    votes: {},
  };
  room.phase = 'question';
  room.deadline = now + room.settings.timeLimit * 1000;
  room.question.since = now;
}

// ---------- الإجابة ----------

function addScore(room, correct, points) {
  const q = room.question;
  const player = room.players[q.answeredBy];
  player.score += points;
  player.history.push({ category: q.category, level: q.level, correct, points, via: q.via });
}

function finish(room, correct, points) {
  Object.assign(room.question, { correct, points, comment: pick(correct ? PRAISE : COMFORT) });
  owner(room).answered++;
  room.phase = 'result';
  room.deadline = 0;
}

// canSteal = false لما الإجابة الصح تكون اتكشفت في التصويت
function judge(room, correct, now, { reason = '', canSteal = true } = {}) {
  const q = room.question;
  q.reason = reason;
  if (correct) {
    const points = pointsFor(q);
    addScore(room, true, points);
    finish(room, true, points);
    return;
  }
  const penalty = q.via ? LEVELS[q.level].otherPenalty : LEVELS[q.level].ownPenalty;
  addScore(room, false, -penalty);
  q.points = -penalty;
  if (q.picked) q.wrongPicks.push(q.picked);
  q.picked = undefined;
  if (q.via === 'steal') {
    const thief = room.players[q.answeredBy];
    if (thief.answered < thief.quota) {
      thief.answered++;
      q.lostTurn = true;
    }
  }
  if (canSteal && q.via !== 'passOn' && possibleThieves(room).length) openSteal(room, now);
  else finish(room, false, -penalty);
}

function submitTyped(room, typed, now) {
  const q = room.question;
  const [, answer, ...wrong] = text(q);
  q.typed = String(typed).trim().slice(0, 60);
  if (!q.typed) return false;
  const verdict = checkAnswer(q.typed, acceptedAnswers(q.category, text(q)), wrong);
  if (verdict !== 'unsure') {
    judge(room, verdict === 'right', now);
    return true;
  }
  q.votes = {};
  if (!voters(room).length) {
    judge(room, true, now);
    return true;
  }
  q.answer = answer;
  room.phase = 'vote';
  room.deadline = now + ROOM_SECONDS.vote * 1000;
  return true;
}

// ---------- منع الغش ----------
// away: بره اللعبة دلوقتي. question.leftAt: خرج إمتى واللي عليه السؤال هو، و0 لو موجود. goneFor: مجموع اللي فات

const isAnswering = (room, i) => room.phase === 'question' && room.question.answeredBy === i;
const isPlaying = (room) => !['lobby', 'final'].includes(room.phase);

function goAway(room, i, now) {
  const player = room.players[i];
  player.away = true;
  if (isPlaying(room)) player.exits++;
  if (isAnswering(room, i)) room.question.leftAt = now;
}

function loseQuestion(room, now) {
  room.question.typed = '';
  judge(room, false, now, { reason: 'away' });
}

const losesIfAway = (room) => room.settings.antiCheat === ANTI_CHEAT.lose;
const goneTooLong = (room, now) =>
  room.phase === 'question' &&
  losesIfAway(room) &&
  room.question.leftAt > 0 &&
  (room.question.goneFor ?? 0) + now - room.question.leftAt >= AWAY_GRACE * 1000;

function comeBack(room, i, now) {
  room.players[i].away = false;
  const q = room.question;
  if (!isAnswering(room, i) || !q.leftAt) return;
  if (goneTooLong(room, now)) {
    loseQuestion(room, now);
    return;
  }
  // بيتجمع، عشان محدش يخرج ثانيتين كذا مرة
  q.goneFor = (q.goneFor ?? 0) + now - q.leftAt;
  q.leftAt = 0;
}

// اللعبة كانت واقفة (موبايل صاحب القعدة كان نايم): الوقت ده ما يتحسبش على حد غيره
export function skipTime(room, gap) {
  if (room.deadline) room.deadline += gap;
  const q = room.question;
  if (!q) return;
  q.since += gap;
  if (q.leftAt && q.answeredBy !== room.host) q.leftAt += gap;
}

// ---------- التصويت ----------

const voters = (room) =>
  room.players
    .map((_, i) => i)
    .filter((i) => {
      const by = room.question.answeredBy;
      return i !== by && !sameTeam(room, i, by) && room.players[i].online;
    });

function closeVote(room, now) {
  const votes = Object.values(room.question.votes);
  const yes = votes.filter(Boolean).length;
  room.question.voted = { yes, no: votes.length - yes };
  // التعادل لصالح اللي جاوب، عشان محدش يتظلم بسبب غلطة إملا
  judge(room, yes >= votes.length - yes, now, { reason: 'vote', canSteal: false });
}

// ---------- الخطف: لأسرع واحد ----------

function possibleThieves(room) {
  const q = room.question;
  if (visibleChoices(q).length < 2) return [];
  return room.players
    .map((_, i) => i)
    .filter((i) => {
      const { online, steals } = room.players[i];
      // الفرقة ما تخطفش من نفسها، ولو واحد منها خطف وغلط خلاص عليهم
      const played = [room.turn, ...q.tried].some((j) => j === i || sameTeam(room, i, j));
      return !played && online && steals < (room.settings.maxSteals ?? 999);
    });
}

function openSteal(room, now) {
  room.question.claims = [];
  room.phase = 'reveal';
  room.deadline = now + ROOM_SECONDS.reveal * 1000;
}

function startSteal(room, now) {
  room.phase = 'steal';
  room.deadline = now + ROOM_SECONDS.steal * 1000;
}

function giveToFastest(room, now) {
  const q = room.question;
  const { player } = [...q.claims].sort((a, b) => a.reaction - b.reaction)[0];
  room.players[player].steals++;
  q.tried.push(player);
  Object.assign(q, {
    via: 'steal',
    answeredBy: player,
    showChoices: true,
    doubled: false,
    picked: undefined,
    typed: '',
    typing: false,
    lostTurn: false,
    claims: [],
  });
  Object.assign(q, { since: now, leftAt: 0, goneFor: 0 });
  room.phase = 'question';
  room.deadline = now + ROOM_SECONDS.stealAnswer * 1000;
}

// ---------- المساعدات ----------

const HELPS = {
  removeTwo(room, q) {
    if (!q.showChoices) return false;
    q.hidden = shuffle([1, 2, 3]).slice(0, 2);
    return true;
  },
  double(room, q) {
    q.doubled = true;
    return true;
  },
  passOn(room, q, { to }, now) {
    const target = room.players[to];
    if (!target?.online || to === room.turn || sameTeam(room, to, room.turn) || q.doubled) return false;
    Object.assign(q, { via: 'passOn', answeredBy: to, typing: false, since: now, leftAt: 0, goneFor: 0 });
    owner(room).passes++;
    room.deadline = now + (room.settings.timeLimit + ROOM_SECONDS.danger) * 1000;
    return true;
  },
};

// ---------- حد يخرج من القعدة ----------

// الفرقة ما تخسرش بسببه: نقطه تفضل لها، وأسئلته تتوزع على زمايله، والمساعدة اللي استخدمها تفضل مستخدمة
function leaveToTeam(room, i) {
  const { team, score, answered, quota, usedHelps } = room.players[i];
  const mates = membersOf(room, team).filter((m) => m !== i);
  room.leftScores[team] = (room.leftScores[team] ?? 0) + score;
  if (!mates.length) return;
  Object.assign(room.players[mates[0]].usedHelps, usedHelps);
  const left = (m) => room.players[m].quota - room.players[m].answered;
  for (let n = answered; n < quota; n++) {
    room.players[mates.reduce((best, m) => (left(m) < left(best) ? m : best))].quota++;
  }
}

// اللاعيبة معروفين برقمهم، فكل رقم بعده بينزل واحد
export function removePlayer(room, i, now) {
  const q = room.question;
  const playing = !['lobby', 'final'].includes(room.phase);
  const hisTurn = room.turn === i || q?.answeredBy === i;
  if (playing && inTeams(room)) leaveToTeam(room, i);
  // السؤال اللي هو فيه بيتلغي، والدور يروح للي بعده
  Object.assign(room.players[i], { answered: 0, quota: 0 });
  if (playing && hisTurn && room.turn !== i) owner(room).answered += room.phase === 'result' ? 0 : 1;
  const next = playing && hisTurn ? nextPlayer(room) : -1;

  const shift = (n) => (n > i ? n - 1 : n);
  const others = (list) => list.filter((n) => n !== i).map(shift);
  const { team } = room.players[i];
  const before = membersOf(room, team).filter((m) => m < i);
  if (room.lastInTeam[team] === i) room.lastInTeam[team] = before.at(-1);
  for (const t of Object.keys(room.lastInTeam)) {
    if (room.lastInTeam[t] === undefined) delete room.lastInTeam[t];
    else room.lastInTeam[t] = shift(room.lastInTeam[t]);
  }
  room.players.splice(i, 1);
  room.host = shift(room.host);
  room.turn = Math.min(shift(room.turn), room.players.length - 1);
  room.reactions = room.reactions.filter((r) => r.by !== i).map((r) => ({ ...r, by: shift(r.by) }));
  if (q && !hisTurn) {
    q.answeredBy = shift(q.answeredBy);
    q.tried = others(q.tried);
    q.claims = q.claims.filter((c) => c.player !== i).map((c) => ({ ...c, player: shift(c.player) }));
    q.votes = Object.fromEntries(
      Object.entries(q.votes)
        .filter(([n]) => Number(n) !== i)
        .map(([n, yes]) => [shift(Number(n)), yes]),
    );
  }
  if (!playing) return;
  const alone = room.players.length < 2 || (inTeams(room) && activeTeams(room).length < 2);
  if (alone) giveTurnTo(room, -1, now);
  else if (hisTurn) giveTurnTo(room, next < 0 ? -1 : shift(next), now);
}

// ---------- اللي اللاعيبة بيبعتوه ----------
// بترجع true لو الروم اتغيرت. أي حاجة مش وقتها أو مش من حقه بتتجاهل

const ACTIONS = {
  settings(room, player, changes) {
    if (player !== room.host || room.phase !== 'lobby') return false;
    for (const name of Object.keys(room.settings)) if (name in changes) room.settings[name] = Number(changes[name]);
    return true;
  },
  topics(room, player, { list }) {
    if (player !== room.host || isPlaying(room)) return false;
    room.categories = cleanTopics(list);
    return true;
  },
  // تقسيم الفرق
  assign(room, player, { who, team }) {
    if (player !== room.host || room.phase !== 'lobby' || !room.players[who]) return false;
    if (team !== NO_TEAM && !(team >= 0 && team < room.settings.teamCount)) return false;
    room.players[who].team = team;
    return true;
  },
  shuffleTeams(room, player) {
    if (player !== room.host || room.phase !== 'lobby') return false;
    const count = Math.max(1, Math.min(room.settings.teamCount, mostTeams(room)));
    shuffle(room.players.map((_, i) => i)).forEach((i, place) => (room.players[i].team = place % count));
    return true;
  },
  addTeam(room, player) {
    if (player !== room.host || room.phase !== 'lobby' || room.settings.teamCount >= mostTeams(room)) return false;
    room.settings.teamCount++;
    return true;
  },
  // الفاضية بس، واللي بعدها يتزحزحوا مكانها
  removeTeam(room, player, { team }) {
    if (player !== room.host || room.phase !== 'lobby' || room.settings.teamCount <= 2) return false;
    if (!(team >= 0 && team < room.settings.teamCount) || membersOf(room, team).length) return false;
    for (const p of room.players) if (p.team > team) p.team--;
    room.teamNames.splice(team, 1);
    room.teamNames.push('');
    room.settings.teamCount--;
    return true;
  },
  nameTeam(room, player, { team, name }) {
    if (player !== room.host || room.phase !== 'lobby' || !(team >= 0 && team < room.settings.teamCount)) return false;
    room.teamNames[team] = String(name ?? '').slice(0, TEAM_NAME_LENGTH);
    return true;
  },
  start(room, player, _, now) {
    if (player !== room.host || !['lobby', 'final'].includes(room.phase) || room.players.length < 2) return false;
    if (inTeams(room) && teamsProblem(room)) return false;
    if (!normalCount(room.categories)) return false;
    startGame(room, now);
    return true;
  },
  choose(room, player, { category, level }, now, used) {
    if (room.phase !== 'choosing' || player !== room.turn || !getCategory(category)) return false;
    const p = room.players[player];
    const available = availableCategories(room, p);
    if (!available.some((c) => !p.usedCategories.includes(c.id))) p.usedCategories = [];
    if (!available.some((c) => c.id === category)) return false;
    if (category === IMPOSSIBLE) {
      if (p.impossibleCount >= MAX_IMPOSSIBLE) return false;
      p.impossibleCount++;
      p.usedCategories.push(category);
      drawQuestion(room, category, IMPOSSIBLE_LEVEL, used, now);
      return true;
    }
    if (![0, 1, HARD].includes(level)) return false;
    p.usedCategories.push(category);
    drawQuestion(room, category, level, used, now);
    return true;
  },
  // بيختار، وبيكتب: للي بيتفرج بس، ومش بيأثروا على اللعب
  browse(room, player, { category, group }) {
    if (room.phase !== 'choosing' || player !== room.turn) return false;
    room.browsing = getCategory(category) ? category : '';
    if (group !== undefined) room.browsingGroup = GROUPS.some((g) => g.id === group) ? group : '';
    return true;
  },
  typing(room, player) {
    const q = room.question;
    if (room.phase !== 'question' || player !== q.answeredBy || q.showChoices || q.typing) return false;
    q.typing = true;
    return true;
  },
  react(room, player, { kind }, now) {
    const last = (room.reactions ??= []).findLast((r) => r.by === player);
    if (!REACTIONS[kind] || (last && now - last.at < REACTION_EVERY)) return false;
    const id = (room.reactions.at(-1)?.id ?? 0) + 1;
    room.reactions = [...room.reactions, { id, by: player, kind, at: now }].slice(-6);
    return true;
  },
  // شكله واسمه. الزرار بيظهر وهم واقفين بس، لكن لو اللعبة بدأت وهو بيغيّر بنقبلها. الاسم الفاضي يفضل القديم
  profile(room, player, { name, avatar }) {
    const p = room.players[player];
    p.name =
      String(name ?? '')
        .trim()
        .slice(0, 18) || p.name;
    p.avatar = cleanAvatar(avatar);
    return true;
  },
  chat(room, player, { text: message }, now) {
    const clean = String(message ?? '')
      .trim()
      .slice(0, CHAT.length);
    const { id: by, name, chatAt } = room.players[player];
    if (!clean || CHAT.closedIn.includes(room.phase) || (chatAt && now - chatAt < CHAT.every)) return false;
    room.players[player].chatAt = now;
    const id = (room.chat.at(-1)?.id ?? 0) + 1;
    room.chat = [...room.chat, { id, by, name, text: clean }].slice(-CHAT.keep);
    return true;
  },
  showChoices(room, player) {
    const q = room.question;
    if (room.phase !== 'question' || player !== q.answeredBy || q.showChoices) return false;
    q.showChoices = true;
    return true;
  },
  type(room, player, { answer }, now) {
    const q = room.question;
    if (room.phase !== 'question' || player !== q.answeredBy || q.showChoices) return false;
    return submitTyped(room, answer, now);
  },
  pick(room, player, { position }, now) {
    const q = room.question;
    if (room.phase !== 'question' || player !== q.answeredBy || !q.showChoices) return false;
    const choice = q.order[position];
    if (!visibleChoices(q).includes(choice)) return false;
    q.picked = choice;
    judge(room, choice === RIGHT, now);
    return true;
  },
  help(room, player, data, now) {
    const q = room.question;
    if (room.phase !== 'question' || q.via || player !== room.turn || !HELPS[data.help]) return false;
    const { usedHelps } = room.players[player];
    if (usedHelpsOf(room, player)[data.help] || !HELPS[data.help](room, q, data, now)) return false;
    usedHelps[data.help] = 1;
    return true;
  },
  steal(room, player, { reaction }, now) {
    const { claims } = room.question ?? {};
    if (room.phase !== 'steal' || !possibleThieves(room).includes(player)) return false;
    if (claims.some((c) => c.player === player)) return false;
    claims.push({ player, reaction: Math.max(0, Number(reaction) || 0) });
    const everyone = claims.length === possibleThieves(room).length;
    room.deadline = everyone ? now : Math.min(room.deadline, now + STEAL_GRACE);
    return true;
  },
  vote(room, player, { yes }, now) {
    if (room.phase !== 'vote' || !voters(room).includes(player)) return false;
    room.question.votes[player] = Boolean(yes);
    if (voters(room).every((i) => i in room.question.votes)) closeVote(room, now);
    return true;
  },
  next(room, player, _, now) {
    if (room.phase !== 'result') return false;
    nextTurn(room, now);
    return true;
  },
  // at: ساعة موبايله هو، عشان لو «خرج» وصلت بعد «رجع» ما نصدقهاش
  away(room, player, { at }, now) {
    const p = room.players[player];
    if (room.settings.antiCheat === ANTI_CHEAT.off || p.away || !(at > (p.seenAt ?? 0))) return false;
    p.seenAt = at;
    goAway(room, player, now);
    return true;
  },
  // seconds: غاب قد إيه. مهمة لو رسالة الخروج ما وصلتش
  back(room, player, { at, seconds }, now) {
    const p = room.players[player];
    if (room.settings.antiCheat === ANTI_CHEAT.off || !(at > (p.seenAt ?? 0))) return false;
    p.seenAt = at;
    if (!p.away) {
      const left = now - seconds * 1000;
      goAway(room, player, left);
      // السؤال جاله وهو بره أصلًا، فما شافوش
      if (isAnswering(room, player) && left < room.question.since) room.question.leftAt = 0;
    }
    comeBack(room, player, now);
    return true;
  },
  // id مش رقم، لأن الأرقام ممكن تتغير لحد ما يأكد
  kick(room, player, { id }, now) {
    const i = room.players.findIndex((p) => p.id === id);
    if (player !== room.host || i < 0 || i === room.host) return false;
    removePlayer(room, i, now);
    return true;
  },
  // خرج بإيده: قبل البداية مكانه يفضى، وفي نص اللعب مكانه ونقطه محفوظين لو رجع
  leave(room, player, _, now) {
    if (player === room.host) return false;
    room.players[player].away = false;
    if (room.phase === 'lobby') removePlayer(room, player, now);
    else setOnline(room, player, false, now);
    return true;
  },
  // صاحب الروم يعدّي دور حد نته فصل
  skip(room, player, _, now) {
    if (player !== room.host || room.phase !== 'choosing') return false;
    owner(room).answered++;
    nextTurn(room, now);
    return true;
  },
};

// used: أرقام الأسئلة اللي اتسألت قبل كده على موبايل صاحب الروم
export function applyAction(room, player, action, now, used) {
  if (!room.players[player] || !Object.hasOwn(ACTIONS, action?.type)) return false;
  return ACTIONS[action.type](room, player, action, now, used);
}

// بتتنادى كل ربع ثانية: وقت السؤال أو الخطف أو التصويت خلص؟
export function tick(room, now, used = {}) {
  // نص ثانية زيادة عشان رسالة «رجعت» تلحق توصل
  if (goneTooLong(room, now - 500)) {
    loseQuestion(room, now);
    return true;
  }
  if (!room.deadline || now < room.deadline) return false;
  if (room.phase === 'choosing') chooseForHim(room, now, used);
  else if (room.phase === 'question') judge(room, false, now, { reason: 'time' });
  else if (room.phase === 'vote') closeVote(room, now);
  else if (room.phase === 'reveal') startSteal(room, now);
  else if (room.phase === 'steal' && room.question.claims.length) giveToFastest(room, now);
  else if (room.phase === 'steal') finish(room, false, room.question.points);
  else return false;
  return true;
}

// i: رقم اللاعب
export function setOnline(room, i, online, now) {
  const player = room.players[i];
  if (!player || player.online === online) return false;
  player.online = online;
  if (!online) hurryAbsent(room, now);
  else if (room.phase === 'choosing' && i === room.turn) startChoosing(room, now); // رجع، فياخد وقته
  return true;
}

// ---------- اللي بيظهر على كل الموبايلات ----------
// الإجابة الصح ما بتخرجش من موبايل صاحب الروم غير بعد السؤال (أو في التصويت)
export function publicView(room, now) {
  const q = room.question;
  const playingNow = ['choosing', 'question', 'reveal', 'steal', 'vote'].includes(room.phase);
  // اللي بعده: كأن السؤال ده خلص
  const after = room.players.map((p, i) => (playingNow && i === room.turn ? { ...p, answered: p.answered + 1 } : p));
  return {
    code: room.code,
    host: room.host,
    epoch: room.epoch,
    phase: room.phase,
    turn: room.turn,
    categories: room.categories,
    browsing: room.browsing ?? '',
    browsingGroup: room.browsingGroup ?? '',
    reactions: room.reactions ?? [],
    chat: room.chat,
    settings: room.settings,
    teamNames: room.teamNames,
    leftScores: room.leftScores,
    remaining: room.deadline ? Math.max(0, room.deadline - now) : 0,
    next: room.phase === 'lobby' || room.phase === 'final' ? -1 : nextPlayer({ ...room, players: after }),
    players: room.players.map(({ key, ...p }, i) => ({ ...p, usedHelps: usedHelpsOf(room, i) })),
    question: q && publicQuestion(room, q),
  };
}

function publicQuestion(room, q) {
  const [question, ...answers] = text(q);
  const finished = room.phase === 'result';
  return {
    category: q.category,
    level: q.level,
    text: question,
    points: finished ? q.points : pointsFor(q),
    lastPoints: room.phase === 'reveal' ? q.points : 0,
    choicePoints: pointsFor({ ...q, showChoices: true }),
    choices: q.showChoices ? q.order.map((i) => (visibleChoices(q).includes(i) ? answers[i] : null)) : null,
    canType: !q.mustChoose && q.level > 0,
    doubled: Boolean(q.doubled),
    auto: Boolean(q.auto),
    via: q.via ?? '',
    answeredBy: q.answeredBy,
    reason: q.reason ?? '',
    lostTurn: Boolean(q.lostTurn),
    thieves: room.phase === 'steal' ? possibleThieves(room) : [],
    claimed: q.claims.map((c) => c.player),
    voted: Object.keys(q.votes).map(Number),
    voteResult: q.voted ?? null,
    // آخر إجابة غلط، عشان الكل يشوف اختار إيه وقت الخطف
    wrong:
      ['reveal', 'steal'].includes(room.phase) && !['time', 'away'].includes(q.reason)
        ? (answers[q.wrongPicks.at(-1)] ?? q.typed ?? '')
        : '',
    // اختارها من الأسئلة نفسها، مش كلام كتبه (الآيات والأعلام فيها HTML)
    wrongIsChoice: q.reason !== 'time' && q.reason !== 'away' && Boolean(answers[q.wrongPicks.at(-1)]),
    typing: Boolean(q.typing),
    typed: room.phase === 'vote' || finished ? (q.typed ?? '') : '',
    answer: room.phase === 'vote' || finished ? answers[RIGHT] : '',
    correct: finished ? q.correct : null,
    comment: finished ? q.comment : '',
  };
}

// تاريخ الإجابات بيكبر مع اللعب وبيتبعت مع كل تحديث، فبنبعته مضغوط: khulafa,2,1,5,steal|...
export const packView = (view) => ({
  ...view,
  players: view.players.map((p) => ({
    ...p,
    history: p.history.map((h) => [h.category, h.level, h.correct ? 1 : 0, h.points, h.via ?? ''].join()).join('|'),
  })),
});
const unpackHistory = (text) =>
  text
    .split('|')
    .filter(Boolean)
    .map((line) => {
      const [category, level, correct, points, via] = line.split(',');
      return {
        category,
        level: Number(level),
        correct: correct === '1',
        points: Number(points),
        via: via || undefined,
      };
    });
export const unpackView = (view) => ({
  ...view,
  players: view.players.map((p) => ({
    ...p,
    history: typeof p.history === 'string' ? unpackHistory(p.history) : p.history,
  })),
});

// ---------- نقل القعدة لموبايل تاني ----------
// اللي مش ظاهر في publicView ومحتاجه أي حد يكمّل مكان صاحب القعدة. متشفّر شكلًا بس، عشان الإجابة
// ما تبانش لحد بالغلط. مش سر حقيقي: الأسئلة نفسها موجودة في ملفات اللعبة

export function backupOf(room) {
  const { question, asked, lastInTeam } = room;
  const json = JSON.stringify({ question, asked, lastInTeam, keys: room.players.map((p) => p.key) });
  return btoa(String.fromCharCode(...new TextEncoder().encode(json).map((byte) => byte ^ 90)));
}

function readBackup(text) {
  const bytes = Uint8Array.from(atob(text), (char) => char.charCodeAt(0) ^ 90);
  return JSON.parse(new TextDecoder().decode(bytes));
}

// view: آخر حالة اتبعتت ومعاها backup. host: رقم اللي هيمسك القعدة
export function takeOver({ backup, ...packed }, host, now) {
  const view = unpackView(packed);
  const { keys, ...hidden } = readBackup(backup);
  const room = {
    ...createRoom(view.code),
    ...hidden,
    phase: view.phase,
    turn: view.turn,
    settings: { ...createRoom('').settings, ...view.settings },
    leftScores: view.leftScores ?? {},
    chat: view.chat ?? [],
    categories: view.categories ?? null,
    teamNames: view.teamNames ?? createRoom('').teamNames,
    host,
    epoch: view.epoch + 1,
    players: view.players.map((p, i) => ({ ...p, chatAt: 0, key: keys[i], online: p.online && i !== view.host })),
  };
  // وقت جديد للمرحلة اللي وقفوا عندها، عشان محدش يتظلم
  const seconds = { ...ROOM_SECONDS, question: room.settings.timeLimit, choosing: room.settings.chooseTime }[
    room.phase
  ];
  room.deadline = seconds ? now + seconds * 1000 : 0;
  if (room.question) Object.assign(room.question, { since: now, leftAt: room.question.leftAt ? now : 0 });
  hurryAbsent(room, now);
  return room;
}
