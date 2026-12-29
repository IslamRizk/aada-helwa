import { render } from '../../core/render.js';
import { state } from '../../core/state.js';
import { isCorrectPassword } from '../../services/password.service.js';
import { playSound } from '../../services/sound.service.js';
import { startHosting } from '../room/room.actions.js';
import { startWithNamedPlayers } from '../setup/setup.actions.js';

export const passwordActions = {
  backToSetup() {
    state.screen = state.passwordFor === 'room' ? 'room' : 'topics';
    state.passwordFor = '';
  },
};

export async function submitPassword() {
  const input = document.getElementById('password');
  const error = document.getElementById('password-error');
  error.textContent = '';
  const correct = await isCorrectPassword(input.value);
  if (state.screen !== 'password') return; // داس رجوع قبل ما الفحص يخلص
  if (correct) {
    if (state.passwordFor === 'room') startHosting();
    else startWithNamedPlayers();
    render();
    return;
  }
  input.value = '';
  error.textContent = 'الباسورد غلط، جرب تاني.';
  input.focus();
  playSound('wrong');
}
