/* 공개 릴리스에서 보존하는 문제·채점 자료를 기존 운영본의 해시와 대조한다. */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export function verifyProtectedInputs() {
  const baseline = JSON.parse(readFileSync('tools/protected-public-release.json', 'utf8'));
  const entries = Object.entries(baseline.files);
  for (const [path, expected] of entries) {
    const bytes = readFileSync(path);
    const actual = createHash('sha256').update(bytes).digest('hex');
    assert.equal(actual, expected, path + ' differs from the verified public release ' + baseline.sourceCommit);
  }
  return entries.length;
}
