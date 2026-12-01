/* 교재와 시험지의 전사문, 인쇄 해설과 그림을 풀이용으로 연결한다. */

import { coolingOriginalId } from './coolingRecordId';
import { problemImage } from './problemImages';
import { bankMediaPath } from './bankMedia';
import type { LearningSolution, Question, QuestionItem } from './types';

export type PrintedStudyQuestion = NonNullable<Question['reviewedPrint']>;
type Reading = {
  html?: string;
  question?: PrintedStudyQuestion;
  diagram?: boolean;
  solutionHtml?: string;
  solutionAnswer?: number;
};
export type PrintedStudyData = {
  books: Record<string, PrintedStudyQuestion>;
  assets: Record<string, Reading>;
  placements?: Record<string, { path: string; question: PrintedStudyQuestion }>;
  solutions?: Record<string, LearningSolution & { answerKey: number; fingerprint: string }>;
};
declare global {
  interface Window {
    CBT_PRINTED_STUDY?: PrintedStudyData;
  }
}

function pathKey(source?: string | null) {
  const path = problemImage(source);
  if (!path) return;
  return bankMediaPath(path) || path.replace(/^https:\/\/tk6871\.github\.io\/cbt\/|^\.\//, '').split(/[?#]/)[0];
}
export function assetReading(source?: string | null) {
  const normalized = pathKey(source);
  return normalized && window.CBT_PRINTED_STUDY ? window.CBT_PRINTED_STUDY.assets[normalized] : undefined;
}

// 문제 ID와 원본 이미지 배치 정보를 이용해 현재 문항의 인쇄 자료를 찾는다.
export function printedQuestion(item: QuestionItem) {
  const data = window.CBT_PRINTED_STUDY;
  const question = item.question;
  // A textbook variant can use a different order or answer from its source question.
  const id = coolingOriginalId(item.id);
  const book = data?.books[id];
  const singlePhoto =
    !question.sourceImage &&
    question.images?.length === 1 &&
    question.choices.every(
      (c) => !c.images?.length && /^(?:[①②③④]|[1-4]번)?$/.test((c.text || c.html || '').trim())
    )
      ? question.images[0]
      : undefined;
  const placement = data?.placements?.[id];
  const confirmed =
    placement && placement.path === pathKey(question.sourceImage) ? placement.question : undefined;
  let inline: PrintedStudyQuestion | undefined;
  if (data && question.html?.includes('data:image')) {
    for (const match of question.html.matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)["']/gi)) {
      const p = assetReading(match[1])?.question;
      if (p?.deferredOriginal) {
        inline = p;
        break;
      }
    }
  }
  const reading =
    book ||
    confirmed ||
    inline ||
    (!question.bookCorrection ? question.reviewedPrint : undefined) ||
    assetReading(question.sourceImage || singlePhoto)?.question;
  if (
    !reading ||
    reading.choices.length !== question.choices.length ||
    (reading.sourceNumber != null &&
      reading.sourceNumber !== question.number &&
      reading.sourceNumber !== question.bookSourceNumber) ||
    (reading.answerKey != null && reading.answerKey !== question.answer)
  )
    return;
  return reading;
}

// Older published archives used these status messages in the solution field.
const missingSolutions = new Set([
  '복원 PDF에 별도 인쇄 해설 없음',
  '별도 인쇄 해설 없음',
  '인쇄 해설 원본 미확보',
]);
export function printedSolutionHtml(print?: PrintedStudyQuestion) {
  const html = print?.solutionHtml;
  return html?.trim() && !missingSolutions.has(html.trim()) ? html : undefined;
}

type BookExplanation = { answer: number; photo: string; html: string };
const bookExplanationIndexes = new WeakMap<PrintedStudyData, Map<string, BookExplanation | null>>();

function bookExplanationIndex(data: PrintedStudyData) {
  const cached = bookExplanationIndexes.get(data);
  if (cached) return cached;
  const index = new Map<string, BookExplanation | null>();
  for (const [id, printed] of Object.entries(data.books)) {
    if (!id.startsWith('book-study::') || printed.partial || !printed.answerKey) continue;
    const source = id.split('::')[4];
    const photo = pathKey(printed.solutionImage);
    const html = printedSolutionHtml(printed);
    if (!source || !photo || !html || !/<img\b/i.test(html)) continue;
    const other = index.get(source);
    if (
      other === null ||
      (other && (other.photo !== photo || other.answer !== printed.answerKey || other.html !== html))
    ) {
      index.set(source, null);
    } else {
      index.set(source, { answer: printed.answerKey, photo, html });
    }
  }
  bookExplanationIndexes.set(data, index);
  return index;
}

// Reuse cropped diagrams only for the same solution photo. A nearby question,
// changed answer key, or conflicting reprint cannot substitute its own diagram.
export function printedExplanationFromPhotos(item: QuestionItem) {
  if (item.question.bookCorrection) return;
  const photos = item.question.explanationImages;
  if (!photos?.length) return;
  const readings = photos.map((source) => {
    const reading = assetReading(source);
    if (reading && reading.solutionAnswer === item.question.answer) return reading.solutionHtml || reading.html;
  });
  if (readings.every((value) => Boolean(value))) return readings.join('');
  const data = window.CBT_PRINTED_STUDY;
  if (!data || photos.length !== 1) return;
  const book = bookExplanationIndex(data).get(item.id);
  if (book && book.answer === item.question.answer && book.photo === pathKey(photos[0])) {
    return book.html;
  }
}

export function replacePrintedInline(html: string) {
  if (!window.CBT_PRINTED_STUDY || !/<img\b/i.test(html)) return html;
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const source = /\bsrc=["']([^"']+)["']/i.exec(tag)?.[1];
    return assetReading(source)?.html || tag;
  });
}

export function hasPrintedInline(html?: string) {
  if (!html || !window.CBT_PRINTED_STUDY || !html.includes('<img')) return false;
  for (const match of html.matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)["']/gi)) {
    if (assetReading(match[1])?.html) return true;
  }
  return false;
}
