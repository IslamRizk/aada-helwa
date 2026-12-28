// خصم المذيع بإيده
import { PENALTY_AMOUNTS, PENALTY_REASONS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { avatar } from '../../shared/components.js';
import { escapeHtml, formatPoints } from '../../shared/text.js';

const choosePlayer = () => `
  <div class="ppl">${state.players
    .map(
      (p, i) =>
        `<button data-action="penaltyPlayer" data-player="${i}">${avatar(p)}${escapeHtml(p.name)}<small dir="ltr">${p.score}</small></button>`,
    )
    .join('')}</div>`;

const chooseAmount = () => `
  <div class="amt">${PENALTY_AMOUNTS.map((n) => `<button data-action="applyPenalty" data-amount="${n}" aria-label="اخصم ${formatPoints(n)}">−${n}</button>`).join('')}</div>
  <div>
    <p class="mut">السبب، لو حابب:</p>
    <div class="row why">${PENALTY_REASONS.map((r) => `<button data-action="penaltyReason" data-reason="${r}" aria-pressed="${state.penaltyReason === r}">${r}</button>`).join('')}</div>
  </div>
  <button data-action="penaltyPlayer" data-player="-1">اختار حد تاني</button>`;

function lastPenalty() {
  const last = state.penaltyLog.at(-1);
  const player = last && state.players[last.player];
  if (!player) return '';
  return `
    <div class="note call">آخر خصم: ${escapeHtml(player.name)} اتخصم ${formatPoints(last.amount)}${last.reason ? ` (${last.reason})` : ''}<button data-action="undoPenalty">رجّعها</button></div>`;
}

export function penaltyView() {
  const player = state.players[state.penaltyPlayer];
  const prompt = player
    ? `هتخصم كام من ${escapeHtml(player.name)}؟ معاه دلوقتي ${formatPoints(player.score)}.`
    : 'هتخصم من مين؟';
  return `
    <div><h1 style="font-size:36px">خصم من المذيع</h1><p>${prompt}</p></div>
    ${player ? chooseAmount() : choosePlayer()}
    ${lastPenalty()}
    <button class="go" data-action="closePenalty">ارجع للعبة</button>`;
}
