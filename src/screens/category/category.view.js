import { IMPOSSIBLE_LEVEL, LEVELS, MAX_IMPOSSIBLE, MAX_TILES } from '../../core/config.js';
import { availableCategories } from '../../core/game.js';
import { currentPlayer, state } from '../../core/state.js';
import { groupsOf } from '../../questions/topics.js';
import { categoryIcon, icon } from '../../services/icons.service.js';
import { bar } from '../../shared/components.js';
import { escapeHtml, signed } from '../../shared/text.js';

// آخر سؤال ليه كلمة لوحده
export const questionNumber = (n, total) => (n === total && total > 1 ? 'آخر سؤال ليك!' : `السؤال ${n} من ${total}`);

const LEFT = ['خلّصت المرتين', 'فاضل لك مرة', 'فاضل لك مرتين'];

// بتتعرض في الأونلاين برضه، حتى للي بيتفرج. action: اسم الزرار. random: خانة «اختارلي»
// group: القسم الرئيسي المفتوح، لو الأقسام كتير على شاشة واحدة. tab: اسم زرار تغييره
export function categoryTiles(available, impossibleCount, action, { random = false, chosen, group, tab } = {}) {
  const left = Math.max(0, MAX_IMPOSSIBLE - impossibleCount);
  const watching = chosen !== undefined; // من غير ما يدوس، والقسم اللي اتداس عليه بينوّر
  const attributes = (c) =>
    watching
      ? `tabindex="-1" aria-hidden="true"${c.id === chosen ? ' aria-current="true"' : ''}`
      : `data-action="${action}" data-category="${c.id}"`;
  const tile = (c) => `<button ${attributes(c)}>${categoryIcon(c.id)}${c.name}</button>`;
  const anyTile = random
    ? `<button class="any" data-action="randomCategory">${icon('ui/dice')}اختارلي إنت</button>`
    : '';

  const groups = groupsOf(available);
  const tilesOf = (g) => available.filter((c) => c.group === g.id).map(tile);
  let normal;
  if (groups.length > 1 && available.length > MAX_TILES) {
    const open = groups.find((g) => g.id === group) ?? groups[0];
    const tabs = groups.map((g) => {
      const on = g === open;
      return watching
        ? `<span class="tab" style="display:grid;place-items:center" aria-pressed="${on}">${g.title}</span>`
        : `<button data-action="${tab}" data-group="${g.id}" aria-pressed="${on}">${g.title}</button>`;
    });
    normal = `<div class="group-tabs">${tabs.join('')}</div><div class="tiles">${tilesOf(open).join('')}${anyTile}</div>`;
  } else {
    normal = groups
      .map(
        (g, i) =>
          `<div><h3>${g.title}</h3><div class="tiles">${tilesOf(g).join('')}${i === groups.length - 1 ? anyTile : ''}</div></div>`,
      )
      .join('');
  }
  const impossible = available
    .filter((c) => c.group === 'impossible')
    .map(
      (c) => `
        <button class="impossible" ${attributes(c)}${left ? '' : ' disabled'}>
          ${categoryIcon(c.id)}<span><b>${c.name}</b>${LEFT[left]}، والغلط ${signed(-LEVELS[IMPOSSIBLE_LEVEL].ownPenalty)}</span>
          <b dir="ltr">${signed(LEVELS[IMPOSSIBLE_LEVEL].points)}</b>
        </button>`,
    );
  // المستحيل فوق: تحت كان مكان «كمّلوا» بالظبط، والدوسة الزيادة كانت بتفتحه بالغلط
  return `${impossible.join('')}${normal}<div class="grow"></div>`;
}

export function categoryView() {
  const player = currentPlayer();
  return `
    ${bar(`دور ${escapeHtml(player.name)}`, {
      note: `${questionNumber(player.answered + 1, state.questionsPerPlayer)}، ومعاك ${player.score}`,
      player,
      menu: true,
    })}
    ${categoryTiles(availableCategories(), player.impossibleCount, 'chooseCategory', { random: true, group: state.openGroup, tab: 'openGroup' })}`;
}
