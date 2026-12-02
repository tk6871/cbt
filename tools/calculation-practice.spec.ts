/* 실제 기말 자료로 계산 모아보기의 정렬·정답 열람·반응형 배치와 계산기 기록을 확인한다. */
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('유력 계산 문제의 지문과 정답을 작은 값 순서로 읽는다', async ({ page }) => {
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
  const cards = page.locator('.question-area .question-card');
  await expect(cards.first().locator('.choice-button').first()).toBeVisible();
  await expect(cards.first().locator('.calculation-answer')).toBeVisible();
  await expect(page.getByRole('button', { name: '계산기에 답 저장' })).toHaveCount(0);
  await controls.getByRole('button', { name: '문제와 답만' }).click();
  await expect(cards.first().locator('.question-text')).toBeVisible();
  await expect(cards.first().locator('.choice-button')).toHaveCount(0);
  await expect(cards.first().locator('.calculation-working')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '계산기에 답 저장' })).toHaveCount(0);
  await expect(cards).toHaveCount(count);
  const printedAnswers = (await cards.locator('.calculation-answer strong').allTextContents()).slice(0, 6);
  const values = printedAnswers.map((answer) => parseFloat(answer.replace('−', '-').replace(/[,약\s]/g, '')));
  expect(values.length).toBeGreaterThan(1);
  expect(values.every(Number.isFinite)).toBe(true);
  expect(values).toEqual([...values].sort((a, b) => a - b));
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}')
  );
  expect(saved.itemIds.length).toBe(count);
  expect(Object.keys(saved.answers)).toHaveLength(0);
  await controls.getByRole('combobox', { name: '정렬' }).selectOption('number');
  await controls.getByRole('button', { name: '문제와 답만' }).click();
  await expect(cards.first().locator('.choice-button').first()).toBeVisible();
});

test('독립 계산기의 최근 답은 다시 열어도 읽을 수 있다', async ({ page: calc }) => {
  await calc.goto('./calculator.html');
  const history = calc.getByRole('button', { name: '저장한 답', exact: true });
  const input = calc.locator('#calculatorInput');
  await input.fill('2+3');
  await input.press('Enter');
  await calc.reload();
  await history.click();
  await expect(calc.locator('#historyList button').first()).toHaveText('5');
  await expect(calc.locator('#historyList')).not.toContainText('2+3');
  await calc.locator('#historyList').getByRole('button', { name: '5', exact: true }).click();
  await expect(input).toHaveValue('5');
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
  await expect(page.locator('.pager-next')).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: '문제 표시' })).toHaveCount(0);
  await expect(page.locator('#session-question-7 .calculation-answer')).toBeVisible();
  await expect(page.locator('#session-question-7 .choice-button')).toHaveCount(0);
});

test('응축기 열량과 도면 계산이 있는 페이지를 정답 순서대로 배치한다', async ({ page }) => {
  await page.goto('./?safe=1#/study/school-cooling');
  await page.getByRole('button', { name: '계산 문제 모아보기', exact: true }).click();
  const controls = page.getByRole('group', { name: '계산 문제 표시' });
  await controls.getByRole('button', { name: '문제와 답만' }).click();
  const grid = page.locator('.calculation-entry-grid');
  const layout = await grid.evaluate((element) => ({
    width: element.clientWidth,
    columns: getComputedStyle(element).gridTemplateColumns.split(' ').length,
    answersFirst: [...element.children].every((card) => card.firstElementChild?.classList.contains('calculation-answer')),
  }));
  expect(layout.columns).toBe(Math.max(1, Math.min(4, Math.floor((layout.width + 12) / 254))));
  expect(layout.answersFirst).toBe(true);
  const ids = await page.evaluate(() => {
    const raw = localStorage.getItem('unified-cbt-learning-session-industrial');
    return JSON.parse(raw!).itemIds as string[];
  });
  expect(ids).toContain('hansol-direct-4-100-21');
  // v860의 정답값 정렬 번호를 당시 교재 ID로 고정해 재정렬 후에도 같은 문항을 검사한다.
  const nonCalculations = [
    'book-study::hansol::4-137::21::hvac-hansol-2019-2:21', // 120번
    'book-study::hansol::4-163::21::hvac-hansol-2020-1:21', // 121번
    'book-study::hansol::4-151::22::hvac-hansol-2019-3:22', // 122번
    'book-study::hansol::5-43::22::hvac-hansol-2021-2:31', // 123번
    'book-study::hansol::5-67::22::hvac-hansol-2024-3:22', // 124번
    'book-study::hansol::4-138::23::hvac-hansol-2019-2:22', // 126번
    'book-study::hansol::4-88::24::hvac-hansol-2018-1:24', // 127번
    'book-study::hansol::5-79::24::hvac-20110320:38', // 129번
    'book-study::hansol::4-189::28::hansol-appendix-4-189:28', // 130번
    'book-study::hansol::4-89::29::hvac-hansol-2018-1:25', // 131번
    'book-study::hansol::4-114::29::hvac-hansol-2018-3:29', // 132번
    'book-study::hansol::4-190::31::hvac-hansol-2020-4:31', // 134번
    'book-study::hansol::5-9::31::hvac-hansol-2021-1:37', // 135번
    'hansol-direct-5-91-31', // 136번
    'book-study::hansol::4-39::32::hansol-appendix-4-39:32', // 137번
    'hansol-direct-5-10-32', // 138번
    'book-study::hansol::5-92::32::hvac-hansol-2018-3:29', // 140번
    'hansol-direct-4-190-33', // 141번
    'book-study::hansol::5-21::33::hvac-hansol-2019-2:21', // 142번
    'hansol-direct-5-22-35', // 145번
    'book-study::hansol::4-27::36::hansol-appendix-4-27:36', // 147번
    'book-study::hansol::5-81::36::hvac-hansol-2020-4:31', // 148번
    'book-study::hansol::4-14::37::hvac-hansol-2021-1:37', // 149번
    'book-study::hansol::4-79::37::hansol-appendix-4-79:37', // 150번
    'book-study::hansol::5-70::37::hvac-hansol-2019-2:21', // 151번
    'book-study::hansol::4-41::40::hvac-hansol-2021-1:21', // 152번
  ];
  expect(ids.filter((id) => nonCalculations.includes(id))).toEqual([]);
  expect(ids).toContain('hansol-direct-5-104-1');
  await expect(grid.locator('.calculation-compact-card')).toHaveCount(ids.length);
  const number = ids.indexOf('hansol-direct-4-100-23') + 1;
  expect(number).toBeGreaterThan(0);
  const jump = page.getByRole('spinbutton', { name: '이동할 문제 번호' });
  if (await jump.isVisible()) {
    await jump.fill(String(number));
    await jump.press('Enter');
  } else {
    await page.locator('.study-session-controls').getByRole('button', { name: /번 \/ 총 .*문제/ }).click();
    await page.getByRole('region', { name: '문제 번호', exact: true })
      .getByRole('button', { name: number + '번 미응답', exact: true }).click();
  }
  const card = page.locator('#session-question-' + number);
  await expect(card.locator('.question-text')).toContainText('응축기');
  await expect(card.locator('.calculation-answer')).toHaveText(/정답 2번\s*55008/);
});
