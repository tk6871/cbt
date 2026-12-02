/* 풀이 범위, 문항 탐색, 단축키와 계산 참고 도구를 연다. */

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { calculationGuideFor } from '../../cbt/calculationGuide';
import type { ExamSessionViewModel } from '../../cbt/studyController';
import { useStudyWorkspace } from '../StudyWorkspace';

type Session = NonNullable<ExamSessionViewModel['session']>;
type Filter = 'all' | 'unanswered' | 'kept';
const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'unanswered', label: '미응답' },
  { id: 'kept', label: '킵' },
];

function QuestionNumbers({ session, go }: { session: Session; go: (index: number) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  return (
    <>
      <div className="workspace-question-filters">
        {filters.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={filter === option.id}
            onClick={() => setFilter(option.id)}
          >
            {filter === option.id && <motion.i layoutId="workspace-question-filter" aria-hidden="true" />}
            <span>{option.label}</span>
          </button>
        ))}
      </div>
      <div className="workspace-question-grid">
        {session.items.map((item, index) => {
          const answered = Boolean(session.answers[item.id]);
          const kept = session.kept.includes(item.id);
          const visible =
            filter === 'all' || (filter === 'unanswered' && !answered) || (filter === 'kept' && kept);
          if (!visible) return null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(index)}
              aria-label={`${index + 1}번 ${answered ? '응답' : '미응답'}${kept ? ' · 킵' : ''}`}
              aria-current={Math.floor(index / session.pageSize) === session.page ? 'true' : undefined}
              data-answered={answered}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </>
  );
}

function UnitReference({ item }: { item?: Session['items'][number] }) {
  const [raw, setRaw] = useState('1');
  const [unit, setUnit] = useState('kW');
  const guide = item && calculationGuideFor(item);
  const conversions = {
    kW: { factor: 859.845, result: 'kcal/h' },
    kPa: { factor: 0.01, result: 'bar' },
    bar: { factor: 100, result: 'kPa' },
    'm³/h': { factor: 1 / 3600, result: 'm³/s' },
  } as const;
  const current = conversions[unit as keyof typeof conversions];
  const value = Number(raw);
  return (
    <div className="workspace-unit-reference">
      {guide?.reliable && guide.formula && (
        <p>
          <strong>{guide.formula}</strong>
        </p>
      )}
      <label>
        값 <input type="number" value={raw} onChange={(event) => setRaw(event.target.value)} />
      </label>
      <label>
        단위{' '}
        <select value={unit} onChange={(event) => setUnit(event.target.value)}>
          {Object.keys(conversions).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <output>
        {raw && Number.isFinite(value)
          ? `${Number((value * current.factor).toPrecision(7))} ${current.result}`
          : '값을 입력하세요'}
      </output>
    </div>
  );
}

function Shortcuts() {
  return (
    <dl className="workspace-shortcuts">
      <div>
        <dt>1~4</dt>
        <dd>답안 선택</dd>
      </div>
      <div>
        <dt>← / →</dt>
        <dd>문항 이동</dd>
      </div>
      <div>
        <dt>Esc</dt>
        <dd>열린 창 닫기</dd>
      </div>
      <div>
        <dt>?</dt>
        <dd>단축키 보기</dd>
      </div>
    </dl>
  );
}

export function StudySessionControls({ model }: { model: ExamSessionViewModel }) {
  const workspace = useStudyWorkspace();
  const {
    session,
    syncPhase,
    localSaveState,
    goToQuestion,
    activeSessionItem,
    pageSizeOptions,
    setSessionPageSize,
  } = model;

  function showShortcuts() {
    workspace?.show({
      id: 'shortcuts',
      tool: 'shortcuts',
      title: '단축키',
      content: <Shortcuts />,
    });
  }

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (event.key !== '?' || event.ctrlKey || event.metaKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest('input,textarea,select,[contenteditable]')) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      showShortcuts();
    }
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, [workspace?.show]);

  useEffect(() => {
    workspace?.dismissUnpinned();
  }, [session?.page, session?.pageSize, workspace?.dismissUnpinned]);

  if (!session) return null;
  const compact = session.calculationReview?.compact;
  const first = compact ? 0 : session.page * session.pageSize;
  const last = compact ? session.items.length : Math.min(first + session.pageSize, session.items.length);
  const cloudBusy =
    syncPhase === 'reading' ||
    syncPhase === 'merging' ||
    syncPhase === 'uploading' ||
    syncPhase === 'applying';
  const label =
    localSaveState === 'error'
      ? '저장 실패'
      : localSaveState === 'saving'
        ? '저장 중…'
        : cloudBusy
          ? '동기화 중'
          : syncPhase === 'complete'
            ? '동기화 완료'
            : '이 기기에 저장됨';
  return (
    <div className="study-session-controls">
      <button
        type="button"
        onClick={() =>
          workspace?.show({
            id: 'questions',
            tool: 'questions',
            title: session.mode === 'exam' ? '문제 번호 · OMR' : '문제 번호',
            content: (
              <QuestionNumbers
                session={session}
                go={(index) => {
                  goToQuestion(index);
                  workspace.close('questions');
                }}
              />
            ),
          })
        }
      >
        {first + 1}–{last}번 / 총 {session.items.length}문제
      </button>
      {session.mode === 'learn' && !compact && (
        <label className="study-page-size">
          문제 표시
          <select
            value={session.pageSize}
            onChange={(event) => {
              setSessionPageSize(Number(event.currentTarget.value));
            }}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}문제
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        onClick={() =>
          workspace?.show({
            id: 'formula',
            tool: 'formula',
            title: '공식·단위',
            content: <UnitReference item={activeSessionItem} />,
          })
        }
      >
        공식·단위
      </button>
      <button type="button" aria-label="단축키 보기" onClick={showShortcuts}>
        ?
      </button>
      <small role="status">{label}</small>
    </div>
  );
}
