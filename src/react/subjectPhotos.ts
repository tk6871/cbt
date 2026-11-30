/* 과목 카드에 표시할 사진과 대체 이미지 정보를 제공한다. */

import chiller from './assets/study-hall.webp';

const photos = import.meta.glob<string>('./assets/subjects/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function subjectPhoto(key: string): string {
  return photos['./assets/subjects/' + key + '.webp'] ?? chiller;
}
