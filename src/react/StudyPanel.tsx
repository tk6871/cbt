/* PC의 플로팅 창 배치와 포인터 이동을 처리한다. */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion } from 'motion/react';
import { MonitorUp, Pin, TimerOff, X, Minus } from 'lucide-react';

type Point = { x: number; y: number };

function dimensions() {
  return { width: document.documentElement.clientWidth, height: innerHeight };
}

function storedPlacement(name: string): { left?: number; top?: number; width?: number; height?: number } {
  try {
    return JSON.parse(localStorage.getItem('cbt-panel/' + name) || '{}') || {};
  } catch {
    return {};
  }
}

function initial(name: string, order: number): Point {
  const { width } = dimensions();
  const position = { x: width - 348 - order * 26, y: 124 + order * 44 };
  const { left, top } = storedPlacement(name);
  if (Number.isFinite(left) && Number.isFinite(top)) return { x: left!, y: top! };
  return position;
}

export function StudyPanel({
  name,
  title,
  chip,
  close,
  anchor,
  pinned,
  onPin,
  onStopAutoClose,
  onCompact,
  active,
  activate,
  order,
  children,
  compact,
}: {
  name: string;
  title: string;
  chip?: string;
  close: () => void;
  anchor?: string;
  pinned?: boolean;
  onPin?: () => void;
  onStopAutoClose?: () => void;
  onCompact?: () => void;
  active: boolean;
  activate: () => void;
  order: number;
  children: ReactNode;
  compact?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [folded, fold] = useState(false);
  const [dock, setDock] = useState<'left' | 'right' | 'bottom'>('right');
  const node = useRef<HTMLElement>(null);
  const explanation = name === 'explanation';
  const resizable = !anchor && ['calculator', 'notes', 'ai'].includes(name);
  const positioned = useRef(false);
  const drag = useRef<{ start: Point; origin: Point } | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const motionEnabled =
    !reduced &&
    document.documentElement.dataset.dynamicUi === 'on' &&
    document.documentElement.dataset.uiMotion === 'full';

  function fit(point: Point): Point {
    const { width, height } = dimensions();
    const panelWidth = node.current?.offsetWidth || 330;
    const panelHeight = node.current?.offsetHeight || 120;
    return {
      x: Math.max(8, Math.min(point.x, width - panelWidth - 8)),
      y: Math.max(8, Math.min(point.y, height - panelHeight - 8)),
    };
  }

  function move(point: Point) {
    const next = fit(point);
    x.set(next.x);
    y.set(next.y);
  }

  useLayoutEffect(() => {
    let frame = 0;
    function align() {
      if (drag.current) return;
      if (dimensions().width <= 820) {
        setDock('bottom');
        return;
      }
      if (explanation) {
        const target = document.getElementById(anchor || '')?.getBoundingClientRect();
        const side = target && target.left + target.width / 2 > dimensions().width / 2 ? 'right' : 'left';
        const gutter = target ? (side === 'left' ? target.left : dimensions().width - target.right) : 0;
        setDock(gutter < 260 ? 'bottom' : side);
        return;
      }
      if (positioned.current) {
        move({ x: x.get(), y: y.get() });
        return;
      }
      if (!anchor || pinned) {
        setDock('right');
        const point = initial(name, order);
        const panels = Array.from(
          document.querySelectorAll<HTMLElement>(
            '.study-glass-panel[data-placement]:not([data-placement="bottom"])'
          )
        );
        // Standard positions use adjacent slots while keeping restored drag positions.
        if (!Number.isFinite(storedPlacement(name).left) && node.current) {
          const w = node.current.offsetWidth + 12;
          const remaining = panels.filter((panel) => panel !== node.current);
          for (let i = 0; i < remaining.length; i++) {
            if (
              !remaining.some((other) => {
                const rect = other.getBoundingClientRect();
                return (
                  point.x < rect.right &&
                  point.x + w > rect.left &&
                  point.y + 56 > rect.top &&
                  point.y < rect.bottom
                );
              })
            )
              break;
            if (point.x - w >= 8) point.x -= w;
            else point.y += 56;
          }
        }
        move(point);
        return;
      }
      const card = document.getElementById(anchor);
      const { width } = dimensions();
      const target = card?.getBoundingClientRect();
      const grid = card?.closest('.question-columns,.book-sheet-columns')?.getBoundingClientRect() ?? target;
      // 카드와 남은 여백에 맞춰 표·도해를 담을 수 있는 옆 창 너비를 정한다.
      const gutter = grid ? Math.max(grid.left, width - grid.right) : 0;
      const panelWidth = Math.round(Math.min(460, (target?.width ?? 600) * 0.8, gutter - 20));
      if (!target || !grid || panelWidth < 240) {
        node.current?.style.removeProperty('--anchored-panel-width');
        setDock('bottom');
        return;
      }
      node.current?.style.setProperty('--anchored-panel-width', panelWidth + 'px');
      const fitsLeft = grid.left >= panelWidth + 18;
      const fitsRight = width - grid.right >= panelWidth + 18;
      const firstColumn = (target.left + target.right) / 2 < (grid.left + grid.right) / 2;
      const left = fitsLeft && (firstColumn || !fitsRight);
      setDock(left ? 'left' : 'right');
      move({
        x: left ? grid.left - panelWidth - 12 : grid.right + 12,
        y: target.top,
      });
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(align);
    }
    align();
    window.addEventListener('resize', schedule);
    if (anchor && !pinned) window.addEventListener('scroll', schedule, true);
    return () => {
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      cancelAnimationFrame(frame);
    };
  }, [anchor, name, order, pinned]);

  useLayoutEffect(() => {
    const panel = node.current;
    if (!resizable || !panel) return;
    const saved = storedPlacement(name);
    if (saved.width) panel.style.width = saved.width + 'px';
    if (saved.height) panel.style.height = saved.height + 'px';
    const observer = new ResizeObserver(() => {
      const width = Number.parseFloat(panel.style.width);
      const height = Number.parseFloat(panel.style.height);
      if (!Number.isFinite(width) || !Number.isFinite(height)) return;
      try {
        localStorage.setItem(
          'cbt-panel/' + name,
          JSON.stringify({ ...storedPlacement(name), width, height })
        );
        move({ x: x.get(), y: y.get() });
      } catch {
        // A restricted device can still resize the current pane.
      }
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [name, resizable]);

  function finishDrag() {
    if (!drag.current) return;
    drag.current = null;
    positioned.current = true;
    if (node.current) delete node.current.dataset.dragging;
    const rect = node.current?.getBoundingClientRect();
    if (!rect || explanation) return;
    const { width } = dimensions();
    if (rect.left < 32) move({ x: 8, y: y.get() });
    if (width - rect.right < 32) move({ x: width - rect.width - 8, y: y.get() });
    if (anchor) return;
    try {
      localStorage.setItem(
        'cbt-panel/' + name,
        JSON.stringify({ ...storedPlacement(name), left: x.get(), top: y.get() })
      );
    } catch {
      // 저장을 사용할 수 없어도 열린 창은 계속 움직일 수 있다.
    }
  }

  return (
    <motion.section
      ref={node}
      className="study-glass-panel"
      data-placement={dock}
      data-tool={name}
      data-explanation-anchor={explanation ? anchor : undefined}
      data-active={active}
      onFocusCapture={activate}
      onPointerDownCapture={activate}
      data-resizable={resizable || explanation}
      data-folded={folded}
      aria-label={title}
      style={explanation || dock === 'bottom' ? undefined : { x, y }}
      initial={!motionEnabled ? false : { opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={!motionEnabled ? undefined : { opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.16 }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          close();
        }
      }}
    >
      <header
        onPointerDown={(event) => {
          if ((!explanation && dock === 'bottom') || (event.target as HTMLElement).closest('button')) return;
          onStopAutoClose?.();
          if (node.current) node.current.dataset.dragging = 'true';
          drag.current = {
            start: { x: event.clientX, y: event.clientY },
            origin:
              explanation && node.current
                ? { x: node.current.offsetLeft, y: node.current.offsetTop }
                : { x: x.get(), y: y.get() },
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const { origin, start } = drag.current;
          const point = {
            x: origin.x + event.clientX - start.x,
            y: origin.y + event.clientY - start.y,
          };
          if (explanation && node.current) {
            node.current.dataset.userX = String(point.x);
            node.current.dataset.userY = String(point.y);
            node.current.dispatchEvent(new Event('explanation-move', { bubbles: true }));
          } else {
            move(point);
          }
        }}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        {!explanation && <strong>{title}</strong>}
        {chip && <small>{chip}</small>}
        {onStopAutoClose && (
          <button
            type="button"
            title="자동 닫힘 멈추기"
            aria-label="자동 닫힘 멈추기"
            onClick={onStopAutoClose}
          >
            <TimerOff size={15} />
          </button>
        )}
        {onPin && (
          <button
            type="button"
            title="해설 고정"
            aria-label={pinned ? '해설 고정 해제' : '해설 고정'}
            aria-pressed={pinned}
            onClick={onPin}
          >
            <Pin size={15} />
          </button>
        )}
        <button
          type="button"
          data-window-action="fold"
          aria-label={folded ? '펼치기' : '접기'}
          aria-expanded={!folded}
          onClick={() => {
            onStopAutoClose?.();
            fold(!folded);
          }}
        >
          {folded ? <MonitorUp size={15} /> : <Minus size={15} />}
        </button>
        <button type="button" data-window-action="close" aria-label={title + ' 닫기'} onClick={close}>
          <X size={15} />
        </button>
      </header>
      <div
        className="study-glass-body"
        hidden={folded}
        onPointerEnter={onStopAutoClose}
        onFocusCapture={onStopAutoClose}
        onPointerDown={onStopAutoClose}
        onScrollCapture={onStopAutoClose}
      >
        {dock === 'bottom' && compact ? compact : children}
        {dock === 'bottom' && onCompact && (
          <button type="button" onClick={onCompact}>
            축소
          </button>
        )}
      </div>
    </motion.section>
  );
}
