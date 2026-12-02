/* 실제 기말 문항의 추천 근거와 계산기 답 저장·복원을 함께 확인한다. */
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('유력 계산 문제만 풀고 정답 숫자를 계산기에서 다시 사용한다', async ({ page, context }) => {
  await page.goto('./?safe=1#/study/school-energy');
  await page.getByRole('button', { name: '계산 문제 모아보기', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '계산 문제 모아보기' });
  const all = dialog.getByRole('button', { name: /^계산 전체 \d/ });
  const priority = dialog.getByRole('button', { name: /^유력 \d/ });
  await priority.click();
  const count = Number((await priority.innerText()).split(' ')[1]);
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(Number((await all.innerText()).split(' ')[2]));
  const rows = dialog.locator('.calculation-entries > li');
  await expect(rows).toHaveCount(count);
  const values = await rows
    .locator('[data-calculator-answer]')
    .evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute('data-calculator-answer'))));
  expect(values).toEqual([...values].sort((a, b) => a - b));
  expect(await rows.locator('.calculation-reason').count()).toBe(await rows.count());
  const save = page.getByRole('button', { name: '계산기에 답 저장' });
  const row = rows.filter({ has: save }).first();
  await expect(dialog.getByRole('combobox', { name: '정렬' })).toHaveValue('answer');
  const value = (await row.locator('[data-calculator-answer]').getAttribute('data-calculator-answer')) || '';
  await row.getByRole('button', { name: '계산기에 답 저장' }).click();
  await expect(dialog.locator('output')).toHaveText('계산기에 저장한 답 · ' + value);
  await dialog.getByRole('button', { name: '선택한 ' + count + '문제 풀기' }).click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}').itemIds?.length
      )
    )
    .toBe(count);

  const calc = await context.newPage();
  await calc.goto('./calculator.html');
  const history = calc.getByRole('button', { name: '저장한 답', exact: true });
  await history.click();
  await calc.locator('#historyList').getByRole('button', { name: value, exact: true }).click();
  const input = calc.locator('#calculatorInput');
  await expect(input).toHaveValue(value);
  await input.fill('2+3');
  await input.press('Enter');
  await calc.reload();
  await history.click();
  await expect(calc.locator('#historyList button').first()).toHaveText('5');
  await expect(calc.locator('#historyList')).not.toContainText('2+3');
  await calc.goto('./calculator.html?space=jewelry');
  await history.click();
  await expect(calc.locator('#historyList button')).toHaveCount(0);
});
