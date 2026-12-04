// 표시용 문장 나누기(scripts/readability.mjs가 이 파일의 spaceAmounts·sentences·readableRecord를 가져다 쓴다, 4단계부터 한 벌). 옛 표시 자료(content/derived/presentation.json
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
/**
 * 표시 자료 records 한 벌(scripts/readability.mjs readableRecord와 같은 규칙): readable에 더해, 장 배열은 두 장 이상에 같은 메모를 맨 앞 장의 $sharedNotes로 모으고
 * 장마다 나머지를 $notes로, 장 객체는 항목·추가 비용을 $goldRows(optional·조건 표 conditionTags)로 붙인다. 4단계(장별 골드·구매 계획 화면 자료).
 */
export function readableRecord(value: unknown): unknown {
  if (typeof value === 'string') return readable(value);
  if (Array.isArray(value)) {
    const result = value.map(readableRecord) as Record<string, unknown>[];
    if (value.length && value.every((v) => v && typeof v === 'object' && 'chapter' in v && Array.isArray((v as { items?: unknown }).items))) {
      const counts = new Map<string, number>();
      for (const v of result) for (const note of (v.notes as unknown[]) || []) counts.set(JSON.stringify(note), (counts.get(JSON.stringify(note)) || 0) + 1);
      const shared = new Map<string, unknown>();
      for (const v of result) v.$notes = ((v.notes as unknown[]) || []).filter((note) => { const key = JSON.stringify(note); if ((counts.get(key) as number) > 1) { shared.set(key, note); return false; } return true; });
      result[0].$sharedNotes = [...shared.values()];
    }
    return result;
  }
  if (value && typeof value === 'object') {
    const v = value as Record<string, unknown>, result: Record<string, unknown> = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, readableRecord(x)]));
    if ('chapter' in v && Array.isArray(v.items) && Array.isArray(v.extras)) {
      type Row = { label: string; note?: string };
      result.$goldRows = [...(v.items as Row[]).map((r) => ({ ...r, optional: false })), ...(v.extras as Row[]).map((r) => ({ ...r, optional: true }))]
        .map((row) => ({ ...(readableRecord(row) as object), conditionTags: [...new Set((row.label + ' ' + (row.note || '')).match(/(?:명성|지원)\s*\d+|\d{1,2}\/\d{1,2}/g) || [])] }));
    }
    return result;
  }
  return value;
}
