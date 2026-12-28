import { GROUPS, LEVELS, MAX_IMPOSSIBLE } from '../../core/config.js';
import { availableCategories } from '../../core/game.js';
import { currentPlayer, state } from '../../core/state.js';
import { categoryIcon } from '../../services/icons.service.js';
import { currentPlayerHeader } from '../../shared/components.js';
import { formatPoints } from '../../shared/text.js';

function progress(answered) {
  const step = (i) => (i < answered ? 'd' : i === answered ? 'n' : '');
  const steps = Array.from({ length: state.questionsPerPlayer }, (_, i) => `<i class="${step(i)}"></i>`);
  return `<div class="pg" aria-hidden="true">${steps.join('')}</div>`;
}

function impossibleNote(left) {
  if (left <= 0) return 'خلّصت المرتين بتوعك';
  const { points, ownPenalty } = LEVELS[3];
  return `${formatPoints(points)}، والغلط −${ownPenalty}. فاضل لك ${left === 1 ? 'مرة' : 'مرتين'}`;
}

function categoryButton(category) {
  const impossible = category.group === 'impossible';
  const left = MAX_IMPOSSIBLE - currentPlayer().impossibleCount;
  return `
    <button data-action="chooseCategory" data-category="${category.id}" style="--c:${category.color}"${impossible && left <= 0 ? ' disabled' : ''}>
      ${categoryIcon(category.id)}<span>${category.name}${impossible ? `<small>${impossibleNote(left)}</small>` : ''}</span>
    </button>`;
}

export function categoryView() {
  const { score, answered } = currentPlayer();
  const available = availableCategories();
  const groups = GROUPS.map(({ id, title }) => {
    const list = available.filter((c) => c.group === id);
    return list.length
      ? `<h3 class="gh">${title}</h3><div class="cats">${list.map(categoryButton).join('')}</div>`
      : '';
  });
  return `
    ${currentPlayerHeader(`دورك! معاك ${formatPoints(score)}. السؤال ${answered + 1} من ${state.questionsPerPlayer}.`)}
    ${progress(answered)}
    <h3 style="font-size:25px">عايز تتسأل في إيه؟</h3>
    ${groups.join('')}
    <button data-action="randomCategory">اختارلي أنت</button>`;
}
