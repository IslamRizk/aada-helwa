// الرجوع: كل شاشة ليها خطوة واحدة بترجع لها، أو مفيش
import { state } from './state.js';

// شاشات بتفتح فوق اللعب. اللي قبلها محفوظ في beforeOverlay
// القيمة اسم الحقل في الألعاب المحفوظة قبل ما beforeOverlay يتعمل
const OVERLAYS = { menu: 'beforeMenu', penalty: 'beforePenalty', scoreboard: 'beforeScoreboard' };
const HAS_BACK = [
  'setup',
  'settings',
  'topics',
  'face',
  'level',
  'password',
  'choosePlayer',
  'room',
  ...Object.keys(OVERLAYS),
];

export const canGoBack = () =>
  HAS_BACK.includes(state.screen) || (state.screen === 'category' && Boolean(state.openGroup));

// شاشة اللعب اللي تحت القايمة أو الخصم أو النتايج
export function baseScreen() {
  if (!OVERLAYS[state.screen]) return state.screen;
  if (state.beforeOverlay) return state.beforeOverlay;
  const seen = new Set();
  let { screen } = state;
  while (OVERLAYS[screen] && !seen.has(screen)) {
    seen.add(screen);
    screen = state[OVERLAYS[screen]];
  }
  return screen && !OVERLAYS[screen] ? screen : 'category';
}

// لو فيه شاشة مفتوحة قبلها، دي بتاخد مكانها، فالرجوع دايمًا خطوة واحدة للعب
export function openOverlay(name) {
  state.beforeOverlay = baseScreen();
  state.screen = name;
}

export function closeOverlay() {
  state.screen = baseScreen();
  state.beforeOverlay = '';
}

// زرار الرجوع بتاع الموبايل: بنحط خطوة في الـhistory طول ما فيه حاجة نرجع لها بس،
// وبنشيلها لما تخلص، عشان الرجوع بعدها يخرج من اللعبة من أول دوسة
let removing = false;

// #room=123456 في اللينك. الدعوة نفسها في room.actions.js
export const inviteIn = ({ hash }) => hash.match(/^#room=(\d{6})$/)?.[1] ?? '';

export function syncHistory() {
  if (removing) return;
  const inGame = Boolean(history.state?.inGame);
  if (canGoBack() && !inGame) history.pushState({ inGame: true }, '');
  else if (!canGoBack() && inGame) {
    removing = true;
    history.back();
  }
}

export function watchPhoneBack(goBack) {
  window.addEventListener('popstate', () => {
    if (inviteIn(location)) return; // لينك دعوة، مش رجوع
    if (removing) removing = false;
    else if (canGoBack() && !history.state?.inGame) goBack();
    syncHistory();
  });
}
