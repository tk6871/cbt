/* 빌드에서 쓰는 Zod 구문 호환 플러그인의 TypeScript 타입을 선언한다. */

import type { Plugin } from 'vite';
export function normalizeZodComment(code: string, id: string): { code: string; map: null } | null;
export function zodCommentCompat(): Plugin;
