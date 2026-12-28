// بيرسم الشاشة الحالية (state.screen) ويشغّل التايمر بتاعها
import { SCREENS } from '../screens/index.js';
import { speakQuestion, stopSpeaking } from '../services/speech.service.js';
import { confetti } from '../shared/confetti.js';
import { playSound } from '../services/sound.service.js';
import { LAST_SECONDS } from './config.js';
import { answerQuestion } from './game.js';
import { syncHistory } from './navigation.js';
import { saveState, state } from './state.js';

// اللي ممكن أي action ترجّعه. من غير return: الشاشة تترسم وتطلع لفوق
export const KEEP_SCROLL = 'keep-scroll';
export const NO_RENDER = 'no-render';

const byId = (id) => document.getElementById(id);
// لون شريط الموبايل فوق، زي لون الشاشة في base.css
const THEME_COLORS = { light: '#f2f4f7', navy: '#14365f', ok: '#14664a', bad: '#a8322c' };
let countdown;
let lastView = '';
let lastShape = '';

// الشاشة من غير اللي بيتغير لوحده: الكلام اللي بيتكتب، والعدّاد. لو الباقي زي ما هو ما نرسمهاش تاني،
// عشان الشاشة ما تترعشش مع كل رد فعل، والكيبورد ما يتقطعش
const shapeOf = (html) =>
  html
    .replace(/(<input[^>]*?) value="[^"]*"/g, '$1')
    .replace(LIVE, '')
    .replace(/(<time id="room-time">)\d*/g, '$1');

// بيتغير لما الشاشة أو السؤال أو اللي بيجاوب يتغير، عشان نعرف نشغّل حركة الدخول
function viewKey() {
  const { key } = SCREENS[state.screen];
  if (key) return key();
  const q = state.question;
  const parts = [state.screen, state.turn];
  if (q) parts.push(q.category, q.level, q.index, q.answeredBy, q.askedToSteal.length);
  return parts.join('|');
}

// الجزء اللي بين العلامتين بيتغير لوحده (رسايل الشات)، من غير ما الخانة اللي بيتكتب فيها تترسم تاني
const LIVE = /<!--live-->([\s\S]*?)<!--\/live-->/;
function updateLive(html) {
  const live = byId('live');
  const content = html.match(LIVE)?.[1];
  if (!live || content === undefined) return;
  if (live.dataset.shown === content) return; // عشان اللي طالع يقرا القديم ما ينزلش
  live.innerHTML = content;
  live.dataset.shown = content;
  live.scrollTop = live.scrollHeight;
}

export function render({ scrollToTop = true } = {}) {
  clearInterval(countdown);
  stopSpeaking();

  const { view, keepSame, theme = 'light' } = SCREENS[state.screen];
  const isNewView = viewKey() !== lastView;
  const themeName = typeof theme === 'function' ? theme() : theme;
  const screen = byId('screen');
  const html = view();
  const shape = shapeOf(html);
  if (!keepSame || isNewView || shape !== lastShape)
    replaceContent(screen, html + (html.includes('class="winner"') && isNewView ? confetti() : ''));
  updateLive(html);
  document.body.dataset.theme = themeName;
  document.querySelector('meta[name="theme-color"]').content = THEME_COLORS[themeName];
  lastShape = shape;

  if (isNewView) {
    playEntrance(screen);
    runCounters(screen);
    if (state.screen === 'question' && state.readAloud && !state.question.call) speakQuestion();
  }
  lastView = viewKey();

  syncHistory();
  showActivePlayer(screen);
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

const COUNT_TIME = 600;
function runCounters(screen) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of screen.querySelectorAll('[data-from]')) {
    const from = Number(el.dataset.from);
    const to = Number(el.dataset.to);
    const start = performance.now();
    const step = (now) => {
      const part = Math.min(1, Math.max(0, now - start) / COUNT_TIME);
      el.textContent = Math.round(from + (to - from) * part);
      if (part < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

function playEntrance(screen) {
  screen.classList.remove('in');
  void screen.offsetWidth; // بيخلي المتصفح يبدأ الحركة من الأول
  screen.classList.add('in');
}

// لو اللاعيبة كتير، شريط النقط يتحرك لحد اللي عليه الدور
function showActivePlayer(screen) {
  const active = screen.querySelector('.strip .on');
  if (!active) return;
  const { left, right } = active.parentElement.getBoundingClientRect();
  const box = active.getBoundingClientRect();
  if (box.left < left) active.parentElement.scrollLeft += box.left - left;
  else if (box.right > right) active.parentElement.scrollLeft += box.right - right;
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
        if (q.timeLeft <= LAST_SECONDS) playSound('tick');
      }
    });
  }
}

function every(tick) {
  countdown = setInterval(tick, 1000);
}

// العدّاد بيحمر في آخر 5 ثواني
export function showClock(id, seconds) {
  const time = byId(id);
  if (!time) return;
  time.textContent = seconds;
  time.parentElement.classList.toggle('last', seconds <= LAST_SECONDS);
}

function showSeconds(id, seconds) {
  showClock(id, seconds);
  saveState();
}
