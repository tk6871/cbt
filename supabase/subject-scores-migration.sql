-- 시험 결과에 과목별 점수를 저장할 구조를 추가한다.

alter table public.exam_results
  add column if not exists subject_scores jsonb not null default '[]'::jsonb;
