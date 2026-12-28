import { DEFAULT_QUESTIONS, IMPOSSIBLE, QUESTION_COUNTS } from '../../core/config.js';
import { endGame, startGame } from '../../core/game.js';
import { NO_RENDER } from '../../core/render.js';
import { currentPlayer, state } from '../../core/state.js';

// «سؤال زيادة لكل واحد» بيزود العدد، فنرجّعه لرقم موجود في الإعدادات
function resetQuestionCount() {
  if (!QUESTION_COUNTS.includes(state.questionsPerPlayer)) state.questionsPerPlayer = DEFAULT_QUESTIONS;
}

export const menuActions = {
  openMenu() {
    if (['setup', 'final'].includes(state.screen)) return NO_RENDER;
    // لو فاتح النتايج أو الخصم، نرجع للشاشة اللي تحتهم
    let screen = state.screen;
    if (screen === 'scoreboard') screen = state.beforeScoreboard;
    if (screen === 'penalty') screen = state.beforePenalty;
    if (screen === 'scoreboard') screen = state.beforeScoreboard;
    state.beforeMenu = screen;
    state.screen = 'menu';
  },
  closeMenu() {
    state.screen = state.beforeMenu;
  },
  changeQuestion() {
    const player = currentPlayer();
    player.usedCategories.pop();
    if (state.question.category === IMPOSSIBLE) player.impossibleCount--;
    state.question = null;
    state.screen = 'category';
  },
  restart() {
    resetQuestionCount();
    startGame(state.players);
  },
  newGame() {
    resetQuestionCount();
    state.players = state.players.map(({ name, members, avatar }) => ({ name, members: members || '', avatar }));
    state.screen = 'setup';
  },
  finishGame() {
    endGame();
  },
};
