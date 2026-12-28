// كل زرار ظاهر في كل شاشة لازم يعمل حاجة، والرجوع خطوة واحدة
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';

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
globalThis.document = { getElementById: element, querySelector: element, activeElement: null };
globalThis.window = { confirm: () => true, scrollTo() {}, addEventListener() {} };
globalThis.history = { state: null, pushState() {}, back() {} };

const { ACTIONS } = await import('../src/screens/actions.js');
const { SCREENS } = await import('../src/screens/index.js');
const { canGoBack } = await import('../src/core/navigation.js');
const { answerQuestion, drawQuestion, startGame } = await import('../src/core/game.js');
const { state } = await import('../src/core/state.js');
const { session } = await import('../src/room/room.service.js');
const { buildFromDisk } = await import('../tools/questions.js');
buildFromDisk();

const NAV = { menu: 'openMenu', penalty: 'openPenalty', scoreboard: 'openScoreboard' };
const HARD = 2;

function newGame() {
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
  setup: () => (state.screen = 'setup'),
  password: () => (state.screen = 'password'),
  category: () => {},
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
  menu: () => {
    drawQuestion('geo', 1);
    ACTIONS.openMenu();
  },
  final: () => {
    rightAnswer();
    ACTIONS.finishGame();
  },
};

function visibleButtons() {
  const { view, hideNav, hiddenNav = [] } = SCREENS[state.screen];
  const html = view();
  const buttons = [...html.matchAll(/<button([^>]*)>/g)]
    .map(([, attributes]) => attributes)
    .filter((a) => a.includes('data-action') && !/\sdisabled/.test(a) && !/class="h"/.test(a))
    .map((a) => {
      const data = Object.fromEntries([...a.matchAll(/data-([a-z]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
      return [data.action, data];
    });
  if (!hideNav && state.screen !== 'setup') {
    for (const [name, action] of Object.entries(NAV)) if (!hiddenNav.includes(name)) buttons.push([action, {}]);
    if (canGoBack()) buttons.push(['back', {}]);
  }
  return buttons;
}

const ALREADY_CHOSEN = (name, data) => name === 'setMode' && data.mode === state.mode;
const snapshot = () => JSON.stringify([state, session]) + effects;

for (const [name, open] of Object.entries(SITUATIONS)) {
  test(`كل زرار شغال: ${name}`, () => {
    open();
    const count = visibleButtons().length;
    assert.ok(count > 0 || name === 'password');
    for (let i = 0; i < count; i++) {
      newGame();
      open();
      assert.equal(state.screen, name.split(':')[0]);
      const [action, data] = visibleButtons()[i];
      if (ALREADY_CHOSEN(action, data)) continue;
      assert.ok(ACTIONS[action], `مفيش دالة اسمها ${action}`);
      const before = snapshot();
      ACTIONS[action](data);
      assert.notEqual(snapshot(), before, `${action} ما عملش حاجة`);
    }
  });
}

test('كل data-action في الكود ليه دالة، وفي الروم كمان', () => {
  const files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.view.js'));
  const code = [...files.map((f) => `src/${f}`), 'index.html', 'src/shared/components.js'].map((f) => readFileSync(f, 'utf8'));
  const names = code.flatMap((c) => [
    ...[...c.matchAll(/data-action="(\w+)"/g)].map((m) => m[1]),
    ...[...c.matchAll(/\b(?:button|option)\('(\w+)'/g)].map((m) => m[1]),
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
  Object.assign(state, { screen: 'penalty', beforeOverlay: undefined, beforePenalty: 'scoreboard', beforeScoreboard: 'penalty' });
  ACTIONS.back();
  assert.equal(state.screen, 'category');
});

test('دور جديد بيسأل الأول، ولو قال لا ما يحصلش حاجة', () => {
  rightAnswer();
  ACTIONS.openMenu();
  window.confirm = () => false;
  ACTIONS.restart();
  assert.equal(state.screen, 'menu');
  assert.equal(state.players[0].score, 3);
  window.confirm = () => true;
  ACTIONS.restart();
  assert.equal(state.screen, 'category');
  assert.equal(state.players[0].score, 0);
});
