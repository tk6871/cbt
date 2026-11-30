/* 회차 제목과 해설에 공통 표시 문구를 적용한다. */

export function pastExamTitle(title: string): string {
  return title.replace(
    /(^|\s)(?:COMCBT(?:\.com)?|전자문제집\s*CBT|에듀강)\s+(?:공개\s+)?기출(?:\s*문제)?$/i,
    '$1기출 문제'
  );
}

export function removeExamProvider(text = ''): string {
  return text
    .replace(/(?:https?:\/\/)?(?:www\.)?\bcomcbt\b(?:\.com(?:\/[^\s<>()\[\]]*)?)?\s*(?:이용자\s*)?/gi, '')
    .replace(/(?:전자문제집\s*CBT|에듀강(?:닷컴)?|안전과장(?=\s+복원 도해))\s*/g, '')
    .trim();
}

export function studyExplanationText(text: string): string {
  const body = text.replace(/\[해설작성자[^\]]*\]/g, (credit) => (credit.includes('한솔') ? credit : ''));
  return removeExamProvider(body);
}
