import { state } from '../../core/state.js';
import { bar } from '../../shared/components.js';

const forRoom = () => state.passwordFor === 'room';

export const passwordView = () => `
  ${bar('باسورد اللعبة')}
  <form class="stack" style="flex:1">
    <div class="grow"></div>
    <label for="password" class="soft center">${forRoom() ? 'ده غير كود القعدة، اللي هيظهر لك بعد ما تتعمل.' : 'اكتبه عشان اللعبة تبدأ.'}</label>
    <input id="password" class="code-box" type="password" inputmode="numeric" autocomplete="off" enterkeyhint="go" required>
    <p id="password-error" role="alert" class="center" style="color:var(--bad);font-weight:700"></p>
    <div class="grow"></div>
    <div class="grow"></div>
    <button class="btn">${forRoom() ? 'اعمل القعدة' : 'ابدأ اللعب'}</button>
  </form>`;
