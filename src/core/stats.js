// الترتيب والألقاب
import { HARD } from './config.js';
import { getCategory } from '../questions/index.js';
import { activePlayers } from './state.js';

export const ranking = () => [...activePlayers()].sort((a, b) => b.score - a.score);
// أصحاب أعلى نقط، للتاج اللي فوق. المتعادلين كلهم ياخدوه، ولو كله متساوي محدش
export function leaders(scores) {
  const best = Math.max(...scores);
  return scores.map((score) => score === best && scores.some((s) => s < best));
}

export const placeOf = (player) => 1 + activePlayers().filter((p) => p.score > player.score).length;

const TITLES = {
  first: { name: 'نجم القعدة', note: 'محدش قادر عليه النهارده.' },
  second: { name: 'المنافس الشرس', note: 'سؤال صعب واحد يقلب الترابيزة.' },
  middle: { name: 'منطقة الأمان', note: 'في النص، لا فوق ولا تحت.' },
  last: { name: 'ضيف شرف', note: 'شكله ملوش فيها، بس قعدته حلوة.' },
};

// لقب كل لاعب حسب مركزه، أو null لو كله متعادل أو لسه ما لعبش
export function titleOf(player) {
  const ranked = ranking();
  const highest = ranked[0].score;
  const lowest = ranked.at(-1).score;
  if (highest === lowest || !player.history.length) return null;
  if (player.score === highest) return TITLES.first;
  if (player.score === lowest) return TITLES.last;
  return placeOf(player) === 2 ? TITLES.second : TITLES.middle;
}

const pointsWhere = (player, test) => player.history.filter(test).reduce((sum, h) => sum + h.points, 0);
const countWhere = (player, test) => player.history.filter(test).length;

function accuracy(player) {
  const total = player.history.length;
  return total ? Math.round((countWhere(player, (h) => h.correct) / total) * 100) : 0;
}

function longestStreak(player) {
  let longest = 0;
  let current = 0;
  for (const h of player.history) {
    current = h.correct ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

// عايز تضيف لقب؟ ضيف سطر هنا: value بترجع رقم، واللي رقمه أعلى ياخد اللقب
const AWARDS = [
  {
    name: 'شيخ القعدة',
    note: 'نقط في الإسلاميات',
    value: (p) => pointsWhere(p, (h) => h.correct && getCategory(h.category).group === 'islamic'),
  },
  {
    name: 'كابتن القعدة',
    note: 'نقط في الكورة',
    value: (p) => pointsWhere(p, (h) => h.correct && getCategory(h.category).group === 'football'),
  },
  {
    name: 'بتاع الفن',
    note: 'نقط في الأفلام والأغاني',
    value: (p) => pointsWhere(p, (h) => h.correct && getCategory(h.category).group === 'art'),
  },
  { name: 'القلب الجامد', note: 'الأسئلة الصعبة اللي اتجربت', value: (p) => countWhere(p, (h) => h.level >= HARD) },
  { name: 'مركّز آخر حاجة', note: 'نسبة الإجابات الصح', unit: '%', value: accuracy },
  { name: 'ماشي نار', note: 'أطول سلسلة صح ورا بعض', value: longestStreak },
  { name: 'الخطّاف', note: 'أسئلة اتخطفت صح', value: (p) => countWhere(p, (h) => h.via === 'steal' && h.correct) },
  { name: 'اللبّيس', note: 'مرات لبّس فيها حد', value: (p) => p.passes || 0 },
  { name: 'كريم بنقطه', note: 'مجموع اللي اتخصم', value: (p) => -pointsWhere(p, (h) => !h.correct) },
];

// [{ name, note, value, winners }]، ومن غير الألقاب اللي كله متساوي فيها
export function awards() {
  const players = activePlayers();
  if (players.length < 2) return [];
  return AWARDS.map(({ name, note, unit = '', value }) => {
    const best = Math.max(...players.map(value));
    return { name, note, value: best + unit, best, winners: players.filter((p) => value(p) === best) };
  }).filter((a) => a.best > 0 && a.winners.length < players.length);
}

// القسم اللي اللاعب جاب فيه أكتر نقط، أو undefined
export function bestCategory(player) {
  const totals = {};
  for (const h of player.history) if (h.correct) totals[h.category] = (totals[h.category] || 0) + h.points;
  return Object.keys(totals).sort((a, b) => totals[b] - totals[a])[0];
}

// طلع كام مركز بعد السؤال ده؟ scores: النقط دلوقتي، وi اللي كسب points. '' لو مكانه زي ما هو
export function climbed(scores, i, points) {
  if (points <= 0) return '';
  const place = (score) => 1 + scores.filter((s, j) => j !== i && s > score).length;
  const now = place(scores[i]);
  if (now === place(scores[i] - points)) return '';
  return now === 1 ? 'طلع الأول!' : `طلع للمركز ${now}`;
}
