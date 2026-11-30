/* 검수한 인쇄 자료의 정정 사항을 문항 ID와 연결한다. */

import errata from '../../data/printed-study-errata-2026-11-29.json' with { type: 'json' };
import type { PrintedStudyData, PrintedStudyQuestion } from './printedStudy';

const bookErrata: Record<string, { answer: number; image: string; solutionHtml: string }> = errata;
const bankErrata = [
  [
    'energy-book-earlier-2020-1·2통합:24',
    'book-study::energy::415::24::energy-book-earlier-2020-1·2통합:24',
    'assets/problem-webp90/16d05bc43daaf58ad72634c664a93484.webp',
  ],
  [
    'energy-industrial-restored-2021-2:8',
    'book-study::energy::459::8::energy-industrial-restored-2021-2:8',
    'assets/problem-webp90/6e0c9d29fb4705dcf0107e1e6e82dddb.webp',
  ],
] as const;

function canCorrect(
  question: PrintedStudyQuestion | undefined,
  answer: number,
  image: string
): question is PrintedStudyQuestion {
  return (
    !!question &&
    question.partial === true &&
    question.answerKey === answer &&
    question.image === image &&
    question.choices.length === 4 &&
    (question.printedAnswer == null || question.printedAnswer === answer)
  );
}

// Patch only the editors' verified placements while keeping the shared archive immutable.
// Leave previously verified/superseded releases, variants, and questions in other banks alone.
export function applyPrintedStudyErrata(data: PrintedStudyData): PrintedStudyData {
  const correctedBooks = new Set<string>();
  for (const [id, correction] of Object.entries(bookErrata)) {
    const prior = data.books[id];
    if (!canCorrect(prior, correction.answer, correction.image)) continue;
    data.books[id] = { ...prior, partial: false, solutionHtml: correction.solutionHtml };
    correctedBooks.add(id);
  }
  for (const [id, bookId, source] of bankErrata) {
    const placement = data.placements?.[id];
    const book = data.books[bookId];
    if (!placement || placement.path !== source || !correctedBooks.has(bookId) || !book) continue;
    const prior = placement.question;
    if (!canCorrect(prior, book.answerKey!, source) || !book.solutionHtml) continue;
    data.placements![id] = {
      ...placement,
      question: {
        ...prior,
        partial: false,
        solutionHtml: book.solutionHtml,
        sourceLabel: '지문·보기 대조 · 해설 기호 정정',
      },
    };
  }
  return data;
}
