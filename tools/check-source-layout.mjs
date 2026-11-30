/* 직접 관리하는 코드의 파일 역할 주석과 JS·TS 실행문 배치를 검사한다. */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const trackedPaths = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
  .split('\0')
  .filter(Boolean);
const codeExtension = /\.(?:[cm]?[jt]sx?|css|py|html|java|sql|gradle|pro|properties|swift|zsh|ps1|ya?ml|toml|xml)$/;
const scriptExtension = /\.[cm]?[jt]sx?$/;
const authoredDataScripts = new Set([
  'catalog-bootstrap.js',
  'changelog-vue.js',
  'changelog.js',
  'glass-standalone.js',
  'study-start.js',
]);

function isAuthoredSource(path) {
  const [folder, ...parts] = path.split('/');
  const filename = parts.at(-1) || folder;

  // 빌드에서 덮어쓰는 번들과 좌표를 원본 소스로 검사하면 자동 생성 결과를 직접 고치게 된다.
  if (folder === 'data') return authoredDataScripts.has(filename);
  if (folder === 'src') {
    return codeExtension.test(path) && !/^(?:generatedHvac|reviewedHvac|reviewedHansol)/.test(filename);
  }
  if (folder === 'android') {
    return (
      codeExtension.test(path) &&
      !/^(?:capacitor\.build\.gradle|capacitor\.settings\.gradle|gradle-wrapper\.properties)$/.test(filename) &&
      !parts.some((part) => /^(?:drawable|mipmap)/.test(part))
    );
  }
  if (path === 'server/Dockerfile' || path === 'server/.env.example') return true;
  if (['tools', 'server', 'supabase', '.github', 'admin'].includes(folder)) return codeExtension.test(path);
  return parts.length === 0 && codeExtension.test(path) && !['sw.js', 'pnpm-lock.yaml'].includes(filename);
}

function hasRoleComment(text) {
  // 실행기와 XML·HTML 선언은 파일 첫 줄에 남길 수 있다.
  const body = text.trimStart().replace(/^(?:#![^\n]*\n|<\?xml[^>]*\?>|<!doctype[^>]*>)/i, '');
  return /^(?:\/\*|\/\/|#|--|<!--)\s*\S/.test(body.trimStart());
}

function packedStatements(path, text) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const lines = new Set();
  const lineOf = (offset) => source.getLineAndCharacterOfPosition(offset).line;

  // for 헤더의 세미콜론과 문자열은 건드리지 않고 AST에 나타난 문장 목록만 검사한다.
  function visit(node) {
    if (node.statements?.length) {
      const statements = node.statements;
      for (let index = 1; index < statements.length; index += 1) {
        const previousLine = lineOf(statements[index - 1].end - 1);
        const nextLine = lineOf(statements[index].getStart(source));
        if (previousLine === nextLine) lines.add(nextLine + 1);
      }

      if (ts.isBlock(node)) {
        const firstLine = lineOf(statements[0].getStart(source));
        const lastLine = lineOf(statements.at(-1).end - 1);
        if (lineOf(node.getStart(source)) === firstLine) lines.add(firstLine + 1);
        if (lineOf(node.end - 1) === lastLine) lines.add(lastLine + 1);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  return lines;
}

const sourceFiles = trackedPaths.filter(isAuthoredSource);
const issues = [];
for (const path of sourceFiles) {
  const text = readFileSync(join(root, path), 'utf8');
  if (!hasRoleComment(text)) issues.push(`${path}: 파일의 역할을 설명하는 주석이 필요합니다.`);
  if (scriptExtension.test(path)) {
    for (const line of packedStatements(path, text)) {
      issues.push(`${path}:${line}: 코드 블록의 실행문을 줄바꿈하세요.`);
    }
  }
}

if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked source layout in ${sourceFiles.length} authored files.`);
}
