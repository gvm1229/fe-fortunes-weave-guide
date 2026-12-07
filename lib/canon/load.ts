// 정본 사전(content/canon/*.json)을 읽는다. 빌드(서버 코드)와 node 검사가 함께 쓴다. 모양 검사는 scripts/canon-check.mjs가 한다(여기서는 읽기만).
// node가 바로 읽으므로 @/ 경로 별칭·server-only를 쓰지 않는다. 브라우저 코드에서는 부르지 않는다(fs).
// 개발 서버에서는 읽을 때마다 파일을 다시 읽어 JSON을 고치면 바로 보인다(P05). 그 밖에서는 한 번 읽은 것을 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import type { Canon, Character, Class, Item, Skill } from './schema';

const FILES = ['skills', 'classes', 'items', 'characters'] as const;
/** 루트판 content/canon/builds/<루트>.json(2단계). schema.ts BUILD_FILES와 같다(canon-check가 비교). */
export const BUILD_ROUTE_FILES = ['theodora', 'leda', 'dietrich', 'cai'] as const;
/** 옮긴 할 일 스테이지(5단계, content/canon/chapters/<stage>.json). schema.ts CHAPTER_FILES와 같다(canon-check가 비교). 스테이지를 옮길 때 둘 다 더한다. */
export const CHAPTER_STAGES: readonly string[] = ['leda-war-plan', 'theodora-war-plan', 'dietrich-war-plan', 'cai-war-plan', 'part3-plan', 'cai-plan', 'leda-plan', 'theodora-plan', 'dietrich-plan'];
/** 1부 '교대·투자' 주의 줄 분류(6단계 6-2, 글은 루트판 summaries['1']). */
export const ROTATION = '교대·투자';
let cache: { root: string; canon: Canon } | undefined;
/** 정본 네 파일과 루트판·팀·영입. */
export function loadCanon(root: string = process.cwd()): Canon {
  if (process.env.NODE_ENV !== 'development' && cache?.root === root) return cache.canon;
  const read = (name: string) => JSON.parse(fs.readFileSync(path.join(root, 'content', 'canon', name + '.json'), 'utf8'));
  const canon = Object.fromEntries(FILES.map((f) => [f, read(f)])) as Canon;
  canon.builds = Object.fromEntries(BUILD_ROUTE_FILES.map((r) => [r, read('builds/' + r)])) as Canon['builds'];
  // 팀·영입 정본(3단계)
  canon.team = read('team'); canon.recruits = read('recruits');
  // 훈련 정본(4단계)
  canon.training = read('training');
  // 장별 골드·구매 계획 정본(4단계)
  canon.gold = read('gold');
  // 준비 탭 글 정본(6단계 6-3)
  canon.prep = read('prep');
  // 문서 트리 정본(6단계 6-4·6-6)
  canon.docs = read('docs');
  // 할 일 장 정본(5단계): 옮긴 스테이지만
  canon.chapters = Object.fromEntries(CHAPTER_STAGES.map((st) => [st, read('chapters/' + st)])) as Canon['chapters'];
  // 1부 '교대·투자' 주의 줄(6단계 6-2): 장 파일에는 빈 글("")만 두고 루트판 명단 요약 summaries['1']에서 채운다(' · ' 뒤 줄 나눔, 옛 화면 자리).
  for (const [st, file] of Object.entries(canon.chapters)) { const route = st.match(/^(theodora|leda|dietrich|cai)-plan$/)?.[1] as keyof Canon['builds'] | undefined; if (!route || !file) continue;
    const text = String(canon.builds[route].roster.summaries['1']).replaceAll(' · ', ' · \n');
    const fill = (v: unknown): void => { if (Array.isArray(v)) v.forEach(fill); else if (v && typeof v === 'object') { const o = v as { items?: unknown; category?: unknown }; if (Array.isArray(o.items)) o.items.forEach((t, i) => { const c = Array.isArray(o.category) ? o.category[i] : o.category; if (c === ROTATION && t === '') (o.items as string[])[i] = text; }); Object.values(o).forEach(fill); } };
    fill(file); }
  cache = { root, canon };
  return canon;
}
/** 정본에서 만든 값을 정본 한 벌마다 한 번만 만든다(같은 정본이면 다시 쓰고, 개발 서버에서 다시 읽으면 새로 만든다). */
export function perCanon<T>(make: (canon: Canon) => T): (canon?: Canon) => T {
  const made = new WeakMap<Canon, T>();
  return (canon = loadCanon()) => { if (!made.has(canon)) made.set(canon, make(canon)); return made.get(canon) as T; };
}
/** id로 찾기 표와 한국어 이름으로 찾기 표(지금 글·자료가 한국어 이름을 열쇠로 쓰므로). */
export const indexCanon = perCanon((canon) => {
  const by = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
  const skills: Map<string, Skill> = by(canon.skills.skills), classes: Map<string, Class> = by(canon.classes.classes), items: Map<string, Item> = by(canon.items.items), characters: Map<string, Character> = by(canon.characters.characters);
  /** 우리 자료 병종(local이 있는 것)만, 한국어 이름 → 병종. class-details.json 열쇠와 같다. */
  const classByKo = new Map(canon.classes.classes.filter((c) => c.local && c.ko).map((c) => [c.ko as string, c]));
  const characterByKo = new Map(canon.characters.characters.map((c) => [c.ko, c]));
  return { skills, classes, items, characters, classByKo, characterByKo };
});
