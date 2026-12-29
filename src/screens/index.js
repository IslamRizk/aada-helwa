// كل شاشات اللعبة. شاشة جديدة = فولدر فيه view و actions و css، وسطر هنا، وملف الـcss في index.html
import { setupView } from './setup/setup.view.js';
import { categoryView } from './category/category.view.js';
import { choosePlayerView } from './choose-player/choose-player.view.js';
import { faceView } from './face/face.view.js';
import { finalView } from './final/final.view.js';
import { homeView } from './home/home.view.js';
import { levelView } from './level/level.view.js';
import { menuView } from './menu/menu.view.js';
import { passwordView } from './password/password.view.js';
import { penaltyView } from './penalty/penalty.view.js';
import { questionView } from './question/question.view.js';
import { resultView } from './result/result.view.js';
import { resumeView } from './resume/resume.view.js';
import { roomKey, roomTheme, roomView } from './room/room.view.js';
import { scoreboardView } from './scoreboard/scoreboard.view.js';
import { settingsView } from './settings/settings.view.js';
import { stealView } from './steal/steal.view.js';
import { topicsView } from './topics/topics.view.js';
import { state } from '../core/state.js';

// view: دالة بترجع HTML الشاشة
// theme: لون الشاشة، light (الافتراضي) أو navy أو ok أو bad، أو دالة بترجعه
export const SCREENS = {
  home: { view: homeView, theme: 'navy' },
  resume: { view: resumeView, theme: 'navy' },
  setup: { view: setupView },
  settings: { view: settingsView },
  topics: { view: topicsView },
  face: { view: faceView },
  password: { view: passwordView },
  category: { view: categoryView },
  level: { view: levelView },
  question: { view: questionView },
  choosePlayer: { view: choosePlayerView },
  steal: { view: stealView },
  result: { view: resultView, theme: () => (state.question.correct ? 'ok' : 'bad') },
  penalty: { view: penaltyView },
  scoreboard: { view: scoreboardView },
  menu: { view: menuView, theme: 'navy' },
  // key: الروم ليها حالتها، مش من state. keepSame: ما نعيدش رسم شاشة ما اتغيرتش، عشان اللي بيكتب
  room: { view: roomView, key: roomKey, theme: roomTheme, keepSame: true },
  final: { view: finalView, theme: 'navy' },
};
