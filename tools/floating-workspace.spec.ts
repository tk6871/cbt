/* 풀이 메뉴에서 열 수 있는 실제 도구의 공통 재질과 해설·초기화 동작을 검사한다. */
import { test, expect, type Page, type Locator } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

async function start(page: Page, theme: string) {
  await page.addInitScript((value) => {
    localStorage.setItem('unified-cbt-theme', value);
  }, theme);
  await page.addLocatorHandler(page.locator('.pwa-error-notice'), (notice) =>
    notice.getByRole('button', { name: '나중에' }).click()
  );
  await page.goto('./#/study/school-sports');
  const all = page.locator('.final-tool').filter({ hasText: '전체 문제' });
  await all.locator('summary').click();
  await all.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect(page.locator('#session-question-1')).toBeVisible();
}

function appearance(button: Locator) {
  return button.evaluate((node) => {
    const style = getComputedStyle(node);
    return [
      style.fontFamily,
      style.fontSize,
      style.fontWeight,
      style.lineHeight,
      style.height,
      style.borderRadius,
    ];
  });
}

for (const theme of ['light', 'dark']) {
  test(theme + ' 테마에서 풀이 창과 메인 버튼이 글꼴과 크기를 공유한다', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.setViewportSize({ width: 2048, height: 996 });
    await start(page, theme);
    const card = page.locator('#session-question-1');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const ai = card.getByRole('button', { name: 'AI 질문', exact: true });
    const base = await appearance(ai);
    for (const [title, opener] of [
      ['AI 질문', ai],
      ['풀이 메모', button('풀이 메모')],
      ['계산기', button('계산기')],
      ['이상 신고', card.getByRole('button', { name: '이상 신고' })],
      ['문제 번호', page.locator('.study-session-controls').getByRole('button', { name: /총 .*문제/ })],
      ['공식·단위', button('공식·단위')],
      ['단축키', button('단축키 보기')],
    ] as const) {
      await opener.click();
      const panel = page.getByRole('region', { name: title, exact: true });
      const close = panel.getByRole('button', { name: title + ' 닫기' });
      await expect(close).toBeVisible();
      expect(await appearance(close), title).toEqual(base);
      const radius = await panel.evaluate((el) => getComputedStyle(el).borderRadius);
      expect(radius).toBe('16px');
      if (title === 'AI 질문') {
        expect(await appearance(panel.getByRole('button', { name: '프롬프트 복사', exact: true }))).toEqual(
          base
        );
        await expect(panel.locator('textarea')).toHaveCSS('font-family', base[0]);
      }
      if (title === '계산기') {
        const frame = panel.frameLocator('iframe');
        await expect(frame.locator('html')).toHaveAttribute('data-embedded', 'study');
        await expect(frame.locator('[data-value="7"]')).toHaveCSS('font-family', base[0]);
        await frame.locator('[data-value="7"]').click();
        await expect(frame.locator('#calculatorInput')).toHaveValue(/7/);
      }
      await close.click();
      await expect(panel).toHaveCount(0);
    }

    // 해설을 복수로 고정한 상태에서 확인창을 취소하거나 확정해도 적용 범위는 현재 페이지다.
    await card.locator('.choice-button').nth(2).click();
    const panels = page.locator('.study-glass-panel[data-tool=explanation]');
    await panels.first().getByRole('button', { name: '해설 고정', exact: true }).click();
    await page.locator('#session-question-2 .choice-button').nth(1).click();
    await expect(panels).toHaveCount(2);
    expect(await appearance(panels.first().getByRole('button', { name: '해설 닫기' }))).toEqual(base);
    const head = panels.first().locator('header');
    const before = (await head.boundingBox())!;
    const grip = (await head.locator('small').boundingBox())!;
    await page.mouse.move(grip.x + 4, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(before.x - 70, before.y + 70, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => Math.abs((await head.boundingBox())!.x - before.x)).toBeGreaterThan(20);
    await panels.last().getByRole('button', { name: '해설 닫기' }).click();
    await panels.first().getByRole('button', { name: '해설 닫기' }).click();

    await button('현재 페이지 초기화').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('답 2개');
    await dialog.getByRole('button', { name: '취소' }).click();
    await expect(card.locator('.choice-button').nth(2)).toHaveAttribute('aria-pressed', 'true');
    await button('현재 페이지 초기화').click();
    await dialog.getByRole('button', { name: '초기화', exact: true }).click();
    await expect(button('현재 페이지 초기화')).toBeDisabled();

    const widths = [];
    for (const width of [1819, 1820]) {
      await page.setViewportSize({ width, height: 990 });
      widths.push((await card.boundingBox())!.width);
    }
    expect(Math.abs(widths[1] - widths[0])).toBeLessThan(3);
    const text = card.locator('.question-text');
    const beforeReading = parseFloat(await text.evaluate((el) => getComputedStyle(el).fontSize));
    await button('설정').click();
    await dialog.getByLabel('설정 찾기', { exact: true }).fill('고해상도');
    await dialog.getByRole('switch', { name: '고해상도 가독성' }).click();
    await expect
      .poll(async () => parseFloat(await text.evaluate((el) => getComputedStyle(el).fontSize)))
      .toBeGreaterThan(beforeReading);
    await dialog.getByRole('button', { name: '풀이로 돌아가기' }).click();
    await page.locator('.session-leading button').first().click();
    await expect(dialog).toContainText('풀이를 나갈까요?');
    expect(await appearance(dialog.getByRole('button', { name: '계속 풀기' }))).toEqual(base);
  });
}

test('휴대폰 해설을 펼치고 축소·고정·탭 전환한 뒤 하단 이동 버튼을 누른다', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop');
  await start(page, 'light');
  await page.getByRole('button', { name: '풀이 메뉴 열기' }).click();
  await page.locator('.sidebar.shared-menu-open .mobile-menu-close').click();
  const panel = page.getByRole('region', { name: '해설', exact: true });
  await page.locator('#session-question-1 .choice-button').nth(2).click();
  await panel.getByRole('button', { name: '펼치기', exact: true }).click();
  await panel.getByRole('button', { name: '축소', exact: true }).click();
  await expect(panel.locator('.study-glass-preview')).toBeVisible();
  await panel.getByRole('button', { name: '해설 고정', exact: true }).click();
  await page.locator('#session-question-2 .choice-button').nth(1).click();
  await panel.getByRole('button', { name: '1번 해설', exact: true }).click();
  await expect(panel.getByRole('button', { name: '해설 고정 해제' })).toBeVisible();
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  );
  const next = page.locator('.pager').getByRole('button', { name: /다음 →/ });
  await expect
    .poll(
      async () =>
        (await panel.boundingBox())!.y + (await panel.boundingBox())!.height - (await next.boundingBox())!.y
    )
    .toBeLessThanOrEqual(0);
  await next.click();
  await expect(page.locator('#session-question-7')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(4);
});

test('PC에서 연 두 임시 해설은 각각 답을 고른 시점부터 20초 뒤 닫힌다', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.setViewportSize({ width: 2048, height: 996 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page, 'light');
  await page.clock.install();
  const panels = page.locator('.study-glass-panel[data-tool=explanation]');
  await page.locator('#session-question-1 .choice-button').nth(2).click();
  await expect(panels).toHaveCount(1);
  await page.clock.fastForward(6000);
  await page.locator('#session-question-2 .choice-button').nth(1).click();
  await expect(panels).toHaveCount(2);
  await page.clock.fastForward(14500);
  await expect(panels).toHaveCount(1);
  await expect(panels.locator('header small')).toHaveText('2번');
  await page.clock.fastForward(6000);
  await expect(panels).toHaveCount(0);
});

test('모바일에서 하단 이동 버튼까지 스크롤하면 임시 해설이 닫힌다', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop');
  await start(page, 'dark');
  await page.locator('#session-question-1 .choice-button').nth(2).click();
  const panel = page.getByRole('region', { name: '해설', exact: true });
  await expect(panel).toBeVisible();
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  );
  await expect(panel).toHaveCount(0);
  await page
    .locator('.pager')
    .getByRole('button', { name: /다음 →/ })
    .click();
  await expect(page.locator('#session-question-7')).toBeVisible();
});
