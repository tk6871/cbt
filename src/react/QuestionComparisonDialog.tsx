/* 동일한 제외 판정이 연결한 두 문항을 인쇄 순서로 비교하고 기기에 검수 결과를 보관한다. */
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { QuestionItem } from '../cbt/types';
import { selectFinalItems, printedPage, originalRound } from '../cbt/finalSelection';
import { filterBookPractice, type ReviewMatch } from '../cbt/textbookPracticeFilters';
import { printedQuestion } from '../cbt/printedStudy';
import { deduplicateRandomPool } from '../cbt/randomPoolDuplicates';
import { problemImage, problemImageHtml } from '../cbt/problemImages';
import { usePrintedStudyForFilters, retryPrintedStudy } from './session/usePrintedStudy';
import type { ComparisonScope } from './QuestionComparison';
import './question-comparison.css';

const verdicts = ['중복', '유사', '다른 문제', '보류'] as const;
type Verdict = (typeof verdicts)[number];
const allMatches = { duplicates: true, similar: true, calculations: false };

function pairKey({ first, other }: ReviewMatch) {
  return 'cbt-review-pair-v1/' + JSON.stringify([first.id, other.id].sort());
}
function readVerdict(key: string) {
  try {
    const saved = localStorage.getItem(key);
    return verdicts.find((v) => v === saved);
  } catch {
    return undefined;
  }
}

function ReviewQuestion({ item }: { item: QuestionItem }) {
  const q = item.question;
  const print = printedQuestion(item);
  const page = printedPage(item);
  const round = page ? originalRound(item) : undefined;
  const source = print?.image || q.sourceImage;
  const stem = print?.stemHtml || q.html;
  const images = print ? (print.figures ?? (print.visual && source ? [source] : [])) : q.images || [];
  return (
    <article>
      <h3>
        {item.round.title} · {q.number}번
      </h3>
      {round && round.kind !== 'unknown' && <small>{round.label} · </small>}
      {page && !item.round.title.includes(page + '쪽') && <small>{page}쪽</small>}
      {stem ? (
        <div dangerouslySetInnerHTML={{ __html: problemImageHtml(stem) }} />
      ) : (
        <p>{q.text || q.ocrText}</p>
      )}
      {images.map((url, i) => (
        <img key={i} src={problemImage(url)} alt="문제 그림" />
      ))}
      <ol>
        {q.choices.map((choice, i) => {
          const html = print?.choices[i]?.html || choice.html;
          return (
            <li key={i}>
              {html ? <span dangerouslySetInnerHTML={{ __html: problemImageHtml(html) }} /> : choice.text}
              {(print?.choiceFigures?.[i] ?? choice.images ?? []).map((url, k) => (
                <img key={k} src={problemImage(url)} alt={`${i + 1}번 보기 그림`} />
              ))}
            </li>
          );
        })}
      </ol>
      <strong>정답 {q.answer}번</strong>
      {source && (
        <details>
          <summary>이미지 보기</summary>
          <img loading="lazy" src={problemImage(source)} alt={q.number + '번 원문'} />
        </details>
      )}
    </article>
  );
}

export default function QuestionComparisonDialog({
  items,
  scope,
  subject,
  includeRandomPool,
  onClose,
}: ComparisonScope & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { data, waiting, failed } = usePrintedStudyForFilters(true);
  const [kind, setKind] = useState('전체');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [changes, setChanges] = useState<Record<string, Verdict | undefined>>({});
  const [error, setError] = useState('');
  useLayoutEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const pairs = useMemo(() => {
    if (waiting) return [];
    const out: ReviewMatch[] = [];
    const collect = (match: ReviewMatch) => out.push(match);
    if (subject && subject !== 'energy' && subject !== 'cooling') {
      selectFinalItems(items, subject, { expected: false, exclude: true }, collect);
    } else {
      filterBookPractice(items, allMatches, false, collect);
    }
    if (includeRandomPool) {
      const seen = new Set(out.map(pairKey));
      deduplicateRandomPool(items, (first, other) => {
        const match: ReviewMatch = {
          first,
          other,
          kind: '중복',
          reason: '랜덤 출제에서 지문과 보기 순서 일치',
        };
        if (!seen.has(pairKey(match))) out.push(match);
      });
    }
    return out.map((match) => {
      const key = pairKey(match);
      return { match, key, saved: readVerdict(key) };
    });
  }, [items, subject, includeRandomPool, data, waiting]);
  const filtered = pairs.filter(
    (row) =>
      (kind === '전체' || row.match.kind === kind) &&
      (!pendingOnly || !(row.key in changes ? changes[row.key] : row.saved))
  );
  const position = Math.max(0, Math.min(index, filtered.length - 1));
  const row = filtered[position];
  const verdict = row && (row.key in changes ? changes[row.key] : row.saved);
  function save(value?: Verdict) {
    if (!row) return;
    try {
      if (value) localStorage.setItem(row.key, value);
      else localStorage.removeItem(row.key);
      setChanges((previous) => ({ ...previous, [row.key]: value }));
      setError('');
    } catch {
      setError('검수 결과를 기기에 저장하지 못했습니다.');
    }
  }
  return createPortal(
    <dialog
      ref={ref}
      className="question-comparison"
      aria-labelledby="comparison-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <div>
          <h2 id="comparison-title">중복·유사 문제 모아보기</h2>
          <p>
            {scope} · {items.length.toLocaleString()}문항
          </p>
        </div>
        <button type="button" onClick={onClose}>
          닫기
        </button>
      </header>
      <div className="comparison-controls">
        <label>
          후보{' '}
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setIndex(0);
            }}
          >
            {['전체', '중복', '유사'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={pendingOnly}
            onChange={(e) => {
              setPendingOnly(e.target.checked);
              setIndex(0);
            }}
          />{' '}
          미검수만
        </label>
        <button type="button" disabled={!position} onClick={() => setIndex(position - 1)}>
          이전
        </button>
        <span aria-live="polite">
          {row ? position + 1 : 0} / {filtered.length}쌍
        </span>
        <button
          type="button"
          disabled={position + 1 >= filtered.length}
          onClick={() => setIndex(position + 1)}
        >
          다음
        </button>
      </div>
      {failed && (
        <p role="status">
          전사를 불러오지 못해 문제은행으로 비교합니다.{' '}
          <button onClick={() => void retryPrintedStudy()}>다시 시도</button>
        </p>
      )}
      {waiting ? (
        <p role="status">문항 전사를 불러오는 중…</p>
      ) : row ? (
        <>
          <p>
            <b>{row.match.kind} 후보</b> · {row.match.reason}
          </p>
          <div className="comparison-pair" key={row.key}>
            <ReviewQuestion item={row.match.first} />
            <ReviewQuestion item={row.match.other} />
          </div>
          <footer>
            <span>내 검수 · 이 기기에 저장</span>
            {verdicts.map((value) => (
              <button type="button" key={value} aria-pressed={verdict === value} onClick={() => save(value)}>
                {value}
              </button>
            ))}
            {verdict && (
              <button type="button" onClick={() => save()}>
                표시 취소
              </button>
            )}
          </footer>
        </>
      ) : (
        <p>현재 조건에서 비교할 문항이 없습니다.</p>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>,
    document.body
  );
}
