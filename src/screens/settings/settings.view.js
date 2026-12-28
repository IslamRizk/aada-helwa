import { state } from '../../core/state.js';
import { bar, button } from '../../shared/components.js';
import { GAME_SETTINGS, settingsForm } from './settings.js';

export const settingsView = () => `
  ${bar('إعدادات اللعبة')}
  ${settingsForm(GAME_SETTINGS, state)}
  <div class="grow"></div>
  ${button('back', 'تمام كده')}`;
