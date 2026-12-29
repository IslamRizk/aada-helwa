import { state } from '../../core/state.js';
import { roomAvailable } from '../../room/room.service.js';
import { icon } from '../../services/icons.service.js';
import { go, logo, questionMark, roundButton } from '../../shared/components.js';

const cards = `
  <svg class="home-cards" viewBox="-18 0 374 206" aria-hidden="true">
    <g transform="rotate(-14 84 130)"><g class="fan"><rect x="34" y="72" width="104" height="122" rx="16" fill="#a9d8b8"/><path d="M58 112h52M58 134h34" stroke="#00704f" stroke-width="8" stroke-linecap="round"/></g></g>
    <g transform="rotate(12 254 130)"><g class="fan"><rect x="200" y="68" width="104" height="122" rx="16" fill="#ff7350"/><path d="M226 108h52M244 130h34" stroke="#ffe0d6" stroke-width="8" stroke-linecap="round"/></g></g>
    <g transform="rotate(-4 170 110)"><rect x="106" y="24" width="126" height="160" rx="20" fill="#03382b"/>${questionMark('translate(94 20) scale(.29)', '#fff')}</g>
    <path d="M34 62l14 12M56 36l8 18M20 92l16 3" fill="none" stroke="#ff7350" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
const hill = `
  <svg class="hill" viewBox="0 0 374 390" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100C70 10 130 100 210 60S320-10 374 20v370H0z" fill="currentColor"/></svg>`;
const underline = `
  <svg viewBox="0 0 190 16" aria-hidden="true"><path d="M4 12Q90-4 186 7" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>`;

const mode = (action, picture, title, note, main) => `
  <button class="mode${main ? ' main' : ''}" data-action="${action}">${icon(`ui/${picture}`)}<span><b>${title}</b><span>${note}</span></span>${go()}</button>`;

// اللوجو والاسم فوق
export const brand = () => `
  <div class="brand">${logo()}<b>قعدة حلوة</b>${roundButton('toggleSound', state.soundOn ? 'sound' : 'mute', state.soundOn ? 'اقفل الصوت' : 'شغّل الصوت')}</div>`;

export const homeView = () => {
  const online = roomAvailable();
  return `
  ${hill}
  ${brand()}
  <div class="grow"></div>
  <h1 class="home-title">مين هيكسب<br>القعدة؟${underline}</h1>
  ${cards}
  <div class="grow"></div>
  <div class="stack">
    ${online ? mode('openRoomScreen', 'many', 'العبوا أونلاين', 'كل واحد من موبايله', true) : ''}
    ${mode('openSetup', 'one', 'موبايل واحد', 'واحد بيقرا والباقي بيجاوب', !online)}
  </div>`;
};
