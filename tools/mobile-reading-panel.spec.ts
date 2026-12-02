/* 실제 모바일 풀이에서 창의 높이, 문항 복귀와 직접 닫기, Android 설치 안내 빈도를 검사한다. */
import { devices, expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('문항을 따라 해설이 사라졌다가 돌아오고 직접 닫으면 다시 열리지 않는다', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop');
  await page.goto('./#/study/school-sports');
  const all = page.locator('.final-tool').filter({ hasText: '전체 문제' });
  await all.locator('summary').click();
  await all.getByRole('button', { name: '학습모드', exact: true }).click();
  const first = page.locator('#session-question-1');
  const second = page.locator('#session-question-2');
  const panel = page.getByRole('region', { name: '해설', exact: true });
  await first.locator('.choice-button').nth(2).click();
  await expect(panel.locator('header')).toHaveText('1번');
  expect((await panel.boundingBox())!.height).toBeLessThan(115);
  const position = async (card: typeof first) =>
    card.evaluate((el) => {
      const top = document.querySelector('.session-topbar')!.getBoundingClientRect().bottom;
      window.scrollBy({ top: el.getBoundingClientRect().top - top - 4, behavior: 'instant' });
    });
  await position(second);
  await expect(panel).toHaveCount(0);
  // 숨겨진 상태에서 실제 자동 닫힘 시간까지 지나도 복귀할 때 본문을 다시 읽을 수 있다.
  await new Promise((resolve) => setTimeout(resolve, 20500));
  await position(first);
  await expect(panel.locator('header')).toHaveText('1번');
  await panel.getByRole('button', { name: '해설 닫기' }).click();
  await expect(panel).toHaveCount(0);
  await second.locator('.question-text').tap();
  await first.locator('.question-text').tap();
  await expect(panel).toHaveCount(0);
});

test('Android 브라우저의 앱 설치 안내는 새 탭에서 반복되지 않는다', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop');
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    baseURL,
    serviceWorkers: 'block',
    ignoreHTTPSErrors: true,
  });
  try {
    const page = await context.newPage();
    await page.goto('./');
    const dialog = page.locator('.android-apk-popup');
    await expect(dialog).toContainText('웹 업데이트');
    await dialog.getByRole('button', { name: '나중에' }).click();
    const next = await context.newPage();
    await next.goto('./');
    await expect(next.getByRole('button', { name: 'Android 앱 다운로드 안내 열기' })).toBeVisible();
    await expect(next.locator('.android-apk-popup')).toHaveCount(0);
  } finally {
    await context.close();
  }
});
