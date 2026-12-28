// بيرسم الشاشة الحالية (state.screen) ويشغّل التايمر بتاعها
import { SCREENS } from '../screens/index.js';
import { canSpeak, speakQuestion, stopSpeaking } from '../services/speech.service.js';
import { scoreStrip } from '../shared/components.js';
import { confetti } from '../shared/confetti.js';
import { answerQuestion } from './game.js';
import { saveState, state } from './state.js';

// اللي ممكن أي action ترجّعه. من غير return: الشاشة تترسم وتطلع لفوق
export const KEEP_SCROLL = 'keep-scroll';
export const NO_RENDER = 'no-render';

const byId = (id) => document.getElementById(id);
let countdown;
let lastView = '';

// بيتغير لما الشاشة أو السؤال أو اللي بيجاوب يتغير، عشان نعرف نشغّل حركة الدخول
function viewKey() {
  const q = state.question;
  const parts = [state.screen, state.turn];
  if (q) parts.push(q.category, q.level, q.index, q.answeredBy, q.askedToSteal.length);
  return parts.join('|');
}

export function render({ scrollToTop = true } = {}) {
  clearInterval(countdown);
  stopSpeaking();

  const { view, strip, disabledNav = [] } = SCREENS[state.screen];
  const isNewView = viewKey() !== lastView;
  const celebrate = state.screen === 'final' || (state.screen === 'result' && state.question.correct);
  const screen = byId('screen');
  screen.innerHTML = (strip ? scoreStrip() : '') + view() + (celebrate && isNewView ? confetti() : '');

  if (isNewView) {
    playEntrance(screen);
    if (state.screen === 'question' && state.readAloud && !state.question.call) speakQuestion();
  }
  lastView = viewKey();

  updateToolbar(disabledNav);
  startCountdown();
  if (state.screen === 'password') byId('password').focus();
  if (scrollToTop) window.scrollTo(0, 0);
  saveState();
}

function playEntrance(screen) {
  screen.classList.remove('in');
  void screen.offsetWidth; // بيخلي المتصفح يبدأ الحركة من الأول
  screen.classList.add('in');
}

function updateToolbar(disabledNav) {
  byId('nav').hidden = state.screen === 'setup';
  for (const name of ['back', 'new', 'penalty', 'scoreboard']) {
    byId(`nav-${name}`).disabled = disabledNav.includes(name);
  }
  setToggle('toggle-sound', state.soundOn);
  setToggle('toggle-reading', state.readAloud);
  byId('toggle-reading').hidden = !canSpeak();
}

function setToggle(id, on) {
  byId(id).setAttribute('aria-pressed', Boolean(on));
  byId(id).querySelector('b').textContent = on ? 'شغال' : 'مقفول';
}

// المكالمة ليها عدّاد لوحدها، ووقت السؤال بيقف لحد ما تخلص
function startCountdown() {
  if (state.screen !== 'question') return;
  const q = state.question;
  if (q.call?.secondsLeft > 0) {
    every(() => {
      q.call.secondsLeft--;
      if (q.call.secondsLeft <= 0) render({ scrollToTop: false });
      else showSeconds('call-left', q.call.secondsLeft);
    });
  } else if (state.timeLimit && !q.paused) {
    every(() => {
      q.timeLeft--;
      if (q.timeLeft <= 0) {
        answerQuestion(false, 'time');
        render();
      } else {
        showSeconds('time-left', q.timeLeft);
      }
    });
  }
}

function every(tick) {
  countdown = setInterval(tick, 1000);
}

function showSeconds(id, seconds) {
  byId(id).textContent = seconds;
  saveState();
}
