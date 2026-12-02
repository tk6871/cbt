/* 독립 계산기를 풀이 도구에 넣고 부모 화면의 팔레트와 글꼴을 동기화한다. */
import { useEffect, useRef } from 'react';

export function CalculatorFrame({ scope }: { scope: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const root = document.documentElement;
    function sync() {
      const target = node?.contentDocument?.documentElement;
      if (!target) return;
      target.dataset.embedded = 'study';
      target.style.colorScheme = getComputedStyle(root).colorScheme;
      const style = getComputedStyle(root);
      for (const token of [
        '--app-font-family',
        '--surface',
        '--surface-2',
        '--text',
        '--muted',
        '--line',
        '--primary',
        '--primary-soft',
      ]) {
        target.style.setProperty(token, style.getPropertyValue(token));
      }
    }
    sync();
    node.addEventListener('load', sync);
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true });
    return () => {
      observer.disconnect();
      node.removeEventListener('load', sync);
    };
  }, []);
  return (
    <iframe
      ref={frame}
      src={'calculator.html?native=1&space=' + encodeURIComponent(scope)}
      title="공학용 계산기"
    />
  );
}
