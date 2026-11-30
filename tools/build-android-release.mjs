/* Android 배포를 정해진 형식으로 생성한다. */

import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { androidReleaseVersion } from './android-release-version.mjs';
import { readGitFileList } from './git-file-list.mjs';

const root = resolve(import.meta.dirname, '..');
const androidRoot = resolve(root, 'android');
const propertiesFile = resolve(androidRoot, 'signing/keystore.properties');
const gradle = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
const macJava21 = '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home';
const javaHome =
  process.env.JAVA_HOME || (process.platform === 'darwin' && existsSync(macJava21) ? macJava21 : '');

if (!javaHome) {
  console.error('Java 21을 찾지 못했습니다. JAVA_HOME을 Java 21 경로로 설정해 주세요.');
  process.exit(1);
}

if (!existsSync(propertiesFile)) {
  console.error('릴리스 서명키가 없습니다. 먼저 npm run android:key를 한 번 실행해 주세요.');
  process.exit(1);
}

const properties = Object.fromEntries(
  (await readFile(propertiesFile, 'utf8'))
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index), line.slice(index + 1)];
    })
);
const required = ['keystoreFile', 'keystorePassword', 'keyAlias', 'keyPassword'];
if (required.some((key) => !properties[key]) || !existsSync(properties.keystoreFile)) {
  console.error('Android 서명 설정이 없거나 서명키 파일을 찾지 못했습니다.');
  process.exit(1);
}

const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  ANDROID_KEYSTORE_FILE: properties.keystoreFile,
  ANDROID_KEYSTORE_PASSWORD: properties.keystorePassword,
  ANDROID_KEY_ALIAS: properties.keyAlias,
  ANDROID_KEY_PASSWORD: properties.keyPassword,
};
const { versionName: version } = androidReleaseVersion(resolve(androidRoot, 'app/src/main/assets/public'));
const sdkRoot = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
const localProperties = resolve(androidRoot, 'local.properties');
const configuredSdk = existsSync(localProperties)
  ? (await readFile(localProperties, 'utf8')).match(/^sdk\.dir=(.+)$/m)?.[1]?.replace(/\\\\/g, '\\')
  : '';
const apksigner = resolve(sdkRoot || configuredSdk || '', 'build-tools/36.0.0/apksigner');
const outputDirectory = resolve(root, 'dist');
const output = resolve(outputDirectory, `industrial-cbt-v${version}.apk`);
const tracked = await readGitFileList({ cwd: root });
const webAssets = resolve(androidRoot, 'app/src/main/assets/public');
const staging = await mkdtemp(join(tmpdir(), 'cbt-android-release-'));
try {
  // An iCloud copy can appear *after* Cap sync and block Gradle on a
  // dataless file or introduce an invalid res filename. Keep legitimate
  // numbered paths without a canonical sibling and never remove originals.
  const filter = (source) => {
    const name = basename(source);
    if (name === '.DS_Store') return false;
    const sibling = name.replace(/ (?:[2-9]|[1-9]\d+)(?=\.[^./]+$)/, '');
    return (
      sibling === name ||
      tracked.has(relative(root, source)) ||
      tracked.has(relative(webAssets, source)) ||
      !existsSync(join(dirname(source), sibling))
    );
  };
  for (const dir of ['assets', 'res']) {
    await cp(resolve(androidRoot, 'app/src/main', dir), join(staging, dir), { recursive: true, filter });
  }
  const build = spawnSync(
    gradle,
    ['--project-cache-dir', join(staging, 'project-cache'), 'assembleRelease'],
    {
      cwd: androidRoot,
      env: { ...env, CBT_ANDROID_LOCAL_RELEASE_SOURCES: staging },
      stdio: 'inherit',
    }
  );
  if (build.status !== 0) {
    process.exitCode = build.status ?? 1;
  } else {
    const source = resolve(staging, 'builds/app/outputs/apk/release/app-release.apk');
    const verification = existsSync(apksigner)
      ? spawnSync(apksigner, ['verify', '--verbose', '--print-certs', source], { env, stdio: 'inherit' })
      : undefined;
    if (verification && verification.status !== 0) {
      process.exitCode = verification.status ?? 1;
    } else {
      await mkdir(outputDirectory, { recursive: true });
      await copyFile(source, output);
      console.log(`서명된 Android APK: ${output}`);
    }
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
