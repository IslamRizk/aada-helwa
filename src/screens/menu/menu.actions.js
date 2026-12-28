import { DEFAULT_QUESTIONS, IMPOSSIBLE, QUESTION_COUNTS } from '../../core/config.js';
import { endGame, startGame } from '../../core/game.js';
import { closeOverlay, openOverlay } from '../../core/navigation.js';
import { NO_RENDER } from '../../core/render.js';
import { currentPlayer, state } from '../../core/state.js';

// «سؤال زيادة لكل واحد» بيزود العدد، فنرجّعه لرقم موجود في الإعدادات
function resetQuestionCount() {
  if (!QUESTION_COUNTS.includes(state.questionsPerPlayer)) state.questionsPerPlayer = DEFAULT_QUESTIONS;
}

// في نص اللعبة بس. بعد ما تخلص مفيش حاجة تضيع
const confirmed = (question) =>
  state.screen === 'final' || !state.players.some((p) => p.history?.length) || window.confirm(question);

export const menuActions = {
  openMenu() {
    openOverlay('menu');
  },
  closeMenu: closeOverlay,
  changeQuestion() {
    const player = currentPlayer();
    player.usedCategories.pop();
    if (state.question.category === IMPOSSIBLE) player.impossibleCount--;
    state.question = null;
    state.screen = 'category';
  },
  restart() {
    if (!confirmed('دور جديد؟ النقط الحالية هتتمسح.')) return NO_RENDER;
    resetQuestionCount();
    startGame(state.players);
  },
  newGame() {
    if (!confirmed('لعبة جديدة؟ النقط الحالية هتتمسح.')) return NO_RENDER;
    resetQuestionCount();
    state.players = state.players.map(({ name, members, avatar }) => ({ name, members: members || '', avatar }));
    state.screen = 'setup';
  },
  finishGame() {
    if (!confirmed('تخلّصوا اللعبة دلوقتي؟')) return NO_RENDER;
    endGame();
  },
};
