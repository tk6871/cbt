/* 설정 화면의 항목 이름, 검색 키워드와 기본값을 정의한다. */

import { glassMaterials, type GlassMaterial } from '../react/glassMaterial';

import type { StudyAccent } from './studyAccent';

export interface SettingsValues {
  accent: StudyAccent;
  trackpadPaging: boolean;
  glass: GlassMaterial;
  mobileModel: boolean;
  theme: 'system' | 'light' | 'dark';
  fontScale: number;
  highDefinitionReading: boolean;
  automaticExplanation: boolean;
  fontFamily: 'clear-sans' | 'regular' | 'bold' | 'd2coding' | 'd2coding-bold';
  visualStyle: 'default' | 'simpsons' | 'sunjae';
  display: 'auto' | 'mobile' | 'desktop';
  dynamic: boolean;
  solveLayout: 'standard' | 'comcbt' | 'combat';
  answerLayout: 'classic' | 'inline' | 'hotspot';
  indicator: 'marker' | 'area';
  imageTheme: 'auto' | 'original';
  explanationDisplay: 'text' | 'image' | 'ocr';
  experimental: boolean;
  judgment: boolean;
  rotation: number;
}
export type SettingChange = {
  [K in keyof SettingsValues]: { key: K; value: SettingsValues[K] };
}[keyof SettingsValues];
export type SettingsCategory = 'device' | 'appearance' | 'solving' | 'explanation' | 'tools' | 'data';
export type SettingsAction =
  | 'close'
  | 'full'
  | 'tour'
  | 'beta'
  | 'recovery'
  | 'export'
  | 'import'
  | 'reset'
  | 'omr';
export interface SettingsContext {
  pwaRegistrationError?: boolean;
  jewelry: boolean;
  native: boolean;
  session: boolean;
  exam: boolean;
  omr: boolean;
  version: string;
  displayLabel: string;
}
export interface SettingGroup {
  key: keyof SettingsValues;
  title: string;
  description: string;
  category: SettingsCategory;
  quick?: boolean;
  jewelryOnly?: boolean;
  industrialOnly?: boolean;
  options: Array<{ value: string | number | boolean; label: string }>;
}
export const settingsCategories: Array<{
  id: SettingsCategory;
  label: string;
}> = [
  { id: 'appearance', label: '테마·글씨' },
  { id: 'device', label: '기기·모션' },
  { id: 'solving', label: '풀이·답안' },
  { id: 'explanation', label: '해설·이미지' },
  { id: 'tools', label: '학습 도구' },
  { id: 'data', label: '기록·동기화' },
];
export const settingsHelp: Record<keyof SettingsValues, string> = {
  glass: '학습과 관리자 화면에 함께 적용합니다.',
  mobileModel: '설정을 켜도 해설에서 직접 열 때까지 3D 모형을 내려받지 않습니다.',
  accent: '라이트·다크 화면에 적용할 강조 색상입니다.',
  trackpadPaging: 'Mac 트랙패드를 좌우로 밀어 풀이 페이지를 이동합니다.',
  highDefinitionReading: '이 기기에서 문제와 해설의 글씨, 줄 간격과 작은 안내의 대비를 높입니다.',
  automaticExplanation: '답을 맞히면 해설을 미리 보여줍니다.',
  theme:
    '기기 설정은 운영체제의 밝기 모드를 따라갑니다. 사진 속 문제의 밝기는 해설·이미지의 문제 이미지 다크 표시에서 따로 바꿀 수 있습니다.',
  fontScale:
    '글씨가 작은 FHD 반쪽 창이나 큰 모니터에서는 120~130%부터 비교해 보세요. 사진에 인쇄된 글자는 글꼴 설정으로 바뀌지 않으므로 문제의 크게보기를 이용하세요.',
  answerLayout:
    '기존 번호 버튼은 사진 아래에서 1~4번을 고릅니다. 이미지 직접 선택은 좌표가 준비된 문제의 보기를 바로 누릅니다. 답안 문구는 추출된 보기 내용을 버튼으로 표시합니다. 지원하지 않는 문제는 번호 버튼을 사용합니다.',
  visualStyle:
    '색상과 캐릭터 표현을 바꿉니다. 정답·해설·학습 기록에는 영향을 주지 않습니다. 동적 UI를 켠 테마는 메뉴 배치와 전환 연출도 달라질 수 있습니다.',
  fontFamily:
    '기본 글꼴은 나눔고딕입니다. 나눔고딕은 일반적인 읽기용 글꼴이고, D2Coding은 글자 폭이 일정한 글꼴입니다. Bold는 더 굵게 보입니다. 사진 속 글씨는 이미지 확대에서 확인할 수 있습니다.',
  display:
    '자동은 기기에 맞는 화면을 선택합니다. 원하는 화면이 아니면 직접 고를 수 있습니다. 이 항목은 화면을 다시 불러오므로 시험 중에는 다른 표시 설정부터 조절하는 것을 권장합니다.',
  dynamic:
    '메뉴·문제 전환과 테마 연출을 켜고 끕니다. 기기에서 동작 줄이기를 켰다면 일부 모션은 제한됩니다. 강조색·밀도 같은 세부 조절은 기기·모션의 UI·테마 실험실에 있습니다.',
  rotation:
    '현재 테마의 사진이 자동으로 바뀌는 시간입니다. 3분은 180초입니다. 끔을 고르면 자동 교체를 멈춥니다.',
  solveLayout:
    '기본 CBT는 익숙한 문제풀이 화면입니다. 고밀도 CBT는 넓은 화면에서 문제를 두 열로 배치하고, 컴뱃 CBT는 집중 풀이 도구를 함께 보여줍니다. 좁은 화면에서는 읽기 쉬운 열 수로 조정됩니다.',
  indicator:
    '체크 마커는 선택한 번호 근처에 표시합니다. 영역 색상 박스는 보기 범위를 색으로 강조합니다. 사진의 보기 영역이 정확하지 않으면 마커 또는 기존 번호 버튼으로 전환할 수 있습니다.',
  imageTheme:
    '눈부심 완화는 다크 모드에서 흰 문제 이미지의 밝기를 낮춥니다. 색상이나 도표를 원래대로 확인하려면 항상 원본을 선택하세요. 원본 이미지 파일은 그대로 보존됩니다.',
  explanationDisplay:
    '확인된 텍스트 우선은 원문과 직접 대조한 전사만 사용합니다. OCR 임시는 지원하는 이미지 문제·해설의 자동 판독도 표시하므로 오타가 있을 수 있습니다. 도표·계산식 또는 판독이 부족한 자료는 이미지로 유지합니다. 각 문제·해설의 이미지로 보기 또는 원문 이미지 설정으로 돌아갈 수 있습니다. 설정은 이 기기에 저장되며 정답·학습 기록은 바뀌지 않습니다.',
  experimental:
    '학습·CBT 기록을 바탕으로 확신도와 실수 원인을 남기는 선택 기능입니다. 끄면 관련 입력 도구를 숨기고, 이미 저장한 기록은 지우지 않습니다.',
  judgment:
    '베타 학습 도구를 유지하면서 내 판단·메모 입력란만 숨길 수 있습니다. 킵·즐겨찾기·답안 선택과는 별개입니다.',
};
export const settingGroups: SettingGroup[] = [
  {
    key: 'accent',
    title: '강조 색상',
    description: '버튼과 선택한 항목의 색상을 고릅니다.',
    category: 'appearance',
    options: [
      { value: 'blue', label: '블루' }, { value: 'emerald', label: '에메랄드' },
      { value: 'violet', label: '바이올렛' }, { value: 'pink', label: '핑크' }, { value: 'yellow', label: '옐로' },
    ],
  },
  {
    key: 'trackpadPaging',
    title: '트랙패드로 문항 넘기기',
    category: 'solving',
    description: 'Mac에서 가로로 밀어 문항 페이지를 이동합니다.',
    options: [{ value: true, label: '켬' }, { value: false, label: '끔' }],
  },
  {
    key: 'highDefinitionReading',
    title: '고해상도 가독성',
    category: 'appearance',
    quick: true,
    description: '글씨와 줄 간격을 조금 키웁니다.',
    options: [
      { value: false, label: '끔' },
      { value: true, label: '켬' },
    ],
  },
  {
    key: 'automaticExplanation',
    title: '해설 미리보기',
    category: 'explanation',
    quick: true,
    description: '답을 맞힌 뒤 해설을 여는 방법입니다.',
    options: [
      { value: true, label: '자동으로 보기' },
      { value: false, label: '눌러서 보기' },
    ],
  },

  {
    key: 'glass',
    title: '리퀴드 글라스',
    category: 'appearance',
    description: '버튼·패널·상단바·Dock의 유리 재질과 배경 작품 선택',
    options: [...glassMaterials],
  },
  {
    key: 'mobileModel',
    title: '모바일 3D 해설',
    category: 'explanation',
    description: '관련 해설에서 3D 보기를 눌렀을 때 모형을 읽습니다.',
    options: [
      { value: false, label: '끔' },
      { value: true, label: '허용' },
    ],
  },
  {
    key: 'theme',
    title: '밝기',
    category: 'appearance',
    quick: true,
    description: '화면의 밝고 어두운 색상을 고릅니다.',
    options: [
      { value: 'system', label: '기기 설정' },
      { value: 'light', label: '라이트' },
      { value: 'dark', label: '다크' },
    ],
  },
  {
    key: 'fontScale',
    title: '문자 크기',
    category: 'appearance',
    quick: true,
    description: '문제·답안·해설에 적용됩니다. 큰 모니터에서도 직접 조절하세요.',
    options: [0.8, 1, 1.2, 1.3, 1.4, 1.6].map((value) => ({
      value,
      label: `${Math.round(value * 100)}%${value === 1 ? ' · 기본' : ''}`,
    })),
  },
  {
    key: 'answerLayout',
    title: '답안 선택 방식',
    category: 'solving',
    quick: true,
    description: '복원 이미지 문제의 답안을 누르는 방법입니다.',
    options: [
      { value: 'classic', label: '기존 번호 버튼' },
      { value: 'hotspot', label: '이미지 직접 선택' },
      { value: 'inline', label: '답안 문구' },
    ],
  },
  {
    key: 'visualStyle',
    title: '캐릭터 테마',
    category: 'appearance',
    description: '기존 메뉴와 공부 기능을 유지합니다.',
    options: [
      { value: 'default', label: '기본 CBT' },
      { value: 'simpsons', label: '심슨' },
      { value: 'sunjae', label: '선재' },
    ],
  },
  {
    key: 'fontFamily',
    title: '글씨체',
    category: 'appearance',
    description: '메뉴와 문제 글꼴을 함께 바꿉니다.',
    options: [
      { value: 'clear-sans', label: '맑은 고딕' },
      { value: 'regular', label: '나눔고딕' },
      { value: 'bold', label: '나눔고딕 Bold' },
      { value: 'd2coding', label: 'D2Coding' },
      { value: 'd2coding-bold', label: 'D2Coding Bold' },
    ],
  },
  {
    key: 'display',
    title: '기기 화면 모드',
    category: 'device',
    description: '자동을 권장합니다. 변경 시 풀이를 저장한 뒤 화면을 다시 엽니다.',
    options: [
      { value: 'auto', label: '자동' },
      { value: 'mobile', label: '모바일·태블릿' },
      { value: 'desktop', label: 'PC' },
    ],
  },
  {
    key: 'dynamic',
    title: '동적 UI·모션',
    category: 'device',
    description: '기존 테마의 동적 배치와 화면 전환입니다. 끄면 이전 정적 배치로 돌아갑니다.',
    options: [
      { value: true, label: '켜기' },
      { value: false, label: '끄기' },
    ],
  },
  {
    key: 'rotation',
    title: '사진 자동 교체',
    category: 'appearance',
    description: '선재 테마 사진의 교체 간격입니다.',
    options: [0, 5, 10, 30, 60, 180, 300].map((value) => ({
      value,
      label: value === 0 ? '끔' : value < 60 ? `${value}초` : `${value / 60}분`,
    })),
  },
  {
    key: 'solveLayout',
    title: '문제풀이 화면',
    category: 'solving',
    description: '답안·진도·타이머를 유지하며 전환합니다.',
    options: [
      { value: 'standard', label: '기본 CBT' },
      { value: 'comcbt', label: '고밀도 CBT' },
      { value: 'combat', label: '컴뱃 CBT' },
    ],
  },
  {
    key: 'indicator',
    title: '이미지 선택 표시',
    category: 'solving',
    description: '이미지 직접 선택에서 사용하는 표시입니다.',
    options: [
      { value: 'marker', label: '체크 마커' },
      { value: 'area', label: '영역 색상 박스' },
    ],
  },
  {
    key: 'imageTheme',
    title: '문제 이미지 다크 표시',
    category: 'explanation',
    industrialOnly: true,
    description: '다크 모드에서만 적용되며 원본 파일은 바꾸지 않습니다.',
    options: [
      { value: 'auto', label: '눈부심 완화' },
      { value: 'original', label: '항상 원본' },
    ],
  },
  {
    key: 'explanationDisplay',
    title: '문제·해설 표시 방식',
    category: 'explanation',
    description: '이미지와 OCR 텍스트를 전환합니다. 도표·수식 원문을 보존합니다.',
    options: [
      { value: 'text', label: '확인된 텍스트 우선' },
      { value: 'ocr', label: 'OCR 텍스트 · 임시' },
      { value: 'image', label: '원문 이미지' },
    ],
  },
  {
    key: 'experimental',
    title: '베타 학습 도구',
    category: 'tools',
    description: '확신도·실수 원인·속도 예측을 켜고 끕니다. 저장한 기록은 유지됩니다.',
    options: [
      { value: true, label: '켜기' },
      { value: false, label: '끄기' },
    ],
  },
  {
    key: 'judgment',
    title: '내 판단·메모',
    category: 'tools',
    description: '문제 아래의 판단·메모만 따로 표시합니다. 베타 도구가 켜져 있어야 보입니다.',
    options: [
      { value: true, label: '표시' },
      { value: false, label: '숨기기' },
    ],
  },
];

const additionalSettings = [
  {
    key: 'studio',
    category: 'device',
    title: 'UI 테마 실험실 강조색 밀도 모션 고급 플러그인',
  },
  { key: 'omr', category: 'solving', title: 'OMR 답안지 열기 닫기' },
  {
    key: 'data',
    category: 'data',
    title: '계정 로그인 회원가입 비밀번호 기기 간 학습 기록 동기화 서버 저장 사본 복구',
  },
  {
    key: 'backup',
    category: 'data',
    title: '학습 기록 백업 내보내기 불러오기 전체 초기화',
  },
  { key: 'recovery', category: 'data', title: 'PWA 업데이트 복구 캐시' },
] as const;

export function visibleSettings(category: SettingsCategory, query: string, context: SettingsContext) {
  const needle = query.trim().toLocaleLowerCase();
  const keys = new Set<string>();
  function include(key: string, group: SettingsCategory, words: string[]) {
    const heading = settingsCategories.find((item) => item.id === group)!.label;
    if (needle ? [heading, ...words].join(' ').toLocaleLowerCase().includes(needle) : category === group)
      keys.add(key);
  }
  for (const item of settingGroups) {
    if ((item.jewelryOnly && !context.jewelry) || (item.industrialOnly && context.jewelry)) continue;
    include(item.key, item.category, [
      item.title,
      item.description,
      settingsHelp[item.key],
      ...item.options.map((option) => option.label),
    ]);
  }
  for (const item of additionalSettings) {
    if ((item.key === 'omr' && !context.exam) || (item.key === 'recovery' && context.native)) continue;
    include(item.key, item.category, [item.title]);
  }
  if (keys.has('indicator')) keys.add('answerLayout');
  return keys;
}
