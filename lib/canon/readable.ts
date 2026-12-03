// 표시용 문장 나누기(scripts/readability.mjs의 spaceAmounts·sentences·readableRecord 글 부분과 같은 규칙). 옛 표시 자료(content/derived/presentation.json
// records)가 하던 일을 화면 자료(lib/canon/views.ts)가 정본에서 바로 한다. 가져오기 없는 순수 함수.
export type Prose = { $prose: string[] };
export type Readable = string | Prose | number | boolean | null | undefined | Readable[] | { [k: string]: Readable };
export const spaceAmounts = (text: string) => text
  .replace(/(\d[\d,]*G)(?=[가-힣A-Za-z+])/g, '$1 ')
  .replace(/([.!?。])(?=[가-힣])/g, '$1 ')
  .replace(/([가-힣][.!?。])(?=\d)/g, '$1 ')
  .replace(/(명성|지원)(?=\d)/g, '$1 ');
export function sentences(text: string) {
  return text.split(/(?<=[.!?。])\s+|(?<=[.!?。])(?=[가-힣])|(?<=[가-힣][.!?。])(?=\d)/u).filter((s) => s.trim());
}
/** 글은 금액 띄어쓰기 뒤 여러 문장이거나 100자를 넘으면 {$prose}로, 배열·객체는 안쪽까지. */
export function readable(value: unknown): Readable {
  if (typeof value === 'string') { const text = spaceAmounts(value), parts = sentences(text); return parts.length > 1 || text.length > 100 ? { $prose: parts } : text; }
  if (Array.isArray(value)) return value.map(readable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, readable(v)]));
  return value as Readable;
}
