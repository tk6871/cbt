/* 별도 호스팅된 문항 이미지 URL과 저장에 쓰는 원래 파일 키를 연결한다. */

import bankMedia from '../../data/bank-media.json' with { type: 'json' };

export function isBankMediaPath(path: string): boolean {
  return /^assets\/(?:problem-webp90|hvac-hansol-book)\/.+\.webp$/i.test(path);
}

export function bankMediaUrl(path: string): string {
  return bankMedia.root + path.split('/').map(encodeURIComponent).join('/');
}

export function bankMediaPath(url: string): string | undefined {
  if (!url.startsWith(bankMedia.root)) return;
  try {
    const path = decodeURIComponent(url.slice(bankMedia.root.length).split(/[?#]/)[0]!);
    if (isBankMediaPath(path)) return path;
  } catch {
    // 잘못 인코딩된 주소는 저장된 문항 키를 바꾸지 않는다.
  }
}
