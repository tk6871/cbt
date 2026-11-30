/* 모바일 환경에서 필요한 기기 표시와 동작을 초기화한다. */

document.documentElement.dataset.uiMode = 'mobile';
await import('./main');
export {};
