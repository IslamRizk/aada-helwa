import { MAX_PLAYERS, QUESTION_COUNTS } from '../../core/config.js';
import { isTeamMode, state } from '../../core/state.js';
import { countQuestions } from '../../questions/index.js';
import { icon } from '../../services/icons.service.js';
import { face } from '../../shared/avatars.js';
import { avatar } from '../../shared/components.js';
import { roomAvailable } from '../../room/room.service.js';
import { escapeHtml } from '../../shared/text.js';

// عايز تضيف إعداد؟ ضيف سطر هنا، وقيمته الافتراضية في state.js. الـid هو اسم الحقل في state
const settings = (team) => [
  {
    id: 'questionsPerPlayer',
    label: team ? 'كل فريق ياخد' : 'كل واحد ياخد',
    options: QUESTION_COUNTS.map((n) => [n, countLabel(n)]),
  },
  {
    id: 'turnOrder',
    label: 'نظام الدور',
    options: [
      ['all', team ? 'كل فريق يخلّص أسئلته مرة واحدة' : 'كل واحد يخلّص أسئلته مرة واحدة'],
      ['one', team ? 'سؤال لكل فريق بالدور' : 'سؤال لكل واحد بالدور'],
    ],
  },
  {
    id: 'maxSteals',
    label: 'خطف السؤال لكل واحد',
    options: [
      [999, 'مفتوح'],
      [3, '3 مرات'],
      [1, 'مرة واحدة في اللعبة'],
      [0, 'من غير خطف'],
    ],
  },
  {
    id: 'noRepeatCategory',
    label: 'تكرار القسم',
    options: [
      [0, 'مسموح يختار نفس القسم'],
      [1, 'القسم اللي اختاره يتشال'],
    ],
  },
  {
    id: 'timeLimit',
    label: 'وقت السؤال',
    options: [
      [0, 'من غير وقت'],
      [30, '30 ثانية'],
      [60, 'دقيقة'],
    ],
  },
  {
    id: 'readAloud',
    label: 'قراية السؤال بصوت',
    options: [
      [0, 'لا، أنا اللي هقرا'],
      [1, 'يقرا السؤال لوحده'],
      [2, 'يقرا السؤال والاختيارات'],
    ],
  },
];

const countLabel = (n) => `${n} ${n > 10 ? 'سؤال' : 'أسئلة'}`;

const settingField = ({ id, label, options }) => `
  <label for="${id}">${label}<select id="${id}" data-setting="${id}">
    ${options.map(([value, text]) => `<option value="${value}"${value === state[id] ? ' selected' : ''}>${text}</option>`).join('')}
  </select></label>`;

function settingsPanel(team) {
  const summary = [
    countLabel(state.questionsPerPlayer),
    state.timeLimit ? `${state.timeLimit} ثانية للسؤال` : 'من غير وقت',
    ...(state.readAloud ? ['والسؤال بيتقري بصوت'] : []),
  ];
  return `
    <details class="st" id="settings"${state.settingsOpen ? ' open' : ''}>
      <summary><b>إعدادات اللعبة</b><small>${summary.join('، ')}</small></summary>
      <div class="set">${settings(team).map(settingField).join('')}</div>
    </details>`;
}

function playerRow(player, i, team) {
  const label = team ? 'اسم الفريق' : 'اسم اللاعب';
  const members = `
    <input class="mem" data-members="${i}" maxlength="60" autocomplete="off" value="${escapeHtml(player.members || '')}" placeholder="اللاعيبة: مثلا إسلام وبابا" aria-label="لاعيبة الفريق ${i + 1}">`;
  return `
    <div>
      <button class="av" data-action="changeAvatar" data-player="${i}" aria-label="غيّر الوش">${avatar(player)}</button>
      <input id="player-${i}" data-name="${i}" maxlength="18" autocomplete="off" value="${escapeHtml(player.name)}" placeholder="${label}" aria-label="${label} ${i + 1}">
      <button class="x" data-action="removePlayer" data-player="${i}" aria-label="شيله من اللعبة">×</button>
      ${team ? members : ''}
    </div>`;
}

const roomButtons = () => `
  <h3 class="gh">كل واحد من موبايله</h3>
  <div class="room-start">
    <button data-action="openRoomScreen" data-mode="join">${icon('ui/join')}ادخل روم</button>
    <button data-action="openRoomScreen" data-mode="create">${icon('ui/create')}اعمل روم</button>
  </div>
  <h3 class="gh">كلنا من موبايل واحد</h3>`;

export function setupView() {
  const team = isTeamMode();
  return `
    <div class="fam">${[1, 2, 0, 3, 4].map(face).join('')}</div>
    <div class="hero"><h1>مين هيلعب؟</h1></div>
    ${roomAvailable() ? roomButtons() : ''}
    <div class="sw" role="group" aria-label="طريقة اللعب">
      <button data-action="setMode" data-mode="solo" aria-pressed="${!team}">فردي</button>
      <button data-action="setMode" data-mode="team" aria-pressed="${team}">فرق</button>
    </div>
    <div><p class="mut">${team ? 'اكتبوا اسم كل فريق ومين فيه.' : 'اكتبوا الأسامي.'} دوس على الوش لو عايز تغيره. الخانة الفاضية مش هتتحسب. عندكم ${countQuestions()} سؤال.</p></div>
    <div class="pl">${state.players.map((p, i) => playerRow(p, i, team)).join('')}</div>
    <button data-action="addPlayer"${state.players.length >= MAX_PLAYERS ? ' disabled' : ''}>${team ? 'زود فريق' : 'زود لاعب'}</button>
    ${settingsPanel(team)}
    <div class="row"><button class="go" data-action="startPressed">ابدأ اللعب</button></div>`;
}
