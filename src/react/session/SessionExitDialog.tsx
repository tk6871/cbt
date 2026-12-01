/* 풀이를 떠나기 전에 저장과 제출 동작을 표시하는 확인창이다. */

import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import type { StudyMode } from '../../cbt/types';

export function SessionExitDialog({ mode, resolve }: { mode: StudyMode; resolve: (leave: boolean) => void }) {
  const node = useRef<HTMLDialogElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const dialog = node.current;
    dialog?.showModal();
    continueButton.current?.focus();
    return () => dialog?.close();
  }, []);

  return createPortal(
    <motion.dialog
      ref={node}
      aria-labelledby="session-exit-title"
      aria-describedby="session-exit-body"
      className="session-exit-dialog"
      initial={reduced ? false : { opacity: 0, y: 7, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18 }}
      onCancel={(event) => {
        event.preventDefault();
        resolve(false);
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <span className="session-exit-icon" aria-hidden="true">
        <ArrowLeft size={20} />
      </span>
      <h2 id="session-exit-title">풀이를 나갈까요?</h2>
      <p id="session-exit-body">
        {mode === 'exam'
          ? '답과 남은 시간을 저장해요. 시험은 제출되지 않아요.'
          : '지금까지 푼 답과 보고 있던 위치를 저장해요.'}
      </p>
      <footer>
        <button ref={continueButton} type="button" onClick={() => resolve(false)}>
          계속 풀기
        </button>
        <button type="button" className="primary" onClick={() => resolve(true)}>
          저장하고 나가기
        </button>
      </footer>
    </motion.dialog>,
    document.body
  );
}
