/* 관리 앱의 초기 환경을 설정하고 React 진입점을 마운트한다. */

// Unique entry basename keeps admin.css distinct from the learner main.css.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminApp } from './App';
import './admin.css';
import '../react/materials.css';

createRoot(document.getElementById('admin-app')!).render(createElement(AdminApp));

function syncAppearance() {
  document.documentElement.dataset.dynamicUi =
    localStorage.getItem('unified-cbt-dynamic-ui') === 'false' ? 'off' : 'on';
  const mode = localStorage.getItem('unified-cbt-theme') || 'dark';
  const dark = mode === 'system' ? matchMedia('(prefers-color-scheme:dark)').matches : mode === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
syncAppearance();
addEventListener('storage', syncAppearance);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', syncAppearance);
