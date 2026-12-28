// خصم بإيد اللي ماسك الموبايل
import { PENALTY_AMOUNTS, PENALTY_REASONS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { avatar, bar } from '../../shared/components.js';
import { escapeHtml, formatPoints } from '../../shared/text.js';

const choosePlayer = () => `
  <div class="people">${state.players
    .map(
      (p, i) =>
        `<button data-action="penaltyPlayer" data-player="${i}">${avatar(p)}${escapeHtml(p.name)}<small dir="ltr">${p.score}</small></button>`,
    )
    .join('')}</div>`;

const chooseAmount = (player) => `
  <div class="doing">${avatar(player)}<div><h2>${escapeHtml(player.name)}</h2><p class="soft">معاه ${formatPoints(player.score)}</p></div>
    <button class="link" data-action="penaltyPlayer" data-player="-1">حد تاني</button></div>
  <h3>السبب، لو حابب</h3>
  <div class="seg">${PENALTY_REASONS.map((r) => `<button data-action="penaltyReason" data-reason="${r}" aria-pressed="${state.penaltyReason === r}">${r}</button>`).join('')}</div>
  <h3>هتخصم كام؟</h3>
  <div class="amounts">${PENALTY_AMOUNTS.map((n) => `<button data-action="applyPenalty" data-amount="${n}" aria-label="اخصم ${formatPoints(n)}" dir="ltr">−${n}</button>`).join('')}</div>`;

function lastPenalty() {
  const last = state.penaltyLog.at(-1);
  const player = last && state.players[last.player];
  if (!player) return '';
  return `
    <div class="note"><span>${escapeHtml(player.name)} اتخصم ${formatPoints(last.amount)}${last.reason ? ` (${last.reason})` : ''}</span><button class="link" data-action="undoPenalty">رجّعها</button></div>`;
}

export function penaltyView() {
  const player = state.players[state.penaltyPlayer];
  return `
    ${bar(player ? 'خصم' : 'هتخصم من مين؟')}
    ${player ? chooseAmount(player) : choosePlayer()}
    ${lastPenalty()}`;
}
