/* 에너지설비 교재의 회차, 쪽 번호와 문항을 문제은행 스크립트로 생성한다. */

// Source pixels + printed answer table. OCR is private location assistance only.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  answerOverrides,
  calculationKeys,
  duplicateGroups,
  unresolvedNotes,
} from './energy-textbook-review.mjs';
const work = 'work/energy-textbook';
const manifest = JSON.parse(fs.readFileSync(`${work}/manifest.json`));
assert.equal(manifest.errors.length, 0);
const images = JSON.parse(fs.readFileSync(`${work}/upscale-ledger.json`));
for (const q of manifest.rows)
  for (const kind of ['question', 'explanation']) {
    const im = images[`${q.key}-${kind}`];
    assert.ok(im, `${q.key}-${kind}`);
    const hash = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    assert.equal(im.sourceSha256, hash(`${work}/original/${q.key}-${kind}.png`));
    assert.equal(im.outputSha256, hash(im.asset));
    assert.equal(im.tile, 256);
    assert.deepEqual(
      im.outputSize,
      q[kind + 'Size'].map((n) => n * 2)
    );
  }
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync('data/energy-midterm.js', 'utf8'), sandbox);
const legacy = sandbox.window.CBT_DATA_ENERGY_MIDTERM;
const oldQuestions = legacy.rounds.flatMap((r) => r.questions);
const oldKey = (q) => `${q._originRoundId}:${q._originalNumber}`;
const bookId = (q) =>
  `school-energy-textbook-${q.year}-${String(q.session).replaceAll('·', '-')}:${q.number}`;
const rows = manifest.rows,
  byKey = new Map(rows.map((q) => [q.key, q]));
const repByKey = new Map(rows.map((q) => [q.key, q]));
const groupByKey = new Map(rows.map((q) => [q.key, [q]]));
for (const keys of duplicateGroups) {
  const group = keys
    .map((k) => {
      assert.ok(byKey.has(k), k);
      return byKey.get(k);
    })
    .sort(
      (a, b) => b.year - a.year || String(b.session).localeCompare(String(a.session)) || b.number - a.number
    );
  assert.ok(group.every((q) => q.topic === group[0].topic));
  assert.ok(group.every((q) => calculationKeys.has(q.key) === calculationKeys.has(group[0].key)));
  for (const q of group) {
    repByKey.set(q.key, group[0]);
    groupByKey.set(q.key, group);
  }
}
const rounds = legacy.rounds.map((r, i) => ({
  ...r,
  questions: rows
    .filter((q) => q.topic === i + 1)
    .map((q, index) => {
      const group = groupByKey.get(q.key),
        rep = repByKey.get(q.key);
      const equivalents = new Set(group.flatMap((q) => q.legacyIds));
      for (const old of oldQuestions)
        if (equivalents.has(oldKey(old)) && old.midtermDuplicateOf) equivalents.add(old.midtermDuplicateOf);
      const answer =
        answerOverrides[q.key] ?? (q.answerCandidates.length === 1 ? q.answerCandidates[0] : undefined);
      assert.ok(answer >= 1 && answer <= 4, q.key);
      const latest = `${q.year}년 ${q.session}회 · 원문 ${q.number}번`;
      const prior = [...equivalents]
        .map((key) => oldQuestions.find((q) => oldKey(q) === key))
        .filter(Boolean);
      const teacherHint =
        prior.find((q) => q.teacherHint)?.teacherHint ||
        r.questions.find((q) => q.teacherHint)?.teacherHint ||
        '출제 메모의 관련 주제를 교재 원문과 비교한 연습문제입니다. 실제 출제를 보장하지 않습니다.';
      return {
        number: index + 1,
        text: `${r.title.replace(/^\d+\.\s*/, '')} · ${latest}`,
        html: '',
        images: [],
        imageOnly: true,
        sourceImage: `assets/energy-textbook/questions/${q.key}.webp`,
        choices: Array.from({ length: 4 }, () => ({ text: '', html: '', images: [] })),
        answer,
        explanation: unresolvedNotes[q.key] || '',
        explanationHtml: '',
        explanationImages: [`assets/energy-textbook/explanations/${q.key}.webp`],
        _originRoundId: bookId(q).split(':')[0],
        _originalNumber: q.number,
        _subject: '에너지설비',
        sourceQualification: '에너지 교재',
        sourcePage: `${latest} · 교재 ${q.page + 11}쪽`,
        visualSource: '교재 원문 스캔',
        explanationType: 'textbook-original',
        explanationProvenance: 'printed-textbook-explanation-image',
        explanationBasis: `교재 ${q.page + 11}쪽 원문 해설 · 해당 회차 정답표 PDF ${q.answerPage}쪽 대조. OCR 재작성 해설이 아닙니다.`,
        bookVerified: true,
        midtermTextbook: true,
        teacherHint,
        midtermLegacyEquivalentIds: [...equivalents].sort(),
        midtermMatch: q.related ? 'related' : 'direct',
        midtermPriority: q.related
          ? 'related'
          : equivalents.size
            ? 'repeat'
            : q.year >= 2021
              ? 'recent'
              : 'note',
        midtermCalculation: calculationKeys.has(q.key),
        ...(rep !== q ? { midtermDuplicateOf: bookId(rep) } : {}),
        ...(group.length > 1
          ? {
              midtermOccurrences: group.map((q) => `${q.year}년 ${q.session}회 ${q.number}번`),
              midtermLatestSource: `${rep.year}년 ${rep.session}회 ${rep.number}번`,
            }
          : {}),
        midtermPdfSources: group
          .filter((q) => q.year >= 2021 && typeof q.session === 'number')
          .map((q) => ({
            year: q.year,
            session: q.session,
            number: q.number,
            pdfPage: q.page,
            printedPage: q.page + 11,
          })),
      };
    }),
}));
const active = rounds.flatMap((r) => r.questions).filter((q) => !q.midtermDuplicateOf);
for (const r of rounds)
  assert.ok(
    r.questions.some((q) => !q.midtermDuplicateOf && !q.midtermCalculation),
    r.id
  );
const catalog = { key: 'energy-textbook', name: '에너지 교재 중간고사', shortName: '에너지 교재', rounds };
fs.writeFileSync(
  'data/energy-textbook.js',
  '// Generated by tools/build-energy-textbook.mjs. Original midterm IDs are preserved.\nwindow.CBT_DATA_ENERGY_TEXTBOOK = ' +
    JSON.stringify(catalog, null, 2) +
    ';\n'
);
const audit = {
  date: '2026-10-13',
  sourceSha256: manifest.source.sha256,
  sourceOccurrences: rows.length,
  representatives: active.length,
  consolidated: rows.length - active.length,
  duplicateGroups: duplicateGroups.length,
  calculationRepresentatives: active.filter((q) => q.midtermCalculation).length,
  legacyBankSha256: crypto
    .createHash('sha256')
    .update(fs.readFileSync('data/energy-midterm.js'))
    .digest('hex'),
  rows: rows.map((q) => ({
    key: q.key,
    topic: q.topic,
    pdfPage: q.page,
    answer: answerOverrides[q.key] ?? q.answerCandidates[0],
    answerTablePdfPage: q.answerPage,
    representative: repByKey.get(q.key).key,
    calculation: calculationKeys.has(q.key),
    related: q.related,
    legacyIds: q.legacyIds,
    parts: q.parts,
    questionSize: q.questionSize,
    explanationSize: q.explanationSize,
  })),
  notes: unresolvedNotes,
};
fs.writeFileSync('data/energy-textbook-review.json', JSON.stringify(audit, null, 2) + '\n');
fs.writeFileSync(
  'data/energy-textbook-images.json',
  JSON.stringify({ sourceSha256: manifest.source.sha256, images }, null, 2) + '\n'
);
console.log({
  occurrences: rows.length,
  representatives: active.length,
  consolidated: rows.length - active.length,
  calculation: active.filter((q) => q.midtermCalculation).length,
  legacyEquivalent: new Set(active.flatMap((q) => q.midtermLegacyEquivalentIds)).size,
});
