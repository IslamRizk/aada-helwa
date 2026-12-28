// تحويل الألعاب المحفوظة من النسخة القديمة (family-quiz-5) لأسامي الحقول الجديدة

const SCREENS = {
  gate: 'password',
  cat: 'category',
  lvl: 'level',
  q: 'question',
  pick: 'choosePlayer',
  miss: 'steal',
  res: 'result',
  pen: 'penalty',
  board: 'scoreboard',
  end: 'final',
};
const STATE = {
  v: 'screen',
  L: 'savedPlayers',
  P: 'players',
  R: 'questionsPerPlayer',
  M: 'turnOrder',
  T: 'timeLimit',
  K: 'maxSteals',
  N: 'noRepeatCategory',
  snd: 'soundOn',
  rd: 'readAloud',
  rl: 'lastReadAloud',
  ds: 'settingsOpen',
  t: 'turn',
  used: 'usedQuestions',
  c: 'chosenCategory',
  q: 'question',
  sq: 'stealQueue',
  b: 'beforeScoreboard',
  pb: 'beforePenalty',
  mb: 'beforeMenu',
  pi: 'penaltyPlayer',
  pw: 'penaltyReason',
  log: 'penaltyLog',
};
const PLAYER = {
  n: 'name',
  m: 'members',
  a: 'avatar',
  s: 'score',
  c: 'usedCategories',
  im: 'impossibleCount',
  k: 'answered',
  st: 'steals',
  dr: 'passes',
  u: 'usedHelps',
  h: 'history',
  pen: 'hostPenalty',
};
const HISTORY = { c: 'category', l: 'level', p: 'points', tag: 'via' };
const QUESTION = {
  c: 'category',
  l: 'level',
  i: 'index',
  o: 'order',
  hid: 'hidden',
  left: 'timeLeft',
  by: 'answeredBy',
  bads: 'wrongPicks',
  tried: 'askedToSteal',
  free: 'withoutChoices',
  w: 'helpInProgress',
  m: 'via',
  x2: 'doubled',
  pz: 'paused',
  ok: 'correct',
  p: 'points',
  say: 'comment',
  ban: 'lostTurn',
  why: 'reason',
  show: 'answerShown',
  pick: 'picked',
};
const HELPS = { half: 'removeTwo', call: 'callFriend', dress: 'passOn', dbl: 'double' };
const VIA = { dress: 'passOn' };

const rename = (object, names) => Object.fromEntries(Object.entries(object).map(([k, v]) => [names[k] ?? k, v]));

function player(old) {
  const p = rename(old, PLAYER);
  if (p.usedHelps) p.usedHelps = rename(p.usedHelps, HELPS);
  if (p.history) {
    p.history = p.history.map(({ ok, ...h }) => ({ ...rename(h, HISTORY), correct: ok, via: VIA[h.tag] ?? h.tag }));
  }
  return p;
}

function question(old) {
  const q = rename(old, QUESTION);
  q.via = VIA[q.via] ?? q.via;
  q.helpInProgress = HELPS[q.helpInProgress] ?? q.helpInProgress;
  if (q.call) q.call = rename(q.call, { n: 'name', left: 'secondsLeft' });
  return q;
}

export function migrateV5(old) {
  if (!Array.isArray(old.P)) return null;
  const s = rename(old, STATE);
  for (const key of ['screen', 'beforeScoreboard', 'beforePenalty', 'beforeMenu']) s[key] = SCREENS[s[key]] ?? s[key];
  s.players = s.players.map(player);
  s.savedPlayers = Object.fromEntries(
    Object.entries(s.savedPlayers ?? {}).map(([mode, list]) => [mode, list.map(player)]),
  );
  if (s.question) s.question = question(s.question);
  if (s.penaltyLog) s.penaltyLog = s.penaltyLog.map((x) => rename(x, { i: 'player', n: 'amount', w: 'reason' }));
  return s;
}
