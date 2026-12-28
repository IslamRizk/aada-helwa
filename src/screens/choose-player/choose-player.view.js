// اختيار اللاعب اللي هنتصل بيه أو نلبّسه السؤال
import { CALL_SECONDS, LEVELS } from '../../core/config.js';
import { questionValue } from '../../core/game.js';
import { state } from '../../core/state.js';
import { face } from '../../shared/avatars.js';
import { avatar } from '../../shared/components.js';
import { escapeHtml, formatPoints } from '../../shared/text.js';

function passOnRules(q) {
  const value = formatPoints(questionValue({ ...q, via: 'passOn' }));
  const penalty = formatPoints(LEVELS[q.level].otherPenalty);
  return `اللي هتختاره لازم يجاوب: الصح يكسب ${value}، والغلط يتخصم منه ${penalty}.`;
}

export function choosePlayerView() {
  const q = state.question;
  const calling = q.helpInProgress === 'callFriend';
  const others = state.players.map((p, i) =>
    i === state.turn
      ? ''
      : `<button data-action="playerChosen" data-player="${i}">${avatar(p)}${escapeHtml(p.name)}</button>`,
  );
  return `
    <h1 style="font-size:34px">${calling ? 'هتتصل بمين؟' : 'هتلبّسها لمين؟'}</h1>
    <p>${calling ? `معاكم ${CALL_SECONDS} ثانية، وفي الآخر إنت اللي بتختار الإجابة.` : passOnRules(q)}</p>
    <div class="ppl">
      ${others.join('')}
      ${calling ? `<button data-action="playerChosen" data-player="-1">${face(6)}حد من بره</button>` : ''}
    </div>
    <button data-action="backToQuestion">ارجع للسؤال</button>`;
}
