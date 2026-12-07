// 팀·영입 정본(content/canon/team.json·recruits.json)과 루트판 카드 칸 → 옛 파일 모양(docs/canon-restructure-plan.md 3단계).
// 옛 파일을 지우기(7단계) 전까지 scripts/canon-team-check.mjs가 이 결과와 지금 파일을 깊이 비교하고, 다른 곳은 content/canon/migration-allow.json regen과 정확히 같아야 한다.
// scripts/lib/canon-read.mjs도 이 함수로 검사 스크립트가 읽는 옛 파일 모양을 만든다.
// 저장하지 않고 만드는 칸: 병종 등급·그림·slug·사용 가능 무기(병종 사전), 무기 라벨·그림(기능 사전), 특기 그림, 후보 표(단위의 후보 칸),
//   최종 병종 표(final25Example), 백마술 HTML·트리(white), 인물 목록(parity.people)의 id·역할·묶음.
// 가져오기는 순수 함수만(node가 바로 읽는다).
import type { Canon, TeamUnit } from './schema.ts';
import { textOf } from './legacy-builds.ts';
import { classManifestFile } from './legacy.ts';
import { spaceAmounts } from './readable.ts';
import { whiteOf } from './templates/team.ts';

type Tree = string | { tag: string; attrs: Record<string, string>; children: Tree[] };
const opt = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
const ko = (canon: Canon, id: string) => { const c = canon.characters.characters.find((x) => x.id === id); if (!c) throw new Error(`없는 인물 id: ${id}`); return c.ko; };
const classKo = (canon: Canon, id: string) => { const c = canon.classes.classes.find((x) => x.id === id); if (!c) throw new Error(`없는 병종 id: ${id}`); return c.ko || c.en || id; };
const skill = (canon: Canon, id: string) => { const s = canon.skills.skills.find((x) => x.id === id); if (!s) throw new Error(`없는 기능 id: ${id}`); return s; };
const skillByKo = (canon: Canon, k: string) => { const s = canon.skills.skills.find((x) => x.ko === k); if (!s) throw new Error(`없는 기능: ${k}`); return s; };
/** 무기 라벨: 기능 줄임말(검·창…), 마법은 "흑마법"·"백마법"(옛 표시 그대로). */
const label = (s: { ko: string; short?: string }) => s.short || s.ko.replace(/술$/, '법');
const T = (canon: Canon, s?: string) => (s === undefined ? undefined : textOf(canon, s));
const who = (canon: Canon, x: { character?: string; name?: string }) => (x.character ? ko(canon, x.character) : (x.name as string));

/** 팀 화면 단위의 병종 그림·등급·무기(병종 사전, assets/classes/manifest.json 모양). */
export function unitClass(canon: Canon, u: TeamUnit) {
  const k = classKo(canon, u.class), m = (classManifestFile(canon).classes as Record<string, { file: string; tier: string; slug?: string; weapons?: string[] }>)[k];
  if (!m) throw new Error(`병종 그림 목록에 없는 병종: ${k}`);
  return { ko: k, tier: m.tier, file: m.file, slug: m.slug as string, weapons: m.weapons || [] };
}
const STAR = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9Z"/></svg>';
function whiteHtml(name: string, w: ReturnType<typeof whiteOf>) {
  if (!w) return '';
  return `<div class="important-white" data-white-person="${name}" data-white-allowed="${w.allowed}"><strong>${STAR}${w.title}</strong><div class="white-spells">${w.spells.map((s) => `<button type="button" class="white-spell" data-spell-jump="${s.id}" title="${s.title}">${s.name} <b>${s.rank}</b></button>`).join('')}</div>${w.notes.map((n) => `<p class="white-access-note">${n}</p>`).join('')}</div>`;
}
/** 팀 인물 창의 백마술 트리(옛 display-parity teamWhite, readable이면 표시 자료 presentation parity.teamWhite 모양). */
export function whiteTree(canon: Canon, u: TeamUnit, readable = false): Tree[] {
  const name = ko(canon, u.character), w = whiteOf(canon, u.character, unitClass(canon, u).weapons);
  if (!w) return [];
  const s = (x: string) => (readable ? spaceAmounts(x) : x);
  const p = (text: string): Tree => ({ tag: 'p', attrs: readable ? { 'data-readable-group': 'prose' } : {}, children: [s(text)] });
  return [{ tag: 'div', attrs: { 'data-white-person': name, 'data-white-allowed': String(w.allowed) }, children: [
    { tag: 'strong', attrs: {}, children: [s(w.title)] },
    { tag: 'div', attrs: {}, children: w.spells.map((x) => ({ tag: 'button', attrs: { 'data-spell-jump': x.id, title: x.title }, children: [s(`${x.name} `), { tag: 'b', attrs: {}, children: [s(x.rank)] }] })) },
    ...w.notes.map(p),
  ] }];
}
/** 옛 display-parity.json team.units 한 명. */
export function legacyUnit(canon: Canon, u: TeamUnit) {
  const c = unitClass(canon, u), t = canon.team, name = ko(canon, u.character), ch = canon.characters.characters.find((x) => x.id === u.character)!;
  const weapon = (id: string, priority: string) => { const s = skill(canon, id); return { skill: s.ko, label: label(s), icon: s.icon, priority }; };
  const g = t.growthGoals[u.character];
  return opt({
    name, slug: u.candidate?.slug, role: T(canon, u.role), class: c.ko, classTier: c.tier, classIcon: c.file,
    weapons: u.weapons.map((w) => weapon(w.skill, w.priority)), female: u.female, portrait: u.portrait ?? ch.portrait, presentation: T(canon, u.presentation),
    classReason: T(canon, u.classReason), overviewReason: T(canon, u.overviewReason), keyBadge: u.keyBadge,
    displayGroup: u.group, displayGroupRank: u.groupRank, displayPriority: u.priority, reviewUrl: u.reviewUrl,
    strengths: u.strengths?.map((id) => skill(canon, id).ko), specialtyIcons: (u.strengths || []).map((id) => { const s = skill(canon, id); return { skill: s.ko, icon: s.icon }; }),
    classSlug: c.slug, growthGoal: g ? { via: classKo(canon, g.via), skill: skill(canon, g.skill).ko, rank: g.rank, unlock: T(canon, g.unlock) } : null,
    usableWeapons: c.weapons.map((k) => weapon(skillByKo(canon, k).id, '사용 가능')),
    whiteHighlightHtml: whiteHtml(name, whiteOf(canon, u.character, c.weapons)), favorite: u.favorite,
    signatureWeapons: u.signatureWeapons.map((w) => { const { item, name: n, skill: s, note, ...rest } = w; return { name: (item ?? n) as string, ...rest, skill: skill(canon, s).ko, note: T(canon, note) as string }; }),
    join: T(canon, u.candidate?.join), gain: T(canon, u.candidate?.gain), cost: T(canon, u.candidate?.cost), decision: u.candidate?.decision, replace: T(canon, u.candidate?.replace), loss: T(canon, u.candidate?.loss), source: u.candidate?.source,
  });
}
/** 옛 display-parity.json team(= react-content.json team): proposal·units·baseline. */
export function displayTeamFile(canon: Canon) {
  const t = canon.team, K = (id: string) => ko(canon, id), map = (o: Record<string, string>, f: (v: string) => string) => Object.fromEntries(Object.entries(o).map(([k, v]) => [K(k), f(v)]));
  return {
    proposal: {
      status: t.status, date: t.date,
      candidates: t.units.filter((u) => u.candidate).map((u) => { const c = u.candidate!; return { name: K(u.character), slug: c.slug, class: classKo(canon, u.class), role: T(canon, c.proposalRole ?? u.role), weapons: u.weapons.map((w) => skill(canon, w.skill).ko), join: T(canon, c.join), gain: T(canon, c.gain), cost: T(canon, c.cost), decision: c.decision, replace: T(canon, c.replace), loss: T(canon, c.loss), source: c.source }; }),
      scenarios: t.scenarios.map((s) => ({ id: s.id, title: T(canon, s.title), short: T(canon, s.short), description: T(canon, s.description), swaps: map(s.swaps, K) })),
      trials: t.trials.map((x) => ({ id: x.id, incoming: K(x.incoming), outgoing: K(x.outgoing), label: T(canon, x.label) })),
      finalClassOverrides: map(t.finalClassOverrides, (c) => classKo(canon, c)),
      growthGoals: Object.fromEntries(Object.entries(t.growthGoals).map(([k, g]) => [K(k), { via: classKo(canon, g.via), skill: skill(canon, g.skill).ko, rank: g.rank, unlock: T(canon, g.unlock) }])),
      avoidDefault: t.avoid.map(K), defaultScenario: t.defaultScenario, pendingDivineClasses: t.pendingDivineClasses,
      roleTradeoffs: Object.fromEntries(t.roleTradeoffs.map((x) => [`${K(x.from)}→${K(x.to)}`, T(canon, x.text)])),
      sortingNote: T(canon, t.sortingNote),
    },
    units: Object.fromEntries(t.units.map((u) => [K(u.character), legacyUnit(canon, u)])),
    baseline: t.final.map(K),
  };
}
/** 옛 teamWhite(display-parity, readable이면 presentation 표시 자료). 팀 화면 단위 모두(백마술이 없으면 빈 트리). */
export function teamWhiteFile(canon: Canon, readable = false) {
  return Object.fromEntries(canon.team.units.map((u) => [ko(canon, u.character), { tree: whiteTree(canon, u, readable) }]));
}
/** 옛 content/data/final-roster.json. */
export function finalRosterFile(canon: Canon) {
  const t = canon.team, r = t.roster, K = (id: string) => ko(canon, id), units = displayTeamFile(canon).units as Record<string, ReturnType<typeof legacyUnit>>;
  return {
    count: r.count, recruitByRoute: Object.fromEntries(Object.entries(canon.recruits.byRoute).map(([k, v]) => [k, v.map(K)])),
    uniquePool: r.uniquePool.map(K), trainedCandidates: r.trainedCandidates.map(K),
    final25Example: t.final.map((id) => { const u = units[K(id)]; return { name: u.name, role: u.role, class: u.class, classTier: u.classTier, classIcon: u.classIcon, weapons: u.weapons }; }),
    backup: r.backup.map(K), minimumPrepOnly: r.minimumPrepOnly.map(K), notCounted: r.notCounted.map((s) => T(canon, s)), stageDeployments: r.stageDeployments,
    proof: T(canon, r.proof), classNotes: r.classNotes.map((s) => T(canon, s)), weaponMeaning: T(canon, r.weaponMeaning), approved: T(canon, r.approved), appliedToPersonalGuide: r.appliedToPersonalGuide,
    dance: { person: K(r.dance.person), class: classKo(canon, r.dance.class), range: r.dance.range, reason: T(canon, r.dance.reason), healers: r.dance.healers.map(K), otherDancer: T(canon, r.dance.otherDancer), notRequired: T(canon, r.dance.notRequired), sources: r.dance.sources },
    avoidDefault: t.avoid.map(K), avoidRule: T(canon, t.avoidRule),
  };
}
/** 옛 content/character-copy.json(인물 설명 + 루트 사본 설명). */
export function characterCopyFile(canon: Canon) {
  return {
    reasons: Object.fromEntries(Object.entries(canon.team.descriptions).map(([id, s]) => [ko(canon, id), T(canon, s)])),
    routeReasons: Object.fromEntries(Object.values(canon.builds).flatMap((f) => f.records.filter((b) => b.description !== undefined).map((b) => [`${f.route}:${ko(canon, b.character)}`, T(canon, b.description)]))),
  };
}
/** 옛 표시 자료 parity.people(트리 제외): 루트판 카드 순서·정렬 열쇠·카드 id·부별 역할·육성 묶음. */
export function peopleCards(canon: Canon) {
  return Object.values(canon.builds).flatMap((f) => f.cards.map((id) => {
    const b = f.records.find((x) => x.character === id);
    if (!b?.parts || b.order === undefined) throw new Error(`카드 순서의 인물에 육성 사본·정렬 열쇠가 없다: ${f.route} ${id}`);
    return { id: `person-${f.route}-${b.cardSlug ?? id}`, name: ko(canon, id), route: f.route, roles: { 1: b.parts['1']?.role, 2: b.parts['2']?.role, 3: b.parts['3']?.role }, kind: b.kind, order: b.order };
  }));
}
/** 옛 content/data/recruit-all-plan.json assignments. */
export function recruitAssignments(canon: Canon) {
  return canon.recruits.assignments.map((a) => ({ name: who(canon, a), route: a.route, fame: a.fame, sup: a.sup, items: a.items.map((s) => T(canon, s)), gold: a.gold, prerequisite: T(canon, a.prerequisite), deadline: { chapter: T(canon, a.deadline.chapter), dates: T(canon, a.deadline.dates) }, role: a.role, avoid: a.avoid, reason: T(canon, a.reason), sources: a.sources }));
}
/** 옛 content/data/recruit-only-cards.json. */
export function recruitOnlyCardsFile(canon: Canon) {
  const c = canon.recruits.cards, K = (id: string) => ko(canon, id), pair = (p: [string, string]) => p.map(K).join('–');
  return { date: c.date, note: T(canon, c.note), cards: c.list.map((x) => opt({ route: x.route, name: who(canon, x), named: x.character ? undefined : true, chapter: x.chapter, pairs: x.pairs.map(pair), pairs3: x.pairs3.map(pair), note: T(canon, x.note), badge: x.badge })) };
}
/** 옛 content/data/recruitment-gates.json. */
export function recruitmentGatesFile(canon: Canon) {
  const g = canon.recruits.gates;
  return {
    reviewed: g.reviewed, scope: T(canon, g.scope),
    characters: Object.fromEntries(g.characters.map((c) => [who(canon, c), opt({
      routes: Object.fromEntries(Object.entries(c.routes).map(([r, x]) => [r, { sup: x!.sup, fame: x!.fame, init: classKo(canon, x!.init) }])),
      gates: c.gates.map((x) => opt({ route: x.route, localCondition: T(canon, x.localCondition) as string, corrected: T(canon, x.corrected) })),
      materials: c.materials, join: T(canon, c.join), sources: c.sources })])),
    materials: Object.fromEntries(Object.entries(g.materials).map(([k, m]) => [k, { ...m, name: T(canon, m.name) as string }])),
    uncertainties: g.uncertainties.map((s) => T(canon, s) as string),
  };
}
