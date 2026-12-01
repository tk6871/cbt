/* 오프라인 미리보기에 별도 호스팅된 문항 이미지의 검증된 원본을 포함한다. */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const sha256 = (data) => createHash('sha256').update(data).digest('hex');

export async function readBankMediaManifest(root) {
  const config = JSON.parse(await readFile(resolve(root, 'data/bank-media.json'), 'utf8'));
  const response = await fetch(new URL('manifest.json', config.root));
  assert(response.ok, `문항 이미지 목록을 불러오지 못했습니다. HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(sha256(bytes), config.manifestSha256, '문항 이미지 검증 목록의 해시가 다릅니다.');
  const manifest = JSON.parse(bytes.toString('utf8'));
  assert.equal(manifest.sourceCommit, config.sourceCommit);
  assert.equal(manifest.files.length, config.fileCount);
  assert.equal(new Set(manifest.files.map(([path]) => path)).size, config.fileCount);
  assert.equal(manifest.bytes, config.bytes);
  assert.equal(manifest.files.reduce((sum, entry) => sum + entry[1], 0), config.bytes);
  return { config, manifest };
}

export async function bundleBankMedia(root, output, selectedPaths) {
  const { config, manifest } = await readBankMediaManifest(root);
  const files = selectedPaths
    ? manifest.files.filter(([path]) => selectedPaths.has(path))
    : manifest.files;
  if (selectedPaths) assert.equal(files.length, selectedPaths.size);
  async function copy([path, size, digest]) {
    assert(/^assets\/(?:problem-webp90|hvac-hansol-book)\/.+\.webp$/.test(path) && !path.split('/').includes('..'));
    const file = resolve(output, path);
    const present = await readFile(file).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (present?.length === size && sha256(present) === digest) return;
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    const image = await fetch(new URL(encoded, config.root));
    assert(image.ok, `문항 이미지 응답 오류 ${image.status} · ${path}`);
    const bytes = Buffer.from(await image.arrayBuffer());
    assert.equal(bytes.length, size, path);
    assert.equal(sha256(bytes), digest, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }

  for (let index = 0; index < files.length; index += 20) {
    await Promise.all(files.slice(index, index + 20).map(copy));
  }
}
