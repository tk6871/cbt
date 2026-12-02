/* 랜덤 출제와 검수 화면에서 같은 지문·보기 순서로 중복을 찾는다. */
import type { QuestionItem } from './types';

export function stripMarkup(value?: string): string {
  const node = document.createElement('div');
  node.innerHTML = value || '';
  return (node.textContent || '').replace(/\s+/g, ' ').trim();
}

function randomQuestionSignature(item: QuestionItem): string {
  return [
    stripMarkup(item.question.text || item.question.html),
    ...item.question.choices.map((choice) => stripMarkup(choice.text || choice.html)),
  ]
    .join('|')
    .replace(/^\d+[.)\s-]*/, '')
    .replace(/[\s'"“”‘’]+/g, '')
    .toLocaleLowerCase('ko');
}

export function deduplicateRandomPool(
  items: QuestionItem[],
  onDuplicate?: (first: QuestionItem, other: QuestionItem) => void
): QuestionItem[] {
  const seen = new Map<string, QuestionItem>();
  return items.filter((item) => {
    const signature = randomQuestionSignature(item);
    if (!signature || signature.length < 8) return true;
    const first = seen.get(signature);
    if (first) {
      onDuplicate?.(first, item);
      return false;
    }
    seen.set(signature, item);
    return true;
  });
}
