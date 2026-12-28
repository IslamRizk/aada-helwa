import { canChangeQuestion } from '../../core/game.js';
import { baseScreen } from '../../core/navigation.js';
import { state } from '../../core/state.js';
import { joinNames } from '../../shared/text.js';

const option = (action, title, note) =>
  `<button class="big1" data-action="${action}"><b>${title}</b><small>${note}</small></button>`;

export function menuView() {
  const canChange = baseScreen() === 'question' && canChangeQuestion();
  const started = state.players.some((p) => p.history.length);
  return `
    <div><h1 style="font-size:36px">عايز تعمل إيه؟</h1></div>
    <button class="go" data-action="closeMenu">كمّل اللعب من مكانه</button>
    ${canChange ? option('changeQuestion', 'ارجع اختار سؤال تاني', 'السؤال ده مش هيتحسب') : ''}
    ${option('restart', 'دور جديد بنفس الأسامي', `${joinNames(state.players, '، ')}. كله يبدأ من صفر`)}
    ${option('newGame', 'لعبة جديدة', 'غيّر الأسامي أو الفرق أو الإعدادات')}
    ${started ? option('finishGame', 'خلّصوا دلوقتي', 'اعرض مين كسب ومين الأخير') : ''}`;
}
