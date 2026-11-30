/* 실기 문항의 작업 유형, 자료 구분과 화면에 표시할 이름을 제공한다. */

import type { PracticalPrompt } from './hvacPracticalTypes';

export function practicalSourceLabel(prompt: PracticalPrompt): string {
  if (prompt.year && prompt.session) {
    const session = /^\d+$/.test(prompt.session) ? `${prompt.session}회` : prompt.session;
    const number = prompt.numberLabel || (prompt.number ? `${prompt.number}번` : '추가 복원');
    return `${prompt.year}년 ${session} ${number}`;
  }
  return prompt.group === 'foundation' ? '기초 연습' : prompt.group === 'drill' ? '심화 연습' : '추가 자료';
}
