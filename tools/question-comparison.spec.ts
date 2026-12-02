/* 실제 풀이 진입점에서 검수 기록과 문항 열에 따른 해설 배치를 확인한다. */
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('문항 쌍을 비교하고 저장한 검수 결과를 다시 연다', async ({ page }) => {
  await page.goto('./#/study/school-sports');
  const open = page.getByRole('button', { name: '중복·유사 문제 모아보기' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: '중복·유사 문제 모아보기' });
  await expect(dialog.locator('article')).toHaveCount(2, { timeout: 75000 });
  await expect(
    dialog
      .locator('article')
      .first()
      .getByText(/정답 [1-4]번/)
  ).toBeVisible();
  await dialog.getByRole('button', { name: '보류', exact: true }).click();
  await dialog.getByRole('button', { name: '닫기' }).click();
  await page.reload();
  await open.click();
  await expect(dialog.getByRole('button', { name: '보류', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await dialog.getByRole('checkbox', { name: '미검수만' }).check();
  await expect(dialog.getByRole('button', { name: '표시 취소' })).toHaveCount(0);
});

test('열 양쪽의 해설 폭과 충돌을 창 크기 변경 전후에 측정한다', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 2048, height: 996 });
  await page.goto('./#/study/school-sports');
  const all = page.locator('.final-tool').filter({ hasText: '전체 문제' });
  await all.locator('summary').click();
  await all.getByRole('button', { name: '학습모드', exact: true }).click();
  for (const [n, answer] of [
    [1, 3],
    [2, 2],
    [4, 4],
  ]) {
    await page
      .locator('#session-question-' + n + ' .choice-button')
      .nth(answer - 1)
      .click();
    await page
      .locator('[data-explanation-anchor="session-question-' + n + '"]')
      .getByRole('button', { name: '해설 고정', exact: true })
      .click();
  }
  const panels = page.locator('[data-explanation-anchor]');
  await expect(panels).toHaveCount(3);
  for (const width of [2048, 1440, 1024, 2560]) {
    await page.setViewportSize({ width, height: 996 });
    if (width <= 1440) {
      const dock = page.locator('.study-glass-panel[data-placement="bottom"]');
      await expect(dock).toBeVisible();
      await expect(dock.locator('.study-glass-tabs button')).toHaveCount(3);
      continue;
    }
    await expect(panels).toHaveCount(3);
    await expect
      .poll(() =>
        panels.evaluateAll((elements) => {
          const rects = elements.map((el) => el.getBoundingClientRect());
          return elements.every((el, i) => {
            const anchor = document.getElementById(el.getAttribute('data-explanation-anchor')!)!;
            const r = rects[i];
            return (
              r.width >= 240 &&
              r.width <= 421 &&
              (r.right <= anchor.closest('.question-columns')!.getBoundingClientRect().left ||
                r.left >= anchor.closest('.question-columns')!.getBoundingClientRect().right) &&
              r.height <= anchor.getBoundingClientRect().height + 1 &&
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              r.top >= 0 &&
              r.bottom <= innerHeight + 1 &&
              rects
                .slice(i + 1)
                .every(
                  (b) => b.left >= r.right || b.right <= r.left || b.top >= r.bottom || b.bottom <= r.top
                )
            );
          });
        })
      )
      .toBe(true);
  }
  // 제목줄 드래그 및 우하단 크기 조절은 선택한 창에만 적용한다.
  const panel = panels.first();
  const before = (await panel.boundingBox())!;
  await page.mouse.move(before.x + before.width - 3, before.y + before.height - 3);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width - 80, before.y + before.height + 12, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await panel.boundingBox())!.width).toBeLessThan(before.width - 30);
});
