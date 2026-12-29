import { state } from '../../core/state.js';
import { bar, button, scoreBars } from '../../shared/components.js';

export const scoreboardView = () => `
  ${bar('النتايج')}
  ${scoreBars({ editable: Boolean(state.editScores) })}
  <div class="grow"></div>
  <div class="pair">
    ${button('toggleEditScores', state.editScores ? 'خلصت تعديل' : 'عدّل النقط', { style: 'plain small' })}
    ${button('openPenalty', 'اخصم من حد', { style: 'plain small' })}
  </div>
  ${button('closeScoreboard', 'ارجع للعبة')}`;
