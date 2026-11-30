/* 문제은행을 요청하고 로딩 중인 응답과 저장된 자료를 재사용한다. */

import { QueryClient } from '@tanstack/react-query';
import type { Catalog } from './types';

const catalogQueries = new QueryClient();
export function queryBank(base: string, key: string, read: () => Promise<Catalog>) {
  return catalogQueries.fetchQuery({
    queryKey: ['catalog', base, key],
    queryFn: read,
    staleTime: Infinity,
    retry: false,
  });
}
