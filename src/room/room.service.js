// بيربط بين الشاشة والتوصيل والقواعد.
// صاحب الروم: بيشغّل القواعد وبيبعت الحالة للكل. الباقيين: بيبعتوا اللي عايزينه وبيعرضوا الحالة
import { ROOM_ENABLED } from '../core/config.js';
import { setRoomPlayers, state } from '../core/state.js';
import { cleanAvatar, presetAvatar } from '../shared/avatars.js';
import { deleteRoom, findFreeCode, joinRoom as connect, openRoom } from './firebase.transport.js';
import { applyAction, createRoom, joinRoom as addPlayer, publicView, setOnline, tick } from './room-game.js';
import { NO_TEAM } from './teams.js';

const SESSION_KEY = 'aada-room';
const SESSION_EXPIRES = 3 * 60 * 60 * 1000;
const OFFLINE_AFTER = 28000; // تلات نبضات فاتوا

export const roomAvailable = () => ROOM_ENABLED;

// اللي الشاشة بترسمه
export const session = {
  status: 'entry', // entry شاشة الدخول، connecting، ready، lost
  error: '',
  code: '',
  isHost: false,
  view: null, // آخر حالة من صاحب الروم
  me: -1, // رقمي في view.players
  category: '', // القسم اللي بختاره قبل ما أبعت
  passing: false, // بختار حد ألبّسه السؤال
  draft: '', // اللي بكتبه
  showSettings: false, // صاحب القعدة فاتح الإعدادات
  showTeams: false, // أو تقسيم الفرق
  held: -1, // اللاعب اللي داس عليه عشان يحطه في فرقة
};

let room = null; // عند صاحب الروم بس
let link = null;
let clock = null;
let deadline = 0;
let shownAt = 0;
let lastAlive = {};
let lastReaction = Infinity; // آخر رد فعل اتعرض، عشان ما يتعرضش مرتين
let onReaction = () => {};
export const watchReactions = (callback) => {
  onReaction = callback;
};
let onChange = () => {};
export const onRoomChange = (callback) => {
  onChange = callback;
};

const randomId = () => crypto.randomUUID().replaceAll('-', '');

function readSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY)) ?? {};
    return Date.now() - saved.at < SESSION_EXPIRES ? saved : { profile: saved.profile };
  } catch {
    return {};
  }
}

let saved = readSession();
export const profile = {
  key: randomId(),
  id: randomId().slice(0, 8),
  name: '',
  avatar: presetAvatar(Math.floor(Math.random() * 9)),
  ...saved.profile,
};
profile.avatar = cleanAvatar(profile.avatar);

function remember() {
  saved = { profile, code: session.code, isHost: session.isHost, room, at: Date.now() };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(saved));
  } catch {
    // من غير حفظ: لو الصفحة اتقفلت مش هيرجع للروم لوحده
  }
}

export const saveProfile = () => remember();

// القعدة اللي كان فيها قبل ما اللعبة تتقفل، أو null
export const savedRoom = () => (saved.code && (!saved.isHost || saved.room) ? saved : null);

export const secondsLeft = () => (deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0);

function showView(view) {
  const before = session.view;
  const sameMoment =
    before?.phase === view.phase &&
    before.turn === view.turn &&
    before.question?.answeredBy === view.question?.answeredBy;
  if (!sameMoment) {
    shownAt = Date.now();
    Object.assign(session, { category: '', passing: false, draft: '', typingSent: false });
  }
  session.view = view;
  session.me = view.players.findIndex((p) => p.id === profile.id);
  session.status = 'ready';
  deadline = view.remaining ? Date.now() + view.remaining : 0;
  setRoomPlayers(view.players);
  onChange(before);
  for (const r of view.reactions ?? []) if (before && r.id > lastReaction) onReaction(r);
  lastReaction = view.reactions?.at(-1)?.id ?? 0;
}

function setStatus(status) {
  if (session.status === status || session.status === 'entry') return;
  session.status = status;
  onChange(session.view);
}

// ---------- صاحب الروم ----------

function publish() {
  const view = publicView(room, Date.now());
  link.publish(view);
  showView(view);
  remember();
}

function runHost() {
  link = openRoom(room.code, {
    onMessage(key, message) {
      lastAlive[key] = Date.now();
      const changed =
        message.type === 'join'
          ? addPlayer(room, { ...message, key })
          : applyAction(
              room,
              room.players.findIndex((p) => p.key === key),
              message,
              Date.now(),
              state.usedQuestions,
            );
      if (changed) publish();
    },
    onAlive(key) {
      lastAlive[key] = Date.now();
      if (setOnline(room, key, true)) publish();
    },
    onStatus: (connected) => setStatus(connected ? 'ready' : 'lost'),
  });
  for (const p of room.players) lastAlive[p.key] = Date.now();
  clock = setInterval(() => {
    const now = Date.now();
    let changed = tick(room, now);
    for (const p of room.players.slice(1)) {
      if (now - lastAlive[p.key] > OFFLINE_AFTER) changed = setOnline(room, p.key, false) || changed;
    }
    if (changed) publish();
  }, 250);
  publish();
}

export async function hostRoom() {
  Object.assign(session, { status: 'connecting', error: '', isHost: true });
  onChange();
  try {
    room = createRoom(await findFreeCode());
  } catch {
    fail('مش عارفين نعمل قعدة دلوقتي. اتأكد من النت وجرب تاني.');
    return;
  }
  session.code = room.code;
  addPlayer(room, profile);
  runHost();
}

// ---------- الباقيين ----------

export function enterRoom(code) {
  Object.assign(session, { status: 'connecting', error: '', isHost: false, code });
  remember();
  let lastBeat = Date.now();
  link = connect(code, profile.key, {
    onView(view) {
      lastBeat = Date.now();
      showView(view);
    },
    onAlive() {
      lastBeat = Date.now();
      if (session.view) setStatus('ready');
    },
    onGone: () => fail(session.view ? 'اللي عامل القعدة قفلها.' : 'مفيش قعدة بالكود ده. اتأكد من الرقم.'),
    onStatus(connected) {
      if (!connected && session.view) setStatus('lost');
    },
  });
  link.send({ type: 'join', id: profile.id, name: profile.name, avatar: profile.avatar });
  clock = setInterval(() => {
    if (Date.now() - lastBeat < OFFLINE_AFTER) return;
    if (session.view) setStatus('lost');
    else fail('القعدة مش بترد. اتأكد من الرقم والنت وجرب تاني.');
  }, 1000);
  onChange();
}

// ---------- مشترك ----------

export function send(type, data = {}) {
  const action = { type, ...data };
  if (type === 'steal') action.reaction = Date.now() - shownAt;
  if (!session.isHost) link?.send(action);
  else if (applyAction(room, 0, action, Date.now(), state.usedQuestions)) publish();
}

function disconnect() {
  clearInterval(clock);
  link?.close();
  link = null;
  room = null;
  deadline = 0;
  lastAlive = {};
  setRoomPlayers(null);
  Object.assign(session, {
    showSettings: false,
    showTeams: false,
    held: -1,
    status: 'entry',
    view: null,
    me: -1,
    code: '',
    isHost: false,
    draft: '',
    category: '',
    passing: false,
  });
  remember();
}

function fail(message) {
  const { code } = session;
  disconnect();
  Object.assign(session, { error: message, code });
  onChange();
}

// خرج من غير ما يرجع لها. لو هو اللي عاملها تتقفل عند الباقي
export function closeSavedRoom() {
  if (saved.isHost) deleteRoom(saved.code);
  leaveRoom();
}

export const sendSettings = (changes) => send('settings', { ...session.view.settings, ...changes });

export function leaveRoom() {
  disconnect();
  session.error = '';
}

// بعد تحديث الصفحة نرجع لنفس الروم. بترجع false لو مفيش روم نرجع لها
// invited: كود من لينك دعوة. لو لروم تانية، الدعوة أهم
export function resumeRoom(invited) {
  if (!saved.code || (invited && invited !== saved.code)) return false;
  if (!saved.isHost) {
    enterRoom(saved.code);
    return true;
  }
  if (!saved.room) return false;
  room = saved.room;
  // روم محفوظة من قبل ما الإعدادات دي تتضاف
  room.settings = { ...createRoom('').settings, ...room.settings };
  room.lastInTeam ??= {};
  for (const p of room.players) {
    p.usedCategories ??= [];
    p.quota ??= room.settings.questionsPerPlayer;
    p.team ??= NO_TEAM;
  }
  Object.assign(session, { code: room.code, isHost: true, status: 'connecting' });
  runHost();
  return true;
}

// الشاشة ما تنامش طول ما الروم شغالة. لو صاحب الروم موبايله نام اللعبة بتقف عند الكل
async function keepAwake() {
  try {
    if (session.status !== 'entry' && document.visibilityState === 'visible')
      await navigator.wakeLock?.request('screen');
  } catch {
    // مش كل المتصفحات بتسمح
  }
}
export function watchVisibility() {
  document.addEventListener('visibilitychange', keepAwake);
  document.addEventListener('click', keepAwake, { passive: true });
}
