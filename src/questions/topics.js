// الأقسام اللي اتختارت قبل اللعبة. chosen: قايمة ids، أو null يعني كله
import { CATEGORIES, GROUPS, IMPOSSIBLE, PRESETS } from '../core/config.js';
import { categories, getCategory } from './index.js';

export const allTopics = () => CATEGORIES.map((c) => c.id);
export const cleanTopics = (list) => (Array.isArray(list) ? allTopics().filter((id) => list.includes(id)) : null);

export const chosenCategories = (chosen) => (chosen ? categories.filter((c) => chosen.includes(c.id)) : categories);
export const normalCount = (chosen) => chosenCategories(chosen).filter((c) => c.id !== IMPOSSIBLE).length;

export const presetTopics = ({ groups, ids = [] }) =>
  CATEGORIES.filter((c) => groups.includes(c.group) || ids.includes(c.id)).map((c) => c.id);

const same = (a, b) => a.length === b.length && a.every((id) => b.includes(id));
export const presetOf = (chosen) => PRESETS.find((p) => same(presetTopics(p), chosen ?? allTopics()));

// سطر واحد: «مع العيلة» أو «كورة، فن» أو «12 قسم»
export function topicsSummary(chosen) {
  const preset = presetOf(chosen);
  if (preset) return preset.id === 'all' ? 'كل الأقسام' : preset.name;
  const list = chosenCategories(chosen).filter((c) => c.id !== IMPOSSIBLE);
  if (list.length <= 3) return list.map((c) => c.name).join('، ');
  return `${list.length} ${list.length <= 10 ? 'أقسام' : 'قسم'}`;
}

// المستحيل بيمشي على الأقسام المختارة: لو مفيش كورة، ما يجيش مستحيل كورة
const impossibleTopics = (chosen) => new Set(chosenCategories(chosen).map((c) => c.group));

const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

// رقم سؤال ما اتسألش. seen: اللي اتسأل، ولما يخلصوا يبدأ من الأول. بترجع { index, seen }
export function nextQuestion(category, level, seen, chosen) {
  const { questions, topics } = getCategory(category);
  const allowed = impossibleTopics(chosen);
  let open = questions[level].map((_, i) => i);
  if (topics) {
    const mine = open.filter((i) => allowed.has(topics[i]));
    if (mine.length) open = mine;
  }
  const old = new Set(seen);
  let fresh = open.filter((i) => !old.has(i));
  if (!fresh.length) {
    const last = seen.at(-1);
    seen = seen.filter((i) => !open.includes(i) || i === last);
    fresh = open.filter((i) => i !== last);
  }
  // الموضوع الأول وبعده السؤال، عشان الموضوع اللي أسئلته كتير ما ياكلش الباقي
  if (topics) {
    const topic = randomItem([...new Set(fresh.map((i) => topics[i]))]);
    fresh = fresh.filter((i) => topics[i] === topic);
  }
  const index = randomItem(fresh);
  return { index, seen: [...seen, index] };
}

export const groupsOf = (list) => GROUPS.filter((g) => g.id !== 'impossible' && list.some((c) => c.group === g.id));
