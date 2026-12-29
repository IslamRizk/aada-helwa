// اختبارات الروم: التصحيح وقواعد اللعب من كذا موبايل
import { isPhotoText, receivePhoto } from '../src/services/photos.service.js';
import { PEOPLE, cleanAvatar, face, presetAvatar } from '../src/shared/avatars.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyAction,
  availableCategories,
  backupOf,
  createRoom,
  joinRoom,
  packView,
  publicView,
  setOnline,
  skipTime,
  takeOver,
  tick,
  unpackView,
} from '../src/room/room-game.js';
import { nameOfTeam, quotas, teamCounts, teamScore, teamsProblem } from '../src/room/teams.js';
import { ROOM_SECONDS } from '../src/core/config.js';
import { checkAnswer } from '../src/room/answer-check.js';
import { canBeTyped, getCategory } from '../src/questions/index.js';
import { buildFromDisk } from '../tools/questions.js';

buildFromDisk();

test('التصحيح بيسامح في الإملا', () => {
  const cases = [
    ['اسكندريه', 'الإسكندرية', 'right'],
    ['القاهره', 'القاهرة', 'right'],
    ['عبدالحليم حافظ', 'عبد الحليم حافظ', 'right'],
    ['حافظ', 'عبد الحليم حافظ', 'right'],
    ['نواكشط', 'نواكشوط', 'right'],
    ['سورة التوبة', 'التوبة', 'right'],
    ['سيدنا يونس', 'يونس', 'right'],
    ['هى ام كلثوم', 'أم كلثوم', 'right'],
    ['١٩٧٣', '1973', 'right'],
    ['سنة 1973', '1973', 'right'],
    ['خمسة', '5', 'right'],
    ['1974', '1973', 'wrong'],
    ['he', 'He', 'right'],
    ['باريس', 'القاهرة', 'wrong'],
    ['عبد الله', 'عبد الله بن مسعود', 'unsure'],
    ['عمر', 'عمر بن الخطاب', 'unsure'],
    ['Cairo', 'القاهرة', 'unsure'],
    ['   ', 'القاهرة', 'wrong'],
    ['؟!', 'القاهرة', 'wrong'],
  ];
  for (const [typed, answer, expected] of cases)
    assert.equal(checkAnswer(typed, [answer]), expected, `${typed} = ${answer}`);
  assert.equal(checkAnswer('النيجر', ['نيجيريا'], ['النيجر']), 'wrong');
  assert.equal(checkAnswer('عمرو يوسف', ['أحمد عز', 'عمرو يوسف']), 'right');
});

test('كل إجابة ممكن تتكتب بتتحسب صح لو اتكتبت مظبوط، والاختيار الغلط غلط', () => {
  for (const id of ['geo', 'film', 'foot', 'hist', 'sira', 'imp']) {
    for (const q of getCategory(id).questions.flat().filter(canBeTyped)) {
      const [question, answer, ...wrong] = q;
      assert.equal(checkAnswer(answer, [answer], wrong), 'right', question);
      for (const w of wrong) assert.notEqual(checkAnswer(w, [answer], wrong), 'right', `${question} ${w}`);
    }
  }
});

function newGame(count = 3) {
  const room = createRoom('123456');
  for (let i = 0; i < count; i++) joinRoom(room, { key: `k${i}`, id: `p${i}`, name: `لاعب ${i}`, avatar: i });
  const used = {};
  const act = (player, type, data = {}, now = 0) => applyAction(room, player, { type, ...data }, now, used);
  act(0, 'start');
  return { room, act };
}
const REVEAL = ROOM_SECONDS.reveal * 1000;
const scores = (room) => room.players.map((p) => p.score);
// سؤال ينفع يتكتب، من غير ما نعتمد على الحظ
function typedQuestion({ room, act }, level = 1) {
  act(room.turn, 'choose', { category: 'geo', level });
  const q = room.question;
  q.index = getCategory('geo').questions[level].findIndex((x) => canBeTyped(x) && /عاصمة/.test(x[0]));
  Object.assign(q, { mustChoose: false, showChoices: false });
  return getCategory('geo').questions[level][q.index];
}

test('صاحب الدور بس هو اللي يختار ويجاوب', () => {
  const { room, act } = newGame();
  assert.equal(room.turn, 0);
  assert.equal(act(1, 'choose', { category: 'geo', level: 0 }), false);
  assert.equal(act(0, 'choose', { category: 'geo', level: 0 }), true);
  assert.equal(act(1, 'pick', { position: 0 }), false);
  assert.equal(act(0, 'constructor'), false);
});

test('المتوسط بالكتابة 3، وبعد الاختيارات 2', () => {
  const game = newGame();
  const [, answer] = typedQuestion(game);
  game.act(0, 'type', { answer });
  assert.deepEqual(scores(game.room), [3, 0, 0]);
  game.act(1, 'next');
  typedQuestion(game);
  game.act(1, 'showChoices');
  game.act(1, 'pick', { position: game.room.question.order.indexOf(0) });
  assert.deepEqual(scores(game.room), [3, 2, 0]);
});

test('الإجابة الصح ما بتتبعتش للموبايلات قبل ما السؤال يخلص', () => {
  const game = newGame();
  const [, answer] = typedQuestion(game);
  assert.ok(!JSON.stringify(publicView(game.room, 0)).includes(answer));
  assert.ok(!JSON.stringify(publicView(game.room, 0)).includes('"key"'));
  game.act(0, 'type', { answer: 'زززززز' });
  assert.equal(game.room.phase, 'reveal');
  assert.equal(publicView(game.room, 0).question.wrong, 'زززززز');
  assert.ok(!JSON.stringify(publicView(game.room, 0)).includes(answer));
});

test('الخطف لأسرع واحد حتى لو رسالته وصلت متأخرة، والغلط يحرمه من سؤال', () => {
  const game = newGame();
  const { room, act } = game;
  typedQuestion(game);
  act(0, 'type', { answer: 'زززززز' }, 1000);
  assert.equal(act(1, 'steal', { reaction: 1 }, 1000), false); // لسه الإجابة الغلط بتتعرض
  tick(room, 1000 + REVEAL);
  assert.equal(act(0, 'steal', { reaction: 1 }, 3000), false);
  act(1, 'steal', { reaction: 900 }, 3000);
  act(2, 'steal', { reaction: 400 }, 3100);
  tick(room, 3100);
  assert.equal(room.question.answeredBy, 2);
  act(2, 'pick', { position: room.question.order.indexOf(1) }, 4000);
  assert.deepEqual(scores(room), [-1, 0, -2]);
  assert.equal(room.players[2].answered, 1);
  tick(room, 4000 + REVEAL);
  assert.equal(room.phase, 'steal');
  tick(room, 60000);
  assert.equal(room.phase, 'result');
});

test('لو السيستم مش متأكد الباقيين يصوّتوا، والتعادل لصالحه', () => {
  for (const [votes, points] of [
    [[true, true], 3],
    [[true, false], 3],
    [[false, false], -1],
  ]) {
    const game = newGame();
    const { room, act } = game;
    typedQuestion(game);
    act(0, 'type', { answer: 'Cairo' });
    assert.equal(room.phase, 'vote');
    assert.equal(act(0, 'vote', { yes: true }), false);
    act(1, 'vote', { yes: votes[0] });
    act(2, 'vote', { yes: votes[1] });
    assert.equal(room.phase, 'result');
    assert.equal(scores(room)[0], points);
  }
});

test('الوقت لو خلص يتحسب غلط، واللعبة بتوصل للنهاية', () => {
  const { room, act } = newGame(2);
  let now = 0;
  for (let i = 0; room.phase !== 'final'; i++) {
    assert.ok(i < 50, 'اللعبة ما خلصتش');
    act(room.turn, 'choose', { category: 'film', level: i % 3 }, now);
    while (room.phase !== 'result') tick(room, (now += 100000));
    act(0, 'next', {}, now);
  }
  assert.deepEqual(
    room.players.map((p) => p.answered),
    [5, 5],
  );
});

test('المساعدات مرة واحدة، و«لبّس صاحبك» بينقل السؤال', () => {
  const { room, act } = newGame();
  act(0, 'choose', { category: 'imp' });
  assert.equal(act(0, 'help', { help: 'passOn', to: 0 }), false);
  assert.equal(act(0, 'help', { help: 'passOn', to: 2 }), true);
  assert.equal(room.question.answeredBy, 2);
  assert.equal(publicView(room, 0).question.points, 5);
  tick(room, 1e9);
  assert.deepEqual(scores(room), [0, 0, -5]);
  assert.equal(room.phase, 'result');
});

test('إعدادات القعدة: عدد الخطف ومنع تكرار القسم', () => {
  const room = createRoom('123456');
  for (let i = 0; i < 2; i++) joinRoom(room, { key: `k${i}`, id: `p${i}`, name: `لاعب ${i}`, avatar: i });
  const act = (player, action) => applyAction(room, player, action, 0, {});
  assert.equal(act(1, { type: 'settings', maxSteals: 0 }), false);
  act(0, { type: 'settings', questionsPerPlayer: 20, maxSteals: 0, noRepeatCategory: 1, code: 5 });
  assert.deepEqual(room.settings, {
    ...createRoom('').settings,
    questionsPerPlayer: 20,
    maxSteals: 0,
    noRepeatCategory: 1,
  });
  act(0, { type: 'start' });
  act(0, { type: 'choose', category: 'geo', level: 0 });
  act(0, { type: 'pick', position: room.question.order.indexOf(1) });
  assert.equal(room.phase, 'result'); // من غير خطف
  act(0, { type: 'next' });
  assert.equal(act(1, { type: 'choose', category: 'geo', level: 0 }), true); // القسم يتشال من عند اللي اختاره بس
  act(1, { type: 'pick', position: room.question.order.indexOf(0) });
  act(1, { type: 'next' });
  assert.equal(act(0, { type: 'choose', category: 'geo', level: 0 }), false);
  for (const c of availableCategories(room, room.players[0])) room.players[0].usedCategories.push(c.id);
  assert.equal(act(0, { type: 'choose', category: 'geo', level: 0 }), true); // خلصوا كلهم فرجعوا
});

test('الوش اللي جاي من موبايل تاني بيتراجع قبل ما يترسم', () => {
  const room = createRoom('123456');
  joinRoom(room, { key: 'a', id: 'a', name: 'أ', avatar: '5010072' });
  joinRoom(room, { key: 'b', id: 'b', name: 'ب', avatar: '<script>' });
  joinRoom(room, { key: 'c', id: 'c', name: 'ج', avatar: 3 });
  // الوش المرسوم القديم بيتحول لشخصية، والحجاب يفضل حجاب
  assert.ok(['p01', 'p09', 'p24', 'p25'].includes(room.players[0].avatar.slice(0, 3)));
  for (const p of room.players) assert.match(p.avatar, /^p\d\d[0-4]$/);
});

test('اللي بيتفرج: القسم اللي اتداس عليه، وبيكتب، وردود الفعل', () => {
  const game = newGame();
  const { room, act } = game;
  assert.equal(act(1, 'browse', { category: 'geo' }), false);
  act(0, 'browse', { category: 'geo' });
  assert.equal(publicView(room, 0).browsing, 'geo');
  typedQuestion(game);
  act(0, 'typing');
  assert.equal(publicView(room, 0).question.typing, true);
  assert.equal(act(2, 'react', { kind: 1 }, 5000), true);
  assert.equal(act(2, 'react', { kind: 1 }, 5100), false); // من غير إغراق
  assert.equal(act(1, 'react', { kind: 99 }, 5100), false);
  assert.deepEqual(
    publicView(room, 0).reactions.map((r) => [r.by, r.kind]),
    [[2, 1]],
  );
});

test('وقت اختيار القسم: السيستم يختار سهل، والفاصل دوره يعدّي بعد 10 ثواني', () => {
  const { room, act } = newGame();
  tick(room, 29000);
  assert.equal(room.phase, 'choosing');
  act(0, 'browse', { category: 'hist' }, 29000);
  tick(room, 30000);
  assert.deepEqual([room.phase, room.question.category, room.question.level], ['question', 'hist', 0]);
  assert.equal(publicView(room, 30000).question.auto, true);
  act(0, 'pick', { position: room.question.order.indexOf(0) }, 31000);
  setOnline(room, 1, false, 32000);
  act(0, 'next', {}, 40000);
  assert.equal(room.turn, 1);
  tick(room, 49000);
  assert.equal(room.turn, 1);
  tick(room, 50000);
  assert.deepEqual([room.turn, room.phase, room.players[1].answered], [2, 'choosing', 1]);
  // بره اللعبة وقت الاختيار: دوره يعدّي، والسيستم ما يختارش لحد مش موجود
  const other = newGame();
  other.act(0, 'away', { at: 1 }, 1000);
  tick(other.room, 30000);
  assert.deepEqual([other.room.turn, other.room.phase], [1, 'choosing']);
  // فصل في نص اختياره، وبعدها رجع
  setOnline(room, 2, false, 51000);
  assert.equal(room.deadline, 61000);
  setOnline(room, 2, true, 55000);
  assert.equal(room.deadline, 85000);
  // فاضل له «مستحيل» بس، والسيستم ما يختارهوش
  room.settings.noRepeatCategory = 1;
  room.players[2].usedCategories = availableCategories(room, room.players[2])
    .map((c) => c.id)
    .filter((id) => id !== 'imp');
  tick(room, 85000);
  assert.notEqual(room.question.category, 'imp');
  assert.equal(room.question.level, 0);
});

// sizes: كام واحد في كل فرقة
function teamGame(sizes) {
  const room = createRoom('123456');
  const team = sizes.flatMap((size, t) => Array(size).fill(t));
  team.forEach((_, i) => joinRoom(room, { key: `k${i}`, id: `p${i}`, name: `لاعب ${i}`, avatar: i }));
  const act = (player, type, data = {}, now = 0) => applyAction(room, player, { type, ...data }, now, {});
  act(0, 'settings', { teams: 1, teamCount: sizes.length });
  team.forEach((t, who) => act(0, 'assign', { who, team: t }));
  return { room, act };
}

test('الفرق: عدد الأسئلة بيتقسم بالتساوي، وبيبدّلوا الأدوار', () => {
  assert.deepEqual(teamCounts(teamGame([3, 2]).room), [6, 12, 18]);
  assert.deepEqual(teamCounts(teamGame([5, 4]).room), [20]);
  assert.deepEqual(teamCounts(teamGame([7, 5]).room), [10, 15, 20]); // مفيش رقم يتقسم على الاتنين
  for (const sizes of [
    [3, 2],
    [2, 2, 2],
    [7, 5],
    [4, 3],
  ]) {
    const { room, act } = teamGame(sizes);
    act(0, 'settings', { teamQuestions: 6 });
    assert.equal(act(0, 'start'), true);
    const turns = [];
    while (room.phase !== 'final') {
      assert.equal(room.turn, turns.length ? turns.next : room.turn);
      turns.push(room.turn);
      turns.next = publicView(room, 0).next;
      act(room.turn, 'choose', { category: 'geo', level: 0 });
      act(room.turn, 'pick', { position: room.question.order.indexOf(0) });
      act(0, 'next');
    }
    assert.equal(turns.next, -1);
    const teams = turns.map((i) => room.players[i].team);
    teams.forEach((t, i) => assert.equal(t, i % sizes.length));
    const perPlayer = room.players.map((_, i) => turns.filter((t) => t === i).length);
    assert.deepEqual(perPlayer, quotas(room));
    if (sizes[0] === 3) assert.deepEqual(perPlayer, [2, 2, 2, 3, 3]);
  }
});

test('الفرقة ما تخطفش من نفسها ولا تصوّت لنفسها، والمساعدات للفرقة كلها', () => {
  const game = teamGame([2, 2]);
  const { room, act } = game;
  act(0, 'start');
  typedQuestion(game);
  assert.equal(act(0, 'help', { help: 'passOn', to: 1 }), false); // زميله
  assert.equal(act(0, 'help', { help: 'double' }), true);
  assert.equal(publicView(room, 0).players[1].usedHelps.double, 1);
  act(0, 'type', { answer: 'زززززز' });
  tick(room, REVEAL);
  assert.deepEqual(publicView(room, 0).question.thieves, [2, 3]);
  act(2, 'steal', { reaction: 1 }, 2000);
  tick(room, 9000);
  act(2, 'pick', { position: room.question.order.indexOf(1) }, 9000);
  assert.equal(room.phase, 'result'); // زميل اللي خطف وغلط ما يخطفش تاني
  act(0, 'next');
  assert.equal(room.turn, 2);
  typedQuestion(game);
  act(2, 'type', { answer: 'Cairo' });
  assert.equal(act(3, 'vote', { yes: true }), false);
  act(0, 'vote', { yes: true });
  act(1, 'vote', { yes: true });
  assert.equal(room.phase, 'result');
  act(0, 'next');
  assert.equal(room.turn, 1);
  typedQuestion(game);
  assert.equal(act(1, 'help', { help: 'double' }), false); // زميله استخدمها
});

test('تقسيم الفرق: صاحب القعدة بس، وما تبدأش ناقصة', () => {
  const { room, act } = teamGame([2, 2]);
  assert.equal(act(1, 'assign', { who: 0, team: 1 }), false);
  act(0, 'assign', { who: 0, team: 1 });
  assert.equal(act(0, 'start'), false);
  assert.equal(act(0, 'addTeam'), false); // 4 لاعيبة = فرقتين بس
  act(0, 'shuffleTeams');
  assert.equal(teamsProblem(room), '');
  assert.equal(act(0, 'start'), true);
  // اللي يدخل في النص يروح لفرقة من غير ما يزوّد أسئلتها
  joinRoom(room, { key: 'new', id: 'new', name: 'جديد', avatar: 0 });
  assert.equal(room.players[4].quota, 0);
  assert.notEqual(room.players[4].team, -1);
});

// لعبة بتكمّل لحد الآخر، وكل دور لازم يبقى على حد موجود
function playOut(room, act) {
  let now = 1e6;
  for (let i = 0; room.phase !== 'final'; i++) {
    assert.ok(i < 300, 'ما خلصتش');
    assert.ok(room.players[room.turn]);
    if (room.phase === 'choosing') act(room.turn, 'choose', { category: 'geo', level: i % 3 }, now);
    else if (room.phase === 'result') act(0, 'next', {}, now);
    else tick(room, (now += 1e5));
    publicView(room, now);
  }
}

test('صاحب القعدة يخرّج حد: في أي مرحلة اللعبة تكمّل على الصح', () => {
  const { room, act } = newGame(4);
  assert.equal(act(1, 'kick', { id: 'p2' }), false);
  assert.equal(act(0, 'kick', { id: 'p0' }), false);
  assert.equal(act(0, 'kick', { id: 'مش موجود' }), false);
  act(0, 'kick', { id: 'p1' }); // مش دوره
  assert.deepEqual([room.players.length, room.turn, room.phase], [3, 0, 'choosing']);
  act(0, 'choose', { category: 'geo', level: 0 });
  act(0, 'pick', { position: room.question.order.indexOf(0) });
  act(0, 'next');
  assert.equal(room.players[room.turn].id, 'p2');
  act(1, 'choose', { category: 'geo', level: 0 });
  act(0, 'kick', { id: 'p2' }); // وهو بيجاوب
  assert.deepEqual([room.players[room.turn].id, room.phase, room.question], ['p3', 'choosing', null]);
  playOut(room, act);
  assert.deepEqual(
    room.players.map((p) => p.answered),
    [5, 5],
  );
});

test('حد يخرج وقت الخطف أو التصويت: الأصوات واللي خطف يفضلوا لأصحابهم', () => {
  const game = newGame(4);
  const { room, act } = game;
  typedQuestion(game);
  act(0, 'type', { answer: 'زززززز' });
  tick(room, REVEAL);
  act(3, 'steal', { reaction: 5 }, 2000);
  act(0, 'kick', { id: 'p1' }, 2000);
  tick(room, 5000);
  assert.equal(room.players[room.question.answeredBy].id, 'p3');
  act(0, 'kick', { id: 'p3' }, 5000); // اللي خطف نفسه: السؤال يتلغي ويتحسب على صاحبه
  assert.deepEqual([room.players[room.turn].id, room.players[0].answered], ['p2', 1]);

  const other = newGame(4);
  typedQuestion(other);
  other.act(0, 'type', { answer: 'Cairo' });
  other.act(3, 'vote', { yes: false });
  other.act(0, 'kick', { id: 'p1' });
  assert.deepEqual(other.room.question.votes, { 2: false });
});

test('حد يخرج من فرقة: نقطه وأسئلته لزمايله، وآخر فرقة تنهي اللعبة', () => {
  for (const id of ['p1', 'p2', 'p4']) {
    const { room, act } = teamGame([3, 2]);
    act(0, 'settings', { teamQuestions: 6 });
    act(0, 'start');
    for (let i = 0; i < 4; i++) {
      act(room.turn, 'choose', { category: 'geo', level: 0 });
      act(room.turn, 'pick', { position: room.question.order.indexOf(0) });
      act(0, 'next');
    }
    const total = () => [0, 1].map((t) => teamScore(room, t));
    assert.deepEqual(total(), [2, 2]);
    act(0, 'kick', { id });
    assert.deepEqual(total(), [2, 2]);
    assert.equal(room.players[room.turn].team, id === 'p2' ? 1 : 0); // دوره هو يروح للي بعده
    let asked = 0;
    while (room.phase !== 'final') {
      asked++;
      act(room.turn, 'choose', { category: 'geo', level: 0 });
      act(room.turn, 'pick', { position: room.question.order.indexOf(0) });
      act(0, 'next');
    }
    assert.equal(asked, 8);
    assert.deepEqual(total(), [6, 6]);
  }
  const { room, act } = teamGame([2, 2]);
  act(0, 'start');
  act(0, 'kick', { id: 'p2' });
  assert.equal(room.phase, 'choosing');
  act(0, 'kick', { id: 'p3' });
  assert.equal(room.phase, 'final');
});

test('اللي يخرج بإيده: قبل البداية مكانه يفضى، وفي اللعب مكانه محفوظ', () => {
  const room = createRoom('123456');
  for (let i = 0; i < 3; i++) joinRoom(room, { key: `k${i}`, id: `p${i}`, name: `لاعب ${i}`, avatar: i });
  const act = (player, type, now = 0) => applyAction(room, player, { type }, now, {});
  act(1, 'leave');
  assert.deepEqual(
    room.players.map((p) => p.id),
    ['p0', 'p2'],
  );
  assert.equal(act(0, 'leave'), false);
  act(0, 'start');
  act(1, 'leave');
  assert.deepEqual([room.players.length, room.players[1].online], [2, false]);
});

test('خروج عشوائي في ألعاب كتير: اللعبة دايمًا بتوصل للنهاية، واللي بيتبعت مضغوط بيرجع زي ما هو', () => {
  for (let round = 0; round < 300; round++) {
    const { room, act } = round % 2 ? newGame(6) : teamGame([3, 2, 2]);
    if (round % 2 === 0) act(0, 'start');
    let now = 0;
    for (let i = 0; room.phase !== 'final'; i++) {
      assert.ok(i < 900);
      now += Math.random() < 0.5 ? 500 : 1e5;
      const any = Math.floor(Math.random() * room.players.length);
      const roll = Math.random();
      if (Math.random() < 0.1) act(any, 'away', { at: now }, now);
      if (Math.random() < 0.1) act(any, 'back', { at: now, seconds: Math.random() * 20 }, now);
      if (roll < 0.03) act(room.host, 'kick', { id: room.players[any].id }, now);
      else if (roll < 0.06) setOnline(room, any, any === room.host || Math.random() < 0.7, now);
      else if (room.phase === 'choosing') act(room.turn, 'choose', { category: 'geo', level: i % 3 }, now);
      else if (room.phase === 'question' && !room.question.showChoices)
        act(room.question.answeredBy, 'type', { answer: 'Cairo' }, now);
      else if (room.phase === 'question') act(room.question.answeredBy, 'pick', { position: i % 4 }, now);
      else if (room.phase === 'steal') act(any, 'steal', { reaction: 1 }, now);
      else if (room.phase === 'vote') act(any, 'vote', { yes: true }, now);
      else if (room.phase === 'result') act(any, 'next', {}, now);
      tick(room, now);
      assert.equal(room.players[room.host].id, 'p0');
      const sent = JSON.parse(JSON.stringify({ ...publicView(room, now), backup: backupOf(room) }));
      assert.doesNotThrow(() => takeOver(sent, 0, now));
      const packed = JSON.parse(JSON.stringify(packView(sent)));
      assert.deepEqual(JSON.parse(JSON.stringify(unpackView(packed))), sent);
      assert.equal(JSON.stringify(takeOver(packed, 0, now)), JSON.stringify(takeOver(sent, 0, now)));
    }
  }
});

test('منع الغش: الكل يعرف في ساعتها، وبعد 3 ثواني السؤال يضيع ويتخطف', () => {
  const game = newGame();
  const { room, act } = game;
  typedQuestion(game);
  // حد مش عليه السؤال: تنبيه من غير عقاب
  act(1, 'away', { at: 100 }, 1000);
  assert.equal(publicView(room, 1000).players[1].away, true);
  tick(room, 20000);
  assert.equal(room.phase, 'question');
  act(1, 'back', { at: 200, seconds: 19 }, 20000);
  assert.deepEqual([room.players[1].away, room.players[1].exits], [false, 1]);
  // صاحب السؤال: ثانيتين وبعدهم ثانية ونص
  act(0, 'away', { at: 100 }, 21000);
  assert.equal(publicView(room, 21000).players[0].away, true);
  act(0, 'back', { at: 200, seconds: 2 }, 23000);
  tick(room, 23000);
  assert.equal(room.phase, 'question');
  act(0, 'away', { at: 150 }, 24100); // رسالة قديمة وصلت متأخرة
  assert.equal(room.players[0].away, false);
  act(0, 'away', { at: 300 }, 25000);
  tick(room, 25900);
  assert.equal(room.phase, 'question');
  tick(room, 26600);
  assert.equal(room.phase, 'reveal');
  assert.equal(room.question.reason, 'away');
  assert.equal(publicView(room, 26600).question.wrong, '');
  assert.deepEqual(scores(room), [-1, 0, 0]);
  tick(room, 30000);
  assert.deepEqual(publicView(room, 30000).question.thieves, [1, 2]);
  // اللي خطف وخرج هو كمان
  act(1, 'steal', { reaction: 1 }, 30000);
  tick(room, 31000);
  act(1, 'away', { at: 900 }, 32000);
  tick(room, 37600);
  assert.deepEqual([room.question.reason, room.players[1].score, room.players[1].answered], ['away', -2, 1]);
});

test('منع الغش: رسالة الخروج ما وصلتش، واللي كان بره قبل السؤال، والإعدادات التانية', () => {
  const start = (antiCheat) => {
    const game = newGame();
    game.room.settings.antiCheat = antiCheat;
    typedQuestion(game);
    return game;
  };
  let { room, act } = start(2);
  act(0, 'back', { at: 500, seconds: 8 }, 10000);
  assert.deepEqual([room.phase, room.question.reason, room.players[0].exits], ['reveal', 'away', 1]);
  ({ room, act } = start(2));
  act(0, 'back', { at: 500, seconds: 30 }, 10000); // خرج قبل ما السؤال ييجي له
  assert.equal(room.phase, 'question');
  ({ room, act } = start(1));
  act(0, 'away', { at: 1 }, 0);
  assert.equal(publicView(room, 0).players[0].away, true);
  tick(room, 30000);
  assert.equal(room.phase, 'question');
  ({ room, act } = start(0));
  assert.equal(act(0, 'away', { at: 1 }, 0), false);
  // قفل اللعبة وفتحها بعد 8 ثواني
  ({ room, act } = start(2));
  act(0, 'away', { at: 1 }, 1000);
  joinRoom(room, { key: 'k0', id: 'p0', name: 'أ', avatar: 0 }, 9000);
  assert.deepEqual([room.phase, room.question.reason, room.players[0].away], ['reveal', 'away', false]);
  // موبايل صاحب القعدة نام: الوقت ده عليه هو بس
  ({ room, act } = start(2));
  act(0, 'away', { at: 1 }, 1000);
  skipTime(room, 60000);
  act(0, 'back', { at: 2, seconds: 60 }, 61000);
  assert.equal(room.question.reason, 'away');
});

test('الشات: بيقف وقت السؤال، وآخر 30 رسالة بس، وبيفضل بعد نقل القعدة', () => {
  const game = newGame();
  const { room, act } = game;
  assert.equal(act(1, 'chat', { text: '  مساء الخير  ' }, 1000), true);
  assert.equal(act(1, 'chat', { text: 'بسرعة' }, 1500), false); // من غير إغراق
  assert.equal(act(2, 'chat', { text: '   ' }, 1500), false);
  act(2, 'chat', { text: 'م'.repeat(500) }, 1500);
  assert.deepEqual(
    room.chat.map((m) => [m.by, m.name, m.text.length]),
    [
      ['p1', 'لاعب 1', 10],
      ['p2', 'لاعب 2', 80],
    ],
  );
  typedQuestion(game);
  assert.equal(act(1, 'chat', { text: 'الإجابة القاهرة' }, 9000), false);
  act(0, 'type', { answer: 'Cairo' });
  assert.equal(room.phase, 'vote');
  assert.equal(act(1, 'chat', { text: 'صح' }, 9000), false);
  act(1, 'vote', { yes: true });
  act(2, 'vote', { yes: true });
  for (let i = 0; i < 40; i++) act(1, 'chat', { text: `رسالة ${i}` }, 10000 + i * 2000);
  assert.equal(room.chat.length, 30);
  assert.equal(room.chat.at(-1).id, 42);
  const sent = JSON.parse(JSON.stringify({ ...publicView(room, 0), backup: backupOf(room) }));
  const moved = takeOver(sent, 1, 5);
  assert.deepEqual(moved.chat, room.chat);
  assert.equal(applyAction(moved, 1, { type: 'chat', text: 'أهو' }, 6, {}), true);
});

test('كل واحد يغيّر شكله واسمه هو بس', () => {
  const room = createRoom('123456');
  for (let i = 0; i < 2; i++) joinRoom(room, { key: `k${i}`, id: `p${i}`, name: `لاعب ${i}`, avatar: i });
  const act = (player, action) => applyAction(room, player, action, 0, {});
  assert.equal(act(1, { type: 'profile', name: '  سوسو  ', avatar: 's0123456789ab' }), true);
  assert.deepEqual(
    [room.players[1].name, room.players[1].avatar, room.players[0].name],
    ['سوسو', 's0123456789ab', 'لاعب 0'],
  );
  act(1, { type: 'profile', name: '   ', avatar: '<script>' });
  assert.equal(room.players[1].name, 'سوسو');
  assert.match(room.players[1].avatar, /^p\d{3}$/);
});

test('أقسام القعدة: صاحبها بس يختارها، والكل بيلعب فيها، وبتفضل بعد النقل', () => {
  const room = createRoom('123456');
  for (let i = 0; i < 2; i++) joinRoom(room, { key: `k${i}`, id: `p${i}`, name: `لاعب ${i}`, avatar: i });
  const act = (player, action, now = 0) => applyAction(room, player, action, now, {});
  assert.equal(act(1, { type: 'topics', list: ['geo'] }), false);
  act(0, { type: 'topics', list: ['imp'] });
  assert.equal(act(0, { type: 'start' }), false); // لازم قسم عادي واحد على الأقل
  act(0, { type: 'topics', list: ['wcup', 'geo', 'مش موجود'] });
  assert.deepEqual(room.categories, ['wcup', 'geo']);
  act(0, { type: 'start' });
  assert.equal(act(0, { type: 'topics', list: ['sci'] }), false); // في نص اللعب
  assert.equal(act(0, { type: 'choose', category: 'sci', level: 0 }), false);
  act(0, { type: 'browse', category: '', group: 'football' });
  assert.equal(publicView(room, 0).browsingGroup, 'football');
  tick(room, 30000);
  assert.ok(['wcup', 'geo'].includes(room.question.category));
  const sent = JSON.parse(JSON.stringify({ ...publicView(room, 0), backup: backupOf(room) }));
  assert.deepEqual(takeOver(sent, 1, 5).categories, ['wcup', 'geo']);
});

test('أسامي الفرق: صاحب القعدة بس يكتبها، وبتوصل للكل وبتفضل بعد النقل', () => {
  const { room, act } = teamGame([2, 2, 2]);
  assert.equal(act(1, 'nameTeam', { team: 0, name: 'هاك' }), false);
  assert.equal(act(0, 'nameTeam', { team: 3, name: 'برة' }), false);
  assert.equal(act(0, 'nameTeam', { team: 'length', name: 'x' }), false);
  assert.equal(act(0, 'nameTeam', { team: 2, name: `ولاد العم${'م'.repeat(200)}` }), true);
  assert.equal(room.teamNames[2].length, 18);
  act(0, 'nameTeam', { team: 1, name: '   ' });
  act(0, 'nameTeam', { team: 2, name: 'ولاد العم' });
  const names = (r) => [0, 1, 2].map((t) => nameOfTeam(r, t));
  assert.deepEqual(names(publicView(room, 0)), ['الفريق الأول', 'الفريق التاني', 'ولاد العم']);
  const sent = JSON.parse(JSON.stringify({ ...publicView(room, 0), backup: backupOf(room) }));
  assert.deepEqual(names(takeOver(sent, 1, 0)), names(room));
  // فرقة اتشالت: الاسم يفضل مع أصحابه
  act(0, 'assign', { who: 2, team: 0 });
  act(0, 'assign', { who: 3, team: 0 });
  act(0, 'removeTeam', { team: 1 });
  assert.deepEqual(names(room), ['الفريق الأول', 'ولاد العم', 'الفريق التالت']);
  act(0, 'start');
  assert.equal(act(0, 'nameTeam', { team: 0, name: 'بعد البداية' }), false);
});

test('صاحب القعدة فصل: موبايل تاني يكمّل من نفس السؤال وبنفس النقط، والقديم يرجع لاعب عادي', () => {
  const game = newGame();
  const { room, act } = game;
  typedQuestion(game);
  act(0, 'type', { answer: getCategory('geo').questions[1][room.question.index][1] });
  act(0, 'next');
  const [, answer] = typedQuestion(game);
  // اللي بيوصل للموبايلات: نص
  const sent = JSON.parse(JSON.stringify({ ...publicView(room, 0), backup: backupOf(room) }));
  assert.ok(!JSON.stringify(sent).includes(answer));
  assert.ok(!sent.backup.includes(room.players[1].key));

  const moved = takeOver(sent, 2, 50000);
  assert.equal(moved.host, 2);
  assert.equal(moved.epoch, 1);
  assert.equal(moved.players[0].online, false);
  assert.deepEqual(scores(moved), [3, 0, 0]);
  const { since, leftAt, ...same } = moved.question;
  assert.deepEqual([since, leftAt], [50000, 0]);
  const { since: _, ...sentQuestion } = JSON.parse(JSON.stringify(room.question));
  assert.deepEqual(same, sentQuestion);
  const go = (player, type, data = {}, now = 50000) => applyAction(moved, player, { type, ...data }, now, {});
  assert.equal(go(1, 'type', { answer }), true);
  assert.deepEqual(scores(moved), [3, 3, 0]);
  go(1, 'next');
  assert.equal(go(0, 'skip'), false); // مبقاش صاحبها
  assert.equal(go(2, 'choose', { category: 'geo', level: 0 }), true);
  joinRoom(moved, { key: 'k0', id: 'p0', name: 'رجع', avatar: 0 });
  assert.equal(moved.players.length, 3);
  assert.deepEqual([moved.players[0].name, moved.players[0].online, moved.players[0].score], ['رجع', true, 3]);
});

test('صورة اللاعب: أي نص مش صورة بيترفض، والشكل الغلط بيتحول لشخصية', () => {
  assert.equal(isPhotoText('jpeg:/9j/4AAQSkZJRg=='), true);
  for (const bad of ['', 'jpeg:', 'svg:PHN2Zz4=', 'jpeg:"onerror=alert(1)', `jpeg:${'A'.repeat(20000)}`, null])
    assert.equal(isPhotoText(bad), false);
  assert.equal(receivePhoto('0123456789ab', 'jpeg:<script>'), false);
  assert.match(face('s0123456789ab'), /src="assets\/people\/none\.svg"/); // لسه ما وصلتش
  for (const bad of ['s"onerror', 'p990', 'p017', 's01', undefined]) assert.match(cleanAvatar(bad), /^p\d{3}$/);
  for (let i = 0; i < PEOPLE; i++) assert.equal(cleanAvatar(presetAvatar(i)), presetAvatar(i));
});
