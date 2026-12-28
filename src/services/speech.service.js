// قراية السؤال بصوت الجهاز. الآيات ما بتتقريش بصوت آلي
import { isSpokenAnswer } from '../core/game.js';
import { questionText, state } from '../core/state.js';

const hasAyah = (html) => html.includes('class="ay"');

const toSpeech = (html) =>
  html
    .replace(/<span class="ay">.*?<\/span>/g, '، الآية المكتوبة قدامكم، ')
    .replace(/<[^>]+>/g, '')
    .replace(/ﷺ/g, 'صلى الله عليه وسلم')
    .replace(/["«»]/g, '');

export const canSpeak = () => 'speechSynthesis' in window;

export function stopSpeaking() {
  if (canSpeak()) speechSynthesis.cancel();
}

// مصري لو موجود، وإلا أي صوت عربي
function arabicVoice() {
  const voices = speechSynthesis.getVoices();
  return voices.find((v) => /^ar[-_]EG/i.test(v.lang)) || voices.find((v) => /^ar/i.test(v.lang));
}

export function speakQuestion() {
  if (!canSpeak()) return;
  stopSpeaking();
  const q = state.question;
  const [question, ...answers] = questionText();
  let text = toSpeech(question);
  if (state.readAloud === 2 && !isSpokenAnswer(q) && !answers.some(hasAyah)) {
    const visible = q.order.filter((i) => !q.hidden.includes(i) && !q.wrongPicks.includes(i));
    text += ' ، ' + visible.map((i) => toSpeech(answers[i])).join(' ، ');
  }
  const voice = arabicVoice();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice ? voice.lang : 'ar-EG';
  if (voice) utterance.voice = voice;
  utterance.rate = 0.92;
  speechSynthesis.speak(utterance);
}

// بعد ما الشاشة تترسم
export const speakSoon = () => setTimeout(speakQuestion, 60);

// بعض المتصفحات بتحمّل الأصوات بعد أول طلب
export function warmUpVoices() {
  if (canSpeak()) speechSynthesis.getVoices();
}
