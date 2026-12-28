import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';
import { profile, saveProfile } from '../../room/room.service.js';
import { randomAvatar, withPart } from '../../shared/avatars.js';

export const faceOwner = () => (state.faceOf === 'me' ? profile : state.players[state.faceOf]);

export const faceActions = {
  openFace({ player }) {
    state.faceOf = player === 'me' ? 'me' : Number(player);
    state.facePart = 0;
    state.screen = 'face';
  },
  closeFace() {
    if (state.faceOf === 'me') saveProfile();
    state.screen = state.faceOf === 'me' ? 'room' : 'setup';
  },
  facePart({ part }) {
    state.facePart = Number(part);
    return KEEP_SCROLL;
  },
  pickLook({ option }) {
    faceOwner().avatar = withPart(faceOwner().avatar, state.facePart, option);
    return KEEP_SCROLL;
  },
  randomLook() {
    faceOwner().avatar = randomAvatar();
    return KEEP_SCROLL;
  },
};
