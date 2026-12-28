import { awardsList, scoreBars, standingsSummary } from '../../shared/components.js';

export const scoreboardView = () => `
  <div><h1 style="font-size:36px">النتايج</h1><p>${standingsSummary()}</p></div>
  ${scoreBars({ editable: true })}
  ${awardsList()}
  <p class="mut">زرار + و − لو حبيتوا تعدلوا نقطة بإيديكم.</p>
  <div class="row">
    <button class="go" data-action="closeScoreboard">ارجع للعبة</button>
    <button data-action="finishGame">خلّصوا اللعبة دلوقتي</button>
  </div>`;
