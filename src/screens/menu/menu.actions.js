import { DEFAULT_QUESTIONS, IMPOSSIBLE, QUESTION_COUNTS } from '../../core/config.js';
import { endGame, startGame } from '../../core/game.js';
import { closeOverlay, openOverlay } from '../../core/navigation.js';
import { NO_RENDER } from '../../core/render.js';
import { currentPlayer, startFresh, state } from '../../core/state.js';
import { ask } from '../../shared/confirm.js';

// «سؤال زيادة لكل واحد» بيزود العدد، فنرجّعه لرقم موجود في الإعدادات
function resetQuestionCount() {
  if (!QUESTION_COUNTS.includes(state.questionsPerPlayer)) state.questionsPerPlayer = DEFAULT_QUESTIONS;
}

// في نص اللعبة بس. بعد ما تخلص مفيش حاجة تضيع
function askFirst(question, run) {
  if (state.screen === 'final' || !state.players.some((p) => p.history?.length)) return run();
  ask(question, run);
  return NO_RENDER;
}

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
    return askFirst({ title: 'دور جديد؟', note: 'النقط الحالية هتتمسح.', yes: 'ابدأ دور جديد' }, () => {
      resetQuestionCount();
      startGame(state.players);
    });
  },
  newGame() {
    return askFirst({ title: 'لعبة جديدة؟', note: 'النقط والأسامي هتتمسح.', yes: 'ابدأ لعبة جديدة' }, () =>
      startFresh(),
    );
  },
  finishGame() {
    return askFirst({ title: 'تخلّصوا دلوقتي؟', note: 'هتظهر النتيجة على كده.', yes: 'خلّصوا اللعبة' }, endGame);
  },
};
