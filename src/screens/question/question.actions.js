import { answerQuestion, shuffle } from '../../core/game.js';
import { KEEP_SCROLL, NO_RENDER } from '../../core/render.js';
import { currentPlayer, state } from '../../core/state.js';
import { playSound } from '../../services/sound.service.js';
import { speakQuestion, speakSoon } from '../../services/speech.service.js';

export const questionActions = {
  // الاختيار رقم 0 هو الإجابة الصح دايمًا، و order هو اللي بيلخبط الترتيب
  pickAnswer({ choice }) {
    state.question.picked = Number(choice);
    answerQuestion(state.question.picked === 0);
  },
  showChoices() {
    state.question.withoutChoices = 0;
    if (state.readAloud === 2) speakSoon();
    return KEEP_SCROLL;
  },
  showAnswer() {
    state.question.answerShown = 1;
    return KEEP_SCROLL;
  },
  spokenCorrect() {
    answerQuestion(true);
  },
  spokenWrong() {
    state.question.answerShown = 0;
    answerQuestion(false);
  },

  // المساعدات
  removeTwo() {
    currentPlayer().usedHelps.removeTwo = 1;
    state.question.hidden = shuffle([1, 2, 3]).slice(0, 2);
    return KEEP_SCROLL;
  },
  doublePoints() {
    currentPlayer().usedHelps.double = 1;
    state.question.doubled = 1;
    playSound('help');
    return KEEP_SCROLL;
  },
  choosePlayerFor({ help }) {
    state.question.helpInProgress = help;
    state.screen = 'choosePlayer';
  },
  endCall() {
    state.question.call.secondsLeft = 0;
    return KEEP_SCROLL;
  },

  toggleTimer() {
    state.question.paused = state.question.paused ? 0 : 1;
    return KEEP_SCROLL;
  },
  speak() {
    speakQuestion();
    return NO_RENDER;
  },
};
