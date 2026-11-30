/* 회귀 검사에서 ‘전사 원문 해시 전수·임시/확인 구분·수식 원문 보존’ 시나리오를 확인한다. */

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import confirmed from '../data/image-text/confirmed.json' with { type: 'json' };
import families from '../data/image-text/families.json' with { type: 'json' };
import {
  allowedTranscription,
  escapeTranscription,
  imageSourceKey,
  type ImageTranscription,
} from '../src/cbt/imageTranscription';
test.use({ serviceWorkers: 'block' });
test('전사 원문 해시 전수·임시/확인 구분·수식 원문 보존', ({}, info) => {
  test.skip(info.project.name !== 'desktop', '파일 전수 검사는 한 번만 실행합니다.');
  const entries = {
    ...confirmed,
    ...Object.assign(
      {},
      ...families.map((family) => JSON.parse(fs.readFileSync(`data/image-text/${family}.json`, 'utf8')))
    ),
  } as Record<string, ImageTranscription>;
  expect(Object.keys(entries)).toHaveLength(2347);
  expect(Object.values(entries).filter((e) => e.status === 'reviewed')).toHaveLength(541);
  expect(entries['assets/hvac/assets/questions/2021_2/06.jpg'].question?.choices).toEqual([
    '6857',
    '8857',
    '10857',
    '12857',
  ]);
  expect(entries['assets/hvac-hansol-book/explanations/2-73-6.webp'].text).toContain('308.67 K');
  expect(entries['assets/hvac/assets/questions/2021_1/22.jpg'].question?.choices).toEqual([
    'R-717',
    'R-504',
    'R-22',
    'R-114',
  ]);
  expect(entries['assets/hvac/assets/questions/2021_1/04.jpg'].question?.choices).toEqual([
    '0',
    '0.5',
    '1',
    '∞',
  ]);
  expect(entries['assets/hvac-hansol/questions/2025_2/47.webp'].question?.choices[1]).toBe('112.5mmAq');
  expect(entries['assets/hvac-hansol/questions/2018_3/69.webp'].question?.choices[3]).toBe('2차저항법');
  expect(entries['assets/energy-restored/questions/2022-4-8.webp']).toBeUndefined();
  expect(entries['assets/hvac-hansol/questions/2020_4/13.webp']).toBeUndefined();
  expect(entries['assets/textbook-corrections/hansol-4-186-13.png']).toBeUndefined();
  expect(entries['assets/energy-restored/questions/2024-1-36.webp']?.question?.choices[1]).toContain(
    'kgf/cm²'
  );
  expect(entries['assets/hvac/assets/questions/2025_1/18.jpg']?.question?.choices).toEqual([
    '42.42 kJ/kg',
    '38.64 kJ/kg',
    '36.12 kJ/kg',
    '32.96 kJ/kg',
  ]);
  for (const [original, e] of Object.entries(entries)) {
    expect(crypto.createHash('sha256').update(fs.readFileSync(e.asset)).digest('hex')).toBe(e.sha256);
    expect(allowedTranscription(e, original, 'image')).toBeUndefined();
    if (e.status === 'provisional') expect(allowedTranscription(e, original, 'text')).toBeUndefined();
    if (e.eligible) expect(allowedTranscription(e, original, 'ocr')).toBe(e);
    expect(allowedTranscription({ ...e, asset: 'assets/changed.webp' }, original, 'ocr')).toBeUndefined();
    if (e.question) expect(e.question.choices).toHaveLength(4);
  }
  expect(escapeTranscription('<img onerror="x"> &')).toBe('&lt;img onerror=&quot;x&quot;&gt; &amp;');
  expect(imageSourceKey('https://untrusted.example/assets/energy-textbook/questions/1.webp')).toBe('');
});
test('문제·해설 OCR/이미지 전환·같은 선택 유지·설정 저장·원문 지연 로딩', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', '상세 설정 회귀는 PC에서 검사합니다.');
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'energy-midterm');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
    localStorage.setItem('unified-cbt-answer-layout', 'hotspot');
    localStorage.setItem('cbt-explanation-display-v1', 'ocr');
    sessionStorage.setItem('unified-cbt-android-apk-popup-seen-v351', 'true');
  });
  const errors: string[] = [],
    requests: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('/?safe=1');
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  await page
    .locator('#round-card-school-energy-topic-5')
    .getByRole('button', { name: '학습모드', exact: true })
    .click();
  const card = page
    .locator('.question-card')
    .filter({ has: page.locator('.school-source-chip').filter({ hasText: '2020년 3회 · 원문 8번' }) });
  await expect(card.locator('.question-text')).toContainText('틀린 것은?');
  await expect(card.locator('.choice-copy').nth(0)).toContainText('CO₂');
  await expect(card.locator('.source-question-image')).toHaveCount(0);
  expect(requests.some((url) => url.includes('36709bf20772701ba34b8c40434c8d64.webp'))).toBe(false);
  await card.locator('.choice-button').nth(3).click();
  await expect(card.locator('.choice-button.selected')).toHaveCount(1);
  const figure = card.locator('.transcription-figure').first();
  await expect(figure.locator('.transcription-text')).toContainText('연료소비량이 증가한다');
  await expect(figure.locator('img')).toHaveCount(0);
  await figure.getByRole('button', { name: '이미지로 보기', exact: true }).click();
  await expect(figure.locator('img')).toBeVisible();
  await figure.locator('img').evaluate((im: HTMLImageElement) => im.decode());
  await figure.getByRole('button', { name: '텍스트로 보기', exact: true }).click();
  await card
    .locator('.question-transcription-control')
    .getByRole('button', { name: '이미지로 보기', exact: true })
    .click();
  await expect(card.locator('.source-question-image')).toBeVisible();
  await expect(card.locator('.image-answer-hotspot.selected')).toHaveCount(1);
  await card
    .locator('.question-transcription-control')
    .getByRole('button', { name: '텍스트로 보기', exact: true })
    .click();
  await expect(card.locator('.choice-button.selected')).toHaveCount(1);
  const settings = page.locator('[data-setting="explanationDisplay"]');
  await page.locator('.session-tools').getByRole('button', { name: /설정/ }).click();
  await page.getByRole('button', { name: '해설·이미지', exact: true }).click();
  await settings.getByRole('button', { name: /원문 이미지/ }).click();
  await page.getByRole('button', { name: '설정 닫기', exact: true }).click();
  await expect(card.locator('.source-question-image')).toBeVisible();
  await expect(card.locator('.transcription-text')).toHaveCount(0);
  await page.locator('.session-tools').getByRole('button', { name: /설정/ }).click();
  await settings.getByRole('button', { name: /OCR 텍스트/ }).click();
  await page.getByRole('button', { name: '설정 닫기', exact: true }).click();
  await expect(card.locator('.question-text')).toContainText('과잉공기량');
  for (const theme of ['dark', 'light']) {
    await page.evaluate((theme) => (document.documentElement.dataset.theme = theme), theme);
    await expect(card.locator('.question-text')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await card.screenshot({ path: info.outputPath('cbt-image-text-energy.png') });
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('cbt-explanation-display-v1'))).toBe('ocr');
  expect(errors).toEqual([]);
});

test('공조 임시 OCR·원문 복귀·교재 데이터 첫 화면 분리', async ({ page }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'hvac');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
    localStorage.setItem('unified-cbt-answer-layout', 'hotspot');
    localStorage.setItem('cbt-explanation-display-v1', 'ocr');
    sessionStorage.setItem('unified-cbt-android-apk-popup-seen-v351', 'true');
  });
  await page.addLocatorHandler(page.locator('.pwa-error-notice'), async () => {
    await page.locator('.pwa-error-notice').getByRole('button', { name: '나중에', exact: true }).click();
  });
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('/?safe=1');
  if ((page.viewportSize()?.width || 1440) <= 900)
    await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  expect(requests.some((url) => /textbookPages-v|\/data\/image-text\//.test(url))).toBe(false);
  await page.locator('#round-card-hvac-20261').getByRole('button', { name: '학습모드', exact: true }).click();
  const card = page.locator('.question-card').first();
  await expect(card.locator('.question-text')).toContainText('다음 설명 중 옳지 않은 것은?');
  await expect(card.locator('.question-transcription-control')).toContainText('임시');
  expect(requests.some((url) => url.includes('/data/image-text/hvac.json'))).toBe(true);
  expect(requests.some((url) => url.includes('textbookPages-v'))).toBe(false);
  await card.locator('.choice-button').first().click();
  await card
    .locator('.question-transcription-control')
    .getByRole('button', { name: '이미지로 보기', exact: true })
    .click();
  await expect(card.locator('.source-question-image')).toHaveAttribute('src', /assets\/problem-webp90\//);
  await expect(card.locator('.image-answer-hotspot.selected')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await card.screenshot({ path: info.outputPath('cbt-v60-ocr.png') });
});

test('OCR 파일을 받지 못하면 원문을 풀 수 있음', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', '네트워크 실패 회귀는 한 번만 실행합니다.');
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'hvac');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
    localStorage.setItem('unified-cbt-answer-layout', 'hotspot');
    localStorage.setItem('cbt-explanation-display-v1', 'ocr');
    sessionStorage.setItem('unified-cbt-android-apk-popup-seen-v351', 'true');
  });
  await page.route('**/data/image-text/hvac.json?*', (route) => route.abort());
  await page.goto('/?safe=1');
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  await page.locator('#round-card-hvac-20261').getByRole('button', { name: '학습모드', exact: true }).click();
  const card = page.locator('.question-card').first();
  await expect(card.locator('.source-question-image')).toHaveAttribute('src', /assets\/problem-webp90\//);
  await card.locator('.image-answer-hotspot').first().click();
  await expect(card.locator('.image-answer-hotspot.selected')).toHaveCount(1);
});

test('대조한 지문과 보기 표시, 사진 전환 후 선택 유지', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', '회차에 연결한 전사와 기존 답안 버튼을 검사합니다.');
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'hvac');
    localStorage.setItem('cbt-explanation-display-v1', 'text');
    sessionStorage.setItem('unified-cbt-android-apk-popup-seen-v351', 'true');
  });
  await page.route('**/data/hvac.js?*', async (route) => {
    const response = await route.fetch();
    const fixture = {
      stemHtml: '검증용 <math><mfrac><mn>1</mn><mn>2</mn></mfrac></math>',
      choices: ['①', '②', '③', '③'].map((marker, i) => ({ marker, html: String(i + 1) })),
      visual: false,
      image: 'assets/icons/icon-192.png',
    };
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.CBT_DATA_HVAC.rounds.find(r=>r.id==="hvac-20261").questions[0].reviewedPrint=' +
        JSON.stringify(fixture) +
        ';',
    });
  });
  await page.goto('./?safe=1#/study/rounds');
  await page.locator('#round-card-hvac-20261').getByRole('button', { name: '학습모드', exact: true }).click();
  const card = page.locator('#session-question-1');
  await expect(card.locator('.question-text mfrac')).toHaveCount(1);
  const choice = card.locator('.choice-button').nth(3);
  await expect(choice.locator('.choice-number')).toHaveText('③');
  await choice.click();
  await card.getByRole('button', { name: '이미지로 보기', exact: true }).click();
  await expect(card.locator('.source-question-image')).toHaveAttribute('src', 'assets/icons/icon-192.png');
  await expect(card.locator('.image-answer-hotspot')).toHaveCount(0);
  await card.getByRole('button', { name: '텍스트로 보기', exact: true }).click();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
});
