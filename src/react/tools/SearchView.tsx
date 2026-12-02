/* 문제 검색과 즐겨찾기 화면에 같은 문항 미리보기를 표시한다. */

import type { SearchViewModel } from '../../cbt/studyController';
import type { QuestionItem } from '../../cbt/types';
import { finalNames } from '../../cbt/finalCourseBank';
import { finalSubjectForQuestion } from '../../cbt/finalSelection';
import { Star } from 'lucide-react';
import QuestionLibraryPreview from '../QuestionLibraryPreview';

function QuestionResults({
  model,
  items,
  showSchoolActions = false,
}: {
  model: SearchViewModel;
  items: QuestionItem[];
  showSchoolActions?: boolean;
}) {
  const {
    addSearchItemToSchool,
    beginSession,
    isJewelry,
    normalizedSchoolSubject,
    restoredImageTheme,
    schoolExamData,
    searchSetId,
  } = model;
  return (
    <div className="question-library search-library">
      {items.map((item) => (
        <article key={item.id}>
          <header>
            <span>
              {[
                item.round.shortQualification || item.round.qualification,
                item.round.year ? `${item.round.year}년` : '',
                normalizedSchoolSubject(item),
              ].filter(Boolean).join(' · ')}
            </span>
            <b>{item.question.number}번</b>
          </header>
          <QuestionLibraryPreview
            item={item}
            text={item.question.text || ''}
            imageTheme={restoredImageTheme}
          />
          <footer>
            <span>{item.question.sourcePage || item.round.session || item.round.title}</span>
            <button
              type="button"
              className="study-control"
              onClick={() => {
                const label = item.round.year ? `${item.round.year}년 ` : '';
                void beginSession('learn', label + item.question.number + '번', [item]);
              }}
            >
              문제 열기 →
            </button>
            {showSchoolActions && !isJewelry ? (
              <button
                type="button"
                onClick={() => {
                  addSearchItemToSchool(item);
                }}
              >
                {schoolExamData.questionSets
                  ?.find((set) => set.id === searchSetId)
                  ?.itemIds.includes(item.id)
                  ? '✓ 시험지에 담음'
                  : '+ 시험지에 담기'}
              </button>
            ) : null}
          </footer>
        </article>
      ))}
    </div>
  );
}

export function renderBookmarksView(model: SearchViewModel) {
  const {
    beginSession,
    bookmarkFinalsOnly,
    bookmarksLoading,
    bookmarkSubjectFilter,
    isJewelry,
    loadBookmarks,
    missingBookmarkCount,
    normalizedSchoolSubject,
    savedBookmarkItems,
  } = model;
  const scoped = savedBookmarkItems.flatMap((item) => {
    const subject = normalizedSchoolSubject(item);
    if (!bookmarkFinalsOnly) return [{ item, subject }];
    const finalSubject = finalSubjectForQuestion(item);
    if (finalSubject) return [{ item, subject: finalNames[finalSubject] }];
    return item.round.examKind === 'final' ? [{ item, subject }] : [];
  });
  const subjects = [...new Set(scoped.map((row) => row.subject))].sort((a, b) => a.localeCompare(b, 'ko'));
  const subject = subjects.includes(bookmarkSubjectFilter) ? bookmarkSubjectFilter : '';
  const visibleItems = scoped.filter((row) => !subject || row.subject === subject).map((row) => row.item);

  function showScope(finalsOnly: boolean) {
    if (bookmarkFinalsOnly === finalsOnly) return;
    model.bookmarkFinalsOnly = finalsOnly;
    model.bookmarkSubjectFilter = '';
  }

  return (
    <>
      <section className="search-command">
        <h1>즐겨찾기</h1>
        <section className="study-control-row bookmark-filters" aria-label="즐겨찾기 범위">
          {!isJewelry && (
            <div className="study-control-row" role="group" aria-label="문제 범위">
              <button
                type="button"
                className="study-control"
                aria-pressed={!bookmarkFinalsOnly}
                onClick={() => showScope(false)}
              >
                전체
              </button>
              <button
                type="button"
                className="study-control"
                aria-pressed={bookmarkFinalsOnly}
                onClick={() => showScope(true)}
              >
                기말고사
              </button>
            </div>
          )}
          <select
            aria-label="즐겨찾기 과목"
            className="study-control"
            value={subject}
            disabled={!subjects.length}
            onChange={(event) => {
              model.bookmarkSubjectFilter = event.currentTarget.value;
            }}
          >
            <option value="">전체 과목</option>
            {subjects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </section>
        <p role="status">
          {bookmarksLoading ? '저장한 문제를 불러오는 중입니다…' : `저장한 문제 ${visibleItems.length}개`}
        </p>
        {visibleItems.length > 0 && (
          <button
            type="button"
            className="study-control"
            disabled={bookmarksLoading}
            onClick={() => void beginSession('learn', '즐겨찾기 복습', visibleItems)}
          >
            즐겨찾기 풀기
          </button>
        )}
        {!bookmarksLoading && missingBookmarkCount > 0 && (
          <p>
            문제 {missingBookmarkCount}개를 불러오지 못했습니다.{' '}
            <button type="button" className="study-control" onClick={() => void loadBookmarks()}>
              다시 불러오기
            </button>
          </p>
        )}
      </section>
      {visibleItems.length > 0 && <QuestionResults model={model} items={visibleItems} />}
      {!bookmarksLoading && !missingBookmarkCount && !visibleItems.length && (
        <section className="empty-state">
          <span>
            <Star aria-hidden="true" />
          </span>
          <h2>
            {bookmarkFinalsOnly
              ? '즐겨찾기에 저장한 기말고사 문제가 없습니다'
              : '즐겨찾기에 저장한 문제가 없습니다'}
          </h2>
          <p>풀이 화면에서 별표를 눌러 문제를 저장할 수 있어요.</p>
        </section>
      )}
    </>
  );
}

export function renderSearchView(m: SearchViewModel) {
  const {
    bookmarkRoundFilter,
    bookmarkRounds,
    bookmarkedCatalogItems,
    catalogs,
    displayedSearchResults,
    isJewelry,
    newSearchSetTitle,
    openView,
    prepareSearchScope,
    requestSearch,
    schoolExamData,
    searchBookmarksOnly,
    searchCatalogKeys,
    searchError,
    searchLoading,
    searchQuery,
    searchReady,
    searchScope,
    searchScopeLabel,
    searchSetId,
    searchSubject,
    searchSubjects,
    searchTotal,
  } = m;

  return (
    <>
      <section className="search-command">
        <span>QUESTION FINDER</span>
        <h1>문제·보기·과목을 한 번에 검색</h1>
        <div>
          <b>⌕</b>
          <input
            value={searchQuery}
            onChange={(event) => {
              m.searchQuery = event.currentTarget.value;
              requestSearch();
            }}
            type="search"
            placeholder="예: 냉동사이클, 레이놀즈수, 안전밸브"
            autoFocus={true}
          />
          <small>
            {searchLoading
              ? '출처를 불러오는 중'
              : searchReady
                ? `${searchScopeLabel} 검색 준비 완료`
                : '문제 색인을 준비하는 중'}
          </small>
        </div>
        <section aria-label="통합 검색 범위" className="search-scope-controls">
          <label>
            검색 출처
            <select
              value={searchScope}
              onChange={(event) => {
                m.searchScope = event.currentTarget.value as typeof searchScope;
                prepareSearchScope();
              }}
            >
              <option value="current">현재 종목</option>
              {!isJewelry ? <option value="hvac">공조 + 한솔 공조</option> : null}
              <option value="selected">여러 종목 선택</option>
              <option value="all">전체 종목</option>
            </select>
          </label>
          <label>
            과목
            <select
              value={searchSubject}
              onChange={(event) => {
                m.searchSubject = event.currentTarget.value as typeof searchSubject;
                requestSearch();
              }}
            >
              <option value="all">모든 과목</option>
              {searchSubjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </label>
          {searchScope === 'selected' ? (
            <fieldset>
              <legend>함께 검색할 종목</legend>
              {catalogs
                .filter((c) => !c.isVirtual)
                .map((catalog) => (
                  <label key={catalog.key}>
                    <input
                      checked={searchCatalogKeys.includes(catalog.key)}
                      onChange={(event) => {
                        m.searchCatalogKeys = event.currentTarget.checked
                          ? [...searchCatalogKeys, catalog.key]
                          : searchCatalogKeys.filter((key) => key !== catalog.key);
                        prepareSearchScope();
                      }}
                      type="checkbox"
                      value={catalog.key}
                    />
                    {catalog.shortName || catalog.name}
                  </label>
                ))}
            </fieldset>
          ) : null}
          {searchScope === 'all' ? <p>전체 종목 자료를 처음 불러올 때는 시간이 걸릴 수 있습니다.</p> : null}
          {searchError ? (
            <p role="alert">
              {searchError}{' '}
              <button type="button" onClick={prepareSearchScope}>
                다시 불러오기
              </button>
            </p>
          ) : null}
        </section>
        {!isJewelry ? (
          <section aria-label="검색 문제를 담을 시험지" className="search-school-target">
            <label>
              문제를 담을 학교 시험지
              <select
                value={searchSetId}
                onChange={(event) => {
                  m.searchSetId = event.currentTarget.value as typeof searchSetId;
                }}
              >
                <option value="">새 시험지</option>
                {(schoolExamData.questionSets || []).map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.title}
                    {' · '}
                    {set.itemIds.length}
                    문제
                  </option>
                ))}
              </select>
            </label>
            {!searchSetId ? (
              <label>
                시험지 이름
                <input
                  value={newSearchSetTitle}
                  onChange={(event) => {
                    m.newSearchSetTitle = event.currentTarget.value;
                  }}
                  aria-label="새 학교 시험지 이름"
                />
              </label>
            ) : null}
            <button
              type="button"
              onClick={() => {
                openView('school');
              }}
            >
              학교 시험 준비로
            </button>
          </section>
        ) : null}
        <button
          type="button"
          aria-pressed={searchBookmarksOnly}
          onClick={() => {
            m.searchBookmarksOnly = !searchBookmarksOnly;
          }}
          className="study-control bookmark-search-toggle"
        >
          <Star size={15} aria-hidden="true" />
          {searchBookmarksOnly ? '즐겨찾기만 보는 중' : '즐겨찾기 문제만 보기'}
        </button>
        {searchBookmarksOnly ? (
          <label className="bookmark-round-filter">
            <span>즐겨찾기 회차</span>
            <select
              value={bookmarkRoundFilter}
              onChange={(event) => {
                m.bookmarkRoundFilter = event.currentTarget.value as typeof bookmarkRoundFilter;
              }}
            >
              <option value="all">
                {'전체 회차 · '}
                {bookmarkedCatalogItems.length}
                문제
              </option>
              {bookmarkRounds.map((round) => (
                <option key={round.id} value={round.id}>
                  {round.label}
                  {' · '}
                  {round.count}
                  문제
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </section>
      <div className="search-summary">
        {searchQuery.length < 2 && !searchBookmarksOnly ? (
          <span>두 글자 이상 입력하면 바로 검색됩니다.</span>
        ) : (
          <span>
            <strong>{displayedSearchResults.length}</strong>
            {'개의 '}
            {searchBookmarksOnly ? '즐겨찾기' : '검색'}
            {' 결과'}
            {!searchBookmarksOnly && searchTotal > displayedSearchResults.length ? (
              <>
                {' · 전체 '}
                {searchTotal.toLocaleString()}개 중 먼저 120개 표시
              </>
            ) : null}
          </span>
        )}
      </div>
      {displayedSearchResults.length ? (
        <QuestionResults model={m} items={displayedSearchResults} showSchoolActions />
      ) : searchBookmarksOnly ? (
        <section className="empty-state">
          <span>★</span>
          <h2>조건에 맞는 즐겨찾기 문제가 없습니다</h2>
          <p>문제의 별표를 눌러 저장하거나 검색어를 지워 보세요.</p>
        </section>
      ) : searchQuery.length >= 2 ? (
        <section className="empty-state">
          <span>⌕</span>
          <h2>일치하는 문제를 찾지 못했습니다</h2>
          <p>검색어를 짧게 줄이거나 다른 용어로 입력해 보세요.</p>
        </section>
      ) : null}
    </>
  );
}
