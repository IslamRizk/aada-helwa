// شاشات الروم. كل موبايل بيرسم نفس الحالة (session.view) بس حسب هو مين
import {
  GROUPS,
  IMPOSSIBLE_LEVEL,
  LEVELS,
  MAX_IMPOSSIBLE,
  QUESTION_COUNTS,
  ROOM_TIME_LIMITS,
} from '../../core/config.js';
import { categories, getCategory } from '../../questions/index.js';
import { profile, secondsLeft, session } from '../../room/room.service.js';
import { categoryIcon, icon } from '../../services/icons.service.js';
import { face } from '../../shared/avatars.js';
import { escapeHtml, formatPoints } from '../../shared/text.js';
import { winnersSummary } from '../final/final.view.js';

const LETTERS = ['أ', 'ب', 'ج', 'د'];
const nameOf = (i) => escapeHtml(session.view.players[i]?.name ?? '');
const isMe = (i) => i === session.me;
const button = (action, label, { data = '', style = 'go', disabled = false } = {}) =>
  `<button class="${style}" data-action="${action}" ${data}${disabled ? ' disabled' : ''}>${label}</button>`;
const waiting = (text) => `<p class="room-wait">${text}</p>`;
const clock = () => `<time id="room-time">${secondsLeft()}</time>`;
const leave = () => button('leaveRoom', session.isHost ? 'اقفل الروم' : 'اخرج من الروم', { style: 'room-leave' });

// ---------- الدخول ----------

function entryView() {
  return `
    <div class="hero"><h1>${session.creating ? 'اعمل روم' : 'ادخل روم'}</h1></div>
    ${session.error ? `<p class="note" role="alert">${session.error}</p>` : ''}
    <div class="pl"><div>
      <button class="av" data-action="roomAvatar" aria-label="غيّر الوش">${face(profile.avatar)}</button>
      <input data-room="name" maxlength="18" autocomplete="off" value="${escapeHtml(profile.name)}" placeholder="اسمك" aria-label="اسمك">
    </div></div>
    ${session.creating ? createForm() : joinForm()}
    ${button('exitRoomScreen', 'ارجع', { style: '' })}`;
}

const createForm = () => `
    <p class="mut">هيطلع لك باسورد للروم، ابعته للي هيلعبوا معاك.</p>
    ${button('createRoom', 'اعمل الروم')}`;

const joinForm = () => `
    <div class="room-join">
      <label for="room-code">باسورد الروم</label>
      <input id="room-code" data-room="code" inputmode="numeric" maxlength="7" autocomplete="off" value="${escapeHtml(session.code)}" placeholder="6 أرقام من صاحب الروم">
      ${button('enterRoom', 'ادخل الروم')}
    </div>`;

const connectingView = () => `${waiting('بنوصّلك بالروم…')}${leave()}`;

// ---------- قبل ما نبدأ ----------

function lobbyView() {
  const { players, settings, code } = session.view;
  const options = (list, current, label) =>
    list.map((n) => `<option value="${n}"${n === current ? ' selected' : ''}>${label(n)}</option>`).join('');
  const hostControls = `
    <div class="set">
      <label for="room-count">كل واحد ياخد<select id="room-count" data-room="questionsPerPlayer">${options(QUESTION_COUNTS.slice(0, 3), settings.questionsPerPlayer, (n) => `${n} أسئلة`)}</select></label>
      <label for="room-limit">وقت السؤال<select id="room-limit" data-room="timeLimit">${options(ROOM_TIME_LIMITS, settings.timeLimit, (n) => `${n} ثانية`)}</select></label>
    </div>
    <div class="row">${button('startRoom', 'ابدأ اللعب', { disabled: players.length < 2 })}</div>
    ${players.length < 2 ? waiting('لازم واحد كمان يدخل عشان تبدأوا.') : ''}`;
  return `
    <div class="room-code"><small>باسورد الروم</small><b dir="ltr">${code}</b>${button('shareRoom', 'ابعت الباسورد', { style: 'go' })}</div>
    <h3 class="gh">في الروم (${players.length})</h3>
    <div class="ppl">${players.map((p, i) => `<div class="room-player${p.online ? '' : ' off'}">${face(p.avatar)}<span>${escapeHtml(p.name)}${isMe(i) ? ' (إنت)' : ''}</span></div>`).join('')}</div>
    ${session.isHost ? hostControls : waiting(`مستنيين ${nameOf(0)} يبدأ اللعب.`)}
    ${session.isHost ? '<p class="mut">خلي اللعبة مفتوحة على موبايلك طول اللعب، عشان الروم شغالة منه.</p>' : ''}
    ${leave()}`;
}

function strip() {
  const { players, turn, question, phase } = session.view;
  const active = question && phase !== 'choosing' ? question.answeredBy : turn;
  return `<div class="sp">${players
    .map(
      (p, i) =>
        `<div class="${i === active ? 'on' : ''}${p.online ? '' : ' off'}">${face(p.avatar)}<span>${escapeHtml(p.name)}</span><b dir="ltr">${p.score}</b></div>`,
    )
    .join('')}</div>`;
}

// ---------- اختيار القسم والصعوبة ----------

function choosingView() {
  const { turn, players, settings } = session.view;
  const player = players[turn];
  if (!isMe(turn)) {
    const skip = session.isHost ? button('skipTurn', 'عدّي دوره', { style: '' }) : '';
    return `
      <div class="who">${face(player.avatar)}<div><h2>${nameOf(turn)}</h2><p>${player.online ? 'بيختار القسم والصعوبة…' : 'نته فصل. مستنيينه يرجع.'}</p></div></div>
      ${skip}`;
  }
  return session.category ? levelPicker() : categoryPicker(player, settings);
}

function categoryPicker(player, settings) {
  const left = MAX_IMPOSSIBLE - player.impossibleCount;
  const card = (c) => {
    const impossible = c.group === 'impossible';
    return `
      <button data-action="roomCategory" data-category="${c.id}" style="--c:${c.color}"${impossible && left <= 0 ? ' disabled' : ''}>
        ${categoryIcon(c.id)}<span>${c.name}${impossible ? `<small>10 نقط، والغلط −5. فاضل لك ${left}</small>` : ''}</span>
      </button>`;
  };
  return `
    <div class="who">${face(player.avatar)}<div><h2>دورك!</h2><p>السؤال ${player.answered + 1} من ${settings.questionsPerPlayer}. عايز تتسأل في إيه؟</p></div></div>
    ${GROUPS.map(
      (g) =>
        `<h3 class="gh">${g.title}</h3><div class="cats">${categories
          .filter((c) => c.group === g.id)
          .map(card)
          .join('')}</div>`,
    ).join('')}`;
}

const LEVEL_HINTS = ['نقطة، باختيارات', '3 نقط بالكتابة، 2 بالاختيارات', '5 نقط بالكتابة، 4 بالاختيارات'];
const levelPicker = () => `
  <h3 class="gh">${getCategory(session.category).name}: صعوبته إيه؟</h3>
  <div class="lv">${LEVELS.slice(0, IMPOSSIBLE_LEVEL)
    .map(
      (l, i) =>
        `<button data-action="roomLevel" data-level="${i}" style="--c:${l.color}"><span class="big">${l.name}</span><span>${LEVEL_HINTS[i]}</span></button>`,
    )
    .join('')}</div>
  ${button('roomCategory', 'غيّر القسم', { data: 'data-category=""', style: '' })}`;

// ---------- السؤال ----------

function card({ small = false } = {}) {
  const { question: q, phase } = session.view;
  const category = getCategory(q.category);
  const level = q.level === IMPOSSIBLE_LEVEL ? '' : LEVELS[q.level].name + ': ';
  return `
    <div class="qc${small ? ' sm' : ''}" style="--c:${category.color}">
      ${categoryIcon(q.category)}
      <div class="mt"><span>${category.name}</span>${phase === 'result' ? '' : `<b>${level}${formatPoints(q.points)}</b>${clock()}`}</div>
      <h2 class="q">${q.text}</h2>
    </div>`;
}

const choices = (q, mine) => `
  <div class="op">${q.choices
    .map(
      (c, i) =>
        `<button data-action="roomPick" data-position="${i}" class="${c === null ? 'h' : ''}"${mine ? '' : ' disabled'}><i>${LETTERS[i]}</i><span>${c ?? ''}</span></button>`,
    )
    .join('')}</div>`;

const typing = (q) => `
  <form class="room-type" data-form="roomAnswer">
    <input id="room-answer" data-room="draft" maxlength="60" autocomplete="off" enterkeyhint="send" value="${escapeHtml(session.draft)}" placeholder="اكتب إجابتك" aria-label="اكتب إجابتك">
    <button class="go">ابعت (${formatPoints(q.points)})</button>
  </form>
  ${button('roomShowChoices', `وريني الاختيارات (${formatPoints(q.choicePoints)})`, { style: 'go alt' })}`;

function helps(q) {
  const { usedHelps } = session.view.players[session.me];
  if (q.via) return '';
  const help = (id, label, blocked) =>
    `<button data-action="roomHelp" data-help="${id}"${usedHelps[id] || blocked ? ' disabled' : ''}>${icon(`help/${id}`)}${label}</button>`;
  return `<div class="hp room-helps">
    ${help('removeTwo', 'حذف إجابتين', !q.choices)}${help('passOn', 'لبّس صاحبك', q.doubled)}${help('double', 'الضعف', q.doubled)}
  </div>`;
}

function passTo() {
  const others = session.view.players.map((p, i) =>
    isMe(i) || !p.online
      ? ''
      : `<button data-action="roomPassTo" data-player="${i}">${face(p.avatar)}${escapeHtml(p.name)}</button>`,
  );
  return `<h3 class="gh">هتلبّسها لمين؟</h3><div class="ppl">${others.join('')}</div>${button('roomHelp', 'ارجع للسؤال', { data: 'data-help=""', style: '' })}`;
}

function questionPhase() {
  const { question: q, turn } = session.view;
  const mine = isMe(q.answeredBy);
  const who = mine ? 'إنت' : nameOf(q.answeredBy);
  const notes = {
    steal: `${who} خطف${mine ? 'ت' : ''} السؤال!`,
    passOn: `${nameOf(turn)} لبّس السؤال لـ${mine ? 'ك' : nameOf(q.answeredBy)}!`,
  };
  const note = notes[q.via] ?? (q.doubled ? 'السؤال ده بالضعف!' : '');
  const banner = note ? `<div class="note">${note}</div>` : '';
  if (!mine) {
    const doing = q.choices ? 'بيختار الإجابة…' : 'بيكتب الإجابة…';
    return `${banner}${card()}${waiting(`${who} ${doing}`)}${q.choices ? choices(q, false) : ''}`;
  }
  if (session.passing) return card({ small: true }) + passTo();
  return `${banner}${card()}${q.choices ? choices(q, true) : typing(q)}${helps(q)}`;
}

function stealPhase() {
  const { question: q } = session.view;
  const canSteal = q.thieves.includes(session.me);
  const penalty = LEVELS[q.level].otherPenalty;
  const claimed = q.claimed.includes(session.me);
  const action = canSteal
    ? `${button('roomSteal', claimed ? 'استنى…' : 'اخطف!', { style: 'go room-steal', disabled: claimed })}
       <p class="mut">أسرع واحد ياخده. الغلط يتخصم ${formatPoints(penalty)} ويتحرم من سؤال.</p>`
    : waiting('مستنيين حد يخطف…');
  return `
    <div class="res"><h2>${q.reason === 'time' ? 'الوقت خلص!' : `${nameOf(q.answeredBy)} غلط!`}</h2></div>
    ${card()}${action}`;
}

function votePhase() {
  const { question: q } = session.view;
  const mine = isMe(q.answeredBy);
  const voted = q.voted.includes(session.me);
  const buttons = `<div class="two">${button('roomVote', 'أيوه، صح', { data: 'data-yes="1"', style: 'go yes' })}${button('roomVote', 'لا، غلط', { data: 'data-yes=""', style: 'go no' })}</div>`;
  return `
    ${card()}
    <div class="room-compare">
      <div><small>${mine ? 'إنت كتبت' : `${nameOf(q.answeredBy)} كتب`}</small><b>${escapeHtml(q.typed)}</b></div>
      <div><small>الإجابة</small><b>${q.answer}</b></div>
    </div>
    ${mine ? waiting('الباقيين بيصوّتوا على إجابتك…') : voted ? waiting('صوتك وصل. مستنيين الباقيين…') : `<h3 class="gh">تتحسب صح؟</h3>${buttons}`}`;
}

function resultPhase() {
  const { question: q, players } = session.view;
  const player = players[q.answeredBy];
  const title = q.correct ? 'صح!' : q.reason === 'time' ? 'الوقت خلص!' : 'غلط.';
  const change =
    q.points > 0 ? `كسب ${formatPoints(q.points)}` : q.points < 0 ? `اتخصم ${formatPoints(-q.points)}` : 'من غير خصم';
  return `
    <div class="res${q.correct ? ' k' : ''}">
      <h2>${title} ${q.comment}</h2>
      <p>${escapeHtml(player.name)} ${change}${q.lostTurn ? ' واتحرم من سؤال' : ''}. المجموع: ${formatPoints(player.score)}.</p>
      ${q.voteResult ? `<p>التصويت: ${q.voteResult.yes} صح، ${q.voteResult.no} غلط.</p>` : ''}
    </div>
    ${card({ small: true })}
    <div class="ans"><small>الإجابة الصح</small>${q.answer}</div>
    ${q.typed ? `<p class="mut">الإجابة اللي اتكتبت: ${escapeHtml(q.typed)}</p>` : ''}
    <div class="row">${button('roomNext', 'كمّلوا')}</div>`;
}

const finalPhase = () => `
  ${winnersSummary()}
  ${session.isHost ? button('startRoom', 'دور جديد بنفس الناس') : waiting(`لو عايزين دور تاني، ${nameOf(0)} يبدأه.`)}
  ${leave()}`;

const PHASES = {
  lobby: lobbyView,
  choosing: () => strip() + choosingView() + leave(),
  question: () => strip() + questionPhase(),
  steal: () => strip() + stealPhase(),
  vote: () => strip() + votePhase(),
  result: () => strip() + resultPhase(),
  final: finalPhase,
};

export function roomView() {
  if (session.status === 'entry') return entryView();
  if (!session.view) return connectingView();
  const lost = session.status === 'lost' ? '<div class="note" role="status">الاتصال قطع. بنحاول نرجّعه…</div>' : '';
  return lost + PHASES[session.view.phase]();
}

// بيتغير لما الشاشة تتغير فعلًا، عشان حركة الدخول ما تشتغلش مع كل تحديث
export function roomKey() {
  const { view, status, category } = session;
  if (!view) return `room ${status}`;
  return ['room', view.phase, view.turn, view.question?.answeredBy, view.players[view.turn]?.answered, category].join(
    '|',
  );
}
export const roomCelebrates = () =>
  session.view?.phase === 'final' || (session.view?.phase === 'result' && session.view.question.correct);
