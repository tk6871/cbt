/* 냉동공학 기록 id에서 공유하는 자료와 처리 규칙을 정의한다. */

export const coolingRecordPrefix = 'school-cooling::';
export const coolingRecordId = (id: string) =>
  id.startsWith(coolingRecordPrefix) ? id : `${coolingRecordPrefix}${id}`;
export const isCoolingRecord = (id: string) => id.startsWith(coolingRecordPrefix);
export const coolingOriginalId = (id: string) =>
  isCoolingRecord(id) ? id.slice(coolingRecordPrefix.length) : id;
