// 루트판 → 옛 파일 모양(docs/canon-restructure-plan.md 2단계). 옛 파일을 지우기(7단계) 전까지 scripts/canon-check.mjs가 이 결과와 지금 파일을 비교하고,
// 다른 곳은 content/canon/migration-allow.json에 적힌 것과 정확히 같아야 한다(재생성 자체 검사).
// lib/canon/templates/training.ts(주간 훈련 계산)도 이 함수로 루트판에서 옛 모양(목표·경로·준비도·역할)을 만들어 읽는다.
// 루트판이 맡는 칸만 만든다: 인물별 칸과 루트 명단 칸. 파일 머리(version·rules·sources 등), roster-plan collectOnly(3단계 영입),
// starter-handoffs의 루트 전체 규칙·근거·지원 순서(인계 글·장 칸은 4단계부터 roster.handoff), class-path-reasons의 병종 공통 칸(성장·이동·마스터 보상·출처·다음 시험)은 아직 옛 파일에만 있다.
import type { Build, Canon } from './schema.ts';
import { parseRefs, plainText } from './refs.ts';
import { battleClass, classKo, floorLabel, goalWhen, growthClass, investOf, mainSkills, middleClass, examSkills, skillKo, SKILLS_BY } from './templates/path.ts';

const PARTS = ['1', '2', '3'] as const;
const opt = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
/** 참조 글 → 맨글. */
export const textOf = (canon: Canon, s: string, where = '') => plainText(parseRefs(s, where), canon);
const ko = (canon: Canon, id: string) => { const c = canon.characters.characters.find((x) => x.id === id); if (!c) throw new Error(`없는 인물 id: ${id}`); return c.ko; };
const routes = (canon: Canon) => Object.values(canon.builds);
/** 인물 육성 칸(parts)과 합류 칸이 있는 사본만(명단 전용 인물 제외). */
const full = (b: Build): b is Build & { parts: NonNullable<Build['parts']> } => !!b.parts && !!b.join;
const firstSentence = (s: string) => s.split(/\.\s*/)[0];

function make(canon: Canon) {
  const T = (s: string | undefined | null) => (s == null ? s : textOf(canon, s)) as string;
  const C = (id: string) => classKo(canon, id);
  const Cn = (id: string | null) => (id == null ? null : C(id));
  return { T, C, Cn };
}

/** content/data/phase-goals.json routes */
export function phaseGoalsRoutes(canon: Canon) {
  const { T, C, Cn } = make(canon);
  return Object.fromEntries(routes(canon).map((f) => [f.route, Object.fromEntries(f.records.filter(full).map((b) => {
    const p = b.parts, part = (k: '1' | '2' | '3') => p[k]!;
    return [ko(canon, b.character), {
      1: opt({ classes: part('1').path.map(C), text: T(part('1').text), entryClass: part('1').entry && Cn(part('1').entry!.class), entryTier: part('1').entry?.tier, entryBasis: T(part('1').entry?.basis),
        pathNotes: part('1').pathNotes?.map(T), qualificationsOnly: part('1').qualificationsOnly?.map(C), optionalClasses: part('1').optionalClasses?.map(C) }),
      2: opt({ classes: part('2').path.map(C), text: T(part('2').text), next: part('2').next && C(part('2').next!) }),
      3: opt({ classes: part('3').path.map(C), text: T(part('3').text), optionalClasses: part('3').optionalClasses?.map(C) }),
      fusion: T(b.fusion), usage: T(b.usage),
      investmentByPhase: Object.fromEntries(PARTS.map((k) => [k, T(investOf(p[k]))])),
      usageByPhase: Object.fromEntries(PARTS.map((k) => [k, T(p[k]!.use)])),
    }];
  }))]));
}
/** content/data/training-priorities.json routes */
export function trainingPrioritiesRoutes(canon: Canon) {
  const { T } = make(canon);
  return Object.fromEntries(routes(canon).map((f) => [f.route, Object.fromEntries(f.records.filter(full).map((b) => [ko(canon, b.character), opt({
    ...Object.fromEntries(PARTS.map((k) => { const p = b.parts[k]!; return [k, {
      goals: (p.goals || []).map((g) => opt({ skill: skillKo(canon, g.skill), target: g.target, kind: g.kind, when: T(goalWhen(canon, g)), why: T(g.why), priority: g.priority })),
      note: T(p.note), investmentGate: T(p.gate ?? investOf(p)),
    }]; })),
    source: b.sources?.training,
  })]))]));
}
/** content/data/unit-readiness.json routes */
export function unitReadinessRoutes(canon: Canon) {
  const { T, C, Cn } = make(canon);
  return Object.fromEntries(routes(canon).map((f) => [f.route, Object.fromEntries(f.records.filter(full).map((b) => {
    const p = b.parts, p1 = p['1']!, j = b.join!, mid = middleClass(canon, p1);
    const lanes = Object.fromEntries(PARTS.map((k) => [k, T(p[k]!.lane)])), schedules = Object.fromEntries(PARTS.map((k) => [k, T(p[k]!.schedule ?? p[k]!.use)]));
    return [ko(canon, b.character), {
      kind: b.kind, baseRoute: b.base, merge: T(b.merge), reason: T(b.reason), supportStartChapter: j.support, joinTargetChapter: j.chapter, joinPlan: T(j.plan), joinIsPlanningTarget: j.planning,
      schedule: schedules['1'], floorRequired: b.floorRequired,
      floorLabel: p1.floor !== undefined ? T(p1.floor) : floorLabel(canon, p1),
      middleClass: Cn(mid), middleExam: p1.middleExam !== undefined ? T(p1.middleExam) : mid ? examSkills(canon, mid) : null,
      middleBy: T(p1.middleBy), skillsBy: p1.skillsBy !== undefined ? T(p1.skillsBy) : SKILLS_BY,
      part1Skills: p1.skills !== undefined ? T(p1.skills) : mainSkills(canon, p1),
      starts: Object.fromEntries(PARTS.map((k) => [k, T(p[k]!.start)])), stops: Object.fromEntries(PARTS.map((k) => [k, T(p[k]!.stop)])),
      growthClass: Cn(growthClass(p1)), battleClass: Cn(battleClass(p1)), swapReason: T(b.swap), source: b.sources?.readiness, final25: b.final25,
      joinSteps: j.steps.map(T), investmentLane: lanes['1'], investmentLaneByPhase: lanes, scheduleByPhase: schedules,
    }];
  }))]));
}
/** content/data/roster-selection.json의 routes와 capacities */
export function rosterSelectionParts(canon: Canon) {
  const { T } = make(canon);
  const names = (ids: string[]) => ids.map((id) => ko(canon, id));
  return {
    routes: Object.fromEntries(routes(canon).map((f) => [f.route, {
      summaries: Object.fromEntries(Object.entries(f.roster.summaries).map(([k, v]) => [k, T(v)])),
      people: Object.fromEntries(f.records.filter(full).map((b) => [ko(canon, b.character), opt({
        roles: Object.fromEntries(PARTS.map((k) => [k, b.parts[k]!.role])),
        reasons: Object.fromEntries(PARTS.map((k) => [k, T(b.parts[k]!.reason ?? b.reason)])),
        routeExclusive: b.exclusive, recruitDecision: T(b.join!.decision ?? b.join!.plan), source: b.sources?.selection,
        investmentByPhase: Object.fromEntries(PARTS.map((k) => [k, T(b.parts[k]!.selectionInvest ?? investOf(b.parts[k]))])),
      })])),
      part1Core: names(f.roster.part1Core), part2Core: names(f.roster.part2Core), part2Development: names(f.roster.part2Development),
    }])),
    capacities: Object.fromEntries(routes(canon).map((f) => [f.route, f.roster.capacities])),
  };
}
/** content/data/roster-plan.json(collectOnly 제외) */
export function rosterPlanFile(canon: Canon) {
  const { T, C } = make(canon);
  return routes(canon).map((f) => {
    const rp = f.roster.plan;
    return { id: f.route, name: T(rp.name), count: T(rp.count), intro: T(f.roster.summaries['1']), support: T(rp.support), omit: T(rp.omit),
      rows: rp.rows.map((id) => {
        const b = f.records.find((r) => r.character === id)!, pl = b.plan || {}, p1 = b.parts?.['1'];
        return opt({ name: ko(canon, id), role: pl.role ?? p1?.role, path: (pl.path ?? p1?.path ?? []).map(C), aim: T(pl.aim), recruitment: T(pl.recruitment), preparation: T(pl.preparation),
          pathMeaning: T(pl.pathMeaning), joinPolicy: T(pl.joinPolicy), lowerMasteryRequired: pl.lowerMasteryRequired, roleReason: T(pl.roleReason ?? b.reason), recruitmentMode: pl.recruitmentMode });
      }) };
  });
}
/** content/cai-charioteer.json */
export function caiCharioteerFile(canon: Canon) {
  const { T, C } = make(canon);
  const f = canon.builds.cai, g = f.charioteer!;
  return { decided: T(g.decided), source: g.source, reason: T(g.reason), excluded: g.excluded.map((id) => ko(canon, id)),
    skills: g.skills.map((s) => ({ skill: skillKo(canon, s.skill), target: s.target, kind: T(s.kind), when: T(s.when), why: T(s.why) })),
    people: Object.fromEntries(f.records.filter((b) => b.charioteer).map((b) => { const ch = b.charioteer!, p = b.parts!; return [ko(canon, b.character), opt({
      1: { classes: p['1']!.path.map(C) }, 2: opt({ classes: p['2']!.path.map(C), next: p['2']!.next && C(p['2']!.next!) }),
      advice: { dip: T(ch.dip), part3: T(ch.part3) }, reason: ch.card !== undefined ? { card: T(ch.card), team: T(ch.team) } : undefined }) ]; })),
    research: T(g.research), part3: T(g.part3), weaponNote: T(g.weaponNote), alexandra: T(g.alexandra) };
}
/** content/data/class-path-reasons.json routes 중 루트판이 맡는 칸(병종·꼬리표·목적·이유·생략·마스터 표시·짧은 이유, 부의 mode·emptyReason). */
export function classPathReasonParts(canon: Canon) {
  const { T, C } = make(canon);
  return Object.fromEntries(routes(canon).map((f) => [f.route, Object.fromEntries(f.records.filter(full).map((b) => [ko(canon, b.character), Object.fromEntries(PARTS.map((k) => {
    const p = b.parts[k]!;
    return [k, opt({ mode: p.mode, steps: p.path.filter((id) => p.steps?.[id]).map((id) => { const s = p.steps![id];
      return { class: C(id), label: T(s.label), purposes: s.purposes.map(T), reason: T(s.reason), skip: T(s.skip), masterPurpose: s.masterPurpose, masterRequired: s.masterRequired, compact: { reason: s.compact !== undefined ? T(s.compact) : firstSentence(T(s.reason)), exceptions: (s.exceptions || []).map(T) } }; }),
      emptyReason: p.emptyReason === undefined ? undefined : T(p.emptyReason) })];
  }))]))]));
}
/** 옛 class-path-reasons에서 위 함수가 맡는 칸만 남긴 것(비교용). */
export function projectClassPathReasons(routesObj: Record<string, Record<string, Record<string, { mode?: string; emptyReason?: unknown; steps: Record<string, unknown>[] }>>>) {
  return Object.fromEntries(Object.entries(routesObj).map(([r, people]) => [r, Object.fromEntries(Object.entries(people).map(([n, parts]) => [n, Object.fromEntries(Object.entries(parts).map(([k, p]) => [k, opt({ mode: p.mode,
    steps: p.steps.map((s) => ({ class: s.class, label: s.label, purposes: s.purposes, reason: s.reason, skip: s.skip, masterPurpose: s.masterPurpose, masterRequired: s.masterRequired, compact: s.compact })), emptyReason: p.emptyReason })]))]))]));
}
/** content/data/starter-handoffs.json routes의 시작 동료·자동 합류 칸 */
export function starterParts(canon: Canon) {
  return Object.fromEntries(routes(canon).map((f) => [f.route, {
    starter: f.records.filter((b) => b.join?.how === 'starter').map((b) => ko(canon, b.character)),
    automatic: Object.fromEntries(f.records.filter((b) => b.join?.how === 'automatic').map((b) => [ko(canon, b.character), b.join!.chapter])),
  }]));
}

/**
 * content/data/starter-handoffs.json routes·chapters(4단계): 시작 동료·자동 합류(사본 join) + roster.handoff.
 * 계산 칸: 루트 이름(진영장), after = 명단 요약 summaries['1'], source = capacities['1'].source, 장마다 정원(12장은 chapter12Slots)·교대 글(after)·장 첫 묶음(체크 id에서).
 * 루트 전체 규칙(rules)·근거(evidence)·지원 순서(supportQueues)는 아직 옛 파일에만 있다.
 */
/** 1부 출격 주력: 명단 요약 summaries['1']의 맨 앞 인물 참조들(" 우선" 앞, '·'로 이음). */
export function handoffCore(f: Canon['builds'][keyof Canon['builds']]): string[] {
  const ids: string[] = [];
  for (const t of parseRefs(f.roster.summaries['1'])) { if (t.t === 'person') ids.push(t.id); else if (!(t.t === 'text' && t.text === '·')) break; }
  return ids;
}
export function starterHandoffParts(canon: Canon) {
  const starters = starterParts(canon) as Record<string, { starter: string[]; automatic: Record<string, number> }>;
  const T = (s: string) => textOf(canon, s), K = (ids: string[]) => ids.map((id) => ko(canon, id));
  const out = { routes: {} as Record<string, unknown>, chapters: {} as Record<string, unknown> };
  for (const f of routes(canon)) {
    const h = f.roster.handoff, cap = f.roster.capacities['1'] as { planningSlots: number; chapter12Slots: number; source: string }, after = T(f.roster.summaries['1']);
    out.routes[f.route] = { name: ko(canon, f.route), ...starters[f.route], core: K(handoffCore(f)), bridge: K(h.bridge), handoff: T(h.text), after, part2: T(h.part2), source: cap.source, extraSlots: K(h.extraSlots), dungeonAndPart2: K(h.dungeonAndPart2) };
    h.checks.forEach((checkId, i) => { const chapter = i + 1;
      out.chapters[`${f.route}:${chapter}`] = { route: f.route, chapter, anchor: checkId.replace(/--deployment-budget$/, ''), planningSlots: chapter === 12 ? cap.chapter12Slots : cap.planningSlots, actualWindowFirst: true, finish: T(h.finish), handoff: after, checkId }; });
  }
  return out;
}
