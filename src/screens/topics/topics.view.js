// «هتلعبوا في إيه؟»: اختيار الأقسام قبل اللعبة. نفس الشاشة في الموبايل الواحد والأونلاين
import { CATEGORIES, GROUPS, IMPOSSIBLE, PRESETS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { getCategory } from '../../questions/index.js';
import { allTopics, normalCount, presetOf } from '../../questions/topics.js';
import { categoryIcon, icon } from '../../services/icons.service.js';
import { badge, bar, button } from '../../shared/components.js';
import { groupColor } from '../category/category.view.js';

const tick = `<i class="tick"></i>`;

function groupCard({ id, title }, chosen) {
  const list = CATEGORIES.filter((c) => c.group === id);
  const on = list.filter((c) => chosen.includes(c.id)).length;
  const chips = list.map(
    (c) =>
      `<button data-action="toggleTopic" data-category="${c.id}" aria-pressed="${chosen.includes(c.id)}">${categoryIcon(c.id)}${getCategory(c.id).name}</button>`,
  );
  return `
    <section class="topic-group" style="${groupColor(id)}">
      <button class="topic-head" data-action="toggleTopicGroup" data-group="${id}" aria-pressed="${on === list.length}"${on && on < list.length ? ' data-some' : ''}>
        ${tick}<b>${title}</b><span>${on} من ${list.length}</span></button>
      <div class="topic-chips">${chips.join('')}</div>
    </section>`;
}

const impossibleRow = (chosen) => `
  <button class="row impossible impossible-row" data-action="toggleTopic" data-category="${IMPOSSIBLE}" aria-pressed="${chosen.includes(IMPOSSIBLE)}">
    ${tick}${badge(categoryIcon(IMPOSSIBLE))}<span>${getCategory(IMPOSSIBLE).name}<small>من نفس الأقسام اللي اخترتها</small></span></button>`;

export function topicsPage(list, startLabel) {
  const chosen = list ?? allTopics();
  const count = normalCount(chosen);
  const preset = presetOf(chosen)?.id;
  const presets = PRESETS.map(
    (p) =>
      `<button data-action="topicPreset" data-preset="${p.id}" aria-pressed="${p.id === preset}">${p.name}</button>`,
  );
  return `
    ${bar('هتلعبوا في إيه؟', { note: 'اللي تختاره بس هو اللي هيظهر في اللعبة' })}
    <div class="seg">${presets.join('')}</div>
    ${GROUPS.filter((g) => g.id !== 'impossible')
      .map((g) => groupCard(g, chosen))
      .join('')}
    ${impossibleRow(chosen)}
    <div class="topics-go">${button('topicsDone', count ? startLabel : 'اختار قسم واحد على الأقل', { disabled: !count })}</div>`;
}

export const topicsView = () => topicsPage(state.categories, 'يلا نلعب');

// سطر في اللوبي، زي سطر الإعدادات
export const topicsRow = (summary) =>
  `<button class="summary" data-action="openTopics">${icon('ui/chart')}<span>هتلعبوا في: ${summary}</span><b>غيّر</b></button>`;
