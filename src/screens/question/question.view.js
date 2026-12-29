import { LEVELS } from '../../core/config.js';
import { isSpokenAnswer, questionValue } from '../../core/game.js';
import { currentPlayer, questionText, state } from '../../core/state.js';
import { icon } from '../../services/icons.service.js';
import { button, gameTop, questionCard } from '../../shared/components.js';
import { escapeHtml, signed } from '../../shared/text.js';

// سطر فوق السؤال: مخطوف، متلبّس، أو بالضعف
function banner(q) {
  if (!q.via) return q.doubled ? '<div class="note">السؤال ده بالضعف!</div>' : '';
  const answerer = escapeHtml(state.players[q.answeredBy].name);
  const what = q.via === 'passOn' ? `السؤال اتلبّس لـ${answerer}` : `${answerer} خطف السؤال`;
  return `<div class="note"><span>${what}</span><span>الصح ${signed(questionValue(q))}، الغلط ${signed(-LEVELS[q.level].otherPenalty)}</span></div>`;
}

function phoneCall({ call }) {
  if (!(call?.secondsLeft > 0)) return '';
  return `
    <div class="note"><span>بيكلم ${escapeHtml(call.name)}، فاضل <strong id="call-left">${call.secondsLeft}</strong> ثانية</span><button class="link" data-action="endCall">خلصنا</button></div>`;
}

export const letter = (i) => `<i>${'أبجد'[i]}</i>`;

const choices = (q, answers) => `
  <div class="options">${q.order
    .map((choice, i) => {
      const gone = q.hidden.includes(choice) || q.wrongPicks.includes(choice);
      return gone
        ? `<div class="gone">${letter(i)}<span>${answers[choice]}</span></div>`
        : `<button data-action="pickAnswer" data-choice="${choice}">${letter(i)}<span>${answers[choice]}</span></button>`;
    })
    .join('')}</div>`;

const judgeAnswer = (answer) => `
  <div class="answer"><p>الإجابة، للي ماسك الموبايل بس</p><b>${answer}</b></div>
  <div class="pair">
    ${button('spokenCorrect', 'جاوب صح', { style: 'ok' })}
    ${button('spokenWrong', 'جاوب غلط', { style: 'bad' })}
  </div>`;

function chooseHowToAnswer(q) {
  const value = (withoutChoices) =>
    `<b dir="ltr">${signed(questionValue({ ...q, withoutChoices }) * (q.doubled ? 2 : 1))}</b>`;
  return `
    <div class="stack">
      ${button('showAnswer', `هيجاوب من غير اختيارات ${value(1)}`)}
      ${button('showChoices', `وريه الاختيارات ${value(0)}`, { style: 'plain' })}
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
  return `<div class="helps">${buttons.join('')}</div>`;
}

export function questionView() {
  const q = state.question;
  const [, ...answers] = questionText();
  return gameTop() + banner(q) + phoneCall(q) + questionCard() + answerArea(q, answers) + helpButtons(q);
}
