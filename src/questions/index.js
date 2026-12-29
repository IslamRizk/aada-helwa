// بيحمّل questions/*.json ويبني منها أسئلة كل قسم.
// السؤال الجاهز شكله: [السؤال، الإجابة الصح، غلط، غلط، غلط]
import { CATEGORIES, HARD } from '../core/config.js';
import { pickWrongAnswers } from './distractors.js';
import { addFactQuestions } from './from-facts.js';
import { addQuranQuestions } from './from-quran.js';

const LEVEL_INDEX = { easy: 0, medium: 1, hard: 2, impossible: 3 };

// { id, group, name, topics, questions: [سهل، متوسط، صعب، مستحيل] }
export const categories = [];
export const getCategory = (id) => categories.find((c) => c.id === id);
export const countQuestions = () => categories.reduce((sum, c) => sum + c.questions.flat().length, 0);

// ---------- الإجابة بالكتابة (في الروم) ----------
const needsChoices = new Set(); // أسئلة ليها أكتر من إجابة، فما تنفعش من غير اختيارات
const alternatives = new Map(); // إجابات تانية صح لنفس السؤال
const keyOf = ([question, answer]) => question + '|' + answer;

export function canBeTyped(q) {
  const [question, answer] = q;
  if (needsChoices.has(keyOf(q)) || /class="ay"|<img/.test(answer)) return false;
  if (/من دول|صح عن/.test(question)) return false;
  return answer.length <= 28 && answer.split(' ').length <= 4;
}

export function acceptedAnswers(categoryId, q) {
  const sameQuestion = getCategory(categoryId)
    .questions.flat()
    .filter((other) => other[0] === q[0])
    .map((other) => other[1]);
  return [...new Set([q[1], ...sameQuestion, ...(alternatives.get(keyOf(q)) ?? [])])];
}

// files: محتوى ملف كل قسم بنفس ترتيب CATEGORIES. بترجع الأسئلة اللي اتشالت عشان اختياراتها قليلة
export function buildQuestions(files, surahs) {
  const skipped = [];
  const seen = new Set();
  const levelRules = {};
  categories.length = 0;

  // قواعد "levels" في ملف القسم بتنقل أسئلة معينة لمستوى تاني، وأول قاعدة تطابق هي اللي بتتنفذ
  const levelFor = (id, question, answer, fallback) =>
    levelRules[id].find((rule) => rule.match.test(question + '|' + answer))?.level ?? fallback;

  files.forEach((file, i) => {
    levelRules[file.id] = (file.levels ?? []).map((r) => ({ match: new RegExp(r.match), level: LEVEL_INDEX[r.level] }));
    const levelCount = CATEGORIES[i].group === 'impossible' ? 4 : 3;
    const questions = Array.from({ length: levelCount }, () => []);
    // المستحيل متقسم مواضيع، وكل موضوع اسمه اسم قسم رئيسي
    const topics = levelCount === 4 ? [] : undefined;
    for (const [topic, list] of Object.entries(file.questions.impossible ?? {})) {
      for (const q of list) {
        questions[LEVEL_INDEX.impossible].push(q);
        topics.push(topic);
      }
    }
    for (const level of ['easy', 'medium', 'hard']) {
      for (const q of file.questions[level] ?? []) {
        questions[levelFor(file.id, q[0], q[1], LEVEL_INDEX[level])].push(q);
        seen.add(q[0] + q[1]);
      }
    }
    categories.push({ ...CATEGORIES[i], name: file.name, questions, topics });
  });

  // reverse: السؤال المعكوس ليه أكتر من إجابة فمحتاج اختيارات، عشان كده ما بيدخلش الصعب
  function add({ category, level, question, answer, pool, accept = [], reverse = false }) {
    if (seen.has(question + answer)) return;
    let finalLevel = levelFor(category, question, answer, level);
    if (reverse && finalLevel === HARD) finalLevel = 1;
    const wrong = pickWrongAnswers(question, answer, pool);
    if (wrong.length < 3) {
      skipped.push(question);
      return;
    }
    seen.add(question + answer);
    if (reverse) needsChoices.add(keyOf([question, answer]));
    if (accept.length) alternatives.set(keyOf([question, answer]), accept);
    getCategory(category).questions[finalLevel].push([question, answer, ...wrong]);
    getCategory(category).topics?.push('islamic'); // من from-quran.js بس
  }

  for (const file of files) addFactQuestions(file, LEVEL_INDEX, add);
  addQuranQuestions(surahs, add);
  return skipped;
}

async function fetchJson(name) {
  const response = await fetch(`assets/questions/${name}.json`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
}

export async function loadQuestions() {
  const [surahs, ...files] = await Promise.all(['quran-ayat', ...CATEGORIES.map((c) => c.id)].map(fetchJson));
  buildQuestions(files, surahs);
}
