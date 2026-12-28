import { drawQuestion } from '../../core/game.js';
import { currentPlayer, state } from '../../core/state.js';

export const levelActions = {
  chooseLevel({ level }) {
    currentPlayer().usedCategories.push(state.chosenCategory);
    drawQuestion(state.chosenCategory, Number(level));
  },
};
