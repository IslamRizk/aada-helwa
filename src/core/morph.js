// بيغيّر في الشاشة الحاجات اللي اتغيرت بس، بدل ما يمسحها ويرسمها من الأول. من غيره الشاشة بتترعش
// مع كل حركة من لاعب تاني، والصور بتتحمل تاني، واللي بيكتب بيخرج من الخانة

// نفس العنصر؟ النوع، والـid، وأول class، وزرار إيه
const KEY_ATTRIBUTES = ['id', 'data-action', 'data-category', 'data-player', 'data-kind', 'data-id'];
const keyOf = (node) =>
  node.nodeType === 1
    ? [node.nodeName, node.classList[0], ...KEY_ATTRIBUTES.map((name) => node.getAttribute(name))].join('|')
    : node.nodeName;

function syncAttributes(from, to) {
  for (const { name } of [...from.attributes]) if (!to.hasAttribute(name)) from.removeAttribute(name);
  for (const { name, value } of to.attributes) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
}

function syncNode(from, to, newView) {
  if (from.isEqualNode(to) && from.nodeName !== 'INPUT') return;
  if (from.nodeType !== 1) {
    if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
    return;
  }
  if (from.id === 'live') return; // بيتغير لوحده: رسايل الشات، شوف updateLive في render.js
  // اللي بيتكتب دلوقتي ما نلمسهوش، غير لو الشاشة نفسها اتغيرت
  if (from.nodeName === 'INPUT' && (newView || from !== document.activeElement)) {
    const value = to.getAttribute('value') ?? '';
    if (from.value !== value) from.value = value;
  }
  syncAttributes(from, to);
  syncChildren(from, to, newView);
}

function syncChildren(from, to, newView, onAdd) {
  let old = from.firstChild;
  for (const wanted of [...to.childNodes]) {
    const key = keyOf(wanted);
    let same = old;
    // المسافات بين العناصر ما ندوّرش عليها بعيد، عشان ما تشيلش عناصر سليمة في السكة
    if (wanted.nodeType !== 1) same = old && keyOf(old) === key ? old : null;
    while (same && keyOf(same) !== key) same = same.nextSibling;
    if (!same) {
      from.insertBefore(wanted, old);
      if (wanted.nodeType === 1) onAdd?.(wanted);
      continue;
    }
    // اللي قبله اتشال من الشاشة الجديدة
    while (old !== same) {
      const next = old.nextSibling;
      old.remove();
      old = next;
    }
    old = same.nextSibling;
    syncNode(same, wanted, newView);
  }
  while (old) {
    const next = old.nextSibling;
    old.remove();
    old = next;
  }
}

// newView: شاشة جديدة فعلًا، مش تحديث لنفس الشاشة. اللي بيدخل جديد بس هو اللي بياخد حركة الدخول
export function morph(screen, html, newView = false) {
  const template = document.createElement('template');
  if (!template.content) {
    screen.innerHTML = html; // الاختبارات
    return;
  }
  template.innerHTML = html;
  syncChildren(screen, template.content, newView, (added) => newView && added.classList.add('enter'));
}
