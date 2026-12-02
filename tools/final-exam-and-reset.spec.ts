/* 회귀 검사에서 ‘이전 학교 종목을 저장한 사용자도 기출로 진입하고 기말고사는 메뉴에서만 연다’ 시나리오를 확인한다. */

import { expect, test, type Page } from '@playwright/test';
test.use({ serviceWorkers: 'block' });
const key = 'unified-cbt-learning-session-industrial';
const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}'), key);
async function allFromSubject(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click();
  const panel = page
    .locator('.final-room details')
    .filter({ has: page.locator('summary').filter({ hasText: '전체 문제 ·' }) });
  await panel.locator('summary').click();
  await panel.getByRole('button', { name: '학습모드', exact: true }).click();
}

test('이전 학교 종목을 저장한 사용자도 기출로 진입하고 기말고사는 메뉴에서만 연다', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'school-exams');
    localStorage.setItem('modern-cbt-qualification-industrial-last-regular', 'hvac');
  });
  await page.goto('./?safe=1');
  await page.getByRole('button', { name: '회차별 기출 고르기', exact: true }).click();
  await expect(page.locator('.round-card').first()).toBeVisible();
  await expect(page.locator('.material-switch button')).toHaveCount(2);
  await page.getByRole('button', { name: /종목 변경/ }).click();
  await expect(
    page.locator('.subject-dialog button').filter({ hasText: /중간고사|기말고사|학교 시험/ })
  ).toHaveCount(0);
  await page.keyboard.press('Escape');
  if (!(await page.locator('.sidebar').getByRole('button', { name: '기말고사' }).isVisible()))
    await page.getByRole('button', { name: '메뉴 열기' }).click();
  await page.locator('.sidebar').getByRole('button', { name: '기말고사' }).click();
  await expect(page.getByRole('heading', { name: '기말고사', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '스포츠리더십', exact: true }).click();
  const pdf = await page.getByRole('link', { name: '시험범위 PDF 열기' }).getAttribute('href');
  expect((await (await page.request.get(pdf!)).body()).subarray(0, 5).toString()).toBe('%PDF-');
  await page.goBack();
  await allFromSubject(page, '냉동공학');
  await expect(page.locator('#session-question-1')).toBeVisible();
  await expect.poll(async () => (await saved(page)).title).toBe('기말고사 · 냉동공학');
  const ids: string[] = (await saved(page)).itemIds;
  expect(new Set(ids).size).toBe(480);
  expect(ids).toHaveLength(480);
  const borders = (
    await import('../data/textbook-pages.json', { with: { type: 'json' } })
  ).default.entries.filter((e) => {
    const [volume, page] = e.page.split('-').map(Number);
    return (
      e.book === 'hansol' &&
      ((volume === 4 && page >= 7) || (volume === 5 && page <= 108)) &&
      e.number >= 21 &&
      e.number <= 40
    );
  });
  expect(ids.slice().sort()).toEqual(
    borders
      .map(
        (e) =>
          ('previousDirectId' in e && e.previousDirectId) ||
          `book-study::hansol::${e.page}::${e.number}::${e.sourceId}`
      )
      .sort()
  );
});

test('페이지 선택 초기화가 다른 쪽 답과 누적 기록을 보존한다', async ({ page }) => {
  await page.goto('./?safe=1#/study/school');
  await allFromSubject(page, '에너지설비');
  const card = page.locator('.question-card').first();
  const pick = async (n: number) => {
    const candidates = card.locator(
      '.choice-button:visible,.image-choice-hotspot:visible,button[aria-label^="이미지에서"]:visible'
    );
    await candidates.nth(n - 1).click();
  };
  await expect(card).toBeVisible();
  await pick(2);
  await expect.poll(async () => Object.values((await saved(page)).answers || {})).toEqual([2]);
  const initial = await saved(page);
  expect(initial.itemIds.length).toBe(1280);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#session-question-1')).toHaveCount(0);
  await pick(3);
  await expect.poll(async () => Object.keys((await saved(page)).answers || {}).length).toBe(2);
  const before = await saved(page);
  const records = () =>
    page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('unified-industrial-cbt-v1') || '{}');
      return { attempts: s.attempts, bookmarks: s.bookmarks, history: s.history, wrong: s.wrong };
    });
  await expect
    .poll(async () => Object.keys((await records()).attempts || {}).length)
    .toBeGreaterThanOrEqual(2);
  const history = await records();
  await expect(card.getByRole('button', { name: /이 문제 초기화|초기화 되돌리기/ })).toHaveCount(0);
  await page.getByRole('button', { name: '현재 페이지 초기화' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '초기화', exact: true }).click();
  expect((await saved(page)).answers).toEqual(initial.answers);
  expect((await saved(page)).page).toBe(before.page);
  await page.goto('./?safe=1');
  await expect(page.locator('.hybrid-actions button').first()).toHaveText('이어서 풀기');
  await page.locator('.hybrid-actions button').first().click();
  await expect(card).toBeVisible();
  expect((await saved(page)).answers).toEqual(initial.answers);
  expect((await saved(page)).itemIds).toEqual(initial.itemIds);
  expect(await records()).toEqual(history);
});
test('일반 회차 과목별 CBT와 전체 학습의 2과목 경계가 실제 문항과 맞는다', async ({ page }) => {
  const route = './?safe=1#/study/rounds';
  await page.goto(route);
  const row = page.locator('#round-card-hvac-20160306');
  await row.getByRole('button', { name: /풀이 과목/ }).click();
  const picker = page.getByRole('dialog', { name: '풀이 과목' });
  const second = picker.getByRole('button', { name: /2과목/ });
  const name = (await second.locator('span').textContent())!
    .replace(/20문제$/, '')
    .split(' · ')
    .at(-1)!
    .trim();
  await second.click();
  await row.getByRole('button', { name: 'CBT 시험모드' }).click();
  await expect(page.locator('#session-question-1 .subject-divider')).toContainText('2과목');
  await expect.poll(async () => (await saved(page)).itemIds?.length).toBe(20);
  expect((await saved(page)).itemIds[0]).toBe('hvac-20160306:21');
  await page.goto('about:blank');
  await page.goto(route);
  await row.getByRole('button', { name: /풀이 과목/ }).click();
  await picker.getByRole('button', { name: '전체 과목' }).click();
  await row.getByRole('button', { name: '학습모드' }).click();
  await expect.poll(async () => (await saved(page)).itemIds?.length).toBe(80);
  await page.getByRole('spinbutton', { name: '이동할 문제 번호' }).fill('21');
  await page.locator('.session-jump-form').getByRole('button', { name: '이동', exact: true }).click();
  const heading = page.locator('#session-question-21 .subject-divider');
  await expect(heading).toContainText(name);
  expect(
    await heading.locator('strong').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  ).toBeGreaterThanOrEqual(16);
});
test('에너지 교재에서 선택한 한 과목만 교재 ID로 연습한다', async ({ page }) => {
  await page.goto('./?safe=1');
  await page.getByRole('button', { name: '교재에서 풀기', exact: true }).click();
  const library = page.locator('.textbook-library');
  await library.locator('.library-books button').filter({ hasText: '에너지설비 교재' }).click();
  await library.getByRole('button', { name: '쪽번호로 바로 열기' }).click();
  const dialog = page.locator('dialog.library-page-dialog[open]');
  await dialog.locator('input').fill('414');
  await dialog.getByRole('button', { name: '문제 풀기' }).click();
  const panel = page
    .locator('details')
    .filter({ has: page.locator('summary').filter({ hasText: '에너지 교재 · 과목만 풀기' }) });
  await panel.locator('summary').click();
  await panel.getByRole('button', { name: /풀이 과목/ }).click();
  const picker = page.getByRole('dialog', { name: '풀이 과목' });
  await expect(picker.locator('.picker-list button')).toHaveCount(5);
  await picker.getByRole('button', { name: /2과목/ }).click();
  await panel.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect(page.locator('#session-question-1 .subject-divider')).toContainText('2과목');
  await expect.poll(async () => (await saved(page)).itemIds?.length).toBe(420);
  const ids: string[] = (await saved(page)).itemIds;
  expect(
    ids.every(
      (i) =>
        i.startsWith('book-study::energy::') &&
        Number(i.split('::')[3]) >= 21 &&
        Number(i.split('::')[3]) <= 40
    )
  ).toBe(true);
});

for (const [book, pageNumber, number, choice] of [
  ['한솔 공조 교재', '1-168', 25, 2],
  ['에너지설비 교재', '414', 16, 3],
] as const) {
  test(book + ' 이미지에서 선택한 답을 버튼 추가 없이 새로고침 후 복원한다', async ({ page }) => {
    await page.goto('./?safe=1');
    await page.getByRole('button', { name: '교재에서 풀기', exact: true }).click();
    const library = page.locator('.textbook-library');
    await library.locator('.library-books button').filter({ hasText: book }).click();
    await library.getByRole('button', { name: '쪽번호로 바로 열기' }).click();
    const dialog = page.locator('dialog.library-page-dialog[open]');
    await dialog.locator('input').fill(pageNumber);
    await dialog.getByRole('button', { name: '문제 풀기' }).click();
    const row = page
      .locator('.book-sheet-question')
      .filter({ has: page.getByRole('heading', { name: '교재 ' + number + '번', exact: true }) });
    const printed = row.getByRole('button', { name: '이미지에서 ' + choice + '번 선택', exact: true });
    await printed.click();
    await expect(printed).toHaveAttribute('aria-pressed', 'true');
    await expect(row.getByRole('button', { name: /이 문제 초기화|초기화 되돌리기/ })).toHaveCount(0);
    await page.reload();
    await expect(printed).toHaveAttribute('aria-pressed', 'true');
    const other = row.getByRole('button', { name: '이미지에서 4번 선택', exact: true });
    await other.click();
    await page.reload();
    await expect(other).toHaveAttribute('aria-pressed', 'true');
    await expect(printed).toHaveAttribute('aria-pressed', 'false');
  });
}

test('회차 카드의 초기화는 확인한 회차의 학습 답과 이어풀기 위치에만 적용된다', async ({ page }) => {
  const route = './?safe=1#/study/rounds';
  const card = (id: string) => page.locator('#round-card-' + id);
  const target = 'hvac-20160306',
    other = 'hvac-20150816';
  async function pick(id: string, choice: number) {
    await card(id)
      .getByRole('button', { name: /^(이어 학습|학습모드)$/ })
      .click();
    const first = page.locator('#session-question-1');
    await first
      .locator('.choice-button:visible,button[aria-label^="이미지에서"]:visible')
      .nth(choice - 1)
      .click();
    await expect.poll(async () => (await saved(page)).answers[id + ':1']).toBe(choice);
    await page.goto('about:blank');
    await page.goto(route);
  }
  const history = () =>
    page.evaluate(() => {
      const { attempts, wrong, history, bookmarks } = JSON.parse(
        localStorage.getItem('unified-industrial-cbt-v1') || '{}'
      );
      return { attempts, wrong, history, bookmarks };
    });
  await page.goto(route);
  const reset = card(target).getByRole('button', { name: /^회차 초기화/ });
  await expect(reset).toBeDisabled();
  await pick(target, 1);
  await pick(other, 2);
  const before = await history(),
    unrelated = await saved(page);
  const title = await card(target).locator('h2').innerText();
  for (const accept of [false, true]) {
    await reset.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(title);
    await dialog.getByRole('button', { name: accept ? '확인' : '취소', exact: true }).click();
    await expect(reset).toBeEnabled({ enabled: !accept });
  }
  await page.reload();
  await expect(card(target).getByRole('button', { name: '학습모드', exact: true })).toBeVisible();
  await expect(card(other).getByRole('button', { name: '이어 학습', exact: true })).toBeVisible();
  expect((await saved(page)).answers).toEqual(unrelated.answers);
  expect(await history()).toEqual(before);
  await pick(target, 3);
  await reset.click();
  await page.getByRole('dialog').getByRole('button', { name: '확인', exact: true }).click();
  await page.reload();
  await card(target).getByRole('button', { name: '학습모드', exact: true }).click();
  await expect.poll(async () => (await saved(page)).page).toBe(0);
  expect((await saved(page)).answers).toEqual({});
});

test('기말 회차 초기화는 선택한 범위의 교재 답만 지운다', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?safe=1#/study/school-cooling');
  const rounds = page.locator('.final-range');
  const first = rounds.nth(0);
  const second = rounds.nth(1);
  const reset = first.getByRole('button', { name: '회차 초기화', exact: true });
  await expect(reset).toBeVisible();
  await expect(reset).toBeDisabled();

  for (const round of [first, second]) {
    await round.getByRole('button', { name: '학습모드', exact: true }).click();
    await page.locator('#session-question-1 .choice-button:visible').first().click();
    await page.getByRole('button', { name: '뒤로가기', exact: true }).click();
    const exit = page.getByRole('dialog', { name: '풀이를 나갈까요?' });
    if (!hasTouch) await exit.getByRole('button', { name: '저장하고 나가기' }).click();
    await expect(round).toBeVisible();
    await expect(exit).toHaveCount(0);
    await expect(round.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  }

  const other = await saved(page);
  await reset.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('냉동공학 · 1회');
  await dialog.getByRole('button', { name: '확인', exact: true }).click();
  await expect(reset).toBeDisabled();
  await page.reload();
  await expect(first.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await expect(second.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  expect((await saved(page)).answers).toEqual(other.answers);
});

test('풀이 도구와 해설 버튼을 좁은 화면에서도 읽고 사용할 수 있다', async ({ page }, info) => {
  if (info.project.name === 'iphone-14-pro') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('./?safe=1#/study/rounds');
  await page
    .locator('#round-card-hvac-20160306')
    .getByRole('button', { name: '학습모드', exact: true })
    .click();
  const card = page.locator('#session-question-1');
  const choice = card.locator('.choice-button').nth(3);
  await choice.click();
  const explanation = card.locator('.explanation-title:visible');
  await explanation.getByRole('button', { name: /자동 닫힘 멈추기/ }).click();
  const close = explanation.getByRole('button', { name: '해설 닫기' });
  const buttons = [explanation.getByRole('button', { name: '해설 고정' }), close];
  if (info.project.name === 'iphone-14-pro')
    buttons.push(
      choice,
      page.getByRole('button', { name: '북마크 추가' }).first(),
      page.getByRole('button', { name: '문자 크게' })
    );
  for (const b of buttons) {
    const box = await b.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await close.click();
  await expect(explanation).toHaveCount(0);
  await page.getByRole('button', { name: '풀이 메뉴 열기' }).click();
  await expect(page.locator('.session-drawer.open')).toBeVisible();
  await page.locator('.session-drawer.open').getByRole('button', { name: '닫기', exact: true }).click();
  const jump = page.locator('.session-jump-form');
  await jump.getByRole('spinbutton').fill('17');
  await jump.getByRole('button', { name: '이동', exact: true }).click();
  await expect(page.locator('#session-question-17')).toBeVisible();
  await jump.getByRole('spinbutton').fill('1');
  await jump.getByRole('button', { name: '이동', exact: true }).click();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
});
