import { state } from '../../core/state.js';

export const finalActions = {
  extraQuestion() {
    state.turn = 0;
    state.questionsPerPlayer++;
    state.screen = 'category';
  },
};
