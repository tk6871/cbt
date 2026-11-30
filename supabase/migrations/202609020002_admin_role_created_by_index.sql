-- 관리자 역할을 등록한 계정으로 찾는 조회에 필요한 색인을 추가한다.

create index if not exists admin_role_members_created_by_idx on public.admin_role_members (created_by)
where
  created_by is not null;
