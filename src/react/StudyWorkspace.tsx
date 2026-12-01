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

type OpenExplanation = FloatingEntry & { pinned: boolean; expanded: boolean };

type Workspace = {
  explanation: OpenExplanation | null;
  tools: FloatingEntry[];
  show: (entry: FloatingEntry, manual?: boolean) => void;
  close: (id: string) => void;
  refreshExplanation: (entry: FloatingEntry) => void;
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

  const actions = useMemo(
    () => ({
      show(entry: FloatingEntry, manual = false) {
        if (entry.tool === 'explanation') {
          setExplanation((current) => {
            if (current?.pinned && !manual) return current;
            return {
              ...entry,
              pinned: current?.id === entry.id && current.pinned,
              expanded: manual,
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
      close(id: string) {
        setExplanation((current) => (current?.id === id ? null : current));
        setTools((current) => current.filter((tool) => tool.id !== id));
      },
      pin() {
        setExplanation((current) => current && { ...current, pinned: !current.pinned, expanded: true });
      },
      expand() {
        setExplanation((current) => current && { ...current, expanded: !current.expanded });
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
