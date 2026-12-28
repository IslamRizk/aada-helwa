import { LEVELS } from '../../core/config.js';
import { isSpokenAnswer, questionValue } from '../../core/game.js';
import { currentPlayer, questionText, state } from '../../core/state.js';
import { icon } from '../../services/icons.service.js';
import { questionCard } from '../../shared/components.js';
import { escapeHtml, formatPoints } from '../../shared/text.js';

const LETTERS = ['أ', 'ب', 'ج', 'د'];

// سطر فوق السؤال: مخطوف، متلبّس، أو بالضعف
function banner(q) {
  if (!q.via) return q.doubled ? '<div class="note">السؤال ده بالضعف!</div>' : '';
  const owner = escapeHtml(currentPlayer().name);
  const answerer = escapeHtml(state.players[q.answeredBy].name);
  const what = q.via === 'passOn' ? `${owner} لبّس السؤال لـ${answerer}!` : `${answerer} خطف السؤال!`;
  const extra = q.via === 'steal' ? ' ويتحرم من سؤال من أسئلته' : '';
  const penalty = formatPoints(LEVELS[q.level].otherPenalty);
  return `<div class="note">${what} الصح يكسب ${formatPoints(questionValue(q))}، والغلط يتخصم ${penalty}${extra}.</div>`;
}

function phoneCall({ call }) {
  if (!(call?.secondsLeft > 0)) return '';
  return `
    <div class="note call">${escapeHtml(currentPlayer().name)} بيكلم ${escapeHtml(call.name)}. فاضل <strong id="call-left">${call.secondsLeft}</strong> ثانية<button data-action="endCall">خلصنا المكالمة</button></div>`;
}

const choices = (q, answers) => `
  <div class="op">${q.order
    .map((choice, i) => {
      const gone = q.hidden.includes(choice) || q.wrongPicks.includes(choice);
      return `<button data-action="pickAnswer" data-choice="${choice}" class="${gone ? 'h' : ''}"><i>${LETTERS[i]}</i><span>${answers[choice]}</span></button>`;
    })
    .join('')}</div>`;

const judgeAnswer = (answer) => `
  <div class="ans"><small>الإجابة، للي ماسك الموبايل بس</small>${answer}</div>
  <div class="row">
    <button class="go yes" data-action="spokenCorrect">جاوب صح</button>
    <button class="go no" data-action="spokenWrong">جاوب غلط</button>
  </div>`;

function chooseHowToAnswer(q) {
  const value = (withoutChoices) => formatPoints(questionValue({ ...q, withoutChoices }) * (q.doubled ? 2 : 1));
  return `
    <div class="row">
      <button class="go" data-action="showAnswer">هيجاوب من غير اختيارات (${value(1)})</button>
      <button class="go alt" data-action="showChoices">وريه الاختيارات (${value(0)})</button>
    </div>`;
}

function answerArea(q, answers) {
  if (!isSpokenAnswer(q)) return choices(q, answers);
  return q.answerShown ? judgeAnswer(answers[0]) : chooseHowToAnswer(q);
}

// عايز تضيف مساعدة؟ سطر هنا، وأيقونة في assets/icons/help، ودالة في question.actions.js
const helps = (q) => [
  { id: 'removeTwo', action: 'removeTwo', label: 'حذف إجابتين', blocked: isSpokenAnswer(q) },
  { id: 'callFriend', action: 'choosePlayerFor', label: 'اتصال بصديق' },
  { id: 'passOn', action: 'choosePlayerFor', label: 'لبّس صاحبك', blocked: state.players.length < 2 || q.doubled },
  { id: 'double', action: 'doublePoints', label: 'الضعف' },
];

function helpButtons(q) {
  if (q.via || q.answerShown) return ''; // المساعدات لصاحب الدور بس
  const { usedHelps } = currentPlayer();
  const buttons = helps(q).map(
    (h) => `
      <button data-action="${h.action}" data-help="${h.id}"${usedHelps[h.id] || h.blocked ? ' disabled' : ''}>${icon(`help/${h.id}`)}${h.label}</button>`,
  );
  return `<div class="hp">${buttons.join('')}</div><p class="mut">كل مساعدة مرة واحدة في اللعبة.</p>`;
}

export function questionView() {
  const q = state.question;
  const [, ...answers] = questionText();
  return banner(q) + phoneCall(q) + questionCard() + answerArea(q, answers) + helpButtons(q);
}
