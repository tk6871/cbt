/* Pages에 게시할 파일의 경로, 누락과 배포 용량을 검사한다. */

import { lstat, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { readGitFileList } from './git-file-list.mjs';
import { readBankMediaManifest } from './bundle-bank-media.mjs';

const entryFiles = new Set([
  'index.html',
  'next.html',
  'jewelry.html',
  'admin.html',
  'recovery.html',
  'calculator.html',
  'calculator.css',
  'calculator.js',
  'cloud-config.js',
  'manifest.webmanifest',
  'jewelry.webmanifest',
  'sw.js',
]);
const publicFolders = ['admin/', 'assets/', 'data/', 'modern/', 'output/pdf/', 'vendor/'];
const isPublicFile = (file) =>
  entryFiles.has(file) || publicFolders.some((prefix) => file.startsWith(prefix));
const maxBytes = 900_000_000;
const site = resolve(process.argv[2] ?? '_site');
const present = new Set();
let bytes = 0;

async function inspect(directory = '') {
  const entries = await readdir(join(site, directory), { withFileTypes: true });
  for (const entry of entries) {
    const file = directory ? `${directory}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      await inspect(file);
      continue;
    }
    if (!entry.isFile() || !isPublicFile(file)) {
      throw new Error(`Pages 산출물에 운영 경로 외 파일이 포함되어 있습니다: ${file}`);
    }
    present.add(file);
    bytes += (await lstat(join(site, file))).size;
  }
}

await inspect();

// 정적 링크와 동적으로 찾는 문항 이미지가 모두 들어 있어야 한다.
const expected = [...(await readGitFileList())].filter(isPublicFile);
const missing = [...new Set([...entryFiles, ...expected])].filter((file) => !present.has(file));
if (missing.length) {
  throw new Error(
    `Pages 산출물에서 운영 파일 ${missing.length}개가 누락됐습니다: ${missing.slice(0, 12).join(', ')}`
  );
}
if (bytes > maxBytes) {
  throw new Error(`Pages 산출물이 ${maxBytes.toLocaleString('en-US')}바이트 예산을 초과했습니다: ${bytes}`);
}
const { manifest } = await readBankMediaManifest(resolve(import.meta.dirname, '..'));
console.log(`별도 호스팅 문항 이미지 ${manifest.files.length.toLocaleString('en-US')}개 검증 목록 확인`);
console.log(
  `Pages 운영 파일 ${present.size.toLocaleString('en-US')}개 · ${(bytes / 1_000_000).toFixed(1)} MB`
);
