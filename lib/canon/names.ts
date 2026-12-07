// 맨이름 찾기(docs/canon-restructure-plan.md 1절 검사 "맨이름 금지", 2단계). 참조 글에서 참조 밖 글에 사전 이름(인물·병종·기능·물품)이 그대로 있으면 찾아낸다.
// 이름 앞이 한글·영문이면 다른 낱말의 일부로 보고 넘긴다(조사는 뒤에 붙으므로 뒤는 보지 않는다). 물품은 id가 한국어 이름인 것만 본다.
// 가져오기 없는 순수 함수(타입만).
import type { Canon } from './schema.ts';

export type NameHit = { name: string; ref: string };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cache = new WeakMap<Canon, { re: RegExp; ref: Map<string, string> }>();
/** 이름 → 참조 머리(c:id·class:id·skill:id·item:id)와 긴 이름 먼저 찾는 정규식. */
export function nameIndex(canon: Canon) {
  let x = cache.get(canon);
  if (!x) {
    const names: [string, string][] = [];
    for (const c of canon.characters.characters) names.push([c.ko, `c:${c.id}`]);
    for (const c of canon.classes.classes) if (c.ko) names.push([c.ko, `class:${c.id}`]);
    for (const s of canon.skills.skills) names.push([s.ko, `skill:${s.id}`]);
    for (const i of canon.items.items) if (i.ko && i.ko === i.id) names.push([i.ko, `item:${i.id}`]);
    names.sort((a, b) => b[0].length - a[0].length);
    x = { re: new RegExp(`(?<![가-힣A-Za-z])(${names.map((n) => esc(n[0])).join('|')})`, 'g'), ref: new Map(names) };
    cache.set(canon, x);
  }
  return x;
}
/** 맨글 조각에서 사전 이름. */
export function bareNames(text: string, canon: Canon): NameHit[] {
  const { re, ref } = nameIndex(canon);
  // 동사 "나타나다"의 '나타'는 인물 나타가 아니다(레다 1부 "나타난"·"나타나면", Fable 검토 53 L5)
  return [...text.matchAll(re)].filter((m) => !(m[1] === '나타' && /^[나난낸났내날냈]/.test(text.slice((m.index ?? 0) + 2)))).map((m) => ({ name: m[1], ref: ref.get(m[1]) as string }));
}
