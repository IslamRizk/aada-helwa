// إعدادات اللعبة في الموبايل الواحد والأونلاين
// عايز تضيف إعداد؟ ضيف سطر هنا، وقيمته الافتراضية في state.js أو createRoom. الـid هو اسم الحقل
import { QUESTION_COUNTS, ROOM_CHOOSE_TIMES, ROOM_TIME_LIMITS, ANTI_CHEAT } from '../../core/config.js';
import { formatQuestions } from '../../shared/text.js';
import { icon } from '../../services/icons.service.js';

const COUNT = { id: 'questionsPerPlayer', name: 'كام سؤال لكل واحد؟', options: QUESTION_COUNTS.map((n) => [n, n]) };
const STEALS = {
  id: 'maxSteals',
  name: 'الخطف لكل واحد',
  options: [
    [999, 'مفتوح'],
    [3, '3 مرات'],
    [1, 'مرة'],
    [0, 'من غير'],
  ],
};

export const GAME_SETTINGS = [
  COUNT,
  {
    id: 'turnOrder',
    name: 'نظام الدور',
    options: [
      ['all', 'أسئلته ورا بعض'],
      ['one', 'سؤال بالدور'],
    ],
  },
  {
    id: 'timeLimit',
    name: 'وقت السؤال',
    options: [
      [0, 'من غير'],
      [30, '30 ثانية'],
      [60, 'دقيقة'],
    ],
  },
  STEALS,
  {
    id: 'readAloud',
    name: 'قراية السؤال بصوت',
    options: [
      [0, 'من غير'],
      [1, 'السؤال'],
      [2, 'والاختيارات'],
    ],
  },
];

// عدد الأسئلة في الفرق بيتختار من شاشة التقسيم
export const roomSettings = (teams) => [
  ...(teams ? [] : [COUNT]),
  { id: 'timeLimit', name: 'وقت السؤال', options: ROOM_TIME_LIMITS.map((n) => [n, `${n} ثانية`]) },
  { id: 'chooseTime', name: 'وقت اختيار القسم', options: ROOM_CHOOSE_TIMES.map((n) => [n, `${n} ثانية`]) },
  STEALS,
  {
    id: 'antiCheat',
    name: 'اللي يخرج من اللعبة وعليه سؤال',
    options: [
      [ANTI_CHEAT.lose, 'السؤال يضيع'],
      [ANTI_CHEAT.notify, 'تنبيه بس'],
      [ANTI_CHEAT.off, 'مقفول'],
    ],
  },
];

const group = ({ id, name, options }, values) => `
  <div class="stack" style="gap:6px"><h2>${name}</h2>
    <div class="seg" role="group" aria-label="${name}">${options
      .map(
        ([value, label]) =>
          `<button data-action="setSetting" data-setting="${id}" data-value="${value}" aria-pressed="${value === values[id]}">${label}</button>`,
      )
      .join('')}</div>
  </div>`;

export const settingsForm = (list, values) => `
  ${list.map((setting) => group(setting, values)).join('')}
  <button class="switch" data-action="setSetting" data-setting="noRepeatCategory" data-value="${values.noRepeatCategory ? 0 : 1}" aria-pressed="${Boolean(values.noRepeatCategory)}">
    <span><b>منع تكرار القسم</b><small>القسم اللي اللاعب اختاره يتشال من عنده</small></span><i></i>
  </button>`;

// سطر واحد في الشاشة اللي قبلها: 10 أسئلة لكل واحد، من غير وقت
// count: لو العدد مش لكل واحد، زي الفرق
export function settingsSummary(values, count = `${formatQuestions(values.questionsPerPlayer)} لكل واحد`) {
  const time = values.timeLimit ? `${values.timeLimit} ثانية للسؤال` : 'من غير وقت';
  return `
    <button class="summary" data-action="openSettings">${icon('ui/gear')}<span>${count}، ${time}</span><b>غيّر</b></button>`;
}
