// قواعد الفرق في الأونلاين. بتشتغل على الروم نفسها وعلى اللي بيتبعت للموبايلات (نفس أسامي الحقول)
import { ROOM_TEAMS } from '../core/config.js';

const MIN_MEMBERS = 2;
const MAX_QUESTIONS = 20;
const NICE_COUNTS = [6, 10, 15, 20];
const ANY_COUNTS = [10, 15, 20]; // لو مفيش رقم يتقسم بالتساوي

export const NO_TEAM = -1;
export const inTeams = (room) => Boolean(room.settings.teams);
export const membersOf = (room, team) => room.players.map((_, i) => i).filter((i) => room.players[i].team === team);
export const activeTeams = (room) => ROOM_TEAMS.map((_, team) => team).filter((team) => membersOf(room, team).length);
export const mostTeams = (room) => Math.min(ROOM_TEAMS.length, Math.floor(room.players.length / MIN_MEMBERS));

export const sameTeam = (room, a, b) =>
  inTeams(room) && room.players[a].team !== NO_TEAM && room.players[a].team === room.players[b].team;

// الاسم زي ما اتكتب، فلازم يعدي على escapeHtml قبل ما يترسم
export const nameOfTeam = (room, team) => room.teamNames?.[team]?.trim() || ROOM_TEAMS[team].name;

// leftScores: نقط اللي خرجوا من الفرقة، بتفضل لها
export const teamScore = (room, team) =>
  membersOf(room, team).reduce((sum, i) => sum + room.players[i].score, room.leftScores?.[team] ?? 0);

// اللي ناقص قبل ما يبدأوا، أو '' لو كله تمام
export function teamsProblem(room) {
  if (room.players.length < 2 * MIN_MEMBERS) return `محتاجين ${2 * MIN_MEMBERS} على الأقل`;
  if (membersOf(room, NO_TEAM).length) return 'فيه حد من غير فرقة';
  const teams = activeTeams(room);
  if (teams.length < 2) return 'محتاجين فرقتين على الأقل';
  if (teams.some((team) => membersOf(room, team).length < MIN_MEMBERS)) return 'كل فرقة فيها اتنين على الأقل';
  return '';
}

const divisor = (a, b) => (b ? divisor(b, a % b) : a);
const multiple = (a, b) => (a * b) / divisor(a, b);
const nearest = (list, target) => list.reduce((best, n) => (Math.abs(n - target) < Math.abs(best - target) ? n : best));

// أعداد الأسئلة للفرقة اللي تتقسم بالتساوي على اللي في كل فرقة: 3 و2 يطلع 6 و12 و18
export function teamCounts(room) {
  const step = activeTeams(room)
    .map((team) => membersOf(room, team).length)
    .reduce(multiple, 1);
  const all = [];
  for (let n = step; n <= MAX_QUESTIONS; n += step) if (n >= 4) all.push(n);
  if (!all.length) return ANY_COUNTS;
  return all.length <= 4 ? all : [...new Set(NICE_COUNTS.map((n) => nearest(all, n)))];
}

export const teamQuestions = (room) => nearest(teamCounts(room), room.settings.teamQuestions || 10);

// كل لاعب هياخد كام سؤال
export function quotas(room) {
  if (!inTeams(room)) return room.players.map(() => room.settings.questionsPerPlayer);
  const count = teamQuestions(room);
  const result = room.players.map(() => 0);
  for (const team of activeTeams(room)) {
    const members = membersOf(room, team);
    members.forEach((i, place) => {
      result[i] = Math.floor(count / members.length) + (place < count % members.length ? 1 : 0);
    });
  }
  return result;
}

const hasQuestions = ({ answered, quota }) => answered < quota;

// مين عليه الدور بعد room.turn؟ -1 يعني خلصت. في الفرق: واحد من دي وواحد من دي
export function nextPlayer(room) {
  const { players, turn } = room;
  if (!inTeams(room)) {
    for (let step = 1; step <= players.length; step++) {
      const i = (turn + step) % players.length;
      if (hasQuestions(players[i])) return i;
    }
    return -1;
  }
  const teams = activeTeams(room);
  const current = teams.indexOf(players[turn].team);
  for (let step = 1; step <= teams.length; step++) {
    const team = teams[(current + step) % teams.length];
    const members = membersOf(room, team);
    const last = members.indexOf(room.lastInTeam?.[team] ?? members.at(-1));
    for (let j = 1; j <= members.length; j++) {
      const i = members[(last + j) % members.length];
      if (hasQuestions(players[i])) return i;
    }
  }
  return -1;
}

// اللي يدخل في نص اللعب يروح لأصغر فرقة
export const smallestTeam = (room) =>
  activeTeams(room).sort((a, b) => membersOf(room, a).length - membersOf(room, b).length)[0] ?? NO_TEAM;

// المساعدات للفرقة كلها: لو واحد استخدمها، خلصت عند زمايله
export function usedHelpsOf(room, i) {
  if (!inTeams(room)) return room.players[i].usedHelps;
  return Object.assign({}, ...membersOf(room, room.players[i].team).map((m) => room.players[m].usedHelps));
}
