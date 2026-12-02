/* 출제 근거·문항 목록, 선택한 범위의 풀이와 계산기 답 저장을 연결한다. */
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '../../data/calculator-answers.js';
import { problemImage, problemImageHtml } from '../cbt/problemImages';
import { printedQuestion, printedSolutionHtml, printedExplanationFromPhotos } from '../cbt/printedStudy';
import MathFormula from './practical/MathFormula';
import { calculationRows, calculationStem, calculatorAnswer } from '../cbt/calculationPractice';
import { usePrintedStudyForFilters, retryPrintedStudy } from './session/usePrintedStudy';
import type { CalculationScope } from './CalculationPractice';
import './question-comparison.css';

export default function CalculationList({
  items,
  subject,
  space = 'industrial',
  start,
  close,
}: CalculationScope & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [priority, setPriority] = useState(false);
  const [sort, setSort] = useState('answer');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const { data, waiting, failed } = usePrintedStudyForFilters(true);
  const rows = useMemo(
    () =>
      waiting
        ? []
        : calculationRows(items, subject).map((row) => ({
            ...row,
            value: calculatorAnswer(row.item),
          })),
    [items, subject, data, waiting]
  );
  const picks = useMemo(() => rows.filter((row) => row.reason), [rows]);
  // 단위가 다른 값도 인쇄된 숫자 그대로 비교한다. 수치 하나로 확정되지 않는 보기는 뒤에 둔다.
  const visible = useMemo(
    () =>
      [...(priority ? picks : rows)].sort((a, b) => {
        const numberOrder = a.item.question.number - b.item.question.number;
        if (sort === 'number') return numberOrder;
        if (a.value === undefined) return b.value === undefined ? numberOrder : 1;
        if (b.value === undefined) return -1;
        return Number(a.value) - Number(b.value) || numberOrder;
      }),
    [priority, picks, rows, sort]
  );
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  async function launch() {
    if (!visible.length || busy) return;
    setBusy(true);
    try {
      await start(
        visible.map((row) => row.item),
        priority ? '유력 계산 문제' : '계산 문제'
      );
      close();
    } catch {
      setNotice('풀이를 시작하지 못했습니다. 다시 시도해 주세요.');
      setBusy(false);
    }
  }
  function save(value: string) {
    try {
      window.CBTCalculatorAnswers.add(space, value);
      setNotice('계산기에 저장한 답 · ' + value);
    } catch {
      setNotice('이 기기의 계산기에 답을 저장하지 못했습니다.');
    }
  }
  return createPortal(
    <dialog
      ref={dialog}
      className="question-comparison calculation-list"
      aria-labelledby="calculation-list-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id="calculation-list-title">계산 문제 모아보기</h2>
        <button onClick={close}>닫기</button>
      </header>
      {failed && (
        <p>
          기본 문제 자료로 표시합니다.{' '}
          <button onClick={() => void retryPrintedStudy()}>전사 다시 불러오기</button>
        </p>
      )}
      {waiting ? (
        <p role="status">계산 문제를 확인하는 중…</p>
      ) : (
        <>
          <div className="comparison-controls">
            <button
              aria-pressed={!priority}
              onClick={() => {
                setPriority(false);
              }}
            >
              계산 전체 {rows.length}
            </button>
            <button
              aria-pressed={priority}
              onClick={() => {
                setPriority(true);
              }}
            >
              유력 {picks.length}
            </button>
            <label>
              정렬
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="answer">정답값 작은 순</option>
                <option value="number">문항 번호순</option>
              </select>
            </label>
            <button onClick={() => void launch()} disabled={busy || !visible.length}>
              선택한 {visible.length}문제 풀기
            </button>
          </div>
          {visible.length ? (
            <ol className="calculation-entries">
              {visible.map(({ item, reason, value }) => {
                const print = printedQuestion(item);
                const answerIndex = item.question.answer - 1;
                const choice = item.question.choices[answerIndex];
                const choiceMarkup = print?.choices[answerIndex]?.html || choice?.html;
                const solution =
                  printedSolutionHtml(print) ||
                  printedExplanationFromPhotos(item) ||
                  item.question.explanationHtml;
                const images = print?.choiceFigures?.[answerIndex] ?? choice?.images ?? [];
                return (
                  <li key={item.id}>
                    <small>
                      {item.round.title}
                      {item.round.title.endsWith(' · ' + item.question.number + '번')
                        ? ''
                        : ' · ' + item.question.number + '번'}
                    </small>
                    {reason && <strong className="calculation-reason">유력 · {reason}</strong>}
                    {print?.stemHtml ? (
                      <div dangerouslySetInnerHTML={{ __html: problemImageHtml(print.stemHtml) }} />
                    ) : (
                      <p>{calculationStem(item)}</p>
                    )}
                    {solution ? (
                      <div
                        className="calculation-working printed-study"
                        dangerouslySetInnerHTML={{ __html: problemImageHtml(solution) }}
                      />
                    ) : item.question.explanationFormula ? (
                      <MathFormula {...item.question.explanationFormula} />
                    ) : item.question.explanation ? (
                      <p>{item.question.explanation}</p>
                    ) : null}
                    <div className="calculation-answer">
                      <strong>정답 {item.question.answer}번</strong>
                      {choiceMarkup ? (
                        <span dangerouslySetInnerHTML={{ __html: problemImageHtml(choiceMarkup) }} />
                      ) : (
                        choice?.text
                      )}
                      {images.map((src) => (
                        <img key={src} src={problemImage(src)} alt="정답 보기" loading="lazy" />
                      ))}
                    </div>
                    {value !== undefined && (
                      <button
                        data-calculator-answer={value}
                        title="정답 보기의 숫자만 저장"
                        onClick={() => save(value)}
                      >
                        계산기에 답 저장
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p>
              {priority
                ? '이 범위에는 유력 근거가 확인된 계산 문제가 없습니다.'
                : '이 범위에는 계산 문제가 없습니다.'}
            </p>
          )}
        </>
      )}
      <output aria-live="polite">{notice}</output>
    </dialog>,
    document.body
  );
}
