import { state } from '../../core/state.js';

export const homeActions = {
  openSetup() {
    state.screen = 'setup';
  },
};
