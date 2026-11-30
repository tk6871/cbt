/* 공조냉동 학습 사진에서 지문과 보기의 재단 위치를 찾고 응답 영역에 연결한다. */

import { hvacAnswerHotspots } from './generatedHvacHotspots';
import { hvacAnswerSegments } from './generatedHvacAnswerSegments';
import { reviewedHvacAnswerSegments } from './reviewedHvacAnswerSegments';
import { reviewedHvacHotspots } from './reviewedHvacHotspots';
import type { Question } from './types';

export function prepareHvacQuestion(question: Question): Question {
  const sourceImage = question.sourceImage || '';
  const hotspots = sourceImage
    ? reviewedHvacHotspots[sourceImage] || hvacAnswerHotspots[sourceImage] || question.answerHotspots
    : question.answerHotspots;
  const segments = sourceImage
    ? { ...hvacAnswerSegments[sourceImage], ...reviewedHvacAnswerSegments[sourceImage] }
    : undefined;
  return {
    ...question,
    answerHotspots: hotspots?.map((hotspot) => ({
      ...hotspot,
      segments: segments?.[hotspot.choice],
    })),
  };
}
