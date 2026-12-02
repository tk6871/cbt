/* 문제 카드의 지문, 보기, 도구와 채점 후 해설을 그린다. */

import { assetReading } from '../../cbt/printedStudy';
import { removeExamProvider } from '../../cbt/examDisplayText';
import { SourceImageStage } from '../reader/SourceImageStage';
import { questionSubject, subjectLabel } from '../../cbt/printedSubject';
import {
  Check,
  Flag,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pin,
  Sparkles,
  Star,
  Text,
} from 'lucide-react';
import { clsx as normalizeClass } from 'clsx';
import { problemImage, problemImageHtml } from '../../cbt/problemImages';
import { createPortal } from 'react-dom';
import { AnswerChoices } from '../AnswerChoices';
import { PrintedChoices } from '../reader/PrintedChoices';
import type { QuestionCardViewModel } from './QuestionCard';
import { questionExplanation } from './QuestionExplanation';
import { QuestionIssuePanel } from './QuestionIssuePanel';
import type { useStudyWorkspace } from '../StudyWorkspace';
import { retryPrintedStudy } from './usePrintedStudy';
import { StudyImage, StudyImageButton, StudyImageDialog } from '../StudyImageDialog';

// 풀이·교재 카드의 화면을 그린다. 표시할 원문과 사용자 동작은 QuestionCard에서 준비한다.
export function renderQuestionCardView(
  m: QuestionCardViewModel,
  workspace: ReturnType<typeof useStudyWorkspace>
) {
  const {
    active,
    answerLayout,
    bookmarked,
    calculateAnswerHighlights,
    canReadQuestion,
    circles,
    combatDenseChoices,
    combatUltraShortChoices,
    compactSolveLayout,
    compactTextChoices,
    compactVisualChoices,
    confidence,
    correctSelected,
    displayNumber,
    displayedChoices,
    displayedQuestionMarkup,
    experimentalFeatures,
    fieldReportQuestion,
    hansolQuestion,
    hasReadableChoices,
    hotspotIndicator,
    imageAnswerMode,
    imageOptions,
    imageZoomOpen,
    issueReportSubmitted,
    item,
    kept,
    mistakeReason,
    mode,
    presentation,
    primaryImage,
    reactChoices,
    restoredImageClass,
    restoredQuestion,
    selected,
    selectedAnswerState,
    selectedAreaHighlightStyles,
    selectedMarkerStyle,
    sendIssueReport,
    showQuestionIdentity,
    solveLayout,
    sourceImageOverride,
    sourceTranscription,
    speechSpeaking,
    studyNote,
    subjectStart,
    toggleQuestionSpeech,
    transcribedQuestion,
    transcriptionPending,
    twoColumnTextChoices,
    unifiedHotspots,
    verifiedHotspots,
  } = m;
  const { printAvailable, printText, sourcePhoto } = m;
  const questionPage = removeExamProvider(item.question.sourcePage);
  const pageLabel = questionPage.match(/\d+(?:-\d+)?쪽/)?.[0];
  const showingText = Boolean(printText || transcribedQuestion || (m.hasPartReading && m.showAssetReadings));
  const canSwitch = Boolean(
    (m.hasPartReading || printAvailable || sourceTranscription?.question) && (sourcePhoto || m.hasPartReading)
  );
  const sourceLabel = showingText ? '이미지로 보기' : '텍스트로 보기';
  const SourceIcon = showingText ? ImageIcon : Text;
  const FocusIcon = m.readingSize === 1 ? Minimize2 : Maximize2;
  const switchSource = canSwitch && (
    <button
      type="button"
      aria-label={sourceLabel}
      title={sourceLabel}
      onClick={() => m.setSourceImageOverride(!sourceImageOverride)}
    >
      <SourceIcon className="compact-tool-icon" size={16} aria-hidden="true" />
      <span className="tool-label">{sourceLabel}</span>
    </button>
  );
  const reportOpen = workspace?.tools.some((entry) => entry.id === 'report:' + item.id);
  function openReport() {
    workspace?.show({
      id: 'report:' + item.id,
      tool: 'report',
      title: '이상 신고',
      number: displayNumber || item.question.number,
      anchor: m.anchorId,
      content: (
        <QuestionIssuePanel submit={sendIssueReport} onSent={() => workspace.close('report:' + item.id)} />
      ),
    });
  }
  const focusStudy = m.readingSize === 1 && mode === 'learn' && !!m.onReadingFocus;
  const veiled = focusStudy && m.veil;
  const firstChoiceTop = imageOptions.length
    ? Math.min(...imageOptions.map((hit) => parseFloat(String(hit.style.top))))
    : NaN;
  const canVeil = !primaryImage || Number.isFinite(firstChoiceTop);
  return (
    <>
      <article
        id={m.anchorId}
        data-react-view="question-card"
        data-deferred-original={printText?.deferredOriginal || undefined}
        onPointerDown={() => {
          m.onActivate?.();
        }}
        onFocus={() => {
          m.onActivate?.();
        }}
        className={normalizeClass([
          'question-card',
          {
            'image-primary': primaryImage,
            'energy-midterm-pdf-card': !!item.question.midtermPdfSources?.length,
            'compact-solve-card': compactSolveLayout,
            'combat-solve-card': solveLayout === 'combat',
            'keyboard-active': active,
            'book-question-card': presentation === 'book',
          },
        ])}
      >
        {subjectStart && presentation !== 'book' ? (
          <div className="subject-divider" role="heading" aria-level={2}>
            <span>{questionSubject(item).ordinal ? questionSubject(item).ordinal + '과목' : '과목'}</span>
            <strong>{questionSubject(item).name}</strong>
          </div>
        ) : null}
        {presentation !== 'book' ? (
          <header className="question-head">
            {showQuestionIdentity ? (
              <div className="question-current-identity">
                <span>현재 문제</span>
                <strong>{displayNumber}번</strong>
              </div>
            ) : (
              <span aria-hidden="true" className="question-head-spacer" />
            )}
            {item.round.kind !== 'school-midterm' &&
            displayNumber &&
            displayNumber !== item.question.number ? (
              <span className="source-chip">
                {'원문 '}
                {item.question.number}번
              </span>
            ) : null}
            {!subjectStart ? (
              <span className="source-chip subject-source-chip">{subjectLabel(questionSubject(item))}</span>
            ) : null}
            {item.question.answerRate ? (
              <span className="answer-rate">
                {'정답률 '}
                {item.question.answerRate}%
              </span>
            ) : null}
            {fieldReportQuestion ? (
              <span className="source-chip field-report-source-chip">비공식 제보 재구성</span>
            ) : restoredQuestion ? (
              <span className="source-chip">
                CBT 복원문제
                {primaryImage ? ' · 원문 이미지' : ''}
              </span>
            ) : null}
            {item.question.targetMapping ? (
              <span className="source-chip target-source-chip">
                {item.question.targetRelevance === 'core' ? '직접 연계' : '유사 보강'}
                {' · '}
                {item.question.sourceQualification}
              </span>
            ) : null}
            {item.round.kind === 'school-midterm' && questionPage ? (
              <span className="source-chip school-source-chip">{questionPage}</span>
            ) : null}
            {item.question.midtermOccurrences?.length ? (
              <details className="source-chip school-source-chip energy-occurrences">
                <summary>
                  {'나왔던 회차 '}
                  {item.question.midtermOccurrences.length}개
                </summary>
                {item.question.midtermLatestSource ? (
                  <span>
                    {'최신 출제: '}
                    {item.question.midtermLatestSource}
                    {' · '}
                  </span>
                ) : null}
                <span>{item.question.midtermOccurrences.join(' · ')}</span>
              </details>
            ) : null}
            <span className="question-utilities">
              {pageLabel && <small className="question-source-page">{pageLabel}</small>}
              {switchSource}
              {mode === 'learn' ? (
                <button
                  type="button"
                  onClick={() => {
                    m.onAskAi?.();
                  }}
                  aria-label="AI 질문"
                  title="AI 질문"
                  className="ai-question-button"
                >
                  <span className="utility-face">
                    <Sparkles size={15} aria-hidden="true" />
                    <span className="tool-label">AI 질문</span>
                  </span>
                </button>
              ) : null}
              {m.onReadingFocus && m.readingSize && (
                <button
                  type="button"
                  className="reading-focus"
                  aria-label={
                    m.readingSize === 1 ? '문제 목록으로 돌아가기' : `${displayNumber}번 한 문제로 크게 보기`
                  }
                  onClick={m.onReadingFocus}
                >
                  <FocusIcon className="compact-tool-icon" size={16} aria-hidden="true" />
                  <span className="tool-label">{m.readingSize === 1 ? '목록 보기' : '집중 보기'}</span>
                </button>
              )}
              <button
                type="button"
                aria-label={bookmarked ? '북마크 제거' : '북마크 추가'}
                aria-pressed={bookmarked}
                onClick={() => {
                  m.onToggleBookmark?.();
                }}
                className={normalizeClass(['bookmark-button', { active: bookmarked }])}
              >
                <span className="utility-face">
                  <Star size={15} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
                </span>
              </button>
              <button
                type="button"
                aria-label={kept ? '킵 해제' : '킵'}
                data-tooltip={kept ? '킵 해제' : '킵'}
                aria-pressed={kept}
                onClick={() => {
                  m.onToggleKeep?.();
                }}
                className={normalizeClass(['keep-button', { active: kept }])}
              >
                <span className="utility-face">
                  <Pin size={15} fill={kept ? 'currentColor' : 'none'} aria-hidden="true" />
                </span>
              </button>
              <button
                type="button"
                aria-expanded={reportOpen}
                aria-label={issueReportSubmitted ? '이상 신고 접수됨' : '이상 신고'}
                data-tooltip={issueReportSubmitted ? '접수됨' : '이상 신고'}
                onClick={openReport}
                className={normalizeClass([
                  'question-issue-button',
                  { active: reportOpen, submitted: issueReportSubmitted },
                ])}
              >
                <span className="utility-face">
                  {issueReportSubmitted ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Flag size={15} aria-hidden="true" />
                  )}
                </span>
              </button>
            </span>
          </header>
        ) : null}
        {(item.id === 'hvac-hansol-2024-2:39' || item.id.endsWith('::hvac-hansol-2024-2:39')) && (
          <p className="reader-page-note" aria-label="문제 조건 정정">
            <strong>정압비열 0.93 kJ/(kg·K)</strong>를 사용하세요. 원문에는 0.221로 인쇄되어 있습니다.
          </p>
        )}
        {focusStudy && (
          <details className="focus-reading-tools">
            <summary>집중 읽기 도구</summary>
            <div>
              {canVeil && (
                <button type="button" aria-pressed={veiled} onClick={() => m.setVeil(!veiled)}>
                  {veiled ? '보기 다시 표시' : '보기 가리기'}
                </button>
              )}
              <button type="button" aria-pressed={m.ruler} onClick={() => m.setRuler(!m.ruler)}>
                읽기 자
              </button>
              {m.ruler && (
                <label>
                  줄 위치{' '}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={m.rulerAt}
                    onChange={(e) => m.setRulerAt(Number(e.target.value))}
                  />
                </label>
              )}
            </div>
          </details>
        )}
        {(printText?.partial || (transcribedQuestion && sourceTranscription?.status !== 'reviewed')) && (
          <small className="question-partial-reading">부분 판독</small>
        )}
        <div className={normalizeClass(['question-content', { 'source-image-content': primaryImage }])}>
          {focusStudy && m.ruler && (
            <i className="focus-reading-rule" aria-hidden="true" style={{ top: m.rulerAt + '%' }} />
          )}
          {m.printedStudyFailed && sourcePhoto && !printAvailable && (
            <button className="study-image-retry" type="button" onClick={() => void retryPrintedStudy()}>
              텍스트 다시 불러오기
            </button>
          )}
          {transcriptionPending && !m.printedStudyFailed ? (
            <p role="status">텍스트 확인 중…</p>
          ) : primaryImage && sourcePhoto ? (
            <div className="source-image-frame">
              <SourceImageStage onChoose={(n) => m.onChoose?.(n)}>
                <StudyImage
                  ref={m.sourceImageRef}
                  src={problemImage(sourcePhoto)}
                  width={printAvailable ? undefined : item.question.sourceImageSize?.[0]}
                  height={printAvailable ? undefined : item.question.sourceImageSize?.[1]}
                  alt={`${item.question.number}번 문제 원문`}
                  loading="lazy"
                  decoding="async"
                  onLoad={(event) => {
                    calculateAnswerHighlights(event.currentTarget as HTMLImageElement);
                  }}
                  className={normalizeClass([
                    'source-question-image',
                    [restoredImageClass, { 'hansol-source-image': hansolQuestion }],
                  ])}
                />
                {!veiled && unifiedHotspots.length ? (
                  <div data-react-view="printed-choices" style={{ display: 'contents' }}>
                    <PrintedChoices
                      choices={imageOptions}
                      selected={selected}
                      buttonClass="image-answer-hotspot"
                      onChoose={(n) => m.onChoose?.(n)}
                    />
                  </div>
                ) : null}
                {selected && hotspotIndicator === 'marker' && selectedMarkerStyle ? (
                  <span
                    style={selectedMarkerStyle}
                    aria-hidden="true"
                    className={normalizeClass(['image-answer-pick-marker', selectedAnswerState])}
                  >
                    ✓
                  </span>
                ) : null}
                {(selected && hotspotIndicator === 'area' ? selectedAreaHighlightStyles : []).map(
                  (highlightStyle, highlightIndex) => (
                    <span
                      key={`${selected}-${highlightIndex}`}
                      style={highlightStyle}
                      aria-hidden="true"
                      className={normalizeClass(['image-answer-area-highlight', selectedAnswerState])}
                    />
                  )
                )}
                {veiled && canVeil && (
                  <span className="focus-choice-veil" style={{ top: firstChoiceTop + '%' }}>
                    보기 가림
                  </span>
                )}
              </SourceImageStage>
              <div className="source-image-actions">
                {pageLabel && <small className="source-image-page">{pageLabel}</small>}
                {verifiedHotspots.length && selected ? (
                  <small className="source-image-selected-answer">
                    <strong>{circles[selected - 1] || selected}번 선택됨</strong>
                    <span>같은 답을 다시 누르면 취소</span>
                  </small>
                ) : verifiedHotspots.length ? (
                  <small>
                    <span aria-hidden="true">☝</span>
                    {' 이미지에서 답을 누르세요 · 길게 누르면 확대'}
                  </small>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  aria-label={`${item.question.number}번 문제 원문 크게 보기`}
                  onClick={() => {
                    m.setImageZoomOpen(true);
                  }}
                  className="source-image-zoom-hint"
                >
                  ⌕ 크게 보기
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="compact-question-copy">
                <strong className="compact-question-number">{displayNumber || item.question.number}.</strong>
                <div
                  className="question-text"
                  dangerouslySetInnerHTML={{
                    __html: problemImageHtml(displayedQuestionMarkup),
                  }}
                />
              </div>
              {(printText
                ? (printText.figures ?? (printText.visual ? [printText.image] : []))
                : item.question.images || []
              ).map((image, index) =>
                m.showAssetReadings && assetReading(image)?.html ? (
                  <div
                    key={index}
                    className="printed-study"
                    dangerouslySetInnerHTML={{
                      __html: problemImageHtml(assetReading(image)!.html!),
                    }}
                  />
                ) : (
                  <StudyImageButton
                    key={image}
                    src={problemImage(image)!}
                    alt="문제 참고 그림"
                    sourceClass={normalizeClass(['question-image', restoredImageClass])}
                  />
                )
              )}
            </>
          )}
        </div>
        {!veiled && !transcriptionPending && (!verifiedHotspots.length || imageAnswerMode !== 'hotspot') ? (
          <div className="choice-grid-shell">
            <div
              className={normalizeClass([
                'choice-grid',
                {
                  'image-choice-grid': primaryImage && (answerLayout !== 'inline' || !hasReadableChoices),
                  'image-inline-choice-grid': primaryImage && answerLayout === 'inline' && hasReadableChoices,
                  'compact-choice-grid': twoColumnTextChoices,
                  'compact-visual-choice-grid': compactVisualChoices,
                  'combat-dense-choice-grid': combatDenseChoices,
                  'combat-ultra-choice-grid': combatUltraShortChoices,
                },
              ])}
              data-react-view="answer-choices"
            >
              <AnswerChoices options={reactChoices} choose={(n) => m.onChoose?.(n)} />
            </div>
            {compactTextChoices ? (
              <div
                ref={m.choiceLayoutProbeRef}
                aria-hidden="true"
                className="choice-grid compact-choice-grid choice-layout-probe"
              >
                {item.question.choices.map((choice, index) => (
                  <div key={index} className="choice-button">
                    <span className="choice-number">
                      {reactChoices[index]?.marker || circles[index] || index + 1}
                    </span>
                    <span className="choice-copy">
                      <span
                        dangerouslySetInnerHTML={{
                          __html: problemImageHtml(displayedChoices[index]),
                        }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        {mode === 'learn' && selected && !correctSelected ? (
          <div className="retry-message">
            <strong>아직 정답이 아닙니다.</strong>
            <span>다른 보기를 선택해 보세요. 정답과 해설은 맞힌 뒤 표시됩니다.</span>
          </div>
        ) : null}
        {experimentalFeatures ? (
          <details className="beta-question-tools">
            <summary>
              <span>
                <b>BETA</b>
                <strong>내 판단·메모</strong>
              </span>
              <small>
                {confidence === 'sure'
                  ? '확신'
                  : confidence === 'unsure'
                    ? '애매'
                    : confidence === 'guess'
                      ? '찍음'
                      : studyNote
                        ? '메모 있음'
                        : '열기'}
              </small>
            </summary>
            <div className="beta-question-tools-body">
              {canReadQuestion ? (
                <button type="button" onClick={toggleQuestionSpeech} className="beta-read-aloud">
                  {speechSpeaking ? '■ 읽기 멈춤' : '🔊 문제와 보기 읽어주기'}
                </button>
              ) : null}
              {selected ? (
                <section className="beta-confidence-tools">
                  <span>이 답을 고를 때</span>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        m.onSetConfidence?.('sure');
                      }}
                      className={normalizeClass([{ active: confidence === 'sure' }])}
                    >
                      ✓ 확신
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        m.onSetConfidence?.('unsure');
                      }}
                      className={normalizeClass([{ active: confidence === 'unsure' }])}
                    >
                      △ 애매
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        m.onSetConfidence?.('guess');
                      }}
                      className={normalizeClass([{ active: confidence === 'guess' }])}
                    >
                      ? 찍음
                    </button>
                  </div>
                </section>
              ) : null}
              {selected ? (
                <section className="beta-mistake-tools">
                  <span>다시 볼 이유</span>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        m.onSetMistakeReason?.('concept');
                      }}
                      className={normalizeClass([{ active: mistakeReason === 'concept' }])}
                    >
                      개념
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        m.onSetMistakeReason?.('formula');
                      }}
                      className={normalizeClass([{ active: mistakeReason === 'formula' }])}
                    >
                      공식·계산
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        m.onSetMistakeReason?.('unit');
                      }}
                      className={normalizeClass([{ active: mistakeReason === 'unit' }])}
                    >
                      단위
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        m.onSetMistakeReason?.('careless');
                      }}
                      className={normalizeClass([{ active: mistakeReason === 'careless' }])}
                    >
                      잘못 읽음
                    </button>
                  </div>
                </section>
              ) : null}
              <label className="beta-study-note">
                <span>
                  {'내 메모 '}
                  <small>기기 간 동기화 대상 · 500자</small>
                </span>
                <textarea
                  value={studyNote || ''}
                  rows={2}
                  maxLength={500}
                  placeholder="예: 101.325는 1기압을 kPa로 쓴 값"
                  onChange={(event) => {
                    m.onUpdateStudyNote?.((event.target as HTMLTextAreaElement).value);
                  }}
                />
              </label>
            </div>
          </details>
        ) : null}
        {mode === 'learn' && (
          <button
            type="button"
            onClick={() => workspace?.show(questionExplanation(m), 'manual')}
            disabled={!correctSelected}
            aria-hidden={!correctSelected || undefined}
            className="compact-explanation-trigger"
          >
            <span>정답 {item.question.answer}번</span>
            <strong>해설 보기</strong>
          </button>
        )}
        {presentation === 'book' ? (
          <div className="book-question-tools">
            {pageLabel && <small className="question-source-page">{pageLabel}</small>}
            {switchSource}
            <button
              type="button"
              aria-label={bookmarked ? '북마크 제거' : '북마크 추가'}
              aria-pressed={!!bookmarked}
              onClick={() => {
                m.onToggleBookmark?.();
              }}
            >
              <span className="utility-face">
                <Star size={15} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
                저장
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                m.onAskAi?.();
              }}
            >
              <span className="utility-face">
                <Sparkles size={15} aria-hidden="true" />
                AI 질문
              </span>
            </button>
            <button
              type="button"
              aria-expanded={reportOpen}
              aria-label={issueReportSubmitted ? '이상 신고 접수됨' : '이상 신고'}
              data-tooltip={issueReportSubmitted ? '접수됨' : '이상 신고'}
              onClick={openReport}
            >
              <span className="utility-face">
                <Flag size={15} aria-hidden="true" />
              </span>
            </button>
          </div>
        ) : null}
        <>
          {' '}
          {createPortal(
            <>
              {imageZoomOpen && sourcePhoto && (
                <StudyImageDialog
                  src={problemImage(sourcePhoto)!}
                  alt={`${pageLabel ? pageLabel + ' · ' : ''}${item.question.number}번 문제 원문`}
                  sourceClass={normalizeClass([
                    restoredImageClass,
                    { 'hansol-source-image': hansolQuestion },
                  ])}
                  onClose={() => m.setImageZoomOpen(false)}
                />
              )}
            </>,
            document.body
          )}
        </>
      </article>
    </>
  );
}
