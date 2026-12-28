// أجزاء HTML بتستخدمها أكتر من شاشة
import { LEVELS } from '../core/config.js';
import { questionValue } from '../core/game.js';
import { canGoBack } from '../core/navigation.js';
import { questionText, state } from '../core/state.js';
import { leaders, ranking, titleOf } from '../core/stats.js';
import { getCategory } from '../questions/index.js';
import { icon } from '../services/icons.service.js';
import { canSpeak } from '../services/speech.service.js';
import { face } from './avatars.js';
import { escapeHtml, formatPoints } from './text.js';

export const avatar = (player) => face(player.avatar);

// style: plain أو dark أو ok أو bad أو warn، ومعاها small لو أصغر. من غيرها الزرار الأساسي
export const button = (action, label, { data = '', style = '', disabled = false } = {}) =>
  `<button class="btn ${style}" data-action="${action}" ${data}${disabled ? ' disabled' : ''}>${label}</button>`;

export const roundButton = (action, name, label) =>
  `<button class="round" data-action="${action}" aria-label="${label}">${icon(`ui/${name}`)}</button>`;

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
        `<div class="${i === active ? 'on' : ''}${p.online === false ? ' off' : ''}${first[i] ? ' first' : ''}">${first[i] ? crown() : ''}${avatar(p)}${p.away ? '<u class="away">بره</u>' : ''}<span>${escapeHtml(p.name)}</span><b dir="ltr">${p.score}</b></div>`,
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
  const levelName = name.group === 'impossible' ? '' : ` ${LEVELS[level].name}`;
  return `
    <section class="qcard${mini ? ' mini' : ''}">
      <header><span>${name.name}${mini ? '' : `،${levelName} بـ${formatPoints(points)}`}</span>${extra}</header>
      <h2 class="${mini ? '' : textSize(text)}">${text}</h2>
    </section>`;
};

function timer(q) {
  return `
    <button class="clock${q.paused ? ' paused' : ''}" data-action="toggleTimer" aria-label="${q.paused ? 'كمّل الوقت' : 'وقّف الوقت'}">
      ${icon(q.paused ? 'ui/play' : 'ui/pause')}<time id="time-left">${q.timeLeft}</time>
    </button>`;
}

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
