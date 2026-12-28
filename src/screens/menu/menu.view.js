import { canChangeQuestion } from '../../core/game.js';
import { baseScreen } from '../../core/navigation.js';
import { currentPlayer, state } from '../../core/state.js';
import { icon } from '../../services/icons.service.js';
import { canSpeak } from '../../services/speech.service.js';
import { avatar, button } from '../../shared/components.js';
import { escapeHtml } from '../../shared/text.js';

const item = (action, picture, label, { note = '', style = '' } = {}) =>
  `<button class="${style}" data-action="${action}">${icon(`ui/${picture}`)}${label}${note ? `<small>${note}</small>` : ''}</button>`;

const onOff = (on) => (on ? 'شغال' : 'مقفول');

export function menuView() {
  const player = currentPlayer();
  const canChange = baseScreen() === 'question' && canChangeQuestion();
  const started = state.players.some((p) => p.history.length);
  return `
    <div class="menu-top">${avatar(player)}<h1>اللعبة واقفة عند ${escapeHtml(player.name)}</h1></div>
    <div class="sheet">
      ${canChange ? item('changeQuestion', 'back', 'ارجع اختار سؤال تاني') : ''}
      ${item('openScoreboard', 'chart', 'النتايج')}
      ${item('openPenalty', 'minus', 'خصم من لاعب')}
      ${item('toggleSound', state.soundOn ? 'sound' : 'mute', 'صوت اللعبة', { note: onOff(state.soundOn) })}
      ${canSpeak() ? item('toggleReading', 'speak', 'قراية السؤال', { note: onOff(state.readAloud) }) : ''}
      ${item('restart', 'restart', 'دور جديد بنفس الأسامي')}
      ${item('newGame', 'plus', 'لعبة جديدة')}
      ${started ? item('finishGame', 'flag', 'خلّصوا دلوقتي', { style: 'end' }) : ''}
      <div class="grow"></div>
      ${button('closeMenu', 'كمّل اللعب')}
    </div>`;
}
