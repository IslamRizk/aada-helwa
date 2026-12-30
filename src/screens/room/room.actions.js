import { CHAT, FIRST_EMOJI, IMPOSSIBLE, LAST_SECONDS, LEVELS, REACTIONS, ROOM_SECONDS } from '../../core/config.js';
import { inviteIn } from '../../core/navigation.js';
import { KEEP_SCROLL, NO_RENDER, render, showClock } from '../../core/render.js';
import { leaveRoomScreen, openInvitedRoom, saveState, state } from '../../core/state.js';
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
import { speakers, toggleListening, toggleMic, wakeVoice, watchVoice } from '../../room/voice.service.js';
import { inTeams } from '../../room/teams.js';
import { faceActions } from '../face/face.actions.js';
import { syncEmojiBall } from './emoji-ball.js';
import { watchTeamDrag } from './team-drag.js';
import { passwordRequired } from '../../services/password.service.js';
import { audioContext, playSound } from '../../services/sound.service.js';
import { face } from '../../shared/avatars.js';
import { ask } from '../../shared/confirm.js';
import { escapeHtml, signed } from '../../shared/text.js';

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
    leaveRoomScreen();
  },
  // خطوة واحدة: من اختيار جوه الدور، وبعدها الخروج من الروم، وبعدها شاشة البداية
  backInRoom() {
    if (session.status === 'entry') return roomActions.exitRoomScreen();
    if (session.showChat) session.showChat = false;
    else if (session.showMenu) session.showMenu = false;
    else if (session.showTopics) session.showTopics = session.startAfterTopics = false;
    else if (session.showSettings) session.showSettings = false;
    else if (session.showTeams) session.showTeams = false;
    else if (session.passing) session.passing = false;
    else if (session.category) {
      session.category = '';
      send('browse', { category: '' });
    } else if (session.group) {
      session.group = '';
      send('browse', { category: '', group: '' });
    } else return roomActions.leaveRoom();
  },
  hearMe: () => playSound('turn'),
  toggleMic() {
    toggleMic(audioContext());
    return NO_RENDER;
  },
  toggleListening() {
    toggleListening();
    return NO_RENDER;
  },
  openChat() {
    session.showChat = true;
    session.seenChat = session.view.chat?.at(-1)?.id ?? 0;
  },
  openRoomMenu() {
    session.showMenu = true;
  },
  kickPlayer({ id }) {
    const player = session.view.players.find((p) => p.id === id);
    if (!player) return;
    const { phase } = session.view;
    const inGame = !['lobby', 'final'].includes(phase);
    ask(
      {
        title: `تخرّج ${escapeHtml(player.name)} من القعدة؟`,
        note: !inGame
          ? 'المكان هيفضى لحد تاني.'
          : inTeams(session.view)
            ? 'النقط هتفضل للفرقة، والأسئلة الباقية تتوزع على اللي فيها.'
            : 'النقط هتروح، واللعبة تكمّل من غير توقف.',
        yes: 'أيوه، خرّج',
      },
      () => sendAndWait('kick', { id }),
    );
    return NO_RENDER;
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
    if (code.length === 6) {
      state.invite = '';
      enterRoom(code);
    } else session.error = 'كود القعدة 6 أرقام.';
  },
  // معاه كود غير اللي في الدعوة
  otherCode() {
    state.invite = '';
    session.code = '';
    session.error = '';
  },
  // اللينك بيدخّل على طول، والكود للي عنده اللعبة مفتوحة
  async shareRoom() {
    const { code } = session.view;
    const url = `${location.origin}${location.pathname}#room=${code}`;
    const text = `يلا نلعب قعدة حلوة! كود القعدة ${code}، أو ادخل على طول من اللينك:`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        document.querySelector('[data-action="shareRoom"]').textContent = 'اتنسخوا، ابعتهم للباقي';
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

  // أول مرة بيعدي على اختيار الأقسام الأول
  startRoom() {
    if (session.view.phase === 'lobby' && !session.topicsSeen) {
      session.topicsSeen = session.showTopics = session.startAfterTopics = true;
      return;
    }
    return sendAndWait('start');
  },
  roomGroup({ group }) {
    session.group = group;
    send('browse', { category: '', group });
    return KEEP_SCROLL;
  },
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

// الخانة مش بتترسم تاني، فبنفضيها بإيدينا
let chatSentAt = 0;
export function submitChat() {
  const input = byId('chat-text');
  const text = input.value.trim();
  if (!text || Date.now() - chatSentAt < CHAT.every || CHAT.closedIn.includes(session.view.phase)) return;
  chatSentAt = Date.now();
  input.value = '';
  session.chatDraft = '';
  send('chat', { text });
}

export function roomInput({ room: field, team }, value) {
  if (field === 'name') profile.name = value;
  else if (field === 'code') session.code = value;
  else if (field === 'chat') session.chatDraft = value;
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
  bubble.className = kind >= FIRST_EMOJI ? 'reaction emoji' : 'reaction';
  bubble.style.insetInlineStart = `${8 + Math.random() * 50}%`;
  bubble.innerHTML = `${face(session.view.players[by]?.avatar)}<b>${REACTIONS[kind]}</b>`;
  bubble.addEventListener('animationend', () => bubble.remove());
  setTimeout(() => bubble.remove(), 2400);
  document.body.append(bubble);
}

function toast(text, seconds = 6) {
  document.querySelector('.toast')?.remove();
  const box = document.createElement('div');
  box.className = 'toast';
  box.setAttribute('role', 'status');
  box.innerHTML = text;
  document.body.append(box);
  setTimeout(() => box.remove(), seconds * 1000);
}

const VOICE_PROBLEMS = {
  denied: 'المايك مش مسموح. افتح إعدادات الموقع في المتصفح، واسمح بالمايك.',
  missing: 'مفيش مايك على الجهاز ده.',
  busy: 'المايك مشغول في مكالمة أو برنامج تاني. اقفله وجرّب تاني.',
  full: 'المايكات المفتوحة كملت. استنى حد يقفل.',
};
function showVoiceProblem(kind, id) {
  const name = session.view?.players.find((p) => p.id === id)?.name;
  if (kind !== 'peer') toast(VOICE_PROBLEMS[kind]);
  else if (name) toast(`مش عارفين نوصّل الصوت بينك وبين ${escapeHtml(name)}. جرّبوا شبكة تانية.`);
}

// اللي بيتكلم وشه ينوّر، من غير ما الشاشة تترسم
function showSpeakers() {
  if (state.screen !== 'room' || !session.view) return;
  const talking = speakers();
  for (const el of document.querySelectorAll('[data-voice]')) el.classList.toggle('speaking', talking.has(el.dataset.voice));
}

// أول ما حد يخرج من اللعبة، الكل يعرف
function showAway(before) {
  const { view, me } = session;
  if (!before || !view || ['lobby', 'final'].includes(view.phase)) return;
  const wasAway = new Set(before.players.filter((p) => p.away).map((p) => p.id));
  const left = view.players.filter((p, i) => p.away && i !== me && !wasAway.has(p.id));
  if (!left.length) return;
  const names = left.map((p) => escapeHtml(p.name)).join(' و');
  toast(`${names} بره اللعبة دلوقتي!`, 5);
  playSound('away');
}

// حد لبّسني السؤال: إنذار على الشاشة كلها، والدوسة عليه تشيله
const passedToMe = (view) => view?.question?.via === 'passOn' && view.question.answeredBy === session.me;
function showDanger(before) {
  const { view } = session;
  document.querySelector('.danger')?.remove();
  if (!before || view.phase !== 'question' || !passedToMe(view) || passedToMe(before)) return;
  const from = view.players[view.turn];
  const alarm = document.createElement('div');
  alarm.className = 'danger';
  alarm.setAttribute('role', 'alert');
  alarm.innerHTML = `${face(from.avatar)}<h1>خطر!</h1><p>${escapeHtml(from.name)} لبّسك السؤال</p>
    <b>لو غلطت <span dir="ltr">${signed(-LEVELS[view.question.level].otherPenalty)}</span></b>`;
  alarm.addEventListener('click', () => alarm.remove());
  document.body.append(alarm);
  setTimeout(() => alarm.remove(), ROOM_SECONDS.danger * 1000);
  playSound('danger');
}

// القعدة اتنقلت لموبايل تاني
function showNewHost(before) {
  const { view, me } = session;
  if (!before || !view || before.epoch === view.epoch) return;
  const [old, now] = [before, view].map(({ players, host }) => escapeHtml(players[host]?.name ?? ''));
  const text =
    view.host === me
      ? `${old} فصل، فالقعدة بقت شغالة من موبايلك. سيب اللعبة مفتوحة.`
      : before.players[before.host]?.id === view.players[me]?.id
        ? `القعدة بقت شغالة من موبايل ${now}. نقطك زي ما هي.`
        : `${old} فصل، و${now} مسك القعدة.`;
  toast(text);
}

// اللي مستنيينه أنا؟ التكة وصوت آخر الوقت عنده بس، عشان كذا موبايل في الأوضة ما يعملوش دوشة
let lastSecond = 0;
function myMove(view) {
  if (state.screen !== 'room' || !view) return false;
  if (view.phase === 'choosing') return view.turn === session.me;
  return view.phase === 'question' && view.question.answeredBy === session.me;
}
const ranOut = (before, { phase, question }) =>
  myMove(before) &&
  ((before.phase === 'choosing' && phase === 'question' && question.auto) ||
    (['reveal', 'result'].includes(phase) && question?.reason === 'time'));

const SOUNDS = { reveal: 'wrong', vote: 'help', final: 'win' };
function announce(before) {
  const { view, me } = session;
  if (!view || !before) return;
  // قبل فحص المرحلة: لو اللي قبلي خرج أو دوره عدّى، المرحلة ما بتتغيرش
  const mine = (v) => v.phase === 'choosing' && v.players[v.turn]?.id === view.players[me]?.id;
  if (mine(view) && !mine(before)) return playSound('turn');
  if (before.phase === view.phase) return;
  if (ranOut(before, view)) playSound('timeUp');
  else if (view.phase === 'result') playSound(view.question.correct ? 'right' : 'wrong');
  else if (SOUNDS[view.phase]) playSound(SOUNDS[view.phase]);
}

// لينك الدعوة: اسمه محفوظ يدخل على طول، والجديد يكتب اسمه بس
function openInvite(code) {
  openInvitedRoom();
  state.invite = '';
  if (resumeRoom(code)) return;
  if (profile.name.trim()) enterRoom(code);
  else {
    state.invite = code;
    Object.assign(session, { code, error: '' });
  }
}

// بيشيل الكود من العنوان، عشان لو خرج وعمل تحديث ما يدخلش تاني لوحده
function takeInvite() {
  const code = inviteIn(location);
  if (code) history.replaceState(history.state, '', location.pathname + location.search);
  return code;
}

// اللينك اتفتح واللعبة مفتوحة أصلًا
function inviteWhileOpen() {
  const code = takeInvite();
  if (!code) return;
  if (session.status === 'entry') openInvite(code);
  else if (session.code !== code)
    ask(
      {
        title: 'تروح القعدة التانية؟',
        note: session.isHost ? 'القعدة دي هتتقفل عند الكل.' : 'هتخرج من القعدة دي.',
        yes: 'ادخل التانية',
      },
      () => {
        leaveRoom();
        openInvite(code);
      },
    );
  render();
}

// بيتنادى مرة واحدة في بداية اللعبة
export function startRoomSupport() {
  if (!roomAvailable()) {
    if (state.screen === 'room') state.screen = 'home';
    return;
  }
  onRoomChange((before) => {
    // اللعبة بدأت (أو القعدة اتقفلت) وهو بيغيّر شكله
    const editing = state.screen === 'face' && state.faceOf === 'me';
    if (editing && (!session.view || (before && before.phase !== session.view.phase))) faceActions.closeFace();
    if (state.screen !== 'room') return;
    announce(before);
    showAway(before);
    if (before && !session.showChat && session.view) {
      const last = session.view.chat?.at(-1);
      if (last && last.id !== before.chat?.at(-1)?.id && last.by !== profile.id) playSound('message');
    }
    showNewHost(before);
    if (before?.question?.via !== session.view?.question?.via) showDanger(before);
    render({ scrollToTop: false });
  });
  watchTeamDrag();
  watchReactions(showReaction);
  watchVisibility();
  watchVoice({
    onChange: () => state.screen === 'room' && render({ scrollToTop: false }),
    onProblem: showVoiceProblem,
  });
  document.addEventListener('click', wakeVoice, { capture: true });
  document.addEventListener('visibilitychange', wakeVoice);
  setInterval(showSpeakers, 120);
  setInterval(() => {
    syncEmojiBall();
    const seconds = secondsLeft();
    showClock('room-time', seconds);
    if (seconds !== lastSecond && seconds > 0 && seconds <= LAST_SECONDS && myMove(session.view)) playSound('tick');
    lastSecond = seconds;
  }, 250);

  window.addEventListener('hashchange', inviteWhileOpen);
  const code = takeInvite();
  if (code) {
    openInvite(code);
    saveState();
  } else if (state.screen === 'room' && !resumeRoom()) session.code = state.invite ?? '';
}
