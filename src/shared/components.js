// أجزاء HTML بتستخدمها أكتر من شاشة
import { LAST_SECONDS, LEVELS } from '../core/config.js';
import { questionValue } from '../core/game.js';
import { canGoBack } from '../core/navigation.js';
import { questionText, state } from '../core/state.js';
import { leaders, ranking, titleOf } from '../core/stats.js';
import { getCategory } from '../questions/index.js';
import { icon } from '../services/icons.service.js';
import { canSpeak } from '../services/speech.service.js';
import { face } from './avatars.js';
import { escapeHtml, formatPoints } from './text.js';

export const avatar = (player) => face(player.avatar, player.id);
// مايكه مفتوح
export const micBadge = (player) =>
  player.mic ? `<em class="mic-badge" role="img" aria-label="المايك مفتوح">${icon('ui/mic')}</em>` : '';

// style: plain أو dark أو ok أو bad أو warn، ومعاها small لو أصغر. من غيرها الزرار الأساسي
export const button = (action, label, { data = '', style = '', disabled = false } = {}) =>
  `<button class="btn ${style}" data-action="${action}" ${data}${disabled ? ' disabled' : ''}>${label}</button>`;

export const roundButton = (action, name, label) =>
  `<button class="round" data-action="${action}" aria-label="${label}">${icon(`ui/${name}`)}</button>`;

// السهم اللي في آخر الزرار
export const go = () => icon('ui/go').replace('<svg', '<svg class="end"');
// أيقونة في مربع ملون. اللون من --badge
export const badge = (picture) => `<span class="badge">${picture}</span>`;
export const rays = `
  <svg class="rays" viewBox="0 0 74 30" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" aria-hidden="true"><path d="M6 12l10 14M28 3l4 18M48 3l-4 18M69 12L59 26"/></svg>`;

// اللوجو: فقاعتين كلام. bubble: لون الكبيرة، mark: لون علامة الاستفهام
export const logo = (className = 'logo', bubble = '#00704f', mark = '#fbf6ec') => `
  <svg class="${className}" viewBox="0 0 200 150" aria-hidden="true">
    <path d="M130 34c36 0 62 22 62 52 0 14-5 26-14 35l5 23-27-9c-8 3-17 4-26 4-36 0-62-22-62-53s26-52 62-52z" fill="#ff7350"/>
    <path d="M76 6C35 6 6 31 6 65c0 17 7 31 18 41l-6 27 32-11c8 2 17 3 26 3 41 0 70-25 70-60S117 6 76 6z" fill="${bubble}"/>
    ${questionMark('translate(22 8) scale(.205)', mark)}
  </svg>`;
// علامة الاستفهام العربي
export const questionMark = (transform, color) => `
  <g transform="${transform}"><path d="M352 218A98 98 0 1 0 206 304C240 324 256 340 256 366" fill="none" stroke="${color}" stroke-width="66" stroke-linecap="round"/><circle cx="256" cy="466" r="40" fill="${color}"/></g>`;

// العدّاد: دايرة بتفضى. total: الوقت كله. inside: حاجة تحت الرقم
export const ring = (id, left, total, { tag = 'span', attributes = '', className = '', inside = '' } = {}) => {
  const part = total ? Math.round((left / total) * 1000) / 10 : 100;
  return `<${tag} class="clock ${className}${left <= LAST_SECONDS ? ' last' : ''}" data-total="${total}" style="--p:${part}" ${attributes}><time id="${id}">${left}</time>${inside}</${tag}>`;
};

const soundButton = () =>
  roundButton('toggleSound', state.soundOn ? 'sound' : 'mute', state.soundOn ? 'اقفل الصوت' : 'شغّل الصوت');

// أول الشاشة. player: وشه يظهر جنب العنوان. back: الرجوع بيظهر لوحده لو فيه حاجة يرجع لها. menu: زرار القايمة. sound: زرار الصوت
export function bar(title, { note = '', player = null, back = true, menu = false, sound = false, extra = '' } = {}) {
  return `
    <div class="bar">
      ${back && canGoBack() ? roundButton('back', 'back', 'رجوع') : ''}
      ${player ? avatar(player) : ''}
      <div><h1>${title}</h1>${note ? `<p>${note}</p>` : ''}</div>
      ${menu ? roundButton('openMenu', 'menu', 'القايمة') : ''}
      ${sound ? soundButton() : ''}
      ${extra}
    </div>`;
}

// رقم بيعدّ قدامك. الحركة نفسها في render.js
export const countUp = (from, to) => `<span dir="ltr" data-from="${from}" data-to="${to}">${to}</span>`;

// نقط كل اللاعيبة. active: رقم اللي عليه الدور أو بيجاوب
export const crown = () => `<em class="crown" role="img" aria-label="الأول">${icon('ui/crown')}</em>`;

export const strip = (players, active, first = leaders(players.map((p) => p.score))) => `
  <div class="strip">${players
    .map(
      (p, i) =>
        `<div class="${i === active ? 'on' : ''}${p.online === false ? ' off' : ''}${first[i] ? ' first' : ''}">${first[i] ? crown() : ''}${avatar(p)}${micBadge(p)}${p.away ? '<u class="away">بره</u>' : ''}<span>${escapeHtml(p.name)}</span><b dir="ltr">${p.score}</b></div>`,
    )
    .join('')}</div>`;

// شريط النقط ومعاه القايمة، فوق شاشات اللعب على موبايل واحد
export function gameTop() {
  const answering = state.question && ['question', 'result'].includes(state.screen);
  return `
    <div class="top">
      ${strip(state.players, answering ? state.question.answeredBy : state.turn)}
      ${roundButton('openMenu', 'menu', 'القايمة')}
    </div>`;
}

function textSize(html) {
  const { length } = html.replace(/<[^>]+>/g, '');
  if (length > 110) return 'longer';
  return length > 55 ? 'long' : '';
}

// extra: الوقت أو زرار جنب اسم القسم. mini: للشاشات اللي بعد الإجابة
export const card = (text, { category, level, points, extra = '', mini = false }) => {
  const name = getCategory(category);
  const levelName = name.group === 'impossible' ? '' : `${LEVELS[level].name}، `;
  return `
    <section class="qcard${mini ? ' mini' : ''}">
      ${mini ? '' : `<header><div class="about"><span class="pill main">${name.name}</span><span class="pill">${levelName}${formatPoints(points)}</span></div>${extra}</header>`}
      <h2 class="${mini ? '' : textSize(text)}">${text}</h2>
    </section>`;
};

const timer = (q) =>
  ring('time-left', q.timeLeft, state.timeLimit, {
    tag: 'button',
    className: q.paused ? 'paused' : '',
    attributes: `data-action="toggleTimer" aria-label="${q.paused ? 'كمّل الوقت' : 'وقّف الوقت'}"`,
    inside: icon(q.paused ? 'ui/play' : 'ui/pause'),
  });

export function questionCard({ mini = false } = {}) {
  const q = state.question;
  const speak = canSpeak() ? roundButton('speak', 'speak', 'اقرا السؤال بصوت') : '';
  return card(questionText()[0], {
    category: q.category,
    level: q.level,
    points: questionValue(q) * (q.doubled ? 2 : 1),
    extra: mini ? '' : speak + (state.timeLimit ? timer(q) : ''),
    mini,
  });
}

// ترتيب اللاعيبة بالأعمدة. editable: زرار + و − لتعديل النقط
export function scoreBars({ editable = false } = {}) {
  const ranked = ranking();
  const highest = Math.max(1, ranked[0].score);
  const row = (player, i) => {
    const index = state.players.indexOf(player);
    const name = escapeHtml(player.name);
    const edit = `
      <div class="adjust">
        <button data-action="adjustScore" data-player="${index}" data-by="1" aria-label="زوّد نقطة لـ${name}">${icon('ui/plus')}</button>
        <button data-action="adjustScore" data-player="${index}" data-by="-1" aria-label="شيل نقطة من ${name}">${icon('ui/minus')}</button>
      </div>`;
    return `
      <div>
        <b class="place">${i + 1}</b>${avatar(player)}
        <div class="who">${name}<small>${titleOf(player)?.name ?? ''}</small>
          <span class="meter"><i style="width:${(Math.max(0, player.score) / highest) * 100}%"></i></span></div>
        ${editable ? edit : ''}
        <b class="total" dir="ltr">${player.score}</b>
      </div>`;
  };
  return `<div class="scores">${ranked.map(row).join('')}</div>`;
}
