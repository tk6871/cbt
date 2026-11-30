/* 실기 표시를 점검하고 문제 있는 항목을 확인한다. */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  practicalBatchOptions,
  restorePracticalBatch,
  restorePracticalMode,
} from '../src/cbt/practicalDisplay.ts';

for (const n of [0, 2, 4, 6, 8, 10, 12]) assert.equal(restorePracticalBatch(String(n)), n);
for (const invalid of [null, '', ' ', 'NaN', '-1', '3', '1000'])
  assert.equal(restorePracticalBatch(invalid), 2);
assert.equal(restorePracticalMode('handwrite'), 'type');
assert.equal(restorePracticalMode('memorize'), 'memorize');
assert.equal(restorePracticalMode('type'), 'type');

const read = (path: string) => fs.readFileSync(path, 'utf8');
const controller = read('src/cbt/studyController.ts');
const guide = read('src/react/tools/GuideView.tsx');
const frame = read('src/cbt/StudyView.tsx');
assert.ok(!guide.includes('PracticalAnswerPad') && !guide.includes('value="handwrite"'));
assert.ok(guide.includes('practicalBatchOptions.map'));
assert.match(controller, /localStorage\.setItem\('cbt-practical-layout',\s*layout\)/);
assert.match(controller, /localStorage\.setItem\('cbt-practical-batch-size',\s*String\(size\)\)/);
const sections = ['practical-answer-actions', 'practical-solution', 'practical-draft'].map((name) =>
  guide.search(new RegExp(`className=["']${name}["']`))
);
assert.ok(sections[0] >= 0 && sections[0] < sections[1] && sections[1] < sections[2]);

const css = read('src/cbt/practicalWorkspace.css');
assert.doesNotMatch(css, /grid-template-columns:\s*minmax\(0,\s*var\(--practical-split/);
assert.match(css, /\.practical-cbt-layout\s+\.practical-question-grid\s*\{\s*max-width:\s*920px/);
assert.match(frame, /'practical-solving':\s*practicalSolving/);
for (const tag of ['aside', 'header', 'nav']) {
  assert.match(frame, new RegExp(`\\{\\s*!practicalSolving\\s*\\?\\s*\\(\\s*<${tag}\\b`));
}
for (const bar of ['native-app-tabbar', 'mobile-tabbar']) {
  assert.match(frame, new RegExp(`className=\\{?["']${bar}\\b`));
}
assert.match(frame, /<StudyPortal\s+disabled=\{!mobileMenuOpen\}>/);
assert.match(frame, /mobileMenuOpen\s*\?\s*'mobile-open'\s*:\s*'site-menu'/);
assert.ok(frame.includes('inert={mobileMenuOpen}'));
assert.match(css, /width:\s*min\(1800px,\s*90vw\)/);
assert.match(css, /height:\s*min\(860px,\s*86dvh\)/);

// 실기 그림은 다른 문제의 그림과 같은 확대 창을 사용한다.
const image = read('src/react/practical/PracticalProblemImage.tsx');
const dialog = read('src/react/StudyImageDialog.tsx');
assert.match(image, /<StudyImageDialog\b[\s\S]*?\bclickToClose\s*\/>/);
assert.match(dialog, /\[100,\s*150,\s*200,\s*300,\s*400\]/);
assert.match(dialog, /useState\(100\)/);
assert.match(dialog, /width:\s*zoom \+ '%',\s*height:\s*zoom \+ '%'/);
assert.ok(dialog.includes('dialog.current?.close()'));

const responsiveStyles = read('src/cbt/cbt-theme-responsive.css');
assert.match(
  responsiveStyles,
  /\.sidebar:not\(\.open\)\s*\{\s*visibility:\s*hidden;\s*pointer-events:\s*none/
);
assert.match(responsiveStyles, /transition:\s*transform\s+0?\.22s\s+ease;\s*animation:\s*none\s*!important/);
console.log(
  JSON.stringify({
    batchOptions: practicalBatchOptions,
    retiredHandwriteMigrates: true,
    settingsSaved: true,
    solutionBelowQuestion: true,
    standaloneNavigationGates: true,
    bodyLevelFreshDrawer: true,
    viewportZoom400: true,
  })
);
