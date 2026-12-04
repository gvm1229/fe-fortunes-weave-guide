// 팀 화면 틀(docs/canon-restructure-plan.md 2절·3단계): 루트 편성 카드(옛 lib/team.ts가 표시 자료 HTML을 뜯어 만들던 것)와 백마술 강조.
// 루트판(content/canon/builds)과 팀 정본(content/canon/team.json)에서 만든다. 화면 자료는 lib/canon/views.ts routeRosterView가 이 틀로 만든다.
// [U91] 틀이 새로 만드는 문장은 두괄식 단답형·명사형. 손 글(루트판 편성 이유·목표 글·명단 요약)은 그대로 쓰고 띄어쓰기만 맞춘다.
// 가져오기는 타입과 순수 함수만(node가 바로 읽는다).
import type { Build, Canon } from '../schema.ts';
import { textOf } from '../legacy-builds.ts';
import { parseRefs } from '../refs.ts';
import { charioteerGoal, charioteerPart2Goal, type Exam } from './person.ts';
import { classKo } from './path.ts';

export type RouteSpell = { id: string; name: string; rank: string; title: string };
export type RouteWhite = { allowed: boolean; title: string; spells: RouteSpell[]; notes: string[] };
export type RouteUnit = { name: string; portrait: string; reason: string; className: string; classTier: string; classSlug?: string; weapons: { skill: string; icon: string }[]; white?: RouteWhite; goal: string[] };
export type RoutePart = { title: string; count: string; note: string; units: RouteUnit[] };
export type RouteIntro = { title: string; priority: string[]; notes: string[] };

/** 고정 문장(명사형, U91). */
export const TEAM_PHRASES = {
  partNote: '이야기 출격은 실제 칸에 맞춰 선택 · 추가 동료는 기능과 역할이 준비됐을 때 교대',
  whiteCore: '핵심 백마술',
  whiteSwap: '백마술 · 병종 변경 시',
  whiteBlocked: '현재 병종에서는 사용 불가',
} as const;
export const partTitle = (part: string) => `${part}부 우선 전력`;
export const partCount = (n: number) => `${n}명 후보`;
export const introTitle = (routeKo: string) => `${routeKo} · 완성 편성`;

/** 손 글의 화면 띄어쓰기(옛 편성 카드 글과 같게): 한글 바로 뒤 숫자, 쉼표 바로 뒤 한글 앞에 한 칸. 백마법 → 백마술. */
/** 쉼표 바로 뒤 한글 앞에 한 칸(옛 표시 자료 HTML 글의 띄어쓰기). 훈련 표(templates/training.ts)도 쓴다. */
export const commaSpace = (text: string) => text.replace(/,(?=[가-힣])/g, ', ');
export const spaced = (text: string) => commaSpace(text.replace(/([가-힣])(?=\d)/g, '$1 ')).replaceAll('백마법', '백마술');
/** 문장이 셋 이상이면 문장마다 한 줄(옛 표시 자료의 문장 목록 규칙과 같음). */
export const lines = (text: string) => { const parts = text.split(/(?<=[.!?])\s+/).filter((s) => s.trim()); return parts.length > 2 ? parts : [text]; };

/** 백마술 강조: 병종이 백마술을 쓰면 핵심 백마술, 못 쓰면 병종 변경 시(메모 + 인물 메모). 팀 정본 white에 없는 인물은 없음. */
export function whiteOf(canon: Canon, character: string, classWeapons: string[]): RouteWhite | undefined {
  const w = canon.team.white[character];
  if (!w) return undefined;
  const allowed = classWeapons.includes('백마술');
  const spells = w.spells.map((s) => { const it = canon.items.items.find((i) => i.id === s.item); if (!it?.slug) throw new Error(`백마술 물품 slug 없음: ${s.item}`); return { id: it.slug, name: it.ko || it.id, rank: s.rank, title: textOf(canon, s.purpose) }; });
  const notes = [...(allowed ? [] : [TEAM_PHRASES.whiteBlocked]), ...(w.note ? [textOf(canon, w.note)] : [])];
  return { allowed, title: allowed ? TEAM_PHRASES.whiteCore : TEAM_PHRASES.whiteSwap, spells, notes };
}

type ClassRow = { file: string; tier: string; slug?: string; weapons?: string[] };
/** 루트 편성 카드 한 장. 병종 = 그 부 레벨업 병종(손 결정 growth, 없으면 경로 끝), 이유 = 카이 전차병 팀 글 → 부별 편성 이유 → 사본 이유 → 명단 이유. */
export function routeUnit(canon: Canon, route: string, part: '1' | '2', b: Build, classes: Record<string, ClassRow>, exam: (ko: string) => Exam | undefined): RouteUnit {
  const ch = canon.characters.characters.find((c) => c.id === b.character)!, p = b.parts?.[part];
  const classId = p ? (p.growth ?? p.path.at(-1)) : b.plan?.path?.at(-1);
  if (!classId) throw new Error(`루트 편성 병종 없음: ${route} ${b.character} ${part}부`);
  const className = classKo(canon, classId), row = classes[className];
  if (!row) throw new Error(`병종 그림 목록에 없는 병종: ${className}`);
  const weapons = (row.weapons || []).map((k) => { const s = canon.skills.skills.find((x) => x.ko === k); if (!s) throw new Error(`없는 기능: ${k}`); return { skill: k, icon: s.icon }; });
  const T = (s?: string) => (s === undefined ? undefined : textOf(canon, s));
  const charioteer = route === 'cai' && !!b.charioteer;
  const reason = spaced(T((charioteer ? b.charioteer!.team : undefined) ?? p?.reason ?? b.reason ?? b.plan?.roleReason) || '');
  const text = T(p?.text);
  let goal: string[];
  // 카이 루트 전차병: 1부는 전차병 시험 조건, 2부는 "… 기준판에 레벨업 배분"을 "전차병으로 레벨업"으로(인물 카드와 같은 틀, 검토 4 M2).
  if (charioteer && part === '1') goal = [charioteerGoal(exam('전차병')!)];
  else if (charioteer) goal = lines(spaced(charioteerPart2Goal(text) ?? text ?? ''));
  else if (text !== undefined) goal = lines(spaced(text));
  else { const e = exam(className); goal = e ? [[e.required, /^\d/.test(e.level) ? `권장 Lv${e.level}` : '', /^\d/.test(e.renown) ? `명성 ${e.renown}` : ''].filter(Boolean).join(' · ')] : []; }
  // 카드의 백마술 메모는 백마법 → 백마술(팀 인물 창 트리는 옛 표시 자료 그대로 둔다).
  const white = whiteOf(canon, b.character, row.weapons || []);
  return { name: ch.ko, portrait: ch.portrait, reason, className, classTier: row.tier, classSlug: row.slug, weapons, white: white && { ...white, notes: white.notes.map((n) => n.replaceAll('백마법', '백마술')) }, goal: goal.filter(Boolean) };
}
/** 루트 편성 머리: 명단 요약(1부 요약 글)의 "… 우선" 앞 인물과 나머지 줄. */
export function routeIntro(canon: Canon, route: string, routeKo: string): RouteIntro {
  const summary = canon.builds[route as keyof Canon['builds']].roster.summaries['1'];
  const [head, ...rest] = summary.split(' · ');
  const priority = parseRefs(head).filter((k) => k.t === 'person').map((k) => canon.characters.characters.find((c) => c.id === (k as { id: string }).id)!.ko);
  return { title: introTitle(routeKo), priority, notes: rest.map((s) => spaced(textOf(canon, s)).trim()).filter(Boolean) };
}
