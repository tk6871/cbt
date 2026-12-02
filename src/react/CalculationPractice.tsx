/* 계산 문제를 열 때만 현재 범위의 전사를 조회한다. */
import { Calculator } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import type { QuestionItem } from '../cbt/types';
import type { FinalSubject } from '../cbt/finalCourseBank';

export type CalculationScope = {
  items: QuestionItem[];
  subject?: FinalSubject;
  space?: string;
  start: (items: QuestionItem[], label: string) => Promise<void>;
};
const CalculationList = lazy(() => import('./CalculationList'));

export function CalculationPractice(props: CalculationScope) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="study-control" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Calculator aria-hidden="true" size={15} />
        계산 문제 모아보기
      </button>
      {open && (
        <Suspense fallback={<span role="status">계산 문제 여는 중…</span>}>
          <CalculationList {...props} close={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
