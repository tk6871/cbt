/* 한솔 검수 자료를 읽어 본문 객관식과 예제를 쪽번호 체계에 연결한다. */

import { escapeTranscription } from './imageTranscription';
import { bookSubject } from './printedSubject';
import { fetchJson } from './fetchJson';
import type { TextbookEntry } from './textbookPages';
import type { Question, QuestionItem } from './types';

export type HansolRecoveryRow = {
  id: string;
  page: string;
  number: number;
  kind: 'question' | 'example';
  answer: number | null;
  stem: string;
  stemHtml: string;
  choices: { marker: string; text: string; html: string }[];
  solutionHtml: string;
  note?: string | null;
};

export type HansolRecoveredExample = {
  id: string;
  book: 'hansol';
  pages: string[];
  recovered: HansolRecoveryRow;
};

export type HansolRecovery = {
  entries: TextbookEntry[];
  items: QuestionItem[];
  examples: HansolRecoveredExample[];
};

export async function fetchHansolRecovery(): Promise<HansolRecovery> {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="cbt-hansol-recovery"]');
  const result: HansolRecovery = { entries: [], items: [], examples: [] };
  if (!meta || document.documentElement.dataset.bundledAssets === 'true') return result;

  const { rows } = await fetchJson<{ rows: HansolRecoveryRow[] }>(meta.content, 15000, {
    integrity: meta.dataset.integrity,
    credentials: 'omit',
  });
  if (!Array.isArray(rows) || new Set(rows.map((row) => row.id)).size !== rows.length) {
    throw new Error('Invalid Hansol recovery index');
  }
  for (const row of rows) {
    const suffix = row.kind === 'example' ? 'example-' : '';
    if (
      row.id !== `hansol-print-${row.page}-${suffix}${row.number}` ||
      !/^[1-3]-[1-9]\d{0,2}$/.test(row.page) ||
      row.choices.length !== 4 ||
      !row.stemHtml ||
      !row.solutionHtml
    ) {
      throw new Error('Invalid Hansol recovery row');
    }
    if (row.kind === 'example' && row.answer === null) {
      result.examples.push({ id: row.id, book: 'hansol', pages: [row.page], recovered: row });
      continue;
    }
    if (row.kind !== 'question' || row.answer === null || ![1, 2, 3, 4].includes(row.answer)) {
      throw new Error('Invalid Hansol recovery answer');
    }
    const roundId = 'textbook-hansol-' + row.page;
    const title = `한솔 공조 교재 ${row.page}쪽 · ${row.number}번`;
    const subject = bookSubject('hansol', row.page, row.number).name;
    const question: Question = {
      number: row.number,
      text: row.stem,
      choices: row.choices,
      answer: row.answer,
      bookSourceNumber: row.number,
      sourcePage: title,
      _originRoundId: roundId,
      _originalNumber: row.number,
      reviewedPrint: {
        stemHtml: row.stemHtml,
        choices: row.choices,
        solutionHtml: row.solutionHtml,
        image: '',
        visual: false,
        deferredOriginal: true,
        answerKey: row.answer,
        sourceNumber: row.number,
        learningSolution: row.note
          ? { label: '교재 인쇄 표기', html: escapeTranscription(row.note) }
          : undefined,
      },
    };
    result.entries.push({
      book: 'hansol',
      page: row.page,
      number: row.number,
      sourceId: row.id,
      previousDirectId: row.id,
      fingerprint: null,
    });
    result.items.push({
      id: row.id,
      subject,
      question,
      round: {
        id: roundId,
        title,
        year: 0,
        qualificationKey: 'hvac-hansol',
        kind: 'textbook-pages',
        subjects: [subject],
        questions: [question],
      },
    });
  }
  return result;
}
