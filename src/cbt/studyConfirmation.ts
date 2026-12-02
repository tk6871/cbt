/* 동기식 브라우저 확인창을 대신해 현재 화면의 모달에서 사용자 선택을 기다린다. */
export type StudyConfirmation = {
  message: string;
  accept: string;
  resolve: (accepted: boolean) => void;
};
export function confirmStudyAction(message: string, accept = '확인'): Promise<boolean> {
  return new Promise((resolve) => {
    const request = new CustomEvent<StudyConfirmation>('cbt-study-confirm', {
      cancelable: true,
      detail: { message, accept, resolve },
    });
    // 창을 표시할 화면이 이미 사라졌으면 변경을 취소한다.
    if (window.dispatchEvent(request)) resolve(false);
  });
}
