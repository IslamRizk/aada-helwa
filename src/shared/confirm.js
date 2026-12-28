// سؤال تأكيد فوق الشاشة. onYes بتتنفذ لو داس على الزرار الأول، والشاشة بتترسم بعدها
let pending = null;

export function ask({ title, note = '', yes, no = 'لا، ارجع' }, onYes) {
  closeAsk();
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `
    <h2>${title}</h2>
    <p>${note}</p>
    <div class="stack">
      <button class="btn" data-action="confirmYes">${yes}</button>
      <button class="btn plain" data-action="confirmNo">${no}</button>
    </div>`;
  dialog.addEventListener('close', () => {
    if (pending?.dialog === dialog) pending = null;
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
  pending = { dialog, onYes };
}

export function closeAsk() {
  const open = pending;
  pending = null;
  open?.dialog.close();
  return Boolean(open);
}

export function answerYes() {
  const run = pending?.onYes;
  closeAsk();
  return run?.();
}
