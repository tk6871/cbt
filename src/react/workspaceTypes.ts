/* 작업 화면 types에서 공유하는 자료와 처리 규칙을 정의한다. */

import { createContext } from 'react';
export interface PinnedSolution {
  id: string;
  number: number;
  text: string;
  images: string[];
  round: string;
}
export type ToolName = 'calculator' | 'notes' | 'explanation';

export const PinSolutionContext = createContext<((solution: PinnedSolution) => void) | undefined>(undefined);
