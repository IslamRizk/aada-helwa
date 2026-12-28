import { IMPOSSIBLE } from '../../core/config.js';
import { KEEP_SCROLL, NO_RENDER, render } from '../../core/render.js';
import { saveState, state } from '../../core/state.js';
import {
  enterRoom,
  hostRoom,
  leaveRoom,
  onRoomChange,
  profile,
  resumeRoom,
  roomAvailable,
  secondsLeft,
  send,
  session,
  watchVisibility,
} from '../../room/room.service.js';
import { passwordRequired } from '../../services/password.service.js';
import { playSound } from '../../services/sound.service.js';
import { AVATARS } from '../../shared/avatars.js';

const byId = (id) => document.getElementById(id);
const westernDigits = (text) => text.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');

function hasName() {
  if (profile.name.trim()) return true;
  session.error = 'اكتب اسمك الأول.';
  return false;
}

// بعد ما الباسورد يتكتب صح (أو لو مفيش باسورد)
export function startHosting() {
  state.passwordFor = '';
  state.screen = 'room';
  hostRoom();
}

export const roomActions = {
  openRoomScreen({ mode }) {
    session.creating = mode === 'create';
    session.error = '';
    state.screen = 'room';
  },
  exitRoomScreen() {
    leaveRoom();
    state.screen = 'setup';
  },
  // خطوة واحدة: من اختيار جوه الدور، وبعدها الخروج من الروم، وبعدها شاشة البداية
  backInRoom() {
    if (session.status === 'entry') return roomActions.exitRoomScreen();
    if (session.passing) session.passing = false;
    else if (session.category) session.category = '';
    else return roomActions.leaveRoom();
  },
  leaveRoom() {
    const asks = session.view && session.view.phase !== 'final';
    if (asks && !window.confirm(session.isHost ? 'لو خرجت الروم هتتقفل عند الكل. متأكد؟' : 'عايز تخرج من الروم؟'))
      return NO_RENDER;
    leaveRoom();
  },
  roomAvatar() {
    profile.avatar = (profile.avatar + 1) % AVATARS.length;
    return KEEP_SCROLL;
  },
  createRoom() {
    if (!hasName()) return;
    if (passwordRequired()) {
      state.passwordFor = 'room';
      state.screen = 'password';
      return;
    }
    startHosting();
  },
  enterRoom() {
    if (!hasName()) return;
    const code = westernDigits(session.code);
    if (code.length === 6) enterRoom(code);
    else session.error = 'باسورد الروم 6 أرقام.';
  },
  async shareRoom() {
    const url = location.origin + location.pathname;
    const text = `يلا نلعب قعدة حلوة! افتح اللعبة، دوس «ادخل روم»، واكتب الباسورد: ${session.view.code}`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        document.querySelector('[data-action="shareRoom"]').textContent = 'الباسورد اتنسخ';
      }
    } catch {
      // قفل قايمة المشاركة
    }
  },

  startRoom: () => sendAndWait('start'),
  skipTurn: () => sendAndWait('skip'),
  roomCategory({ category }) {
    if (category === IMPOSSIBLE) return sendAndWait('choose', { category });
    session.category = category;
  },
  roomLevel: ({ level }) => sendAndWait('choose', { category: session.category, level: Number(level) }),
  roomShowChoices: () => sendAndWait('showChoices'),
  roomPick: ({ position }) => sendAndWait('pick', { position: Number(position) }),
  roomHelp({ help }) {
    if (help && help !== 'passOn') return sendAndWait('help', { help });
    session.passing = help === 'passOn';
  },
  roomPassTo({ player }) {
    session.passing = false;
    return sendAndWait('help', { help: 'passOn', to: Number(player) });
  },
  roomSteal: () => sendAndWait('steal'),
  roomVote: ({ yes }) => sendAndWait('vote', { yes: Boolean(yes) }),
  roomNext: () => sendAndWait('next'),
};

// الشاشة هترسم نفسها لما الرد ييجي من صاحب الروم
function sendAndWait(type, data) {
  send(type, data);
  return NO_RENDER;
}

export function submitRoomAnswer() {
  const answer = byId('room-answer').value.trim();
  if (answer) send('type', { answer });
}

export function roomInput(field, value) {
  if (field === 'name') profile.name = value;
  else if (field === 'code') session.code = value;
  else if (field === 'draft') session.draft = value;
  else send('settings', { ...session.view.settings, [field]: Number(value) });
}

const SOUNDS = { steal: 'wrong', vote: 'help', final: 'win' };
function announce(before) {
  const { view, me } = session;
  if (!view || !before || before.phase === view.phase) return;
  if (view.phase === 'result') playSound(view.question.correct ? 'right' : 'wrong');
  else if (view.phase === 'choosing' && view.turn === me) playSound('help');
  else if (SOUNDS[view.phase]) playSound(SOUNDS[view.phase]);
}

// بيتنادى مرة واحدة في بداية اللعبة
export function startRoomSupport() {
  if (!roomAvailable()) {
    if (state.screen === 'room') state.screen = 'setup';
    return;
  }
  onRoomChange((before) => {
    if (state.screen !== 'room') return;
    announce(before);
    render({ scrollToTop: false });
  });
  watchVisibility();
  setInterval(() => {
    const time = byId('room-time');
    if (time) time.textContent = secondsLeft();
  }, 250);

  // لينك الدعوة: #room=123456
  const invited = location.hash.match(/^#room=(\d{6})$/)?.[1];
  if (invited) {
    history.replaceState(history.state, '', location.pathname + location.search);
    state.screen = 'room';
    saveState();
  }
  if (state.screen === 'room' && !resumeRoom(invited)) session.code = invited ?? '';
}
