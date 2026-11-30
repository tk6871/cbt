/* 에너지설비 복원 문제의 판독 패턴을 검수용 보고서에 표시한다. */

// Public reference-only review; private scanned/OCR question text is excluded.
import fs from 'node:fs';
const base = 'docs/energy-restored-patterns-2026-10-12';
const r = JSON.parse(fs.readFileSync(`${base}.json`));
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const manualLabel = {
  repeat: '원문 반복 확인',
  variant: '조건·단위 변형 확인',
  'not-found': '기존 은행 동일 문항 미확인',
};
fs.writeFileSync(
  `${base}.html`,
  `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>에너지 후기 복원 수록 패턴</title><style>
:root{color-scheme:dark light;font-family:system-ui,sans-serif}body{max-width:1250px;margin:auto;padding:24px;background:light-dark(#f6f8fb,#101924);color:light-dark(#172333,#e7edf5);line-height:1.7}a{color:light-dark(#135fb7,#8bc1ff)}h1{font-size:26px}h2{font-size:20px}.notice,article{border:1px solid #66788e;border-radius:10px;padding:16px;margin:14px 0}.notice{background:light-dark(#e9f1fc,#1b2d44)}.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:600px}td,th{padding:9px;text-align:left;border-bottom:1px solid #66788e}button,select,input{font:inherit;padding:8px;border:1px solid #7b8b9e;border-radius:8px;max-width:100%;box-sizing:border-box}.filters{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}summary{cursor:pointer}.muted{opacity:.75}li{overflow-wrap:anywhere}</style>
<h1>후기 복원 회차: 옛 기출 반복·변형 패턴</h1><p><a href="energy-midterm-book-scope-2026-10-12.html">중간고사 교재 수록 대조로 돌아가기</a></p>
<div class="notice"><strong>전부 신문제도, 전부 단순 재탕도 아닙니다.</strong><p>${esc(r.conclusion)}</p>실제 시행기관의 원문 시험지/공식 복원 인증을 확인한 것은 아닙니다. 제공 교재가 표시한 회차 기준의 수록 패턴입니다.</div>
<h2>직접 대조한18사례</h2><p>회차별1개씩13개의 질문·네 보기 반복을 확인했습니다. 변형1개와 동일 문항 미확인4개도 원문을 확인했습니다. 아래 자동 후보 수와 구분하세요.</p>
${r.manualExamples.map((q) => `<article><strong>${q.year}년${q.session}회${q.number}번 · ${manualLabel[q.verdict]}</strong><p>${esc(q.note)}</p><p class="muted">교재 PDF${q.pdfPage}쪽 · 기존 상위 검색 후보 ${q.oldCandidate.date}/${q.oldCandidate.number}번${q.verdict === 'not-found' ? ' (동일 문항이라는 뜻 아님)' : ''}</p></article>`).join('')}
<h2>13회차 전체 탐색 집계 — 확정 반복/신문제 수가 아님</h2><p>${esc(r.method)}</p><p>${esc(r.limits)}</p>
<div class="scroll"><table><thead><tr><th>교재 회차</th><th>질문 강한 반복 후보</th><th>관련 후보</th><th>낮은 문자 유사도</th><th>OCR 경계 미확인</th></tr></thead><tbody>${r.rounds.map((q) => `<tr><td>${q.year}년${q.session}회</td><td>${q.strong}</td><td>${q.related}</td><td>${q.unmatched}</td><td>${q.missing}</td></tr>`).join('')}<tr><th>1040문제 슬롯</th><th>${r.totals.strong}</th><th>${r.totals.related}</th><th>${r.totals.unmatched}</th><th>${r.totals.missing}</th></tr></tbody></table></div>
<details><summary>전체1040슬롯의 비교 후보 보기 (자동 탐색용)</summary><div class="filters"><select id="round" aria-label="회차"><option value="all">전체 회차</option>${r.rounds.map((q) => `<option value="${q.year}-${q.session}">${q.year}년${q.session}회</option>`).join('')}</select><select id="group" aria-label="후보 구분"><option value="all">전체 후보</option>${Object.entries(
    r.groups
  )
    .map(([k, v]) => `<option value="${k}">${v}</option>`)
    .join('')}</select></div><p id="count" role="status"></p><div id="rows"></div></details>
<p class="muted">스캔 페이지·교재 OCR 전문은 공개하지 않습니다. 기존 앱 문제/정답/기록·출제 필터·버전/APK 변경 없음.</p>
<script type="application/json" id="report">${JSON.stringify(r).replaceAll('<', '\\u003c')}</script><script>
const r=JSON.parse(document.querySelector('#report').textContent),root=document.querySelector('#rows');
function render(){const round=document.querySelector('#round').value,group=document.querySelector('#group').value,a=r.rows.filter(q=>(round==='all'||round===q.year+'-'+q.session)&&(group==='all'||group===q.group));document.querySelector('#count').textContent=a.length+'개 표시';root.innerHTML=a.map(q=>'<article><strong>'+q.year+'년'+q.session+'회 '+q.number+'번</strong><p>'+r.groups[q.group]+(q.pdfPage?' · PDF'+q.pdfPage+'쪽':'')+'</p><p>기존 검색 후보: '+q.candidates.map(c=>c.date+'/'+c.number+'번 (문자 유사도 '+c.stemScore+')').join(' / ')+'</p></article>').join('')};for(const id of ['round','group'])document.querySelector('#'+id).addEventListener('change',render);render();
</script></html>\n`
);
fs.writeFileSync(
  `${base}.md`,
  `# 에너지 후기 복원 수록 패턴\n\n2026-10-12 / [비교 화면](energy-restored-patterns-2026-10-12.html) / [1040슬롯 대장](energy-restored-patterns-2026-10-12.json)\n\n${r.conclusion}\n\n## 직접 대조한 사례\n\n${r.manualExamples.map((q) => `- ${q.year}년${q.session}회${q.number}번 (PDF${q.pdfPage}쪽): ${manualLabel[q.verdict]}. ${q.note}`).join('\n')}\n\n## 전체 탐색 집계\n\n- 기존2640문제 대 후기13회1040슬롯. OCR 질문 경계 추출1030/1040, 경계 미확인10.\n- 질문 강한 반복 후보628 / 관련 후보161 / 낮은 문자 유사도241 / 경계 미확인10. 이는 확정 중복률/신문제 수가 아니다.\n- 2022년4회67, 2023년1회70, 2025년1회74, 2025년2회70개가 강한 질문 반복 후보였다. 이 회차들은 기존 기출 재수록 성격이 강해 보인다는 **탐색 결과에 기초한 추정**이며 전체 보기/그림 동일성 판정은 아니다.\n- ${r.method}\n- ${r.limits}\n- 낮은 점수에도 같은 개념/다른 표현 문제가 있다. 예: T-S 면적, 서미스터, 잠열. 따라서 낮은 점수만으로 새로운 출제 유형이라고 분류하지 않는다.\n- 교재가 후기 복원이라고 표시한 회차를 분석했다. 시험 시행기관의 원문/공식 복원 인증은 별도 미확인이다.\n\n## 보존·재현\n\n- 앱 문제/원문 이미지/정답/기록/출제 필터/버전/배포/APK 변경 없음. 스캔 PDF/페이지/OCR 전문은 공개하지 않음.\n- tools/analyze-energy-restored-patterns.mjs: 기존2640은행/634쪽OCR 원본 해시 검증 후 후보 생성. 스캔 OCR 캐시는 Git제외 work/energy-book-scope 필요.\n- tools/render-energy-pattern-samples.py: 18개 사례의 비공개 원문 시각 검토 시트. 기존 Poppler/Pillow 사용.\n- tools/render-energy-pattern-report.mjs: 공개 참조JSON만으로 HTML/MD 재생성.\n`
);
console.log({ manualExamples: r.manualExamples.length, slots: r.rows.length });
