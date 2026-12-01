/* 교재 쪽에서 직접 연 문제의 지문, 보기, 채점과 해설을 연결한다. */

import { usePrintedStudy } from '../session/usePrintedStudy';
import { SourceImageStage } from './SourceImageStage';
import continuations from '../../../data/textbook-continuation-images.json';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { useStudyWorkspace } from '../StudyWorkspace';
import { readStudyPreference } from '../../cbt/studyInputPreferences';
import katex from 'katex';
import { PrintedExplanation } from '../session/QuestionExplanation';
import hitboxes from '../../../data/textbook-direct-hitboxes.json';
import { textbookDirectAnswer } from '../../cbt/textbookDirectAnswer';
import { textbookExplanationText } from '../../cbt/textbookExplanationText';
import {
  textbookAssetUrl,
  textbookDirectImage,
  textbookDirectPageMap,
  type TextbookDirectSource,
  type TextbookDirectPage,
  type TextbookDirectPart,
} from '../../cbt/textbookPages';
import { printedSolutionHtml } from '../../cbt/printedStudy';
import { problemImage, problemImageHtml } from '../../cbt/problemImages';
import { legacyDirectPrefix } from '../../cbt/textbookAnswerProgress';
import { PrintedChoices } from './PrintedChoices';
import { StudyImageDialog } from '../StudyImageDialog';
import './direct-question.css';

const indexedBoxes: Record<string, number[][]> = hitboxes;
const choiceLabels = ['①', '②', '③', '④'];
function crop(rect: number[], size: number[]) {
  const [x, y, w, h] = rect as [number, number, number, number];
  return {
    width: `${(size[0]! / w) * 100}%`,
    left: `${(-x / w) * 100}%`,
    top: `${(-y / h) * 100}%`,
  };
}
type ScanProps = { original: boolean; onFallback: (page: string) => void };
function Region({
  part,
  alt,
  original,
  onFallback,
  children,
  onChoose,
}: ScanProps & {
  part: TextbookDirectPart;
  alt: string;
  children?: ReactNode;
  onChoose?: (n: number) => void;
}) {
  const [failed, setFailed] = useState(false);
  const page = textbookDirectPageMap.get(part.page);
  const size = part.size ?? page?.size ?? [1, 1];
  const upgraded = part.asset && (continuations as Record<string, string>)[part.asset];
  const image = part.asset
    ? {
        asset: upgraded || part.asset,
        fallbackAsset: part.asset,
        improved: !!upgraded,
      }
    : page && textbookDirectImage(page);
  const frame = {
    className: 'direct-viewport textbook-explanation-image',
    style: { aspectRatio: part.rect.slice(2).join('/') },
  };
  const content = (
    <>
      {image && (
        <img
          src={problemImage(textbookAssetUrl(failed ? image.fallbackAsset : image.asset))}
          style={crop(part.rect, size)}
          className={original ? 'restored-image-original' : undefined}
          width={size[0]}
          height={size[1]}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (image.improved && !failed) {
              setFailed(true);
              onFallback(part.page);
            }
          }}
        />
      )}
      {children}
    </>
  );
  return (
    <div className="direct-region" data-page={part.page} data-rect={part.rect.join(',')}>
      {part.label && (
        <small className="direct-part-label">
          {part.label} · {part.page}쪽
        </small>
      )}
      {onChoose ? (
        <SourceImageStage as="figure" {...frame} onChoose={onChoose}>
          {content}
        </SourceImageStage>
      ) : (
        <figure {...frame}>{content}</figure>
      )}
    </div>
  );
}

type DirectProps = {
  source: TextbookDirectSource;
  page: TextbookDirectPage;
  original: boolean;
  showText: boolean;
};
function SolutionImages({
  source,
  page,
  asset,
  original,
  onFallback,
}: ScanProps & Pick<DirectProps, 'source' | 'page'> & { asset: string }) {
  const r = page.answerKeyRect;
  return (
    <>
      <div className="direct-solution-parts">
        {source.solutionParts.map((part, i) => (
          <Region
            key={i}
            part={part}
            original={original}
            onFallback={onFallback}
            alt={`교재 ${part.page}쪽 ${source.number}번 원문 풀이${i ? ' 이어짐' : ''}`}
          />
        ))}
      </div>
      {r && (
        <>
          <small>인쇄 정답표 · 작게 줄이지 않습니다. 옆으로 밀어 확인하세요.</small>
          <div className="direct-key-scroll" tabIndex={0} aria-label={source.page + '쪽 정답표 가로 스크롤'}>
            <figure
              className="direct-viewport textbook-explanation-image"
              style={{ aspectRatio: r.slice(2).join('/'), width: r[2] }}
            >
              <img
                src={asset}
                style={crop(r, page.size)}
                className={original ? 'restored-image-original' : undefined}
                alt={`교재 ${source.page}쪽 인쇄 정답표`}
                loading="lazy"
                decoding="async"
                onError={() => onFallback(source.page)}
              />
            </figure>
          </div>
        </>
      )}
    </>
  );
}

export function DirectQuestion({
  source,
  page,
  original,
  showText,
  chosen,
  saveChoice,
}: DirectProps & {
  chosen: number;
  saveChoice: (id: string, choice: number) => void;
}) {
  usePrintedStudy();
  const key = legacyDirectPrefix + source.id;
  const [storageFailed, setStorageFailed] = useState(false);
  const [requestSolution, setRequestSolution] = useState(0);
  const [fullOpen, setFullOpen] = useState(false);
  const workspace = useStudyWorkspace();
  const anchor = useId();
  const [fallback, setFallback] = useState(false),
    [zoom, setZoom] = useState(false);
  const answer = textbookDirectAnswer(source, page),
    image = textbookDirectImage(page);
  const asset = problemImage(textbookAssetUrl(fallback ? image.fallbackAsset : image.asset))!;
  const [showOriginal, setShowOriginal] = useState(false);
  const candidate = showText ? window.CBT_PRINTED_STUDY?.books[source.id] : undefined;
  const printed =
    candidate?.choices.length === 4 && (!answer || answer === candidate.answerKey) ? candidate : undefined;
  const visible = printed && !showOriginal ? printed : undefined;
  const solution = printedSolutionHtml(printed);
  const text = showText ? textbookExplanationText(source) : undefined;
  function choose(n: number) {
    setChoice(chosen === n ? 0 : n);
  }
  function setChoice(next: number) {
    if (next && readStudyPreference('automatic-explanation', true)) {
      setRequestSolution((request) => request + 1);
    }
    try {
      saveChoice(source.id, next);
      if (next) localStorage.setItem(key, String(next));
      else localStorage.removeItem(key);
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }
  function onFallback(partPage: string) {
    if (partPage === page.page && image.improved) setFallback(true);
  }
  const scans = { source, page, asset, original, onFallback };
  function openExplanation(manual = false) {
    workspace?.show(
      {
        id: 'explanation:' + source.id,
        tool: 'explanation',
        title: '해설',
        number: source.number,
        anchor,
        preview: solution ? (
          <PrintedExplanation html={solution} />
        ) : (
          text?.blocks.find((block) => block.text)?.text
        ),
        content: (
          <div className="explanation-box">
            {!!answer && (
              <p className="direct-answer-label">
                정답 {['①', '②', '③', '④'][answer - 1]} · {answer}번
              </p>
            )}
            {solution || text ? (
              <>
                <div className="direct-explanation-text printed-study">
                  {solution ? (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: problemImageHtml(solution),
                      }}
                    />
                  ) : (
                    text?.blocks.map((block, i) =>
                      block.text ? (
                        <p key={i}>{block.text}</p>
                      ) : block.tex ? (
                        <div
                          key={i}
                          className="math-formula"
                          aria-label={block.label || '교재 수식'}
                          dangerouslySetInnerHTML={{
                            __html: katex.renderToString(block.tex, {
                              displayMode: true,
                              throwOnError: false,
                              strict: 'ignore',
                            }),
                          }}
                        />
                      ) : null
                    )
                  )}
                </div>
                {printed?.partial && (
                  <details className="direct-solution-original">
                    <summary>원본 보기</summary>
                    <SolutionImages {...scans} />
                  </details>
                )}
              </>
            ) : (
              <details className="direct-solution-original">
                <summary>원본 보기</summary>
                <SolutionImages {...scans} />
              </details>
            )}
          </div>
        ),
      },
      manual ? 'manual' : undefined
    );
  }

  useEffect(() => {
    if (requestSolution) openExplanation();
  }, [requestSolution]);

  return (
    <article
      id={anchor}
      className="book-direct-question"
      data-source-id={source.id}
      data-react-view="direct-question"
    >
      {printed && (
        <button type="button" onClick={() => setShowOriginal(!showOriginal)}>
          {showOriginal ? '텍스트로 보기' : '이미지로 보기'}
        </button>
      )}
      {!visible && !source.split && (
        <p className="direct-caution">
          풀이가 함께 포함될 수 있는 원문입니다. 아래 ‘원문 쪽 전체 보기’에서 이어지는 그림·풀이도 확인하세요.
        </p>
      )}
      {visible ? (
        <div className="printed-study">
          <div
            dangerouslySetInnerHTML={{
              __html: problemImageHtml(visible.stemHtml),
            }}
          />
          {visible.figures?.map((src, i) => (
            <img key={i} src={problemImage(src)} alt="문제 그림" />
          ))}
        </div>
      ) : (
        <div className="direct-question-parts">
          {source.questionParts.map((part, i) => {
            const [left, top, w, h] = part.rect as [number, number, number, number];
            const choices = (indexedBoxes[source.id] ?? []).flatMap((box, index) =>
              box[0] === i
                ? [
                    {
                      number: index + 1,
                      style: {
                        left: ((box[1]! - left) / w) * 100 + '%',
                        top: ((box[2]! - top) / h) * 100 + '%',
                        width: (box[3]! / w) * 100 + '%',
                        height: (box[4]! / h) * 100 + '%',
                      },
                    },
                  ]
                : []
            );
            return (
              <Region
                key={i}
                part={part}
                original={original}
                onFallback={onFallback}
                onChoose={choices.length ? choose : undefined}
                alt={`한솔 교재 ${part.page}쪽 ${source.number}번 원문 문제${i ? ' 이어짐' : ''}`}
              >
                <PrintedChoices
                  choices={choices}
                  selected={chosen}
                  buttonClass="printed-choice"
                  onChoose={choose}
                />
              </Region>
            );
          })}
        </div>
      )}
      <div
        className="direct-choices"
        role="group"
        aria-label={`${source.page}쪽 ${source.number}번 내 답안 기록`}
      >
        {choiceLabels.map((label, i) => (
          <button type="button" key={label} aria-pressed={chosen === i + 1} onClick={() => choose(i + 1)}>
            {visible?.choices[i]?.marker || label}{' '}
            {visible && (
              <span className="choice-copy">
                <span
                  dangerouslySetInnerHTML={{
                    __html: problemImageHtml(visible.choices[i]!.html),
                  }}
                />
                {visible.choiceFigures?.[i]?.map((src, k) => (
                  <img key={k} src={problemImage(src)} alt={label + ' 보기 그림'} />
                ))}
              </span>
            )}
          </button>
        ))}
        <small>{chosen ? chosen + '번 선택 · 다시 누르면 취소' : '내 답안 선택'}</small>
      </div>
      {!!(answer && chosen) && (
        <p className="direct-grade" data-result={chosen === answer ? 'correct' : 'wrong'} role="status">
          {chosen === answer ? '맞았어요' : '틀렸어요'} · 교재 정답 {answer}번
        </p>
      )}
      {storageFailed && <p role="status">현재 기기에 선택을 저장하지 못했습니다.</p>}
      {!!chosen && (
        <button type="button" className="compact-explanation-trigger" onClick={() => openExplanation(true)}>
          해설 보기
        </button>
      )}
      <details className="direct-full-page" onToggle={(e) => setFullOpen(e.currentTarget.open)}>
        <summary>원문 쪽 전체 보기 · {source.page}쪽</summary>
        <p>
          잘린 듯 보이거나 다음 열로 이어지는 문제·풀이를 책 한 쪽 전체에서 확인합니다. 정답표도 포함됩니다.{' '}
          <button type="button" onClick={() => setZoom(true)}>
            원문 이미지 크게 열기
          </button>
        </p>
        {fullOpen && (
          <figure className="textbook-explanation-image">
            <img
              src={asset}
              className={original ? 'restored-image-original' : undefined}
              width={page.size[0]}
              height={page.size[1]}
              alt={`교재 ${source.page}쪽 전체 원문`}
              onError={() => onFallback(source.page)}
            />
          </figure>
        )}
      </details>
      {zoom && (
        <StudyImageDialog
          src={asset}
          alt={`교재 ${source.page}쪽 전체 원문`}
          sourceClass="hansol-source-image"
          original={original}
          onClose={() => setZoom(false)}
        />
      )}
    </article>
  );
}
