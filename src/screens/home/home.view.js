import { state } from '../../core/state.js';
import { roomAvailable } from '../../room/room.service.js';
import { icon } from '../../services/icons.service.js';
import { face, presetAvatar } from '../../shared/avatars.js';
import { roundButton } from '../../shared/components.js';

// [رقم الشكل الجاهز، من الشمال، من فوق]
const SEATS = [
  [1, 111, 0],
  [2, 0, 84],
  [0, 222, 84],
  [5, 28, 218],
  [3, 194, 218],
];

const tea = `
  <svg class="tea" viewBox="0 0 120 150" aria-hidden="true">
    <path d="M77 20C76 9 68 4 59 4 49 4 42 11 42 19c0 11 17 11 17 23v3" fill="none" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/>
    <circle cx="59" cy="59" r="5" fill="#fff"/><ellipse cx="60" cy="140" rx="42" ry="8" fill="#fff"/>
    <path d="M33 72h54l-5 27c-1 7 4 11 4 20 0 12-9 19-26 19s-26-7-26-19c0-9 5-13 4-20z" fill="#fff"/>
    <path d="M39 82h42l-4 18c-1 7 4 11 4 19 0 9-7 14-21 14s-21-5-21-14c0-8 5-12 4-19z" fill="#9c3a22"/>
  </svg>`;

const mode = (action, picture, title, note, main) => `
  <button class="mode${main ? ' main' : ''}" data-action="${action}">${icon(`ui/${picture}`)}<span><b>${title}</b><span>${note}</span></span></button>`;

const seat = ([preset, x, y], i) =>
  face(presetAvatar(preset)).replace(
    'class="face"',
    `class="face" style="left:${x}px;top:${y}px;animation-delay:${i * 0.07}s"`,
  );

export const homeView = () => `
  <div class="corner">${roundButton('toggleSound', state.soundOn ? 'sound' : 'mute', state.soundOn ? 'اقفل الصوت' : 'شغّل الصوت')}</div>
  <div class="grow"></div>
  <div class="home-table"><div class="ring"></div>${tea}${SEATS.map(seat).join('')}</div>
  <h1 class="home-title">قعدة حلوة</h1>
  <div class="grow"></div>
  <div class="stack">
    ${mode('openSetup', 'one', 'موبايل واحد', 'واحد بيقرا والباقي بيجاوب', true)}
    ${roomAvailable() ? mode('openRoomScreen', 'many', 'أونلاين', 'كل واحد بيلعب من موبايله') : ''}
  </div>`;
