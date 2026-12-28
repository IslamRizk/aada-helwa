// كل شاشات اللعبة. شاشة جديدة = فولدر فيه view و actions و css، وسطر هنا، وملف الـcss في index.html
import { setupView } from './setup/setup.view.js';
import { passwordView } from './password/password.view.js';
import { categoryView } from './category/category.view.js';
import { levelView } from './level/level.view.js';
import { questionView } from './question/question.view.js';
import { choosePlayerView } from './choose-player/choose-player.view.js';
import { stealView } from './steal/steal.view.js';
import { resultView } from './result/result.view.js';
import { penaltyView } from './penalty/penalty.view.js';
import { scoreboardView } from './scoreboard/scoreboard.view.js';
import { menuView } from './menu/menu.view.js';
import { finalView } from './final/final.view.js';
import { roomCelebrates, roomKey, roomView } from './room/room.view.js';

// view: دالة بترجع HTML الشاشة
// strip: شريط النقط يظهر فوقها
// disabledNav: أزرار الشريط اللي تتقفل فيها (back, new, penalty, scoreboard)
export const SCREENS = {
  setup: { view: setupView },
  password: { view: passwordView, disabledNav: ['new', 'penalty', 'scoreboard'] },
  category: { view: categoryView, strip: true },
  level: { view: levelView, strip: true },
  question: { view: questionView, strip: true },
  choosePlayer: { view: choosePlayerView, strip: true },
  steal: { view: stealView, strip: true },
  result: { view: resultView, strip: true },
  penalty: { view: penaltyView, disabledNav: ['penalty'] },
  scoreboard: { view: scoreboardView, disabledNav: ['scoreboard'] },
  menu: { view: menuView, disabledNav: ['new', 'penalty', 'scoreboard'] },
  // key و celebrates: الروم ليها حالتها، مش من state. keepSame: ما نعيدش رسم شاشة ما اتغيرتش، عشان اللي بيكتب
  room: { view: roomView, key: roomKey, celebrates: roomCelebrates, keepSame: true, hideNav: true },
  final: { view: finalView, disabledNav: ['back', 'penalty', 'scoreboard'] },
};
