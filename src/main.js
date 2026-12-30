// بداية اللعبة: تحميل الأسئلة والأيقونات، وربط الأزرار والخانات
import { isReady, restoreState, saveState, state } from './core/state.js';
import { TAP_GUARD } from './core/config.js';
import { KEEP_SCROLL, NO_RENDER, render, sinceNewView } from './core/render.js';
import { watchPhoneBack } from './core/navigation.js';
import { loadQuestions } from './questions/index.js';
import { ACTIONS } from './screens/actions.js';
import { SCREENS } from './screens/index.js';
import { faceOwner, takePhoto } from './screens/face/face.actions.js';
import { submitPassword } from './screens/password/password.actions.js';
import { askToResume } from './screens/resume/resume.actions.js';
import { roomInput, startRoomSupport, submitChat, submitRoomAnswer } from './screens/room/room.actions.js';
import { nextName } from './screens/setup/setup.actions.js';
import { loadIcons } from './services/icons.service.js';
import { wakeSound } from './services/sound.service.js';
import { warmUpVoices } from './services/speech.service.js';

function runAction(name, data) {
  const result = ACTIONS[name](data);
  if (result !== NO_RENDER) render({ scrollToTop: result !== KEEP_SCROLL });
}

// دوستين ورا بعض على «كمّلوا» ما يفتحوش سؤال بالغلط. «اخطف» سباق، والمايك لازم يستجيب في ساعتها، فمن غير انتظار
const INSTANT = ['roomSteal', 'toggleMic'];
const tooSoon = (button) =>
  Boolean(button.closest('#screen')) && !INSTANT.includes(button.dataset.action) && sinceNewView() < TAP_GUARD;

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button && tooSoon(button)) return;
  if (isReady() && button && !button.disabled) runAction(button.dataset.action, button.dataset);
});

document.addEventListener('click', wakeSound, { capture: true });

document.addEventListener('submit', (event) => {
  event.preventDefault();
  if (event.target.dataset.form === 'roomAnswer') submitRoomAnswer();
  else if (event.target.dataset.form === 'chat') submitChat();
  else submitPassword();
});

document.addEventListener('input', ({ target }) => {
  const { name, room, faceName } = target.dataset;
  if (room) roomInput(target.dataset, target.value);
  else if (name) state.players[name].name = target.value;
  else if (faceName !== undefined) faceOwner().name = target.value;
  saveState();
});

// صورة جديدة من الكاميرا أو من الصور. الخانة بتفضى عشان لو اختار نفس الصورة تاني
document.addEventListener('change', async ({ target }) => {
  if (target.dataset?.photo === undefined || !target.files?.[0]) return;
  const [file] = target.files;
  target.value = '';
  await takePhoto(file);
  render({ scrollToTop: false });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  if (event.target.dataset?.room === 'teamName') event.target.blur();
  if (event.target.id === 'room-name' && state.invite) runAction('enterRoom');
  if (!event.target.dataset?.name) return;
  event.preventDefault();
  nextName(Number(event.target.dataset.name));
});

function showLoadError() {
  document.getElementById('screen').innerHTML = `
    <div class="grow"></div>
    <h1>الأسئلة ما اتحملتش</h1>
    <p class="soft">اتأكد من النت وجرّب تاني.</p>
    <div class="grow"></div>
    <button class="btn" onclick="location.reload()">جرّب تاني</button>`;
}

// لو رجع من مكالمة أو تطبيق تاني العلامة بتبقى موجودة، ولو قفل اللعبة خالص بتروح
function openedAgain() {
  try {
    if (sessionStorage.getItem('aada-open')) return false;
    sessionStorage.setItem('aada-open', '1');
    return true;
  } catch {
    return false;
  }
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
  if (openedAgain()) askToResume();
  startRoomSupport();
  watchPhoneBack(() => runAction('back'));
  render();
}

start();
navigator.serviceWorker?.register('sw.js').catch(() => {});
