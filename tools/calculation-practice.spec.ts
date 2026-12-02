/* 실제 기말 문항의 추천 근거와 계산기 답 저장·복원을 함께 확인한다. */
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('유력 계산 문제만 풀고 정답 숫자를 계산기에서 다시 사용한다', async ({ page, context }) => {
  await page.goto('./?safe=1#/study/school-energy');
  await page.getByRole('button', { name: '계산 문제 모아보기', exact: true }).click();
  const controls = page.getByRole('group', { name: '계산 문제 표시' });
  await expect(controls).toBeVisible();
  await expect(page.locator('.session-topbar')).toBeVisible();
  const all = controls.getByRole('button', { name: /^계산 전체/ });
  const priority = controls.getByRole('button', { name: /^유력/ });
  const count = Number((await priority.innerText()).split(' ')[1]);
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(Number((await all.innerText()).split(' ')[2]));
  await priority.click();
  const cards = page.locator('.question-columns .question-card');
  await expect(cards.first().locator('.choice-button').first()).toBeVisible();
  await expect(cards.first().locator('.calculation-answer')).toBeVisible();
  await controls.getByRole('button', { name: '문제와 답만' }).click();
  await expect(cards.first().locator('.question-text')).toBeVisible();
  await expect(cards.first().locator('.choice-button')).toHaveCount(0);
  await expect(cards.first().locator('.calculation-working')).toHaveCount(0);
  const buttons = cards.locator('button[data-calculator-answer]');
  const values = await buttons.evaluateAll((nodes) =>
    nodes.map((node) => Number(node.getAttribute('data-calculator-answer')))
  );
  expect(values).toEqual([...values].sort((a, b) => a - b));
  const row = cards.filter({ has: page.locator('button[data-calculator-answer]') }).first();
  const save = row.getByRole('button', { name: '계산기에 답 저장' });
  const value = (await save.getAttribute('data-calculator-answer'))!;
  await save.click();
  await expect(row.getByRole('status')).toHaveText('저장한 답 · ' + value);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}')
  );
  expect(saved.itemIds.length).toBe(count);
  expect(Object.keys(saved.answers)).toHaveLength(0);
  await controls.getByRole('combobox', { name: '정렬' }).selectOption('number');
  await controls.getByRole('button', { name: '문제와 답만' }).click();
  await expect(cards.first().locator('.choice-button').first()).toBeVisible();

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

test('유력 범위를 왕복해도 전체 범위에서 선택한 답이 복원된다', async ({ page }) => {
  await page.goto('./?safe=1#/study/school-cooling');
  await page.getByRole('button', { name: '계산 문제 모아보기', exact: true }).click();
  const controls = page.getByRole('group', { name: '계산 문제 표시' });
  const card = page.locator('#session-question-1');
  await expect(card.locator('.calculation-answer')).toBeVisible();
  const nonPriority = page
    .locator('.question-columns .question-card')
    .filter({
      hasNot: page.locator('.calculation-reason'),
    })
    .first();
  const id = await nonPriority.getAttribute('id');
  await nonPriority.locator('.choice-button').first().click();
  await controls.getByRole('button', { name: /^유력 / }).click();
  await controls.getByRole('button', { name: /^계산 전체 / }).click();
  await expect(page.locator('#' + id + ' .choice-button').first()).toHaveAttribute('aria-pressed', 'true');
  await controls.getByRole('button', { name: '문제와 답만' }).click();
  await page.locator('.pager-next').click();
  await expect(page.locator('#session-question-7 .calculation-answer')).toBeVisible();
  await expect(page.locator('#session-question-7 .choice-button')).toHaveCount(0);
});
