import { nextPlayerIndex } from '../../core/game.js';
import { questionText, state } from '../../core/state.js';
import { avatar, button } from '../../shared/components.js';
import { escapeHtml, signed } from '../../shared/text.js';

function nextLabel() {
  const next = nextPlayerIndex();
  if (next < 0) return 'شوفوا مين كسب';
  return next === state.turn ? 'السؤال اللي بعده' : `الدور على ${escapeHtml(state.players[next].name)}`;
}

// بتتعرض في الأونلاين برضه. extra: سطر زيادة تحت الإجابة. total: بدل مجموع اللاعب، للفرق
export function outcome({ player, question: q, text, answer, extra = '', total }) {
  const details = [
    escapeHtml(player.name),
    q.via === 'steal' && (q.correct ? 'خطف ناجح' : 'خطف وغلط'),
    q.reason === 'time' && 'الوقت خلص',
    q.lostTurn && 'ضاع منه سؤال',
    total ?? `المجموع <span dir="ltr">${player.score}</span>`,
  ];
  return `
    <div class="outcome">
      ${avatar(player)}
      <h1>${q.comment}</h1>
      <b dir="ltr">${signed(q.points)}</b>
      <p>${details.filter(Boolean).join('، ')}</p>
    </div>
    <div class="answer"><p>${text}</p><b>${answer}</b>${extra}</div>`;
}

export function resultView() {
  const q = state.question;
  const [text, answer] = questionText();
  return `
    ${outcome({ player: state.players[q.answeredBy], question: q, text, answer })}
    ${button('nextTurn', nextLabel())}`;
}
