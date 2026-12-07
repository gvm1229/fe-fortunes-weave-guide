// 화면 자료(docs/canon-restructure-plan.md 3절·2단계). 루트판(content/canon/builds)과 사전에서 인물 카드·서랍·준비도 자료를 서버에서 만든다.
// 브라우저 부품은 여기서 만든 결과 글만 받는다(정본 JSON을 브라우저 묶음에 넣지 않는다). 초상화·yuphastemple 정보는 lib/content.ts peopleFor가 붙인다.
// 3단계(2026-12-04): 인물 목록·카드 순서(루트판 cards·order), 영입 조건·영입 배정·영입만 카드(content/canon/recruits.json), 지양 명단·인물 설명(content/canon/team.json·루트판 description)도 정본에서 읽는다.
// 팀 화면 자료(teamView·routeRosterView)도 여기서 만든다(옛 lib/team.ts의 표시 자료 HTML 뜯기를 대신함).
// node가 바로 읽으므로 @/ 경로 별칭·server-only를 쓰지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import type { Build, Canon } from './schema.ts';
import { displayTeamFile, teamWhiteFile, peopleCards, recruitAssignments, recruitOnlyCardsFile, recruitmentGatesFile, characterCopyFile } from './legacy-team.ts';
import { routeUnit, routeIntro, partTitle, partCount, TEAM_PHRASES, type RoutePart, type RouteIntro } from './templates/team.ts';
import { loadCanon, perCanon } from './load.ts';
import { textOf, phaseGoalsRoutes, unitReadinessRoutes } from './legacy-builds.ts';
import { classManifestFile } from './legacy.ts';
import { readable, readableRecord } from './readable.ts';
import { chapterGoldFile, purchasePlanFile } from './legacy-gold.ts';
import { classKo, goalWhen, skillKo } from './templates/path.ts';
import { weeklyModel, trainingSection } from './templates/training.ts';
import { stageSource, stageRoute, stagePart } from './legacy-chapters.ts';
import { deriveStages } from './derive.mjs';
import { displayText } from '../display.ts';
import { personSummary, personDetail, charioteerSkills, charioteerGoal, charioteerPart2Goal, dipWithExams, joinFromTasks, recruitOnlyReason, type Exam, type PersonData, type Summary, type DetailPair, type SkillGoal } from './templates/person.ts';

/** 표시 자료 트리(lib/content.ts Tree와 같은 모양). */
type Tree = string | { tag: string; attrs: Record<string, string>; children: Tree[] };
export type ViewRoute = 'theodora' | 'leda' | 'dietrich' | 'cai' | 'part3';
export type CheapGift = { name: string; cost: number | null; icon?: string; reaction: string; url?: string };
/** 브라우저가 받는 인물 자료. */
export type PersonView = {
  id: string; name: string; route: Exclude<ViewRoute, 'part3'>; role: string; kind: string; order: string;
  /** 정본 초상화 경로(lib/content.ts가 부에 맞는 그림으로 바꾼다). */
  portraitSrc: string; gifts: string[]; cheapGifts: CheapGift[]; classes: string[];
  joinLabel?: string; badge?: string;
  /** 지원·명성 배지. */
  recruitment: { sup?: string | number; fame?: string | number };
  summary: Summary; detail: DetailPair[];
  data: { avoid: boolean; finalClasses: string[]; next?: string; skills: SkillGoal[] };
};

const json = <T>(root: string, name: string): T => JSON.parse(fs.readFileSync(path.join(root, 'content', name + '.json'), 'utf8')) as T;
const firstSentence = (s: string) => s.split(/\.\s*/)[0];
const blank = (v?: string) => !v || v === '–' || v === '-';
const legacy = perCanon((canon) => ({ pg: JSON.parse(JSON.stringify(phaseGoalsRoutes(canon))), ur: JSON.parse(JSON.stringify(unitReadinessRoutes(canon))) }) as {
  pg: Record<string, Record<string, Record<string, { classes?: string[]; text?: string }>>>; ur: Record<string, Record<string, Record<string, unknown>>> });

/** 병종 한국어 이름 → 시험 조건(정본 병종 사전). */
export function examFor(canon: Canon, ko: string): Exam | undefined {
  const l = canon.classes.classes.find((c) => c.local && c.ko === ko)?.local;
  if (!l) return undefined;
  const e = l.exam;
  return { tier: l.tier, level: e.level, renown: e.renown, required: blank(e.required) ? '' : e.required, choice: blank(e.choice) ? '' : e.choice, unlock: blank(e.unlock) ? '' : e.unlock, weapons: l.weapons };
}
/** 루트판에서 인물 사본 한 건(한국어 이름으로). */
export function buildOf(canon: Canon, route: string, name: string): Build | undefined {
  const id = canon.characters.characters.find((c) => c.ko === name)?.id;
  return (canon.builds as Record<string, { records: Build[] }>)[route]?.records.find((b) => b.character === id);
}
/** 한 인물 사본의 그 부 육성 자료(옛 lib/character-data.ts characterData). */
export function personData(canon: Canon, route: string, name: string, part: string, avoidList: string[]): PersonData {
  const T = (s?: string | null) => (s == null ? undefined : textOf(canon, s));
  const C = (id: string) => classKo(canon, id);
  const ex = (ko: string) => examFor(canon, ko);
  const b = buildOf(canon, route, name), p = b?.parts?.[part as '1' | '2' | '3'];
  // 누조: 선더 소드 지참품 때문에 영입만 한다(2026-11-14).
  const avoid = avoidList.includes(name) || name === '누조';
  const cai = route === 'cai' ? b?.charioteer : undefined, ch = canon.builds.cai.charioteer!;
  const finalClasses = (b?.parts?.['3']?.path || []).map(C), classes = (p?.path || []).map(C);
  let skills: SkillGoal[] = [...(p?.goals || [])].sort((a, z) => (a.priority ?? 9) - (z.priority ?? 9)).map((g) => ({ skill: skillKo(canon, g.skill), target: g.target, kind: g.kind, when: T(goalWhen(canon, g)) as string, why: T(g.why) as string }));
  if (cai && part !== '3') skills = charioteerSkills(skills, part, ch.skills.map((k) => ({ skill: skillKo(canon, k.skill), target: k.target, kind: T(k.kind) as string, when: T(k.when) as string, why: T(k.why) as string })), classes, ex);
  const exams: Record<string, Exam> = {};
  for (const c of [...classes, ...finalClasses]) { const e = ex(c); if (e) exams[c] = e; }
  const steps: Record<string, string> = {};
  for (const id of p?.path || []) { const s = p?.steps?.[id]; if (!s) continue; const reason = T(s.reason) as string, r = (s.compact !== undefined ? T(s.compact) : firstSentence(reason)) || reason; if (r) steps[C(id)] = r; }
  return { avoid, finalClasses, classes, next: p?.next ? C(p.next) : undefined, skills, skillNote: T(p?.note), exams, steps,
    charioteer: cai && part !== '3' ? T(ch.reason) : undefined,
    // 전차병 시험 목표는 1부만(2부는 이미 전차병, 검토 4 M2).
    goalText: cai && part === '1' ? charioteerGoal(ex('전차병')!) : cai && part === '2' ? charioteerPart2Goal(T(b?.parts?.['2']?.text)) : undefined,
    reasonText: cai && part !== '3' ? T(cai.card) : undefined,
    caiAdvice: cai ? { dip: dipWithExams(T(cai.dip) as string, ex), part3: T(cai.part3) as string, rule: T(ch.part3) as string, weapon: T(ch.weaponNote) as string } : undefined };
}

type Gate = { route: string; [k: string]: unknown };
type GateChar = { routes: Record<string, Record<string, unknown>>; gates: Gate[] };
const ROUTE_KO: Record<string, string> = { theodora: '세오도라', leda: '레다', dietrich: '디트리히', cai: '카이' };
/** 인물 카드가 읽는 영입·설명 자료(정본에서 옛 모양으로, 정본 한 벌마다 한 번). */
const recruitData = perCanon((canon) => ({
  people: peopleCards(canon) as { id: string; name: string; route: PersonView['route']; kind: string; order: string }[],
  gates: recruitmentGatesFile(canon).characters as unknown as Record<string, GateChar>,
  assignments: recruitAssignments(canon) as { name: string; route: string; prerequisite: string; deadline: { chapter: string } }[],
  avoidList: displayTeamFile(canon).proposal.avoidDefault,
  copy: characterCopyFile(canon) as { reasons: Record<string, string>; routeReasons: Record<string, string> },
  recruitOnly: recruitOnlyCardsFile(canon).cards as { route: PersonView['route']; name: string; named?: true; chapter: string; pairs: string[]; pairs3: string[]; note?: string; badge?: string }[],
}));
/** 한 루트·부 화면의 인물 카드 전부(옛 lib/content.ts peopleFor의 자료 부분). */
export function peopleView(route: ViewRoute, part: '1' | '2' | '3', canon: Canon = loadCanon()): PersonView[] {
  const { pg, ur } = legacy(canon);
  const characters = new Map(canon.characters.characters.map((c) => [c.ko, c])), items = new Map(canon.items.items.map((i) => [i.id, i]));
  const classes = classManifestFile(canon).classes as Record<string, { file: string; tier: string; slug?: string; weapons?: string[] }>;
  // 싸게 살 수 있는 선호 선물(지원 1 영입 동료도 선물로 인연을 올린다). 같은 물품도 인물마다 반응이 다르면 reactions가 정한다(2026-11-15).
  const cheapGifts = (name: string): CheapGift[] => { const a = characters.get(name)?.affordable; return (a?.cheap || []).filter((id) => items.get(id)?.gift).map((id) => { const i = items.get(id)!, g = i.gift!; return { name: i.ko || (g.english ?? i.en as string), cost: g.cost, icon: g.icon, reaction: a!.reactions?.[id] || g.reaction, url: g.url }; }); };
  // 「비싼 선물」에는 500G 이하로 살 수 있는 물품을 빼서 싼 선물과 겹치지 않게 한다(검토 11 M2).
  const cheapCost = new Map([...canon.items.items.filter((i) => i.gift && i.ko && i.gift.cost != null).map((i) => [i.ko as string, i.gift!.cost as number] as const), ...Object.entries(canon.items.affordable.otherCosts).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, v as number] as const)]);
  const expensive = (name: string) => (characters.get(name)?.gifts || []).filter((g) => !((cheapCost.get(g) ?? Infinity) <= 500));
  const { people, gates, assignments, avoidList, copy, recruitOnly: recruitOnlyCards } = recruitData(canon);
  // 영입 조건은 표시용 문장 나누기(readable)를 한 것을 쓴다(옛 표시 자료 presentation records['recruitment-gates']와 같은 규칙). 원본 값은 gates.
  const readableGates = readable(gates) as unknown as Record<string, GateChar>;
  const characterReason = (name: string, r: string) => copy.routeReasons[`${r}:${name}`] || copy.reasons[name] || '';
  const tags = (rec: unknown) => { const g = (rec && typeof rec === 'object' ? rec : {}) as { sup?: string | number; fame?: string | number }; return { sup: g.sup, fame: g.fame }; };
  const finish = (base: Omit<PersonView, 'summary' | 'detail' | 'data' | 'recruitment'>, d: PersonData, readiness: unknown, goal: unknown, recruitment: unknown, gateList: Gate[], joinPlan?: string): PersonView => {
    const baseRoute = readiness && typeof readiness === 'object' ? (readiness as { baseRoute?: unknown }).baseRoute : undefined;
    const summary = personSummary({ name: base.name, baseRouteKo: typeof baseRoute === 'string' ? ROUTE_KO[baseRoute] : undefined, badge: base.badge, joinLabel: base.joinLabel, joinPlan, readiness, goal, data: d, reason: characterReason(base.name, base.route) }, part);
    const detail = personDetail({ data: d, readiness, goal, gates: gateList, recruitment }, part, [summary.reason, summary.join, summary.battle, ...summary.goals, ...summary.stop, ...summary.caution], classes);
    return { ...base, recruitment: tags(recruitment), summary, detail, data: { avoid: d.avoid, finalClasses: d.finalClasses, next: d.next, skills: d.skills } };
  };
  const cards = people.filter((p) => route === 'part3' || p.route === route).map((p) => {
    const goal = pg[p.route]?.[p.name]?.[part];
    const assignment = assignments.find((a) => a.name === p.name && a.route === p.route), automatic = assignment && (/자동/.test(assignment.prerequisite) || assignment.prerequisite === '진영장');
    const d = personData(canon, p.route, p.name, part, avoidList);
    const joinLabel = automatic ? (assignment.deadline.chapter === '1장' ? '시작 동료' : `자동 합류 ${assignment.deadline.chapter}`) : undefined;
    const readableGoal = goal ? readable(goal) as Record<string, unknown> : undefined;
    const goalView = d.goalText ? { ...readableGoal, text: d.goalText } : readableGoal || '미확인';
    const readiness = ur[p.route]?.[p.name] ? readable(ur[p.route][p.name]) : '미확인';
    const recruitment = readableGates[p.name]?.routes[p.route] || gates[p.name]?.routes[p.route] || '미확인';
    return finish({ id: p.id, name: p.name, route: p.route, role: buildOf(canon, p.route, p.name)?.parts?.[part]?.role || '미확인', kind: p.kind, order: p.order, portraitSrc: characters.get(p.name)?.portrait || '',
      gifts: expensive(p.name), cheapGifts: cheapGifts(p.name), classes: d.classes.length ? d.classes : goal?.classes || [], joinLabel },
    d, readiness, goalView, recruitment, readableGates[p.name]?.gates.filter((g) => g.route === p.route) || []);
  });
  // 카드가 없던 지원 대화용 영입 동료(2026-11-15 사용자 지시: 13명 모두 서랍과 선물). 육성 자료 없이 영입·대화·선물만 보인다.
  // 2026-11-15 Fable 검토 11 M3: 다른 루트에 카드가 있어도 이 루트에서 영입하면 같은 꼴의 카드를 단다.
  const recruitOnly = recruitOnlyCards.filter((c) => route === 'part3' || c.route === route).map((c) => {
    const assignment = assignments.find((a) => a.name === c.name && a.route === c.route), automatic = !!assignment && /자동/.test(assignment.prerequisite);
    const dungeon = !!c.note && /던전/.test(c.note), merge = !!c.note && /능력 융합/.test(c.note);
    // [U95] 사전 밖 1.2 새 동료(안나·신위 셋)는 카드 note가 영입 이유, 3부 합류(할 일 줄 없음), 초상화 없음.
    const reasonText = c.named ? c.note! : recruitOnlyReason({ dungeon, merge, pairs: c.pairs, pairs3: c.pairs3, part, routeKo: ROUTE_KO[c.route] });
    const d: PersonData = { ...personData(canon, c.route, c.name, part, avoidList), avoid: true, classes: [], finalClasses: [], skills: [], reasonText, noTalk: c.named && !c.pairs.length && !c.pairs3.length };
    const recruitment = readableGates[c.name]?.routes[c.route] || gates[c.name]?.routes[c.route] || '미확인';
    return finish({ id: `person-${c.route}-recruit-${c.name}`, name: c.name, route: c.route, role: '수집', kind: '보존·수집', order: c.named ? '9-99' : `9-${parseInt(c.chapter, 10)}`, portraitSrc: characters.get(c.name)?.portrait || '',
      gifts: expensive(c.name), cheapGifts: cheapGifts(c.name), classes: [], joinLabel: automatic ? `자동 합류 ${c.chapter}` : undefined, badge: c.badge || (dungeon ? '던전 회복용 영입' : undefined) },
    d, {}, {}, recruitment, readableGates[c.name]?.gates.filter((g) => g.route === c.route) || [], automatic ? undefined : c.named ? `${c.chapter}(구세편)` : joinFromTasks(c.chapter));
  });
  return [...cards, ...recruitOnly];
}
/** 한 인물 사본의 화면 자료(루트·인물 id·부). */
export function personView(route: Exclude<ViewRoute, 'part3'>, id: string, part: '1' | '2' | '3', canon: Canon = loadCanon()): PersonView | undefined {
  const ko = canon.characters.characters.find((c) => c.id === id)?.ko;
  return peopleView(route, part, canon).find((p) => p.name === ko && p.route === route && !p.id.includes('-recruit-'));
}

// ---- 팀 화면(3단계) ----
const ROUTES = ['theodora', 'leda', 'dietrich', 'cai'] as const;
/** 팀 '루트 편성' 탭 한 화면(루트·부): 루트판 명단(1부 part1Core, 2부 part2Core)의 사본마다 편성 카드. 머리는 명단 요약. */
export function routeRosterView(route: (typeof ROUTES)[number], part: '1' | '2', canon: Canon = loadCanon()): { intro: RouteIntro; part: RoutePart } {
  const f = canon.builds[route], ids = part === '1' ? f.roster.part1Core : f.roster.part2Core;
  const classes = classManifestFile(canon).classes as Record<string, { file: string; tier: string; slug?: string; weapons?: string[] }>;
  const units = ids.map((id) => { const b = f.records.find((x) => x.character === id); if (!b) throw new Error(`루트 명단 인물에 사본이 없다: ${route} ${id}`); return routeUnit(canon, route, part, b, classes, (ko) => examFor(canon, ko)); });
  return { intro: routeIntro(canon, route, ROUTE_KO[route]), part: { title: partTitle(part), count: partCount(units.length), note: TEAM_PHRASES.partNote, units } };
}
/** 융합 기준판: 그 인물의 루트판 사본이 가리키는 기준 루트(사본마다 같다, canon-check가 확인). 사본이 없으면 없음. */
export function fusionBase(canon: Canon, character: string): string | undefined {
  for (const r of ROUTES) { const b = canon.builds[r].records.find((x) => x.character === character); if (b?.base) return b.base; }
  return undefined;
}
/** 팀 화면 자료(최종 25인 격자·인물 창·루트 편성). 브라우저는 이 결과만 받는다. 시험 조건·yuphastemple 정보는 lib/team.ts가 붙인다. */
export function teamView(canon: Canon = loadCanon(), root: string = process.cwd()) {
  const t = canon.team, d = displayTeamFile(canon), K = (id: string) => canon.characters.characters.find((c) => c.id === id)!.ko;
  const units = Object.fromEntries(t.units.map((u) => {
    const x = d.units[K(u.character)] as ReturnType<typeof displayTeamFile>['units'][string] & { loss?: string };
    return [x.name, { name: x.name, role: x.role as string, class: x.class, classSlug: x.classSlug, classTier: x.classTier, portrait: x.portrait, female: x.female, favorite: x.favorite, reviewUrl: x.reviewUrl,
      classReason: x.classReason as string, overviewReason: x.overviewReason as string, growthGoal: x.growthGoal as { via: string; skill: string; rank: string; unlock: string } | null,
      displayGroupRank: x.displayGroupRank, displayPriority: x.displayPriority, loss: x.loss,
      weapons: x.weapons.map((w) => ({ label: w.label, icon: w.icon })), usableWeapons: x.usableWeapons.map((w) => ({ label: w.label, icon: w.icon })),
      specialtyIcons: x.specialtyIcons, signatureWeapons: x.signatureWeapons.map((w) => ({ name: w.name, icon: w.icon, rank: w.rank ?? '', note: w.note })),
      /** 인물 설명(팀 인물 창 '역할 설명', 없으면 병종 이유). */
      description: t.descriptions[u.character] !== undefined ? textOf(canon, t.descriptions[u.character]) : '',
      route: fusionBase(canon, u.character) }];
  }));
  const proposal = { scenarios: d.proposal.scenarios.map((s) => ({ id: s.id, title: s.title as string, swaps: s.swaps })), trials: d.proposal.trials.map((x) => ({ id: x.id, outgoing: x.outgoing, incoming: x.incoming, label: x.label as string })), roleTradeoffs: d.proposal.roleTradeoffs as Record<string, string> };
  // 백마술 책(팀 화면 '백마술' 탭)은 문서 트리 정본(content/canon/docs.json spells, 6단계 6-6).
  const sections = { spells: canon.docs.spells };
  const routeParts = Object.fromEntries(ROUTES.map((r) => { const one = routeRosterView(r, '1', canon), two = routeRosterView(r, '2', canon); return [r, { intro: one.intro, parts: { 1: one.part, 2: two.part } }]; }));
  return { baseline: d.baseline, units, proposal, sections: { spells: sections.spells }, white: teamWhiteFile(canon, true), routeParts };
}

/** 주간 훈련 계산(정본 한 벌에 한 번). */
export const trainingPlan = perCanon((canon) => weeklyModel(canon).plan());
type TrainingChapter = { title: string; blocks: { portraits: { src: string; name: string }[]; notes: Tree[] }[] };
const treeText = (n: Tree): string => (typeof n === 'string' ? n : n.children.map(treeText).join(''));
/** 장 하나의 훈련 표(트리)와 그 표의 얼굴 목록(4단계, docs/canon-restructure-plan.md). */
export function trainingView(route: string, chapter: number, canon: Canon = loadCanon()) { return trainingSection(canon, trainingPlan(canon), route, chapter); }
/**
 * 할 일 화면(옛 content/derived/checklist.json 장 목록)의 '이번 장 · 매주 훈련 조' 표를 정본 계산으로 바꾼다(4단계).
 * 표가 있는 자리는 아직 옛 표시 자료가 정한다(5단계에서 장 정본의 훈련 블록으로). 표가 있는 묶음의 얼굴 목록은 그 표의 얼굴뿐이다(canon-check가 확인).
 */
export function withTraining<C extends TrainingChapter>(route: string, chapters: C[], canon: Canon = loadCanon()): C[] {
  if (!(route in canon.builds)) return chapters;
  const heading = canon.training.table.heading;
  return chapters.map((ch) => {
    const num = Number(ch.title.match(/^(\d+)장$/)?.[1]);
    if (!canon.training.chapters.includes(num)) return ch;
    return { ...ch, blocks: ch.blocks.map((b) => {
      let faces: { src: string; name: string }[] | undefined;
      const swap = (nodes: Tree[]): Tree[] => nodes.map((n) => {
        if (typeof n === 'string') return n;
        if (n.tag === 'section' && typeof n.children[0] !== 'string' && n.children[0]?.tag === 'h4' && treeText(n.children[0]) === heading) { const v = trainingView(route, num, canon); faces = v.faces; return v.tree as Tree; }
        return { ...n, children: swap(n.children) };
      });
      const notes = swap(b.notes);
      return faces ? { ...b, notes, portraits: faces } : b;
    }) };
  });
}

/**
 * 장별 골드·구매 계획 화면 자료(4단계): 골드 정본(content/canon/gold.json)에서 옛 파일 모양을 만들고 표시 자료 records와 같은 규칙으로 문장을 나눈다
 * (옛 content/derived/presentation.json records['chapter-gold']·['purchase-plan']와 같다, canon-check가 비교).
 */
export const goldView = perCanon((canon) => ({
  gold: readableRecord(chapterGoldFile(canon)) as { routes: Record<string, unknown>; war: unknown; part3: unknown },
  purchases: readableRecord(purchasePlanFile(canon)) as { routes: Record<string, unknown>; rules: unknown },
}));

/**
 * 할 일 화면 자료(5단계): 장 정본(content/canon/chapters/<stage>.json)에서 옛 꼴 HTML을 만들고 옛 경로와 같은 변환(lib/canon/derive.mjs)을 건다.
 * 결과는 lib/content.ts의 옛 경로(chaptersForRoute·groupsFor)와 같은 모양이라 화면 부품이 그대로 그린다. 1부는 훈련 표를 정본 계산으로(withTraining).
 * 장 제목은 옛 변환이 블록 제목에서 정한 것과 장 파일의 장 제목이 같아야 한다(다르면 던짐).
 */
// 정본 한 벌마다 스테이지별로 한 번만 만든다(한 화면에서 여러 번, 첫 화면은 모든 스테이지를 부름, Fable 검토 44 L12). 결과는 고치지 않고 읽기만 한다.
const chapterViews = perCanon(() => new Map<string, ReturnType<typeof makeChapterView>>());
export function chapterView(stage: string, canon: Canon = loadCanon(), root: string = process.cwd()) {
  const memo = chapterViews(canon), key = `${root}|${stage}`;
  if (!memo.has(key)) memo.set(key, makeChapterView(stage, canon, root));
  return memo.get(key)!;
}
function makeChapterView(stage: string, canon: Canon, root: string) {
  const src = stageSource(canon, stage, root);
  const [st] = deriveStages({ stages: [src.stage] }, { groups: src.groups }) as { id: string; chapters: DerivedChapter[] }[];
  const file = canon.chapters[stage as keyof Canon['chapters']]!;
  const want = file.chapters.map((c) => c.title), got = st.chapters.map((c) => c.title);
  if (want.join('|') !== got.join('|')) throw new Error(`${stage}: 장 파일의 장 제목(${want.join(',')})이 블록 제목으로 정한 장(${got.join(',')})과 다르다`);
  const route = stageRoute(stage), chapters = stagePart(stage) === '1' ? withTraining(route, st.chapters, canon) : st.chapters;
  const groups = src.groups.map((g) => ({ ...g, title: displayText(g.title), notes: g.notes.map((n) => ({ ...n, text: displayText(n.text) })), actions: g.actions.map((a) => ({ ...a, text: displayText(a.text) })) }));
  return { chapters, groups };
}
type DerivedChapter = { title: string; event: { src: string; alt: string } | null; blocks: { id: string; group: boolean; title: string; heading: Tree[]; portraits: { src: string; name: string }[]; actions: Record<string, Tree[]>; notes: Tree[] }[]; notices?: Tree[] };
