// كل زرار عليه data-action="اسم" بينادي الدالة اللي بنفس الاسم، وبياخد باقي الـdata- بتاعته
import { categoryActions } from './category/category.actions.js';
import { choosePlayerActions } from './choose-player/choose-player.actions.js';
import { faceActions } from './face/face.actions.js';
import { finalActions } from './final/final.actions.js';
import { homeActions } from './home/home.actions.js';
import { levelActions } from './level/level.actions.js';
import { menuActions } from './menu/menu.actions.js';
import { passwordActions } from './password/password.actions.js';
import { penaltyActions } from './penalty/penalty.actions.js';
import { questionActions } from './question/question.actions.js';
import { resultActions } from './result/result.actions.js';
import { resumeActions } from './resume/resume.actions.js';
import { roomActions } from './room/room.actions.js';
import { scoreboardActions } from './scoreboard/scoreboard.actions.js';
import { settingsActions } from './settings/settings.actions.js';
import { setupActions } from './setup/setup.actions.js';
import { stealActions } from './steal/steal.actions.js';
import { topicsActions } from './topics/topics.actions.js';
import { KEEP_SCROLL, NO_RENDER } from '../core/render.js';
import { state } from '../core/state.js';
import { playSound } from '../services/sound.service.js';
import { speakSoon } from '../services/speech.service.js';
import { answerYes, closeAsk } from '../shared/confirm.js';

// زرار «رجوع» وزرار الموبايل: كل شاشة بترجع لفين. أي شاشة هنا لازم تبقى في HAS_BACK جوه navigation.js
const BACK = {
  setup: setupActions.backToHome,
  settings: settingsActions.closeSettings,
  topics: topicsActions.closeTopics,
  face: faceActions.closeFace,
  category() {
    state.openGroup = '';
  },
  level() {
    state.screen = 'category';
  },
  password: passwordActions.backToSetup,
  choosePlayer: choosePlayerActions.backToQuestion,
  scoreboard: scoreboardActions.closeScoreboard,
  penalty: penaltyActions.closePenalty,
  menu: menuActions.closeMenu,
  room: roomActions.backInRoom,
};

const toolbarActions = {
  back() {
    if (closeAsk()) return NO_RENDER;
    return BACK[state.screen]?.();
  },
  confirmYes: answerYes,
  confirmNo() {
    closeAsk();
    return NO_RENDER;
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
  ...homeActions,
  ...resumeActions,
  ...setupActions,
  ...settingsActions,
  ...topicsActions,
  ...faceActions,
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
