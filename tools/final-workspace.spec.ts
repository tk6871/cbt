/* 회귀 검사에서 ‘에너지 실제 회차를 문항 수로 전환하고 제외·과목 선택의 실시간 개수와 같은 범위를 연다’ 시나리오를 확인한다. */

import { expect, test, type Page } from '@playwright/test';
test.use({ serviceWorkers: 'block' });
const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}'));

test('에너지 실제 회차를 문항 수로 전환하고 제외·과목 선택의 실시간 개수와 같은 범위를 연다', async ({
  page,
  hasTouch,
}) => {
  await page.goto('./?safe=1#/study/school-energy');
  const total = page.locator('[data-final-filter-count]'),
    cards = page.locator('.final-range');
  await expect(total).toContainText('전체 1,280문제');
  await expect(cards).toHaveCount(16);
  await expect(cards.first().locator('h3')).toHaveText('2019년 4회');
  await expect(cards.last().locator('h3')).toHaveText('2025년 3회');
  const toggle = page.getByRole('button', { name: /회차 설정/ });
  await toggle.click();
  const dialog = page.getByRole('dialog', { name: '회차 설정' });
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(cards).toHaveCount(16);
  await toggle.click();
  await dialog.getByRole('button', { name: '40문제씩', exact: true }).click();
  await expect(cards).toHaveCount(32);
  const first = cards.first();
  await expect(first.locator('[data-range-count]')).toHaveAttribute('data-range-count', '40');
  await first.getByRole('button', { name: /풀이 과목/ }).click();
  await page.getByRole('dialog', { name: '풀이 과목' }).getByRole('button', { name: /2과목/ }).click();
  await expect(first.locator('[data-range-count]')).toHaveAttribute('data-range-count', '20');
  await page.getByLabel('계산문제 제외', { exact: true }).check();
  await expect(total).toContainText('제외');
  const count = Number(await first.locator('[data-range-count]').getAttribute('data-range-count'));
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(20);
  await first.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect(page.locator('#session-question-1 .subject-divider')).toContainText('2과목');
  await expect.poll(async () => (await saved(page)).itemIds?.length).toBe(count);
  await page.goBack();
  if (!hasTouch) await page.getByRole('button', { name: '저장하고 나가기' }).click();
  await expect(first.getByRole('button', { name: /풀이 과목.*2과목/ })).toBeVisible();
  await expect(page.getByLabel('계산문제 제외', { exact: true })).toBeChecked();
  await expect(first.locator('[data-range-count]')).toHaveAttribute('data-range-count', String(count));
});

test('교재 정정본을 숫자키로 풀며 기존 CBT 비교 이미지는 노출하지 않는다', async ({ page }) => {
  await page.goto('./?safe=1#/study/school-cooling');
  const cards = page.locator('.final-range');
  await expect(cards).toHaveCount(8);
  await expect(cards.first().locator('.final-source-rounds')).toContainText('핵심 모의고사 3회차');
  await expect(cards.last().locator('.final-source-rounds')).toContainText('2025년 1회 ~ 2025년 3회');
  const all = page
    .locator('.final-tool')
    .filter({ has: page.locator('summary').filter({ hasText: '전체 문제 ·' }) });
  await all.locator('summary').click();
  await all.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect.poll(async () => (await saved(page)).itemIds?.length).toBe(480);
  const ids: string[] = (await saved(page)).itemIds;
  const number = ids.findIndex((id) => id.includes('::4-152::26::')) + 1;
  expect(number).toBeGreaterThan(0);
  const input = page.getByRole('spinbutton', { name: '이동할 문제 번호' });
  await input.fill(String(number));
  await page.locator('.session-jump-form').getByRole('button', { name: '이동', exact: true }).click();
  const card = page.locator('#session-question-' + number);
  await expect(card).toContainText('65.14');
  await expect(card).not.toContainText('수정 전 CBT 원본 비교');
  await card.locator('.question-text').first().click();
  await expect(card).toHaveClass(/keyboard-active/);
  await expect(card).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('4');
  await expect.poll(async () => (await saved(page)).answers?.[ids[number - 1]]).toBe(4);
  await expect(card).toContainText('22');
});

for (const [name, platform, mac] of [
  ['Mac', 'MacIntel', true],
  ['Windows', 'Win32', false],
] as const) {
  test(
    name + ' 이미지 확대는 페이지 탐색과 분리되고 엄지 휠은 확대 그림만 이동한다',
    async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop');
      await page.addInitScript((platform) => {
        Object.defineProperty(navigator, 'platform', { get: () => platform });
        Object.defineProperty(navigator, 'userAgentData', { get: () => ({ platform }) });
        Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 0 });
      }, platform);
      await page.goto('./?safe=1#/study/school-energy');
      await page
        .locator('.final-range')
        .first()
        .getByRole('button', { name: '학습모드', exact: true })
        .click();
      const card = page.locator('#session-question-1');
      await card.locator('.source-image-zoom-hint').click();
      const viewer = page.locator('.study-image-dialog[open]');
      const stage = viewer.locator('.study-image-viewport');
      const scale = viewer.getByLabel('그림 확대 비율');
      const focusX = await stage.evaluate((el) => {
        const x = el.clientWidth / 4;
        const r = el.getBoundingClientRect();
        el.dispatchEvent(
          new WheelEvent('wheel', {
            deltaY: -40,
            deltaMode: 0,
            ctrlKey: true,
            cancelable: true,
            bubbles: true,
            clientX: r.left + el.clientLeft + x,
            clientY: r.top + el.clientHeight / 2,
          })
        );
        return x;
      });
      if (mac) {
        await expect(stage).not.toHaveAttribute('data-zoom', '100');
        expect(await stage.evaluate((el, x) => (el.scrollLeft + x) / el.scrollWidth, focusX)).toBeCloseTo(
          0.25,
          1
        );
      } else await expect(stage).toHaveAttribute('data-zoom', '100');
      await scale.selectOption('200');
      const left = await stage.evaluate((el) => el.scrollLeft);
      await stage.hover();
      await page.mouse.wheel(90, 0);
      await expect.poll(() => stage.evaluate((el) => el.scrollLeft)).toBeGreaterThan(left);
      await page.goBack();
      await expect(viewer).toHaveCount(0);
      await expect(card).toBeVisible();
      const stroke = async (deltas: number[], y: number, momentum = false) => {
        await card.evaluate(
          (el, { deltas, y, momentum }) => {
            for (const x of deltas) {
              const e = new WheelEvent('wheel', { bubbles: true, deltaX: x, deltaY: y, cancelable: true });
              Object.defineProperty(e, 'momentum', { value: momentum });
              el.dispatchEvent(e);
            }
          },
          { deltas, y, momentum }
        );
      };
      await stroke([8, 17, 26, 24], 0);
      await expect(card).toHaveClass(/keyboard-active/);
      const toggle = page.getByRole('button', { name: '풀이 메뉴 열기' });
      await toggle.click();
      const option = page.getByRole('checkbox', { name: '트랙패드로 문항 넘기기' });
      if (mac) await option.check();
      else await expect(option).toHaveCount(0);
      await page.locator('.session-drawer').getByRole('button', { name: '닫기', exact: true }).click();
      expect(await page.locator('html').evaluate((el) => getComputedStyle(el).overscrollBehaviorX)).toBe(
        mac ? 'contain' : 'auto'
      );
      await stroke([95], 0);
      await stroke([2, 2, 2, 2], 24);
      await stroke([36, 28, 22, 16], 0, true);
      await expect(card).toHaveClass(/keyboard-active/);
      await expect
        .poll(
          async () => {
            await stroke([8, 17, 26, 24], 0);
            return page
              .locator('#session-question-2')
              .evaluate((el) => el.classList.contains('keyboard-active'));
          },
          { intervals: [200] }
        )
        .toBe(mac);
      if (mac) await expect(page.locator('#session-question-2')).toHaveClass(/keyboard-active/);
      else await expect(card).toHaveClass(/keyboard-active/);
    }
  );
}

test('맥 교재 원문 위의 순수 가로 스와이프는 쪽을 한 번만 넘긴다', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' });
    Object.defineProperty(navigator, 'userAgentData', { get: () => ({ platform: 'macOS' }) });
    Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 0 });
  });
  await page.goto('./?safe=1');
  await page.getByRole('button', { name: '교재에서 풀기', exact: true }).click();
  const library = page.locator('.textbook-library');
  await library.locator('.library-books button').filter({ hasText: '에너지설비 교재' }).click();
  await library.getByRole('button', { name: '쪽번호로 바로 열기' }).click();
  const dialog = page.locator('dialog.library-page-dialog[open]');
  await dialog.locator('input').fill('414');
  await dialog.getByRole('button', { name: '문제 풀기' }).click();
  const toolbar = page.locator('.reader-navigator-trigger');
  await expect(toolbar).toContainText('414쪽');
  const source = page.locator('.book-sheet .source-question-image').first();
  const stroke = async (momentum: boolean) =>
    source.evaluate((el, momentum) => {
      for (const x of [4, 9, 15, 21, 26, 19, 11, 6]) {
        const e = new WheelEvent('wheel', { bubbles: true, deltaX: x, deltaY: 0, cancelable: true });
        Object.defineProperty(e, 'momentum', { value: momentum });
        el.dispatchEvent(e);
      }
    }, momentum);
  await stroke(false);
  await expect(toolbar).toContainText('415쪽');
  await stroke(true);
  await expect(toolbar).toContainText('415쪽');
  expect(await page.locator('html').evaluate((el) => getComputedStyle(el).overscrollBehaviorX)).toBe(
    'contain'
  );
});

test('Safari 방식의 핀치와 회전은 확대 그림에서만 적용된다', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgentData', { get: () => ({ platform: 'macOS' }) });
    Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 0 });
    Object.defineProperty(window, 'GestureEvent', { value: class extends Event {} });
  });
  await page.goto('./?safe=1#/study/school-energy');
  await page.locator('.final-range').first().getByRole('button', { name: '학습모드', exact: true }).click();
  await page.locator('#session-question-1 .source-image-zoom-hint').click();
  const stage = page.locator('.study-image-dialog[open] .study-image-viewport');
  await stage.evaluate((el) => {
    const r = el.getBoundingClientRect();
    for (const [type, scale, rotation] of [
      ['gesturestart', 1, 0],
      ['gesturechange', 1.5, 87],
      ['gestureend', 1.5, 87],
    ] as const) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, scale, rotation });
      el.dispatchEvent(event);
    }
  });
  await expect(stage).toHaveAttribute('data-zoom', '150');
  await expect(stage).toHaveAttribute('data-rotation', '90');
  await expect(page.locator('#session-question-1')).toBeVisible();
});

// 이미지와 글꼴이 이미 정착된 뒤, 창만 닫힐 때의 문항 배치를 비교한다.
async function openEnergyExplanation(page: Page, focus: boolean) {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('cbt-explanation-display-v1', 'text');
  });
  await page.route('**/functions/v1/cbt-analytics', (route) => route.abort());
  await page.goto('./?safe=1#/study/school-energy');
  await page.locator('.final-range').first().getByRole('button', { name: '학습모드', exact: true }).click();
  const card = page.locator('#session-question-1');
  if (focus) {
    await card.getByRole('button', { name: '1번 한 문제로 크게 보기', exact: true }).click();
    await expect(page.locator('.question-columns .question-card')).toHaveCount(1);
  }
  const choices = card.locator('.choice-button:visible');
  await expect(card.locator('.question-text:visible')).toContainText('모리엘');
  await expect(choices).toHaveCount(4);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      [...document.querySelectorAll<HTMLImageElement>('.question-columns img')].map((img) => {
        img.loading = 'eager';
        return img.decode();
      })
    );
  });
  await choices.nth(1).click();
  const pane = page.getByRole('region', { name: '해설', exact: true });
  await expect(pane).toBeVisible();
  await expect(pane).toHaveCSS('position', 'fixed');
  await expect(pane.getByRole('button', { name: '자동 닫힘 멈추기' })).toBeVisible();
  return { card, pane };
}

function readStudyGeometry(page: Page) {
  return page.evaluate(() => ({
    y: window.scrollY,
    scrollHeight: document.scrollingElement!.scrollHeight,
    cards: [...document.querySelectorAll('.question-columns .question-card')].map((card) => {
      const rect = card.getBoundingClientRect();
      return { top: rect.top, height: rect.height };
    }),
  }));
}

test('플로팅 해설이 자동으로 닫혀도 스크롤과 각 카드의 높이가 그대로다', async ({ page }, info) => {
  const wide = info.project.name === 'desktop';
  if (wide) await page.setViewportSize({ width: 2560, height: 1080 });
  const { card, pane } = await openEnergyExplanation(page, false);
  if (wide) await expect(pane).toHaveAttribute('data-placement', /^(left|right)$/);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const before = await readStudyGeometry(page);
  expect(before.cards.length).toBeGreaterThan(1);
  await page.clock.fastForward(18_000);
  await expect(pane).toBeVisible();
  await page.clock.fastForward(2_500);
  await expect(pane).toHaveCount(0);
  expect(await readStudyGeometry(page)).toEqual(before);
  await card.getByRole('button', { name: /해설 보기/ }).click();
  await expect(pane.locator('.explanation-box')).toBeVisible();
  await page.clock.fastForward(21_000);
  await expect(pane).toBeVisible();
});

test('집중 보기에서 끝까지 스크롤해도 자동 닫힘이 공간과 위치를 바꾸지 않는다', async ({ page }) => {
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: viewport.width, height: Math.min(viewport.height, 430) });
  const { pane } = await openEnergyExplanation(page, true);
  await page.evaluate(() => {
    const bottom = document.scrollingElement!.scrollHeight;
    window.scrollTo({ top: bottom, behavior: 'instant' });
  });
  const before = await readStudyGeometry(page);
  expect(before.y).toBeGreaterThan(0);
  await page.clock.fastForward(20_500);
  await expect(pane).toHaveCount(0);
  expect(await readStudyGeometry(page)).toEqual(before);
});

for (const action of ['해설 고정', '자동 닫힘 멈추기', '펼치기']) {
  test(`플로팅 해설에서 자동으로 닫히지 않게 한다 · ${action}`, async ({ page }) => {
    const { card, pane } = await openEnergyExplanation(page, false);
    await pane.getByRole('button', { name: action, exact: true }).click();
    await expect(pane.getByRole('button', { name: '자동 닫힘 멈추기' })).toHaveCount(0);
    await page.clock.fastForward(21_000);
    await expect(pane).toBeVisible();
    await pane.getByRole('button', { name: '해설 닫기' }).click();
    await expect(pane).toHaveCount(0);
    await expect(card.getByRole('button', { name: /해설 보기/ })).toBeVisible();
  });
}
