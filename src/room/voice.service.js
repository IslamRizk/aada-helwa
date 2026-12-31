// الكلام في القعدة. الصوت بيمشي من موبايل لموبايل (WebRTC)، وFirebase بيعرّف الموبايلات على بعض بس.
// أول ما حد يفتح المايك، بيتوصّل بكل اللي في القعدة. والاتصال بيفضل، فالقفل والفتح بعد كده في ساعتها.
// في كل اتنين، صاحب الـid الأصغر هو اللي بيتصل، عشان ما يتصلوش ببعض في نفس اللحظة
import { VOICE } from '../core/config.js';
import { deleteVoice, listenVoice, sendVoice } from './firebase.transport.js';

const randomId = () => crypto.randomUUID().replaceAll('-', '').slice(0, 16);
const audioRules = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };

export const voiceAvailable = () =>
  Boolean(globalThis.RTCPeerConnection && globalThis.navigator?.mediaDevices?.getUserMedia);

export const voice = {
  on: false, // مايكي مفتوح
  asking: false, // المتصفح بيستأذن
  listening: true, // بسمع الباقي
};

let code = '';
let me = '';
let mySession = ''; // بيتغير مع كل فتحة للصفحة، عشان الباقي يعرفوا إن الاتصال القديم مات
let players = [];
let track = null;
let meter = null;
let releaseTimer = null;
let stopListening = null;
let publishing = Promise.resolve();
const mics = new Map(); // id اللاعب ← { on, session }
const peers = new Map(); // id اللاعب ← الاتصال بيه
const failures = new Map(); // id اللاعب ← كام مرة ورا بعض ما وصلناش
const early = new Map(); // الاتصال ← عناوين وصلت قبله
const lastHeard = new Map(); // id اللاعب ← آخر مرة صوته طلع
let onChange = () => {};
let onProblem = () => {};
export function watchVoice(callbacks) {
  ({ onChange, onProblem } = callbacks);
}

// السيرفر الوسيط، لو فيه. لو ما ردش بنكمّل بالاتصال المباشر
let relay = [];
let relayReady = null;
const loadRelay = () =>
  (relayReady ??= !VOICE.turnUrl
    ? Promise.resolve()
    : fetch(VOICE.turnUrl, { signal: AbortSignal.timeout(5000) })
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error('turn'))))
        .then((servers) => {
          relay = Array.isArray(servers) ? servers : [];
        })
        .catch(() => {
          relayReady = null; // نجرّب تاني مع الاتصال الجاي
        }));

const isOnline = (id) => players.some((p) => p.id === id && p.online);
// حالة الاتصال بلاعب: '' لو مش محتاجين اتصال لسه
export function linkOf(id) {
  if (id === me || !isOnline(id)) return '';
  const peer = peers.get(id);
  if (peer?.pc.connectionState === 'connected') return 'on';
  if (!peer && !voice.on && !mics.get(id)?.on) return '';
  return mics.has(id) ? ((failures.get(id) ?? 0) >= VOICE.warnAfter ? 'failed' : 'trying') : 'old';
}
export const isMicOn = (id) => (id === me ? voice.on : isOnline(id) && Boolean(mics.get(id)?.on));

// ---------- الاتصال بلاعب ----------

// جودة أعلى للكلام، وتعويض للي بيضيع في الطريق
export const tuneSpeech = (sdp) => {
  const opus = sdp.match(/a=rtpmap:(\d+) opus\/48000/i)?.[1];
  if (!opus) return sdp;
  return sdp.replace(new RegExp(`(a=fmtp:${opus} )[^\\r\\n]*`), `$1minptime=10;useinbandfec=1;maxaveragebitrate=${VOICE.bitrate}`);
};

const current = (peer) => peers.get(peer.id) === peer;

function drop(id) {
  const peer = peers.get(id);
  if (!peer) return;
  peers.delete(id);
  clearTimeout(peer.timer);
  peer.pc.onicecandidate = peer.pc.onconnectionstatechange = peer.pc.ontrack = null;
  peer.pc.close();
  peer.audio.srcObject = null;
  peer.audio.remove();
}

function countFailure(id) {
  const count = (failures.get(id) ?? 0) + 1;
  failures.set(id, count);
  if (count === VOICE.warnAfter) onProblem('peer', id);
}

function makePeer(id, session, call) {
  drop(id);
  const pc = new RTCPeerConnection({ iceServers: [...VOICE.iceServers, ...relay], bundlePolicy: 'max-bundle' });
  const audio = document.createElement('audio');
  audio.autoplay = true;
  audio.playsInline = true;
  audio.muted = !voice.listening;
  document.body.append(audio);
  const peer = { id, session, call, pc, audio, sender: null, waiting: early.get(call) ?? [], described: false, connected: false, timer: null };
  early.delete(call);
  peers.set(id, peer);

  pc.ontrack = ({ track: remote }) => {
    audio.srcObject = new MediaStream([remote]);
    audio.play().catch(() => {}); // المتصفح مستني دوسة: شوف wakeVoice
  };
  // العناوين اللي اتعرفت بدري بتتبعت جوه الاتصال نفسه، والمتأخرة لوحدها
  pc.onicecandidate = ({ candidate }) => {
    if (candidate && peer.described) signal(peer, 'ice', JSON.stringify(candidate));
  };
  pc.onconnectionstatechange = () => {
    const { connectionState } = pc;
    if (connectionState === 'connected') {
      clearTimeout(peer.timer);
      peer.connected = true;
      failures.delete(id);
      audio.play().catch(() => {});
    } else if (connectionState === 'failed') retry(peer, 0);
    else if (connectionState === 'disconnected') retry(peer, VOICE.dropAfter);
    onChange();
  };
  retry(peer, VOICE.connectWithin);
  return peer;
}

// لو ما وصلش أو قطع: اللي بيتصل يعيد من الأول، وكل مرة يستنى أكتر
function retry(peer, delay) {
  clearTimeout(peer.timer);
  peer.timer = setTimeout(() => {
    if (!current(peer) || peer.pc.connectionState === 'connected') return;
    if (me > peer.id) return; // التاني هو اللي بيتصل
    if (!peer.connected) countFailure(peer.id);
    const wait = Math.min(30000, 1000 * 2 ** (failures.get(peer.id) ?? 0));
    peer.timer = setTimeout(() => {
      if (!current(peer) || peer.pc.connectionState === 'connected') return;
      drop(peer.id);
      connectAll();
    }, wait);
  }, delay);
}

function signal(peer, kind, text) {
  const message = { type: 'signal', kind, from: me, session: mySession, to: peer.id, toSession: peer.session, call: peer.call };
  sendVoice(code, `s-${randomId()}`, message, text).catch(() => {}); // retry بيعيد لو ما وصلش
}

const gathered = (pc) =>
  new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') return resolve();
    const done = () => {
      clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', check);
      resolve();
    };
    const check = () => pc.iceGatheringState === 'complete' && done();
    const timer = setTimeout(done, VOICE.gatherFor);
    pc.addEventListener('icegatheringstatechange', check);
  });

async function describe(peer, kind) {
  const { pc } = peer;
  await pc.setLocalDescription(kind === 'offer' ? await pc.createOffer() : await pc.createAnswer());
  await gathered(pc);
  if (!current(peer)) return;
  peer.described = true;
  signal(peer, kind, tuneSpeech(pc.localDescription.sdp));
}

async function giveMic(peer) {
  if (!peer.sender || peer.sender.track === track) return;
  await peer.sender.replaceTrack(track).catch(() => {});
}

async function call(id, session) {
  const peer = makePeer(id, session, randomId());
  try {
    peer.sender = peer.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
    await giveMic(peer);
    await describe(peer, 'offer');
  } catch {
    if (current(peer)) retry(peer, 0);
  }
}

async function acceptCall({ from, session, call: callId }, sdp) {
  const old = peers.get(from);
  if (old?.call === callId) return;
  if (old && !old.connected) countFailure(from);
  const peer = makePeer(from, session, callId);
  try {
    await peer.pc.setRemoteDescription({ type: 'offer', sdp });
    if (!current(peer)) return;
    const [transceiver] = peer.pc.getTransceivers();
    transceiver.direction = 'sendrecv';
    peer.sender = transceiver.sender;
    await giveMic(peer);
    await flushIce(peer);
    await describe(peer, 'answer');
  } catch {
    if (current(peer)) drop(from); // هيتصل تاني
  }
}

async function flushIce(peer) {
  for (const candidate of peer.waiting.splice(0)) await peer.pc.addIceCandidate(candidate).catch(() => {});
}

async function receiveSignal(message, text) {
  if (!players.some((p) => p.id === message.from)) return;
  if (message.kind === 'offer') return acceptCall(message, text);
  const peer = peers.get(message.from);
  // الرسايل ما بتوصلش بالترتيب دايمًا: العنوان ممكن يسبق الاتصال نفسه، ومن غيره الشبكتين ما بيوصلوش لبعض
  if (message.kind === 'ice' && peer?.call !== message.call) {
    if (early.size > 40) early.clear();
    early.set(message.call, [...(early.get(message.call) ?? []), JSON.parse(text)]);
    return;
  }
  if (!peer || peer.call !== message.call) return;
  if (message.kind === 'answer') {
    if (peer.pc.signalingState !== 'have-local-offer') return;
    await peer.pc.setRemoteDescription({ type: 'answer', sdp: text });
    await flushIce(peer);
  } else if (message.kind === 'ice') {
    const candidate = JSON.parse(text);
    if (peer.pc.remoteDescription) await peer.pc.addIceCandidate(candidate);
    else peer.waiting.push(candidate);
  }
}

// بنتصل لو واحد مننا فاتح المايك. اللي قافلين هما الاتنين مش محتاجين اتصال
function connectAll() {
  if (!code) return;
  for (const { id } of players) {
    const mic = mics.get(id);
    if (id === me || !mic || !isOnline(id)) continue;
    const peer = peers.get(id);
    if (peer && peer.session !== mic.session) drop(id); // فتح الصفحة من جديد
    if (!peers.has(id) && me < id && (voice.on || mic.on)) call(id, mic.session);
  }
}

// ---------- الداخل والخارج ----------

function receive(id, entry) {
  if (id.startsWith('m-')) {
    const who = id.slice(2);
    if (who === me) return;
    if (entry) mics.set(who, { on: entry.message.on === true, session: String(entry.message.session) });
    else mics.delete(who);
    connectAll();
    onChange();
    return;
  }
  if (!entry || entry.message.to !== me) return;
  deleteVoice(code, id);
  if (entry.message.toSession === mySession) receiveSignal(entry.message, entry.text).catch(() => {});
}

// واحدة ورا التانية، وبآخر حالة، عشان «مقفول» ما توصلش قبل «مفتوح»
function publishMic() {
  const mine = mySession;
  publishing = publishing.then(() => {
    if (mine !== mySession) return;
    return sendVoice(code, `m-${me}`, { type: 'mic', on: voice.on, session: mine }).catch(() => {});
  });
}

// بتتنادى مع كل حالة جديدة للقعدة
export function syncVoice(roomCode, myId, roomPlayers) {
  if (!voiceAvailable()) return;
  if (!roomPlayers.some((p) => p.id === myId)) return;
  players = roomPlayers;
  if (code !== roomCode) {
    stopVoice();
    players = roomPlayers;
    code = roomCode;
    me = myId;
    mySession = randomId();
    // الوسيط الأول، عشان أول اتصال يبقى عارفه
    loadRelay().then(() => {
      if (code !== roomCode || stopListening) return;
      stopListening = listenVoice(code, receive);
      publishMic();
    });
  }
  for (const id of [...peers.keys()]) if (!players.some((p) => p.id === id)) drop(id);
  connectAll();
}

export function stopVoice() {
  if (!code) return;
  const [oldCode, oldMe] = [code, me];
  code = mySession = '';
  stopListening?.();
  stopListening = null;
  relayReady = null; // بيانات الوسيط ليها مدة
  for (const id of [...peers.keys()]) drop(id);
  for (const map of [mics, failures, early, lastHeard]) map.clear();
  voice.on = voice.asking = false;
  releaseMic();
  publishing = publishing.then(() => deleteVoice(oldCode, `m-${oldMe}`));
  players = [];
}

// ---------- المايك ----------

function releaseMic() {
  clearTimeout(releaseTimer);
  meter?.source.disconnect();
  meter = null;
  if (!track) return;
  track.onended = null;
  track.stop();
  track = null;
  for (const peer of peers.values()) giveMic(peer);
}

const problemOf = ({ name }) =>
  name === 'NotAllowedError' ? 'denied' : name === 'NotFoundError' ? 'missing' : 'busy';

async function takeMic() {
  const mine = mySession;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: audioRules });
  const [fresh] = stream.getAudioTracks();
  if (mine !== mySession) {
    fresh.stop(); // خرج من القعدة وهو بيستأذن
    return false;
  }
  releaseMic();
  track = fresh;
  // مكالمة أو سماعة اتشالت: نقفله بدل ما يفضل باين إنه مفتوح
  track.onended = () => {
    releaseMic();
    if (voice.on) closeMic();
  };
  await Promise.all([...peers.values()].map(giveMic));
  return true;
}

function closeMic() {
  voice.on = false;
  if (track) track.enabled = false;
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(releaseMic, VOICE.releaseAfter); // عشان لو فتحه تاني على طول
  publishMic();
  onChange();
}

export async function toggleMic(audioContext) {
  if (voice.asking || !code) return;
  if (voice.on) return closeMic();
  if (players.filter((p) => p.id !== me && isMicOn(p.id)).length >= VOICE.maxMics) return onProblem('full');
  clearTimeout(releaseTimer);
  if (!track) {
    voice.asking = true;
    onChange();
    const mine = mySession;
    try {
      if (!(await takeMic())) return;
    } catch (error) {
      if (mine === mySession) onProblem(problemOf(error));
      return;
    } finally {
      if (mine === mySession) {
        voice.asking = false;
        onChange();
      }
    }
  }
  track.enabled = true;
  voice.on = true;
  measureMe(audioContext);
  publishMic();
  connectAll();
  onChange();
}

export function toggleListening() {
  voice.listening = !voice.listening;
  for (const { audio } of peers.values()) audio.muted = !voice.listening;
  onChange();
}

// المتصفح ممكن يمنع صوت الباقي لحد أول دوسة، أو يوقفه لما الموبايل يرجع من مكالمة
export function wakeVoice() {
  for (const { audio } of peers.values()) if (audio.srcObject && audio.paused) audio.play().catch(() => {});
}

// ---------- مين بيتكلم دلوقتي ----------

function measureMe(audioContext) {
  if (meter || !audioContext) return;
  try {
    const source = audioContext.createMediaStreamSource(new MediaStream([track]));
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    meter = { source, analyser, data: new Uint8Array(512) };
  } catch {
    // من غير العلامة عندي بس، والصوت شغال
  }
}

function myLevel() {
  if (!meter || !voice.on) return 0;
  meter.analyser.getByteTimeDomainData(meter.data);
  return Math.max(...meter.data.map((n) => Math.abs(n - 128))) / 128;
}

export function speakers() {
  const now = performance.now();
  if (myLevel() > VOICE.speakingLevel) lastHeard.set(me, now);
  for (const { id, pc } of peers.values()) {
    const [source] = pc.getReceivers()[0]?.getSynchronizationSources?.() ?? [];
    if (source?.audioLevel > VOICE.speakingLevel) lastHeard.set(id, now);
  }
  return new Set([...lastHeard].filter(([id, at]) => now - at < 400 && isMicOn(id)).map(([id]) => id));
}
