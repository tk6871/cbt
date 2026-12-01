/* 선택한 문항의 신고 유형과 메모를 입력받아 보낸다. */

import { useState } from 'react';
import type { QuestionIssueType } from '../../cbt/cloudSync';

export const issueTypeOptions: Array<{
  value: QuestionIssueType;
  label: string;
}> = [
  { value: 'answer', label: '정답 오류' },
  { value: 'explanation', label: '해설 오류' },
  { value: 'text-ocr', label: '글자·수식 오류' },
  { value: 'missing-image', label: '그림 없음' },
  { value: 'wrong-image', label: '그림 잘림·오류' },
  { value: 'answer-hotspot', label: '답안 클릭 영역' },
  { value: 'layout', label: '화면 배치' },
  { value: 'other', label: '기타' },
];

export function QuestionIssuePanel({
  submit,
  onSent,
}: {
  submit: (types: QuestionIssueType[], details: string) => Promise<string | null>;
  onSent: () => void;
}) {
  const [types, setTypes] = useState<QuestionIssueType[]>([]);
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="question-issue-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (sending) return;
        if (!types.length || details.trim().length < 3) {
          setError('유형을 고르고 메모를 3자 이상 써 주세요.');
          return;
        }
        setSending(true);
        setError('');
        try {
          const reason = await submit(types, details.trim());
          if (reason) setError(reason);
          else onSent();
        } catch {
          setError('전송에 실패했어요. 다시 보내 주세요.');
        } finally {
          setSending(false);
        }
      }}
    >
      <div aria-label="신고 유형" className="question-issue-types">
        {issueTypeOptions.map((option) => (
          <button
            type="button"
            key={option.value}
            aria-pressed={types.includes(option.value)}
            className={types.includes(option.value) ? 'active' : undefined}
            onClick={() =>
              setTypes((previous) =>
                previous.includes(option.value)
                  ? previous.filter((type) => type !== option.value)
                  : [...previous, option.value]
              )
            }
          >
            {option.label}
          </button>
        ))}
      </div>
      <label>
        <span>메모</span>
        <textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          rows={3}
          maxLength={1500}
        />
      </label>
      {error && (
        <p className="question-issue-error" role="alert">
          {error}
        </p>
      )}
      <footer>
        <button type="submit" disabled={sending}>
          {sending ? '보내는 중…' : '보내기'}
        </button>
      </footer>
    </form>
  );
}
