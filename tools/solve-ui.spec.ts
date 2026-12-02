/* 회귀 검사에서 ‘스포츠리더십 문항 도구·상단·이동은 같은 글자 스타일과 작은 버튼을 사용한다’ 시나리오를 확인한다. */

import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/functions/v1/cbt-analytics', (route) => route.abort());
  await page.addLocatorHandler(page.locator('.pwa-error-notice'), (notice) =>
    notice.getByRole('button', { name: '나중에', exact: true }).click()
  );
});

async function launchRound(page: Page, key: string, round: string, mode: string) {
  await page.addInitScript((qualification) => {
    localStorage.setItem('modern-cbt-qualification-industrial', qualification);
  }, key);
  await page.goto('./?safe=1#/study/rounds');
  await page.locator(`#round-card-${round}`).getByRole('button', { name: mode, exact: true }).click();
}

async function visibleButtonStyles(buttons: Locator, family: string, height: number, cardTools = false) {
  await expect(buttons.first()).toBeVisible();
  const styles = await buttons.evaluateAll((nodes) =>
    nodes.map((node) => {
      const button = node as HTMLElement;
      const style = getComputedStyle(button);
      const face = getComputedStyle(button, '::before');
      return {
        height: button.offsetHeight,
        width: button.offsetWidth,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
        faceHeight: button.offsetHeight - parseFloat(face.top) - parseFloat(face.bottom),
        textClipped: button.scrollWidth > button.clientWidth + 1,
      };
    })
  );
  expect(styles.length).toBeGreaterThanOrEqual(2);
  for (const style of styles) {
    expect(style.height).toBe(height);
    expect(style.width).toBeGreaterThanOrEqual(height);
    const primaryFont = style.fontFamily.split(',')[0].replace(/["']/g, '');
    expect(primaryFont).toBe(family);
    expect(style.fontSize).toBe('13px');
    expect(style.fontWeight).toBe('600');
    expect(style.lineHeight).toBe('15.6px');
    expect(style.textClipped).toBe(false);
    if (cardTools) expect(style.faceHeight).toBe(32);
  }
}

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

const cardTools = '.question-utilities > button:visible';
const topTools = ':is(.session-leading, .session-tools) > button:not(.timer-button):visible';
const buttonHeight = (project: string) => (project === 'desktop' ? 32 : 44);
const defaultFont = 'Nanum Gothic';

test('스포츠리더십 문항 도구·상단·이동은 같은 글자 스타일과 작은 버튼을 사용한다', async ({ page }, info) => {
  if (info.project.name === 'desktop') await page.setViewportSize({ width: 2048, height: 996 });
  await page.goto('./?safe=1#/study/school-sports');
  const full = page.locator('.final-tool').filter({ hasText: '전체 문제' });
  await full.locator('summary').click();
  await full.getByRole('button', { name: '학습모드', exact: true }).click();
  const first = page.locator('#session-question-1');
  await expect(first).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const height = buttonHeight(info.project.name);
  await expect(first.locator(cardTools)).toHaveCount(5);
  await visibleButtonStyles(first.locator(cardTools), defaultFont, height, true);
  await visibleButtonStyles(page.locator(topTools), defaultFont, height);
  await visibleButtonStyles(page.locator('.pager > button:visible'), defaultFont, height);
  await expect(page.locator('.session-status-strip small').first()).toHaveCSS('font-size', '11px');

  await expect(page.locator('.question-columns .question-card')).toHaveCount(6);
  const second = page.locator('#session-question-2');
  const unanswered = await second.evaluate((card) => {
    const grid = card.querySelector<HTMLElement>('[data-react-view="answer-choices"]')!;
    const choice = grid.querySelector('button')!;
    return {
      bottomSpace: card.getBoundingClientRect().bottom - grid.getBoundingClientRect().bottom,
      choiceHeight: choice.getBoundingClientRect().height,
    };
  });
  expect(unanswered.bottomSpace).toBeLessThanOrEqual(12);
  if (info.project.name !== 'desktop') {
    expect(unanswered.choiceHeight).toBeGreaterThanOrEqual(44);
  }
  if (info.project.name === 'iphone-14-pro') {
    const choices = (number: number) =>
      page.locator(`#session-question-${number} [data-react-view="answer-choices"]`);
    const columnCount = (el: Element) => getComputedStyle(el).gridTemplateColumns.split(' ').length;
    await expect.poll(() => choices(2).evaluate(columnCount)).toBe(1);
    await expect.poll(() => choices(4).evaluate(columnCount)).toBe(2);
  }

  const correctChoice = first.locator('.choice-button').nth(2);
  // 모바일에서는 답을 누르기 전에 보기가 화면에 들어온 상태에서 위치를 잰다.
  await correctChoice.scrollIntoViewIfNeeded();
  const previous = await second.boundingBox();
  await correctChoice.click();
  const panel = page.locator('.study-glass-panel[data-tool=explanation]');
  await expect(panel).toBeVisible();
  if (info.project.name === 'desktop') {
    await expect(panel).not.toHaveAttribute('data-placement', 'bottom');
  } else {
    await expect(panel).toHaveAttribute('data-placement', 'bottom');
    await expect(panel.locator('.study-glass-preview')).toBeVisible();
    await panel.getByRole('button', { name: '펼치기', exact: true }).click();
  }
  await expect(panel.locator('.explanation-box')).toBeVisible();
  expect(Math.abs((await second.boundingBox())!.y - previous!.y)).toBeLessThanOrEqual(1);
  await panel.getByRole('button', { name: '해설 닫기', exact: true }).click();
  const reopen = first.getByRole('button', { name: '해설 보기', exact: true });
  await expect(reopen).toBeVisible();
  await visibleButtonStyles(first.locator(cardTools), defaultFont, height, true);
  await reopen.click();
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: '해설 닫기', exact: true }).click();
  await expectNoOverflow(page);

  if (info.project.name === 'desktop') {
    const gutter = () =>
      page.locator('.session-main').evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        return Math.abs(bounds.left - (innerWidth - bounds.right));
      });
    await expect.poll(gutter).toBeLessThan(1);
    await expect(page.locator('.session-main')).toHaveCSS('width', '1600px');
    await first.locator('.reading-focus').click();
    await expect(page.locator('.question-columns')).toHaveClass(/reading-one/);
    await expect(page.locator('.question-columns')).toHaveCSS('width', '900px');
    await expect(page.locator('.pager')).toHaveCSS('width', '900px');
  }
});

test('공조 고밀도 풀이 도구와 이동 버튼에 선택한 D2Coding을 적용한다', async ({ page }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem('unified-cbt-solve-layout', 'comcbt');
    localStorage.setItem('unified-cbt-font-family', 'd2coding');
  });
  await launchRound(page, 'hvac', 'hvac-20160306', '학습모드');
  const height = buttonHeight(info.project.name);
  await expect(page.locator('.session-shell')).toHaveClass(/layout-comcbt/);
  await page.evaluate(() => document.fonts.ready);
  await visibleButtonStyles(page.locator('#session-question-1').locator(cardTools), 'D2Coding', height, true);
  await visibleButtonStyles(page.locator('.compact-session-pager > button:visible'), 'D2Coding', height);
  await expectNoOverflow(page);
});

test('산업안전 시험에서 문항 도구와 OMR을 함께 연다', async ({ page }, info) => {
  await launchRound(page, 'safety-engineer', 'safety-engineer-20220305', 'CBT 시험모드');
  const first = page.locator('#session-question-1');
  const height = buttonHeight(info.project.name);
  await expect(first.locator(cardTools)).toHaveCount(4);
  await visibleButtonStyles(first.locator(cardTools), defaultFont, height, true);
  const sheet = page.locator('.omr-sheet');
  if (!(await sheet.isVisible())) {
    await page.getByRole('button', { name: 'OMR 열기', exact: true }).click();
  }
  await expect(sheet).toBeVisible();
  await expectNoOverflow(page);
});

test('교재 풀이의 저장·AI 질문·신고도 같은 글꼴과 버튼 크기를 쓴다', async ({ page }, info) => {
  await page.goto('./?safe=1#/study/rounds');
  await page.getByRole('button', { name: '교재 페이지별', exact: true }).click();
  await page
    .locator('.library-books')
    .getByRole('button', { name: /에너지설비 교재/ })
    .click();
  await page.getByRole('button', { name: '쪽번호로 바로 열기 ↗', exact: true }).click();
  await page.getByRole('textbox', { name: '쪽번호', exact: true }).fill('415');
  await page.getByRole('button', { name: '문제 풀기 →', exact: true }).click();
  const card = page.locator('.book-sheet-question').filter({
    has: page.getByRole('heading', { name: '교재 24번', exact: true }),
  });
  const buttons = card.locator('.book-question-tools > button:visible');
  await expect(buttons).toHaveCount(3);
  await visibleButtonStyles(buttons, defaultFont, buttonHeight(info.project.name), true);
});

test('10문제·4문제 배치와 풀이 저장을 뒤로·앞으로 이동 및 새로고침 뒤에 복원한다', async ({ page, hasTouch }, info) => {
  if (info.project.name === 'desktop') await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('./?safe=1#/study/school-sports');
  const full = page.locator('.final-tool').filter({ hasText: '전체 문제' });
  const cards = page.locator('.question-columns .question-card');
  await full.locator('summary').click();
  await full.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect(cards).toHaveCount(6);
  const count = page.getByLabel('문제 표시');
  await count.selectOption('10');
  await expect(cards).toHaveCount(10);
  await count.selectOption('4');
  await expect(cards).toHaveCount(4);
  const range = page.getByRole('button', { name: /1–4번/ });
  await range.click();
  const numbers = page.locator('.study-glass-panel[data-tool=questions]');
  await numbers.getByRole('button', { name: '9번 미응답', exact: true }).click();
  await expect(page.getByRole('button', { name: /9–12번/ })).toBeVisible();
  const card = page.locator('#session-question-9');
  await card.locator('.choice-button').first().click();
  await expect(card.locator('.choice-button').first()).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  const exit = page.getByRole('dialog', { name: '풀이를 나갈까요?' });
  if (!hasTouch) {
    await expect(exit.getByRole('button', { name: '계속 풀기' })).toBeFocused();
    await exit.press('Escape');
    await expect(card).toBeVisible();
    await page.goBack();
    await exit.getByRole('button', { name: '저장하고 나가기' }).click();
  }
  await expect(full).toBeVisible();
  await expect(exit).toHaveCount(0);
  await page.goForward();
  await expect(card.locator('.choice-button').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(count).toHaveValue('4');
  await page.reload();
  await expect(count).toHaveValue('4');
  await expect(card.locator('.choice-button').first()).toHaveAttribute('aria-pressed', 'true');
  const stored = await page.evaluate(() => localStorage.getItem('cbt:study-page-size'));
  expect(stored).toBe('4');
});
