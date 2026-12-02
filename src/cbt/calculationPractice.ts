/* 실제 수치 답을 구하는 계산 문항을 모으고 교재·회차에서 확인한 우선 학습 근거를 표시한다. */
import type { CalculationReview, QuestionItem } from './types';
import { energyFamily, energyPick } from './energyFinal';
import { curated, originalRound } from './finalSelection';
import type { FinalSubject } from './finalCourseBank';
import { calculationAnswerValue } from './calculationAnswer';
import { printedQuestion } from './printedStudy';
import { filterBookPractice, isTextbookCalculation } from './textbookPracticeFilters';

export function calculationRows(items: QuestionItem[], subject?: FinalSubject) {
  const calculations = items.flatMap((item) => {
    if (!isTextbookCalculation(item)) return [];
    const number = calculationAnswerValue(item);
    return number === undefined ? [] : [{ item, number }];
  });
  const repeated = new Set<string>();
  filterBookPractice(
    calculations.map((row) => row.item),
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
  return calculations.map(({ item, number }) => {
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
    return { item, reason, number };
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

// 최초 목록의 정답값 순서를 저장해 범위를 바꾸거나 풀이를 다시 열 때도 공유한다.
export function prepareCalculationReview(items: QuestionItem[], subject?: FinalSubject) {
  const rows = calculationRows(items, subject);
  rows.sort((a, b) => a.number - b.number || a.item.question.number - b.item.question.number);
  const review: CalculationReview = {
    numericAnswersOnly: true,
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
