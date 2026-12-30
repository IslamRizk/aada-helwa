// بيحمّل ملفات assets/icons مرة واحدة في الأول، وبعدها الشاشات تستخدمها على طول
import { CATEGORIES } from '../core/config.js';

const UI = [
  ...['back', 'menu', 'close', 'plus', 'edit', 'gear', 'share', 'dice', 'one', 'many'],
  ...['play', 'pause', 'speak', 'sound', 'mute', 'chart', 'minus', 'restart', 'flag', 'exit', 'crown', 'chat'],
  ...['camera', 'image', 'go', 'open', 'bolt', 'mic', 'micoff'],
];
const ICONS = [
  ...CATEGORIES.map((c) => `categories/${c.id}`),
  ...['removeTwo', 'callFriend', 'passOn', 'double'].map((name) => `help/${name}`),
  ...UI.map((name) => `ui/${name}`),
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
