import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';
import { sendSettings, session } from '../../room/room.service.js';

const NUMBERS_ONLY = (value) => (value === '' || Number.isNaN(Number(value)) ? value : Number(value));

export const settingsActions = {
  openSettings() {
    if (state.screen === 'room') session.showSettings = true;
    else state.screen = 'settings';
  },
  // نفس الزرار في الموبايل الواحد والأونلاين
  setSetting({ setting, value }) {
    if (state.screen === 'room') sendSettings({ [setting]: NUMBERS_ONLY(value) });
    else state[setting] = NUMBERS_ONLY(value);
    return KEEP_SCROLL;
  },
  closeSettings() {
    state.screen = 'setup';
  },
};
