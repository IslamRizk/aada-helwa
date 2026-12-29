import { awards, placeOf, ranking, titleOf } from '../../core/stats.js';
import { avatar, button, crown } from '../../shared/components.js';
import { escapeHtml, formatPoints, joinNames } from '../../shared/text.js';

const placed = (player, place) => avatar(player).replace('class="face"', `class="face ${place}"`);

function details(player) {
  const total = player.history.length;
  const correct = player.history.filter((h) => h.correct).length;
  const title = titleOf(player)?.name;
  return [title, total && `${correct} صح من ${total}`].filter(Boolean).join('، ');
}

const row = (player) => `
  <div><b>${placeOf(player)}</b>${avatar(player)}<span>${escapeHtml(player.name)}<small>${details(player)}</small></span><b dir="ltr">${player.score}</b></div>`;

export function awardsList() {
  const list = awards();
  if (!list.length) return '';
  const cards = list.map(
    (a) =>
      `<div>${avatar(a.winners[0])}<p><b>${a.name}</b>: ${joinNames(a.winners)}<small>${a.note}: ${a.value}</small></p></div>`,
  );
  return `<div><h2>ألقاب القعدة</h2><div class="awards">${cards.join('')}</div></div>`;
}

// لحد 3 وشوش: الأول في النص والاتنين حواليه
export const winnerFaces = ([first, second, third]) => `
  <div class="winner">${crown()}${placed(first, 'first')}${second ? placed(second, 'second') : ''}${third ? placed(third, 'third') : ''}</div>`;

// بتتعرض برضه في آخر الأونلاين
export function winnersSummary() {
  const ranked = ranking();
  const [first] = ranked;
  const winners = ranked.filter((p) => placeOf(p) === 1);
  const tie = winners.length > 1;
  return `
    ${winnerFaces(ranked)}
    <div class="final-title"><h1>${tie ? `تعادل بين ${joinNames(winners)}` : `مبروك يا ${escapeHtml(first.name)}!`}</h1><p>${tie ? '' : 'نجم القعدة بـ'}${formatPoints(first.score)}</p></div>
    <div class="places">${ranked.map(row).join('')}</div>
    ${awardsList()}`;
}

export const finalView = () => `
  ${winnersSummary()}
  <div class="grow"></div>
  ${button('restart', 'دور جديد بنفس الأسامي')}
  ${button('openTopics', 'غيّر الأقسام والعبوا تاني', { style: 'plain small' })}
  <div class="pair">
    ${button('extraQuestion', 'سؤال زيادة لكل واحد', { style: 'plain small' })}
    ${button('newGame', 'لعبة جديدة', { style: 'plain small' })}
  </div>`;
