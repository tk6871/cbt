/* 회귀 검사에서 ‘정정은 ID·사진·채점값이 같은 이전 자료에만 적용된다’ 시나리오를 확인한다. */

import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { applyPrintedStudyErrata } from '../src/cbt/printedStudyErrata';
import type { PrintedStudyData, PrintedStudyQuestion } from '../src/cbt/printedStudy';
import errata from '../data/printed-study-errata-2026-11-29.json' with { type: 'json' };
import { chooseBookPage, switchTextbook } from './textbook-reader-test-helpers';

const cases = [
  { book: 'energy', page: '415', number: 24, answer: 1, has: '1 N = 1 kg × 1 m/s²' },
  { book: 'energy', page: '459', number: 8, answer: 4, has: '정적비열' },
  { book: 'hansol', page: '5-71', number: 40, answer: 1, has: 'R-401A' },
  { book: 'hansol', page: '5-104', number: 33, answer: 4, has: '에틸렌글리콜은 유기 화합물' },
  { book: 'hansol', page: '5-104', number: 34, answer: 3, has: '학습용 정정' },
] as const;
const baselineFile = process.env.CBT_ERRATA_BASELINE;
test.use({ serviceWorkers: 'block' });

test('정정은 ID·사진·채점값이 같은 이전 자료에만 적용된다', () => {
  const entry = Object.entries(errata)[0]!;
  const [id, fix] = entry;
  const prior: PrintedStudyQuestion = {
    stemHtml: '지문',
    visual: false,
    image: fix.image,
    partial: true,
    answerKey: fix.answer,
    choices: ['가', '나', '다', '라'].map((html) => ({ html })),
    solutionImage: 'assets/original.webp',
  };
  const fixtures: PrintedStudyQuestion[] = [
    { ...prior, answerKey: 4 },
    { ...prior, printedAnswer: 4 },
    { ...prior, image: 'other.webp' },
    { ...prior, partial: false },
  ];
  for (const unsafe of fixtures)
    expect(applyPrintedStudyErrata({ books: { [id]: unsafe }, assets: {} }).books[id]).toBe(unsafe);
  const data: PrintedStudyData = { books: { [id]: prior, another: prior }, assets: {} };
  const fixed = applyPrintedStudyErrata(data).books[id];
  expect(fixed).toEqual({ ...prior, partial: false, solutionHtml: fix.solutionHtml });
  expect(data.books.another).toBe(prior);
});

test('실제 교재 페이지에서 다섯 문항의 정정 해설과 기존 채점을 표시한다', async ({ page, hasTouch }) => {
  test.setTimeout(150_000);
  if (baselineFile) {
    const contents = fs.readFileSync(baselineFile);
    await page.route('**/study-2c463bd4a668fa77d36d.json', (route) =>
      route.fulfill({
        status: 200,
        body: contents,
        contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' },
      })
    );
  }
  await page.goto('./#/study/rounds');
  if (hasTouch && (await page.getByRole('button', { name: '메뉴 열기', exact: true }).isVisible()))
    await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page.getByRole('button', { name: '교재 페이지별', exact: true }).click();
  await page.getByRole('button', { name: /에너지관리산업기사 에너지설비 교재/ }).click();
  await page.getByRole('button', { name: '쪽번호로 바로 열기 ↗', exact: true }).click();
  await page.getByRole('textbox', { name: '쪽번호', exact: true }).fill('415');
  await page.getByRole('button', { name: '문제 풀기 →', exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => Object.keys(window.CBT_PRINTED_STUDY?.books ?? {}).length), {
      timeout: 30_000,
    })
    .toBeGreaterThan(5);
  for (let i = 0; i < cases.length; i++) {
    const item = cases[i]!;
    if (i > 0 && cases[i - 1]?.book !== item.book) await switchTextbook(page, item.book);
    if (i > 0 && cases[i - 1]?.page !== item.page) await chooseBookPage(page, item.page);
    const row = page
      .locator('.book-sheet-question')
      .filter({ has: page.getByRole('heading', { name: '교재 ' + item.number + '번', exact: true }) });
    await expect(row).toHaveCount(1);
    await expect(row.getByText('학습용 정정:', { exact: false })).toHaveCount(0);
    const direct = row.locator('.direct-choices button');
    const choices = (await direct.count()) ? direct : row.locator('button.choice-button:visible');
    await expect(choices).toHaveCount(4);
    await choices.nth(item.answer - 1).click();
    await expect(choices.nth(item.answer - 1)).toHaveAttribute('aria-pressed', 'true');
    await expect(row.getByText('학습용 정정:', { exact: false })).toBeVisible();
    await expect(row.locator('.printed-study').filter({ hasText: item.has }).last()).toBeVisible();
  }
  expect(await page.evaluate(() => Object.keys(window.CBT_PRINTED_STUDY?.books ?? {}))).toEqual(
    expect.arrayContaining(Object.keys(errata))
  );
});
