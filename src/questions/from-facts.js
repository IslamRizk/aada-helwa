// بيحوّل "facts" (معلومة = إجابة) لأسئلة، ومعاها السؤال المعكوس لو موجود
import { sameGender } from './distractors.js';

const JUST_FACT = '{}؟'; // المعلومة نفسها هي السؤال، زي «كام لاعب في فريق الكورة؟»
const isNumber = (text) => /^\d+$/.test(text);

// إجابات غلط لسؤال إجابته رقم
function numberPool(answer, groupAnswers) {
  const n = Number(answer);
  if (n >= 1 && n <= 12) {
    return groupAnswers.filter(isNumber).concat([n + 1, n + 2, n > 1 ? n - 1 : n + 3].map(String));
  }
  return [n + 10, n + 20, Math.max(1, Math.round(n * 0.6)), n * 2].map(String);
}

export function addFactQuestions(file, levelIndex, add) {
  const groups = (file.facts ?? []).map((g) => ({
    level: levelIndex[g.level],
    question: g.question,
    reverse: g.reverse,
    facts: g.answers.map(([fact, answer, exclude = []]) => ({ fact, answer, exclude })),
  }));

  for (const group of groups) {
    const { facts } = group;
    // كل الإجابات اللي ممكن تكون صح لكل معلومة، عشان ما تتحطش كاختيار غلط
    const accepted = new Map();
    for (const { fact, answer, exclude } of facts) {
      if (!accepted.has(fact)) accepted.set(fact, new Set());
      for (const x of [answer, ...exclude]) accepted.get(fact).add(x);
    }

    // لو إجابات المجموعة قليلة نكمّل من مجموعات تانية في نفس القسم بنفس السؤال
    const siblings =
      group.question === JUST_FACT
        ? []
        : groups.filter((g) => g !== group && g.question === group.question).flatMap((g) => g.facts);
    let answers = facts.map((f) => f.answer);
    if (new Set(answers).size < 5) answers = answers.concat(siblings.map((f) => f.answer));

    for (const { fact, answer } of facts) {
      add({
        category: file.id,
        level: group.level,
        question: group.question.replace('{}', fact),
        answer,
        accept: [...accepted.get(fact)].filter((x) => x !== answer),
        pool:
          group.question === JUST_FACT && isNumber(answer)
            ? numberPool(answer, answers)
            : answers.filter((x) => !accepted.get(fact).has(x)),
      });

      if (!group.reverse) continue;
      const others = facts
        .concat(facts.length < 9 ? siblings : [])
        .filter((f) => f.answer !== answer && !f.exclude.includes(answer));
      add({
        category: file.id,
        level: group.level,
        question: group.reverse.replace('{}', answer),
        answer: fact,
        pool: sameGender(answer, others, (f) => f.answer)
          .map((f) => f.fact)
          .filter((x) => !accepted.get(x)?.has(answer) && !siblings.some((s) => s.fact === x && s.answer === answer)),
        reverse: true,
      });
    }
  }
}
