import 'server-only';
import godPlan from '@/content/data/god-service-plan.json';
import boonCatalog from '@/content/data/boon-catalog.json';
import godManifest from '@/assets/gods/manifest.json';
import weekly from '@/content/data/weekly-support.json';
import { indexCanon, loadCanon } from './canon/load';
import { personPortrait } from './portraits';
import { yuphasItem } from './yuphas';
import { displayText } from './display';
import classData from '@/content/data/yuphas-classes.json';
/**
 * 준비 탭 다섯 묶음의 자료(2026-11-27 사용자 결정 Q2, U69): 가호 봉사 · 이번 주 식사 · 시험 단계 · 장을 넘기기 전 · 바로가기.
 * 화면이 표·문서 나무를 그리지 않도록 서버에서 필요한 값만 뽑는다. 뺀 공통 기준 글은 docs/reference/prep-common.md.
 */
export type PrepFace = { name: string; portrait: string };
export type PrepExam = { ko: string; item: string; en: string | null; slug: string | null; level: number; renown: number | null; part3?: boolean; note?: string };
export type PrepPanels = {
  chain: { god: string; level: number; effect: string }[];
  queue: string | null; end: string | null; boons: { name: string; price: number }[];
  gods: { name: string; file: string; max: number; target: number }[];
  meals: { kind: 'weekly'; rows: { label: string; people: PrepFace[]; note: string }[]; waiting: PrepFace[]; next: { lord: string; target: PrepFace; text: string } | null }
    | { kind: 'text'; title: string; lines: string[] };
  exams: PrepExam[];
  before: string[];
};
/** 시험 단계 값은 병종 고르기 창과 같은 표(content/data/yuphas-classes.json licenses, yuphastemple 창 머리 값)에서 읽는다. 증서 물품 이름은 우리 이름표 이름. */
const LICENSE_ITEM: Record<string, string> = { beginner: '초급 시험 증서', specialty: '중급 시험 증서', advanced: '상급 시험 증서', elephant: '코끼리병 시험 증서', master: '최상급 시험 증서', divine: '신장직 시험 증서' };
const EXAMS: PrepExam[] = (classData.licenses as { id: string; ko: string; level: number | null; renown: number | null; part3?: boolean; single?: boolean }[])
  .filter((l) => l.id !== 'default' && l.level != null)
  .map((l) => ({ ko: l.ko, item: LICENSE_ITEM[l.id], level: l.level!, renown: l.renown, part3: !!l.part3, ...(l.single ? { note: '한 번에 1명' } : {}), en: null, slug: null }));
/** 얼굴 그림: 정본 인물 사전(content/canon/characters.json, 2026-12-04 1단계). */
const face = (name: string, part: string): PrepFace => ({ name, portrait: '/' + personPortrait(indexCanon().characterByKo.get(name)?.portrait || '', part, name) });
/** 이번 루트 봉사 순서 글(6단계 6-1): 루트판 service.gods(·left)에서 '크레르1 → 칼라3' 꼴로. 카이는 순서가 first·rest 둘이라 god-service-plan.json queue 글('미달 목표부터 → …')을 그대로 쓴다. */
const serviceQueue = (route: string) => { const sv = loadCanon().builds[route as 'cai']?.service; return sv?.gods ? `${sv.left ? '남은 ' : ''}${sv.gods.map(([g, n]) => `${g}${n}`).join(' → ')}` : undefined; };
export function prepPanels(route: string, part: string): PrepPanels {
  const prep = loadCanon().prep;
  const plan = (godPlan.routes as unknown as Record<string, { queue?: string; end?: string; boons?: [string, number][] }>)[route];
  const target = (god: string) => Math.max(0, ...godPlan.priority.filter((p) => p.god === god).map((p) => p.level));
  // '장을 넘기기 전' 세 줄·2·3부 식사 칸은 준비 탭 글 정본(content/canon/prep.json, 6단계 6-3)
  const lines = prep.before;
  let meals: PrepPanels['meals'];
  const w = part === '1' ? (weekly as unknown as Record<string, { lord: string; rows: [string, string, string, string][]; nextLord: string | null; nextTarget: string | null; nextText: string | null; recruitmentQueue?: { targets: string[] } }>)[route] : undefined;
  if (w) {
    const seen = new Set<string>(); const once = (n: string) => (seen.has(n) ? null : (seen.add(n), face(n, part)));
    const rows = w.rows.map(([label, a, b, note]) => ({ label, people: [a, b].map(once).filter((x): x is PrepFace => !!x), note: displayText(note) }));
    const waiting = (w.recruitmentQueue?.targets || []).map(once).filter((x): x is PrepFace => !!x);
    meals = { kind: 'weekly', rows, waiting, next: w.nextLord && w.nextTarget ? { lord: w.nextLord, target: face(w.nextTarget, part), text: displayText(w.nextText || '') } : null };
  } else {
    const m = prep.meals[part as '2' | '3'];
    meals = { kind: 'text', title: m.title, lines: m.lines };
  }
  const withItem = (e: PrepExam): PrepExam => { const y = yuphasItem(e.item); return { ...e, en: y?.en || null, slug: y?.slug || null }; };
  return {
    chain: godPlan.priority,
    queue: part === '1' ? serviceQueue(route) ?? plan?.queue ?? null : null, end: part === '1' && plan?.end ? displayText(plan.end) : null,
    boons: part === '1' ? (plan?.boons || []).map(([name, price]) => ({ name, price })) : [],
    gods: boonCatalog.gods.map((g) => ({ name: g.name, file: '/' + (godManifest.portraits as Record<string, { file: string }>)[g.name].file, max: g.max, target: target(g.name) })),
    meals,
    exams: EXAMS.filter((e) => part === '3' || !e.part3).map(withItem),
    before: lines,
  };
}
