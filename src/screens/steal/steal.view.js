import { LEVELS } from '../../core/config.js';
import { possibleThieves, questionValue } from '../../core/game.js';
import { state } from '../../core/state.js';
import { icon } from '../../services/icons.service.js';
import { avatar, button, questionCard, roundButton } from '../../shared/components.js';
import { escapeHtml, signed } from '../../shared/text.js';

export function stealView() {
  const q = state.question;
  const [first, ...rest] = possibleThieves();
  const thief = state.players[first];
  const answerer = escapeHtml(state.players[q.answeredBy].name);
  const after = rest.slice(0, 4).map((i) => avatar(state.players[i]));
  return `
    <div class="steal-menu">${roundButton('openMenu', 'menu', 'القايمة')}</div>
    <div class="verdict"><h1>${q.reason === 'time' ? 'الوقت خلص' : `غلط يا ${answerer}`}</h1><b dir="ltr">${signed(q.points)}</b></div>
    ${questionCard({ mini: true })}
    <div class="thief">
      ${avatar(thief)}
      <h2>${escapeHtml(thief.name)}، تخطف السؤال؟</h2>
      <p class="soft">الصح ${signed(questionValue({ level: q.level }))}. الغلط ${signed(-LEVELS[q.level].otherPenalty)} ويضيع سؤال.</p>
    </div>
    <div class="steal-choice">
      ${button('steal', `${icon('ui/bolt')}اخطف`, { data: `data-player="${first}"`, style: 'hot' })}
      ${button('refuseSteal', 'لا', { data: `data-player="${first}"`, style: 'plain' })}
    </div>
    <div class="next-up">
      ${rest.length ? `<span class="soft">بعده</span>${after.join('')}` : ''}
      <button class="link" data-action="nobodySteals">محدش هيخطف</button>
    </div>`;
}
