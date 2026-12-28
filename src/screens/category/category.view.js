import { GROUPS, IMPOSSIBLE_LEVEL, LEVELS, MAX_IMPOSSIBLE } from '../../core/config.js';
import { availableCategories } from '../../core/game.js';
import { currentPlayer, state } from '../../core/state.js';
import { categoryIcon, icon } from '../../services/icons.service.js';
import { bar } from '../../shared/components.js';
import { escapeHtml, signed } from '../../shared/text.js';

// آخر سؤال ليه كلمة لوحده
export const questionNumber = (n, total) => (n === total && total > 1 ? 'آخر سؤال ليك!' : `السؤال ${n} من ${total}`);

const LEFT = ['خلّصت المرتين', 'فاضل لك مرة', 'فاضل لك مرتين'];

// بتتعرض في الأونلاين برضه، حتى للي بيتفرج. action: اسم الزرار. random: خانة «اختارلي»
export function categoryTiles(available, impossibleCount, action, { random = false, chosen } = {}) {
  const left = Math.max(0, MAX_IMPOSSIBLE - impossibleCount);
  // chosen: للي بيتفرج، من غير ما يدوس، والقسم اللي اتداس عليه بينوّر
  const attributes = (c) =>
    chosen === undefined
      ? `data-action="${action}" data-category="${c.id}"`
      : `tabindex="-1" aria-hidden="true"${c.id === chosen ? ' aria-current="true"' : ''}`;
  const tile = (c) => `<button ${attributes(c)}>${categoryIcon(c.id)}${c.name}</button>`;
  const anyTile = `<button class="any" data-action="randomCategory">${icon('ui/dice')}اختارلي إنت</button>`;
  const groups = GROUPS.slice(0, 2).map(({ id, title }) => {
    const tiles = available.filter((c) => c.group === id).map(tile);
    if (id === 'general' && random) tiles.push(anyTile);
    return tiles.length ? `<div><h3>${title}</h3><div class="tiles">${tiles.join('')}</div></div>` : '';
  });
  const impossible = available
    .filter((c) => c.group === 'impossible')
    .map(
      (c) => `
        <button class="impossible" ${attributes(c)}${left ? '' : ' disabled'}>
          ${categoryIcon(c.id)}<span><b>${c.name}</b>${LEFT[left]}، والغلط ${signed(-LEVELS[IMPOSSIBLE_LEVEL].ownPenalty)}</span>
          <b dir="ltr">${signed(LEVELS[IMPOSSIBLE_LEVEL].points)}</b>
        </button>`,
    );
  return `${groups.join('')}<div class="grow"></div>${impossible.join('')}`;
}

export function categoryView() {
  const player = currentPlayer();
  return `
    ${bar(`دور ${escapeHtml(player.name)}`, {
      note: `${questionNumber(player.answered + 1, state.questionsPerPlayer)}، ومعاك ${player.score}`,
      player,
      menu: true,
    })}
    ${categoryTiles(availableCategories(), player.impossibleCount, 'chooseCategory', { random: true })}`;
}
