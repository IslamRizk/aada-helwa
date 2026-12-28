// بيحمّل ملفات assets/icons مرة واحدة في الأول، وبعدها الشاشات تستخدمها على طول
import { CATEGORIES } from '../core/config.js';

const ICONS = [
  ...CATEGORIES.map((c) => `categories/${c.id}`),
  ...['removeTwo', 'callFriend', 'passOn', 'double'].map((name) => `help/${name}`),
  ...['speaker', 'play', 'pause', 'join', 'create'].map((name) => `ui/${name}`),
];
const loaded = {};

export async function loadIcons() {
  await Promise.all(
    ICONS.map(async (name) => {
      try {
        const response = await fetch(`assets/icons/${name}.svg`);
        if (response.ok) loaded[name] = await response.text();
      } catch {
        // أيقونة ناقصة ما توقفش اللعبة
      }
    }),
  );
}

export const icon = (name) => loaded[name] ?? '';
export const categoryIcon = (id) => icon(`categories/${id}`);
