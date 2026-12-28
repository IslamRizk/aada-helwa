// بتظهر لو اللعبة اتقفلت خالص واتفتحت تاني، وفيه لعبة ما خلصتش
import { state } from '../../core/state.js';
import { savedRoom } from '../../room/room.service.js';
import { avatar, button } from '../../shared/components.js';
import { escapeHtml } from '../../shared/text.js';

const roomResume = () => `
  <div class="grow"></div>
  <h1 style="font-size:32px">ترجع للقعدة اللي كنت فيها؟</h1>
  <p class="soft">${savedRoom()?.isHost ? 'إنت اللي عاملها، فلو خرجت هتتقفل عند الكل.' : 'مكانك ونقطك محفوظين.'}</p>
  <div class="grow"></div>
  <div class="stack">${button('resumeGame', 'ارجع للقعدة')}${button('leaveOldGame', 'اخرج منها', { style: 'dark' })}</div>`;

function gameResume() {
  const players = [...state.players].sort((a, b) => b.score - a.score);
  const rows = players.map(
    (p, i) => `<div><b>${i + 1}</b>${avatar(p)}<span>${escapeHtml(p.name)}</span><b dir="ltr">${p.score}</b></div>`,
  );
  return `
    <div class="grow"></div>
    <h1 style="font-size:32px">تكمّل اللعبة اللي فاتت؟</h1>
    <div class="places resume-list">${rows.join('')}</div>
    <div class="grow"></div>
    <div class="stack">${button('resumeGame', 'كمّل اللعبة')}${button('leaveOldGame', 'لعبة جديدة', { style: 'dark' })}</div>`;
}

export const resumeView = () => (state.resumeTo === 'room' ? roomResume() : gameResume());
