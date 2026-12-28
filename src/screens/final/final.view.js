import { placeOf, ranking } from '../../core/stats.js';
import { avatar, awardsList, scoreBars, standingsSummary } from '../../shared/components.js';
import { escapeHtml, joinNames } from '../../shared/text.js';

const PODIUM = {
  1: { color: '#c2281a', height: 120 },
  2: { color: '#17697a', height: 86 },
  3: { color: '#8f5410', height: 60 },
};

function podiumStep(player) {
  const place = placeOf(player);
  const { color, height } = PODIUM[place];
  return `<div>${avatar(player)}${escapeHtml(player.name)}<span style="--c:${color};height:${height}px">${place}</span></div>`;
}

// بتتعرض برضه في آخر الروم
export function winnersSummary() {
  const [first, second, third] = ranking();
  const winners = ranking().filter((p) => placeOf(p) === 1);
  const headline = winners.length > 1 ? `تعادل بين ${joinNames(winners)}` : `مبروك يا ${escapeHtml(first.name)}!`;
  return `
    <div><h1 style="font-size:clamp(34px,7vw,50px);color:var(--red)">${headline}</h1><p>${standingsSummary()}</p></div>
    <div class="pod">${[second, first, third].filter(Boolean).map(podiumStep).join('')}</div>
    ${scoreBars()}
    ${awardsList()}`;
}

export const finalView = () => `
    ${winnersSummary()}
    <div class="row">
      <button class="go" data-action="extraQuestion">سؤال زيادة لكل واحد</button>
      <button class="go alt" data-action="restart">دور جديد بنفس الأسامي</button>
    </div>
    <button data-action="newGame">غيّر الأسامي والإعدادات</button>
    <div></div>`;
