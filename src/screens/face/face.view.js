// كل واحد يعمل وشه: لاعب في الموبايل الواحد، أو صاحب الموبايل في الأونلاين
import { state } from '../../core/state.js';
import { icon } from '../../services/icons.service.js';
import { PARTS, cleanAvatar, face, withPart } from '../../shared/avatars.js';
import { bar, button } from '../../shared/components.js';
import { escapeHtml } from '../../shared/text.js';
import { faceOwner } from './face.actions.js';

export function faceView() {
  const { avatar, name } = faceOwner();
  const code = cleanAvatar(avatar);
  const part = state.facePart ?? 0;
  const tabs = PARTS.map(
    (p, i) => `<button data-action="facePart" data-part="${i}" aria-pressed="${i === part}">${p.name}</button>`,
  );
  const looks = PARTS[part].options.map(
    (o, i) =>
      `<button data-action="pickLook" data-option="${i}" aria-label="${o.name}" aria-pressed="${Number(code[part]) === i}">${face(withPart(code, part, i))}</button>`,
  );
  return `
    ${bar('اعمل وشك')}
    <div class="face-now">${face(code)}
      <input id="face-name" class="name-box" data-face-name maxlength="18" autocomplete="off" value="${escapeHtml(name)}" placeholder="الاسم" aria-label="الاسم"></div>
    <div class="tabs">${tabs.join('')}</div>
    <div class="looks">${looks.join('')}</div>
    <div class="grow"></div>
    <div style="display:flex;gap:10px">
      <button class="dice" data-action="randomLook" aria-label="شكل عشوائي">${icon('ui/dice')}</button>
      ${button('back', 'تمام كده')}
    </div>`;
}
