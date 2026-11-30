/* 제출한 답안과 채점 키를 비교해 과목별 점수와 합격 조건을 계산한다. */

import type { QualificationRule } from './qualificationRules';
import type { SessionState } from './types';

export type ExamResult = {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  official: boolean;
  criteria: string;
  source?: string;
  subjectRows: Array<{ subject: string; correct: number; total: number; score: number; passed: boolean }>;
};

/** 기존 문제은행의 채점 키로 점수와 공식 합격 기준 적용 여부를 계산한다. */
export function scoreSession(
  { items, answers, mode }: Pick<SessionState, 'items' | 'answers' | 'mode'>,
  rule: QualificationRule | null | undefined,
  selectedSubjectCount: number,
  practiceCriteria: string
): ExamResult & { unanswered: number } {
  const grouped = new Map<string, { correct: number; total: number }>();
  let correct = 0;

  for (const item of items) {
    const isCorrect = answers[item.id] === item.question.answer;
    if (isCorrect) correct += 1;

    const row = grouped.get(item.subject) || { correct: 0, total: 0 };
    row.total += 1;
    if (isCorrect) row.correct += 1;
    grouped.set(item.subject, row);
  }

  const score = Math.round((correct / items.length) * 100);
  const subjectMinimum = rule?.scoring === 'subject-average' ? rule.subjectMinimum || 40 : 0;
  const subjectRows = [...grouped.entries()].map(([subject, row]) => {
    // 표시는 반올림하고 과락 판정에는 실제 환산 점수를 사용한다.
    const subjectScore = (row.correct / row.total) * 100;
    return {
      subject,
      ...row,
      score: Math.round(subjectScore),
      passed: subjectMinimum === 0 || subjectScore >= subjectMinimum,
    };
  });

  const roundIds = new Set(items.map((item) => item.round.id));
  const fullSingleRound = roundIds.size === 1 && items.length === items[0]?.round.questions.length;
  const fullSubjectSizes = subjectRows.every((row) => row.total === rule?.questionsPerSubject);
  const balancedFullExam = mode === 'exam' && subjectRows.length === selectedSubjectCount;

  // 원래 회차 전체와 과목별 문항 수를 갖춘 모의시험에 공식 기준을 적용한다.
  // 총점만으로 채점하는 종목은 단일 회차 전체를 요구한다.
  const official = Boolean(
    rule &&
    (rule.scoring === 'subject-average'
      ? (fullSingleRound || balancedFullExam) && fullSubjectSizes
      : fullSingleRound && items.length === rule.totalQuestions)
  );
  const passed = official && rule ? score >= rule.passScore && subjectRows.every((row) => row.passed) : false;

  return {
    score,
    correct,
    total: items.length,
    passed,
    official,
    criteria: rule ? `${official ? '' : '전체 시험 분량을 푼 경우 적용 · '}${rule.note}` : practiceCriteria,
    source: rule?.officialSource,
    subjectRows,
    unanswered: items.length - Object.keys(answers).length,
  };
}
