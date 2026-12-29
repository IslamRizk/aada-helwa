// بتظهر لو اللعبة اتقفلت خالص واتفتحت تاني، وفيه لعبة ما خلصتش
import { state } from '../../core/state.js';
import { savedRoom } from '../../room/room.service.js';
import { avatar, button, logo } from '../../shared/components.js';
import { escapeHtml } from '../../shared/text.js';

const sign = () => logo('resume-logo', '#a9d8b8', '#03382b');

const roomResume = () => `
  <div class="grow"></div>
  ${sign()}
  <h1 class="center" style="font-size:33px">ترجع للقعدة اللي كنت فيها؟</h1>
  <p class="soft center">${savedRoom()?.isHost ? 'إنت اللي عاملها، فلو خرجت هتتقفل عند الكل.' : 'مكانك ونقطك محفوظين.'}</p>
  <div class="grow"></div>
  <div class="stack">${button('resumeGame', 'ارجع للقعدة')}${button('leaveOldGame', 'اخرج منها', { style: 'plain' })}</div>`;

function gameResume() {
  const players = [...state.players].sort((a, b) => b.score - a.score);
  const rows = players.map(
    (p, i) => `<div><b>${i + 1}</b>${avatar(p)}<span>${escapeHtml(p.name)}</span><b dir="ltr">${p.score}</b></div>`,
  );
  return `
    <div class="grow"></div>
    ${sign()}
    <h1 class="center" style="font-size:33px">تكمّل اللعبة اللي فاتت؟</h1>
    <div class="places resume-list">${rows.join('')}</div>
    <div class="grow"></div>
    <div class="stack">${button('resumeGame', 'كمّل اللعبة')}${button('leaveOldGame', 'لعبة جديدة', { style: 'plain' })}</div>`;
}

export const resumeView = () => (state.resumeTo === 'room' ? roomResume() : gameResume());
