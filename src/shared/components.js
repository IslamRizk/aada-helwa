// أجزاء HTML بتستخدمها أكتر من شاشة
import { LEVELS } from '../core/config.js';
import { questionValue } from '../core/game.js';
import { currentPlayer, isTeamMode, questionText, state } from '../core/state.js';
import { awards, bestCategory, placeOf, ranking, titleOf } from '../core/stats.js';
import { getCategory } from '../questions/index.js';
import { categoryIcon, icon } from '../services/icons.service.js';
import { canSpeak } from '../services/speech.service.js';
import { face, teamFace } from './avatars.js';
import { escapeHtml, formatPoints, joinNames } from './text.js';

export const avatar = (player) => (isTeamMode() ? teamFace(player.avatar) : face(player.avatar));

export function currentPlayerHeader(text) {
  const player = currentPlayer();
  return `
    <div class="who">${avatar(player)}<div>
      <h2>${escapeHtml(player.name)}</h2>
      <p>${text}</p>
      ${player.members ? `<p>${escapeHtml(player.members)}</p>` : ''}
    </div></div>`;
}

// شريط نقط كل اللاعيبة فوق الشاشة
export function scoreStrip() {
  if (state.players.length < 2) return '';
  const showsAnswerer = state.question && ['question', 'result'].includes(state.screen);
  const active = showsAnswerer ? state.question.answeredBy : state.turn;
  const items = state.players.map(
    (p, i) => `
      <div class="${i === active ? 'on' : ''}">${avatar(p)}<span>${escapeHtml(p.name)}</span><b dir="ltr">${p.score}</b></div>`,
  );
  return `<div class="sp">${items.join('')}</div>`;
}

function timer(q) {
  return `
    <span class="tk${q.paused ? ' off' : ''}">
      <time id="time-left">${q.timeLeft}</time>
      <button data-action="toggleTimer">${icon(q.paused ? 'ui/play' : 'ui/pause')}${q.paused ? 'كمّل الوقت' : 'وقّف الوقت'}</button>
    </span>`;
}

// كارت السؤال بلون القسم. small: للشاشات اللي بعد الإجابة
export function questionCard({ small = false } = {}) {
  const q = state.question;
  const category = getCategory(q.category);
  const asking = state.screen === 'question';
  const levelName = category.group === 'impossible' ? '' : LEVELS[q.level].name + ': ';
  const points = questionValue(q) * (q.doubled ? 2 : 1);
  return `
    <div class="qc${small ? ' sm' : ''}" style="--c:${category.color}">
      ${categoryIcon(q.category)}
      <div class="mt">
        <span>${category.name}</span><b>${levelName}${formatPoints(points)}</b>
        ${state.timeLimit && asking ? timer(q) : ''}
      </div>
      <h2 class="q">${questionText()[0]}</h2>
      ${canSpeak() && asking ? `<button class="say" data-action="speak" aria-label="اقرا السؤال بصوت">${icon('ui/speaker')}اقرا السؤال</button>` : ''}
    </div>`;
}

// ترتيب اللاعيبة بالأعمدة. editable: زرار + و − لتعديل النقط
export function scoreBars({ editable = false } = {}) {
  const ranked = ranking();
  const highest = Math.max(1, ranked[0].score);
  return ranked.map((p) => scoreBar(p, highest, editable)).join('');
}

function scoreBar(player, highest, editable) {
  const total = player.history.length;
  const correct = player.history.filter((h) => h.correct).length;
  const best = bestCategory(player);
  const title = titleOf(player);
  const index = state.players.indexOf(player);
  const name = escapeHtml(player.name);
  const details = [
    total ? `جاوب ${correct} صح من ${total}` : 'لسه ما لعبش',
    best ? `، أقوى قسم: ${getCategory(best).name}` : '',
    player.hostPenalty ? `، خصم المذيع: ${player.hostPenalty}` : '',
  ].join('');
  const editButtons = `
    <div class="adj">
      <button data-action="adjustScore" data-player="${index}" data-by="1" aria-label="زود نقطة لـ${name}">+</button>
      <button data-action="adjustScore" data-player="${index}" data-by="-1" aria-label="شيل نقطة من ${name}">−</button>
    </div>`;
  return `
    <div class="bar">
      ${avatar(player)}
      <div><b>${name}</b>${title ? ` <em>${title.name}</em><small>${title.note}</small>` : ''}<small>${details}</small></div>
      <span class="big n" dir="ltr">${player.score}</span>
      <div class="t"><i style="width:${(Math.max(0, player.score) / highest) * 100}%"></i></div>
      ${editable ? editButtons : ''}
    </div>`;
}

export function awardsList() {
  const list = awards();
  if (!list.length) return '';
  const cards = list.map(
    (a) => `
      <div>${avatar(a.winners[0])}<p><b>${a.name}</b>${joinNames(a.winners)}<small>${a.note}: ${a.value}</small></p></div>`,
  );
  return `<h3 class="gh">ألقاب القعدة</h3><div class="aw">${cards.join('')}</div>`;
}

// جملة واحدة: مين في الأول ومين في الآخر
export function standingsSummary() {
  const ranked = ranking();
  if (ranked.length < 2) return '';
  const highest = ranked[0].score;
  const lowest = ranked.at(-1).score;
  if (highest === lowest) return 'كله متعادل لحد دلوقتي.';
  const first = ranked.filter((p) => placeOf(p) === 1);
  const last = ranked.filter((p) => p.score === lowest);
  const firstLabel = first.length > 1 ? 'متعادلين في الأول' : 'في الأول';
  const lastLabel = last.length > 1 ? 'في الآخر' : 'الأخير';
  return `${firstLabel}: ${joinNames(first)}. ${lastLabel}: ${joinNames(last)}، والفرق ${formatPoints(highest - lowest)}.`;
}
