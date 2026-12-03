// 경로 틀(docs/canon-restructure-plan.md 2절·2단계): 루트판의 병종 경로(path)와 병종 사전의 시험 조건에서 계산하는 칸.
// 저장하지 않는 칸 — 중급 병종·중급 시험·바닥 목표(floorLabel)·레벨업 병종·전투 병종·1부 주력 기능·투자 묶음·일정 —을 여기서 만든다.
// 루트판에 같은 이름의 손 글 칸이 있으면(계산과 다른 손 결정) 그 값을 쓴다. 병종 하나를 바꾸면 path 한 줄만 고치면 된다.
// 가져오기 없는 순수 함수(타입만)라 node가 바로 읽는다. 결과 글은 두괄식 단답형·명사형(U91).
import type { Build, BuildPart, Canon } from '../schema.ts';

const blank = (v?: string | null) => !v || v === '–' || v === '-';
/** 병종 id → 병종(없으면 던진다). */
export function classById(canon: Canon, id: string) {
  const c = canon.classes.classes.find((x) => x.id === id);
  if (!c) throw new Error(`없는 병종 id: ${id}`);
  return c;
}
export const classKo = (canon: Canon, id: string) => classById(canon, id).ko || classById(canon, id).en || id;
const tierOf = (canon: Canon, id: string) => classById(canon, id).local?.tier;
/** 시험 기능 글: "기마술 D · 검술 C / 창술 C"(필수 · 선택, 필수 안의 쉼표도 ·로). */
export function examSkills(canon: Canon, id: string): string {
  const e = classById(canon, id).local?.exam;
  if (!e) return '';
  return [blank(e.required) ? '' : e.required.replace(/, /g, ' · '), blank(e.choice) ? '' : e.choice].filter(Boolean).join(' · ');
}
/** 1부 경로의 중급 병종 id(경로에 중급직이 없으면 null). 손 글 칸 middleClass가 있으면 그것. */
export function middleClass(canon: Canon, p1?: BuildPart): string | null {
  if (!p1) return null;
  if (p1.middleClass !== undefined) return p1.middleClass;
  return p1.path.find((id) => tierOf(canon, id) === '중급직') ?? null;
}
/** 1부 레벨업 병종 id: 1부 경로 끝(손 결정 growth가 있으면 그것). */
export function growthClass(p1?: BuildPart): string | null {
  if (!p1) return null;
  return p1.growth !== undefined ? p1.growth : p1.path.at(-1) ?? null;
}
/** 1부 전투 병종 id: 레벨업 병종과 같다(손 결정 battle이 있으면 그것). */
export function battleClass(p1?: BuildPart): string | null {
  if (!p1) return null;
  return p1.battle !== undefined ? p1.battle : growthClass(p1);
}
/** 기능 이름(정본 ko). */
export const skillKo = (canon: Canon, id: string) => { const s = canon.skills.skills.find((x) => x.id === id); if (!s) throw new Error(`없는 기능 id: ${id}`); return s.ko; };
/** 1부 주력 기능 글 "창술 B · 비행술 C"의 계산값: 1부 목표 중 주력의 기능·등급. */
export function mainSkills(canon: Canon, p1?: BuildPart): string {
  return (p1?.goals || []).filter((g) => g.kind === '주력').map((g) => `${skillKo(canon, g.skill)} ${g.target}`).join(' · ');
}
/** 목표 기한 글: 손 글 when, 없으면 deadline(exam:병종 → "<병종> 시험 전", chapter:n → "n장 종료 전"). */
export function goalWhen(canon: Canon, g: { when?: string; deadline?: string }): string | undefined {
  if (g.when !== undefined) return g.when;
  const [kind, value] = (g.deadline || '').split(':');
  if (kind === 'exam') return `${classKo(canon, value)} 시험 전`;
  if (kind === 'chapter') return `${value}장 종료 전`;
  return undefined;
}
/** 바닥 목표 "Lv20·경기병"의 계산값(중급 병종이 없으면 null). */
export function floorLabel(canon: Canon, p1?: BuildPart): string | null {
  const m = middleClass(canon, p1);
  return m ? `Lv20·${classKo(canon, m)}` : null;
}
/** 투자 묶음 "시작 · 끝"의 계산값. */
export const investOf = (p?: BuildPart) => p?.invest ?? [p?.start, p?.stop].filter(Boolean).join(' · ');
/** 1부 기능 기한의 기본값. */
export const SKILLS_BY = '1부12장 주 전투 전';
/** 이 인물 사본의 경로에 있는 병종 id 전부(낡은 참조 검사용). */
export function pathClasses(b: Build): Set<string> {
  const out = new Set<string>();
  for (const p of Object.values(b.parts || {})) {
    if (!p) continue;
    for (const id of [...p.path, ...(p.optionalClasses || []), ...(p.qualificationsOnly || [])]) out.add(id);
    for (const id of [p.next, p.entry?.class, p.growth, p.battle, p.middleClass]) if (id) out.add(id);
  }
  return out;
}
