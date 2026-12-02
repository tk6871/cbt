/* PC 창과 모바일 하단 도구 탭을 같은 학습 도구의 상태로 표시한다. */

import './study-workspace.css';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronsDownUp, ChevronsUpDown, Minus, Pin, TimerOff, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { PanelProps } from './studyModels';
import { useReadingQuestion } from './session/useReadingQuestion';
import { usePagerClearance } from './session/usePagerClearance';
import { useExplanationLayout } from './session/useExplanationLayout';
import { CalculatorFrame } from './CalculatorFrame';
import { StudyPanel } from './StudyPanel';
import { useStudyWorkspace, type OpenExplanation } from './StudyWorkspace';

function Memo({ scope }: { scope: string }) {
  const key = 'cbt-workspace-notes/' + scope;
  const [memo, setMemo] = useState(() => localStorage.getItem(key) || '');
  return (
    <textarea
      aria-label="풀이 메모"
      placeholder="메모"
      value={memo}
      onChange={(event) => {
        setMemo(event.target.value);
        localStorage.setItem(key, event.target.value);
      }}
    />
  );
}

type Panel = {
  id: string;
  kind: string;
  explanation?: OpenExplanation;
  title: string;
  chip?: string;
  anchor?: string;
  content: ReactNode;
  close: () => void;
};

type ToolPanelProps = Omit<PanelProps, 'solution'> & {
  ai: { content: ReactNode; close: () => void } | null;
};

export function ToolPanels({ calculator, notes, scope, close, ai }: ToolPanelProps) {
  const workspace = useStudyWorkspace();
  const reduced = useReducedMotion();
  const motionEnabled =
    !reduced &&
    document.documentElement.dataset.dynamicUi === 'on' &&
    document.documentElement.dataset.uiMotion === 'full';
  const [viewport, setViewport] = useState(() => ({ width: innerWidth, height: innerHeight }));
  // 고정한 창의 제목줄조차 다 들어갈 수 없으면 같은 도구 탭에서 전환한다.
  const mobile = viewport.width <= 820 || (workspace?.explanations.length ?? 0) * 60 > viewport.height - 160;
  const host = useRef<HTMLDivElement>(null);
  const anchors = workspace?.explanations.map((entry) => entry.anchor).join('|') ?? '';
  useExplanationLayout(host, anchors, !mobile && Boolean(anchors));
  const [selected, select] = useState('');
  const [readingAnchor, setReadingAnchor] = useState('');
  const lastOpened = useRef(0);
  const [folded, fold] = useState(false);
  const latestExplanation = workspace?.explanations.at(-1);
  const latestTool = workspace?.tools.at(-1)?.id;

  useEffect(() => {
    const change = () => setViewport({ width: innerWidth, height: innerHeight });
    window.addEventListener('resize', change);
    return () => window.removeEventListener('resize', change);
  }, []);

  useEffect(() => {
    // 자동 만료로 이전 탭이 목록 끝에 와도 현재 읽는 문항을 바꾸지 않는다.
    if (!latestExplanation) lastOpened.current = 0;
    if (latestExplanation && latestExplanation.opened > lastOpened.current) {
      lastOpened.current = latestExplanation.opened;
      setReadingAnchor(latestExplanation.anchor ?? '');
      select(latestExplanation.id);
      fold(false);
    }
  }, [latestExplanation]);

  useEffect(() => {
    if (latestTool) {
      select(latestTool);
      fold(false);
    }
  }, [latestTool]);

  useEffect(() => {
    if (calculator) {
      select('calculator');
      fold(false);
    }
  }, [calculator]);

  useEffect(() => {
    if (notes) {
      select('notes');
      fold(false);
    }
  }, [notes]);

  useEffect(() => {
    if (ai) {
      select('ai');
      fold(false);
    }
  }, [Boolean(ai)]);

  const tools: Panel[] = [];
  for (const explanation of workspace?.explanations ?? []) {
    tools.push({
      id: explanation.id,
      explanation,
      kind: 'explanation',
      title: '해설',
      chip: `${explanation.number}번`,
      anchor: explanation.anchor,
      content: explanation.content,
      close: () => workspace?.close(explanation.id),
    });
  }
  if (calculator) {
    tools.push({
      id: 'calculator',
      kind: 'calculator',
      title: '계산기',
      content: <CalculatorFrame scope={scope} />,
      close: () => close('calculator'),
    });
  }
  if (notes) {
    tools.push({
      id: 'notes',
      kind: 'notes',
      title: '풀이 메모',
      content: <Memo key={scope} scope={scope} />,
      close: () => close('notes'),
    });
  }
  if (ai) {
    tools.push({ id: 'ai', kind: 'ai', title: 'AI 질문', ...ai });
  }
  if (workspace) {
    tools.push(
      ...workspace.tools.map((entry) => ({
        id: entry.id,
        kind: entry.tool,
        title: entry.title,
        chip: entry.number ? `${entry.number}번` : undefined,
        anchor: entry.anchor,
        content: entry.content,
        close: () => workspace.close(entry.id),
      }))
    );
  }

  const active = tools.find((tool) => tool.id === selected) || tools.at(-1);
  const activeExplanation = active?.explanation;
  useReadingQuestion(mobile, (card) => {
    if (active && !active.explanation) return;
    setReadingAnchor(card.id);
    const match = tools.find((tool) => tool.explanation && tool.anchor === card.id);
    if (match) {
      select(match.id);
    } else {
      card.dispatchEvent(new Event('study-resume-explanation'));
    }
  });
  const visible =
    !activeExplanation || !readingAnchor || active?.anchor === readingAnchor || activeExplanation.pinned;
  const pagerSpace = usePagerClearance(mobile && Boolean(activeExplanation), workspace?.dismissUnpinned);
  const stopAutoClose =
    activeExplanation?.autoCloseAt === undefined
      ? undefined
      : () => workspace?.stopExplanationAutoClose(activeExplanation.id);
  useEffect(() => {
    if (!active || (mobile && !visible)) return;
    function closeActive(event: KeyboardEvent) {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      active?.close();
    }
    window.addEventListener('keydown', closeActive, true);
    return () => window.removeEventListener('keydown', closeActive, true);
  }, [active, mobile, visible]);

  return createPortal(
    <div ref={host} data-react-view="study-tools">
      <AnimatePresence initial={false}>
        {mobile
          ? active &&
            visible && (
              <motion.section
                key="mobile-tools"
                className="study-glass-panel"
                data-placement="bottom"
                data-tool={active.kind}
                data-expanded={Boolean(activeExplanation && activeExplanation.expanded)}
                style={
                  pagerSpace
                    ? { bottom: pagerSpace, maxHeight: `min(65dvh, calc(100dvh - ${pagerSpace + 16}px))` }
                    : undefined
                }
                aria-label={active.title}
                initial={!motionEnabled ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={!motionEnabled ? undefined : { opacity: 0, y: 10 }}
                transition={{ duration: 0.18 }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    active.close();
                  }
                }}
              >
                <header>
                  {!activeExplanation && <strong>{active.title}</strong>}
                  {active.chip && <small>{active.chip}</small>}
                  {activeExplanation && !folded && (
                    <button
                      type="button"
                      aria-label={activeExplanation.expanded ? '축소' : '펼치기'}
                      title={activeExplanation.expanded ? '축소' : '펼치기'}
                      aria-expanded={activeExplanation.expanded}
                      onClick={() => workspace?.expand(activeExplanation.id)}
                    >
                      {activeExplanation.expanded ? (
                        <ChevronsDownUp size={15} />
                      ) : (
                        <ChevronsUpDown size={15} />
                      )}
                    </button>
                  )}
                  {activeExplanation && stopAutoClose && (
                    <button
                      type="button"
                      title="자동 닫힘 멈추기"
                      aria-label="자동 닫힘 멈추기"
                      onClick={stopAutoClose}
                    >
                      <TimerOff size={14} />
                    </button>
                  )}
                  {activeExplanation && (
                    <button
                      type="button"
                      aria-label={activeExplanation.pinned ? '해설 고정 해제' : '해설 고정'}
                      aria-pressed={activeExplanation.pinned}
                      onClick={() => workspace?.pin(activeExplanation.id)}
                    >
                      <Pin size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    data-window-action="fold"
                    aria-label={folded ? '펼치기' : '접기'}
                    aria-expanded={!folded}
                    onClick={() => {
                      if (activeExplanation) stopAutoClose?.();
                      fold(!folded);
                    }}
                  >
                    {folded ? '+' : <Minus size={15} />}
                  </button>
                  <button
                    type="button"
                    data-window-action="close"
                    aria-label={active.title + ' 닫기'}
                    onClick={active.close}
                  >
                    <X size={15} />
                  </button>
                </header>
                <div
                  className="study-glass-body"
                  hidden={folded}
                  onFocusCapture={activeExplanation ? stopAutoClose : undefined}
                  onPointerDown={activeExplanation ? stopAutoClose : undefined}
                  onScrollCapture={activeExplanation ? stopAutoClose : undefined}
                >
                  {tools.length > 1 && (
                    <div className="study-glass-tabs" aria-label="풀이 도구">
                      {tools.map((tool) => (
                        <button
                          type="button"
                          key={tool.id}
                          aria-label={tool.explanation ? tool.chip + ' 해설' : tool.title}
                          aria-pressed={active.id === tool.id}
                          onClick={() => {
                            if (tool.anchor) setReadingAnchor(tool.anchor);
                            select(tool.id);
                          }}
                        >
                          {tool.explanation ? tool.chip : tool.title}
                        </button>
                      ))}
                    </div>
                  )}
                  {activeExplanation ? (
                    <motion.div
                      key={active.id}
                      initial={motionEnabled ? { opacity: 0 } : false}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.16 }}
                    >
                      {activeExplanation.expanded ? (
                        active.content
                      ) : (
                        <div className="study-glass-preview">{activeExplanation.preview}</div>
                      )}
                    </motion.div>
                  ) : (
                    active.content
                  )}
                </div>
              </motion.section>
            )
          : tools.map((tool, order) => (
              <StudyPanel
                key={tool.id}
                name={tool.kind}
                active={active?.id === tool.id}
                activate={() => select(tool.id)}
                title={tool.title}
                chip={tool.chip}
                anchor={tool.anchor}
                order={order}
                close={tool.close}
                pinned={tool.explanation?.pinned}
                compact={
                  tool.explanation && !tool.explanation.expanded ? (
                    <>
                      {tool.explanation.preview && (
                        <div className="study-glass-preview">{tool.explanation.preview}</div>
                      )}
                      <button type="button" onClick={() => workspace?.expand(tool.id)}>
                        펼치기
                      </button>
                    </>
                  ) : undefined
                }
                onCompact={tool.explanation?.expanded ? () => workspace?.expand(tool.id) : undefined}
                onPin={tool.explanation ? () => workspace?.pin(tool.id) : undefined}
                onStopAutoClose={
                  tool.explanation?.autoCloseAt
                    ? () => workspace?.stopExplanationAutoClose(tool.id)
                    : undefined
                }
              >
                {tool.content}
              </StudyPanel>
            ))}
      </AnimatePresence>
    </div>,
    document.body
  );
}
