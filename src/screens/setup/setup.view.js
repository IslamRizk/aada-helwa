import { MAX_PLAYERS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { icon } from '../../services/icons.service.js';
import { avatar, badge, bar, button, go } from '../../shared/components.js';
import { escapeHtml } from '../../shared/text.js';
import { settingsSummary } from '../settings/settings.js';
import { newFaces } from './setup.actions.js';

const row = (player, i) => `
  <div class="player-row row">
    <button data-action="openFace" data-player="${i}" aria-label="غيّر الوش">${avatar(player)}</button>
    <input id="player-${i}" data-name="${i}" maxlength="18" autocomplete="off" enterkeyhint="next" value="${escapeHtml(player.name)}" placeholder="اسم لاعب أو فريق" aria-label="اسم لاعب أو فريق ${i + 1}">
    <button class="remove" data-action="removePlayer" data-player="${i}" aria-label="شيله من اللعبة">${icon('ui/close')}</button>
  </div>`;

function known() {
  const list = newFaces();
  if (!list.length) return '';
  if (!state.showKnown)
    return '<button class="link" data-action="showKnown" style="align-self:flex-start">ضيف حد لعب قبل كده</button>';
  return `
    <h3>لعبوا قبل كده</h3>
    <div class="people">${list.map((p) => `<button data-action="addKnown" data-player="${state.knownPlayers.indexOf(p)}">${avatar(p)}${escapeHtml(p.name)}</button>`).join('')}</div>`;
}

export const setupView = () => `
  ${bar('مين هيلعب؟')}
  <div class="stack">
    ${state.players.map(row).join('')}
    ${state.players.length < MAX_PLAYERS ? `<button class="add-row row" data-action="addPlayer">${badge(icon('ui/plus'))}<span>زوّد لاعب أو فريق</span></button>` : ''}
  </div>
  ${known()}
  <div class="grow"></div>
  ${settingsSummary(state)}
  ${button('startPressed', `كمّل واختار الأقسام${go()}`)}`;
