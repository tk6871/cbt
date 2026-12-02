/* 계산 자료를 확인한 다음 같은 공간의 CBT 학습 세션을 시작한다. */
import { Calculator } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CalculationReview, QuestionItem } from '../cbt/types';
import type { FinalSubject } from '../cbt/finalCourseBank';
import { loadPrintedStudy } from './session/usePrintedStudy';

type CalculationScope = {
  items: QuestionItem[];
  subject?: FinalSubject;
  space?: string;
  start: (items: QuestionItem[], label: string, review: CalculationReview) => Promise<void>;
};

export function CalculationPractice({ items, subject, start }: CalculationScope) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [items, subject]
  );
  async function open() {
    const id = ++request.current;
    setBusy(true);
    setNotice('');
    try {
      const [{ prepareCalculationReview }] = await Promise.all([
        import('../cbt/calculationPractice'),
        loadPrintedStudy(),
      ]);
      if (id !== request.current) return;
      const selection = prepareCalculationReview(items, subject);
      if (selection.items.length) await start(selection.items, '계산 문제 모아보기', selection.review);
      else setNotice('이 범위에는 계산 문제가 없습니다.');
    } catch {
      if (id === request.current) setNotice('계산 문제를 열지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="study-control" type="button" disabled={busy} onClick={() => void open()}>
        <Calculator aria-hidden="true" size={15} />
        계산 문제 모아보기
      </button>
      {(busy || notice) && <span role="status">{busy ? '계산 문제 여는 중…' : notice}</span>}
    </>
  );
}
