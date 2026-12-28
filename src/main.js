// بداية اللعبة: تحميل الأسئلة والأيقونات، وربط الأزرار والخانات
import { isReady, restoreState, saveState, state } from './core/state.js';
import { KEEP_SCROLL, NO_RENDER, render } from './core/render.js';
import { loadQuestions } from './questions/index.js';
import { ACTIONS } from './screens/actions.js';
import { SCREENS } from './screens/index.js';
import { submitPassword } from './screens/password/password.actions.js';
import { roomInput, startRoomSupport, submitRoomAnswer } from './screens/room/room.actions.js';
import { loadIcons } from './services/icons.service.js';
import { warmUpVoices } from './services/speech.service.js';

function runAction(name, data) {
  const result = ACTIONS[name](data);
  if (result !== NO_RENDER) render({ scrollToTop: result !== KEEP_SCROLL });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (isReady() && button && !button.disabled) runAction(button.dataset.action, button.dataset);
  catchBackButton();
});

document.addEventListener('submit', (event) => {
  event.preventDefault();
  if (event.target.dataset.form === 'roomAnswer') submitRoomAnswer();
  else submitPassword();
});

document.addEventListener('input', ({ target }) => {
  const { setting, name, members, room } = target.dataset;
  if (room) {
    roomInput(room, target.value);
    return;
  }
  if (setting) state[setting] = setting === 'turnOrder' ? target.value : Number(target.value);
  else if (name) state.players[name].name = target.value;
  else if (members) state.players[members].members = target.value;
  saveState();
});

// حدث toggle ما بيطلعش لفوق، فبنسمعه في مرحلة الـcapture
document.addEventListener(
  'toggle',
  ({ target }) => {
    if (target.id !== 'settings') return;
    state.settingsOpen = target.open ? 1 : 0;
    saveState();
  },
  true,
);

// زرار الرجوع بتاع الموبايل يعمل زي زرار «رجوع» بدل ما يقفل اللعبة
function catchBackButton() {
  if (!history.state?.inGame) history.pushState({ inGame: true }, '');
}
window.addEventListener('popstate', () => {
  if (!isReady() || ['setup', 'final'].includes(state.screen)) return;
  catchBackButton();
  runAction('back');
});

function showLoadError() {
  document.getElementById('screen').innerHTML = `
    <h2>الأسئلة ما اتحملتش</h2>
    <p>اتأكد من النت وجرب تاني.</p>
    <button class="go" onclick="location.reload()">جرب تاني</button>`;
}

async function start() {
  warmUpVoices();
  try {
    await Promise.all([loadQuestions(), loadIcons()]);
  } catch {
    showLoadError();
    return;
  }
  restoreState(Object.keys(SCREENS));
  startRoomSupport();
  render();
}

start();
navigator.serviceWorker?.register('sw.js').catch(() => {});
