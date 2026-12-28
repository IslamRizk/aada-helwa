import { IMPOSSIBLE, IMPOSSIBLE_LEVEL, MAX_IMPOSSIBLE } from '../../core/config.js';
import { availableCategories, drawQuestion, randomItem } from '../../core/game.js';
import { NO_RENDER } from '../../core/render.js';
import { currentPlayer, state } from '../../core/state.js';

export const categoryActions = {
  chooseCategory({ category }) {
    state.chosenCategory = category;
    if (category !== IMPOSSIBLE) {
      state.screen = 'level';
      return;
    }
    // المستحيل من غير مستويات، فالسؤال بيطلع على طول
    const player = currentPlayer();
    if (player.impossibleCount >= MAX_IMPOSSIBLE) return NO_RENDER;
    player.impossibleCount++;
    player.usedCategories.push(IMPOSSIBLE);
    drawQuestion(IMPOSSIBLE, IMPOSSIBLE_LEVEL);
  },
  randomCategory() {
    const available = availableCategories();
    const normal = available.filter((c) => c.id !== IMPOSSIBLE);
    state.chosenCategory = randomItem(normal.length ? normal : available).id;
    state.screen = 'level';
  },
};
