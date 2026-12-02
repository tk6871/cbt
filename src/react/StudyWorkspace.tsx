/* 문제와 함께 표시할 도구의 선택, 고정과 닫힘을 공유한다. */

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type FloatingTool = 'explanation' | 'report' | 'figure' | 'questions' | 'formula' | 'ai' | 'shortcuts';

export type FloatingEntry = {
  id: string;
  tool: FloatingTool;
  title: string;
  number?: number;
  anchor?: string;
  content: ReactNode;
  preview?: ReactNode;
};

type ExplanationPresentation = 'manual' | 'temporary';
export type OpenExplanation = FloatingEntry & {
  opened: number;
  pinned: boolean;
  expanded: boolean;
  autoCloseAt?: number;
};
const explanationPreviewDuration = 20_000;

type Workspace = {
  canResume: (id: string) => boolean;
  explanations: OpenExplanation[];
  tools: FloatingEntry[];
  show: (entry: FloatingEntry, presentation?: ExplanationPresentation) => void;
  close: (id: string) => void;
  refreshExplanation: (entry: FloatingEntry) => void;
  stopExplanationAutoClose: (id: string) => void;
  pin: (id: string) => void;
  expand: (id: string) => void;
  clear: () => void;
  dismissUnpinned: () => void;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export function useStudyWorkspace() {
  return useContext(WorkspaceContext);
}

export function StudyWorkspace({ children, sessionKey }: { children: ReactNode; sessionKey: string }) {
  const [explanations, setExplanations] = useState<OpenExplanation[]>([]);
  const opened = useRef(0);
  const seen = useRef(new Set<string>());
  const [tools, setTools] = useState<FloatingEntry[]>([]);

  // 다른 풀이로 이동하면 이전 문항의 신고와 해설이 새 화면에 남지 않는다.
  useEffect(() => {
    seen.current.clear();
    setExplanations([]);
    setTools([]);
  }, [sessionKey]);

  // 고정한 해설은 남기고 가장 가까운 만료 시간에 임시 해설만 정리한다.
  useEffect(() => {
    const deadline = Math.min(...explanations.map((entry) => entry.autoCloseAt ?? Infinity));
    if (!Number.isFinite(deadline)) return;
    const timeout = window.setTimeout(
      () => {
        setExplanations((entries) => entries.filter((entry) => (entry.autoCloseAt ?? Infinity) > Date.now()));
      },
      Math.max(0, deadline - Date.now())
    );
    return () => window.clearTimeout(timeout);
  }, [explanations]);

  const actions = useMemo(
    () => ({
      canResume: (id: string) => seen.current.has(id),
      show(entry: FloatingEntry, presentation?: ExplanationPresentation) {
        if (entry.tool === 'explanation') {
          seen.current.add(entry.id);
          const sequence = ++opened.current;
          const manual = presentation === 'manual';
          const autoCloseAt =
            presentation === 'temporary' ? Date.now() + explanationPreviewDuration : undefined;
          setExplanations((entries) => {
            const previous = entries.find((item) => item.id === entry.id);
            return [
              ...entries.filter((item) => item.id !== entry.id),
              {
                ...entry,
                opened: sequence,
                pinned: previous?.pinned ?? false,
                expanded: manual || Boolean(previous?.pinned),
                autoCloseAt: previous?.pinned ? undefined : autoCloseAt,
              },
            ];
          });
          return;
        }
        setTools((current) => [...current.filter((tool) => tool.tool !== entry.tool), entry]);
      },
      refreshExplanation(entry: FloatingEntry) {
        setExplanations((entries) =>
          entries.some((item) => item.id === entry.id)
            ? entries.map((item) =>
                item.id === entry.id ? { ...item, content: entry.content, preview: entry.preview } : item
              )
            : entries
        );
      },
      stopExplanationAutoClose(id: string) {
        setExplanations((entries) =>
          entries.map((item) => (item.id === id ? { ...item, autoCloseAt: undefined } : item))
        );
      },
      close(id: string) {
        seen.current.delete(id);
        setExplanations((entries) => entries.filter((item) => item.id !== id));
        setTools((current) => current.filter((tool) => tool.id !== id));
      },
      pin(id: string) {
        setExplanations((entries) =>
          entries.map((item) =>
            item.id === id ? { ...item, pinned: !item.pinned, expanded: true, autoCloseAt: undefined } : item
          )
        );
      },
      expand(id: string) {
        setExplanations((entries) =>
          entries.map((item) =>
            item.id === id ? { ...item, expanded: !item.expanded, autoCloseAt: undefined } : item
          )
        );
      },
      dismissUnpinned() {
        setExplanations((entries) => entries.filter((item) => item.pinned));
      },
      clear() {
        seen.current.clear();
        setExplanations([]);
        setTools([]);
      },
    }),
    []
  );

  const value = useMemo(() => ({ ...actions, explanations, tools }), [actions, explanations, tools]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
