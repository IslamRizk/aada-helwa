// كل زرار عليه data-action="اسم" بينادي الدالة اللي بنفس الاسم، وبياخد باقي الـdata- بتاعته
import { categoryActions } from './category/category.actions.js';
import { choosePlayerActions } from './choose-player/choose-player.actions.js';
import { finalActions } from './final/final.actions.js';
import { levelActions } from './level/level.actions.js';
import { menuActions } from './menu/menu.actions.js';
import { passwordActions } from './password/password.actions.js';
import { penaltyActions } from './penalty/penalty.actions.js';
import { questionActions } from './question/question.actions.js';
import { resultActions } from './result/result.actions.js';
import { roomActions } from './room/room.actions.js';
import { scoreboardActions } from './scoreboard/scoreboard.actions.js';
import { setupActions } from './setup/setup.actions.js';
import { stealActions } from './steal/steal.actions.js';
import { KEEP_SCROLL, NO_RENDER } from '../core/render.js';
import { state } from '../core/state.js';
import { playSound } from '../services/sound.service.js';
import { speakSoon } from '../services/speech.service.js';

// زرار «رجوع»: كل شاشة بترجع لفين. أي شاشة تانية بتفتح القايمة
const BACK = {
  level() {
    state.screen = 'category';
  },
  password: passwordActions.backToSetup,
  choosePlayer: choosePlayerActions.backToQuestion,
  scoreboard: scoreboardActions.closeScoreboard,
  penalty: penaltyActions.closePenalty,
  menu: menuActions.closeMenu,
  room: () => NO_RENDER, // الخروج من الروم بالزرار بتاعها بس
};

const toolbarActions = {
  back() {
    return (BACK[state.screen] ?? menuActions.openMenu)();
  },
  toggleSound() {
    state.soundOn = state.soundOn ? 0 : 1;
    playSound('right');
    return KEEP_SCROLL;
  },
  toggleReading() {
    if (state.readAloud) {
      state.readAloud = 0;
      return KEEP_SCROLL;
    }
    state.readAloud = state.lastReadAloud || 1;
    state.lastReadAloud = state.readAloud;
    if (state.screen === 'question') speakSoon();
    return KEEP_SCROLL;
  },
};

export const ACTIONS = {
  ...toolbarActions,
  ...setupActions,
  ...passwordActions,
  ...categoryActions,
  ...levelActions,
  ...questionActions,
  ...choosePlayerActions,
  ...stealActions,
  ...resultActions,
  ...penaltyActions,
  ...scoreboardActions,
  ...menuActions,
  ...finalActions,
  ...roomActions,
};
