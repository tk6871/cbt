import { generatePath, matchRoutes } from 'react-router';

export const studyViews = [
  'home',
  'rounds',
  'school',
  'school-cooling',
  'school-metal',
  'school-sports',
  'school-energy',
  'school-written',
  'school-forklift',
  'school-forklift-written',
  'history',
  'wrong',
  'search',
  'calculation',
  'guide',
  'coach',
  'beta',
  'showcase',
  'stats',
  'updates',
  'settings',
] as const;
export type StudyView = (typeof studyViews)[number];

const routePath = '/study/:view';
const patchReleasePath = '/study/updates/:release';
const routes = [{ path: routePath }, { path: patchReleasePath }];

export function isStudyView(value: unknown): value is StudyView {
  return studyViews.some((view) => view === value);
}
export function studyRouteFromHash(hash: string): { view: StudyView; patchRelease?: string } | undefined {
  if (!hash.startsWith('#/study/')) return;
  const match = matchRoutes(routes, hash.slice(1))?.[0];
  if (match?.params.release) return { view: 'updates', patchRelease: match.params.release };
  const view = match?.params.view;
  return isStudyView(view) ? { view } : undefined;
}

export function studyHref(view: StudyView, patchRelease?: string): string {
  const url = new URL(location.href);
  if (view === 'updates' && patchRelease) {
    url.hash = generatePath(patchReleasePath, { release: encodeURIComponent(patchRelease) });
    return url.href;
  }
  if (url.hash && !studyRouteFromHash(url.hash)) return url.href;
  url.hash = view === 'home' ? '' : generatePath(routePath, { view });
  return url.href;
}
