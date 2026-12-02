/* 회귀 검사에서 ‘공조 기말 4-27쪽 36번 지문·분수 보기·선도·해설’ 시나리오를 확인한다. */

import { expect, test, type Locator, type Page } from '@playwright/test';

// 배포 후보의 실제 정적 파일과 공개 자료 응답으로 검증한다.
test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cbt-explanation-display-v1', 'text');
  });
  await page.route('**/functions/v1/cbt-analytics', (route) => route.abort());
  await page.addLocatorHandler(page.locator('.pwa-error-notice'), (notice) =>
    notice.getByRole('button', { name: '나중에', exact: true }).click()
  );
});

async function openFinal(page: Page, course: 'cooling' | 'energy', bookId: string) {
  await page.goto(`./?safe=1#/study/school-${course}`);
  const fullSet = page
    .locator('.final-tool')
    .filter({ has: page.locator('summary', { hasText: '전체 문제' }) });
  await fullSet.locator('summary').click();
  await fullSet.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect(page.locator('#session-question-1')).toBeVisible();

  // 전체 범위의 순서가 바뀌어도 교재 쪽·번호로 같은 문항을 고른다.
  const itemIndex = () =>
    page.evaluate((prefix) => {
      const storageKey = 'unified-cbt-learning-session-industrial';
      const ids = JSON.parse(localStorage.getItem(storageKey) ?? '{}').itemIds as string[] | undefined;
      return ids?.findIndex((id) => id.startsWith(prefix)) ?? -1;
    }, `book-study::${bookId}::`);
  await expect
    .poll(itemIndex, { message: `기말 문제 목록에 ${bookId} 문항이 있어야 합니다.` })
    .toBeGreaterThanOrEqual(0);
  const index = (await itemIndex()) + 1;
  const jump = page.getByRole('spinbutton', { name: '이동할 문제 번호' });
  if (await jump.isVisible()) {
    await jump.fill(String(index));
    await jump.press('Enter');
  } else {
    await page
      .locator('.study-session-controls')
      .getByRole('button', { name: /번 \/ 총 .*문제/ })
      .click();
    await page
      .getByRole('region', { name: '문제 번호', exact: true })
      .getByRole('button', { name: `${index}번 미응답`, exact: true })
      .click();
  }
  return page.locator(`#session-question-${index}`);
}

async function openBook(page: Page, book: string, printedPage: string, number: number) {
  await page.goto('./?safe=1#/study/rounds');
  await page.getByRole('button', { name: '교재 페이지별', exact: true }).click();
  await page.locator('.library-books').getByRole('button', { name: book, exact: false }).click();
  await page.getByRole('button', { name: '쪽번호로 바로 열기 ↗', exact: true }).click();
  await page.getByRole('textbox', { name: '쪽번호', exact: true }).fill(printedPage);
  await page.getByRole('button', { name: '문제 풀기 →', exact: true }).click();
  return page.locator('.book-sheet-question').filter({
    has: page.getByRole('heading', { name: `교재 ${number}번`, exact: true }),
  });
}

async function expectLoadedImage(image: Locator) {
  await image.scrollIntoViewIfNeeded({ timeout: 10_000 });
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth), {
      message: '원문 이미지가 실제로 다운로드되어 표시되어야 합니다.',
      timeout: 20_000,
    })
    .toBeGreaterThan(0);
}

async function verifyStudyText(card: Locator, stem: string) {
  await expect(card.locator('.question-text:visible')).toContainText(stem, { timeout: 30_000 });
  const choices = card.locator('.choice-button:visible');
  await expect(choices).toHaveCount(4);
  return choices;
}

async function verifyExplanation(page: Page, choice: Locator, text: string) {
  await choice.click();
  const pane = page.locator('.study-glass-panel[data-tool=explanation]');
  const expand = pane.getByRole('button', { name: '펼치기', exact: true });
  if (await expand.isVisible()) await expand.click();
  const explanation = pane.locator('.explanation-box');
  await expect(explanation).toBeVisible();
  await expect(explanation).toContainText(text);
}

async function verifyOriginal(card: Locator) {
  await card.getByRole('button', { name: '이미지 보기', exact: true }).click();
  await expectLoadedImage(card.locator('.source-question-image'));
  await card.getByRole('button', { name: '텍스트 보기', exact: true }).click();
}

test('공조 기말 4-27쪽 36번 지문·분수 보기·선도·해설', async ({ page }) => {
  const card = await openFinal(page, 'cooling', 'hansol::4-27::36');
  const choices = await verifyStudyText(card, '팽창밸브를 통하여');
  await expect(choices.locator('.katex')).toHaveCount(4);
  await expectLoadedImage(card.locator('.question-content img').first());
  await verifyExplanation(page, choices.nth(2), '건조도');
});

test('에너지 기말 415쪽 24번 지문·보기·원문·해설', async ({ page }) => {
  const card = await openFinal(page, 'energy', 'energy::415::24');
  await verifyStudyText(card, '1N에 대한 설명');
  await verifyOriginal(card);
  const choices = await verifyStudyText(card, '1N에 대한 설명');
  await verifyExplanation(page, choices.first(), '힘의 단위');
});

test('공조 교재 1-36쪽 49번 지문·선도 보기 네 개·해설', async ({ page }) => {
  const card = await openBook(page, '한솔 공조 교재', '1-36', 49);
  const choices = await verifyStudyText(card, '습공기 선도');
  const figures = choices.locator('img');
  await expect(figures).toHaveCount(4);
  for (const figure of await figures.all()) {
    await expectLoadedImage(figure);
  }
  await verifyExplanation(page, choices.first(), '습공기의 노점온도');
});

test('에너지 교재 415쪽 24번 지문·보기·원문·해설', async ({ page }) => {
  const card = await openBook(page, '에너지설비 교재', '415', 24);
  await verifyStudyText(card, '1N에 대한 설명');
  await verifyOriginal(card);
  const choices = await verifyStudyText(card, '1N에 대한 설명');
  await verifyExplanation(page, choices.first(), '힘의 단위');
});

test('에너지 397쪽 16번의 중첩분수를 해설 미리보기와 고정에서 유지한다', async ({ page }, info) => {
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 1280, height: 1000 });
  }
  const card = await openFinal(page, 'energy', 'energy::397::16');
  const choices = await verifyStudyText(card, '가역단열변화');
  await choices.first().click();
  const pane = page.locator('.study-glass-panel[data-tool=explanation]');
  const bottom = pane.and(page.locator('[data-placement="bottom"]'));
  await expect(bottom.locator('.study-glass-preview math mfrac').last()).toBeVisible();
  await bottom.getByRole('button', { name: '해설 고정', exact: true }).click();
  await expect(bottom.locator('.explanation-box math mfrac').last()).toBeVisible();
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 1600, height: 1000 });
    const beside = pane.and(page.locator(':is([data-placement="left"], [data-placement="right"])'));
    await expect(beside.locator('.explanation-box math mfrac').last()).toBeVisible();
  }
  for (const annotation of await pane.locator('math annotation').all()) {
    await expect(annotation).toBeHidden();
  }
});

test('에너지 첫 회차에서 계산식 선택을 거른 실제 풀이 문항 수가 목록과 일치한다', async ({ page }) => {
  await page.goto('./?safe=1#/study/school-energy');
  const first = page.locator('.final-range').first();
  await expect(first.locator('[data-range-count]')).toHaveAttribute('data-range-count', '80');
  const archive = page.waitForResponse((response) => response.url().includes('/study-assets/study-'));
  await page.getByLabel('비슷한 문제도 제외', { exact: true }).check();
  await page.getByLabel('계산문제 제외', { exact: true }).check();
  await archive;
  await expect(first.locator('[data-range-count]')).not.toHaveAttribute('data-range-count', '80');
  const count = Number(await first.locator('[data-range-count]').getAttribute('data-range-count'));
  await first.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}');
        return saved.itemIds?.length || 0;
      })
    )
    .toBe(count);
  const exercise = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}');
    return saved.itemIds as string[];
  });
  expect(exercise.some((id) => id.includes('energy::397::16'))).toBe(false);
  expect(new Set(exercise).size).toBe(count);
});

test('에너지 398쪽 20번 카르노 해설은 고정해도 선도만 본문 사이에 표시한다', async ({ page }, info) => {
  if (info.project.name === 'desktop') await page.setViewportSize({ width: 1920, height: 1080 });
  const card = await openFinal(page, 'energy', 'energy::398::20');
  const choices = await verifyStudyText(card, '카르노사이클의 작동순서');
  await choices.first().click();
  const pane = page.getByRole('region', { name: '해설', exact: true });
  await pane.getByRole('button', { name: '해설 고정', exact: true }).click();
  const body = pane.locator('.explanation-box > .printed-study');
  await expect(body.locator('img')).toHaveCount(1);
  await expectLoadedImage(body.locator('img'));
  await expect(body.locator('img')).toHaveAttribute('src', /e309b4c025c2c24d9030555d3a847380d/);
  await expect(body).toContainText('카르노 사이클의 순환과정');
  await expect(body).toContainText('4 → 1 : 단열압축');
  await expect(pane.locator('details:not([open]) img:visible')).toHaveCount(0);
});

test('이전한 원문 사진을 열고 해설 표의 행과 열을 읽는다', async ({ page }) => {
  const card = await openFinal(page, 'energy', 'energy::398::19');
  await verifyStudyText(card, '실제공기량과 이론공기량');
  await card.getByRole('button', { name: '이미지 보기', exact: true }).click();
  const original = card.locator('.source-question-image');
  await expectLoadedImage(original);
  await expect(original).toHaveAttribute('src', /\/study-assets\/bank-media\//);
  await card.getByRole('button', { name: '텍스트 보기', exact: true }).click();
  await verifyExplanation(page, card.locator('.choice-button:visible').nth(2), '수분식');
  const table = page.getByRole('region', { name: '해설', exact: true }).locator('.explanation-box table');
  await expect(table.locator('tr').first().locator('th, td')).toHaveText([
    '기체연료',
    '액체연료',
    '고체연료',
  ]);
  await expect(table.locator('tr').nth(1).locator('th, td').first()).toHaveText('1.1~1.3');
});

test('511쪽 팽창탱크 해설은 전체 사진 대신 팽창수관까지 재단한 도해를 연다', async ({ page }) => {
  const card = await openBook(page, '에너지설비 교재', '511', 35);
  await verifyExplanation(
    page,
    card.locator('.choice-button:visible').nth(3),
    '개방식 팽창탱크의 구조 및 명칭'
  );
  const figure = page
    .getByRole('region', { name: '해설', exact: true })
    .locator('.explanation-box .printed-study img');
  await expect(figure).toHaveCount(1);
  await expectLoadedImage(figure);
  await expect(figure).toHaveAttribute('src', /0e15bfb2fafce827bdc8d2bb1e93eee78/);
  expect(await figure.evaluate((element: HTMLImageElement) => element.naturalHeight)).toBe(381);
});
