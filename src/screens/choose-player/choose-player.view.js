// اختيار اللاعب اللي هنتصل بيه أو نلبّسه السؤال
import { CALL_SECONDS, LEVELS } from '../../core/config.js';
import { questionValue } from '../../core/game.js';
import { state } from '../../core/state.js';
import { face, presetAvatar } from '../../shared/avatars.js';
import { avatar, bar } from '../../shared/components.js';
import { escapeHtml, signed } from '../../shared/text.js';

export function choosePlayerView() {
  const q = state.question;
  const calling = q.helpInProgress === 'callFriend';
  const others = state.players.map((p, i) =>
    i === state.turn
      ? ''
      : `<button data-action="playerChosen" data-player="${i}">${avatar(p)}${escapeHtml(p.name)}</button>`,
  );
  const note = calling
    ? `معاكم ${CALL_SECONDS} ثانية، وفي الآخر إنت اللي بتختار الإجابة.`
    : `الصح ${signed(questionValue({ ...q, via: 'passOn' }))}، والغلط ${signed(-LEVELS[q.level].otherPenalty)} عليه.`;
  return `
    ${bar(calling ? 'هتتصل بمين؟' : 'هتلبّسها لمين؟')}
    <p class="soft">${note}</p>
    <div class="people">
      ${others.join('')}
      ${calling ? `<button data-action="playerChosen" data-player="-1">${face(presetAvatar(4))}حد من بره</button>` : ''}
    </div>`;
}
