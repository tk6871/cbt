/* 패치노트 목록과 현재 버전을 표시하고 상세 화면으로 이동한다. */

import { useState } from 'react';
import type { PatchViewModel } from '../../cbt/studyController';
import { problemImage } from '../../cbt/problemImages';
import { PatchReleaseDetail, PatchReleaseLink, PatchChanges, patchReleaseKey } from './PatchReleaseDetail';

export function renderPatchView(m: PatchViewModel) {
  const {
    activePatchRelease,
    androidApkUrl,
    checkForUpdate,
    currentVersion,
    openView,
    patchEntries,
    resumeSavedLearning,
    savedLearningSession,
    showAndroidApkPatchDownload,
    spaceName,
    updateChecking,
  } = m;

  const openRelease = (release?: string) => openView('updates', { patchRelease: release });

  if (activePatchRelease) {
    return (
      <PatchReleaseDetail release={activePatchRelease} entries={patchEntries} onOpenRelease={openRelease} />
    );
  }

  return (
    <>
      <section className="patch-heading">
        <div>
          <span>RELEASE NOTES</span>
          <h1>
            {spaceName}
            {' 패치노트'}
          </h1>
          <p>새 기능과 수정 내용을 버전별로 확인할 수 있습니다.</p>
        </div>
        <div className="patch-version-actions">
          <strong>
            {patchEntries[0] ? (
              <PatchReleaseLink release={patchReleaseKey(patchEntries[0])} onOpenRelease={openRelease}>
                v{currentVersion}
              </PatchReleaseLink>
            ) : (
              `v${currentVersion}`
            )}
          </strong>
          {savedLearningSession ? (
            <button type="button" onClick={resumeSavedLearning} className="resume-after-update">
              ▶ 저장한 문제 이어서 풀기
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              openView('showcase');
            }}
            className="feature-lab-entry"
          >
            ◉ 신기술 학습관 NEW
          </button>
          <button
            type="button"
            disabled={updateChecking}
            onClick={() => {
              checkForUpdate(true);
            }}
          >
            {updateChecking ? '확인 중…' : '최신 버전 확인'}
          </button>
        </div>
      </section>
      {showAndroidApkPatchDownload ? (
        <section aria-labelledby="patch-apk-download-title" className="patch-apk-download">
          <div aria-hidden="true" className="android-app-mark">
            <svg viewBox="0 0 48 48" role="img">
              <path d="M15 18h18a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V23a5 5 0 0 1 5-5Z" />
              <path d="m16 18-3-5m19 5 3-5M18 12h12a4 4 0 0 1 4 4v2H14v-2a4 4 0 0 1 4-4Z" />
              <circle cx="19" cy="15" r="1.3" />
              <circle cx="29" cy="15" r="1.3" />
            </svg>
          </div>
          <div>
            <span>ANDROID APP</span>
            <strong id="patch-apk-download-title">휴대폰·태블릿용 정식 APK</strong>
            <small>Android 7.0 이상 · 기존 앱에서 업데이트할 수 있습니다.</small>
          </div>
          <a
            href={problemImage(androidApkUrl)}
            target="_blank"
            rel="noopener"
            aria-label="Android 전용 CBT 정식 APK 받기"
          >
            {'정식 APK 받기 '}
            <b aria-hidden="true">↓</b>
          </a>
        </section>
      ) : null}
      <PatchTimeline entries={patchEntries} openRelease={openRelease} />
    </>
  );
}

function PatchTimeline({
  entries,
  openRelease,
}: {
  entries: PatchViewModel['patchEntries'];
  openRelease: (release?: string) => void;
}) {
  const [query, setQuery] = useState('');
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = entries.filter((entry) => {
    const searchable = [
      entry.version,
      'v' + entry.version,
      entry.date,
      entry.title,
      entry.summary,
      ...(entry.tags ?? []),
      ...(entry.changes ?? []),
      ...(entry.source?.files ?? []).flatMap(({ path, description }) => [path, description]),
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
  return (
    <>
      <label className="patch-search">
        <span>패치노트 검색</span>
        <input
          type="search"
          value={query}
          placeholder="버전, 변경 내용, 파일명"
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </label>
      {terms.length > 0 && (
        <p role="status">{shown.length ? `${shown.length}개 버전` : '검색 결과가 없습니다.'}</p>
      )}
      <div className="patch-timeline">
        {shown.map((entry) => {
          const release = patchReleaseKey(entry);
          return (
            <article key={release} className={entry === entries[0] ? 'latest' : undefined}>
              <div className="patch-version">
                <PatchReleaseLink release={release} onOpenRelease={openRelease}>
                  v{entry.version}
                </PatchReleaseLink>
                <small>{entry.date}</small>
              </div>
              <div>
                <header>
                  <h2>{entry.title}</h2>
                  {entry === entries[0] ? <b>최신</b> : null}
                </header>
                <p>{entry.summary}</p>
                <div className="patch-tags">
                  {(entry.tags || []).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <PatchChanges changes={entry.changes} />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
