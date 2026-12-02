/* 열린 해설들을 함께 측정해 문제 열의 너비를 따르고, 가로로 겹치는 창은 세로로 나눈다. */
import { useLayoutEffect, type RefObject } from 'react';

const gap = 8;
const selector = '[data-explanation-anchor]';

function bounded(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

type Slot = {
  element: HTMLElement;
  left: number;
  right: number;
  preferredY: number;
  beside: boolean;
};

function positionPanels(root: HTMLElement) {
  const viewport = document.documentElement.clientWidth;
  const top = Math.max(gap, document.querySelector('.session-topbar')?.getBoundingClientRect().bottom ?? 0);
  const bottom = innerHeight - gap;
  const slots: Slot[] = [];
  const fallbackCard = document.querySelector('.question-columns .question-card, .book-sheet-question');
  for (const element of root.querySelectorAll<HTMLElement>(selector)) {
    const card = document.getElementById(element.dataset.explanationAnchor || '');
    const rect = (card ?? fallbackCard)?.getBoundingClientRect();
    if (!rect) continue;
    const colWidth = Math.min(rect.width, viewport - 2 * gap);
    element.style.setProperty('--column-width', colWidth + 'px');
    const width = element.offsetWidth;
    const leftColumn = card ? rect.left + rect.width / 2 <= viewport / 2 : element.dataset.column !== 'right';
    element.dataset.column = leftColumn ? 'left' : 'right';
    const outer = leftColumn ? rect.left - width - gap : rect.right + gap;
    const beside = outer >= gap && outer + width <= viewport - gap;
    const preferredX = beside ? outer : leftColumn ? rect.left : rect.right - width;
    const left = bounded(Number(element.dataset.userX ?? preferredX), gap, viewport - width - gap);
    const preferredY = Number(element.dataset.userY ?? (beside ? rect.top : rect.bottom));
    slots.push({ element, left, right: left + width, preferredY, beside });
  }

  // 여러 열에 걸쳐 수동 배치한 창도 같은 묶음으로 처리한다.
  const groups: Slot[][] = [];
  let rightEdge = -Infinity;
  for (const slot of slots.sort((a, b) => a.left - b.left)) {
    if (slot.left >= rightEdge) {
      groups.push([]);
      rightEdge = slot.right;
    } else {
      rightEdge = Math.max(rightEdge, slot.right);
    }
    groups[groups.length - 1].push(slot);
  }

  for (const group of groups) {
    const room = Math.max(1, bottom - top);
    const limit = Math.max(1, Math.floor((room - (group.length - 1) * gap) / group.length));
    const ordered = group.sort((a, b) => a.preferredY - b.preferredY);
    const heights = ordered.map(({ element }) => {
      element.style.setProperty('--slot-height', limit + 'px');
      return element.offsetHeight;
    });
    let tail = heights.reduce((total, h) => total + h, (heights.length - 1) * gap);
    let earliest = top;
    ordered.forEach((slot, index) => {
      const height = heights[index];
      const alignBottom = !slot.beside && slot.element.dataset.userY === undefined;
      const y = bounded(slot.preferredY - (alignBottom ? height : 0), earliest, bottom - tail);
      slot.element.style.left = slot.left + 'px';
      slot.element.style.top = y + 'px';
      earliest = y + height + gap;
      tail -= height + gap;
    });
  }
}

// 창의 접기·크기 조절·고정 해제와 카드/화면 크기 변경을 한 프레임에 반영한다.
export function useExplanationLayout(
  root: RefObject<HTMLDivElement | null>,
  anchors: string,
  enabled: boolean
) {
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || !enabled) return;
    let frame = 0;
    function layout() {
      frame = 0;
      if (host) positionPanels(host);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(layout);
    }
    const observer = new ResizeObserver(schedule);
    function observePanels() {
      observer.disconnect();
      observer.observe(document.documentElement);
      for (const panel of host!.querySelectorAll<HTMLElement>(selector)) {
        observer.observe(panel);
        const card = document.getElementById(panel.dataset.explanationAnchor || '');
        if (card) observer.observe(card);
      }
      schedule();
    }
    const children = new MutationObserver(observePanels);
    children.observe(host, { childList: true });
    observePanels();
    cancelAnimationFrame(frame);
    layout();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    host.addEventListener('explanation-move', schedule);
    return () => {
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      host.removeEventListener('explanation-move', schedule);
      observer.disconnect();
      children.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [root, anchors, enabled]);
}
