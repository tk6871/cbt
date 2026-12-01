/* 회귀 검사에서 ‘쪽번호로 연 교재에서 같은 원문의 3D 해설을 펼치고 선택을 복원한다’ 시나리오를 확인한다. */

import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('쪽번호로 연 교재에서 같은 원문의 3D 해설을 펼치고 선택을 복원한다', async ({ page }, info) => {
  await page.goto('./?safe=1');
  await page.getByRole('button', { name: '교재에서 풀기', exact: true }).click();
  const library = page.locator('.textbook-library');
  await library.locator('.library-books button').filter({ hasText: '한솔 공조 교재' }).click();
  await library.getByRole('button', { name: '쪽번호로 바로 열기' }).click();
  const picker = page.locator('dialog.library-page-dialog[open]');
  await picker.locator('input').fill('1-182');
  await picker.getByRole('button', { name: '문제 풀기' }).click();
  const row = page
    .locator('.book-sheet-question')
    .filter({ has: page.getByRole('heading', { name: '교재 81번', exact: true }) });
  const choice = row.locator('.choice-button:visible,button[aria-label^="이미지에서"]:visible').nth(1);
  await choice.click();
  await row.getByRole('button', { name: /해설 보기/ }).click();
  const panel = page.getByRole('region', { name: '해설', exact: true });
  const button = panel.getByRole('button', { name: '3D로 판형 열교환기 보기' });
  await expect(button).toBeVisible();
  await expect(panel.locator('canvas')).toHaveCount(0);
  if (info.project.name === 'desktop') {
    await button.click();
    await expect(panel.locator('canvas')).toBeVisible({ timeout: 25000 });
    const cut = panel.getByRole('slider', { name: /단면 위치/ });
    await cut.fill('50');
    await expect(panel.locator('.model-section-label output')).toHaveText('50%');
    await cut.fill('0');
    await panel.getByRole('button', { name: '3D 접기' }).click();
  } else {
    await expect(button).toBeDisabled();
  }
  await page.reload();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /목차·쪽 선택/ }).click();
  await expect(page.getByRole('navigation', { name: '교재 탐색 방식' }).getByRole('button')).toHaveText([
    '교재 목차',
    '쪽번호 이동',
  ]);
});

test('패치노트에는 짧은 공개 버전과 이전 회차별 수정 내용이 있다', async ({ page }) => {
  await page.goto('./?safe=1#/study/updates');
  const notes = page.locator('.patch-timeline article');
  const currentVersion = await page.evaluate(() => window.CBT_CHANGELOG?.versions?.industrial);
  await expect(notes.first().locator('.patch-version a')).toHaveText(`v${currentVersion}`);
  await expect(page.locator('.patch-version-actions > strong')).toHaveText(`v${currentVersion}`);
  const versions = await notes.locator('.patch-version a').allTextContents();
  expect(versions).toContain('v6.4');
  expect(versions).toContain('v6.4.1');
  expect(versions.every((v) => /^v\d+\.\d+(?:\.[1-9])?$/.test(v))).toBe(true);
  const archived = notes.filter({
    has: page.getByRole('heading', { name: '설비보전 기출과 공조 교재 해설', exact: true }),
  });
  await expect(archived.getByText(/설비보전산업기사 2008년 3월·2007년 8월 ·/)).toBeVisible();
});

test('패치노트 상세에서 코드와 앞뒤 버전을 열고 주소를 복원한다', async ({ page }, info) => {
  if (info.project.name === 'iphone-14-pro') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('./?safe=1#/study/updates');
  const release = page
    .locator('.patch-timeline article')
    .filter({ has: page.getByRole('link', { name: 'v6.8', exact: true }) });
  await expect(release.locator('li')).toHaveCount(6);
  await expect(release.locator('li').last()).toBeVisible();
  await release.getByRole('link', { name: 'v6.8', exact: true }).click();
  await expect(page).toHaveURL(/#\/study\/updates\/6\.8-2026-11-30$/);
  const heading = page.getByRole('heading', { name: '한글 기본 글꼴과 풀이 화면 정돈' });
  await expect(heading).toBeVisible();
  const code = page.getByRole('region', { name: '수정한 파일과 코드' });
  await expect(code.getByRole('link', { name: 'src/react/glass.css' })).toBeVisible();
  await expect(code.locator('pre').filter({ hasText: /Malgun Gothic.*Noto Sans KR/ })).toBeVisible();
  await expect(code.getByRole('link', { name: /GitHub에서 전체 변경 보기/ })).toHaveAttribute(
    'href',
    /tk6871\/cbt\/compare\//
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  ).toBeLessThanOrEqual(1);

  await page.getByRole('link', { name: /이전 버전 v6\.7\.9/ }).click();
  await expect(page.getByRole('heading', { name: '공조 교재 447개 추가' })).toBeVisible();
  await page.getByRole('link', { name: /다음 버전 v6\.8/ }).click();
  await expect(heading).toBeVisible();
  await page.getByRole('combobox', { name: '버전 선택' }).selectOption('6.7.8-2026-11-29');
  await expect(page.getByRole('heading', { name: '산업안전기사 해설 512문항 추가' })).toBeVisible();
  await page.goBack();
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toBeVisible();
  await page.getByRole('link', { name: /패치노트 목록/ }).click();
  await expect(release.locator('li').last()).toBeVisible();
});

test('패치노트 상세는 같은 번호의 옛 기록과 보석관 기록을 각각 연다', async ({ page }) => {
  await page.goto('./?safe=1#/study/updates/5.1-2026-09-10');
  await expect(page.getByRole('heading', { name: '필답형 CBT 화면과 답안 작성 보강' })).toBeVisible();
  await page.getByRole('combobox', { name: '버전 선택' }).selectOption('5.1-2026-10-17');
  await expect(page.getByRole('heading', { name: '모바일 복귀 메뉴·그림 확대 조정' })).toBeVisible();
  await page.goto('./jewelry.html?safe=1#/study/updates/4.0.1');
  await expect(page.getByRole('heading', { name: '동기화 기록 보호와 해설 출처 안내' })).toBeVisible();
  await expect(page.getByRole('option', { name: /^v6\.8/ })).toHaveCount(0);
  await page.goto('./?safe=1#/study/updates/99.0');
  await expect(page.getByRole('heading', { name: '패치노트를 찾을 수 없습니다' })).toBeVisible();
  await page.getByRole('link', { name: /패치노트 목록/ }).click();
  await expect(page.locator('.patch-timeline article').first()).toBeVisible();
});

test('관리자 디렉터리 주소가 검색 매개변수와 화면 경로를 보존한다', async ({ page }) => {
  await page.goto('./admin/?audit=1#/admin/members');
  await expect(page).toHaveURL(/\/admin\.html\?audit=1#\/admin\/members$/);
  await expect(page.locator('input[type=password]')).toBeVisible();
});

test('기말고사에서도 원문과 같은 압축기 모형을 열고 기말고사 ID에 답을 저장한다', async ({ page }) => {
  await page.goto('./?safe=1#/study/school');
  await page.getByRole('button', { name: '냉동공학', exact: true }).click();
  const all = page
    .locator('details')
    .filter({ has: page.locator('summary').filter({ hasText: '전체 문제 ·' }) });
  await all.locator('summary').click();
  await all.getByRole('button', { name: '학습모드', exact: true }).click();
  const key = 'unified-cbt-learning-session-industrial';
  const id = 'book-study::hansol::4-129::39::hvac-hansol-2019-1:39';
  await expect(page.locator('#session-question-1')).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}').itemIds?.length || 0, key)
    )
    .toBeGreaterThan(0);
  const number = await page.evaluate(
    ({ id, key }) => JSON.parse(localStorage.getItem(key)!).itemIds.indexOf(id) + 1,
    { id, key }
  );
  expect(number).toBeGreaterThan(0);
  await page.getByRole('spinbutton', { name: '이동할 문제 번호' }).fill(String(number));
  await page.locator('.session-jump-form').getByRole('button', { name: '이동', exact: true }).click();
  const card = page.locator('#session-question-' + number);
  await card.locator('.choice-button:visible,button[aria-label^="이미지에서"]:visible').first().click();
  await card.getByRole('button', { name: /해설 보기/ }).click();
  const panel = page.getByRole('region', { name: '해설', exact: true });
  await expect(panel.getByRole('button', { name: '3D로 왕복동 압축기 행정 보기' })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key)!).answers[id], { key, id })
    )
    .toBe(1);
});
