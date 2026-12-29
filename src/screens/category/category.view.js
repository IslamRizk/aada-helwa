import { IMPOSSIBLE_LEVEL, LEVELS, MAX_IMPOSSIBLE, MAX_TILES } from '../../core/config.js';
import { availableCategories } from '../../core/game.js';
import { currentPlayer, state } from '../../core/state.js';
import { groupsOf } from '../../questions/topics.js';
import { categoryIcon, icon } from '../../services/icons.service.js';
import { badge, bar } from '../../shared/components.js';
import { escapeHtml, signed } from '../../shared/text.js';

// آخر سؤال ليه كلمة لوحده
export const questionNumber = (n, total) => (n === total && total > 1 ? 'آخر سؤال ليك!' : `السؤال ${n} من ${total}`);

export const progress = (n, total) =>
  `<div class="progress" aria-hidden="true"><i style="width:${Math.min(100, (n / total) * 100)}%"></i></div>`;

const isSplit = (available) => groupsOf(available).length > 1 && available.length > MAX_TILES;
const countSections = (n) => (n === 1 ? 'قسم واحد' : n === 2 ? 'قسمين' : n <= 10 ? `${n} أقسام` : `${n} قسم`);
const LEFT = ['خلّصت المرتين', 'فاضل لك مرة', 'فاضل لك مرتين'];

// لون القسم الرئيسي في base.css
export const groupColor = (group) => `--badge:var(--${group})`;

// بتتعرض في الأونلاين برضه، حتى للي بيتفرج. action: اسم الزرار. random: خانة «اختارلي»
// لو الأقسام كتير: الأقسام الرئيسية الأول، ولما يفتح واحد (group) يظهر اللي جواه. tab: اسم زرار الفتح
export function categoryTiles(available, impossibleCount, action, { random = false, chosen, group, tab } = {}) {
  const left = Math.max(0, MAX_IMPOSSIBLE - impossibleCount);
  const watching = chosen !== undefined; // من غير ما يدوس، والقسم اللي اتداس عليه بينوّر
  const attributes = (c) =>
    watching
      ? `tabindex="-1" aria-hidden="true"${c.id === chosen ? ' aria-current="true"' : ''}`
      : `data-action="${action}" data-category="${c.id}"`;
  const tile = (c) =>
    `<button ${attributes(c)} style="${groupColor(c.group)}">${badge(categoryIcon(c.id))}${c.name}</button>`;

  const groups = groupsOf(available);
  const inside = (g) => available.filter((c) => c.group === g.id);
  const tilesOf = (g) => `<div class="tiles">${inside(g).map(tile).join('')}</div>`;
  const open = isSplit(available) && groups.find((g) => g.id === group);
  if (open) return `${watching ? `<h3>${open.title}</h3>` : ''}${tilesOf(open)}<div class="grow"></div>`;

  const impossible = available
    .filter((c) => c.group === 'impossible')
    .map(
      (c) => `
        <button class="row impossible" ${attributes(c)}${left ? '' : ' disabled'}>
          ${badge(categoryIcon(c.id))}<span>${c.name}<small>${LEFT[left]}، والغلط ${signed(-LEVELS[IMPOSSIBLE_LEVEL].ownPenalty)}</small></span>
          <b dir="ltr">${signed(LEVELS[IMPOSSIBLE_LEVEL].points)}</b>
        </button>`,
    );
  const groupRow = (g) => `
    <button class="row" ${watching ? 'tabindex="-1" aria-hidden="true"' : `data-action="${tab}" data-group="${g.id}"`} style="${groupColor(g.id)}">
      ${badge(categoryIcon(g.icon))}<span>${g.title}<small>${countSections(inside(g).length)}</small></span>${icon('ui/open')}</button>`;
  const normal = isSplit(available)
    ? `<div class="groups">${groups.map(groupRow).join('')}</div>`
    : groups.map((g) => `<div><h3>${g.title}</h3>${tilesOf(g)}</div>`).join('');
  const anyRow = random
    ? `<button class="row any" data-action="randomCategory">${badge(icon('ui/dice'))}<span>اختارلي إنت</span></button>`
    : '';
  // المستحيل فوق: تحت كان مكان «كمّلوا» بالظبط، والدوسة الزيادة كانت بتفتحه بالغلط
  return `${impossible.join('')}${normal}${anyRow}<div class="grow"></div>`;
}

export function categoryView() {
  const player = currentPlayer();
  const available = availableCategories();
  const open = isSplit(available) && groupsOf(available).find((g) => g.id === state.openGroup);
  const { answered } = player;
  const total = state.questionsPerPlayer;
  return `
    ${
      open
        ? bar(open.title, { note: `دور ${escapeHtml(player.name)}`, menu: true })
        : bar(`دور ${escapeHtml(player.name)}`, {
            note: `${questionNumber(answered + 1, total)}، ومعاك ${player.score}`,
            player,
            menu: true,
          }) + progress(answered + 1, total)
    }
    ${categoryTiles(available, player.impossibleCount, 'chooseCategory', { random: true, group: state.openGroup, tab: 'openGroup' })}`;
}
