/* 휴대폰 해설이 열려 있는 동안 화면 안에 들어온 하단 이동 버튼의 공간을 비운다. */

import { useLayoutEffect, useState } from 'react';

export function usePagerClearance(enabled: boolean, dismiss?: () => void) {
  const [clearance, setClearance] = useState(0);
  useLayoutEffect(() => {
    if (!enabled) return;
    const pager = [...document.querySelectorAll<HTMLElement>('.pager, .compact-session-pager')].find(
      (element) => element.offsetHeight > 0
    );
    if (!pager) return;
    let frame = 0;
    let lastY = window.scrollY;
    const measure = () => {
      const rect = pager.getBoundingClientRect();
      const visual = window.visualViewport;
      const bottom = visual ? visual.offsetTop + visual.height : window.innerHeight;
      const visible = rect.top < bottom && rect.bottom > (visual?.offsetTop ?? 0);
      setClearance(visible ? Math.max(0, bottom - rect.top + 6) : 0);
      if (visible && window.scrollY > lastY && rect.bottom <= bottom + 2) dismiss?.();
      lastY = window.scrollY;
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(schedule);
    observer.observe(pager);
    window.addEventListener('scroll', schedule, { passive: true });
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('scroll', schedule);
    };
  }, [enabled, dismiss]);
  return enabled ? clearance : 0;
}
