// كل زرار ظاهر في كل شاشة لازم يعمل حاجة، والرجوع خطوة واحدة
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { ACTIONS } from '../src/screens/actions.js';
import { SCREENS } from '../src/screens/index.js';
import { canGoBack } from '../src/core/navigation.js';
import { answerQuestion, drawQuestion, startGame } from '../src/core/game.js';
import { restoreState, startFresh, state } from '../src/core/state.js';
import { askToResume } from '../src/screens/resume/resume.actions.js';
import { session } from '../src/room/room.service.js';
import { buildFromDisk } from '../tools/questions.js';

// متصفح صغير على قد اللي الأزرار بتحتاجه
let effects = 0;
const element = () => ({
  classList: { add() {}, remove() {} },
  setAttribute() {},
  setSelectionRange() {},
  querySelector: element,
  matches: () => false,
  focus: () => effects++,
});
const dialog = () => ({ ...element(), addEventListener() {}, showModal: () => effects++, close() {}, remove() {} });
const screen = { ...element(), classList: { add() {}, remove() {} }, querySelector: () => null };
globalThis.document = {
  getElementById: (id) => (id === 'screen' ? screen : element()),
  querySelector: element,
  createElement: dialog,
  activeElement: null,
  body: { append() {}, dataset: {} },
};
globalThis.window = { matchMedia: () => ({ matches: true }), scrollTo() {}, addEventListener() {} };
globalThis.history = { state: null, pushState() {}, back() {} };

buildFromDisk();

const HARD = 2;

function newGame() {
  state.categories = null;
  Object.assign(state, { soundOn: 0, readAloud: 0, timeLimit: 30, questionsPerPlayer: 2, maxSteals: 999 });
  startGame(['أ', 'ب', 'ج'].map((name) => ({ name, avatar: 0 })));
}
beforeEach(newGame);

const question = (level) => () => drawQuestion('geo', level);
const wrongAnswer = () => {
  drawQuestion('geo', 1);
  state.question.picked = 1;
  answerQuestion(false);
};
const rightAnswer = () => {
  drawQuestion('geo', 1);
  answerQuestion(true);
};

// كل شاشة بنوصل لها إزاي
const SITUATIONS = {
  home: () => startFresh(),
  resume: () => {
    drawQuestion('geo', 1);
    askToResume();
  },
  setup: () => {
    startFresh('setup');
    state.players[0].name = 'أ';
  },
  'setup: لعبوا قبل كده': () => {
    startFresh('setup');
    ACTIONS.showKnown();
  },
  settings: () => {
    startFresh('setup');
    ACTIONS.openSettings();
  },
  face: () => {
    startFresh('setup');
    ACTIONS.openFace({ player: 1 });
  },
  password: () => {
    startFresh('setup');
    state.players[0].name = 'أ';
    ACTIONS.startPressed();
    ACTIONS.topicsDone();
  },
  topics: () => {
    startFresh('setup');
    state.players[0].name = 'أ';
    ACTIONS.startPressed();
  },
  'topics: شوية أقسام': () => {
    startFresh('setup');
    state.players[0].name = 'أ';
    ACTIONS.startPressed();
    ACTIONS.topicPreset({ preset: 'football' });
  },
  category: () => {},
  'category: قسم رئيسي مفتوح': () => ACTIONS.openGroup({ group: 'football' }),
  'category: أقسام قليلة': () => {
    state.categories = ['geo', 'hist', 'imp'];
  },
  level: () => ACTIONS.chooseCategory?.({ category: 'geo' }) ?? (state.screen = 'level'),
  question: question(1),
  'question: صعب': question(HARD),
  'question: الإجابة ظاهرة': () => {
    drawQuestion('geo', HARD);
    ACTIONS.showAnswer();
  },
  choosePlayer: () => {
    drawQuestion('geo', 1);
    ACTIONS.choosePlayerFor({ help: 'callFriend' });
  },
  steal: wrongAnswer,
  result: rightAnswer,
  penalty: () => ACTIONS.openPenalty(),
  'penalty: لاعب متحدد': () => {
    ACTIONS.openPenalty();
    ACTIONS.penaltyPlayer({ player: 1 });
    ACTIONS.applyPenalty({ amount: 1 });
    ACTIONS.penaltyPlayer({ player: 1 });
  },
  scoreboard: () => ACTIONS.openScoreboard(),
  'scoreboard: تعديل': () => {
    ACTIONS.openScoreboard();
    ACTIONS.toggleEditScores();
  },
  menu: () => {
    drawQuestion('geo', 1);
    ACTIONS.openMenu();
  },
  final: () => {
    rightAnswer();
    ACTIONS.finishGame();
    ACTIONS.confirmYes();
  },
};

function visibleButtons() {
  return [...SCREENS[state.screen].view().matchAll(/<button([^>]*)>/g)]
    .map(([, attributes]) => attributes)
    .filter((a) => a.includes('data-action') && !/\sdisabled/.test(a))
    .map((a) => {
      const data = Object.fromEntries([...a.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
      return { action: data.action, data, chosen: a.includes('aria-pressed="true"') };
    });
}

const snapshot = () => JSON.stringify([state, session]) + effects;

for (const [name, open] of Object.entries(SITUATIONS)) {
  test(`كل زرار شغال: ${name}`, () => {
    open();
    const count = visibleButtons().length;
    assert.ok(count > 0);
    assert.equal(
      visibleButtons().some((b) => b.action === 'back'),
      canGoBack() && state.screen !== 'menu',
    );
    for (let i = 0; i < count; i++) {
      newGame();
      open();
      assert.equal(state.screen, name.split(':')[0]);
      const { action, data, chosen } = visibleButtons()[i];
      if (chosen && action !== 'setSetting') continue; // الاختيار ده متحدد خلاص
      if (chosen && data.setting !== 'noRepeatCategory') continue;
      assert.ok(ACTIONS[action], `مفيش دالة اسمها ${action}`);
      const before = snapshot();
      ACTIONS[action](data);
      assert.notEqual(snapshot(), before, `${action} ما عملش حاجة`);
    }
  });
}

test('كل data-action في الكود ليه دالة، وفي الروم كمان', () => {
  const files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.view.js'));
  const code = [
    ...files.map((f) => `src/${f}`),
    'src/shared/components.js',
    'src/shared/confirm.js',
    'src/screens/settings/settings.js',
  ].map((f) => readFileSync(f, 'utf8'));
  const names = code.flatMap((c) => [
    ...[...c.matchAll(/data-action="(\w+)"/g)].map((m) => m[1]),
    ...[...c.matchAll(/\b(?:button|roundButton|item|mode)\('(\w+)'/g)].map((m) => m[1]),
  ]);
  assert.ok(names.length > 40);
  for (const name of names) assert.ok(ACTIONS[name], `مفيش دالة اسمها ${name}`);
});

test('خصم ثم النتايج ثم خصم: رجوع واحد يوصل للعبة', () => {
  drawQuestion('geo', 1);
  ACTIONS.openPenalty();
  ACTIONS.openScoreboard();
  ACTIONS.openPenalty();
  ACTIONS.openMenu();
  ACTIONS.back();
  assert.equal(state.screen, 'question');
  assert.equal(canGoBack(), false);
});

test('لعبة محفوظة من قبل التعديل وواقفة في اللفة القديمة بتخرج منها', () => {
  Object.assign(state, {
    screen: 'penalty',
    beforeOverlay: undefined,
    beforePenalty: 'scoreboard',
    beforeScoreboard: 'penalty',
  });
  ACTIONS.back();
  assert.equal(state.screen, 'category');
});

test('دور جديد بيسأل الأول، ولو قال لا ما يحصلش حاجة', () => {
  rightAnswer();
  ACTIONS.openMenu();
  ACTIONS.restart();
  ACTIONS.confirmNo();
  assert.equal(state.screen, 'menu');
  assert.equal(state.players[0].score, 3);
  ACTIONS.restart();
  ACTIONS.confirmYes();
  assert.equal(state.screen, 'category');
  assert.equal(state.players[0].score, 0);
});

test('لعبة جديدة: من غير أسامي ولا نقط ولا إعدادات قديمة، والأسئلة اللي اتسألت محفوظة', () => {
  drawQuestion('geo', 1);
  const used = state.usedQuestions;
  state.maxSteals = 0;
  ACTIONS.openMenu();
  ACTIONS.newGame();
  assert.equal(state.screen, 'home');
  assert.ok(state.players.every((p) => !p.name && !p.history));
  assert.equal(state.maxSteals, 999);
  assert.deepEqual(state.usedQuestions, used);
  assert.deepEqual(state.knownPlayers.map((p) => p.name).slice(0, 3), ['أ', 'ب', 'ج']);
});

test('اللعبة اتقفلت واتفتحت: بيسأل يكمّل، ولو كمّل يرجع لنفس السؤال. واللي خلصت ما بيسألش عليها', () => {
  drawQuestion('geo', 1);
  const { question } = state;
  askToResume();
  assert.equal(state.screen, 'resume');
  askToResume(); // قفلها تاني وهي على السؤال ده
  ACTIONS.resumeGame();
  assert.equal(state.screen, 'question');
  assert.equal(state.question, question);
  rightAnswer();
  ACTIONS.finishGame();
  ACTIONS.confirmYes();
  askToResume();
  assert.equal(state.screen, 'home');
});

test('لعبة محفوظة من قبل ما الأسئلة تتغير: بترجع بنفس النقط، والسؤال يتختار من جديد', () => {
  drawQuestion('geo', 1);
  state.players[0].score = 7;
  const saved = JSON.parse(JSON.stringify(state));
  delete saved.questionsVersion;
  delete saved.categories;
  saved.question.index = 9999;
  globalThis.localStorage = {
    getItem: (key) => (key === 'family-quiz-6' ? JSON.stringify(saved) : null),
    setItem() {},
  };
  restoreState(Object.keys(SCREENS));
  assert.deepEqual([state.screen, state.players[0].score, state.question], ['category', 7, null]);
  assert.deepEqual(state.usedQuestions, {});
  askToResume();
  assert.equal(state.screen, 'resume');
});

test('مفيش مكان في الكود بيمسح الشاشة ويرسمها من الأول: كله بيعدي على morph', () => {
  // دول بيعملوا عنصر جديد صغير (رسالة أو سؤال تأكيد)، أو شاشة «الأسئلة ما اتحملتش»
  const allowed = {
    'src/core/morph.js': 2,
    'src/main.js': 1,
    'src/shared/confirm.js': 1,
    'src/shared/crop.js': 1,
    'src/screens/room/emoji-ball.js': 1,
    'src/screens/room/room.actions.js': 3,
  };
  const found = {};
  for (const f of readdirSync('src', { recursive: true }).filter((name) => name.endsWith('.js'))) {
    const file = `src/${f.replaceAll('\\', '/')}`;
    const count = readFileSync(file, 'utf8').match(
      /innerHTML\s*=|outerHTML\s*=|replaceChildren|replaceWith|insertAdjacentHTML/g,
    )?.length;
    if (count) found[file] = count;
  }
  assert.deepEqual(found, allowed);
});
