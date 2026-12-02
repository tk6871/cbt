/* 정적 계산기와 React 문제 목록이 공유하는 결과 저장 인터페이스. */
export {};
declare global {
  interface Window {
    CBTCalculatorAnswers: {
      add(space: string, answer: string): void;
      read(space: string): string[];
      clear(space: string): void;
      changed(space: string, key: string | null): boolean;
    };
  }
}
