/* 문제 해설의 본문, 수식과 도해를 플로팅 창에서 표시한다. */

import 'katex/dist/katex.min.css';
import { lazy, Suspense, useState } from 'react';
import { assetReading } from '../../cbt/printedStudy';
import { problemImageHtml } from '../../cbt/problemImages';
import ExplanationFigures from './ExplanationFigures';
import { ExplanationReadingTools } from './ExplanationReadingTools';
import ModelSlot from '../ModelSlot';
import type { FloatingEntry } from '../StudyWorkspace';
import type { QuestionCardViewModel } from './QuestionCard';

const MathFormula = lazy(() => import('../practical/MathFormula'));

export function questionExplanation(m: QuestionCardViewModel): FloatingEntry {
  return {
    id: 'explanation:' + m.item.id,
    tool: 'explanation',
    title: '해설',
    number: m.displayNumber || m.item.question.number,
    anchor: m.anchorId,
    preview: m.printedSolution ? <PrintedExplanation html={m.printedSolution} /> : itemPreview(m),
    content: <QuestionExplanation key={m.item.id} m={m} />,
  };
}

export function PrintedExplanation({ html }: { html: string }) {
  return <div className="printed-study" dangerouslySetInnerHTML={{ __html: problemImageHtml(html) }} />;
}

function itemPreview(m: QuestionCardViewModel) {
  if (m.item.question.explanationFormula && !m.primaryExplanationText) {
    return (
      <Suspense fallback={null}>
        <MathFormula {...m.item.question.explanationFormula} />
      </Suspense>
    );
  }
  return m.primaryExplanationText || (m.supplement ? <PrintedExplanation html={m.supplement.html} /> : null);
}

function QuestionExplanation({ m }: { m: QuestionCardViewModel }) {
  const {
    active,
    item,
    circles,
    primaryExplanationText,
    supplement,
    calculationGuide,
    calculationNumberOrigins,
    additionalExplanationSections,
    beginnerCalculationAvailable,
    restoredImageClass,
    modelLesson,
  } = m;
  const [beginnerCalculationOpen, setBeginnerCalculationOpen] = useState(false);
  const stopExplanationAutoClose = () => {};
  const keyDifference =
    m.print?.printedAnswer && m.print.printedAnswer !== item.question.answer ? (
      <p className="printed-key-note">
        인쇄 정답 {circles[m.print.printedAnswer - 1]} · 앱 채점 {circles[item.question.answer - 1]}
      </p>
    ) : null;
  const learningSolution = supplement && (
    <section className="printed-study">
      <strong>{supplement.label}</strong>
      <div dangerouslySetInnerHTML={{ __html: problemImageHtml(supplement.html) }} />
    </section>
  );
  const readingTools = () => (
    <ExplanationReadingTools
      choices={m.displayedChoices.map((html, i) =>
        item.question.choices[i]?.images?.length || /<(?:img|svg|math|sup|sub)\b/i.test(html)
          ? ''
          : m.readableText(html)
      )}
      answer={item.question.answer}
      onInteract={stopExplanationAutoClose}
    />
  );

  const originalImages = m.print
    ? m.print.solutionImage
      ? [m.print.solutionImage]
      : (m.print.solutionPages ?? [])
    : m.finalBook && item.question.bookCorrection
      ? []
      : (item.question.explanationImages ?? []);
  const hasText = Boolean(
    m.printedSolution || primaryExplanationText || supplement || item.question.explanationFormula
  );
  // 전사 자료의 본문 안에 들어 있는 도해는 그대로 표시한다. 별도 재단 사진은 판독할 텍스트가 없을 때 제공한다.
  const diagrams = hasText
    ? originalImages.filter((source) => assetReading(source)?.diagram)
    : originalImages;
  const separatePhotos = originalImages.filter((source) => !diagrams.includes(source));

  return (
    <div className="explanation-box">
      {keyDifference}
      {m.printedSolution !== undefined ? (
        <PrintedExplanation html={m.printedSolution} />
      ) : primaryExplanationText ? (
        <p className="explanation-copy beginner-primary-explanation">
          <strong>{m.print ? '학습 해설' : '풀이'}</strong>
          {primaryExplanationText}
        </p>
      ) : !supplement && !item.question.explanationImages?.length ? (
        <p className="explanation-copy">이 문제에는 상세 해설이 아직 등록되지 않았습니다.</p>
      ) : null}
      {m.printedSolution === undefined && item.question.explanationFormula && (
        <Suspense fallback={null}>
          <MathFormula {...item.question.explanationFormula} />
        </Suspense>
      )}
      {learningSolution}
      {readingTools()}
      {diagrams.length > 0 ? (
        <ExplanationFigures
          images={diagrams}
          originalOnly={true}
          imageClass={restoredImageClass}
          onInteract={stopExplanationAutoClose}
        />
      ) : null}
      {separatePhotos.length > 0 && (
        <details className="original-textbook-explanation">
          <summary>이미지 보기</summary>
          <ExplanationFigures
            images={separatePhotos}
            originalOnly={true}
            imageClass={restoredImageClass}
            onInteract={stopExplanationAutoClose}
          />
        </details>
      )}
      {modelLesson ? (
        <ModelSlot
          key={item.id}
          {...{
            kind: modelLesson,
            active: active,
            onInteract: stopExplanationAutoClose,
          }}
        />
      ) : null}
      <div className="explanation-extra-actions">
        {beginnerCalculationAvailable ? (
          <button
            type="button"
            aria-expanded={beginnerCalculationOpen}
            onClick={() => {
              setBeginnerCalculationOpen(!beginnerCalculationOpen);
            }}
            className="explanation-extra-toggle"
          >
            <span>∑</span>
            <strong>쉽게 풀어보기</strong>
            <b>{beginnerCalculationOpen ? '−' : '＋'}</b>
          </button>
        ) : null}
      </div>
      {beginnerCalculationOpen && beginnerCalculationAvailable ? (
        <div className="calculation-explanation beginner-calculation-explanation">
          <div>
            <span>공식</span>
            <p>
              <strong>{calculationGuide.formula}</strong>
            </p>
          </div>
          {calculationNumberOrigins.length ? (
            <div>
              <span>숫자 출처</span>
              <p>
                {calculationNumberOrigins.map((origin) => (
                  <span key={origin} className="number-origin-line">
                    {origin}
                  </span>
                ))}
              </p>
            </div>
          ) : null}
          {calculationGuide.substitution ? (
            <div>
              <span>계산 순서</span>
              <p>{calculationGuide.substitution}</p>
            </div>
          ) : null}
          {calculationGuide.unitTip ? (
            <div>
              <span>단위 확인</span>
              <p>{calculationGuide.unitTip}</p>
            </div>
          ) : null}
        </div>
      ) : null}
      {additionalExplanationSections.map((section, index) => (
        <details
          key={`${section.source}-${index}`}
          onClick={stopExplanationAutoClose}
          className="source-explanation-details"
        >
          <summary>
            <span>추가 해설</span>
            {section.label && <strong>{section.label}</strong>}
            <b>열기</b>
          </summary>

          <p>{section.text}</p>
        </details>
      ))}
    </div>
  );
}
