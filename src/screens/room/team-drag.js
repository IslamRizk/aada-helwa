// سحب وش اللاعب وحطه في فرقة. شغال باللمس والماوس
import { send, session } from '../../room/room.service.js';

const START_AFTER = 8; // أقل من كده تبقى دوسة عادية

let drag = null; // { who, x, y, ghost }

const teamUnder = (x, y) => document.elementFromPoint(x, y)?.closest('[data-team]');

function highlight(target) {
  for (const el of document.querySelectorAll('.over')) if (el !== target) el.classList.remove('over');
  target?.classList.add('over');
}

function start(event) {
  const source = event.target.closest?.('[data-drag]');
  if (!source || !event.isPrimary || event.button) return;
  drag = { who: Number(source.dataset.drag), x: event.clientX, y: event.clientY, source, ghost: null };
}

function move(event) {
  if (!drag || !event.isPrimary) return;
  const { clientX, clientY } = event;
  if (!drag.ghost) {
    if (Math.hypot(clientX - drag.x, clientY - drag.y) < START_AFTER) return;
    drag.ghost = drag.source.querySelector('.face').cloneNode(true);
    drag.ghost.classList.add('ghost');
    document.body.append(drag.ghost);
  }
  drag.ghost.style.transform = `translate(${clientX}px, ${clientY}px) translate(-50%, -60%)`;
  highlight(teamUnder(clientX, clientY));
}

function end(event) {
  if (!drag || !event.isPrimary) return;
  const { ghost, who } = drag;
  drag = null;
  highlight(null);
  if (!ghost) return;
  ghost.remove();
  // الدوسة اللي بتيجي بعد السحب مش مقصودة
  const swallow = (click) => click.stopPropagation();
  document.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', swallow, { capture: true }), 50);
  if (event.type === 'pointercancel') return;
  const team = teamUnder(event.clientX, event.clientY)?.dataset.team;
  if (team === undefined) return;
  session.held = -1;
  send('assign', { who, team: Number(team) });
}

export function watchTeamDrag() {
  document.addEventListener('pointerdown', start);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
}
