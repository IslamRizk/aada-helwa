// كل واحد يختار شكله: لاعب في الموبايل الواحد، أو صاحب الموبايل في الأونلاين
import { state } from '../../core/state.js';
import { icon } from '../../services/icons.service.js';
import { BACKGROUNDS, PEOPLE, backgroundOf, face, isPhoto, personOf, withPerson } from '../../shared/avatars.js';
import { bar, button } from '../../shared/components.js';
import { escapeHtml } from '../../shared/text.js';
import { faceOwner } from './face.actions.js';

// زرار بيفتح الكاميرا أو الصور. capture: الكاميرا الأمامية على طول
const photoButton = (name, label, capture = '') => `
  <label class="btn plain small">${icon(`ui/${name}`)}${label}<input type="file" accept="image/*" data-photo${capture}></label>`;

export function faceView() {
  const { avatar, name } = faceOwner();
  const photo = isPhoto(avatar);
  const colors = BACKGROUNDS.map(
    (color, i) =>
      `<button data-action="pickBackground" data-option="${i}" aria-label="خلفية ${i + 1}" aria-pressed="${backgroundOf(avatar) === i}" style="background:${color}"></button>`,
  );
  const people = Array.from(
    { length: PEOPLE },
    (_, i) =>
      `<button data-action="pickLook" data-option="${i}" aria-label="شخصية ${i + 1}" aria-pressed="${personOf(avatar) === i}">${face(withPerson(avatar, i))}</button>`,
  );
  return `
    ${bar('اختار شكلك')}
    <div class="face-now">${face(avatar)}
      <div><input id="face-name" class="name-box" data-face-name maxlength="18" autocomplete="off" value="${escapeHtml(name)}" placeholder="الاسم" aria-label="الاسم">
      ${photo ? '<p class="soft">صورتك بتظهر للي بيلعبوا معاك بس</p>' : `<div class="colors">${colors.join('')}</div>`}</div>
    </div>
    <div class="pair">${photoButton('camera', 'صوّر سيلفي', ' capture="user"')}${photoButton('image', 'من صورك')}</div>
    ${state.photoProblem ? `<p class="note error" role="alert">${state.photoProblem}</p>` : ''}
    <h3>أو اختار شخصية</h3>
    <div class="looks">${people.join('')}</div>
    <div class="face-go">
      <button class="dice" data-action="randomLook" aria-label="شكل عشوائي">${icon('ui/dice')}</button>
      ${button('back', 'تمام كده')}
    </div>`;
}
