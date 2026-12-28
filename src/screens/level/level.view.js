import { IMPOSSIBLE_LEVEL, LEVELS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { getCategory } from '../../questions/index.js';
import { bar } from '../../shared/components.js';
import { formatPoints, signed } from '../../shared/text.js';

// بتتعرض في الأونلاين برضه. choicePoints: النقط لو طلب اختيارات، لكل مستوى
export const levelButtons = (action, choicePoints) => `
  <div class="levels">${LEVELS.slice(0, IMPOSSIBLE_LEVEL)
    .map(({ name, points, ownPenalty }, i) => {
      const reduced = choicePoints[i] === points ? '' : `، وبالاختيارات ${choicePoints[i]}`;
      const wrong = ownPenalty ? `الغلط ب${formatPoints(ownPenalty)}` : 'الغلط من غير خصم';
      return `<button data-action="${action}" data-level="${i}"><span><b>${name}</b>${wrong}${reduced}</span><b dir="ltr">${signed(points)}</b></button>`;
    })
    .join('')}</div>`;

export const levelView = () => `
  ${bar(getCategory(state.chosenCategory).name, { menu: true })}
  ${levelButtons(
    'chooseLevel',
    LEVELS.map((l) => l.choicePoints),
  )}`;
