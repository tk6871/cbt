/* 문제와 함께 표시할 도구의 선택, 고정과 닫힘을 공유한다. */

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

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
type OpenExplanation = FloatingEntry & { pinned: boolean; expanded: boolean; autoCloseAt?: number };
const explanationPreviewDuration = 20_000;

type Workspace = {
  explanation: OpenExplanation | null;
  tools: FloatingEntry[];
  show: (entry: FloatingEntry, presentation?: ExplanationPresentation) => void;
  close: (id: string) => void;
  refreshExplanation: (entry: FloatingEntry) => void;
  stopExplanationAutoClose: () => void;
  pin: () => void;
  expand: () => void;
  clear: () => void;
  dismissUnpinned: () => void;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export function useStudyWorkspace() {
  return useContext(WorkspaceContext);
}

export function StudyWorkspace({ children, sessionKey }: { children: ReactNode; sessionKey: string }) {
  const [explanation, setExplanation] = useState<OpenExplanation | null>(null);
  const [tools, setTools] = useState<FloatingEntry[]>([]);

  // 다른 풀이로 이동하면 이전 문항의 신고와 해설이 새 화면에 남지 않는다.
  useEffect(() => {
    setExplanation(null);
    setTools([]);
  }, [sessionKey]);

  const autoCloseAt = explanation?.autoCloseAt;
  const explanationId = explanation?.id;
  useEffect(() => {
    if (autoCloseAt === undefined) return;
    // 해설 창만 닫는다. 문항 높이나 스크롤을 보정할 필요가 없다.
    const timeout = window.setTimeout(() => {
      setExplanation((current) => {
        return current?.id === explanationId && current?.autoCloseAt === autoCloseAt ? null : current;
      });
    }, Math.max(0, autoCloseAt - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [explanationId, autoCloseAt]);

  const actions = useMemo(
    () => ({
      show(entry: FloatingEntry, presentation?: ExplanationPresentation) {
        if (entry.tool === 'explanation') {
          const manual = presentation === 'manual';
          const autoCloseAt =
            presentation === 'temporary' ? Date.now() + explanationPreviewDuration : undefined;
          setExplanation((current) => {
            if (current?.pinned && !manual) return current;
            return {
              ...entry,
              pinned: current?.id === entry.id && current.pinned,
              expanded: manual,
              autoCloseAt,
            };
          });
          return;
        }
        setTools((current) => [...current.filter((tool) => tool.tool !== entry.tool), entry]);
      },
      refreshExplanation(entry: FloatingEntry) {
        setExplanation((current) =>
          current?.id === entry.id ? { ...current, content: entry.content, preview: entry.preview } : current
        );
      },
      stopExplanationAutoClose() {
        setExplanation((current) => {
          return current?.autoCloseAt === undefined ? current : { ...current, autoCloseAt: undefined };
        });
      },
      close(id: string) {
        setExplanation((current) => (current?.id === id ? null : current));
        setTools((current) => current.filter((tool) => tool.id !== id));
      },
      pin() {
        setExplanation(
          (current) => current && { ...current, pinned: !current.pinned, expanded: true, autoCloseAt: undefined }
        );
      },
      expand() {
        setExplanation((current) => current && { ...current, expanded: !current.expanded, autoCloseAt: undefined });
      },
      dismissUnpinned() {
        setExplanation((current) => (current?.pinned ? current : null));
      },
      clear() {
        setExplanation(null);
        setTools([]);
      },
    }),
    []
  );

  const value = useMemo(() => ({ ...actions, explanation, tools }), [actions, explanation, tools]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
