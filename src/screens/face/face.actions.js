import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';
import { profile, saveProfile } from '../../room/room.service.js';
import { keepPhoto } from '../../services/photos.service.js';
import { isPhoto, randomAvatar, withBackground, withPerson } from '../../shared/avatars.js';
import { cropPhoto } from '../../shared/crop.js';

export const faceOwner = () => (state.faceOf === 'me' ? profile : state.players[state.faceOf]);

export const faceActions = {
  openFace({ player }) {
    state.faceOf = player === 'me' ? 'me' : Number(player);
    state.photoProblem = '';
    state.screen = 'face';
  },
  closeFace() {
    if (state.faceOf === 'me') saveProfile();
    state.screen = state.faceOf === 'me' ? 'room' : 'setup';
  },
  pickLook({ option }) {
    faceOwner().avatar = withPerson(faceOwner().avatar, Number(option));
    return KEEP_SCROLL;
  },
  pickBackground({ option }) {
    faceOwner().avatar = withBackground(faceOwner().avatar, Number(option));
    return KEEP_SCROLL;
  },
  randomLook() {
    faceOwner().avatar = randomAvatar();
    return KEEP_SCROLL;
  },
};

// اتصور سيلفي أو اختار صورة
export async function takePhoto(file) {
  const owner = faceOwner();
  const forMe = state.faceOf === 'me';
  state.photoProblem = '';
  try {
    const canvas = await cropPhoto(file);
    if (!canvas) return;
    const used = [profile, ...state.players, ...state.knownPlayers].map((p) => p.avatar).filter(isPhoto);
    const id = keepPhoto(
      canvas,
      used.map((code) => code.slice(1)),
    );
    if (!id) throw new Error('empty photo');
    owner.avatar = `s${id}`;
    if (forMe && state.screen !== 'face') saveProfile(); // اللعبة بدأت وهو بيظبطها
  } catch {
    state.photoProblem = 'الصورة دي ما فتحتش. جرّب واحدة تانية.';
  }
}
