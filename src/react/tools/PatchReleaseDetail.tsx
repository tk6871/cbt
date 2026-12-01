/* 패치노트 상세의 변경 설명, 파일별 코드 예시와 버전 이동을 그린다. */

import { useEffect, useRef, type ReactNode } from 'react';
import type { PatchViewModel } from '../../cbt/studyController';
import type { PatchSource } from '../../cbt/types';
import { studyHref } from '../studyRoutes';

type PatchEntry = PatchViewModel['patchEntries'][number];
type OpenRelease = (release?: string) => void;
const repository = 'https://github.com/tk6871/cbt';

// Historical patch notes reuse some version numbers. The date keeps their links distinct.
export function patchReleaseKey(entry: PatchEntry): string {
  return entry.date ? `${entry.version}-${entry.date.replaceAll('.', '-')}` : entry.version;
}

export function PatchReleaseLink({
  release,
  onOpenRelease,
  children,
}: {
  release?: string;
  onOpenRelease: OpenRelease;
  children: ReactNode;
}) {
  return (
    <a
      href={studyHref('updates', release)}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpenRelease(release);
      }}
    >
      {children}
    </a>
  );
}

export function PatchChanges({ changes }: { changes: string[] }) {
  if (!changes.length) return null;
  return (
    <ul>
      {changes.map((change, index) => (
        <li key={`${index}-${change}`}>{change}</li>
      ))}
    </ul>
  );
}

export function PatchReleaseDetail({
  release,
  entries,
  onOpenRelease,
}: {
  release: string;
  entries: PatchEntry[];
  onOpenRelease: OpenRelease;
}) {
  const index = entries.findIndex((entry) => patchReleaseKey(entry) === release || entry.version === release);
  const entry = entries[index];
  const older = entries[index + 1];
  const newer = entries[index - 1];
  const heading = useRef<HTMLHeadingElement>(null);
  const versionSelect = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (document.activeElement !== versionSelect.current) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [release]);

  return (
    <section className="patch-release" aria-labelledby="patch-release-title">
      <nav className="patch-release-nav" aria-label="패치노트 탐색">
        <PatchReleaseLink onOpenRelease={onOpenRelease}>← 패치노트 목록</PatchReleaseLink>
        <label>
          버전 선택
          <select
            ref={versionSelect}
            value={entry ? patchReleaseKey(entry) : ''}
            onChange={(event) => onOpenRelease(event.target.value)}
          >
            {!entry && (
              <option value="" disabled>
                버전 선택
              </option>
            )}
            {entries.map((option) => (
              <option key={patchReleaseKey(option)} value={patchReleaseKey(option)}>
                {[`v${option.version}`, option.date, option.title].filter(Boolean).join(' · ')}
              </option>
            ))}
          </select>
        </label>
      </nav>
      <header className="patch-release-header" aria-live="polite">
        {entry && <p>{`v${entry.version}${entry.date ? ` · ${entry.date}` : ''}`}</p>}
        <h1 id="patch-release-title" ref={heading} tabIndex={-1}>
          {entry ? entry.title : '패치노트를 찾을 수 없습니다'}
        </h1>
        {entry?.summary && <p>{entry.summary}</p>}
      </header>
      {entry && (
        <>
          {entry.changes.length > 0 && (
            <section className="patch-release-panel" aria-labelledby="patch-release-changes">
              <h2 id="patch-release-changes">변경 사항</h2>
              <PatchChanges changes={entry.changes} />
            </section>
          )}
          <section className="patch-release-panel" aria-labelledby="patch-release-source">
            <h2 id="patch-release-source">수정한 파일과 코드</h2>
            {entry.source ? (
              <PatchCodeChanges source={entry.source} />
            ) : (
              <p>이 버전의 파일별 변경 기록은 아직 연결되지 않았습니다.</p>
            )}
          </section>
          <nav className="patch-release-neighbors" aria-label="인접 버전">
            {older && (
              <PatchReleaseLink release={patchReleaseKey(older)} onOpenRelease={onOpenRelease}>
                ← 이전 버전 <strong>v{older.version}</strong>
              </PatchReleaseLink>
            )}
            {newer && (
              <PatchReleaseLink release={patchReleaseKey(newer)} onOpenRelease={onOpenRelease}>
                다음 버전 <strong>v{newer.version}</strong> →
              </PatchReleaseLink>
            )}
          </nav>
        </>
      )}
    </section>
  );
}

function PatchCodeChanges({ source }: { source: PatchSource }) {
  const diff = source.base ? `compare/${source.base}...${source.commit}` : `commit/${source.commit}`;
  return (
    <>
      <p>
        <a href={`${repository}/${diff}`} target="_blank" rel="noopener noreferrer">
          GitHub에서 전체 변경 보기 ↗
        </a>
      </p>
      {source.archive && <p>이 버전이 처음 기록된 커밋에서 확인한 파일과 코드입니다.</p>}
      {source.files.map((file) => (
        <article key={file.path} className="patch-code-file">
          <h3>
            <a
              href={
                source.archive ? `${repository}/${diff}` : `${repository}/blob/${source.commit}/${file.path}`
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              <code>{file.path}</code>
            </a>
          </h3>
          {file.description && <p>{file.description}</p>}
          {(file.before || file.after) && (
            <div className="patch-code-comparison">
              {file.before && (
                <div>
                  <h4>변경 전</h4>
                  <pre>
                    <code>{file.before}</code>
                  </pre>
                </div>
              )}
              {file.after && (
                <div>
                  <h4>변경 후</h4>
                  <pre>
                    <code>{file.after}</code>
                  </pre>
                </div>
              )}
            </div>
          )}
        </article>
      ))}
    </>
  );
}
