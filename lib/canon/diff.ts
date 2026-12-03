// 깊은 비교 결과를 줄 목록으로(재생성 자체 검사와 허용 목록 content/canon/migration-allow.json이 쓴다). 가져오기 없는 순수 함수.
export type DiffLine = { path: string; before: unknown; after: unknown };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** before(지금 파일)와 after(정본에서 만든 것)의 다른 곳. 배열은 같은 자리끼리, 길이가 다르면 넘치는 자리를 따로 적는다. */
export function deepDiff(before: unknown, after: unknown, path = ''): DiffLine[] {
  if (Array.isArray(before) && Array.isArray(after)) {
    // 원소가 모두 글·숫자인 배열(병종 경로 등)은 한 줄로 비교한다(한 줄 = 한 사실).
    if ([...before, ...after].every((x) => !x || typeof x !== 'object')) return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ path, before, after }];
    const out: DiffLine[] = [];
    for (let i = 0; i < Math.max(before.length, after.length); i++) out.push(...deepDiff(before[i], after[i], `${path}[${i}]`));
    return out;
  }
  if (isObj(before) && isObj(after)) {
    const out: DiffLine[] = [];
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) out.push(...deepDiff(before[k], after[k], path ? `${path}.${k}` : k));
    return out;
  }
  return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ path, before, after }];
}
