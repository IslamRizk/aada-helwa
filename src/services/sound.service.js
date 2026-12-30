// أصوات اللعبة متولدة بالكود، من غير ملفات
import { state } from '../core/state.js';

let audio;

function tone(frequency, delay, duration, { type = 'triangle', volume = 0.22, slideTo } = {}) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

const SOUNDS = {
  right() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, i === 3 ? 0.5 : 0.2));
  },
  wrong() {
    tone(233, 0, 0.28, { type: 'sawtooth', volume: 0.13 });
    tone(175, 0.26, 0.6, { type: 'sawtooth', volume: 0.13, slideTo: 110 });
  },
  win() {
    const notes = [523, 523, 523, 698, 880, 784, 880, 1047];
    const times = [0, 0.14, 0.28, 0.42, 0.62, 0.82, 0.96, 1.1];
    notes.forEach((f, i) => tone(f, times[i], i === 7 ? 0.9 : 0.22));
  },
  // آخر 5 ثواني، تكة كل ثانية، وبعدها الوقت خلص
  tick() {
    tone(1180, 0, 0.09, { type: 'square', volume: 0.14 });
  },
  timeUp() {
    [0, 0.22].forEach((at) => tone(330, at, 0.16, { type: 'square', volume: 0.16 }));
    tone(196, 0.44, 0.8, { type: 'square', volume: 0.16 });
  },
  // صفارة إنذار: السؤال اتلبّس لك
  danger() {
    for (let i = 0; i < 3; i++) {
      tone(620, i * 0.5, 0.27, { type: 'square', volume: 0.16, slideTo: 980 });
      tone(980, i * 0.5 + 0.25, 0.27, { type: 'square', volume: 0.16, slideTo: 620 });
    }
  },
  // حد خرج من اللعبة
  away() {
    tone(700, 0, 0.14, { type: 'square', volume: 0.12 });
    tone(470, 0.16, 0.3, { type: 'square', volume: 0.12 });
  },
  message() {
    tone(880, 0, 0.1, { type: 'sine', volume: 0.14 });
    tone(1320, 0.09, 0.14, { type: 'sine', volume: 0.14 });
  },
  // دورك جه
  turn() {
    [784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.16, i === 3 ? 0.5 : 0.15, { volume: 0.3 }));
  },
  help() {
    tone(440, 0, 0.25, { type: 'sine', volume: 0.2, slideTo: 880 });
  },
};

const VIBRATION = {
  right: 40,
  wrong: [60, 50, 60],
  win: [40, 60, 40, 60, 120],
  help: 30,
  danger: [400, 100, 400, 100, 600],
  tick: 40,
  message: 25,
  away: [80, 60, 80],
  turn: [350, 120, 350],
  timeUp: [120, 60, 120, 60, 400],
};

// المتصفح بيمنع الصوت والاهتزاز لحد أول دوسة في الصفحة. اللي داخل من لينك ممكن ما يكونش داس على حاجة
export const isSilent = () => Boolean(state.soundOn) && globalThis.navigator?.userActivation?.hasBeenActive === false;
export function wakeSound() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch {
    // مفيش صوت على الجهاز ده
  }
}

// للي محتاج يقيس صوت: voice.service.js
export const audioContext = () => audio;

// الصوت والاهتزاز مع بعض، والزرار بيقفل الاتنين
export function playSound(name) {
  if (!state.soundOn) return;
  globalThis.navigator?.vibrate?.(VIBRATION[name]);
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    SOUNDS[name]();
  } catch {
    // مفيش صوت على الجهاز ده: اللعبة تكمل عادي
  }
}
