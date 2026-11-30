/* 관리 화면 로더를 점검하고 문제 있는 항목을 확인한다. */

// Exercise the actual loader with in-memory responses, never production accounts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync('src/admin/adminController.ts', 'utf8');
const ast = ts.createSourceFile('adminController.ts', source, ts.ScriptTarget.Latest, true);
const controller = ast.statements.find(
  (node) => ts.isFunctionDeclaration(node) && node.name?.text === 'createAdminController'
);
const loadData = controller?.body.statements.find(
  (node) => ts.isFunctionDeclaration(node) && node.name?.text === 'loadData'
);
assert.ok(loadData, '관리자 자료 로더를 찾을 수 있어야 한다.');
const code = ts.transpileModule(loadData.getText(ast), {
  compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText;
const ref = (value) => ({ value });
function harness(responder) {
  const query = (table) => {
    const q = {
      select: () => q,
      order: () => q,
      limit: () => q,
      gte: () => q,
      abortSignal: (signal) => responder(table, signal),
    };
    return q;
  };
  const context = {
    client: ref({ from: query }),
    session: ref({ user: { id: 'test-only' } }),
    dataLoading: ref(false),
    document: { hidden: false, activeElement: null },
    issueSavingId: ref(null),
    issueSaving: ref({}),
    issueDrafts: ref({}),
    issueFailed: ref({}),
    issueRevision: 0,
    dataRequestId: 0,
    dataAbort: null,
    window: { setTimeout, clearTimeout },
    AbortController,
    dataError: ref(''),
    days: ref(30),
    canViewAnalytics: ref(true),
    canManageIssues: ref(true),
    lastLoadedAt: ref(null),
    loadedDays: ref(30),
    visitors: ref([]),
    visits: ref([]),
    results: ref([]),
    issueReports: ref([]),
    nextTick: async () => {},
    animate: () => {},
    stagger: () => 0,
  };
  runInNewContext(code, context);
  return context;
}
const good = harness(async (table) => ({ data: [{ id: table }] }));
await good.loadData();
assert.equal(good.results.value[0].id, 'exam_results');
assert.ok(good.lastLoadedAt.value);
assert.equal(good.dataLoading.value, false);

const failure = harness(async (table) =>
  table === 'exam_results' ? { error: { message: 'test failure' } } : { data: [] }
);
failure.results.value = [{ id: 'previous' }];
failure.lastLoadedAt.value = 'previous-success';
await failure.loadData();
assert.equal(failure.results.value[0].id, 'previous');
assert.equal(failure.lastLoadedAt.value, 'previous-success');
assert.match(failure.dataError.value, /학습 결과 조회에 실패/);
assert.equal(failure.dataLoading.value, false);

const rejection = harness(async () => {
  throw new Error('offline');
});
await rejection.loadData();
assert.match(rejection.dataError.value, /아직 조회된 자료가 없습니다/);
assert.equal(rejection.dataLoading.value, false);

let calls = 0;
const busy = harness(async () => {
  calls++;
  return { data: [] };
});
busy.document.activeElement = { matches: () => true };
await busy.loadData({ silent: true });
assert.equal(calls, 0, 'Do not refresh while a note is being edited');

const pending = [];
const stale = harness(() => new Promise((resolve) => pending.push(resolve)));
const first = stale.loadData();
const second = stale.loadData();
for (const resolve of pending.slice(4)) resolve({ data: [{ id: 'new' }] });
await second;
for (const resolve of pending.slice(0, 4)) resolve({ data: [{ id: 'old' }] });
await first;
assert.equal(stale.results.value[0].id, 'new', 'Late older request must not overwrite the newest snapshot');
assert.equal(stale.dataLoading.value, false);
const lateSnapshot = [];
const saved = harness(() => new Promise((resolve) => lateSnapshot.push(resolve)));
const loadingSnapshot = saved.loadData();
saved.issueReports.value = [{ id: 17, admin_note: 'saved newest note' }];
saved.issueRevision += 1;
for (const resolve of lateSnapshot) resolve({ data: [{ id: 17, admin_note: 'old note' }] });
await loadingSnapshot;
assert.equal(
  saved.issueReports.value[0].admin_note,
  'saved newest note',
  'A snapshot started before a successful save must not erase it'
);
console.log(
  'PASS: actual admin loader success, partial failure retention, network rejection, editing guard, out-of-order request protection (local fixtures only)'
);
