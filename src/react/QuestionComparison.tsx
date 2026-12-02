/* 검수 화면을 열었을 때만 문항 비교와 전사 자료를 불러온다. */
import { Copy } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import type { QuestionItem } from '../cbt/types';
import type { FinalSubject } from '../cbt/finalCourseBank';

const ComparisonDialog = lazy(() => import('./QuestionComparisonDialog'));
export type ComparisonScope = {
  items: QuestionItem[];
  scope: string;
  includeRandomPool?: boolean;
  subject?: FinalSubject;
};

export function QuestionComparison(props: ComparisonScope) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="study-control" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Copy aria-hidden="true" size={15} />
        중복·유사 문제 모아보기
      </button>
      {open && (
        <Suspense fallback={<span role="status">비교 화면 여는 중…</span>}>
          <ComparisonDialog {...props} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
