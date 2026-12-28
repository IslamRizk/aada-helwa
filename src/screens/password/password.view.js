import { state } from '../../core/state.js';

const forRoom = () => state.passwordFor === 'room';

export const passwordView = () => `
  <form class="gate">
    <h1 style="font-size:36px">باسورد اللعبة</h1>
    <label for="password">${forRoom() ? 'ده غير باسورد الروم، اللي هيظهر لك بعد ما الروم تتعمل.' : 'اكتب الباسورد عشان اللعبة تبدأ.'}</label>
    <input id="password" type="password" inputmode="numeric" autocomplete="off" enterkeyhint="go" required>
    <p id="password-error" role="alert"></p>
    <button class="go">${forRoom() ? 'اعمل الروم' : 'ابدأ اللعب'}</button>
    <button type="button" data-action="backToSetup">ارجع</button>
  </form>`;
