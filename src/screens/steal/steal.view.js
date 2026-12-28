import { LEVELS } from '../../core/config.js';
import { possibleThieves, questionValue } from '../../core/game.js';
import { state } from '../../core/state.js';
import { avatar, questionCard } from '../../shared/components.js';
import { escapeHtml, formatPoints } from '../../shared/text.js';

function penaltyText(q) {
  const { ownPenalty, otherPenalty } = LEVELS[q.level];
  if (q.via === 'steal') return `اتخصم ${formatPoints(otherPenalty)}${q.lostTurn ? ' واتحرم من سؤال' : ''}.`;
  return ownPenalty ? `اتخصم ${formatPoints(ownPenalty)}.` : 'مفيش خصم.';
}

export function stealView() {
  const q = state.question;
  const [first, ...rest] = possibleThieves();
  const thief = state.players[first];
  const answerer = escapeHtml(state.players[q.answeredBy].name);
  const waiting = rest.map((i) => state.players[i]).map((p) => `<b>${avatar(p)}${escapeHtml(p.name)}</b>`);
  return `
    <div class="res"><h2>${q.reason === 'time' ? 'الوقت خلص!' : `غلط يا ${answerer}!`}</h2><p>${penaltyText(q)}</p></div>
    ${questionCard({ small: true })}
    <div class="ask">${avatar(thief)}<div>
      <small>${q.askedToSteal.length ? 'الدور بقى على' : 'أولوية الخطف عند'}</small>
      <h2>${escapeHtml(thief.name)}</h2>
      <p>عايز تخطف السؤال؟</p>
    </div></div>
    <p class="mut">الصح يكسب ${formatPoints(questionValue({ level: q.level }))}. الغلط يتخصم ${formatPoints(LEVELS[q.level].otherPenalty)} ويتحرم من سؤال من أسئلته.</p>
    <div class="two">
      <button class="go yes" data-action="steal" data-player="${first}">أيوه، هيخطف</button>
      <button class="go alt" data-action="refuseSteal" data-player="${first}">لا، ${rest.length ? 'اللي بعده' : 'مش عايز'}</button>
    </div>
    ${rest.length ? `<div class="nx"><span>بعده بالترتيب:</span>${waiting.join('')}</div>` : ''}
    <button data-action="nobodySteals">محدش، ورّينا الإجابة</button>`;
}
