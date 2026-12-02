/* 학습 화면에 도구가 추가될 때 공통 테마와 키보드로 조작하는 필터를 확인한다. */
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

for (const theme of ['light', 'dark']) {
  test(theme + ' 기말 도구와 제외 필터가 테마 및 선택 상태를 따른다', async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('unified-cbt-theme', value), theme);
    await page.goto('./?safe=1#/study/school-cooling');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const actions = page.locator('.study-control-row button');
    await expect(actions).toHaveCount(3);
    const styles = await actions.evaluateAll((nodes) =>
      nodes.map((node) => {
        const css = getComputedStyle(node);
        return [css.fontFamily, css.height, css.borderRadius, css.backgroundColor];
      })
    );
    expect(styles[0][2]).not.toBe('0px');
    expect(styles[1]).toEqual(styles[0]);
    expect(styles[2]).toEqual(styles[0]);
    const checkbox = page.getByLabel('계산문제 제외', { exact: true });
    const chip = page.locator('.study-filters label').filter({ has: checkbox });
    await checkbox.uncheck();
    const off = await chip.evaluate((node) => getComputedStyle(node).backgroundColor);
    await checkbox.focus();
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked();
    expect(await chip.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(off);
  });
}
