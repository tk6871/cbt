/* 계산 연습의 표시 범위와 정렬을 바꾸고, 지문과 정답을 함께 읽을 수 있게 한다. */
import { useStudyWorkspace } from '../StudyWorkspace';
import { calculationStem } from '../../cbt/calculationPractice';
import { problemImage, problemImageHtml } from '../../cbt/problemImages';
import { printedQuestion, printedSolutionHtml, printedExplanationFromPhotos } from '../../cbt/printedStudy';
import type { CalculationReview, QuestionItem } from '../../cbt/types';
import { usePrintedStudy } from './usePrintedStudy';
import MathFormula from '../practical/MathFormula';

export function CalculationReviewControls({
  review,
  change,
}: {
  review: CalculationReview;
  change: (patch: Partial<Pick<CalculationReview, 'compact' | 'sort' | 'priority'>>) => void;
}) {
  const workspace = useStudyWorkspace();
  function apply(patch: Partial<Pick<CalculationReview, 'compact' | 'sort' | 'priority'>>) {
    // 문항 번호가 바뀌거나 답만 볼 때 이전 카드의 해설이 남지 않게 한다.
    if (patch.compact || patch.sort || patch.priority !== undefined) {
      for (const entry of workspace?.explanations ?? []) workspace?.close(entry.id);
    }
    change(patch);
  }
  const priorityCount = Object.keys(review.reasons).length;
  return (
    <div className="study-control-row calculation-review-controls" role="group" aria-label="계산 문제 표시">
      <button
        className="study-control"
        aria-pressed={!review.priority}
        onClick={() => apply({ priority: false })}
      >
        계산 전체 {review.answerOrder.length}
      </button>
      <button
        className="study-control"
        aria-pressed={review.priority}
        disabled={!priorityCount}
        onClick={() => apply({ priority: true })}
      >
        유력 {priorityCount}
      </button>
      <label className="study-control">
        정렬
        <select
          aria-label="정렬"
          value={review.sort}
          onChange={(e) => apply({ sort: e.target.value === 'number' ? 'number' : 'answer' })}
        >
          <option value="answer">정답값 작은 순</option>
          <option value="number">문항 번호순</option>
        </select>
      </label>
      <button
        className="study-control"
        aria-pressed={review.compact}
        onClick={() => apply({ compact: !review.compact })}
      >
        문제와 답만
      </button>
    </div>
  );
}

export function CalculationReading({
  item,
  number,
  review,
}: {
  item: QuestionItem;
  number: number;
  review: CalculationReview;
}) {
  usePrintedStudy();
  const print = printedQuestion(item);
  const q = item.question;
  const index = q.answer - 1;
  const choice = q.choices[index];
  const answerHtml = print?.choices[index]?.html || choice?.html;
  const solution = printedSolutionHtml(print) || printedExplanationFromPhotos(item) || q.explanationHtml;
  const images = print?.choiceFigures?.[index] ?? choice?.images ?? [];
  const stem = print?.stemHtml || q.html;
  const figures = print?.figures ?? (q.sourceImage && !stem && !q.text ? [q.sourceImage] : (q.images ?? []));
  const compact = review.compact;
  // 긴 표나 도면이 있어도 간단 보기에서 답을 먼저 찾을 수 있게 한다.
  const answerLine = (
    <div className="calculation-answer">
      <span className="calculation-answer-label">정답 {q.answer}번</span>
      {answerHtml ? (
        <strong dangerouslySetInnerHTML={{ __html: problemImageHtml(answerHtml) }} />
      ) : (
        <strong>{choice?.text}</strong>
      )}
      {images.map((src) => (
        <img loading="lazy" key={src} src={problemImage(src)} alt="정답 보기" />
      ))}
    </div>
  );
  return (
    <section
      className={compact ? 'question-card calculation-compact-card' : 'calculation-answer-section'}
      id={compact ? 'session-question-' + number : undefined}
    >
      {compact && (
        <>
          {answerLine}
          <div className="question-text">
            <strong>{number}. </strong>
            {stem ? (
              <span dangerouslySetInnerHTML={{ __html: problemImageHtml(stem) }} />
            ) : (
              calculationStem(item)
            )}
          </div>
          {figures.map((src) => (
            <img loading="lazy" src={problemImage(src)} key={src} alt="문제 그림" />
          ))}
        </>
      )}
      {review.reasons[item.id] && (
        <small className="calculation-reason">유력 · {review.reasons[item.id]}</small>
      )}
      {!compact &&
        (solution ? (
          <div
            className="printed-study calculation-working"
            dangerouslySetInnerHTML={{ __html: problemImageHtml(solution) }}
          />
        ) : q.explanationFormula ? (
          <MathFormula {...q.explanationFormula} />
        ) : (
          q.explanation && <p>{q.explanation}</p>
        ))}
      {!compact && answerLine}
    </section>
  );
}
