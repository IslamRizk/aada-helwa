import { nextPlayerIndex } from '../../core/game.js';
import { questionText, state } from '../../core/state.js';
import { questionCard } from '../../shared/components.js';
import { escapeHtml, formatPoints } from '../../shared/text.js';

function headline(q) {
  if (q.correct) return 'صح!';
  return q.reason === 'time' ? 'الوقت خلص!' : 'غلط.';
}

function outcome(q) {
  if (q.correct) return (q.via === 'steal' ? 'خطف السؤال وكسب ' : 'كسب ') + formatPoints(q.points);
  if (q.points < 0) return `اتخصم ${formatPoints(-q.points)}${q.lostTurn ? ' واتحرم من سؤال' : ''}`;
  return 'ما خدش نقط، ومفيش خصم';
}

function nextLabel() {
  const next = nextPlayerIndex();
  if (next < 0) return 'شوفوا مين كسب';
  return next === state.turn ? 'السؤال اللي بعده' : `الدور على ${escapeHtml(state.players[next].name)}`;
}

export function resultView() {
  const q = state.question;
  const [, ...answers] = questionText();
  const player = state.players[q.answeredBy];
  const wrong = q.order.filter((i) => i !== 0 && (i === q.picked || q.wrongPicks.includes(i)));
  return `
    <div class="res${q.correct ? ' k' : ''}">
      <h2>${headline(q)} ${q.comment}</h2>
      <p>${escapeHtml(player.name)} ${outcome(q)}. المجموع: ${formatPoints(player.score)}.</p>
    </div>
    ${questionCard({ small: true })}
    <div class="ans"><small>الإجابة الصح</small>${answers[0]}</div>
    <div class="op">${wrong.map((i) => `<button disabled class="w">${answers[i]}</button>`).join('')}</div>
    <div class="row"><button class="go" data-action="nextTurn">${nextLabel()}</button></div>`;
}
