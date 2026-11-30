/* 교재별 쪽 번호와 문항·예제를 열 수 있는 색인을 구성한다. */

import type { HansolRecoveredExample } from './hansolRecovery';
import numberReview from '../../data/textbook-direct-number-review.json' with { type: 'json' };
import links from '../../data/textbook-pages.json' with { type: 'json' };
import variantExplanations from '../../data/textbook-variant-explanations.json' with { type: 'json' };
import reviewedPrintedPages from '../../data/textbook-direct-printed-pages.json' with { type: 'json' };
import { coolingBookFingerprint } from './coolingBookScope';
import type { QuestionItem, AnswerHotspot } from './types';
import { prepareEnergyBookItem } from './energyQuestionLayout';
import workedExamples from '../../data/textbook-worked-examples.json' with { type: 'json' };
import pageAudit from '../../data/textbook-page-audit.json' with { type: 'json' };
import directBook from '../../data/hansol-book-direct.json' with { type: 'json' };
import directBoundaries from '../../data/hansol-book-direct-boundaries.json' with { type: 'json' };
import directUpscale from '../../data/hansol-book-direct-upscale.json' with { type: 'json' };
import { resolveBookInkHidden } from './textbookInkHidden';
import { textbookNames, type TextbookKey } from './textbookRoutes';
export { bookForStudyId, textbookSourceKeys, type TextbookKey } from './textbookRoutes';
export type TextbookCorrection = {
  text: string;
  choices: string[];
  answer?: number;
  note: string;
  sourceImage?: string | null;
  explanation?: string;
} & (
  | {
      presentation: 'text';
      images: string[];
      choiceImages: string[][];
      asset?: never;
      size?: never;
      hotspots?: never;
    }
  | {
      presentation?: 'image';
      asset: string;
      size: number[];
      hotspots: AnswerHotspot[];
      images?: never;
      choiceImages?: never;
    }
);
import { energyFamily, energyLabel } from './energyFinal';
export type TextbookEntry = {
  book: string;
  page: string;
  number: number;
  sourceId: string | null;
  fingerprint: string | null;
  column?: number;
  imageSize?: number[];
  pendingReason?: string;
  reviewHold?: boolean;
  workedExampleId?: string;
  previousDirectId?: string;
  directSourceId?: string;
  correction?: TextbookCorrection;
};
export type TextbookDirectPart = {
  page: string;
  rect: number[];
  label?: string;
  asset?: string;
  size?: number[];
};
export type TextbookDirectSource = (typeof directBook.locations)[number] & {
  questionParts: TextbookDirectPart[];
  solutionParts: TextbookDirectPart[];
};
export type TextbookDirectPage = (typeof directBook.pages)[number];
const boundaryReviews = new Map(directBoundaries.entries.map((r) => [r.id, r]));
// Keep the original source index and storage IDs intact. Only individually
// reviewed display boundaries/printed numbers are overlaid. False OCR anchors
// are hidden from the reader, never removed from the original source archive.
// These crops started at a circled option in the preceding exercise. The
// complete problem on each page is 109 or 125. Keep the original storage ID.
const printedPageCorrections: Record<string, { number: number; question: number[]; solution: number[] }> =
  reviewedPrintedPages;
export const textbookDirectSources: TextbookDirectSource[] =
  directBook.locations.flatMap<TextbookDirectSource>((r) => {
    if (numberReview.hiddenDuplicates.includes(r.id)) return [];
    const numberFix = (
      numberReview.corrections as Record<
        string,
        { number: number; originalRect: number[]; questionRect: number[] }
      >
    )[r.id];
    if (numberFix && numberFix.originalRect.every((n, i) => n === r.questionRect[i])) {
      const questionParts = [{ page: r.page, rect: numberFix.questionRect }];
      const solutionParts = r.solutionRect ? [{ page: r.page, rect: r.solutionRect }] : [];
      return [
        {
          ...r,
          number: numberFix.number,
          questionRect: numberFix.questionRect,
          questionParts,
          solutionParts,
          split: solutionParts.length > 0,
        },
      ];
    }
    const printed = printedPageCorrections[r.id];
    if (printed) {
      const questionParts = [{ page: r.page, rect: printed.question }];
      const solutionParts = [{ page: r.page, rect: printed.solution }];
      return [
        {
          ...r,
          number: printed.number,
          questionRect: printed.question,
          solutionRect: printed.solution,
          split: true,
          questionParts,
          solutionParts,
        },
      ];
    }
    const candidate = boundaryReviews.get(r.id);
    const fix =
      candidate && !r.split && candidate.originalQuestionRect.every((n, i) => n === r.questionRect[i])
        ? candidate
        : undefined;
    if (fix && fix.status !== 'split') return [];
    const questionParts: TextbookDirectPart[] = fix?.questionParts || [
      { page: r.page, rect: r.questionRect },
    ];
    const solutionParts: TextbookDirectPart[] =
      fix?.solutionParts || (r.solutionRect ? [{ page: r.page, rect: r.solutionRect }] : []);
    return [
      {
        ...r,
        number: fix?.printedNumber ?? r.number,
        questionRect: questionParts[0]!.rect,
        split: solutionParts.length > 0,
        questionParts,
        solutionParts,
      },
    ];
  });
export const textbookDirectPageMap = new Map(directBook.pages.map((p) => [p.page, p]));
export type TextbookDirectUpscale = {
  page: string;
  sourceAsset: string;
  sourceSha256: string;
  coordinateSize: number[];
  outputSize: number[];
  asset: string;
  outputSha256: string;
  model: string;
  tile: number;
  native: string;
  pipeline: string;
};
const directUpgrades = new Map((directUpscale.pages as TextbookDirectUpscale[]).map((p) => [p.page, p]));
export function resolveTextbookDirectImage(page: TextbookDirectPage, upgrade?: TextbookDirectUpscale) {
  const safe =
    upgrade &&
    upgrade.page === page.page &&
    upgrade.sourceAsset === page.asset &&
    upgrade.sourceSha256 === page.sha256 &&
    upgrade.coordinateSize.length === 2 &&
    upgrade.outputSize.length === 2 &&
    upgrade.coordinateSize.every((n, i) => n === page.size[i]) &&
    upgrade.outputSize.every((n, i) => n === page.size[i] * 2) &&
    upgrade.pipeline === '4x -> 2x bicubic' &&
    upgrade.model === 'realesrgan-x4plus-anime' &&
    upgrade.tile === 256 &&
    upgrade.native === 'arm64' &&
    /^assets\/hvac-hansol-book\/direct-pages\/upscaled-2x\/[1-5]-\d+\.webp$/.test(upgrade.asset);
  return safe
    ? { asset: upgrade.asset, pixelSize: upgrade.outputSize, improved: true }
    : { asset: page.asset, pixelSize: page.size, improved: false };
}
// Region geometry remains in the original coordinate system. A denser image
// has the same displayed dimensions, so no question/solution region can move.
export function textbookDirectImage(page: TextbookDirectPage) {
  const clean = resolveBookInkHidden(page.asset, page.size);
  if (clean && clean.oldSha256 === page.sha256)
    return {
      asset: clean.asset,
      pixelSize: clean.outputSize,
      improved: true,
      fallbackAsset: clean.sourceAsset,
    };
  return { ...resolveTextbookDirectImage(page, directUpgrades.get(page.page)), fallbackAsset: page.asset };
}
const bookPageCollator = new Intl.Collator('ko', { numeric: true });
const existingPositions = new Set(links.entries.map((e) => `${e.book}:${e.page}:${e.number}`));
// Some archived crops start at a number inside a sentence. On 5-27 the crop starts at 5.5 kW.
const migratedDirectIds = new Set(
  links.entries.flatMap((e) => ('previousDirectId' in e && e.previousDirectId ? [e.previousDirectId] : []))
);
const directEntries: TextbookEntry[] = textbookDirectSources
  .filter(
    (r) =>
      r.id !== 'hansol-direct-5-27-5' &&
      !migratedDirectIds.has(r.id) &&
      !existingPositions.has(`hansol:${r.page}:${r.number}`)
  )
  .map((r) => ({
    book: 'hansol',
    page: r.page,
    number: r.number,
    column: r.column,
    sourceId: null,
    fingerprint: null,
    directSourceId: r.id,
  }));
// Source-first reading must not become an automatically graded question or
// replace an already verified/held book location.
export const textbookEntries: TextbookEntry[] = [
  ...(links.entries as TextbookEntry[]),
  ...directEntries,
].sort((a, b) => a.book.localeCompare(b.book) || compareBookPages(a.page, b.page) || a.number - b.number);
export { textbookNames };
export const textbookWorkedExamples = workedExamples.entries.filter((example) => !example.promotedToGraded);
export type TextbookExample = (typeof textbookWorkedExamples)[number] | HansolRecoveredExample;
const auditedPages = new Map(pageAudit.pages.map((row) => [row.page, row]));
export const textbookAuditPages = pageAudit.pages;
export function textbookPageAudit(book: TextbookKey, page: string) {
  return book === 'hansol' ? auditedPages.get(normalizeBookPage(page)) : undefined;
}
export function textbookAssetUrl(
  path: string,
  native = typeof document !== 'undefined' && document.documentElement.dataset.nativeApp === 'true'
): string {
  path = resolveBookInkHidden(path)?.asset || path;
  const bundled =
    typeof document !== 'undefined' && document.documentElement.dataset.bundledAssets === 'true';
  return native && !bundled && path.startsWith('assets/') ? `https://tk6871.github.io/cbt/${path}` : path;
}
// Visually checked scan pages: these contain only an answer table or the
// previous question's explanation, not a missing selectable question.
export function textbookReferencePage(book: TextbookKey, page: string): string | undefined {
  if (book !== 'energy') return;
  return (
    {
      '394': '정답표만 있는 쪽입니다. 앞쪽 문제의 정답은 풀이 후 해설에서 확인하세요.',
      '489': '앞 문제의 이어지는 해설과 정답표가 있는 쪽입니다. 새로 풀 문제는 없습니다.',
      '520': '정답표만 있는 쪽입니다. 앞쪽 문제의 정답은 풀이 후 해설에서 확인하세요.',
      '599': '정답표만 있는 쪽입니다. 앞쪽 문제의 정답은 풀이 후 해설에서 확인하세요.',
    } as Record<string, string>
  )[normalizeBookPage(page)];
}
export function normalizeBookPage(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .replace(/쪽|페이지|\s/g, '')
    .replace(/[–—−]/g, '-')
    .replace(/^p\.?/i, '');
}
export function compareBookPages(a: string, b: string): number {
  return bookPageCollator.compare(a, b);
}
export function adjacentBookPage(book: TextbookKey, page: string, delta: number): string | undefined {
  const m = (book === 'hansol' ? /^(\d+)-(\d+)$/ : /^(\d+)$/).exec(normalizeBookPage(page));
  if (!m) return;
  const n = Number(m.at(-1)) + delta;
  if (n < 1 || (book === 'energy' && n > 645)) return;
  return book === 'hansol' ? `${Number(m[1])}-${n}` : String(n);
}
export function textbookStudyId(e: TextbookEntry): string {
  return e.previousDirectId || `book-study::${e.book}::${e.page}::${e.number}::${e.sourceId}`;
}
// Same source question can have book-specific changed values/answers. Keep
// those variants when combining pages, instead of deduplicating by source ID.
export function textbookSelectionKey(e: TextbookEntry): string {
  if (e.book === 'hansol' && /^[45]-/.test(e.page)) return textbookStudyId(e);
  return JSON.stringify([e.sourceId, e.correction?.text, e.correction?.choices, e.correction?.answer]);
}
export function textbookStudyItems(
  items: QuestionItem[],
  entries: TextbookEntry[] = textbookEntries
): QuestionItem[] {
  return buildTextbookItems(items, prepareEnergyBookItem, entries);
}

function buildTextbookItems(
  items: QuestionItem[],
  prepareEnergy: typeof prepareEnergyBookItem | undefined,
  entries = textbookEntries
): QuestionItem[] {
  const map = new Map(items.map((i) => [i.id, i]));
  return entries.flatMap((e) => {
    if (e.reviewHold || (e.book === 'energy' && !prepareEnergy)) return [];
    const original = e.sourceId ? map.get(e.sourceId) : undefined;
    if (!original || coolingBookFingerprint(original.question) !== e.fingerprint) return [];
    const roundId = `textbook-${e.book}-${e.page}`;
    const location = `${textbookNames[e.book as TextbookKey]} ${e.page}쪽 · ${e.number}번`;
    const enhanced =
      e.book === 'energy' ? prepareEnergy!(original.question, e.sourceId!, map) : original.question;
    const correction = e.correction;
    const textCorrection = correction?.presentation === 'text' ? correction : undefined;
    const question = {
      ...enhanced,
      bookSourceNumber: correction ? e.number : original.question.number,
      ...(correction
        ? {
            explanationFormula: undefined,
            text: correction.text,
            html: '',
            ocrText: undefined,
            imageOnly: !textCorrection,
            answer: correction.answer ?? enhanced.answer,
            sourceImage: correction.presentation === 'text' ? null : textbookAssetUrl(correction.asset),
            answerHotspots: correction.hotspots,
            images: textCorrection
              ? textCorrection.images.map((path) => textbookAssetUrl(path))
              : enhanced.images,
            choices: correction.choices.map((text, index) => ({
              text,
              html: '',
              images: (textCorrection?.choiceImages[index] || []).map((path) => textbookAssetUrl(path)),
            })),
            bookCorrection: {
              note: correction.note,
              originalImage: correction.sourceImage ? textbookAssetUrl(correction.sourceImage) : undefined,
            },
          }
        : {}),
      sourceImageSize: textCorrection ? undefined : e.imageSize || enhanced.sourceImageSize,
      number: e.number,
      _originRoundId: roundId,
      _originalNumber: e.number,
      _subject: original.subject,
      sourcePage: location,
    };
    const repeats = e.book === 'energy' && !correction && energyFamily(original.id);
    if (repeats) {
      question.midtermOccurrences = repeats.map(energyLabel);
      question.midtermLatestSource = energyLabel(repeats[0]);
    }
    if (correction?.explanation) {
      question.additionalExplanations = [
        ...(enhanced.additionalExplanations || []),
        ...(enhanced.explanation
          ? [{ label: '수정 전 기존 CBT 해설', source: '기존 문제 보존본', text: enhanced.explanation }]
          : []),
      ];
      question.explanation = correction.explanation;
      question.explanationHtml = '';
      question.explanationType = 'editorial-supplement';
      question.explanationProvenance = 'book-verified-correction';
      question.explanationBasis =
        '교재 지문·보기·정답표를 직접 대조하고, 원문과의 조건·정답 차이를 구분한 학습 설명입니다.';
      question.originalExplanationImagesFolded = true;
    }
    const reviewed = correction && (variantExplanations as Record<string, string>)[textbookStudyId(e)];
    if (reviewed) {
      if (question.explanation)
        question.additionalExplanations = [
          ...(question.additionalExplanations || []),
          { label: '교재 대조 전 해설', source: '수정 전 보존본', text: question.explanation },
        ];
      question.explanation = reviewed;
      question.explanationHtml = '';
      question.explanationType = 'editorial-supplement';
      question.explanationProvenance = 'book-verified-correction';
      question.originalExplanationImagesFolded = true;
    }
    // Apply display-only reader-ink-hidden variants after checking the original
    // fingerprint. Question IDs, answers, percent hotspots and banks stay intact.
    if (question.sourceImage) question.sourceImage = textbookAssetUrl(question.sourceImage);
    if (question.explanationImages)
      question.explanationImages = question.explanationImages.map((path) => textbookAssetUrl(path));
    return [
      {
        id: textbookStudyId(e),
        sourceQuestionId: original.id,
        subject: original.subject,
        question,
        round: {
          ...original.round,
          id: roundId,
          title: location,
          kind: 'textbook-pages',
          questions: [question],
        },
      },
    ];
  });
}

export function readableBookPages(
  book: TextbookKey,
  from: string,
  to: string,
  entries: TextbookEntry[],
  ready: Set<string>,
  examples: TextbookExample[] = textbookWorkedExamples
) {
  const pages = new Map<string, { page: string; count: number; direct: number; examples: number }>();
  function pageRow(page: string) {
    let row = pages.get(page);
    if (!row) {
      row = { page, count: 0, direct: 0, examples: 0 };
      pages.set(page, row);
    }
    return row;
  }
  for (const entry of entries) {
    if (entry.book !== book) continue;
    if (ready.has(textbookStudyId(entry))) pageRow(entry.page).count++;
    else if (entry.directSourceId) pageRow(entry.page).direct++;
  }
  for (const example of examples) {
    if (example.book !== book) continue;
    for (const page of example.pages) {
      if (compareBookPages(page, from) >= 0 && compareBookPages(page, to || from) <= 0)
        pageRow(page).examples++;
    }
  }
  return [...pages.values()].sort((a, b) => compareBookPages(a.page, b.page));
}
export const browserTextbookData = {
  readableBookPages,
  buildTextbookItems,
  textbookEntries,
  textbookWorkedExamples,
  compareBookPages,
  textbookStudyId,
  normalizeBookPage,
};
