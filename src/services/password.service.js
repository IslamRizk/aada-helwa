import { PASSWORD_HASH, PASSWORD_SALT } from '../core/config.js';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const normalize = (text) => text.trim().replace(/[٠-٩]/g, (d) => ARABIC_DIGITS.indexOf(d));

async function hash(password) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(normalize(password)), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const options = { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(PASSWORD_SALT), iterations: 200000 };
  const bits = new Uint8Array(await crypto.subtle.deriveBits(options, key, 256));
  return [...bits].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const passwordRequired = () => Boolean(PASSWORD_HASH);

export async function isCorrectPassword(password) {
  try {
    return (await hash(password)) === PASSWORD_HASH;
  } catch {
    return false;
  }
}
