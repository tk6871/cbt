/* 공조냉동 현장 보고서 연습에서 공유하는 자료와 처리 규칙을 정의한다. */

import type { Round } from './types';

const provenance = '2026.08.22 수험생 비공식 실전 제보 키워드와 저장소 유사 기출을 바탕으로 재구성';

export const hvacFieldReportRound: Round = {
  id: 'hvac-field-report-2026-08-22',
  qualificationKey: 'hvac',
  qualification: '공조냉동기계산업기사',
  shortQualification: '공조냉동',
  year: 2026,
  session: '8월 22일 실전 제보',
  date: '2026.08.22',
  sortKey: '20260822-field-report',
  title: '2026년 8월 22일 비공식 실전 복원 훈련',
  kind: 'field-report-practice',
  subjects: ['공기조화설비', '냉동냉장설비', '공조냉동설치운영'],
  questions: [
    {
      number: 1,
      _subject: '공기조화설비',
      text: '방열기의 호칭 표시에서 가운데 단에 적는 내용은?',
      choices: [
        { text: '유입관의 크기' },
        { text: '유출관의 크기' },
        { text: '절(section) 수' },
        { text: '방열기의 종류와 높이' },
      ],
      answer: 4,
      explanation:
        '방열기 호칭은 위치별로 읽습니다. 가운데 단은 방열기의 종류와 높이, 위쪽은 절수, 아래쪽은 유입·유출 관경을 나타냅니다. 쉽게 외우기: “가운데에는 몸통 정보인 종류·높이”라고 기억하세요. 유사 기출: 2002년 5월 12번, 2011년 6월 18번, 2023년 3회 8번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 2,
      _subject: '공기조화설비',
      text: '같은 송풍기에서 회전수만 2배가 되었다. 풍량·압력·동력은 각각 몇 배가 되는가?',
      choices: [
        { text: '풍량 2배, 압력 2배, 동력 2배' },
        { text: '풍량 2배, 압력 4배, 동력 8배' },
        { text: '풍량 4배, 압력 4배, 동력 8배' },
        { text: '풍량 8배, 압력 4배, 동력 2배' },
      ],
      answer: 2,
      explanation:
        '같은 송풍기가 같은 밀도의 공기를 옮기고 서로 대응하는 운전점에서 작동한다고 본다. 회전수가 두 배면 풍량은 2배, 압력은 4배다. 동력은 풍량과 압력의 곱에 비례하므로 효율이 같다면 8배가 되어 ②다. 유사 기출: 2015년 3월 2번, 2016년 3월 8번, 2021년 2회 10번, 2024년 3회 8번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 3,
      _subject: '공기조화설비',
      text: '서로 닮은 송풍기의 회전수가 같고 날개 지름만 바뀔 때, 풍량·압력·동력의 지름에 대한 비례 관계로 옳은 것은?',
      choices: [
        { text: '풍량 D, 압력 D², 동력 D³' },
        { text: '풍량 D², 압력 D³, 동력 D⁴' },
        { text: '풍량 D³, 압력 D², 동력 D⁵' },
        { text: '풍량 D³, 압력 D⁴, 동력 D⁵' },
      ],
      answer: 3,
      explanation:
        '같은 회전수에서 날개 끝 속도는 지름 D에 비례한다. 닮은 송풍기의 통과 면적은 D²에 비례하므로 풍량은 D³, 압력은 끝 속도의 제곱인 D²에 비례한다. 같은 밀도와 효율의 대응 운전점에서는 동력이 풍량과 압력의 곱에 비례해 D⁵가 된다. 따라서 ③이다. 유사 기출: 2016년 3월 8번, 2022년 1회 3번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 4,
      _subject: '냉동냉장설비',
      text: '냉매 R-21의 화학식은?',
      choices: [{ text: 'CHCl₂F' }, { text: 'CHClF₂' }, { text: 'CCl₂F₂' }, { text: 'NH₃' }],
      answer: 1,
      explanation:
        '① CHCl₂F다. 포화 할로카본 번호 021에서 첫 자리 0에 1을 더하면 탄소 1개, 둘째 자리 2에서 1을 빼면 수소 1개, 끝자리 1은 불소 1개다. 탄소의 남은 두 결합을 염소 2개가 채운다. 유사 기출: 2011년 3월 28번, 2019년 8월 26번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 5,
      _subject: '냉동냉장설비',
      text: '2원 냉동장치의 저온측 냉매로 가장 적합하지 않은 것은?',
      choices: [{ text: 'R-22' }, { text: 'R-14' }, { text: '에틸렌' }, { text: '메탄' }],
      answer: 1,
      explanation:
        '초저온용 저온단을 비교하면 ① R-22의 정상비점은 약 −40.8 ℃로, R-14(−128.1 ℃), 에틸렌(−103.8 ℃), 메탄(−161.5 ℃)보다 훨씬 높다. 같은 극저온에서 증발시키려면 훨씬 낮은 압력이 필요해 이 보기 중 불리하다. 실제 냉매 선정은 목표 증발온도와 허용 압력에 따라 달라진다. 유사 기출: 2014년 3월 28번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 6,
      _subject: '냉동냉장설비',
      text: '냉매와 냉동기유의 관계에 대한 설명으로 옳은 것은?',
      choices: [
        { text: '암모니아는 냉동기유에 매우 잘 녹는다.' },
        { text: 'R-12는 냉동기유에 비교적 잘 녹는다.' },
        { text: 'R-22는 온도와 관계없이 냉동기유에 전혀 녹지 않는다.' },
        { text: '모든 냉매는 냉동기유와 잘 섞여야만 한다.' },
      ],
      answer: 2,
      explanation:
        '저장 답 ②는 전통적인 광유계 냉동기유와 R-12의 조합을 기준으로 읽는다. 냉매와 기름의 혼화성은 유종과 온도에 따라 달라진다. 특정 냉매가 모든 기름과 모든 온도에서 똑같이 섞인다고 단정할 수 없다. 유사 기출: 2012년 3월 34번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 7,
      _subject: '냉동냉장설비',
      text: '빙축열 장치의 코일 안을 순환하며 물을 얼릴 때 냉열을 운반하는 2차 냉매는?',
      choices: [{ text: '브라인' }, { text: '윤활유' }, { text: '응축수' }, { text: '증기' }],
      answer: 1,
      explanation:
        '제보에는 펌프의 정확한 문제 문장과 보기가 남아 있지 않아 확인 가능한 핵심 원리로 재구성했습니다. 빙축열에서는 저온의 브라인이 코일 안을 돌며 냉열을 운반하고 코일 바깥의 물을 얼립니다. 브라인은 상태가 바뀌는 잠열이 아니라 온도차에 의한 감열을 이용하는 2차 냉매입니다. 유사 기출: 2005년 3월 33번, 2009년 5월 15번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 8,
      _subject: '공조냉동설치운영',
      text: '일반 공기조화용 덕트 재료로 가장 널리 사용하는 것은?',
      choices: [
        { text: '동판' },
        { text: '알루미늄 판' },
        { text: '일반 탄소강판' },
        { text: '아연도금 강판' },
      ],
      answer: 4,
      explanation:
        '일반 덕트는 녹에 비교적 강하고 가공하기 쉬운 아연도금 강판을 가장 많이 사용합니다. 특수한 조건에서는 스테인리스·알루미늄 등을 쓰지만 “일반적으로 가장 많이”라는 조건이면 아연도금 강판입니다. 유사 기출: 2011년 8월 17번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 9,
      _subject: '공조냉동설치운영',
      text: '펌프의 캐비테이션을 막는 방법으로 틀린 것은?',
      choices: [
        { text: '펌프 회전수를 더 빠르게 한다.' },
        { text: '흡입배관의 굽힘을 줄인다.' },
        { text: '흡입관경을 크게 한다.' },
        { text: '흡입양정을 짧게 한다.' },
      ],
      answer: 1,
      explanation:
        '캐비테이션은 펌프 입구 압력이 너무 낮아져 기포가 생겼다가 터지는 현상입니다. 회전수를 높이면 입구 압력이 더 떨어질 수 있으므로 방지책이 아닙니다. 흡입관은 굵고 짧고 곧게, 회전수는 낮게가 기본입니다. 유사 기출: 2012년 3월 46번, 2015년 3월 60번, 2019년 8월 46번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 10,
      _subject: '공기조화설비',
      text: '병원 수술실이나 식품공장에서 먼지뿐 아니라 세균·곰팡이·바이러스까지 관리하는 설비는?',
      choices: [
        { text: '바이오 클린룸' },
        { text: '제습실' },
        { text: '항온항습실' },
        { text: 'VAV 시스템' },
      ],
      answer: 1,
      explanation:
        '① 바이오 클린룸이다. 공기 중 입자와 미생물 오염을 관리해 공정 또는 환자를 보호하는 공간이다. 온도·습도나 풍량만 조절해서는 이 문제에서 요구한 오염 관리 기능을 충족할 수 없다. 유사 기출: 2002년 3월 9번, 2019년 3월 17번, 2022년 2회 8번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 11,
      _subject: '공기조화설비',
      text: '공기필터의 용도와 종류를 바르게 연결한 것은?',
      choices: [
        { text: '냄새·유해가스 제거 — 활성탄 필터' },
        { text: '미세입자 고효율 제거 — 롤 필터' },
        { text: 'HEPA 성능 측정 — 중량법' },
        { text: '큰 먼지 1차 제거 — HEPA 필터' },
      ],
      answer: 1,
      explanation:
        '①이다. 활성탄은 넓은 내부 표면에 흡착되는 냄새 성분과 일부 가스상 오염물질을 제거한다. 제거 성능은 가스 종류와 활성탄 종류, 사용 상태에 따라 다르다. HEPA 필터는 주로 입자를 포집하는 장치다. 유사 기출: 2013년 3월 5번, 2013년 8월 7번, 2022년 1회 8번, 2026년 2회 13번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 12,
      _subject: '냉동냉장설비',
      text: '냉동장치에서 팽창밸브가 너무 적게 열렸을 때 나타나는 현상은?',
      choices: [
        { text: '증발기에 냉매가 부족해지고 증발압력이 낮아진다.' },
        { text: '액 냉매가 과다 공급되어 리퀴드백이 반드시 생긴다.' },
        { text: '증발압력이 높아지고 과열도는 낮아진다.' },
        { text: '응축기가 필요 없어지고 냉동능력이 커진다.' },
      ],
      answer: 1,
      explanation:
        '팽창밸브를 너무 조이면 증발기로 들어가는 냉매가 줄어듭니다. 그러면 증발압력과 냉동능력은 내려가고, 출구 냉매증기의 과열도는 커집니다. 리퀴드백은 오히려 냉매가 너무 많이 들어가 완전히 증발하지 못할 때 생깁니다. 유사 기출: 2011년 6월 38번, 2016년 3월 25번, 2025년 1회 25번.',
      source: provenance,
      explanationProvenance: provenance,
    },
    {
      number: 13,
      _subject: '냉동냉장설비',
      text: '밀폐된 단단한 용기 속 이상기체를 가열하여 체적이 일정하게 유지될 때 온도와 압력은 어떻게 되는가?',
      choices: [
        { text: '온도가 올라가고 압력도 높아진다.' },
        { text: '온도는 올라가고 압력은 낮아진다.' },
        { text: '온도는 내려가고 압력은 높아진다.' },
        { text: '온도와 압력이 모두 내려간다.' },
      ],
      answer: 1,
      explanation:
        '체적이 고정된 이상기체는 P/T가 일정합니다. 가열하면 절대온도 T가 올라가므로 압력 P도 같은 방향으로 올라갑니다. 쉽게 외우기: “단단한 통은 커질 수 없어서 압력으로 밀어낸다.” 유사 기출: 2008년 5월 34번, 2015년 5월 21번, 2022년 2회 37번.',
      source: provenance,
      explanationProvenance: provenance,
    },
  ],
};

export const hvacFieldReportRelatedGroups = [
  { topic: '방열기 표시', matches: '2002년 5월 12번 · 2011년 6월 18번 · 2023년 3회 8번' },
  { topic: '송풍기 상사법칙', matches: '2015년 3월 2번 · 2016년 3월 8번 · 2022년 1회 3번 · 2024년 3회 8번' },
  { topic: '냉매·냉동기유', matches: '2012년 3월 34번 · 2014년 3월 28번 · 2019년 8월 26번' },
  { topic: '빙축열·브라인', matches: '2005년 3월 33번 · 2009년 5월 15번' },
  { topic: '캐비테이션', matches: '2012년 3월 46번 · 2015년 3월 60번 · 2019년 8월 46번' },
  { topic: '클린룸·필터', matches: '2019년 3월 17번 · 2022년 1회 8번 · 2026년 2회 13번' },
  { topic: '팽창밸브·이상기체', matches: '2016년 3월 25번 · 2022년 2회 37번 · 2025년 1회 25번' },
];
