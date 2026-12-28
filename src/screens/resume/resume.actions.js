import { leaveRoomScreen, startFresh, state } from '../../core/state.js';
import { closeSavedRoom, resumeRoom, savedRoom } from '../../room/room.service.js';

// بتتنادى لما اللعبة تتفتح من جديد، مش لما يرجع من مكالمة أو تطبيق تاني
export function askToResume() {
  const unfinishedGame = Array.isArray(state.players[0]?.history) && !['final', 'room'].includes(state.screen);
  if (state.screen === 'resume' && (state.resumeTo !== 'room' || savedRoom())) return;
  if ((state.screen === 'room' && savedRoom()) || (unfinishedGame && state.screen !== 'resume')) {
    state.resumeTo = state.screen;
    state.screen = 'resume';
  } else leaveRoomScreen();
}

export const resumeActions = {
  resumeGame() {
    state.screen = state.resumeTo;
    if (state.screen === 'room') resumeRoom();
  },
  leaveOldGame() {
    if (state.resumeTo !== 'room') return startFresh();
    closeSavedRoom();
    leaveRoomScreen();
  },
};
