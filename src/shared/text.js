const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
// أي حاجة اللاعيبة كتبوها لازم تعدي من هنا قبل ما تتحط في HTML
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ENTITIES[c]);

// 1 نقطة، 2 نقطتين، 3 نقط، 11 نقطة
export function formatPoints(n) {
  if (n < 0) return 'ناقص ' + formatPoints(-n);
  if (n === 0) return 'صفر';
  if (n === 1) return 'نقطة';
  if (n === 2) return 'نقطتين';
  return n <= 10 ? `${n} نقط` : `${n} نقطة`;
}

export const joinNames = (players, separator = ' و') => players.map((p) => escapeHtml(p.name)).join(separator);

// +3 أو −1 أو 0
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

// سؤال، سؤالين، 3 أسئلة، 11 سؤال
export function formatQuestions(n) {
  if (n === 1) return 'سؤال';
  if (n === 2) return 'سؤالين';
  return n >= 3 && n <= 10 ? `${n} أسئلة` : `${n} سؤال`;
}
