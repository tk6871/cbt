/* 교재 해설 텍스트를 공개 배포 경로와 연결한다. */

// Only explicitly reviewed transcriptions are published. OCR scores alone
// cannot approve prose, formulae, diagrams, numbers or printed answer keys.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { verifyTextbookPageHash } from './verify-textbook-page-hash.mjs';
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const review = read('tools/textbook-explanation-text-review.json');
const book = read('data/hansol-book-direct.json');
const boundaries = read('data/hansol-book-direct-boundaries.json');
const pages = new Map(book.pages.map((p) => [p.page, p]));
const fixes = new Map(boundaries.entries.map((r) => [r.id, r]));
const extras = new Map(boundaries.assets.map((a) => [a.asset, a]));
const printedPages = read('data/textbook-direct-printed-pages.json');
const numberCorrections = read('data/textbook-direct-number-review.json').corrections;
const seen = new Set();
const entries = review.entries.map((entry) => {
  assert.ok(!seen.has(entry.id));
  seen.add(entry.id);
  const source = book.locations.find((r) => r.id === entry.id);
  assert.ok(source);
  const correction = numberCorrections[source.id];
  const printed =
    correction && JSON.stringify(correction.originalRect) === JSON.stringify(source.questionRect)
      ? { number: correction.number, question: correction.questionRect, solution: source.solutionRect }
      : printedPages[source.id];
  const candidate = fixes.get(source.id);
  const fix =
    !printed && !source.split && candidate?.originalQuestionRect.every((v, i) => v === source.questionRect[i])
      ? candidate
      : undefined;
  assert.ok(!fix || fix.status === 'split');
  const solutionParts = fix?.solutionParts || [
    { page: source.page, rect: printed?.solution ?? source.solutionRect },
  ];
  assert.ok(solutionParts.every((p) => p.rect?.length === 4));
  assert.ok(entry.blocks.length > 0);
  for (const b of entry.blocks) {
    assert.ok(Boolean(b.text) !== Boolean(b.tex));
    assert.ok(!(b.text || b.tex).includes('<'));
    if (b.tex) assert.ok(b.label?.trim());
  }
  const assets = solutionParts.map((p) => {
    const file = p.asset || pages.get(p.page).asset;
    const expected = p.asset ? extras.get(file).sha256 : pages.get(p.page).sha256;
    verifyTextbookPageHash(file, expected);
    return { asset: file, sha256: expected };
  });
  return {
    ...entry,
    page: source.page,
    number: printed?.number ?? fix?.printedNumber ?? source.number,
    questionParts: fix?.questionParts || [
      { page: source.page, rect: printed?.question ?? source.questionRect },
    ],
    solutionParts,
    assets,
  };
});
const out = { schemaVersion: 1, reviewedAt: review.reviewedAt, basis: review.basis, entries };
const path = 'data/textbook-explanation-text.json',
  content = JSON.stringify(out, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(path, 'utf8'), content);
else fs.writeFileSync(path, content);
console.log(
  JSON.stringify({
    reviewed: entries.length,
    formulae: entries.flatMap((r) => r.blocks).filter((b) => b.tex).length,
    check: process.argv.includes('--check'),
  })
);
