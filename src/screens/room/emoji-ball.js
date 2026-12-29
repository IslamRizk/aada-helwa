// زرار الإيموجي العايم: دوسة تفتح الإيموجي، وينفع يتسحب لأي مكان. بره #screen عشان ما يتأثرش بالرسم
import { FIRST_EMOJI, REACTIONS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { session } from '../../room/room.service.js';

const START_AFTER = 8; // أقل من كده تبقى دوسة
const SIZE = 54;
const EDGE = 10;

let ball = null;
let drag = null;
let place = null; // { x, y } بعد السحب

// اللي عليه السؤال أو بيختار ما يظهرش له، عشان ما يغطيش على الأزرار
function wanted() {
  const { view, me, showMenu, showChat, showSettings, showTeams, showTopics, status } = session;
  if (
    state.screen !== 'room' ||
    status === 'entry' ||
    !view ||
    me < 0 ||
    showMenu ||
    showChat ||
    showSettings ||
    showTeams ||
    showTopics
  )
    return false;
  if (view.phase === 'choosing') return view.turn !== me;
  if (view.phase === 'question') return view.question.answeredBy !== me;
  return view.phase !== 'lobby';
}

const clamp = (n, max) => Math.min(Math.max(n, EDGE), max - SIZE - EDGE);

function put() {
  if (!place) return;
  place = { x: clamp(place.x, innerWidth), y: clamp(place.y, innerHeight) };
  Object.assign(ball.style, { left: `${place.x}px`, top: `${place.y}px`, bottom: 'auto' });
}

// لحد ما يتسحب: جنب كلام ردود الفعل، والمكان ده فاضي له في room.css
function rest() {
  if (place) return;
  const row = document.querySelector('.reactions')?.getBoundingClientRect();
  Object.assign(
    ball.style,
    row ? { top: `${row.top + (row.height - SIZE) / 2}px`, bottom: 'auto' } : { top: '', bottom: '' },
  );
}

function toggle(open) {
  const box = ball.getBoundingClientRect();
  ball.classList.toggle('open', open);
  // القايمة تفتح ناحية نص الشاشة
  ball.classList.toggle('from-right', box.left > innerWidth / 2);
  ball.classList.toggle('from-top', box.top < innerHeight / 2);
  ball.firstElementChild.setAttribute('aria-expanded', open);
}
const isOpen = () => ball.classList.contains('open');

function create() {
  ball = document.createElement('div');
  ball.className = 'ball';
  const emojis = REACTIONS.slice(FIRST_EMOJI).map(
    (emoji, i) => `<button data-action="roomReact" data-kind="${FIRST_EMOJI + i}">${emoji}</button>`,
  );
  ball.innerHTML = `<button class="knob" aria-label="ابعت إيموجي" aria-expanded="false">😂</button><div>${emojis.join('')}</div>`;
  const knob = ball.firstElementChild;
  knob.addEventListener('pointerdown', (event) => {
    const box = ball.getBoundingClientRect();
    drag = { x: event.clientX, y: event.clientY, left: box.left, top: box.top, moved: false };
    knob.setPointerCapture(event.pointerId);
  });
  knob.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) < START_AFTER) return;
    if (!drag.moved) toggle(false);
    drag.moved = true;
    place = { x: drag.left + dx, y: drag.top + dy };
    put();
  });
  // بيلزق في أقرب حرف، عشان ما يقفش فوق «اخطف»
  knob.addEventListener('pointerup', () => {
    if (!drag?.moved) return;
    place.x = place.x + SIZE / 2 > innerWidth / 2 ? innerWidth : 0;
    put();
  });
  knob.addEventListener('pointercancel', () => (drag = null));
  knob.addEventListener('click', () => {
    if (!drag?.moved) toggle(!isOpen());
    drag = null;
  });
  document.addEventListener('pointerdown', (event) => {
    if (isOpen() && !ball.contains(event.target)) toggle(false);
  });
  window.addEventListener('resize', put);
  document.body.append(ball);
}

// بتتنادى كل ربع ثانية
export function syncEmojiBall() {
  const show = wanted();
  if (!ball && !show) return;
  if (!ball) create();
  if (show) rest();
  if (ball.hidden === !show) return;
  if (!show) toggle(false);
  ball.hidden = !show;
}
