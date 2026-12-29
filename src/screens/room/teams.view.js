// شاشات الفرق في الأونلاين: التقسيم، شريط النقط، والنتيجة
import { ROOM_TEAMS, TEAM_NAME_LENGTH } from '../../core/config.js';
import { session } from '../../room/room.service.js';
import {
  NO_TEAM,
  activeTeams,
  membersOf,
  mostTeams,
  nameOfTeam,
  quotas,
  teamCounts,
  teamQuestions,
  teamScore,
  teamsProblem,
} from '../../room/teams.js';
import { leaders } from '../../core/stats.js';
import { icon } from '../../services/icons.service.js';
import { avatar, bar, button, crown } from '../../shared/components.js';
import { escapeHtml, formatPoints, formatQuestions } from '../../shared/text.js';
import { awardsList, winnerFaces } from '../final/final.view.js';

export const teamName = (team) => escapeHtml(nameOfTeam(session.view, team));
const colors = (team) => `--team:${ROOM_TEAMS[team].color};--on-team:${ROOM_TEAMS[team].text}`;

export const teamTotal = (team) => `${teamName(team)} <span dir="ltr">${teamScore(session.view, team)}</span>`;

// ---------- التقسيم ----------

// صاحب القعدة يسحب، أو يدوس على اللاعب وبعده على الفرقة. الباقي بيتفرج
const member = (i, editable) => {
  const player = session.view.players[i];
  const content = `${avatar(player)}<span>${escapeHtml(player.name)}</span>`;
  if (!editable) return `<div class="member">${content}</div>`;
  return `<button class="member" data-action="holdPlayer" data-player="${i}" data-drag="${i}" aria-pressed="${session.held === i}">${content}</button>`;
};

const nameInput = (team) => `
  <label>${icon('ui/edit')}<input id="team-name-${team}" data-room="teamName" data-team="${team}" maxlength="${TEAM_NAME_LENGTH}" autocomplete="off" enterkeyhint="done" value="${escapeHtml(session.view.teamNames[team])}" placeholder="${ROOM_TEAMS[team].name}" aria-label="اسم ${ROOM_TEAMS[team].name}"></label>`;

function teamCard(team, counts, editable) {
  const { view, held } = session;
  const members = membersOf(view, team);
  const mine = members.map((i) => counts[i]);
  const each = [...new Set(mine)].sort((a, b) => a - b).map(formatQuestions);
  const remove = editable && !members.length && view.settings.teamCount > 2;
  return `
    <section class="team" data-team="${team}" style="${colors(team)}"${editable && held >= 0 ? ' data-action="putInTeam"' : ''}>
      <header>${editable ? nameInput(team) : `<h2>${teamName(team)}</h2>`}
        ${!teamsProblem(view) ? `<span>${each.join(' أو ')} لكل واحد</span>` : ''}
        ${remove ? `<button data-action="removeTeam" data-team="${team}" aria-label="شيل ${ROOM_TEAMS[team].name}">${icon('ui/close')}</button>` : ''}</header>
      <div class="members">${members.map((i) => member(i, editable)).join('')}
        ${editable && held >= 0 && !members.includes(held) ? `<button class="member put" data-action="putInTeam" data-team="${team}"><i>${icon('ui/plus')}</i><span>حطه هنا</span></button>` : ''}
        ${!members.length && held < 0 ? '<p>لسه فاضية</p>' : ''}</div>
    </section>`;
}

export function teamsBoard({ editable = false } = {}) {
  const { view } = session;
  const waitingList = membersOf(view, NO_TEAM);
  const counts = quotas(view);
  const cards = Array.from({ length: view.settings.teamCount }, (_, team) => teamCard(team, counts, editable));
  return `
    ${waitingList.length ? `<div class="unassigned" data-team="${NO_TEAM}"><h3>لسه من غير فرقة</h3><div class="members">${waitingList.map((i) => member(i, editable)).join('')}</div></div>` : ''}
    <div class="teams">${cards.join('')}</div>`;
}

export function teamsPage() {
  const { view } = session;
  const problem = teamsProblem(view);
  const count = teamQuestions(view);
  const canAdd = view.settings.teamCount < mostTeams(view);
  const options = teamCounts(view).map(
    (n) =>
      `<button data-action="setSetting" data-setting="teamQuestions" data-value="${n}" aria-pressed="${n === count}">${n}</button>`,
  );
  return `
    ${bar('قسّم الفرق', { note: 'اسحب كل لاعب لفرقته، واكتب اسمها' })}
    ${teamsBoard({ editable: true })}
    <div class="grow"></div>
    ${problem ? '' : `<div class="count"><h2>كل فرقة تاخد كام سؤال؟</h2><div class="seg">${options.join('')}</div></div>`}
    <div class="pair">
      ${button('addTeam', 'زوّد فرقة', { style: 'plain small', disabled: !canAdd })}
      ${button('shuffleTeams', 'قسّمنا عشوائي', { style: 'plain small', disabled: view.players.length < 4 })}
    </div>
    ${button('startRoom', problem || 'ابدأ اللعب', { disabled: Boolean(problem), style: 'hot' })}`;
}

// ---------- وقت اللعب ----------

export function teamStrip(active) {
  const { view } = session;
  const teams = activeTeams(view);
  const first = leaders(teams.map((team) => teamScore(view, team)));
  const chips = teams.map((team, i) => {
    const members = membersOf(view, team);
    return `
      <div class="${members.includes(active) ? 'on' : ''}${first[i] ? ' first' : ''}" style="${colors(team)}">${first[i] ? crown() : ''}
        <span class="faces">${members
          .slice(0, 3)
          .map((i) => avatar(view.players[i]))
          .join('')}</span>${members.some((m) => view.players[m].away) ? '<u class="away">بره</u>' : ''}
        <span><i></i>${teamName(team)}</span><b dir="ltr">${teamScore(view, team)}</b>
      </div>`;
  });
  return `<div class="strip team-strip">${chips.join('')}</div>`;
}

// ---------- النتيجة ----------

export function teamsSummary() {
  const { view } = session;
  const ranked = activeTeams(view)
    .map((team) => ({ team, score: teamScore(view, team) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked.filter((t) => t.score === ranked[0].score);
  const byScore = (team) =>
    membersOf(view, team)
      .map((i) => view.players[i])
      .sort((a, b) => b.score - a.score);
  const row = ({ team, score }) => `
    <div><b>${1 + ranked.filter((t) => t.score > score).length}</b>
      <span>${teamName(team)}<small>${byScore(team)
        .map((p) => `${escapeHtml(p.name)} <span dir="ltr">${p.score}</span>`)
        .join('، ')}</small></span>
      <b dir="ltr">${score}</b></div>`;
  const title =
    best.length > 1 ? `تعادل بين ${best.map((t) => teamName(t.team)).join(' و')}` : `مبروك ${teamName(best[0].team)}!`;
  return `
    ${winnerFaces(byScore(best[0].team))}
    <div class="final-title"><h1>${title}</h1><p>${formatPoints(ranked[0].score)}</p></div>
    <div class="places">${ranked.map(row).join('')}</div>
    ${awardsList()}`;
}
