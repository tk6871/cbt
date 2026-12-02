/* 계산 제외와 같은 판정으로 문항을 모으고 교재·회차의 확인 가능한 근거로 우선 학습 대상을 표시한다. */
import type { CalculationReview, QuestionItem } from './types';
import { energyFamily, energyPick } from './energyFinal';
import { curated, originalRound } from './finalSelection';
import type { FinalSubject } from './finalCourseBank';
import { printedQuestion } from './printedStudy';
import { filterBookPractice, isTextbookCalculation } from './textbookPracticeFilters';

export function calculationRows(items: QuestionItem[], subject?: FinalSubject) {
  const calculations = items.filter(isTextbookCalculation);
  const repeated = new Set<string>();
  filterBookPractice(
    calculations,
    { calculations: false, duplicates: true, similar: false },
    false,
    ({ first, other }) => {
      const a = originalRound(first);
      const b = originalRound(other);
      if (a.kind === 'exam' && b.kind === 'exam' && a.id !== b.id) {
        repeated.add(first.id);
        repeated.add(other.id);
      }
    }
  );
  return calculations.map((item) => {
    const energy = item.round.id.startsWith('textbook-energy-');
    const cooling = item.round.id.startsWith('textbook-hansol-');
    const family = energy && !item.question.bookCorrection ? energyFamily(item.sourceQuestionId) : undefined;
    const rounds = new Set(family?.map((key) => key.split(':')[0])).size;
    const pick = energy ? energyPick(item.sourceQuestionId) : curated(item, cooling ? 'cooling' : subject);
    let reason = '';
    if (rounds > 1) reason = '교재 기출 ' + rounds + '개 회차에서 반복';
    else if (repeated.has(item.id)) reason = '선택 범위의 서로 다른 기출 회차에서 반복';
    else if (item.question.midtermPriority === 'repeat') reason = '시험 자료에 반복 출제로 표시';
    else if (pick) reason = '기말 예상 문항에 수록';
    return { item, reason };
  });
}

function text(markup: string) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  template.content.querySelectorAll('annotation,.katex-mathml').forEach((node) => node.remove());
  return (template.content.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function calculationStem(item: QuestionItem) {
  const q = item.question;
  const source =
    printedQuestion(item)?.stemHtml ||
    q.text ||
    q.html ||
    (q.bookFilterText || q.ocrText || '').split(/[①②③④]/)[0];
  return text(source) || '이미지 문항';
}

const unitName =
  '(?:%|℃|℉|°[CF]?|K|Pa|kPa|MPa|bar|atm|mmHg|mmAq|W|kW|MW|J|kJ|MJ|cal|kcal|N|kN|kg|g|kgf|m|mm|cm|km|L|mL|s|min|h|rpm|RT|V|A|Ω|Hz|초|분|시간|배|회|개)(?:[²³23])?';
const product = unitName + '(?:[·⋅×*]' + unitName + ')*';
const units = new RegExp('^' + product + '(?:/(?:' + product + '|\\(' + product + '\\)))*$');

// 보기 번호와 이미지 속 수치를 값으로 오인하지 않는다. 복합식과 그림 보기는 원문 풀이에서 확인한다.
export function calculatorAnswer(item: QuestionItem) {
  const q = item.question;
  const print = printedQuestion(item);
  const index = q.answer - 1;
  const choice = q.choices[index];
  if (!choice || print?.choiceFigures?.[index]?.length || (!print && choice.images?.length)) return;
  const markup = print?.choices[index]?.html || choice.html || choice.text || '';
  const template = document.createElement('template');
  template.innerHTML = markup;
  if (template.content.querySelector('img,svg')) return;
  // KaTeX의 시각 레이어는 지수와 밑을 붙여 쓴다. 원래 TeX에서 수치 하나만 추출한다.
  for (const math of template.content.querySelectorAll('.katex')) {
    const tex = math.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim();
    if (!tex) return;
    math.replaceWith(tex.replace(/^\\displaystyle\s*/, '').replace(/\\times\s*10\^\{([+-]?\d+)\}/g, 'e$1'));
  }
  if (template.content.querySelector('math,sub,sup')) return;
  const value = (template.content.textContent ?? '')
    .trim()
    .replace(/^[①②③④]\s*/, '')
    .replace(/^[약≈≒]\s*/, '')
    .replace(/−/g, '-');
  const match = /^([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*(.*)$/.exec(value);
  if (!match) return;
  // 허용된 단위로만 끝나는 단일 수치에 한해 단위를 떼어 낸다.
  const unit = match[2].replace(/^\[(.+)\]$/, '$1').replace(/\s+/g, '');
  if (unit && !units.test(unit)) return;
  return match[1].replaceAll(',', '');
}

// 최초 목록의 정답값 순서를 저장해 범위를 바꾸거나 풀이를 다시 열 때도 공유한다.
export function prepareCalculationReview(items: QuestionItem[], subject?: FinalSubject) {
  const rows = calculationRows(items, subject).map((row) => ({
    ...row,
    number: Number(calculatorAnswer(row.item) ?? Infinity),
  }));
  rows.sort((a, b) => a.number - b.number || a.item.question.number - b.item.question.number);
  const review: CalculationReview = {
    answerOrder: rows.map((row) => row.item.id),
    reasons: Object.fromEntries(rows.filter((row) => row.reason).map((row) => [row.item.id, row.reason])),
    priority: false,
    sort: 'answer',
    compact: false,
    hiddenAnswers: {},
    hiddenKept: [],
  };
  return { items: rows.map((row) => row.item), review };
}
