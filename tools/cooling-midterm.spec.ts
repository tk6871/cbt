/* 회귀 검사에서 ‘2017년부터 한솔만 출제·구 기출 유지·이전1920개 원문과 기록 보존’ 시나리오를 확인한다. */

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { problemImage } from '../src/cbt/problemImages';
import {
  coolingMidtermItems,
  coolingSafetyItems,
  coolingRecordSourceItems,
  uniqueSchoolItems,
  coolingRecordItem,
  coolingUnusedItems,
  coolingOriginalId,
  coolingTopic,
  coolingTopics,
  coolingTopicGroups,
  schoolItemKey,
  coolingBookChapters,
  coolingSectionGroups,
  coolingBookSection,
} from '../src/cbt/schoolQuestionBank';
import { coolingSourceAllowed, coolingSafety, coolingScopeCandidate } from '../src/cbt/coolingScope';
import { coolingCalculation, coolingPracticeSelection } from '../src/cbt/coolingPractice';
import { normalizeSchoolExamData, mergeSchoolExamData } from '../src/cbt/schoolExam';
import { subjectFor, questionId } from '../src/cbt/catalog';
import type { Catalog, QuestionItem } from '../src/cbt/types';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('unified-cbt-ios-pwa-popup-seen-v351', 'true');
    sessionStorage.setItem('unified-cbt-android-apk-popup-seen-v351', 'true');
  });
});

test('2017년부터 한솔만 출제·구 기출 유지·이전1920개 원문과 기록 보존', () => {
  const context = { window: {} as Record<string, Catalog> };
  for (const key of ['hvac', 'hvac-hansol'])
    vm.runInNewContext(fs.readFileSync(`data/${key}.js`, 'utf8'), context);
  const items: QuestionItem[] = Object.values(context.window).flatMap((c) =>
    c.rounds.flatMap((r) =>
      r.questions.map((q) => ({
        round: { ...r, qualificationKey: c.key },
        question: q,
        id: questionId(r, q),
        subject: subjectFor(r, q),
      }))
    )
  );
  const pool = coolingMidtermItems(items);
  expect(pool).toHaveLength(1123);
  expect(pool.filter((i) => i.round.qualificationKey === 'hvac')).toHaveLength(651);
  expect(pool.filter((i) => i.round.qualificationKey === 'hvac-hansol')).toHaveLength(472);
  expect(pool.every(coolingSourceAllowed)).toBe(true);
  expect(pool.every((item) => item.round.year >= 2006)).toBe(true);
  expect(pool.some((item) => item.round.id === 'hvac-20060305')).toBe(false);
  expect(pool.some((item) => item.round.id === 'hvac-20060816')).toBe(true);
  expect(pool.some((item) => item.round.year > 2023)).toBe(false);
  expect(
    [
      ...new Set(
        pool.filter((item) => item.round.qualificationKey === 'hvac-hansol').map((item) => item.round.year)
      ),
    ].sort()
  ).toEqual([2017, 2018, 2019, 2020, 2021, 2022, 2023]);
  const safety = coolingSafetyItems(items);
  expect(safety).toHaveLength(57);
  expect(safety.every(coolingSafety)).toBe(true);
  expect(pool.some(coolingSafety)).toBe(false);
  const mainIds = new Set(pool.map((item) => item.id));
  expect(safety.some((item) => mainIds.has(item.id))).toBe(false);
  for (const id of [
    'hvac-hansol-2023-2:5',
    'hvac-hansol-2021-1:41',
    'hvac-20090510:55',
    'hvac-hansol-2023-3:9',
  ])
    expect(mainIds.has(id)).toBe(true);
  for (const id of ['hvac-hansol-2024-1:21', 'hvac-20231:21', 'hvac-hansol-2023-2:21', 'hvac-20030831:12'])
    expect(mainIds.has(id)).toBe(false);
  const historical = coolingRecordSourceItems(items);
  expect(historical).toHaveLength(1920);
  expect(historical.filter((item) => item.round.qualificationKey === 'hvac')).toHaveLength(1380);
  expect(uniqueSchoolItems(pool)).toHaveLength(758);
  // Audit every source question and all subject boundaries, not only selected items.
  let audited = 0;
  for (const catalog of Object.values(context.window))
    for (const round of catalog.rounds) {
      if (round.kind === 'field-report-practice') continue;
      audited += round.questions.length;
      expect(round.questions.length % round.subjects.length).toBe(0);
      expect(round.questions.map((q) => q.number)).toEqual(
        Array.from({ length: round.questions.length }, (_, i) => i + 1)
      );
      for (const q of round.questions) {
        const originalSubject =
          round.subjects[Math.floor((q.number - 1) / (round.questions.length / round.subjects.length))];
        expect(subjectFor(round, q)).toBe(originalSubject);
        const selected = pool.some((item) => item.id === questionId(round, q));
        const item = items.find((item) => item.id === questionId(round, q))!;
        expect(selected).toBe(
          coolingScopeCandidate(item, originalSubject === '냉동공학' ? '냉동냉장설비' : originalSubject) &&
            !coolingSafety(item)
        );
      }
    }
  expect(audited).toBe(7100);
  for (const item of pool) {
    for (const url of [item.question.sourceImage, ...(item.question.images || [])].filter(
      Boolean
    ) as string[]) {
      if (!/^https?:/.test(url))
        expect(
          fs.existsSync(
            problemImage(url)!
              .replace(/^\.?\//, '')
              .split('?')[0]
          )
        ).toBe(true);
    }
  }
  const groups = coolingTopicGroups(pool);
  expect(groups.map((group) => group.label)).toEqual([...coolingTopics, '분류 미확인']);
  expect(groups.flatMap((group) => group.items)).toHaveLength(758);
  expect(new Set(groups.flatMap((group) => group.items).map(schoolItemKey)).size).toBe(758);
  expect(groups.flatMap((group) => group.aliases)).toHaveLength(1123);
  expect(groups.find((group) => group.label === '분류 미확인')!.items).toHaveLength(0);
  expect(pool.every((item) => coolingBookSection(item, coolingTopic(item)) !== '세부 분류 미확인')).toBe(
    true
  );
  expect(uniqueSchoolItems(pool).filter(coolingCalculation)).toHaveLength(197);
  expect(coolingCalculation(items.find((item) => item.id === 'hvac-20080511:40')!)).toBe(true);
  for (const id of ['hvac-20080511:26', 'hvac-20100725:31', 'hvac-20120304:21'])
    expect(coolingCalculation(items.find((item) => item.id === id)!)).toBe(false);
  for (let run = 0; run < 100; run++)
    for (const count of [10, 20, 40, 60]) {
      const sample = coolingPracticeSelection(pool, count, 5);
      expect(sample).toHaveLength(count);
      expect(sample.filter(coolingCalculation)).toHaveLength(5);
      expect(new Set(sample.map(schoolItemKey)).size).toBe(count);
      expect(sample.every(coolingSourceAllowed)).toBe(true);
      expect(sample.some(coolingSafety)).toBe(false);
    }
  expect(coolingPracticeSelection(pool, 20)).toHaveLength(20);
  expect(() =>
    coolingPracticeSelection(
      pool.filter((item) => !coolingCalculation(item)),
      20,
      5
    )
  ).toThrow(/부족/);
  expect(() => coolingPracticeSelection(pool.filter(coolingCalculation), 20, 5)).toThrow(/부족/);
  expect(() => coolingPracticeSelection(pool, 2, 5)).toThrow(/문제 수/);
  for (const group of groups) {
    const keys = new Set(group.items.map(schoolItemKey));
    expect(group.aliases.every((item) => keys.has(schoolItemKey(item)))).toBe(true);
    const sections = coolingSectionGroups(group);
    if (group.label === '분류 미확인') {
      expect(sections).toEqual([]);
      continue;
    }
    expect(sections.map((section) => section.label)).toEqual([
      ...coolingBookChapters.find((chapter) => chapter.title === group.label)!.sections,
      '세부 분류 미확인',
    ]);
    expect(sections.flatMap((section) => section.items)).toHaveLength(group.items.length);
    expect(new Set(sections.flatMap((section) => section.items).map(schoolItemKey)).size).toBe(
      group.items.length
    );
    expect(sections.flatMap((section) => section.aliases)).toHaveLength(group.aliases.length);
  }
  expect(pool.every((item) => coolingSourceAllowed(item))).toBe(true);
  for (const item of pool) expect(items.find((i) => i.id === item.id)?.question).toBe(item.question);
  const one = pool.find((i) => (i.question.text || '').length > 8)!;
  const altered = {
    ...one,
    id: 'different-numbers',
    question: { ...one.question, text: `${one.question.text} 123.5` },
  };
  expect(uniqueSchoolItems([one, one, altered])).toHaveLength(2);
  const old = normalizeSchoolExamData({ version: 1, rounds: [], scopes: [], memoryCards: [] });
  const merged = mergeSchoolExamData(old, {
    questionSets: [{ id: 'a', title: '중간고사', subject: '냉동공학', itemIds: [one.id, one.id] }],
  });
  expect(merged.questionSets?.[0].itemIds).toEqual([one.id]);
  expect(normalizeSchoolExamData(JSON.parse(JSON.stringify(merged)))).toEqual(merged);
  const scoped = pool.map(coolingRecordItem);
  expect(scoped[0].id).not.toBe(pool[0].id);
  expect(coolingOriginalId(scoped[0].id)).toBe(pool[0].id);
  expect(scoped[0].question).toBe(pool[0].question);
  const draw = { ids: scoped.slice(0, 20).map((item) => item.id), resetAt: 0, savedAt: 1 };
  expect(coolingUnusedItems(scoped, scoped, draw, {}).every((item) => !draw.ids.includes(item.id))).toBe(
    true
  );
  expect(
    coolingUnusedItems(
      [scoped[0]],
      scoped,
      { ids: [], resetAt: 0, savedAt: 0 },
      { [scoped[0].id]: { at: 10 } }
    )
  ).toHaveLength(0);
  expect(
    coolingUnusedItems(
      [scoped[0]],
      scoped,
      { ids: [], resetAt: 20, savedAt: 20 },
      { [scoped[0].id]: { at: 10 } }
    )
  ).toHaveLength(1);
  const topicExamples = [
    '카르노 냉동사이클의 성적계수',
    '스크롤 압축기의 구조',
    '제빙 및 동결장치의 특징',
    '부하 계산과 침입열 및 열관류',
    '오일트랩과 이중입상관',
    '냉각탑 냉각수의 수온',
  ];
  topicExamples.forEach((text, index) =>
    expect(
      coolingTopic({
        ...one,
        question: {
          ...one.question,
          text,
          html: '',
          ocrText: '',
          explanation: '',
          explanationHtml: '',
          choices: [],
        },
      })
    ).toBe(coolingTopics[index])
  );
  expect(
    coolingTopic({
      ...one,
      question: {
        ...one.question,
        text: '원문 이미지 문제',
        html: '',
        ocrText: '',
        explanation: '',
        explanationHtml: '',
        choices: [],
      },
    })
  ).toBe('분류 미확인');
  for (const [id, chapter, section] of [
    ['hvac-20100307:23', '냉동이론', '냉매와 브라인'],
    ['hvac-20120304:34', '냉동이론', '냉매와 브라인'],
    ['hvac-20130602:26', '냉동이론', '각종 냉동 사이클'],
    ['hvac-hansol-2023-2:29', '냉방설비운영', '냉동기 관리·유지보수'],
  ]) {
    const item = items.find((item) => item.id === id)!;
    expect(coolingTopic(item)).toBe(chapter);
    expect(coolingBookSection(item, chapter)).toBe(section);
  }
  for (const [text, chapter, section] of [
    ['브라인의 동결 온도', '냉동이론', '냉매와 브라인'],
    ['몰리에르 선도와 냉동 사이클', '냉동이론', '냉매선도와 냉동 사이클'],
    ['이상 기체의 등온 과정', '냉동이론', '기초열역학'],
    ['열역학 제1법칙', '냉동이론', '열역학의 법칙'],
    ['피스톤 핀과 커넥팅 로드의 대단부', '냉동장치의 구조', '압축기 구성 기기와 특징'],
    ['히트펌프와 축열장치', '냉동장치의 응용', '냉동장치의 응용(열펌프 및 축열장치)'],
    ['냉동 부하와 침입열 계산', '냉동냉장 부하계산', '냉동냉장부하 계산'],
    ['냉매 충전 작업', '냉동설비의 설치', '냉동설비의 설치'],
    ['냉각탑 수질관리', '냉방설비운영', '냉각탑 점검·종류·특성·수질관리'],
  ]) {
    const item = {
      ...one,
      question: {
        ...one.question,
        text,
        html: '',
        ocrText: '',
        explanation: '',
        explanationHtml: '',
        choices: [],
      },
    };
    expect(coolingTopic(item)).toBe(chapter);
    expect(coolingBookSection(item, chapter)).toBe(section);
  }
  const distribution: Record<string, number> = {};
  pool.forEach((item) => {
    const label = coolingTopic(item);
    distribution[label] = (distribution[label] || 0) + 1;
  });
  console.log('Cooling topic rule audit:', distribution);
  console.log(
    'Cooling book chapter audit:',
    JSON.stringify(
      groups.map((group) => ({
        title: group.label,
        unique: group.items.length,
        sections: coolingSectionGroups(group).map((section) => ({
          title: section.label,
          count: section.items.length,
        })),
      }))
    )
  );
  expect(Object.values(distribution).reduce((sum, value) => sum + value, 0)).toBe(1123);
});

test('회차별 중간고사·구 기출+한솔 검색·학교 시험지 담기·새로고침 이어하기', async ({ page }, info) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('modern-cbt-qualification-industrial'))
      localStorage.setItem('modern-cbt-qualification-industrial', 'hvac');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
    localStorage.setItem(
      'school-cooling-selection-v1',
      JSON.stringify({ layoutVersion: 3, source: 'all', tab: 'topics' })
    );
  });
  await page.goto('./?safe=1');
  const menu = page.getByRole('button', { name: '메뉴 열기', exact: true });
  if ((page.viewportSize()?.width || 1440) <= 900) await menu.click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  await page
    .locator('.rounds-collection')
    .getByRole('button', { name: '냉동공학 중간고사', exact: true })
    .click();
  const bank = page.locator('.cooling-midterm');
  await bank.getByRole('checkbox', { name: '교재 본문에서 연결 확인된 문제만 풀기' }).uncheck();
  await expect(bank.getByRole('button', { name: '교재 목차', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(bank.locator('.round-card').first()).toBeVisible({ timeout: 30000 });
  await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
  await expect(bank.getByRole('button', { name: '전체 문제 학습', exact: true })).toBeEnabled({
    timeout: 30000,
  });
  await expect(bank.getByText('2006년3회~2016년 공조 · 651문제', { exact: true })).toHaveCount(1);
  await expect(bank.getByText('한솔 공조 · 472문제', { exact: true })).toHaveCount(1);
  await page.screenshot({ path: `/private/tmp/cbt-cooling-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await bank.getByRole('button', { name: '통합 검색으로 문제 찾기' }).click();
  await expect(page.getByRole('combobox', { name: '검색 출처', exact: true })).toHaveValue('hvac');
  await expect(page.getByRole('combobox', { name: '과목', exact: true })).toHaveValue('냉동냉장설비');
  await page.locator('.search-command input[type=search]').fill('피스톤');
  const results = page.locator('.search-library article');
  await expect(results.first()).toBeVisible();
  await expect(page.locator('.search-library')).toContainText('한솔 공조');
  await page.getByLabel('새 학교 시험지 이름').fill('테스트 냉동 중간고사');
  await results.first().getByRole('button', { name: '+ 시험지에 담기', exact: true }).click();
  await expect(results.first().getByRole('button', { name: '✓ 시험지에 담음' })).toBeVisible();
  await results.first().getByRole('button', { name: '✓ 시험지에 담음' }).click();
  await page.getByRole('button', { name: '학교 시험 준비로', exact: true }).click();
  const set = page.locator('.school-rounds article').filter({ hasText: '테스트 냉동 중간고사' });
  await expect(set).toContainText('담은 1문제');
  await set.getByRole('button', { name: '학습모드', exact: true }).click();
  await expect(page.locator('.session-topbar')).toContainText('테스트 냉동 중간고사');
  await expect(page.locator('.question-card')).toHaveCount(1);
  // Saving the original IDs must permit resuming when bootstrap loads only school data.
  await page.waitForTimeout(1500);
  await page.reload();
  await page.getByRole('button', { name: '이어서 풀기', exact: true }).click();
  await expect(page.locator('.session-topbar')).toContainText('테스트 냉동 중간고사');
  await expect(page.locator('.question-card')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('다른 종목 선택 검색: 에너지 자료를 필요할 때 읽고 과목 범위에 맞춰 표시', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'hvac');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
  });
  await page.goto('./?safe=1');
  const menu = page.getByRole('button', { name: '메뉴 열기', exact: true });
  if ((page.viewportSize()?.width || 1440) <= 900) await menu.click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /문제 검색/ })
    .click();
  await page.getByRole('combobox', { name: '검색 출처', exact: true }).selectOption('selected');
  const choices = page.locator('.search-scope-controls fieldset');
  await choices.getByLabel('공조냉동').uncheck();
  await choices.getByLabel('한솔 공조').uncheck();
  await choices.getByLabel('에너지관리').check();
  await page.getByRole('combobox', { name: '과목', exact: true }).selectOption('all');
  await page.locator('.search-command input[type=search]').fill('압력');
  await expect(page.locator('.search-library article').first()).toBeVisible({ timeout: 30000 });
  const labels = await page.locator('.search-library article header span').allTextContents();
  expect(labels.length).toBeGreaterThan(0);
  expect(labels.every((label) => label.includes('에너지관리'))).toBe(true);
  expect(errors).toEqual([]);
});

test('전체 범위 학습과 한솔 랜덤 CBT를 별도 학교 기록으로 저장', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('modern-cbt-qualification-industrial'))
      localStorage.setItem('modern-cbt-qualification-industrial', 'hvac');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
  });
  await page.goto('./?safe=1');
  const menu = page.getByRole('button', { name: '메뉴 열기', exact: true });
  if ((page.viewportSize()?.width || 1440) <= 900) await menu.click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  await page
    .locator('.rounds-collection')
    .getByRole('button', { name: '냉동공학 중간고사', exact: true })
    .click();
  const bank = page.locator('.cooling-midterm');
  await bank.getByRole('checkbox', { name: '교재 본문에서 연결 확인된 문제만 풀기' }).uncheck();
  await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
  await expect(bank.getByRole('button', { name: '전체 문제 학습', exact: true })).toBeEnabled({
    timeout: 30000,
  });
  await bank.getByRole('button', { name: '전체 문제 학습', exact: true }).click();
  await expect(page.locator('.session-topbar')).toContainText('전체 758문제');
  await page.waitForTimeout(400);
  const whole = await page.evaluate(() =>
    Object.keys(localStorage)
      .map((key) => {
        try {
          return JSON.parse(localStorage.getItem(key) || 'null');
        } catch {
          return null;
        }
      })
      .find((value) => value?.itemIds?.length === 758)
  );
  expect(whole?.mode).toBe('learn');
  expect(whole?.qualificationKey).toBe('school-exams');
  expect(await page.evaluate(() => localStorage.getItem('modern-cbt-qualification-industrial'))).toBe(
    'school-exams'
  );
  expect(new Set(whole?.itemIds).size).toBe(758);
  await page.reload();
  await bank.getByRole('combobox', { name: '문제 출처', exact: true }).selectOption('hvac-hansol');
  await bank.getByRole('button', { name: '랜덤 20문제 CBT', exact: true }).click();
  await expect(page.locator('.session-topbar')).toContainText('랜덤 20문제');
  await page.waitForTimeout(400);
  const random = await page.evaluate(() =>
    Object.keys(localStorage)
      .map((key) => {
        try {
          return JSON.parse(localStorage.getItem(key) || 'null');
        } catch {
          return null;
        }
      })
      .find((value) => value?.itemIds?.length === 20)
  );
  expect(random?.mode).toBe('exam');
  expect(random?.itemIds.every((id: string) => id.startsWith('school-cooling::hvac-hansol-'))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('교재 목차 보강·2023년3회 제한·안전관리는 별도 학습과 CBT', async ({ page }, info) => {
  await page.addLocatorHandler(page.locator('dialog[data-study-confirmation]'), (dialog) =>
    dialog.locator('button.primary').click()
  );
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'school-exams');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
  });
  await page.goto('./?safe=1');
  if ((page.viewportSize()?.width || 1440) <= 900)
    await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  const bank = page.locator('.cooling-midterm');
  await bank.getByRole('checkbox', { name: '교재 본문에서 연결 확인된 문제만 풀기' }).uncheck();
  await expect(bank.getByRole('button', { name: '학습모드 · 냉방설비운영', exact: true })).toBeEnabled({
    timeout: 30000,
  });
  await expect(bank.getByRole('heading', { name: '냉동장치의 응용', exact: true })).toBeVisible();
  await expect(bank.getByRole('heading', { name: '냉동장치의 응용과 안전관리', exact: true })).toHaveCount(0);
  await expect(bank.locator('.safety-separate summary')).toContainText('43문제');
  await bank.locator('.safety-separate summary').click();
  await page.screenshot({ path: `/private/tmp/cbt-cooling-scope-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  for (const label of ['안전관리 별도 학습', '안전관리 별도 CBT']) {
    if (!(await bank.locator('.safety-separate').evaluate((element) => (element as HTMLDetailsElement).open)))
      await bank.locator('.safety-separate summary').click();
    await bank.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.session-topbar')).toContainText('43문제');
    await expect(page.locator('.session-topbar')).toContainText('안전관리·법규 별도');
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}').itemIds
              ?.length
        )
      )
      .toBe(43);
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}')
    );
    const context = { window: {} as Record<string, Catalog> };
    for (const key of ['hvac', 'hvac-hansol'])
      vm.runInNewContext(fs.readFileSync(`data/${key}.js`, 'utf8'), context);
    const items: QuestionItem[] = Object.values(context.window).flatMap((c) =>
      c.rounds.flatMap((r) =>
        r.questions.map((q) => ({
          round: { ...r, qualificationKey: c.key },
          question: q,
          id: questionId(r, q),
          subject: subjectFor(r, q),
        }))
      )
    );
    // Identical questions from different years may use a different representative
    // after the browser sorts its catalog. Compare question content, not aliases.
    const byId = new Map(items.map((item) => [item.id, item]));
    expect(saved.itemIds.map((id: string) => schoolItemKey(byId.get(coolingOriginalId(id))!)).sort()).toEqual(
      uniqueSchoolItems(coolingSafetyItems(items)).map(schoolItemKey).sort()
    );
    await page.locator('.session-topbar .back-button').click();
  }
});

test.describe('느린 원문 응답', () => {
  test.use({ serviceWorkers: 'block' });

  test('소과목 카드 선택, 오답 분리, 두 랜덤 묶음 중복 제외와 이전 답안 복원', async ({ page }, info) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('modern-cbt-qualification-industrial'))
        localStorage.setItem('modern-cbt-qualification-industrial', 'hvac');
      localStorage.setItem('unified-cbt-dynamic-ui', 'false');
      if (!localStorage.getItem('unified-industrial-cbt-v1'))
        localStorage.setItem(
          'unified-industrial-cbt-v1',
          JSON.stringify({
            attempts: { 'existing-hvac:1': { count: 3, lastCorrect: false, at: 1 } },
            wrong: { 'existing-hvac:1': { count: 3, at: 1 } },
            bookmarks: [],
            progress: {},
            notes: {},
          })
        );
    });
    await page.addLocatorHandler(page.locator('dialog[data-study-confirmation]'), (dialog) =>
      dialog.locator('button.primary').click()
    );
    await page.goto('./?safe=1');
    if ((page.viewportSize()?.width || 1440) <= 900)
      await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
    await page
      .locator('.sidebar')
      .getByRole('button', { name: /회차별 문제/ })
      .click();
    await page
      .locator('.rounds-collection')
      .getByRole('button', { name: '냉동공학 중간고사', exact: true })
      .click();
    const bank = page.locator('.cooling-midterm');
    await bank.getByRole('checkbox', { name: '교재 본문에서 연결 확인된 문제만 풀기' }).uncheck();
    await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
    await expect(bank.getByRole('button', { name: '전체 문제 학습', exact: true })).toBeEnabled({
      timeout: 30000,
    });
    await bank.getByRole('combobox', { name: '문제 출처', exact: true }).selectOption('hvac');
    await expect(bank.getByRole('combobox', { name: '연도', exact: true })).toHaveCount(0);
    await expect(bank.getByRole('combobox', { name: '회차', exact: true })).toHaveCount(0);
    const topics = await bank
      .getByRole('combobox', { name: '교재 장', exact: true })
      .locator('option')
      .allTextContents();
    coolingTopics.forEach((topic) => expect(topics.some((label) => label.includes(topic))).toBe(true));
    await bank.getByRole('combobox', { name: '교재 장', exact: true }).selectOption('냉동이론');
    await bank.getByRole('button', { name: '교재 목차', exact: true }).click();
    const theoryCount = await bank.locator('.round-grid article').count();
    expect(theoryCount).toBe(6);
    await page.screenshot({ path: `/private/tmp/cbt-cooling-rounds-${info.project.name}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1
    );
    await bank
      .locator('.round-card[data-topic="냉동이론"]')
      .getByRole('button', { name: /^학습모드 ·/ })
      .click();
    await expect(page.locator('.session-topbar')).toContainText('냉동이론');
    async function readSession() {
      const saved = await page.waitForFunction(() => {
        const session = JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || 'null');
        return session?.itemIds?.length && session.title?.startsWith('냉동공학 중간고사') ? session : false;
      });
      return saved.jsonValue();
    }
    const roundSaved = await readSession();
    expect(roundSaved.itemIds.length).toBeGreaterThan(0);
    const originalId = coolingOriginalId(roundSaved.itemIds[0]);
    const context = { window: {} as Record<string, Catalog> };
    vm.runInNewContext(fs.readFileSync('data/hvac.js', 'utf8'), context);
    const originalItems = Object.values(context.window)[0].rounds.flatMap((r) =>
      r.questions.map((q) => ({
        round: { ...r, qualificationKey: 'hvac' },
        question: q,
        id: questionId(r, q),
        subject: subjectFor(r, q),
      }))
    );
    const theoryGroup = coolingTopicGroups(coolingMidtermItems(originalItems)).find(
      (group) => group.label === '냉동이론'
    )!;
    const originalsById = new Map(originalItems.map((item) => [item.id, item]));
    expect(
      roundSaved.itemIds.map((id: string) => schoolItemKey(originalsById.get(coolingOriginalId(id))!)).sort()
    ).toEqual(theoryGroup.items.map(schoolItemKey).sort());
    const original = Object.values(context.window)[0]
      .rounds.flatMap((r) => r.questions.map((q) => ({ id: questionId(r, q), q })))
      .find((row) => row.id === originalId)!;
    const wrongChoice = original.q.answer === 1 ? 2 : 1;
    await page
      .locator('.question-card')
      .first()
      .locator('button.choice-button')
      .nth(wrongChoice - 1)
      .click();
    await page.waitForTimeout(400);
    const wrongStore = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unified-industrial-cbt-v1') || '{}')
    );
    expect(wrongStore.wrong[roundSaved.itemIds[0]]).toBeTruthy();
    expect(wrongStore.attempts[originalId]).toBeUndefined();
    expect(wrongStore.wrong['existing-hvac:1'].count).toBe(3);
    await page.locator('.session-topbar .back-button').click();
    const roundCard = bank.locator('.round-card[data-topic="냉동이론"]');
    await expect(roundCard).toContainText(`풀이 1/${roundSaved.itemIds.length}`);
    await expect(roundCard.getByRole('button', { name: '오답 1개', exact: true })).toBeVisible();
    await roundCard.getByRole('button', { name: '이어서 풀기', exact: true }).click();
    await expect(page.locator('.session-topbar')).toContainText('냉동이론');
    await page.waitForTimeout(300);
    expect((await readSession()).answers[roundSaved.itemIds[0]]).toBe(wrongChoice);
    await page.locator('.session-topbar .back-button').click();
    await bank.getByRole('button', { name: '중간고사 오답', exact: true }).click();
    await expect(bank.getByRole('heading', { name: '중간고사 전용 오답 1문제', exact: true })).toBeVisible();
    await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
    await bank.getByRole('combobox', { name: '랜덤 문제 수', exact: true }).selectOption('10');
    await bank.getByRole('button', { name: '랜덤 10문제 학습', exact: true }).click();
    await page.waitForTimeout(400);
    const first = await readSession();
    await page.locator('.session-topbar .back-button').click();
    await bank.getByRole('combobox', { name: '랜덤 문제 수', exact: true }).selectOption('10');
    await bank.getByRole('button', { name: '랜덤 10문제 학습', exact: true }).click();
    await page.waitForTimeout(400);
    const second = await readSession();
    expect(first.itemIds.some((id: string) => second.itemIds.includes(id))).toBe(false);
    await page.reload();
    await bank.getByRole('button', { name: '풀이 기록', exact: true }).click();
    await expect(bank.getByRole('heading', { name: '진행 중인 문제 묶음 3개', exact: true })).toBeVisible();
    await bank
      .locator(`article[data-session-id="${roundSaved.id}"]`)
      .getByRole('button', { name: '이 묶음 이어풀기', exact: true })
      .click();
    await expect(page.locator('.session-topbar')).toContainText('냉동이론');
    await page.waitForTimeout(300);
    const resumed = await readSession();
    expect(resumed.id).toBe(roundSaved.id);
    expect(resumed.answers[roundSaved.itemIds[0]]).toBe(wrongChoice);
    await page.locator('.session-topbar .back-button').click();
    await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
    await bank.getByRole('button', { name: '랜덤 출제 순환 다시 시작', exact: true }).click();
    await page.waitForTimeout(300);
    const resetStore = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unified-industrial-cbt-v1') || '{}')
    );
    expect(resetStore.wrong[roundSaved.itemIds[0]]).toEqual(wrongStore.wrong[roundSaved.itemIds[0]]);
    expect(resetStore.progress['school-cooling-midterm-draws'].ids).toEqual([]);
    expect(resetStore.progress['school-cooling-midterm-sessions'].sessions).toHaveLength(3);
    await bank.getByRole('button', { name: '랜덤 10문제 CBT', exact: true }).click();
    await page.waitForTimeout(300);
    const exam = await readSession();
    await page.locator('.question-card').first().locator('button.choice-button').first().click();
    await page
      .getByRole('button', { name: '시험 제출·채점', exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page.getByRole('button', { name: '시작 화면으로', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '시작 화면으로', exact: true }).click();
    await bank.getByRole('button', { name: '풀이 기록', exact: true }).click();
    await expect(bank.getByRole('heading', { name: '완료한 중간고사 1개', exact: true })).toBeVisible();
    let releaseCatalogs!: () => void;
    const catalogsReady = new Promise<void>((resolve) => {
      releaseCatalogs = resolve;
    });
    let delayedRequests = 0;
    await page.route(/\/data\/hvac(?:-hansol)?\.js(?:\?|$)/, async (route) => {
      delayedRequests++;
      await catalogsReady;
      await route.continue();
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(bank.getByRole('heading', { name: '완료한 중간고사 1개', exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('modern-cbt-qualification-industrial'))).toBe(
      'school-exams'
    );
    const completedStore = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unified-industrial-cbt-v1') || '{}')
    );
    expect(completedStore.progress['school-cooling-midterm-sessions'].sessions).toHaveLength(3);
    expect(completedStore.attempts[exam.itemIds[0]]).toBeTruthy();
    expect(completedStore.attempts[coolingOriginalId(exam.itemIds[0])]).toBeUndefined();
    try {
      await bank.getByRole('button', { name: '같은 문제 다시 풀기', exact: true }).click();
      await expect.poll(() => delayedRequests).toBeGreaterThan(0);
    } finally {
      releaseCatalogs();
    }
    await expect(page.locator('.session-topbar')).toContainText('다시 풀기');
    const replayed = await readSession();
    expect(replayed.itemIds).toEqual(exam.itemIds);
    expect(replayed.answers).toEqual({});
  });
});

test('v5.3 중간고사 진행 답안은 유지하고 새 분리 ID로 이어풀기', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'school-exams');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
    if (!localStorage.getItem('unified-cbt-learning-session-industrial'))
      localStorage.setItem(
        'unified-cbt-learning-session-industrial',
        JSON.stringify({
          version: 1,
          qualificationKey: 'school-exams',
          mode: 'learn',
          title: '냉동공학 중간고사 · 전체 2문제',
          itemIds: ['hvac-20211:21', 'hvac-20211:22'],
          answers: { 'hvac-20211:21': 2 },
          kept: ['hvac-20211:22'],
          page: 1,
          pageSize: 1,
          startedAt: Date.now() - 10000,
          savedAt: Date.now(),
        })
      );
    localStorage.setItem(
      'school-cooling-selection-v1',
      JSON.stringify({
        layoutVersion: 2,
        source: 'all',
        year: '2023',
        roundId: 'hvac-20231',
        topic: '냉동이론',
        tab: 'rounds',
      })
    );
  });
  await page.goto('./?safe=1');
  if ((page.viewportSize()?.width || 1440) <= 900)
    await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  await expect(
    page.locator('.cooling-midterm').getByRole('button', { name: '교재 목차', exact: true })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.cooling-midterm .round-card')).toHaveCount(6);
  await page
    .locator('.resume-learning-card')
    .getByRole('button', { name: '이어서 풀기', exact: true })
    .click();
  await expect(page.locator('.session-topbar')).toContainText('냉동공학 중간고사');
  await page.waitForTimeout(400);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}')
  );
  expect(saved.itemIds).toEqual(['school-cooling::hvac-20211:21', 'school-cooling::hvac-20211:22']);
  expect(saved.answers).toEqual({ 'school-cooling::hvac-20211:21': 2 });
  expect(saved.kept).toEqual(['school-cooling::hvac-20211:22']);
  expect(saved.page).toBe(1);
});

test('학교 회차 첫 화면은 중간고사·일반 기출 버튼 없음·종목별 기출 유지', async ({ page }, info) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('modern-cbt-qualification-industrial'))
      localStorage.setItem('modern-cbt-qualification-industrial', 'school-exams');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
  });
  await page.goto('./?safe=1');
  const openMenu = async () => {
    if ((page.viewportSize()?.width || 1440) <= 900)
      await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  };
  await openMenu();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  const choices = page.locator('.rounds-collection');
  await expect(page.getByRole('button', { name: '일반 기출', exact: true })).toHaveCount(0);
  await expect(choices.getByRole('button', { name: '냉동공학 중간고사', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(page.locator('.cooling-midterm .round-card').first()).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.cooling-midterm .round-card')).toHaveCount(6);
  await expect(
    page.locator('.cooling-midterm').getByRole('combobox', { name: '연도', exact: true })
  ).toHaveCount(0);
  for (const label of coolingTopics)
    await expect(
      page.locator('.cooling-midterm').getByRole('heading', { name: label, exact: true })
    ).toBeVisible();
  await expect(page.locator('.school-hero')).toHaveCount(0);
  await page.screenshot({ path: `/private/tmp/cbt-cooling-relocated-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 960, height: 900 });
    await page.screenshot({ path: '/private/tmp/cbt-cooling-relocated-fhd-half.png' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1
    );
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await page.getByRole('button', { name: /^종목 변경 ·/ }).click();
  await page
    .getByRole('dialog', { name: '종목 변경' })
    .getByRole('button', { name: '공조냉동기계산업기사', exact: true })
    .click();
  await expect(page.locator('.cooling-midterm')).toHaveCount(0);
  await expect(page.locator('.round-grid .round-card').first()).toBeVisible();
  await openMenu();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /학교 시험 준비/ })
    .click();
  await expect(page.locator('.cooling-midterm')).toHaveCount(0);
  await expect(page.locator('.school-rounds')).toBeVisible();
  await openMenu();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  // School-prep navigation no longer changes the user's selected qualification.
  await expect(
    page.getByRole('button', { name: '종목 변경 · 공조냉동기계산업기사', exact: true })
  ).toBeVisible();
  await page
    .locator('.rounds-collection')
    .getByRole('button', { name: '냉동공학 중간고사', exact: true })
    .click();
  await expect(page.locator('.cooling-midterm')).toBeVisible();
  await page.getByRole('button', { name: /^종목 변경 ·/ }).click();
  await page
    .getByRole('dialog', { name: '종목 변경' })
    .getByRole('button', { name: '에너지관리산업기사', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: '종목 변경 · 에너지관리산업기사', exact: true })
  ).toBeVisible();
  await expect(page.locator('.round-grid .round-card').first()).toBeVisible();
  await expect(page.locator('.cooling-midterm')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('modern-cbt-qualification-industrial'))).toBe(
    'energy'
  );
});

test('오래된 분리 CSS가 남아도 버전별 CSS로 필터·버튼 스타일 유지', async ({ page }) => {
  const obsoleteRequests: string[] = [];
  await page.route('**/modern/CoolingMidterm.css', (route) => {
    obsoleteRequests.push(route.request().url());
    return route.fulfill({
      contentType: 'text/css',
      body: '.cooling-midterm[data-v-obsolete]{display:block}',
    });
  });
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'school-exams');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
  });
  await page.goto('./?safe=1');
  if ((page.viewportSize()?.width || 1440) <= 900)
    await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  const bank = page.locator('.cooling-midterm');
  await expect(bank.locator('.round-card').first()).toBeVisible({ timeout: 30000 });
  await expect
    .poll(() => bank.locator('.midterm-controls').evaluate((element) => getComputedStyle(element).display))
    .toBe('flex');
  expect(await bank.getByRole('button', { name: '교재 목차', exact: true }).innerText()).toBe('교재 목차');
  await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
  for (const name of ['문제 출처', '교재 장']) {
    expect(
      await bank
        .getByRole('combobox', { name, exact: true })
        .evaluate((element) => element.getBoundingClientRect().height)
    ).toBeGreaterThanOrEqual(44);
  }
  expect(obsoleteRequests).toEqual([]);
  const cssUrls = await page
    .locator('link[rel=stylesheet]')
    .evaluateAll((elements) => elements.map((element) => (element as HTMLLinkElement).href));
  expect(cssUrls.some((url) => /\/CoolingMidterm-v\d+\.css$/.test(url))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('계산5개 포함 학습·CBT·선택 기억·미출제 순환·범위 부족 안내', async ({ page }, info) => {
  await page.addLocatorHandler(page.locator('dialog[data-study-confirmation]'), (dialog) =>
    dialog.locator('button.primary').click()
  );
  await page.addInitScript(() => {
    localStorage.setItem('modern-cbt-qualification-industrial', 'school-exams');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
    if (!localStorage.getItem('school-cooling-selection-v1'))
      localStorage.setItem(
        'school-cooling-selection-v1',
        JSON.stringify({ layoutVersion: 3, tab: 'all', source: 'all', count: 20 })
      );
  });
  const context = { window: {} as Record<string, Catalog> };
  for (const key of ['hvac', 'hvac-hansol'])
    vm.runInNewContext(fs.readFileSync(`data/${key}.js`, 'utf8'), context);
  const items: QuestionItem[] = Object.values(context.window).flatMap((c) =>
    c.rounds.flatMap((r) =>
      r.questions.map((q) => ({
        round: { ...r, qualificationKey: c.key },
        question: q,
        id: questionId(r, q),
        subject: subjectFor(r, q),
      }))
    )
  );
  const byId = new Map(items.map((item) => [item.id, item]));
  await page.goto('./?safe=1');
  if ((page.viewportSize()?.width || 1440) <= 900)
    await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  const bank = page.locator('.cooling-midterm');
  await bank.getByRole('checkbox', { name: '교재 본문에서 연결 확인된 문제만 풀기' }).uncheck();
  await expect(bank.getByRole('button', { name: '랜덤 20문제 학습', exact: true })).toBeEnabled({
    timeout: 30000,
  });
  await expect(bank.getByLabel('계산 5개 포함', { exact: true })).not.toBeChecked();
  await bank.getByLabel('계산 5개 포함', { exact: true }).check();
  await page.screenshot({ path: `/private/tmp/cbt-cooling-quota-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  let previous: string[] = [];
  for (const [mode, button] of [
    ['learn', '랜덤 20문제 학습'],
    ['exam', '랜덤 20문제 CBT'],
  ]) {
    await bank.getByRole('button', { name: button, exact: true }).click();
    await expect(page.locator('.session-topbar')).toContainText('계산5개 포함');
    await expect(page.locator('.midterm-question-map summary')).toContainText('계산5문제');
    await expect
      .poll(() =>
        page.evaluate(
          () => JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}').mode
        )
      )
      .toBe(mode);
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}')
    );
    expect(saved.itemIds).toHaveLength(20);
    expect(
      saved.itemIds.map((id: string) => byId.get(coolingOriginalId(id))!).filter(coolingCalculation)
    ).toHaveLength(5);
    expect(saved.itemIds.some((id: string) => previous.includes(id))).toBe(false);
    previous = saved.itemIds;
    await page.locator('.session-topbar .back-button').click();
    await page.reload();
    await expect(bank.getByLabel('계산 5개 포함', { exact: true })).toBeChecked();
  }
  await bank.getByRole('combobox', { name: '교재 장', exact: true }).selectOption('냉동장치의 구조');
  await bank
    .getByRole('combobox', { name: '세부 목차', exact: true })
    .selectOption('냉동장치 구성 기기(제어기기)');
  await expect(bank.getByText(/계산5개 또는 이론15개가 부족/)).toBeVisible();
  await expect(bank.getByRole('button', { name: /^랜덤 .*학습$/ })).toBeDisabled();
  await expect(bank.getByRole('button', { name: /^랜덤 .*CBT$/ })).toBeDisabled();
  await bank.getByLabel('계산 5개 포함', { exact: true }).uncheck();
  await expect(bank.getByRole('button', { name: /^랜덤 .*학습$/ })).toBeEnabled();
});

test('분류 검토 화면은 독립·검색·50개 페이지·에너지 출제 변경 없음', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const reportDir = process.env.CBT_MIDTERM_REVIEW_DIR || 'docs';
  if (process.env.CBT_MIDTERM_REVIEW_DIR) {
    await page.route(/\/docs\/(energy|cooling)-midterm-classification-review-2026-10-08\.html$/, (route) =>
      route.fulfill({
        path: path.join(reportDir, path.basename(new URL(route.request().url()).pathname)),
        contentType: 'text/html',
      })
    );
  }
  const report = JSON.parse(
    fs.readFileSync(path.join(reportDir, 'energy-midterm-classification-review-2026-10-08.json'), 'utf8')
  );
  expect(report.mode).toBe('review-only');
  expect(report.originalEnergyQuestions).toBe(2640);
  expect(report.states['기존 중간고사']).toBe(179);
  expect(report.states['추가 검토 후보']).toBe(111);
  await page.goto('./docs/energy-midterm-classification-review-2026-10-08.html');
  await expect(page.getByRole('heading', { name: '에너지설비 분류 검토 전용' })).toBeVisible();
  await expect(page.locator('#state')).toHaveValue('추가 검토 후보');
  await expect(page.locator('#list article')).toHaveCount(50);
  await page.screenshot({ path: `/private/tmp/cbt-energy-review-${info.project.name}.png` });
  await page.getByRole('button', { name: '다음50개', exact: true }).click();
  await expect(page.locator('#position')).toHaveText('51~100');
  await page.getByRole('searchbox', { name: '문제 검색' }).fill('존재하지않는테스트문장');
  await expect(page.locator('#list article')).toHaveCount(0);
  await expect(page.locator('#position')).toHaveText('0~0');
  await page.getByRole('searchbox', { name: '문제 검색' }).fill('');
  await page.getByRole('combobox', { name: '검토 상태' }).selectOption('기존 중간고사');
  await expect(page.locator('#count')).toContainText('179개');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.goto('./docs/cooling-midterm-classification-review-2026-10-08.html');
  await expect(page.getByRole('heading', { name: '냉동공학 목차 분류 검토' })).toBeVisible();
  await page.getByRole('combobox', { name: '검토 상태' }).selectOption('안전 별도');
  await expect(page.locator('#count')).toContainText('57개');
  expect(errors).toEqual([]);
});

test('교재 세부 목차 선택·범위 학습/랜덤/오답·이어풀기와 소과목 표기 제거', async ({ page }, info) => {
  await page.addLocatorHandler(page.locator('dialog[data-study-confirmation]'), (dialog) =>
    dialog.locator('button.primary').click()
  );
  await page.addInitScript(() => {
    if (!localStorage.getItem('modern-cbt-qualification-industrial'))
      localStorage.setItem('modern-cbt-qualification-industrial', 'school-exams');
    localStorage.setItem('unified-cbt-dynamic-ui', 'false');
  });
  await page.goto('./?safe=1');
  if ((page.viewportSize()?.width || 1440) <= 900)
    await page.getByRole('button', { name: '메뉴 열기', exact: true }).click();
  await page
    .locator('.sidebar')
    .getByRole('button', { name: /회차별 문제/ })
    .click();
  const bank = page.locator('.cooling-midterm');
  await bank.getByRole('checkbox', { name: '교재 본문에서 연결 확인된 문제만 풀기' }).uncheck();
  await expect(bank.getByRole('button', { name: '학습모드 · 냉동이론', exact: true })).toBeEnabled({
    timeout: 30000,
  });
  await expect(bank.getByText('소과목', { exact: true })).toHaveCount(0);
  await bank.getByRole('button', { name: '세부 목차 보기 · 냉동이론', exact: true }).click();
  await expect(bank.locator('.round-card')).toHaveCount(6);
  for (const title of coolingBookChapters[0].sections)
    await expect(bank.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await page.screenshot({ path: `/private/tmp/cbt-cooling-book-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 960, height: 900 });
    await page.screenshot({ path: '/private/tmp/cbt-cooling-book-fhd-half.png' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1
    );
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  const card = bank.locator('.round-card[data-section="냉매와 브라인"]');
  await expect(card.getByRole('button', { name: '학습모드 · 냉매와 브라인', exact: true })).toBeEnabled();
  await card.getByRole('button', { name: '학습모드 · 냉매와 브라인', exact: true }).click();
  await expect(page.locator('.session-topbar')).toContainText('냉매와 브라인');
  await page.waitForTimeout(300);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('unified-cbt-learning-session-industrial') || '{}')
  );
  expect(saved.itemIds.length).toBeGreaterThan(0);
  const context = { window: {} as Record<string, Catalog> };
  for (const key of ['hvac', 'hvac-hansol'])
    vm.runInNewContext(fs.readFileSync(`data/${key}.js`, 'utf8'), context);
  const items: QuestionItem[] = Object.values(context.window).flatMap((c) =>
    c.rounds.flatMap((r) =>
      r.questions.map((q) => ({
        round: { ...r, qualificationKey: c.key },
        question: q,
        id: questionId(r, q),
        subject: subjectFor(r, q),
      }))
    )
  );
  const byId = new Map(items.map((item) => [item.id, item]));
  expect(
    saved.itemIds.every(
      (id: string) => coolingBookSection(byId.get(coolingOriginalId(id))!, '냉동이론') === '냉매와 브라인'
    )
  ).toBe(true);
  const first = byId.get(coolingOriginalId(saved.itemIds[0]))!;
  const wrong = first.question.answer === 1 ? 2 : 1;
  await page
    .locator('.question-card')
    .first()
    .locator('button.choice-button')
    .nth(wrong - 1)
    .click();
  await page.waitForTimeout(400);
  await page.locator('.session-topbar .back-button').click();
  await expect(card).toContainText(`풀이 1/${saved.itemIds.length}`);
  await card.getByRole('button', { name: '이어서 풀기', exact: true }).click();
  await expect(page.locator('.session-topbar')).toContainText('냉매와 브라인');
  await page.waitForTimeout(300);
  await page.locator('.session-topbar .back-button').click();
  await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
  await bank.getByRole('combobox', { name: '세부 목차', exact: true }).selectOption('냉매와 브라인');
  await bank.getByRole('button', { name: '중간고사 오답', exact: true }).click();
  await expect(bank.getByRole('heading', { name: '중간고사 전용 오답 1문제', exact: true })).toBeVisible();
  await bank.getByRole('button', { name: '전체·랜덤', exact: true }).click();
  await page.reload();
  await expect(bank.getByRole('combobox', { name: '세부 목차', exact: true })).toHaveValue('냉매와 브라인');
  await bank.getByRole('combobox', { name: '랜덤 문제 수', exact: true }).selectOption('10');
  await bank.getByRole('button', { name: '랜덤 10문제 CBT', exact: true }).click();
  await expect(page.locator('.session-topbar')).toContainText('냉매와 브라인');
  await page.waitForTimeout(300);
  await page.locator('.session-topbar .back-button').click();
  await bank.getByRole('button', { name: '교재 목차', exact: true }).click();
  await expect(bank.locator('.round-card')).toHaveCount(6);
});
