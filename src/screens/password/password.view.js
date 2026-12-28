export const passwordView = () => `
  <form class="gate">
    <h1 style="font-size:36px">الباسورد</h1>
    <label for="password">اكتب الباسورد عشان اللعبة تبدأ.</label>
    <input id="password" type="password" inputmode="numeric" autocomplete="off" enterkeyhint="go" required>
    <p id="password-error" role="alert"></p>
    <button class="go">ابدأ اللعب</button>
    <button type="button" data-action="backToSetup">ارجع</button>
  </form>`;
