// بيرسم الشاشة الحالية (state.screen) ويشغّل التايمر بتاعها
import { SCREENS } from '../screens/index.js';
import { canSpeak, speakQuestion, stopSpeaking } from '../services/speech.service.js';
import { scoreStrip } from '../shared/components.js';
import { confetti } from '../shared/confetti.js';
import { answerQuestion } from './game.js';
import { canGoBack, syncHistory } from './navigation.js';
import { saveState, state } from './state.js';

// اللي ممكن أي action ترجّعه. من غير return: الشاشة تترسم وتطلع لفوق
export const KEEP_SCROLL = 'keep-scroll';
export const NO_RENDER = 'no-render';

const byId = (id) => document.getElementById(id);
let countdown;
let lastView = '';
let lastHtml = '';

// بيتغير لما الشاشة أو السؤال أو اللي بيجاوب يتغير، عشان نعرف نشغّل حركة الدخول
function viewKey() {
  const { key } = SCREENS[state.screen];
  if (key) return key();
  const q = state.question;
  const parts = [state.screen, state.turn];
  if (q) parts.push(q.category, q.level, q.index, q.answeredBy, q.askedToSteal.length);
  return parts.join('|');
}

export function render({ scrollToTop = true } = {}) {
  clearInterval(countdown);
  stopSpeaking();

  const { view, strip, celebrates, keepSame, hideNav, hiddenNav = [] } = SCREENS[state.screen];
  const isNewView = viewKey() !== lastView;
  const celebrate = celebrates
    ? celebrates()
    : state.screen === 'final' || (state.screen === 'result' && state.question.correct);
  const screen = byId('screen');
  const html = (strip ? scoreStrip() : '') + view();
  if (!keepSame || isNewView || html !== lastHtml)
    replaceContent(screen, html + (celebrate && isNewView ? confetti() : ''));
  lastHtml = html;

  if (isNewView) {
    playEntrance(screen);
    if (state.screen === 'question' && state.readAloud && !state.question.call) speakQuestion();
  }
  lastView = viewKey();

  updateToolbar(hiddenNav, hideNav);
  syncHistory();
  startCountdown();
  if (state.screen === 'password') byId('password').focus();
  if (scrollToTop) window.scrollTo(0, 0);
  saveState();
}

// لو حد بيكتب والشاشة اترسمت تاني، نرجّعه لنفس الخانة ونفس المكان
function replaceContent(screen, html) {
  const { id, selectionStart } = document.activeElement ?? {};
  const typing = document.activeElement?.matches('#screen input[id]');
  screen.innerHTML = html;
  if (!typing || !byId(id)) return;
  byId(id).focus({ preventScroll: true });
  byId(id).setSelectionRange?.(selectionStart, selectionStart);
}

function playEntrance(screen) {
  screen.classList.remove('in');
  void screen.offsetWidth; // بيخلي المتصفح يبدأ الحركة من الأول
  screen.classList.add('in');
}

function updateToolbar(hiddenNav, hideNav) {
  byId('nav').hidden = state.screen === 'setup' || Boolean(hideNav);
  byId('nav-back').hidden = !canGoBack();
  for (const name of ['menu', 'penalty', 'scoreboard']) byId(`nav-${name}`).hidden = hiddenNav.includes(name);
  setToggle('toggle-sound', state.soundOn);
  setToggle('toggle-reading', state.readAloud);
  byId('toggle-reading').hidden = !canSpeak() || Boolean(hideNav);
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
