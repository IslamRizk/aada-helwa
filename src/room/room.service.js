// بيربط بين الشاشة والتوصيل والقواعد.
// صاحب الروم: بيشغّل القواعد وبيبعت الحالة للكل. الباقيين: بيبعتوا اللي عايزينه وبيعرضوا الحالة
import { ROOM_ENABLED, ROOM_MAX_PLAYERS, ROOM_SECONDS } from '../core/config.js';
import { setRoomPlayers, state } from '../core/state.js';
import { hasPhoto, photoText, receivePhoto } from '../services/photos.service.js';
import { PEOPLE, cleanAvatar, isPhoto, presetAvatar } from '../shared/avatars.js';
import {
  deletePhoto,
  deleteRoom,
  findFreeCode,
  hostSilence,
  joinRoom as connect,
  openRoom,
  readPhoto,
  readView,
  sendPhoto,
} from './firebase.transport.js';
import {
  applyAction,
  backupOf,
  createRoom,
  hashKey,
  joinRoom as addPlayer,
  packView,
  playerByKey,
  publicView,
  setOnline,
  skipTime,
  takeOver,
  tick,
  unpackView,
} from './room-game.js';
import { NO_TEAM } from './teams.js';
import { stopVoice, syncVoice } from './voice.service.js';

const SESSION_KEY = 'aada-room';
const SESSION_EXPIRES = 3 * 60 * 60 * 1000;
const OFFLINE_AFTER = ROOM_SECONDS.offline * 1000; // تلات نبضات فاتوا
const TAKEOVER_AFTER = ROOM_SECONDS.takeover * 1000;
const TAKEOVER_STEP = 8000; // كل واحد يستنى اللي قبله، عشان اتنين ما يمسكوهاش مع بعض
const SLEPT = 5000; // لو العدّاد وقف كل ده، الموبايل كان نايم

export const roomAvailable = () => ROOM_ENABLED;

// اللي الشاشة بترسمه
export const session = {
  status: 'entry', // entry شاشة الدخول، connecting، ready، lost
  error: '',
  hostGone: false, // صاحب القعدة فصل، مش النت بتاعي
  code: '',
  isHost: false,
  view: null, // آخر حالة من صاحب الروم
  me: -1, // رقمي في view.players
  category: '', // القسم اللي بختاره قبل ما أبعت
  passing: false, // بختار حد ألبّسه السؤال
  draft: '', // اللي بكتبه
  showSettings: false, // صاحب القعدة فاتح الإعدادات
  showTeams: false, // أو تقسيم الفرق
  showTopics: false, // أو اختيار الأقسام
  topicsSeen: false,
  startAfterTopics: false,
  group: '', // القسم الرئيسي المفتوح عندي
  showMenu: false, // الكود ومين في القعدة
  showChat: false,
  chatDraft: '',
  seenChat: 0, // آخر رسالة اتقرت
  momentLength: 0, // وقت المرحلة دي كله بالثواني، عشان دايرة العدّاد
  held: -1, // اللاعب اللي داس عليه عشان يحطه في فرقة
};

let room = null; // عند صاحب الروم بس
let link = null;
let clock = null;
let deadline = 0;
let shownAt = 0;
let lastAlive = {}; // بالـid، لأن رقم اللاعب بيتغير لو حد خرج
const sawPlayer = (i) => {
  if (room.players[i]) lastAlive[room.players[i].id] = Date.now();
};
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
  avatar: presetAvatar(Math.floor(Math.random() * PEOPLE)),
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

// ولو هو جوه قعدة، الباقي يشوفوه بشكله الجديد
export function saveProfile() {
  const inRoom = session.view?.players[session.me];
  if (inRoom && !profile.name.trim()) profile.name = inRoom.name;
  remember();
  if (inRoom) send('profile', { name: profile.name, avatar: profile.avatar });
}

// القعدة اللي كان فيها قبل ما اللعبة تتقفل، أو null
export const savedRoom = () => (saved.code && (!saved.isHost || saved.room) ? saved : null);

export const secondsLeft = () => (deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0);

// الدور عليّا في حاجة، فالقايمة تتقفل لوحدها
function needsMe() {
  const { me, view } = session;
  const { phase, turn, question } = view;
  if (phase === 'choosing') return turn === me;
  if (phase === 'question') return question.answeredBy === me;
  return ['steal', 'vote', 'final'].includes(phase);
}

// اللي داخل في النص بيشوف الدايرة مكان ما الباقي شايفينها
const momentSeconds = ({ phase, settings }) =>
  phase === 'question' ? settings.timeLimit : phase === 'choosing' ? settings.chooseTime : 0;

function showView(view) {
  const before = session.view;
  const sameMoment =
    before?.phase === view.phase &&
    before.players[before.turn]?.id === view.players[view.turn]?.id &&
    before.players[before.question?.answeredBy]?.id === view.players[view.question?.answeredBy]?.id;
  if (before && view.players.length < before.players.length) session.held = -1;
  if (!sameMoment) {
    shownAt = Date.now();
    Object.assign(session, { category: '', group: '', passing: false, draft: '', typingSent: false });
  }
  session.view = view;
  session.me = view.players.findIndex((p) => p.id === profile.id);
  if (!sameMoment && needsMe()) session.showMenu = session.showChat = false;
  // السؤال نزل: الكل يتفرج عليه
  if (!sameMoment && view.phase === 'question') session.showChat = false;
  if (!before) session.seenChat = view.chat?.at(-1)?.id ?? 0; // اللي اتكتب قبل ما أدخل
  if (session.showChat) session.seenChat = view.chat?.at(-1)?.id ?? 0;
  sharePhotos(view);
  syncVoice(session.code, profile.id, view.players);
  session.status = 'ready';
  deadline = view.remaining ? Date.now() + view.remaining : 0;
  if (!sameMoment || view.remaining > session.momentLength * 1000)
    session.momentLength = Math.round(Math.max(view.remaining, momentSeconds(view) * 1000) / 1000);
  setRoomPlayers(view.players);
  onChange(before);
  for (const r of view.reactions ?? []) if (before && r.id > lastReaction) onReaction(r);
  lastReaction = view.reactions?.at(-1)?.id ?? 0;
}

// ---------- صور اللاعيبة ----------
// الصورة بتترفع مرة واحدة جنب القعدة، والباقي بيقروها مرة. حالة اللعبة نفسها فيها رقم الصورة بس

const SHARED_KEY = 'aada-photo-shared'; // { code, id } عشان نمسحها حتى لو اللعبة اتقفلت فجأة
const loading = new Set();
let shared = null;
try {
  shared = JSON.parse(localStorage.getItem(SHARED_KEY));
} catch {
  // مفيش حاجة مرفوعة
}

function setShared(value) {
  shared = value;
  try {
    if (value) localStorage.setItem(SHARED_KEY, JSON.stringify(value));
    else localStorage.removeItem(SHARED_KEY);
  } catch {
    // من غير حفظ: الصورة بتتمسح مع القعدة
  }
}
function removeSharedPhoto() {
  if (!shared) return;
  deletePhoto(shared.code, shared.id);
  setShared(null);
}

async function loadPhoto(code, id) {
  if (loading.has(id)) return;
  loading.add(id);
  // صاحبها ممكن يكون لسه بيرفعها
  for (let attempt = 1; attempt <= 8 && session.code === code && !hasPhoto(id); attempt++) {
    const text = await readPhoto(code, id).catch(() => '');
    if (receivePhoto(id, text)) onChange(session.view);
    else await new Promise((resolve) => setTimeout(resolve, attempt * 700));
  }
  loading.delete(id);
}

function sharePhotos(view) {
  const { code, me } = session;
  for (const [i, { avatar }] of view.players.entries()) {
    if (!isPhoto(avatar)) continue;
    const id = avatar.slice(1);
    if (i !== me) {
      if (!hasPhoto(id)) loadPhoto(code, id);
    } else if ((shared?.code !== code || shared.id !== id) && hasPhoto(id)) {
      removeSharedPhoto();
      setShared({ code, id });
      sendPhoto(code, id, photoText(id)).catch(() => setShared(null)); // تتبعت تاني مع أول تحديث
    }
  }
  if (shared?.code === code && me >= 0 && view.players[me].avatar !== `s${shared.id}`) removeSharedPhoto();
}

function setStatus(status) {
  if (session.status === status || session.status === 'entry') return;
  session.status = status;
  onChange(session.view);
}

// ---------- صاحب الروم ----------

// لو الموبايل كان نايم أو النت قطع، ممكن حد تاني يكون مسك القعدة. فما نبعتش حاجة قبل ما نتأكد
let unsure = false;
let checking = false;
let missed = false; // رسايل وصلت وإحنا بنتأكد، وسايبينها على السيرفر
let recheckUntil = 0;
let nextCheck = 0;

// urgent: الصفحة بتتقفل دلوقتي
function publish({ urgent = false } = {}) {
  const view = publicView(room, Date.now());
  if (!unsure) link.publish({ ...packView(view), backup: backupOf(room) }, { urgent });
  showView(view);
  remember();
}

function openHostLink() {
  missed = false;
  link = openRoom(room.code, {
    onMessage(key, message) {
      if (unsure) {
        missed = true;
        return false;
      }
      const join = message.type === 'join';
      const before = playerByKey(room, key);
      const changed = join
        ? addPlayer(room, { ...message, key }, Date.now())
        : applyAction(room, before, message, Date.now(), state.usedQuestions);
      sawPlayer(playerByKey(room, key));
      if (changed) publish();
    },
    onAlive(key) {
      const i = playerByKey(room, key);
      sawPlayer(i);
      if (!unsure && setOnline(room, i, true, Date.now())) publish();
    },
    onStatus(connected) {
      if (!connected) unsure = true; // هنتأكد لما النت يرجع، وساعتها الحالة ترجع ready
      setStatus(connected && !unsure ? 'ready' : 'lost');
    },
  });
}

async function checkStillHost() {
  checking = true;
  const mine = room;
  try {
    const latest = await readView(mine.code);
    if (room !== mine) return;
    // حد دخلها قبل كده يعني كانت على السيرفر، فلو مش موجودة يبقى اللي مسكها قفلها
    if (!latest && mine.players.length > 1) {
      reset({ remove: true }); // إشارة «لسه موجود» اتبعتت قبل ما نعرف
      remember();
      session.error = 'القعدة اتقفلت.';
      onChange();
      return;
    }
    const newer = latest && latest.epoch > mine.epoch;
    const tie = latest && latest.epoch === mine.epoch && latest.host < mine.host;
    if (newer || tie) {
      stepDown();
      return;
    }
    const wasUnsure = unsure;
    unsure = false;
    if (wasUnsure && missed) {
      link.close({ remove: false });
      openHostLink();
    }
    if (wasUnsure || latest?.host !== mine.host) publish();
  } catch {
    // النت لسه مقطوع: نجرّب تاني بعد شوية
  } finally {
    checking = false;
    nextCheck = Date.now() + 3000;
  }
}

// حد تاني مسك القعدة، فنكمّل كلاعب عادي بنفس النقط
function stepDown() {
  const { code } = room;
  clearInterval(clock);
  link.close({ remove: false });
  room = null;
  Object.assign(session, { showSettings: false, showTeams: false, showTopics: false, held: -1 });
  enterRoom(code);
}

// صاحب القعدة لو فتح اللينك بتاعها، بتفتح صفحة تانية على نفس الموبايل. الجديدة تكمّل والقديمة تقف
let tabs = null;
function claimRoom() {
  tabs ??= globalThis.BroadcastChannel && new BroadcastChannel('aada-room');
  if (!tabs) return;
  tabs.onmessage = ({ data }) => {
    if (room?.code !== data) return;
    reset({ remove: false });
    session.error = 'القعدة اتفتحت في صفحة تانية على موبايلك. كمّل منها.';
    onChange();
  };
  tabs.postMessage(room.code);
}

// الموبايل كان نايم والعدّاد واقف؟ نتأكد إن القعدة لسه عندنا، والوقت اللي فات ما يتحسبش
let lastTick = 0;
function wakeUp() {
  const now = Date.now();
  const gap = now - lastTick;
  lastTick = now;
  if (gap <= SLEPT) return;
  unsure = true;
  skipTime(room, gap);
  room.players.forEach((_, i) => sawPlayer(i));
}

function runHost() {
  claimRoom();
  openHostLink();
  room.players.forEach((_, i) => sawPlayer(i));
  lastTick = Date.now();
  clock = setInterval(() => {
    wakeUp();
    const now = Date.now();
    if ((unsure || now < recheckUntil) && !checking && now >= nextCheck) checkStillHost();
    if (unsure) return;
    let changed = tick(room, now, state.usedQuestions);
    room.players.forEach((p, i) => {
      if (i !== room.host && now - lastAlive[p.id] > OFFLINE_AFTER) changed = setOnline(room, i, false, now) || changed;
    });
    if (changed) publish();
  }, 250);
  publish();
}

export async function hostRoom() {
  Object.assign(session, { status: 'connecting', error: '', isHost: true });
  onChange();
  let code;
  try {
    code = await findFreeCode();
  } catch {
    if (session.status === 'connecting' && session.isHost) fail('مش عارفين نعمل قعدة دلوقتي. اتأكد من النت وجرب تاني.');
    return;
  }
  if (session.status !== 'connecting' || !session.isHost) return; // داس رجوع قبل ما تتعمل
  room = createRoom(code);
  unsure = false;
  recheckUntil = 0;
  session.code = room.code;
  addPlayer(room, profile);
  runHost();
}

// ---------- الباقيين ----------

export function enterRoom(code) {
  Object.assign(session, { status: 'connecting', error: '', isHost: false, hostGone: false, code });
  remember();
  let lastBeat = Date.now();
  let connected = true;
  let trying = false;
  const back = () => {
    lastBeat = Date.now();
    session.hostGone = false;
  };
  const mine = connect(code, profile.key, {
    onView(packed) {
      const view = unpackView(packed);
      if (view.epoch < session.view?.epoch) return; // من صاحب القعدة القديم
      back();
      const wasIn = session.me >= 0;
      showView(view);
      if (session.me < 0 && wasIn) fail('صاحب القعدة خرّجك منها.');
      else if (session.me < 0 && view.players.length >= ROOM_MAX_PLAYERS)
        fail(`القعدة كاملة (${ROOM_MAX_PLAYERS} لاعب).`);
    },
    onAlive() {
      back();
      if (session.view) setStatus('ready');
    },
    onGone: () => fail(session.view ? 'اللي عامل القعدة قفلها.' : 'مفيش قعدة بالكود ده. اتأكد من الرقم.'),
    onStatus(ok) {
      connected = ok;
      if (!ok && session.view) setStatus('lost');
    },
  });
  link = mine;
  link.send({ type: 'join', id: profile.id, name: profile.name, avatar: profile.avatar });

  async function tryTakeOver() {
    trying = true;
    try {
      const silence = await hostSilence(code, profile.key);
      const latest = await readView(code);
      if (link !== mine) return;
      if (silence < TAKEOVER_AFTER || !latest?.backup || latest.epoch !== session.view.epoch) {
        lastBeat = Date.now() - Math.min(silence, TAKEOVER_AFTER - 3000);
        return;
      }
      clearInterval(clock);
      link.close();
      room = takeOver(latest, session.me, Date.now());
      Object.assign(session, { isHost: true, hostGone: false });
      unsure = false;
      recheckUntil = Date.now() + 40000;
      runHost();
    } catch {
      // النت عندي أنا اللي مقطوع
    } finally {
      trying = false;
    }
  }

  clock = setInterval(() => {
    const silence = Date.now() - lastBeat;
    if (silence < OFFLINE_AFTER) return;
    if (!session.view || session.me < 0) {
      fail('القعدة مش بترد. اتأكد من الرقم والنت وجرب تاني.');
      return;
    }
    if (session.hostGone !== connected) {
      session.hostGone = connected;
      session.status = 'ready'; // عشان الرسالة تتغير
    }
    setStatus('lost');
    const { players, host } = session.view;
    const order = players.map((_, i) => i).filter((i) => i !== host && players[i].online);
    const place = order.includes(session.me) ? order.indexOf(session.me) : order.length;
    const visible = document.visibilityState === 'visible';
    if (visible && !trying && session.me >= 0 && silence > TAKEOVER_AFTER + place * TAKEOVER_STEP) tryTakeOver();
  }, 1000);
  onChange();
}

// ---------- مشترك ----------

export function send(type, data = {}) {
  const action = { type, ...data };
  if (type === 'steal') action.reaction = Date.now() - shownAt;
  if (!session.isHost) link?.send(action);
  else if (!unsure && applyAction(room, room.host, action, Date.now(), state.usedQuestions)) publish();
}

function reset({ remove }) {
  stopVoice();
  clearInterval(clock);
  link?.close({ remove });
  unsure = false;
  link = null;
  room = null;
  deadline = 0;
  lastAlive = {};
  setRoomPlayers(null);
  Object.assign(session, {
    showSettings: false,
    showTeams: false,
    showTopics: false,
    topicsSeen: false,
    startAfterTopics: false,
    showMenu: false,
    showChat: false,
    chatDraft: '',
    seenChat: 0,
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
}

// ---------- خرج من اللعبة أو رجع ----------

let leftAt = 0;
function tellAway() {
  if (leftAt || !session.view || session.me < 0) return;
  leftAt = Date.now();
  if (!session.isHost) link?.send({ type: 'away', at: leftAt }, { urgent: true });
  else if (applyAction(room, room.host, { type: 'away', at: leftAt }, leftAt)) publish({ urgent: true });
}
function tellBack() {
  if (!leftAt) return;
  const now = Date.now();
  const action = { type: 'back', at: now, seconds: (now - leftAt) / 1000 };
  leftAt = 0;
  if (!session.view || session.me < 0) return;
  if (!session.isHost) {
    link?.send(action);
    return;
  }
  wakeUp();
  if (applyAction(room, room.host, action, now)) publish();
}

function disconnect() {
  removeSharedPhoto();
  reset({ remove: !unsure });
  remember();
}

function fail(message) {
  const { code } = session;
  disconnect();
  Object.assign(session, { error: message, code });
  onChange();
}

async function closeIfMine({ code, epoch }) {
  try {
    if ((await readView(code))?.epoch === (epoch ?? 0)) deleteRoom(code);
  } catch {
    // النت مقطوع
  }
}

// صورة مرفوعة في قعدة خلصت من غير ما يخرج منها
if (shared && shared.code !== saved.code) removeSharedPhoto();

// خرج من غير ما يرجع لها. لو هو اللي عاملها تتقفل عند الباقي
export function closeSavedRoom() {
  removeSharedPhoto();
  if (saved.isHost) closeIfMine(saved.room);
  leaveRoom();
}

export const sendSettings = (changes) => send('settings', { ...session.view.settings, ...changes });

export function leaveRoom() {
  if (session.view && !session.isHost) send('leave');
  disconnect();
  session.error = '';
}

// بعد تحديث الصفحة نرجع لنفس الروم. بترجع false لو مفيش روم نرجع لها
// invited: كود من لينك دعوة. لو لروم تانية، الدعوة أهم
export function resumeRoom(invited) {
  const latest = readSession(); // ممكن صفحة تانية تكون كمّلت لعب بعد ما دي فتحت
  if (latest.code) saved = latest;
  if (!saved.code || (invited && invited !== saved.code)) return false;
  if (!saved.isHost) {
    enterRoom(saved.code);
    return true;
  }
  if (!saved.room) return false;
  room = saved.room;
  // روم محفوظة من قبل ما الإعدادات دي تتضاف
  room = { ...createRoom(''), ...room, settings: { ...createRoom('').settings, ...room.settings } };
  for (const p of room.players) {
    p.usedCategories ??= [];
    p.quota ??= room.settings.questionsPerPlayer;
    p.team ??= NO_TEAM;
    if (!p.key.startsWith('h')) p.key = hashKey(p.key);
  }
  Object.assign(session, { code: room.code, isHost: true, status: 'connecting' });
  unsure = true; // ممكن حد مسكها وهو قافل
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
  document.addEventListener('visibilitychange', () => {
    keepAwake();
    if (document.visibilityState === 'hidden') tellAway();
    else tellBack();
  });
  window.addEventListener('pagehide', tellAway);
  window.addEventListener('pageshow', tellBack);
  document.addEventListener('click', keepAwake, { passive: true });
}
