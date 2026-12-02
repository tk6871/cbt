/* 탭·키보드로 선택한 문항을 우선하고, 실제로 스크롤하면 읽는 위치의 문항을 찾는다. */
import { useEffect, useRef } from 'react';

const cardSelector = '[data-react-view="question-card"]';

export function useReadingQuestion(enabled: boolean, onChange: (card: HTMLElement) => void) {
  const callback = useRef(onChange);
  callback.current = onChange;
  useEffect(() => {
    if (!enabled) return;
    let previous: HTMLElement | null = null;
    let frame = 0;
    let lastScrollY = window.scrollY;
    function follow(card: HTMLElement | null) {
      if (!card || card === previous) return;
      previous = card;
      callback.current(card);
    }
    function select(event: Event) {
      if (event.target instanceof Element) follow(event.target.closest<HTMLElement>(cardSelector));
    }
    function measure() {
      frame = 0;
      const header = document.querySelector('.session-topbar, .reader-toolbar');
      const top = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const height = window.visualViewport?.height ?? innerHeight;
      const line = top + Math.min(90, Math.max(0, height - top) * 0.2);
      const cards = document.querySelectorAll<HTMLElement>(cardSelector);
      let closest: HTMLElement | null = null;
      let nearest = Infinity;
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        if (r.bottom <= top || r.top >= height) continue;
        const distance = Math.max(r.top - line, line - r.bottom, 0);
        if (distance < nearest || (distance === nearest && card === previous)) {
          closest = card;
          nearest = distance;
        }
      }
      follow(closest);
    }
    function scroll(event: Event) {
      if (event.target instanceof Element && event.target.closest('[data-react-view="study-tools"], dialog'))
        return;
      if (window.scrollY === lastScrollY) return;
      lastScrollY = window.scrollY;
      if (!frame) frame = requestAnimationFrame(measure);
    }
    document.addEventListener('pointerdown', select, true);
    document.addEventListener('focusin', select);
    window.addEventListener('scroll', scroll, true);
    return () => {
      document.removeEventListener('pointerdown', select, true);
      document.removeEventListener('focusin', select);
      window.removeEventListener('scroll', scroll, true);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);
}
