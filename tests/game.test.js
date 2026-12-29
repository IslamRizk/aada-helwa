// اختبارات قواعد اللعب: npm test
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  answerQuestion,
  availableCategories,
  drawQuestion,
  goToNextTurn,
  passQuestionTo,
  possibleThieves,
  startGame,
  stealQuestion,
} from '../src/core/game.js';
import { migrateV5 } from '../src/core/migrate.js';
import { climbed, leaders } from '../src/core/stats.js';
import { state } from '../src/core/state.js';
import { CATEGORIES, GROUPS, PRESETS } from '../src/core/config.js';
import { getCategory } from '../src/questions/index.js';
import { normalCount, presetTopics, topicsSummary } from '../src/questions/topics.js';
import { buildFromDisk } from '../tools/questions.js';

buildFromDisk();
const [EASY, MEDIUM, HARD, IMPOSSIBLE] = [0, 1, 2, 3];
const scores = () => state.players.map((p) => p.score);

beforeEach(() => {
  Object.assign(state, { soundOn: 0, questionsPerPlayer: 2, turnOrder: 'all', maxSteals: 999 });
  startGame(['أ', 'ب', 'ج'].map((name) => ({ name, avatar: 0 })));
});

function answerWrong(choice = 1) {
  state.question.picked = choice;
  answerQuestion(false);
}

test('نقط الصح لكل مستوى', () => {
  const cases = [
    [EASY, 0, 1],
    [MEDIUM, 0, 3],
    [HARD, 1, 5],
    [HARD, 0, 4],
    [IMPOSSIBLE, 1, 10],
    [IMPOSSIBLE, 0, 8],
  ];
  for (const [level, withoutChoices, points] of cases) {
    drawQuestion(level === IMPOSSIBLE ? 'imp' : 'geo', level);
    state.question.withoutChoices = withoutChoices;
    answerQuestion(true);
    assert.equal(state.question.points, points);
  }
});

test('خصم صاحب الدور لكل مستوى', () => {
  for (const [level, points] of [
    [EASY, 0],
    [MEDIUM, -1],
    [HARD, -2],
    [IMPOSSIBLE, -5],
  ]) {
    state.players[0].score = 0;
    drawQuestion(level === IMPOSSIBLE ? 'imp' : 'geo', level);
    answerWrong();
    assert.equal(scores()[0] + 0, points);
    assert.equal(state.screen, 'steal');
  }
});

test('اللي يخطف ويغلط يتخصم منه ويتحرم من سؤال، والدور يروح للي بعده', () => {
  drawQuestion('geo', MEDIUM);
  answerWrong(1);
  assert.deepEqual(possibleThieves(), [1, 2]);
  stealQuestion(1);
  answerWrong(2);
  assert.deepEqual(scores(), [-1, -2, 0]);
  assert.equal(state.players[1].answered, 1);
  assert.deepEqual(state.stealQueue, [2, 0, 1]);
  assert.deepEqual(possibleThieves(), [2]);
  stealQuestion(2);
  answerQuestion(true);
  assert.deepEqual(scores(), [-1, -2, 3]);
  assert.equal(state.screen, 'result');
});

test('«لبّس صاحبك» في المستحيل: +5 أو −5، ومن غير خطف', () => {
  drawQuestion('imp', IMPOSSIBLE);
  passQuestionTo(2);
  answerQuestion(true);
  drawQuestion('imp', IMPOSSIBLE);
  passQuestionTo(1);
  answerQuestion(false);
  assert.deepEqual(scores(), [0, -5, 5]);
  assert.equal(state.screen, 'result');
});

test('الضعف بيضاعف المكسب بس', () => {
  drawQuestion('geo', MEDIUM);
  state.question.doubled = 1;
  answerQuestion(true);
  drawQuestion('geo', MEDIUM);
  state.question.doubled = 1;
  answerWrong();
  assert.equal(scores()[0], 5);
});

test('كل لاعب يخلّص أسئلته ورا بعض، وبعدها النتيجة', () => {
  const turns = [];
  while (state.screen !== 'final') {
    turns.push(state.turn);
    drawQuestion('geo', EASY);
    answerQuestion(true);
    goToNextTurn();
  }
  assert.deepEqual(turns, [0, 0, 1, 1, 2, 2]);
});

test('الألعاب المحفوظة من النسخة القديمة بتتحول', () => {
  const s = migrateV5({
    v: 'miss',
    P: [{ n: 'إسلام', a: 1, s: 4, u: { half: 1 }, h: [{ c: 'geo', l: 1, ok: true, p: 3, tag: 'dress' }] }],
    q: { c: 'geo', l: 1, i: 5, bads: [2], tried: [], m: 'dress', call: { n: 'بابا', left: 9 } },
    sq: [0],
  });
  assert.equal(s.screen, 'steal');
  assert.deepEqual(s.players[0].usedHelps, { removeTwo: 1 });
  assert.deepEqual(s.players[0].history[0], { category: 'geo', level: 1, points: 3, via: 'passOn', correct: true });
  assert.deepEqual(s.question.call, { name: 'بابا', secondsLeft: 9 });
  assert.equal(s.question.via, 'passOn');
});

test('طلع في الترتيب', () => {
  assert.equal(climbed([5, 3, 9], 2, 5), 'طلع الأول!');
  assert.equal(climbed([5, 6, 9], 1, 3), 'طلع للمركز 2');
  assert.equal(climbed([5, 3, 9], 2, 1), '');
  assert.equal(climbed([5, 3, 9], 0, -1), '');
});

test('التاج: صاحب أعلى نقط، والمتعادلين كلهم، ولو كله متساوي محدش', () => {
  assert.deepEqual(leaders([3, 5, 1]), [false, true, false]);
  assert.deepEqual(leaders([5, 5, 1]), [true, true, false]);
  assert.deepEqual(leaders([0, 0]), [false, false]);
  assert.deepEqual(leaders([-1, 0]), [false, true]);
});

test('اختيار الأقسام: اللي اتختار بس بيظهر، والمستحيل بيمشي عليه', () => {
  state.categories = ['geo', 'quran', 'imp'];
  assert.deepEqual(
    availableCategories().map((c) => c.id),
    ['quran', 'geo', 'imp'],
  );
  const { topics } = getCategory('imp');
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    drawQuestion('imp', IMPOSSIBLE);
    seen.add(topics[state.question.index]);
  }
  assert.deepEqual([...seen].sort(), ['info', 'islamic']);
  state.categories = null;
});

test('السؤال ما بيتكررش لحد ما أسئلة القسم تخلص', () => {
  state.usedQuestions = {};
  const total = getCategory('geo').questions[EASY].length;
  const seen = new Set();
  for (let i = 0; i < total; i++) {
    drawQuestion('geo', EASY);
    seen.add(state.question.index);
  }
  assert.equal(seen.size, total);
  const last = state.question.index;
  drawQuestion('geo', EASY);
  assert.notEqual(state.question.index, last);
});

test('كل اختيار جاهز فيه أقسام، وكل قسم رئيسي ليه أقسام فرعية', () => {
  for (const p of PRESETS) assert.ok(normalCount(presetTopics(p)) > 5, p.id);
  for (const g of GROUPS)
    assert.ok(
      CATEGORIES.some((c) => c.group === g.id),
      g.id,
    );
  assert.equal(topicsSummary(null), 'كل الأقسام');
  assert.equal(topicsSummary(presetTopics(PRESETS[1])), PRESETS[1].name);
});
