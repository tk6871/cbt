/* 풀이와 설정의 확인 요청을 한 번에 하나만 열고 화면을 떠나면 취소한다. */
import { useEffect, useRef, useState } from 'react';
import type { StudyConfirmation } from '../../cbt/studyConfirmation';
import { ConfirmationDialog } from './SessionExitDialog';

export function StudyConfirmationHost() {
  const [request, setRequest] = useState<StudyConfirmation | null>(null);
  const pending = useRef<StudyConfirmation | null>(null);
  function settle(accepted: boolean) {
    pending.current?.resolve(accepted);
    pending.current = null;
    setRequest(null);
  }
  useEffect(() => {
    function open(event: Event) {
      event.preventDefault();
      const next = (event as CustomEvent<StudyConfirmation>).detail;
      if (pending.current) {
        next.resolve(false);
        return;
      }
      pending.current = next;
      setRequest(next);
    }
    const cancel = () => settle(false);
    window.addEventListener('cbt-study-confirm', open);
    window.addEventListener('popstate', cancel, true);
    window.addEventListener('pagehide', cancel);
    return () => {
      window.removeEventListener('cbt-study-confirm', open);
      window.removeEventListener('popstate', cancel, true);
      window.removeEventListener('pagehide', cancel);
      pending.current?.resolve(false);
    };
  }, []);
  if (!request) return null;
  return (
    <ConfirmationDialog title={request.message} accept={request.accept} cancel="취소" resolve={settle} />
  );
}
