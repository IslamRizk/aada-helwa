// شاشات الأونلاين. كل موبايل بيرسم نفس الحالة (session.view) بس حسب هو مين
import { CHAT, FIRST_EMOJI, GROUPS, LEVELS, REACTIONS, ROOM_CHOICE_POINTS } from '../../core/config.js';
import { state } from '../../core/state.js';
import { climbed } from '../../core/stats.js';
import { getCategory } from '../../questions/index.js';
import { availableCategories } from '../../room/room-game.js';
import { activeTeams, inTeams, sameTeam, teamQuestions, teamScore, teamsProblem } from '../../room/teams.js';
import { profile, secondsLeft, session } from '../../room/room.service.js';
import { isMicOn, linkOf, voice, voiceAvailable } from '../../room/voice.service.js';
import { icon } from '../../services/icons.service.js';
import { isSilent } from '../../services/sound.service.js';
import { face } from '../../shared/avatars.js';
import { avatar, bar, button, card, go, micBadge, rays, ring, roundButton, strip } from '../../shared/components.js';
import { escapeHtml, formatQuestions, signed } from '../../shared/text.js';
import { categoryTiles, progress, questionNumber } from '../category/category.view.js';
import { brand } from '../home/home.view.js';
import { letter } from '../question/question.view.js';
import { winnersSummary } from '../final/final.view.js';
import { teamStrip, teamTotal, teamsBoard, teamsPage, teamsSummary } from './teams.view.js';
import { topicsSummary } from '../../questions/topics.js';
import { topicsPage, topicsRow } from '../topics/topics.view.js';
import { levelButtons } from '../level/level.view.js';
import { outcome } from '../result/result.view.js';
import { roomSettings, settingsForm, settingsSummary } from '../settings/settings.js';

const groupTitle = (id) => GROUPS.find((g) => g.id === id)?.title ?? '';
const nameOf = (i) => escapeHtml(session.view.players[i]?.name ?? '');
const withMic = (p) => ({ ...p, mic: isMicOn(p.id) });
const isMe = (i) => i === session.me;
const waiting = (text) => `<p class="soft center" style="padding:14px 0">${text}</p>`;
const clock = (className = '') => ring('room-time', secondsLeft(), session.momentLength, { className });
const leave = () =>
  `<button class="link" data-action="leaveRoom" style="align-self:center">${session.isHost ? 'اقفل القعدة' : 'اخرج من القعدة'}</button>`;

// ---------- الدخول ----------

const whoAmI = () => `
  ${session.error ? `<p class="note error" role="alert">${session.error}</p>` : ''}
  <div class="me-box">
    <button class="me" data-action="openFace" data-player="me" aria-label="غيّر شكلك">${face(profile.avatar)}<span>${icon('ui/edit')}</span></button>
    <input id="room-name" class="name-box" data-room="name" maxlength="18" autocomplete="off" value="${escapeHtml(profile.name)}" placeholder="اكتب اسمك" aria-label="اسمك">
  </div>`;

// جاي من لينك: الكود معاه، فاضل اسمه بس
const invitedView = () => `
  ${brand()}
  <div class="grow"></div>
  <div class="steal-title"><h1>معزوم على قعدة</h1><p>الكود ${spaced(state.invite)}</p></div>
  ${whoAmI()}
  <div class="grow"></div>
  ${button('enterRoom', `ادخل القعدة${go()}`)}
  <button class="link" data-action="otherCode" style="align-self:center">معايا كود تاني</button>`;

const entryView = () => `
  ${bar('أونلاين', { sound: true })}
  ${whoAmI()}
  <div class="grow"></div>
  <div class="stack">
    <label for="room-code" class="center"><b>معاك كود؟</b></label>
    <input id="room-code" class="code-box" data-room="code" inputmode="numeric" maxlength="7" dir="ltr" autocomplete="off" value="${escapeHtml(session.code)}" placeholder="000 000">
    ${button('enterRoom', `ادخل القعدة${go()}`)}
  </div>
  <div class="grow"></div>
  <p class="soft center">محدش عمل قعدة لسه؟</p>
  ${button('createRoom', 'اعمل قعدة جديدة', { style: 'plain' })}`;

const connectingView = () =>
  `${bar('أونلاين')}<div class="grow"></div>${waiting('بنوصّلك بالقعدة…')}<div class="grow"></div>`;

// ---------- قبل ما نبدأ ----------

// الناس حوالين الترابيزة، وفي النص الكود
function table({ players, code }) {
  const seats = (players.length < 5 ? [...players, null] : players).map((p) => p && withMic(p));
  const many = seats.length > 6;
  const seat = (p, i) => {
    const angle = (i / seats.length) * 2 * Math.PI;
    const place = `left:${50 + (many ? 42 : 38) * Math.sin(angle)}%;top:${(many ? 47 : 50) - (many ? 39 : 34) * Math.cos(angle)}%`;
    if (!p) return `<div class="seat soft" style="${place}"><i></i><span>فاضي</span></div>`;
    if (p.id === profile.id)
      return `<button class="seat" data-action="openFace" data-player="me" aria-label="غيّر شكلك واسمك" style="${place}">${avatar(p)}${micBadge(p)}<u>${icon('ui/edit')}</u><span>${escapeHtml(p.name)}</span></button>`;
    return `<div class="seat${p.online ? '' : ' off'}" style="${place}">${avatar(p)}${micBadge(p)}<span>${escapeHtml(p.name)}</span></div>`;
  };
  return `
    <div class="table${many ? ' many' : ''}">
      <div class="disc"><span class="soft">كود القعدة</span>${spaced(code)}</div>
      ${seats.map(seat).join('')}
    </div>`;
}

const settingsPage = () => `
  ${bar('إعدادات القعدة')}
  ${settingsForm(roomSettings(inTeams(session.view)), session.view.settings)}
  <div class="grow"></div>
  ${button('back', 'تمام كده')}`;

const modeChoice = (teams) => `
  <div class="seg" role="group" aria-label="طريقة اللعب">
    <button data-action="roomMode" data-teams="0" aria-pressed="${!teams}">كله ضد بعضه</button>
    <button data-action="roomMode" data-teams="1" aria-pressed="${teams}">فرق</button>
  </div>`;

function lobbyView() {
  const { view, isHost, showSettings } = session;
  if (isHost && showSettings) return settingsPage();
  if (isHost && session.showTopics)
    return topicsPage(view.categories, session.startAfterTopics ? 'ابدأ اللعب' : 'تمام كده');
  if (isHost && inTeams(view) && session.showTeams) return teamsPage();
  const teams = inTeams(view);
  const alone = view.players.length < 2;
  const problem = teams && teamsProblem(view);
  const host = `
    ${modeChoice(teams)}
    ${settingsSummary(view.settings, teams ? `${formatQuestions(teamQuestions(view))} لكل فرقة` : undefined)}
    ${topicsRow(topicsSummary(view.categories))}
    ${teams ? button('openTeams', 'قسّم الفرق', { style: problem ? '' : 'plain small' }) : ''}
    ${problem ? '' : button('startRoom', alone ? 'لازم واحد كمان يدخل' : 'ابدأ اللعب', { disabled: alone, style: 'hot' })}
    <p class="soft center" style="font-size:14px;line-height:1.35">سيب اللعبة مفتوحة، القعدة شغالة من موبايلك.</p>`;
  return `
    ${bar(isHost ? 'مستنيين الباقي' : `مستنيين ${nameOf(session.view.host)} يبدأ`, {
      note: `${view.players.length} في القعدة`,
      sound: alone,
      extra: alone ? '' : roundButton('openRoomMenu', 'many', 'مين في القعدة') + chatButton(),
    })}
    ${teams && !isHost ? teamsBoard() : table(view)}
    ${alone ? '' : bigMicButton()}
    <div class="pair">${button('shareRoom', `${icon('ui/share')}<span>ابعت اللينك</span>`, { style: 'small' })}${myLook()}</div>
    <div class="grow"></div>
    ${isHost ? host : ''}`;
}

// ---------- الكود ومين موجود، في أي وقت ----------

const spaced = (code) => `<b dir="ltr">${code.slice(0, 3)} ${code.slice(3)}</b>`;
const myLook = () =>
  button('openFace', `${icon('ui/edit')}<span>شكلي واسمي</span>`, { data: 'data-player="me"', style: 'soft small' });
const shareButton = () => button('shareRoom', `${icon('ui/share')}<span>ابعت اللينك والكود</span>`);

const unread = () => (session.view.chat ?? []).filter((m) => m.id > session.seenChat && m.by !== profile.id).length;
const chatButton = () => {
  const n = unread();
  return `<button class="chat-button" data-action="openChat" aria-label="الشات${n ? `، ${n} جديدة` : ''}">${icon('ui/chat')}${n ? `<b>${n > 9 ? '9+' : n}</b>` : ''}</button>`;
};

// يفتح ويقفل في أي وقت، حتى وأنا عليّا السؤال
const micLabel = () => (voice.asking ? 'اسمح للمايك…' : voice.on ? 'اقفل المايك' : 'افتح المايك واتكلم');
const micButton = () =>
  voiceAvailable()
    ? `<button class="mic-button" data-action="toggleMic" aria-pressed="${voice.on}" aria-label="${micLabel()}">${icon(voice.on ? 'ui/mic' : 'ui/micoff')}</button>`
    : '';
const bigMicButton = () =>
  voiceAvailable()
    ? button('toggleMic', `${icon(voice.on ? 'ui/mic' : 'ui/micoff')}<span>${micLabel()}</span>`, {
        data: `aria-pressed="${voice.on}"`,
        style: `${voice.on ? '' : 'plain '}small`,
      })
    : '';
// عشان يعرفوا مين مش سامع مين
const LINKS = {
  on: 'الصوت واصل',
  trying: 'الصوت بيوصل…',
  failed: 'الصوت مش واصل بينكم',
  old: 'محتاج يفتح اللعبة من جديد',
};
const listenRow = () =>
  voiceAvailable()
    ? `<button class="row listen" data-action="toggleListening" aria-pressed="${voice.listening}"><span>اسمع الباقي<small>اقفلها لو قاعدين في نفس الأوضة</small></span><b>${voice.listening ? 'شغال' : 'مقفول'}</b></button>`
    : '';

const codeLine = () =>
  `<div class="code-line"><button class="room-code" data-action="openRoomMenu">${icon('ui/many')}<span>كود القعدة</span>${spaced(session.view.code)}<u>ادعي حد</u></button>${micButton()}${chatButton()}</div>`;

// كل اللي بعت كذا رسالة ورا بعض، اسمه يظهر مرة
function chatPage() {
  const { chat = [], phase, players } = session.view;
  const closed = CHAT.closedIn.includes(phase);
  const message = ({ id, by, name, text }, i) => {
    const mine = by === profile.id;
    const first = chat[i - 1]?.by !== by;
    const player = players.find((p) => p.id === by);
    return `<div class="message${mine ? ' mine' : ''}${first ? ' first' : ''}" data-id="${id}">${first && !mine ? `${player ? avatar(player) : ''}<b>${escapeHtml(player?.name ?? name)}</b>` : ''}<p dir="auto">${escapeHtml(text)}</p></div>`;
  };
  return `
    ${bar('الشات', { note: 'بيتمسح لما القعدة تخلص', extra: micButton() })}
    <div class="messages" id="live"><!--live-->${chat.length ? chat.map(message).join('') : '<p class="soft center">لسه محدش كتب حاجة. ابدأ إنت!</p>'}<!--/live--></div>
    ${closed ? '<p class="note">الشات بيقف وقت السؤال، ويرجع بعد الإجابة.</p>' : ''}
    <form class="chat-form" data-form="chat">
      <input id="chat-text" data-room="chat" maxlength="${CHAT.length}" autocomplete="off" enterkeyhint="send" value="${escapeHtml(session.chatDraft)}" placeholder="اكتب رسالة" aria-label="اكتب رسالة"${closed ? ' disabled' : ''}>
      <button class="btn"${closed ? ' disabled' : ''}>ابعت</button>
    </form>`;
}

function menuPage() {
  const { view } = session;
  const row = (p, i) => `
    <div class="row${p.online ? '' : ' off'}">${avatar(p)}<span>${escapeHtml(p.name)}<small${p.away || p.exits > 0 ? ' class="warn"' : ''}>${[isMe(i) && 'إنت', isMicOn(p.id) && 'المايك مفتوح', voiceAvailable() && LINKS[linkOf(p.id)], i === view.host && 'صاحب القعدة', p.away ? 'بره اللعبة' : !p.online && 'فاصل', p.exits > 0 && `خرج ${p.exits === 1 ? 'مرة' : p.exits === 2 ? 'مرتين' : `${p.exits} مرات`}`].filter(Boolean).join('، ')}</small></span>
      ${session.isHost && !isMe(i) ? `<button data-action="kickPlayer" data-id="${escapeHtml(p.id)}">خرّج</button>` : ''}</div>`;
  return `
    ${bar('القعدة', { note: `${view.players.length} في القعدة`, sound: true, extra: micButton() })}
    <div class="big-code"><p>كود القعدة</p>${spaced(view.code)}</div>
    ${shareButton()}
    ${listenRow()}
    <div class="roster">${view.players.map(row).join('')}</div>
    <div class="grow"></div>
    ${leave()}`;
}

function top() {
  const { players, turn, question, phase } = session.view;
  const active = question && phase !== 'choosing' ? question.answeredBy : turn;
  return `<div class="top">${inTeams(session.view) ? teamStrip(active) : strip(players.map(withMic), active)}</div>`;
}

// اللي مش عليه الدور: مين بيعمل إيه دلوقتي
const doing = (i, title, note = '', time = '') =>
  `<div class="doing">${avatar(session.view.players[i])}<div><h1>${title}</h1>${note ? `<p class="soft">${note}</p>` : ''}</div>${time}</div>`;

// «دورك الجاي» للي عليه الدور بعد السؤال ده، وفي الفرق لزميله
function upNext() {
  const { next, question } = session.view;
  if (next < 0 || isMe(question?.answeredBy)) return '';
  if (isMe(next)) return '<div class="up-next">دورك الجاي</div>';
  return sameTeam(session.view, next, session.me) ? `<div class="up-next">الجاي ${nameOf(next)} من فرقتك</div>` : '';
}

const reactions = () =>
  `<div class="reactions">${REACTIONS.slice(0, FIRST_EMOJI)
    .map((text, i) => `<button data-action="roomReact" data-kind="${i}">${text}</button>`)
    .join('')}</div>`;

// ---------- اختيار القسم والصعوبة ----------

function choosingNow(player) {
  const { turn, browsing } = session.view;
  if (player.away) return [`${nameOf(turn)} بره اللعبة`, 'لو الوقت خلص، الدور هيعدّي.'];
  if (!player.online) return [`${nameOf(turn)} نته فصل`, 'لو ما رجعش، الدور هيعدّي.'];
  if (browsing) return [`${nameOf(turn)} اختار ${getCategory(browsing).name}`, 'وبيختار الصعوبة'];
  return [`${nameOf(turn)} بيختار القسم`, `السؤال ${player.answered + 1} من ${player.quota}`];
}

function choosingView() {
  const { turn, players } = session.view;
  const player = players[turn];
  if (!isMe(turn)) {
    return `
      ${top()}
      ${doing(turn, ...choosingNow(player), clock())}
      ${player.online ? `<div class="watching">${categoryTiles(availableCategories(session.view, player), player.impossibleCount, '', { chosen: session.view.browsing, group: getCategory(session.view.browsing)?.group ?? session.view.browsingGroup })}</div>` : '<div class="grow"></div>'}
      ${reactions()}
      ${session.isHost ? button('skipTurn', 'عدّي دوره', { style: 'plain small' }) : ''}
      ${upNext()}`;
  }
  if (session.category)
    return `
      ${bar(getCategory(session.category).name, { note: 'اختار الصعوبة', extra: clock() })}
      ${levelButtons('roomLevel', ROOM_CHOICE_POINTS)}`;
  return `
    ${
      session.group
        ? bar(groupTitle(session.group), { note: questionNumber(player.answered + 1, player.quota), extra: clock() })
        : bar(`دورك يا ${escapeHtml(player.name)}`, {
            note: `${questionNumber(player.answered + 1, player.quota)}، ومعاك ${player.score}`,
            player,
            back: false,
            extra: clock(),
          }) + progress(player.answered + 1, player.quota)
    }
    ${categoryTiles(availableCategories(session.view, player), player.impossibleCount, 'roomCategory', { group: session.group, tab: 'roomGroup' })}`;
}

// ---------- السؤال ----------

function roomCard({ mini = false, time = true } = {}) {
  const { question: q } = session.view;
  return card(q.text, {
    category: q.category,
    level: q.level,
    points: q.points,
    extra: !mini && time ? clock() : '',
    mini,
  });
}

const options = (q, mine) => `
  <div class="options${mine ? '' : ' two'}">${q.choices
    .map((c, i) => {
      if (c === null) return mine ? '' : '<div class="gone" aria-hidden="true"></div>';
      return mine
        ? `<button data-action="roomPick" data-position="${i}">${letter(i)}<span>${c}</span></button>`
        : `<div>${c}</div>`;
    })
    .join('')}</div>`;

const typing = (q) => `
  <form class="type-box" data-form="roomAnswer">
    <input id="room-answer" data-room="draft" maxlength="60" autocomplete="off" enterkeyhint="send" value="${escapeHtml(session.draft)}" placeholder="اكتب إجابتك" aria-label="اكتب إجابتك">
    <button class="btn">ابعت <b dir="ltr">${signed(q.points)}</b></button>
  </form>
  ${button('roomShowChoices', `وريني الاختيارات <b dir="ltr">${signed(q.choicePoints)}</b>`, { style: 'plain small' })}`;

function helps(q) {
  const { usedHelps } = session.view.players[session.me];
  if (q.via) return '';
  const help = (id, label, blocked) =>
    `<button data-action="roomHelp" data-help="${id}"${usedHelps[id] || blocked ? ' disabled' : ''}>${icon(`help/${id}`)}${label}</button>`;
  return `<div class="helps">
    ${help('removeTwo', 'حذف إجابتين', !q.choices)}${help('passOn', 'لبّس صاحبك', q.doubled)}${help('double', 'الضعف', q.doubled)}
  </div>`;
}

function passTo() {
  const others = session.view.players.map((p, i) =>
    isMe(i) || !p.online || sameTeam(session.view, i, session.me)
      ? ''
      : `<button data-action="roomPassTo" data-player="${i}">${avatar(p)}${escapeHtml(p.name)}</button>`,
  );
  return `${bar('هتلبّسها لمين؟')}${roomCard({ mini: true })}<div class="people">${others.join('')}</div>`;
}

function questionPhase() {
  const { question: q, turn } = session.view;
  const mine = isMe(q.answeredBy);
  if (mine && session.passing) return passTo();
  if (mine) {
    const notes = { steal: 'خطفت السؤال!', passOn: `${nameOf(turn)} لبّسك السؤال!` };
    const note = notes[q.via] ?? (q.doubled ? 'السؤال ده بالضعف!' : q.auto ? 'وقت الاختيار خلص، فاخترنا لك إحنا.' : '');
    return `${top()}${note ? `<div class="note">${note}</div>` : ''}${roomCard()}${q.choices ? options(q, true) : typing(q)}${helps(q)}`;
  }
  const notes = { steal: 'خطف السؤال', passOn: `${nameOf(turn)} لبّسه السؤال` };
  const removed = q.choices?.includes(null) && !q.via;
  const mate = sameTeam(session.view, q.answeredBy, session.me) ? 'من فرقتك، قول له لو عارف' : '';
  const note =
    notes[q.via] ??
    (q.doubled
      ? 'استخدم «الضعف»'
      : removed
        ? 'استخدم «حذف إجابتين»'
        : mate || (q.auto ? 'اتأخر، فالسيستم اختار له' : ''));
  return `
    ${top()}
    ${doing(q.answeredBy, `${nameOf(q.answeredBy)} ${session.view.players[q.answeredBy].away ? 'بره اللعبة!' : q.typing && !q.choices ? 'بيكتب…' : 'بيفكر'}`, note, clock())}
    ${roomCard({ time: false })}
    ${q.choices ? options(q, false) : ''}
    ${reactions()}
    ${upNext()}`;
}

// الاختيار نص من ملفات الأسئلة، واللي اتكتب لازم يعدي على escapeHtml
const wrongAnswer = (q) => (q.wrongIsChoice ? q.wrong : escapeHtml(q.wrong));

const wrongTitle = (q) =>
  q.reason === 'away'
    ? isMe(q.answeredBy)
      ? 'خرجت، فالسؤال ضاع'
      : `${nameOf(q.answeredBy)} خرج، فالسؤال ضاع`
    : q.reason === 'time'
      ? 'الوقت خلص'
      : isMe(q.answeredBy)
        ? 'إجابتك غلط'
        : `${nameOf(q.answeredBy)} غلط`;

// لحظة قبل الخطف، الكل يشوف اختار إيه
function revealPhase() {
  const { question: q } = session.view;
  const player = session.view.players[q.answeredBy];
  return `
    <div class="outcome">${avatar(player)}<h1>${wrongTitle(q)}</h1><b dir="ltr">${signed(q.lastPoints)}</b></div>
    <div class="answer"><p>${q.text}</p>${q.wrong ? `<b>جاوب: ${wrongAnswer(q)}</b>` : ''}</div>`;
}

function stealPhase() {
  const { question: q } = session.view;
  const canSteal = q.thieves.includes(session.me);
  const claimed = q.claimed.includes(session.me);
  return `
    ${clock('big')}
    <div class="steal-title"><h1>${wrongTitle(q)}</h1>${q.wrong ? `<p>جاوب «${wrongAnswer(q)}»</p>` : ''}</div>
    ${roomCard({ mini: true })}
    ${
      canSteal
        ? `<div class="grab">${rays}<button data-action="roomSteal"${claimed ? ' disabled' : ''}>${icon('ui/bolt')}${claimed ? 'استنى' : 'اخطف'}</button></div>
           <p class="center soft">أسرع واحد ياخده. الغلط <b dir="ltr">${signed(-LEVELS[q.level].otherPenalty)}</b> ويضيع سؤال.</p>`
        : `<div class="grow"></div>${waiting(sameTeam(session.view, q.answeredBy, session.me) && q.thieves.length ? 'الفرق التانية بس اللي تخطف…' : 'مستنيين حد يخطف…')}<div class="grow"></div>`
    }`;
}

function votePhase() {
  const { question: q } = session.view;
  const mine = isMe(q.answeredBy);
  const voted = q.voted.includes(session.me);
  const buttons = `<h2 class="center">تتحسب صح؟</h2><div class="pair">${button('roomVote', 'أيوه، صح', { data: 'data-yes="1"', style: 'ok' })}${button('roomVote', 'لا، غلط', { data: 'data-yes=""', style: 'bad' })}</div>`;
  return `
    ${top()}${roomCard()}
    <div class="compare">
      <div class="answer"><p>${mine ? 'إنت كتبت' : `${nameOf(q.answeredBy)} كتب`}</p><b>${escapeHtml(q.typed)}</b></div>
      <div class="answer"><p>الإجابة</p><b>${q.answer}</b></div>
    </div>
    ${mine ? waiting('الباقيين بيصوّتوا على إجابتك…') : sameTeam(session.view, q.answeredBy, session.me) ? waiting('الفرق التانية بتصوّت…') : voted ? waiting('صوتك وصل. مستنيين الباقيين…') : buttons}`;
}

function resultPhase() {
  const { question: q, players } = session.view;
  const teams = activeTeams(session.view);
  const climb = inTeams(session.view)
    ? climbed(
        teams.map((t) => teamScore(session.view, t)),
        teams.indexOf(players[q.answeredBy].team),
        q.points,
      )
    : climbed(
        players.map((p) => p.score),
        q.answeredBy,
        q.points,
      );
  const total = inTeams(session.view) ? teamTotal(players[q.answeredBy].team) : undefined;
  const extra = [
    q.typed && `اتكتبت: ${escapeHtml(q.typed)}`,
    q.voteResult && `التصويت: ${q.voteResult.yes} صح، ${q.voteResult.no} غلط`,
  ].filter(Boolean);
  return `
    ${outcome({ player: players[q.answeredBy], question: q, text: q.text, answer: q.answer, total, climb, extra: extra.map((t) => `<p>${t}</p>`).join('') })}
    ${button('roomNext', `كمّلوا${go()}`)}`;
}

const finalPhase = () =>
  session.isHost && session.showTopics
    ? topicsPage(session.view.categories, 'تمام كده')
    : `
  ${inTeams(session.view) ? teamsSummary() : winnersSummary()}
  <div class="grow"></div>
  ${session.isHost ? topicsRow(topicsSummary(session.view.categories)) + button('startRoom', 'دور جديد بنفس الناس') : waiting(`لو عايزين دور تاني، ${nameOf(session.view.host)} يبدأه.`)}
  ${myLook()}
  ${leave()}`;

const PHASES = {
  lobby: lobbyView,
  choosing: choosingView,
  question: questionPhase,
  reveal: revealPhase,
  steal: stealPhase,
  vote: votePhase,
  result: resultPhase,
  final: finalPhase,
};

// صاحب القعدة فاتح صفحة جوه، فالمايك يفضل قدامه
const lobbyPage = () => session.isHost && (session.showSettings || session.showTopics || session.showTeams);

// الحالة بتوصل قبل ما صاحب القعدة يسجّل اللي لسه داخل
const joined = () => Boolean(session.view) && session.me >= 0;

export function roomView() {
  if (session.status === 'entry') return state.invite ? invitedView() : entryView();
  if (!joined()) return connectingView();
  const lost =
    session.status === 'lost'
      ? `<div class="note" role="status">${session.hostGone ? `${nameOf(session.view.host)} نته فصل. لو ما رجعش خلال دقيقة، حد تاني هيمسك القعدة.` : 'الاتصال قطع. بنحاول نرجّعه…'}</div>`
      : '';
  const silent = isSilent()
    ? `<button class="note" data-action="hearMe">دوس هنا عشان موبايلك ينبّهك لما دورك ييجي${icon('ui/sound')}</button>`
    : '';
  if (session.showChat) return lost + chatPage();
  if (session.showMenu) return lost + menuPage();
  return lost + silent + (session.view.phase === 'lobby' && !lobbyPage() ? '' : codeLine()) + PHASES[session.view.phase]();
}

export function roomTheme() {
  if (!joined() || session.showMenu || session.showChat) return 'light';
  const { phase, question } = session.view;
  // اتلبّس لي: الشاشة تفضل حمرا لحد ما أجاوب
  if (phase === 'question' && question.via === 'passOn' && isMe(question.answeredBy)) return 'bad';
  if (phase === 'result') return question.correct ? 'ok' : 'navy';
  if (phase === 'final' && session.showTopics) return 'light';
  return ['reveal', 'steal', 'final'].includes(phase) ? 'navy' : 'light';
}

// بيتغير لما الشاشة تتغير فعلًا، عشان حركة الدخول ما تشتغلش مع كل تحديث
export function roomKey() {
  const { view, status, category, passing, showSettings, showMenu, showChat, showTopics } = session;
  if (!joined()) return `room ${status}`;
  return [
    'room',
    view.phase,
    view.players[view.turn]?.id,
    view.players[view.question?.answeredBy]?.id,
    view.players[view.turn]?.answered,
    category,
    passing,
    showSettings,
    showMenu,
    showChat,
    showTopics,
    session.group,
  ].join('|');
}
