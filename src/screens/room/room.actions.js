import { IMPOSSIBLE, REACTIONS } from '../../core/config.js';
import { KEEP_SCROLL, NO_RENDER, render } from '../../core/render.js';
import { startFresh, saveState, state } from '../../core/state.js';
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
  sendSettings,
  session,
  watchReactions,
  watchVisibility,
} from '../../room/room.service.js';
import { watchTeamDrag } from './team-drag.js';
import { passwordRequired } from '../../services/password.service.js';
import { playSound } from '../../services/sound.service.js';
import { face } from '../../shared/avatars.js';
import { ask } from '../../shared/confirm.js';
import { escapeHtml } from '../../shared/text.js';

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
  openRoomScreen() {
    session.error = '';
    state.screen = 'room';
  },
  exitRoomScreen() {
    leaveRoom();
    startFresh();
  },
  // خطوة واحدة: من اختيار جوه الدور، وبعدها الخروج من الروم، وبعدها شاشة البداية
  backInRoom() {
    if (session.status === 'entry') return roomActions.exitRoomScreen();
    if (session.showSettings) session.showSettings = false;
    else if (session.showTeams) session.showTeams = false;
    else if (session.passing) session.passing = false;
    else if (session.category) {
      session.category = '';
      send('browse', { category: '' });
    } else return roomActions.leaveRoom();
  },
  leaveRoom() {
    if (!session.view || session.view.phase === 'final') return leaveRoom();
    const { isHost } = session;
    ask(
      {
        title: isHost ? 'تقفل القعدة؟' : 'تخرج من القعدة؟',
        note: isHost ? 'هتتقفل عند الكل.' : 'تقدر ترجع بنفس الكود.',
        yes: isHost ? 'اقفلها' : 'اخرج',
      },
      leaveRoom,
    );
    return NO_RENDER;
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
    else session.error = 'كود القعدة 6 أرقام.';
  },
  async shareRoom() {
    const url = location.origin + location.pathname;
    const text = `يلا نلعب قعدة حلوة! افتح اللعبة، دوس «أونلاين»، واكتب الكود: ${session.view.code}`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        document.querySelector('[data-action="shareRoom"]').textContent = 'الكود اتنسخ';
      }
    } catch {
      // قفل قايمة المشاركة
    }
  },

  // تقسيم الفرق. السحب نفسه في team-drag.js
  roomMode({ teams }) {
    session.showTeams = teams === '1';
    sendSettings({ teams: Number(teams) });
  },
  openTeams() {
    session.showTeams = true;
  },
  holdPlayer({ player }) {
    session.held = session.held === Number(player) ? -1 : Number(player);
    return KEEP_SCROLL;
  },
  putInTeam({ team }) {
    if (session.held < 0) return NO_RENDER;
    const who = session.held;
    session.held = -1;
    return sendAndWait('assign', { who, team: Number(team) });
  },
  addTeam: () => sendAndWait('addTeam'),
  removeTeam: ({ team }) => sendAndWait('removeTeam', { team: Number(team) }),
  shuffleTeams: () => sendAndWait('shuffleTeams'),

  startRoom: () => sendAndWait('start'),
  skipTurn: () => sendAndWait('skip'),
  roomCategory({ category }) {
    if (category === IMPOSSIBLE) return sendAndWait('choose', { category });
    session.category = category;
    send('browse', { category });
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
  roomReact: ({ kind }) => sendAndWait('react', { kind: Number(kind) }),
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

export function roomInput({ room: field, team }, value) {
  if (field === 'name') profile.name = value;
  else if (field === 'code') session.code = value;
  else if (field === 'teamName') send('nameTeam', { team: Number(team), name: value });
  else if (field === 'draft') {
    session.draft = value;
    if (value.trim() && !session.view?.question?.typing && !session.typingSent) {
      session.typingSent = true;
      send('typing');
    }
  }
}

// رد فعل بيطير فوق الشاشة ثانيتين، من غير ما الشاشة نفسها تترسم تاني
function showReaction({ by, kind }) {
  if (state.screen !== 'room') return;
  const bubble = document.createElement('div');
  bubble.className = 'reaction';
  bubble.style.insetInlineStart = `${8 + Math.random() * 50}%`;
  bubble.innerHTML = `${face(session.view.players[by]?.avatar)}<b>${REACTIONS[kind]}</b>`;
  bubble.addEventListener('animationend', () => bubble.remove());
  setTimeout(() => bubble.remove(), 2400);
  document.body.append(bubble);
}

// القعدة اتنقلت لموبايل تاني
function showNewHost(before) {
  const { view, me } = session;
  if (!before || !view || before.host === view.host) return;
  const [old, now] = [before.host, view.host].map((i) => escapeHtml(view.players[i]?.name ?? ''));
  const text =
    view.host === me
      ? `${old} فصل، فالقعدة بقت شغالة من موبايلك. سيب اللعبة مفتوحة.`
      : before.host === me
        ? `القعدة بقت شغالة من موبايل ${now}. نقطك زي ما هي.`
        : `${old} فصل، و${now} مسك القعدة.`;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = text;
  document.body.append(toast);
  setTimeout(() => toast.remove(), 6000);
}

const SOUNDS = { reveal: 'wrong', vote: 'help', final: 'win' };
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
    if (state.screen === 'room') state.screen = 'home';
    return;
  }
  onRoomChange((before) => {
    if (state.screen !== 'room') return;
    announce(before);
    showNewHost(before);
    render({ scrollToTop: false });
  });
  watchTeamDrag();
  watchReactions(showReaction);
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
