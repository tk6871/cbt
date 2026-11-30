/* 회귀 검사에서 ‘동일 문항만 실제 COMCBT 해설 우선 · 원문/기존 설명 보존’ 시나리오를 확인한다. */

import { readOriginalAsset } from './read-original-asset.mjs';
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import matches from '../data/energy-textbook-comcbt-links.json' with { type: 'json' };
import editorial from '../data/energy-reviewed-explanations.json' with { type: 'json' };
import { energyExplanation, withEnergyTextbookComcbt } from '../src/cbt/energyTextbookExplanation';
import { explanationSource } from '../src/cbt/explanationSource';
import type { Question } from '../src/cbt/types';

function banks() {
  const context: any = { window: {} };
  for (const file of [
    'energy',
    'energy-restored',
    'energy-textbook',
    'energy-midterm',
    'energy-book-earlier',
  ])
    vm.runInNewContext(fs.readFileSync(`data/${file}.js`, 'utf8'), context);
  return new Map<string, Question>(
    Object.values(context.window).flatMap((b: any) =>
      b.rounds.flatMap((r: any) =>
        r.questions.map((q: any) => [`${q._originRoundId || r.id}:${q._originalNumber || q.number}`, q])
      )
    )
  );
}
test('동일 문항만 실제 COMCBT 해설 우선 · 원문/기존 설명 보존', () => {
  const map = banks();
  const before = JSON.stringify([...map]);
  expect(Object.keys(matches.links).length).toBeGreaterThan(200);
  for (const [id, link] of Object.entries(matches.links)) {
    const q = map.get(id)!,
      source = map.get(link.sourceId)!;
    expect(q, id).toBeTruthy();
    expect(source, link.sourceId).toBeTruthy();
    if (q.sourceImage)
      expect(crypto.createHash('sha256').update(readOriginalAsset(q.sourceImage)).digest('hex')).toBe(
        (link as any).targetImageSha256
      );
    const result = withEnergyTextbookComcbt(q, id, source);
    expect(result.explanationProvenance, id).toBe('comcbt-matched-textbook');
    expect(result.explanation, id).toBe(
      source.explanation || source.explanationHtml?.replace(/<[^>]+>/g, ' ').trim()
    );
    expect(result.explanationImages).toEqual(q.explanationImages);
    expect(result.originalExplanationImagesFolded).toBe(true);
    expect(explanationSource(result).label).toContain('COMCBT');
    if (q.explanation && q.explanation !== result.explanation)
      expect(result.additionalExplanations?.some((e) => e.text === q.explanation)).toBe(true);
    expect(withEnergyTextbookComcbt(result, id, source)).toBe(result);
    expect(
      withEnergyTextbookComcbt({ ...q, answer: q.answer === 1 ? 2 : 1 }, id, source).explanationProvenance
    ).toBe(q.explanationProvenance);
    expect(
      withEnergyTextbookComcbt({ ...q, text: q.text + '조건 변경' }, id, source).explanationProvenance
    ).toBe(q.explanationProvenance);
    expect(withEnergyTextbookComcbt(q, id, { ...source, explanationType: 'ai-reference' })).toBe(q);
    expect(withEnergyTextbookComcbt(q, id, { ...source, source: 'https://example.org' })).toBe(q);
  }
  expect(JSON.stringify([...map])).toBe(before);
});

test('원본 해설·정답 fingerprint와 566개 연결을 유지한 집진장치 해설 표시', () => {
  const map = banks(),
    before = JSON.stringify([...map]);
  for (const [id, entry] of Object.entries(editorial)) {
    const q = map.get(id)!;
    const updated = energyExplanation(q, id);
    expect(updated.explanation, id).toBe(entry.text);
    expect(updated.explanationImages, id).toEqual(q.explanationImages);
    expect(updated.answer, id).toBe(q.answer);
    if (q.explanationType === 'ai-reference') {
      expect(
        updated.additionalExplanations?.some(
          (section) => section.source === q.source && section.text === q.explanation
        ),
        id
      ).toBe(false);
    }
    expect(energyExplanation({ ...q, text: q.text + '조건 변경' }, id).explanation, id).toBe(q.explanation);
  }
  for (const [id, link] of Object.entries(matches.links)) {
    const target = map.get(id)!,
      source = map.get(link.sourceId)!;
    const old = withEnergyTextbookComcbt(target, id, source);
    const result = energyExplanation(target, id, source);
    if (id in editorial || link.sourceId in editorial) {
      expect(result.explanationProvenance, id).toBe('energy-content-reviewed');
      expect(
        result.additionalExplanations?.some((e) => e.text === source.explanation),
        id
      ).toBe(true);
      expect(energyExplanation(result, id, source)).toBe(result);
      // The direct reader passes a prepared source. It must still expose the archived user text.
      const prepared = energyExplanation(source, link.sourceId);
      expect(
        energyExplanation(target, id, prepared).additionalExplanations?.some(
          (e) => e.text === source.explanation
        ),
        id
      ).toBe(true);
    } else expect(result, id).toEqual(old);
  }
  expect(JSON.stringify([...map])).toBe(before);
});
