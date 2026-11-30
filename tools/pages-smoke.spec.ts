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
  await jump.fill(String(index));
  await jump.press('Enter');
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
  await expect(card.getByText('원문 대조 텍스트', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(card.locator('.question-text:visible')).toContainText(stem);
  const choices = card.locator('.choice-button:visible');
  await expect(choices).toHaveCount(4);
  return choices;
}

async function verifyExplanation(card: Locator, choice: Locator, text: string) {
  await choice.click();
  const explanation = card.locator('.explanation-box');
  await expect(explanation).toBeVisible();
  await expect(explanation).toContainText(text);
}

async function verifyOriginal(card: Locator) {
  await card.getByRole('button', { name: '이미지로 보기', exact: true }).click();
  await expectLoadedImage(card.locator('.source-question-image'));
  await card.getByRole('button', { name: '텍스트로 보기', exact: true }).click();
}

test('공조 기말 4-27쪽 36번 지문·분수 보기·선도·해설', async ({ page }) => {
  const card = await openFinal(page, 'cooling', 'hansol::4-27::36');
  const choices = await verifyStudyText(card, '팽창밸브를 통하여');
  await expect(choices.locator('.katex')).toHaveCount(4);
  await expectLoadedImage(card.locator('.question-content img').first());
  await verifyExplanation(card, choices.nth(2), '건조도');
});

test('에너지 기말 415쪽 24번 지문·보기·원문·해설', async ({ page }) => {
  const card = await openFinal(page, 'energy', 'energy::415::24');
  await verifyStudyText(card, '1N에 대한 설명');
  await verifyOriginal(card);
  const choices = await verifyStudyText(card, '1N에 대한 설명');
  await verifyExplanation(card, choices.first(), '힘의 단위');
});

test('공조 교재 1-36쪽 49번 지문·선도 보기 네 개·해설', async ({ page }) => {
  const card = await openBook(page, '한솔 공조 교재', '1-36', 49);
  const choices = await verifyStudyText(card, '습공기 선도');
  const figures = choices.locator('img');
  await expect(figures).toHaveCount(4);
  for (const figure of await figures.all()) {
    await expectLoadedImage(figure);
  }
  await verifyExplanation(card, choices.first(), '습공기의 노점온도');
});

test('에너지 교재 415쪽 24번 지문·보기·원문·해설', async ({ page }) => {
  const card = await openBook(page, '에너지설비 교재', '415', 24);
  await verifyStudyText(card, '1N에 대한 설명');
  await verifyOriginal(card);
  const choices = await verifyStudyText(card, '1N에 대한 설명');
  await verifyExplanation(card, choices.first(), '힘의 단위');
});
