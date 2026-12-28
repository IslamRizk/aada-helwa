import { IMPOSSIBLE_LEVEL, LEVELS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { getCategory } from '../../questions/index.js';
import { currentPlayerHeader } from '../../shared/components.js';

const levelButton = (level, i) => `
  <button data-action="chooseLevel" data-level="${i}" style="--c:${level.color}"><span class="big">${level.name}</span><span>${level.hint}</span></button>`;

export const levelView = () => `
  ${currentPlayerHeader(`اخترت: ${getCategory(state.chosenCategory).name}`)}
  <h3 style="font-size:25px">سؤال صعوبته إيه؟</h3>
  <div class="lv">${LEVELS.slice(0, IMPOSSIBLE_LEVEL).map(levelButton).join('')}</div>
  <button data-action="back">غيّر القسم</button>`;
