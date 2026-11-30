/* 자격 종목별 과목과 추천 학습 순서를 안내한다. */

import { hvacStudyGuideSections, type HvacGuideSection } from './hvacStudyGuide';
import practicalSourceRows from '../../data/hvac-practical-moducbt.json';
import { hvacPracticalDrills } from './hvacPracticalDrills';
import { hvacPracticalRestored } from './hvacPracticalRestored';
import { hvacPracticalSupplement } from './hvacPracticalSupplement';
import { curatedPracticalAnswers, completePracticalPublicAnswer } from './hvacPracticalPublicAnswers';
import { hvacPracticalPhotos } from './hvacPracticalPhotos';
import type { PracticalCategory, PracticalPrompt } from './hvacPracticalTypes';

export type { PracticalPrompt } from './hvacPracticalTypes';

export type StudyFormula = { label: string; tex: string; note: string };
export type StudyGuidePage = {
  kicker: string;
  title: string;
  description: string;
  notice: string;
  sections: HvacGuideSection[];
  formulas: StudyFormula[];
};
const energySections: HvacGuideSection[] = [
  {
    title: '보일러 열정산의 출발점',
    summary: '연료가 준 열 가운데 증기나 온수가 실제로 가져간 몫을 효율로 봅니다.',
    points: [
      '보일러 효율 = 유효하게 얻은 열량 ÷ 연료가 공급한 열량 × 100',
      '증기 발생 열량은 증기량 × (증기 엔탈피 - 급수 엔탈피)로 계산합니다.',
      '연료 소비량을 묻는다면 필요한 열량을 발열량과 효율로 나눕니다.',
      '효율 80%는 계산기에 80이 아니라 0.80으로 넣습니다.',
    ],
  },
  {
    title: '상당증발량과 보일러마력',
    summary: '서로 다른 급수·증기 조건을 표준 증발조건으로 바꾸어 비교하는 값입니다.',
    points: [
      '상당증발량 = 실제증발량 × 실제 증발에 쓴 열 ÷ 표준 증발잠열',
      '옛 열량단위 문제의 표준 증발잠열은 539 kcal/kg을 주로 사용합니다.',
      '보일러마력 = 상당증발량 ÷ 15.65 kg/h입니다.',
      '문제에서 SI 상수를 따로 주면 암기값보다 문제의 값을 우선합니다.',
    ],
  },
  {
    title: '과잉공기와 배기가스',
    summary: '공기가 너무 적으면 불완전연소, 너무 많으면 데워진 공기가 굴뚝으로 빠져 손실이 커집니다.',
    points: [
      '공기비 = 실제공기량 ÷ 이론공기량입니다.',
      '공기비가 1보다 작으면 산소 부족으로 CO와 그을음이 늘 수 있습니다.',
      '공기비가 지나치게 크면 배기가스량과 굴뚝 손실이 증가합니다.',
      '배기가스의 O₂가 지나치게 높으면 과잉공기가 많은 상태를 먼저 의심합니다.',
    ],
  },
  {
    title: '발열량과 연소 계산',
    summary: '고위발열량에는 수증기의 응축열이 포함되고 저위발열량에는 포함되지 않습니다.',
    points: [
      '고위발열량은 연소 후 생긴 수증기가 물로 응축할 때의 열까지 포함합니다.',
      '일반 보일러에서는 실제 이용 열량에 저위발열량을 자주 씁니다.',
      '응축보일러는 수증기의 잠열까지 회수해 효율을 높입니다.',
      '연료 1kg당 열량과 시간당 연료량을 곱하면 시간당 공급열량이 됩니다.',
    ],
  },
  {
    title: '보일러 부속장치 구분',
    summary: '급수·공기·증기 중 무엇을 데우는 장치인지 구별하면 됩니다.',
    points: [
      '절탄기: 배기가스 열로 보일러 급수를 예열합니다.',
      '공기예열기: 배기가스 열로 연소용 공기를 예열합니다.',
      '과열기: 포화증기의 온도를 더 올려 과열증기를 만듭니다.',
      '재열기: 터빈에서 일부 팽창한 증기를 다시 가열합니다.',
    ],
  },
  {
    title: '수처리와 보일러 사고',
    summary:
      '스케일은 열전달을 막고, 부식은 금속을 깎으며, 캐리오버는 물방울이 증기와 함께 나가는 현상입니다.',
    points: [
      '스케일이 붙으면 열저항이 커져 연료가 더 들고 관벽이 과열될 수 있습니다.',
      '저수위 운전은 전열면 과열과 파손으로 이어질 수 있어 매우 위험합니다.',
      '프라이밍은 보일러수가 거품·물방울 상태로 증기와 함께 나가는 현상입니다.',
      '블로다운은 농축된 보일러수를 일부 배출해 불순물 농도를 조절합니다.',
    ],
  },
  {
    title: '열전달 기본식',
    summary: '벽을 통과하는 열은 면적·온도차·열관류율에 비례합니다.',
    points: [
      '열전달량 Q = K × A × ΔT입니다.',
      '열전도만 묻는 평판은 Q = λ × A × ΔT ÷ 두께를 사용합니다.',
      '두께가 두 배면 같은 조건의 전도 열량은 절반이 됩니다.',
      '복합벽은 각 층의 열저항을 더한 뒤 전체 열관류율을 구합니다.',
    ],
  },
  {
    title: '펌프·송풍기 동력',
    summary: '유체에 실제로 전달하는 동력을 효율로 나누면 필요한 축동력이 됩니다.',
    points: [
      '펌프 축동력 = ρgQH ÷ η입니다.',
      '유량 Q는 m³/s, 양정 H는 m, 효율 η는 소수로 맞춥니다.',
      '송풍기 동력도 풍량 × 압력을 효율로 나누는 구조입니다.',
      '효율로 나누므로 실제 입력동력은 이상적인 유체동력보다 큽니다.',
    ],
  },
];

const maintenanceSections: HvacGuideSection[] = [
  {
    title: '설비보전 방식부터 구분',
    summary: '고장 뒤 고치는지, 시간을 정해 바꾸는지, 상태를 보고 판단하는지를 먼저 봅니다.',
    points: [
      '사후보전(BM): 고장이 난 뒤 수리합니다.',
      '시간기준보전(TBM): 사용시간이나 주기를 정해 점검·교환합니다.',
      '상태기준보전(CBM): 진동·온도·오일 등 실제 상태를 보고 정비합니다.',
      '예지보전은 상태 변화 추세로 고장 시점을 예측해 정비 시기를 잡습니다.',
    ],
  },
  {
    title: '고장률 욕조곡선',
    summary: '초기에는 제작·조립 문제, 중간에는 우발고장, 말기에는 마모고장이 중심입니다.',
    points: [
      '초기고장기: 시간이 지나며 고장률이 감소합니다.',
      '우발고장기: 고장률이 낮고 거의 일정합니다.',
      '마모고장기: 열화와 마모가 쌓여 고장률이 증가합니다.',
      '예방교환 주기는 보통 마모고장기가 시작되기 전에 잡습니다.',
    ],
  },
  {
    title: '신뢰도와 가동률',
    summary: 'MTBF는 고장 사이 평균시간, MTTR은 한 번 고치는 데 걸리는 평균시간입니다.',
    points: [
      '가동률 = MTBF ÷ (MTBF + MTTR)입니다.',
      'MTBF가 길수록 고장이 드물어 가동률이 좋아집니다.',
      'MTTR이 짧을수록 빨리 복구되어 가동률이 좋아집니다.',
      '직렬 시스템 신뢰도는 각 부품 신뢰도를 곱하므로 부품이 늘수록 낮아집니다.',
    ],
  },
  {
    title: '진동에서 자주 묻는 원인',
    summary: '회전수의 몇 배 주파수에서 진동이 큰지와 방향을 함께 봅니다.',
    points: [
      '불평형은 회전수 1배 성분이 크고 주로 반경 방향 진동이 나타납니다.',
      '축정렬 불량은 1배·2배 성분과 축 방향 진동이 커질 수 있습니다.',
      '기계적 풀림은 여러 고조파와 충격성 파형이 나타날 수 있습니다.',
      '베어링 결함은 고주파 충격과 결함 주파수 성분을 함께 확인합니다.',
    ],
  },
  {
    title: '진동 변위·속도·가속도',
    summary: '저주파는 변위, 중간 영역은 속도, 고주파 충격은 가속도가 민감합니다.',
    points: [
      '변위는 축이 얼마나 움직였는지 보는 값으로 저주파 진동에 유리합니다.',
      '속도는 일반 회전기계의 전체 진동 심각도를 평가할 때 널리 씁니다.',
      '가속도는 베어링 충격처럼 고주파 성분을 찾는 데 유리합니다.',
      '같은 파형이면 속도는 변위에 주파수를, 가속도는 다시 주파수를 곱한 크기에 비례합니다.',
    ],
  },
  {
    title: '윤활의 기본',
    summary: '윤활유는 마찰·마모를 줄이고 열과 오염물을 옮기며 녹을 막습니다.',
    points: [
      '점도가 너무 낮으면 유막이 끊어지고, 너무 높으면 마찰손실과 온도가 올라갈 수 있습니다.',
      '점도지수가 높을수록 온도 변화에 따른 점도 변화가 작습니다.',
      '그리스는 누설이 적고 밀봉 효과가 있지만 냉각·순환 정화에는 불리합니다.',
      '오일 분석은 마모입자·수분·점도 변화를 통해 내부 상태를 판단합니다.',
    ],
  },
  {
    title: '유압 기본식',
    summary: '압력은 힘을 면적으로 나눈 값이고, 작은 피스톤의 압력이 큰 피스톤에도 전달됩니다.',
    points: [
      '압력 P = 힘 F ÷ 면적 A입니다.',
      '실린더 힘 F = 압력 P × 피스톤 면적 A입니다.',
      '유량 Q = 면적 A × 속도 v이므로 속도는 Q ÷ A입니다.',
      '릴리프밸브는 회로의 최고 압력을 제한해 과압을 막습니다.',
    ],
  },
  {
    title: '공압 밸브 읽기',
    summary: '포트 수와 전환 위치 수를 먼저 세고, 정상 위치의 연결 상태를 봅니다.',
    points: [
      '3/2 밸브는 포트 3개, 위치 2개입니다.',
      '5/2 밸브는 복동 실린더 방향 제어에 자주 사용합니다.',
      '체크밸브는 한쪽 방향 흐름은 허용하고 반대 방향은 막습니다.',
      '유량조절밸브는 실린더 속도를, 압력조절밸브는 힘의 기준이 되는 압력을 조절합니다.',
    ],
  },
  {
    title: '치수·공차·끼워맞춤',
    summary: '구멍과 축의 실제 치수 범위가 겹치는지 비교하면 틈새·중간·억지 끼워맞춤을 구분할 수 있습니다.',
    points: [
      '항상 틈이 남으면 틈새 끼워맞춤입니다.',
      '조건에 따라 틈 또는 죔이 생기면 중간 끼워맞춤입니다.',
      '항상 축이 더 커 눌러 끼워야 하면 억지 끼워맞춤입니다.',
      '공차는 허용되는 최대치수와 최소치수의 차입니다.',
    ],
  },
];

const foundationPracticalPrompts: PracticalPrompt[] = (
  [
    {
      question: '냉동 사이클의 네 주요 장치를 냉매 흐름 순서대로 쓰고 각 장치의 역할을 설명하세요.',
      answer: '증발기 → 압축기 → 응축기 → 팽창장치',
      explanation:
        '증발기는 열을 흡수하고, 압축기는 냉매증기의 압력과 온도를 높입니다. 응축기는 열을 버려 액체로 만들고, 팽창장치는 압력을 낮춰 증발기로 보냅니다.',
      sourceNote: '공식 출제기준의 냉동장치 운전·점검 범위를 바탕으로 만든 연습문제',
    },
    {
      question: '냉동능력 12 kW, 압축기 입력 3 kW인 냉동기의 성능계수(COP)를 구하세요.',
      answer: 'COP = 12 ÷ 3 = 4',
      explanation:
        '냉동 COP는 증발기에서 얻은 냉동효과를 압축기에 넣은 일로 나눈 값입니다. 같은 kW끼리 나누므로 단위는 없습니다.',
      sourceNote: '2023~2024 공개 복원 강의에서 반복되는 성능계수 유형을 독자 문항으로 재작성',
    },
    {
      question: '냉동능력이 12 kW이고 압축기 입력이 3 kW일 때 응축기 방열량을 구하세요.',
      answer: '15 kW',
      explanation:
        '응축기는 증발기에서 가져온 12 kW와 압축기가 보탠 3 kW를 모두 버립니다. 따라서 12+3=15 kW입니다.',
      sourceNote: '열수지 기본형 독자 연습문제',
    },
    {
      question: '냉매 배관의 기밀시험에 산소를 사용하면 안 되는 이유와 일반적으로 사용하는 가스를 쓰세요.',
      answer: '산소는 기름과 반응해 폭발 위험이 있으므로 사용하지 않으며, 건조 질소를 사용합니다.',
      explanation:
        '압축된 산소가 냉동기유와 만나면 화재·폭발 위험이 커집니다. 질소는 불활성이고 수분이 적어 기밀시험과 브레이징 퍼지에 적합합니다.',
      sourceNote: '공식 안전·배관 작업 범위를 바탕으로 만든 연습문제',
    },
    {
      question: '동관 브레이징 중 관 안으로 질소를 약하게 흘리는 이유를 설명하세요.',
      answer: '관 내부 산화를 막아 산화물 스케일이 냉매 회로로 들어가는 것을 줄이기 위해서입니다.',
      explanation:
        '고온의 동관 내부가 공기와 만나면 검은 산화물이 생길 수 있습니다. 질소 퍼지는 공기를 밀어내 내부를 깨끗하게 유지합니다.',
      sourceNote: '공식 배관 작업 안전 범위를 바탕으로 만든 연습문제',
    },
    {
      question: '냉매 충전 전에 진공작업을 하는 두 가지 목적을 쓰세요.',
      answer: '배관 안의 공기와 수분을 제거하기 위해서입니다.',
      explanation:
        '불응축가스인 공기는 응축압력을 높이고, 수분은 얼음 막힘·산 생성·절연 저하를 일으킬 수 있습니다.',
      sourceNote: '공개 복원 강의와 공식 냉동장치 시운전 범위에서 공통 확인되는 유형',
    },
    {
      question: '과열도와 과냉도의 뜻을 각각 설명하세요.',
      answer:
        '과열도는 실제 흡입증기온도와 그 압력의 포화온도 차, 과냉도는 그 압력의 포화응축온도와 실제 액온도 차입니다.',
      explanation:
        '같은 지점에서 잰 압력과 온도를 사용합니다. 순수냉매는 그 압력의 포화온도를 기준으로 합니다. 온도 활주가 있는 혼합냉매의 과열도는 실제 증기온도에서 이슬점온도를 빼고, 과냉도는 기포점온도에서 실제 액온도를 뺍니다.',
      sourceNote: '공식 냉동장치 운전·상태진단 범위를 바탕으로 만든 연습문제',
    },
    {
      question:
        '냉각수 1 kg/s의 온도를 5℃ 올리는 데 필요한 열량을 구하세요. 물의 비열은 4.18 kJ/(kg·K)입니다.',
      answer: '20.9 kW',
      explanation: 'Q=m×c×ΔT=1×4.18×5=20.9 kJ/s입니다. 1 kJ/s는 1 kW이므로 20.9 kW입니다.',
      sourceNote: '열량 계산 기본형 독자 연습문제',
    },
    {
      question: '냉매가 부족할 때 일반적으로 나타날 수 있는 흡입압력과 과열도 변화를 쓰세요.',
      answer: '흡입압력은 낮아지고 과열도는 커지는 경향이 있습니다.',
      explanation:
        '증발기에 들어가는 냉매가 부족하면 증발기가 굶는 상태가 되고, 냉매가 일찍 모두 증발해 출구 증기가 더 많이 과열됩니다. 다른 고장도 비슷한 증상을 낼 수 있어 한 항목만으로 단정하지 않습니다.',
      sourceNote: '공식 고장진단 범위를 바탕으로 만든 연습문제',
    },
    {
      question: '압축기 액압축이 위험한 이유를 설명하세요.',
      answer:
        '액체 냉매는 거의 압축되지 않아 밸브·피스톤·스크롤 등에 큰 충격과 손상을 줄 수 있기 때문입니다.',
      explanation:
        '압축기는 기체를 압축하도록 설계됩니다. 증발되지 않은 액체가 돌아오면 순간 압력이 크게 올라 기계 부품과 오일을 손상시킬 수 있습니다.',
      sourceNote: '공식 안전운전·고장진단 범위를 바탕으로 만든 연습문제',
    },
    {
      question: '진공압이 300 mmHg일 때 절대압력을 kPa로 구하세요. 표준대기압은 760 mmHg=101.325 kPa입니다.',
      answer: '약 61.3 kPa',
      explanation:
        '남은 절대압력은 760-300=460 mmHg입니다. 같은 1기압 비율로 바꾸면 460×101.325÷760≈61.3 kPa입니다.',
      sourceNote: '압력 환산 반복유형 독자 연습문제',
    },
    {
      question: '냉동설비 시운전 전에 확인할 항목을 네 가지 쓰세요.',
      answer: '기밀·진공 상태, 밸브 개폐 상태, 전원·회전방향, 냉각수·송풍 상태 등을 확인합니다.',
      explanation:
        '누설과 수분을 막고, 막힌 밸브나 역회전·냉각 불량으로 장치가 손상되는 일을 예방하는 순서입니다.',
      sourceNote: '공식 출제기준의 시운전·안전관리 범위를 바탕으로 만든 연습문제',
    },
  ] satisfies Omit<PracticalPrompt, 'id' | 'group' | 'category' | 'difficulty' | 'points'>[]
).map((prompt, index) => {
  const categories: PracticalCategory[] = [
    'cycle',
    'calculation',
    'calculation',
    'safety',
    'piping',
    'piping',
    'cycle',
    'calculation',
    'operation',
    'operation',
    'calculation',
    'safety',
  ];
  return {
    ...prompt,
    id: `hvac-practical-foundation-${index + 1}`,
    group: 'foundation' as const,
    category: categories[index] || 'equipment',
    difficulty: index < 4 ? ('basic' as const) : ('standard' as const),
    points: 5,
  };
});

// Shared reviewed explanations; question IDs and existing answers remain unchanged.

const publicPracticalPrompts: PracticalPrompt[] = practicalSourceRows.map((row) => {
  const curated = curatedPracticalAnswers[row.number];
  if (!curated) throw new Error(`필답형 ${row.number}번 교정 답안이 없습니다.`);
  return {
    id: row.id,
    group: 'public',
    category:
      row.number === 41 || row.number === 42
        ? 'air'
        : row.number === 36 || row.number === 47
          ? 'safety'
          : 'equipment',
    difficulty: 'basic',
    points: 5,
    question: row.question
      .replace(/\s+,/g, ',')
      .replace(/\s{2,}/g, ' ')
      .trim(),
    answer: completePracticalPublicAnswer(row.number),
    explanation: curated.explanation,
    sourceNote:
      '모두CBT 공개 필답형 대비 자료의 문제 이미지를 대조하고, 잘리거나 부정확한 원문 답안은 교정했습니다.',
    image: row.image,
    sourceUrl: row.sourceUrl,
  };
});

export const practicalPrompts: PracticalPrompt[] = [
  ...hvacPracticalRestored,
  ...publicPracticalPrompts,
  ...foundationPracticalPrompts,
  ...hvacPracticalDrills,
  ...hvacPracticalSupplement,
  ...hvacPracticalPhotos,
];

export const practicalSources = [
  { label: '모두CBT 공조냉동 필답형 대비 47문항', href: 'https://www.moducbt.com/exam/solution/4200' },
  {
    label: 'Q-Net 공조냉동기계산업기사 공개문제',
    href: 'https://www.q-net.or.kr/cst006.do?artlSeq=5205330&brdId=Q006&gSite=Q&id=cst00602',
  },
  { label: '2024년 1회 필답형 공개 복원 강의', href: 'https://www.youtube.com/watch?v=0unqvzhRN4E' },
  { label: '2023년 2회 필답형 공개 복원 강의', href: 'https://www.youtube.com/watch?v=FKI9B_8YmXI' },
];

export const studyGuidePages: Record<string, StudyGuidePage> = {
  hvac: {
    kicker: 'HVAC LAST-MINUTE GUIDE',
    title: '공조냉동 시험 자료실',
    description: '필기 암기장과 계산 공식, 로그인 전용 필답형 연습을 한곳에 모았습니다.',
    notice:
      '공식을 통째로 외우기보다 무엇을 구할 때 쓰는지 먼저 읽고, 헷갈린 항목은 계산문제에서 바로 확인하세요.',
    sections: hvacStudyGuideSections,
    formulas: [],
  },
  'hvac-hansol': {
    kicker: 'HVAC LAST-MINUTE GUIDE',
    title: '공조냉동 시험 자료실',
    description: '필기 암기장과 계산 공식, 로그인 전용 필답형 연습을 한곳에 모았습니다.',
    notice:
      '공식을 통째로 외우기보다 무엇을 구할 때 쓰는지 먼저 읽고, 헷갈린 항목은 계산문제에서 바로 확인하세요.',
    sections: hvacStudyGuideSections,
    formulas: [],
  },
  energy: {
    kicker: 'ENERGY QUICK GUIDE',
    title: '에너지관리 시험 자료실',
    description: '보일러·연소·열전달·수처리의 반복 개념과 계산식을 짧게 정리했습니다.',
    notice: '정답 번호를 외우기보다 장치가 데우는 대상과 열이 들어오고 나가는 방향을 먼저 구분하세요.',
    sections: energySections,
    formulas: [
      {
        label: '보일러 효율',
        tex: String.raw`\eta=\frac{m_s(h_s-h_w)}{B\,H}\times100`,
        note: '증기량과 엔탈피 차로 얻은 열을 연료량×발열량으로 나눕니다.',
      },
      {
        label: '열전달량',
        tex: String.raw`Q=K A\Delta T`,
        note: '열관류율·면적·온도차가 커질수록 전달 열량이 커집니다.',
      },
      {
        label: '펌프 축동력',
        tex: String.raw`P=\frac{\rho g Q H}{\eta}`,
        note: '효율은 80이 아니라 0.80처럼 소수로 넣습니다.',
      },
      {
        label: '상당증발량',
        tex: String.raw`G_e=G\frac{h_s-h_w}{2257}`,
        note: 'SI에서는 표준 증발잠열 약 2257 kJ/kg을 사용하되 문제의 제시값을 우선합니다.',
      },
    ],
  },
  maintenance: {
    kicker: 'MAINTENANCE QUICK GUIDE',
    title: '설비보전 시험 자료실',
    description: '보전방식·신뢰도·진동·윤활·유공압의 핵심 구별법과 계산식을 모았습니다.',
    notice: '진동 문제는 증상 하나로 단정하지 말고 주파수, 방향, 파형을 함께 확인하는 습관을 들이세요.',
    sections: maintenanceSections,
    formulas: [
      {
        label: '가동률',
        tex: String.raw`A=\frac{MTBF}{MTBF+MTTR}`,
        note: '고장 사이 시간은 길게, 수리 시간은 짧게 만들수록 가동률이 올라갑니다.',
      },
      {
        label: '지수 신뢰도',
        tex: String.raw`R(t)=e^{-\lambda t}`,
        note: '고장률 λ가 일정하다고 가정한 우발고장 구간의 기본식입니다.',
      },
      {
        label: '유압 실린더 힘',
        tex: String.raw`F=P A`,
        note: '압력에 피스톤 유효면적을 곱합니다. 복귀 쪽은 로드 면적을 뺍니다.',
      },
      {
        label: '유량과 속도',
        tex: String.raw`Q=A v`,
        note: '같은 유량이면 통로 면적이 작을수록 속도가 빨라집니다.',
      },
    ],
  },
};
