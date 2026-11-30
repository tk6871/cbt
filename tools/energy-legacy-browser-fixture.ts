/* 에너지설비 이전 형식 브라우저 테스트 입력 작업에 필요한 자료 처리와 확인 로직을 제공한다. */

import type { Page } from '@playwright/test';
/** These regression suites exercise the preserved 179-item legacy bank. Real
 * merged-catalog behavior is covered separately in energy-textbook.spec.ts. */
export async function legacyEnergyFixture(page: Page): Promise<void> {
  await page.route('**/data/energy-textbook.js?*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'window.CBT_DATA_ENERGY_TEXTBOOK={key:"energy-textbook",name:"legacy regression fixture",rounds:[]};',
    })
  );
  await page.addInitScript(() => localStorage.setItem('cbt-energy-midterm-source-v1', 'combined'));
}
