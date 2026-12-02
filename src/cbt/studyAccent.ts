/* 종목 테마와 밝기 모드에 공부 화면의 선택 색상을 적용한다. */

import { signal } from '@preact/signals-core';

export const accentColors = {
  blue: '#1268d3',
  emerald: '#0b8f6a',
  violet: '#7655d9',
  pink: '#d83d85',
  yellow: '#d28a00',
};
export type StudyAccent = keyof typeof accentColors;
const key = 'unified-cbt-ui-accent';

function readAccent(): StudyAccent {
  try {
    const saved = localStorage.getItem(key);
    if (saved && Object.hasOwn(accentColors, saved)) return saved as StudyAccent;
  } catch {
    // 저장소를 사용할 수 없는 탭은 기본색으로 시작한다.
  }
  return 'blue';
}

export const studyAccent = signal(readAccent());
export function applyStudyAccent() {
  const root = document.documentElement;
  const color = accentColors[studyAccent.value];
  const dark = root.dataset.theme === 'dark';
  root.dataset.uiAccent = studyAccent.value;
  root.style.setProperty('--primary', dark ? `color-mix(in srgb, ${color} 66%, white)` : color);
  root.style.setProperty('--primary-2', `color-mix(in srgb, ${color} 72%, ${dark ? 'white' : 'black'})`);
  root.style.setProperty('--primary-soft', `color-mix(in srgb, ${color} 15%, var(--surface))`);
}
export function setStudyAccent(value: StudyAccent) {
  studyAccent.value = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    // 현재 화면의 선택은 계속 사용할 수 있다.
  }
}
studyAccent.subscribe(applyStudyAccent);
window.addEventListener('storage', (event) => {
  if (!event.key || event.key === key) studyAccent.value = readAccent();
});
