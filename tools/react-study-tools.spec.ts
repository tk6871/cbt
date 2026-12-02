/* 회귀 검사에서 ‘검색·복수 출처·계산 연습과 보조 화면의 정상 진입’ 시나리오를 확인한다. */

import { usePracticalTestAccount } from './practical-test-account';
import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, view: string) {
  await page.goto('about:blank');
  await page.goto('./?safe=1#/study/' + view);
}

test('메인 메뉴에서 저장한 문제만 열고 새로고침 후에도 복습한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  await page.route('**/functions/v1/cbt-analytics', (route) => route.abort());
  await page.goto('./?safe=1#/study/rounds');
  const round = page.locator('#round-card-hvac-20160306');
  await round.getByRole('button', { name: '학습모드', exact: true }).click();
  const card = page.locator('#session-question-1');
  await card.getByRole('button', { name: '북마크 추가', exact: true }).click();
  await expect(card.getByRole('button', { name: '북마크 제거', exact: true })).toBeVisible();

  await page.goto('about:blank');
  await page.goto('./?safe=1');
  await expect(page.getByRole('heading', { name: '나의 학습 홈' })).toBeVisible();
  const menuTrigger = page.getByRole('button', { name: '메뉴 열기', exact: true });
  if (await menuTrigger.isVisible()) await menuTrigger.click();
  await page.locator('.sidebar nav').getByRole('button', { name: '즐겨찾기', exact: true }).click();
  const favorites = page.locator('[data-react-view="bookmarks"]');
  await expect(favorites.getByRole('heading', { name: '즐겨찾기', exact: true })).toBeVisible();
  await expect(favorites.locator('.question-library article')).toHaveCount(1);

  await page.reload();
  await expect(favorites.getByRole('status')).toHaveText('저장한 문제 1개');
  await favorites.getByRole('button', { name: '즐겨찾기 풀기' }).click();
  await expect(page.locator('.question-columns .question-card')).toHaveCount(1);
  await card.getByRole('button', { name: '북마크 제거', exact: true }).click();
  await page.goto('about:blank');
  await page.goto('./?safe=1#/study/bookmarks');
  await expect(favorites.getByRole('heading', { name: '즐겨찾기에 저장한 문제가 없습니다' })).toBeVisible();
});

test('기출과 기말 즐겨찾기를 과목별로 고르고 선택 범위만 푼다', async ({ page }) => {
  const savedIds = [
    'hvac-20160306:1',
    'hansol-direct-4-100-23',
    'book-study::energy::395::1::energy-book-earlier-2019-4:1',
    'school-final-sports:1',
  ];
  await page.addInitScript((bookmarks) => {
    localStorage.setItem('unified-industrial-cbt-v1', JSON.stringify({ bookmarks }));
  }, savedIds);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?safe=1#/study/bookmarks');
  const favorites = page.locator('[data-react-view="bookmarks"]');
  const cards = favorites.locator('.question-library article');
  const subject = favorites.getByRole('combobox', { name: '즐겨찾기 과목' });
  await expect(cards).toHaveCount(4);
  await subject.selectOption({ label: '공기조화설비' });
  await expect(cards).toHaveCount(1);

  const finals = favorites.getByRole('button', { name: '기말고사', exact: true });
  await finals.click();
  await expect(finals).toHaveAttribute('aria-pressed', 'true');
  await expect(subject.locator('option')).toHaveText(['전체 과목', '냉동공학', '스포츠리더십', '에너지설비']);
  await expect(cards).toHaveCount(3);
  await subject.selectOption({ label: '냉동공학' });
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('4-100쪽');
  await favorites.getByRole('button', { name: '즐겨찾기 풀기' }).click();
  const savedSessionKey = 'unified-cbt-learning-session-industrial';
  await expect.poll(() =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').itemIds, savedSessionKey)
  ).toEqual([savedIds[1]]);
});

test('검색·복수 출처·계산 연습과 보조 화면의 정상 진입', async ({ page }) => {
  await open(page, 'search');
  const query = page.getByPlaceholder(/냉동사이클/);
  await query.fill('압축기');
  await expect(page.locator('.search-library article').first()).toBeVisible({ timeout: 40000 });
  await page.getByLabel('검색 출처').selectOption('selected');
  await expect(page.locator('.search-scope-controls fieldset')).toBeVisible();
  await page.getByRole('button', { name: /즐겨찾기 문제만 보기/ }).click();
  await expect(page.locator('.bookmark-search-toggle')).toHaveAttribute('aria-pressed', 'true');
  await open(page, 'calculation');
  await expect(page.locator('[data-react-view=calculation-view]')).toBeVisible();
  await expect(page.getByRole('button', { name: '수식 계산 실험' })).toHaveCount(0);
  for (const path of ['beta', 'showcase']) {
    await open(page, path);
    await expect(page.getByRole('heading', { name: '나의 학습 홈' })).toBeVisible();
  }
  for (const [view, marker] of [
    ['coach', 'coach-view'],
    ['stats', 'stats-view'],
    ['updates', 'patch-view'],
  ]) {
    await open(page, view!);
    await expect(page.locator('[data-react-view="' + marker + '"] h1').first()).toBeVisible();
  }
});

test('학교 시험지와 직접 입력한 보기·정답을 저장하고 다시 푼다', async ({ page }) => {
  await open(page, 'school');
  await page.getByText('내 학교 시험 자료', { exact: true }).click();
  const school = page.locator('[data-react-view=school-exams]');
  await school.getByPlaceholder('예: 냉동공학').fill('설비 복습');
  await school.locator('.scope-form').getByLabel('학기').selectOption('2');
  await school.getByRole('button', { name: '시험지 만들기' }).click();
  await school.getByPlaceholder('객관식 문제를 입력하세요').fill('저장 확인용 문항');
  for (let n = 1; n <= 4; n++)
    await school.getByPlaceholder(n + '번 보기', { exact: true }).fill('검증 보기 ' + n);
  await school.locator('.question-form').getByRole('combobox').selectOption('3');
  await school.getByRole('button', { name: '객관식 문제 추가' }).click();
  await page.reload();
  await page.getByText('내 학교 시험 자료', { exact: true }).click();
  await school
    .locator('.school-round-grid article')
    .filter({ hasText: '설비 복습' })
    .getByRole('button', { name: '학습모드', exact: true })
    .click();
  const card = page.locator('.question-card').first();
  await expect(card).toContainText('저장 확인용 문항');
  const third = card.locator('.choice-button').nth(2);
  await third.click();
  await expect(third).toHaveAttribute('aria-pressed', 'true');
  await expect(card.locator('.choice-button.correct')).toContainText('검증 보기 3');
});

test('필답 회차·답안·쪽 이동과 모바일 3D 설정 보존', async ({ page }) => {
  await usePracticalTestAccount(page);
  await open(page, 'guide');
  await page.getByRole('button', { name: '필답형 문제풀이', exact: true }).click();
  await page.locator('.practical-round-library button').filter({ hasText: '시작하기' }).first().click();
  await page.getByLabel('필답형 화면 배치').selectOption('single');
  const field = page.locator('.practical-answer-input textarea').first();
  await field.fill('흡입과 압축');
  await expect(page.getByRole('button', { name: '이 문제 초기화', exact: true })).toHaveCount(0);
  await page
    .getByRole('button', { name: /다음 문제/ })
    .last()
    .click();
  await expect(field).toHaveValue('');
  await page
    .getByRole('button', { name: /이전 문제/ })
    .last()
    .click();
  await expect(field).toHaveValue('흡입과 압축');
  await page.getByLabel('필답형 화면 배치').selectOption('2');
  await expect(page.locator('.practical-question-grid > article')).toHaveCount(2);
  await page.getByRole('button', { name: '정답·풀이 보기', exact: true }).first().click();
  await expect(page.locator('.practical-solution').first()).toBeVisible();
  await open(page, 'settings');
  await page.getByLabel('설정 찾기', { exact: true }).fill('모바일 3D');
  const panel = page.locator('[data-setting=mobileModel]');
  await expect(panel.getByRole('button', { name: '꺼짐' })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: '눌러서 3D 보기 허용' }).click();
  await page.reload();
  await page.getByRole('button', { name: '해설·이미지', exact: true }).click();
  await expect(panel.getByRole('button', { name: '눌러서 3D 보기 허용' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});

for (const theme of [
  { space: 'industrial', name: 'simpsons', path: './', title: '공부 한 컷' },
  { space: 'jewelry', name: 'sunjae', path: './jewelry.html', title: '같이 달릴래?' },
]) {
  test(theme.name + ' 홈 표지에서 이미지와 회차 이동', async ({ page }) => {
    await page.addInitScript(({ space, name }) => {
      localStorage.setItem('unified-' + space + '-cbt-visual-style', name);
    }, theme);
    await page.goto(theme.path + '?safe=1#/study/home');
    const cover = page.locator('.fan-cover');
    await expect(cover.getByRole('heading')).toContainText(theme.title);
    await expect
      .poll(() =>
        cover
          .locator('.fan-art img')
          .evaluateAll(
            (images) =>
              images.length === 2 && images.every((image) => (image as HTMLImageElement).naturalWidth > 0)
          )
      )
      .toBe(true);
    await cover.getByRole('button', { name: /회차별 기출 고르기/ }).click();
    await expect(page).toHaveURL(/#\/study\/rounds/);
  });
}
