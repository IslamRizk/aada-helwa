// توصيل الموبايلات عن طريق Firebase Realtime Database (بالـREST، من غير مكتبات).
// عايز تنقل لسيرفر تاني زي SignalR؟ اعمل ملف فيه نفس الدوال اللي عليها export
//
// شكل الروم في الداتابيز:
//   rooms/<code>/out/view   آخر حالة للعبة، بيكتبها صاحب الروم
//   rooms/<code>/out/beat   صاحب الروم لسه موجود
//   rooms/<code>/in/<key>/msgs   اللي اللاعب بعته، وبيتمسح بعد ما يتنفذ
//   rooms/<code>/in/<key>/beat   اللاعب لسه موجود
//   rooms/<code>/in/voice/msgs/<id>    مين فاتح المايك، وتعريف الموبايلات على بعض (voice.service.js)
//   rooms/<code>/in/photos/msgs/<id>   صورة لاعب، متقسمة حتت. بتفضل لحد ما يخرج أو القعدة تتقفل
import { FIREBASE_DATABASE_URL } from '../core/config.js';

const BEAT_EVERY = 10000;
const ROOM_EXPIRES = 6 * 60 * 60 * 1000;
const REQUEST_TIMEOUT = 6000; // طلب معلّق على نت ضعيف كان بيوقف كل اللي بعده
const NOW = { '.sv': 'timestamp' }; // وقت السيرفر، مش وقت الموبايل

const urlOf = (path) => `${FIREBASE_DATABASE_URL.replace(/\/$/, '')}/rooms/${path}.json`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// urgent: يكمّل حتى لو الصفحة اتقفلت أو الموبايل جمّدها
async function request(method, path, data, { urgent = false } = {}) {
  const body = data === undefined ? undefined : JSON.stringify(data);
  const response = await fetch(urlOf(path), {
    method,
    body,
    keepalive: urgent,
    signal: AbortSignal.timeout?.(REQUEST_TIMEOUT),
  });
  if (!response.ok) throw new Error(`Firebase ${response.status}`);
  return response.json();
}

async function requestWithRetry(method, path, data) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await request(method, path, data);
    } catch (error) {
      if (attempt >= 4) throw error;
      await wait(attempt * 700);
    }
  }
}

// بيسمع أي تغيير في المسار. onChange(parts, data): parts مكان التغيير جوه المسار
function listen(path, onChange, onStatus) {
  const stream = new EventSource(urlOf(path));
  const handle = (event) => {
    const { path: changed, data } = JSON.parse(event.data);
    onStatus(true);
    onChange(changed.split('/').filter(Boolean), data);
  };
  stream.addEventListener('put', handle);
  stream.addEventListener('patch', (event) => {
    const { path: changed, data } = JSON.parse(event.data);
    const base = changed.split('/').filter(Boolean);
    for (const [key, value] of Object.entries(data)) onChange([...base, ...key.split('/')], value);
  });
  stream.onerror = () => onStatus(false); // EventSource بيرجع يوصل لوحده
  return () => stream.close();
}

function startBeating(path, onFail = () => {}) {
  const beat = () => request('PUT', path, NOW).catch(onFail);
  beat();
  const timer = setInterval(beat, BEAT_EVERY);
  return () => clearInterval(timer);
}

export async function findFreeCode() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const beat = await request('GET', `${code}/out/beat`);
    if (!beat || Date.now() - beat > ROOM_EXPIRES) {
      await request('DELETE', code);
      return code;
    }
  }
  throw new Error('no free code');
}

// آخر حالة على السيرفر، أو null لو الروم اتقفلت
export async function readView(code) {
  const view = await request('GET', `${code}/out/view`);
  return view && JSON.parse(view);
}

// بقاله قد إيه صاحب الروم ساكت، بوقت السيرفر مش الموبايل
export async function hostSilence(code, key) {
  await request('PUT', `${code}/in/${key}/beat`, NOW);
  const [now, beat] = await Promise.all([request('GET', `${code}/in/${key}/beat`), request('GET', `${code}/out/beat`)]);
  return now - beat;
}

// الصور. قواعد الداتابيز بتقبل نصوص أقل من 100 حرف بس، فالصورة بتتقسم
const PHOTOS = 'photos';
const PIECE = 98;
const split = (text) => {
  const pieces = { count: Math.ceil(text.length / PIECE) };
  for (let i = 0; i < pieces.count; i++) pieces[`c${i}`] = text.slice(i * PIECE, (i + 1) * PIECE);
  return pieces;
};
const join = (message) => Array.from({ length: message.count }, (_, i) => message[`c${i}`] ?? '').join('');
const photoPath = (code, id) => `${code}/in/${PHOTOS}/msgs/${id}`;
export function sendPhoto(code, id, text) {
  return requestWithRetry('PUT', photoPath(code, id), { type: 'photo', ...split(text) });
}
export async function readPhoto(code, id) {
  const message = await request('GET', photoPath(code, id));
  if (!message || !(message.count <= 400)) return '';
  return join(message);
}
export const deletePhoto = (code, id) => request('DELETE', photoPath(code, id)).catch(() => {});

// الكلام: كل الموبايلات بتسمع نفس المكان، وكل واحد بيمسح اللي مبعوت له
const VOICE = 'voice';
const voicePath = (code, id) => `${code}/in/${VOICE}/msgs/${id}`;
export const sendVoice = (code, id, message, text = '') =>
  requestWithRetry('PUT', voicePath(code, id), text ? { ...message, ...split(text) } : message);
export const deleteVoice = (code, id) => request('DELETE', voicePath(code, id), undefined, { urgent: true }).catch(() => {});
// onEntry(id, { message, text }) أو onEntry(id, null) لو اتمسحت
export function listenVoice(code, onEntry) {
  const done = new Set();
  const receive = (id, message) => {
    if (!message) return onEntry(id, null);
    if (message.type === 'signal') {
      if (done.has(id)) return;
      done.add(id);
    }
    onEntry(id, { message, text: message.count > 0 && message.count <= 400 ? join(message) : '' });
  };
  return listen(
    `${code}/in/${VOICE}/msgs`,
    ([id, field], data) => {
      if (field) return;
      if (id) receive(id, data);
      else for (const [key, message] of Object.entries(data ?? {})) receive(key, message);
    },
    () => {},
  );
}

export const deleteRoom = (code) => request('DELETE', code).catch(() => {});

// موبايل صاحب الروم. onMessage لو رجّعت false الرسالة تفضل على السيرفر
export function openRoom(code, { onMessage, onAlive, onStatus }) {
  const done = new Set();
  const receive = (key, id, message) => {
    if (!message || done.has(id) || onMessage(key, message) === false) return;
    done.add(id);
    request('DELETE', `${code}/in/${key}/msgs/${id}`).catch(() => {});
  };
  const receivePlayer = (key, data) => {
    if (key === PHOTOS || key === VOICE) return;
    if (data?.beat) onAlive(key);
    for (const [id, message] of Object.entries(data?.msgs ?? {})) receive(key, id, message);
  };
  const stopListening = listen(
    `${code}/in`,
    ([key, field, id], data) => {
      if (key === PHOTOS || key === VOICE) return; // كل موبايل بيقراهم لوحده
      if (!key) for (const [k, player] of Object.entries(data ?? {})) receivePlayer(k, player);
      else if (!field) receivePlayer(key, data);
      else if (field === 'beat') data && onAlive(key);
      else if (id) receive(key, id, data);
      else for (const [k, message] of Object.entries(data ?? {})) receive(key, k, message);
    },
    onStatus,
  );
  const stopBeating = startBeating(`${code}/out/beat`, () => onStatus(false));

  // بنبعت آخر حالة بس، وواحدة ورا التانية، عشان القديمة ما توصلش بعد الجديدة
  let waiting = null;
  let sending = false;
  let closed = false;
  async function flush() {
    if (sending) return;
    sending = true;
    for (let failed = 0; waiting && !closed;) {
      const view = waiting;
      waiting = null;
      try {
        await request('PUT', `${code}/out/view`, view);
        failed = 0;
      } catch {
        // نجرّب تاني بالأحدث، مش بالقديمة
        waiting ??= view;
        if (++failed < 4) await wait(failed * 700);
        else {
          waiting = null;
          if (!closed) onStatus(false);
        }
      }
    }
    sending = false;
  }

  return {
    publish(view, { urgent = false } = {}) {
      if (urgent) {
        waiting = null; // دي أحدث
        request('PUT', `${code}/out/view`, JSON.stringify(view), { urgent }).catch(() => {});
        return;
      }
      waiting = JSON.stringify(view);
      flush();
    },
    close({ remove = true } = {}) {
      closed = true; // عشان حالة قديمة ما تتكتبش فوق اللي مسك القعدة بعدنا
      stopListening();
      stopBeating();
      if (remove) deleteRoom(code);
    },
  };
}

// موبايل أي لاعب تاني
export function joinRoom(code, key, { onView, onAlive, onGone, onStatus }) {
  const stopListening = listen(
    `${code}/out`,
    ([field], data) => {
      const { view, beat } = field ? { [field]: data } : (data ?? {});
      if (beat) onAlive();
      if (view) onView(JSON.parse(view));
      if (!field && !data) onGone();
    },
    onStatus,
  );
  const stopBeating = startBeating(`${code}/in/${key}/beat`);
  let queue = Promise.resolve();
  let sent = 0;
  return {
    send(message, { urgent = false } = {}) {
      // رقم ثابت لكل رسالة، فلو اتبعتت مرتين صاحب القعدة ينفذها مرة
      const id = `${Date.now()}-${String(sent++).padStart(6, '0')}`;
      if (urgent) {
        // POST مش محتاج المتصفح يستأذن السيرفر الأول، فبيلحق يتبعت قبل ما الصفحة تتجمّد
        request('POST', `${code}/in/${key}/msgs`, message, { urgent }).catch(() => {});
        return;
      }
      queue = queue
        .then(() => requestWithRetry('PUT', `${code}/in/${key}/msgs/${id}`, message))
        .catch(() => onStatus(false));
    },
    close() {
      stopListening();
      stopBeating();
    },
  };
}
