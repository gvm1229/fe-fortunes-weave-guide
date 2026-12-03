// 한 번 쓰는 이전 스크립트(2026-12-04, 정본 재구성 3단계). 팀·영입 옛 자료를 정본으로 옮긴다.
//   node scripts/archive/make-team-20261204.mjs
//   - content/canon/team.json: 최종 25인·교체 후보(팀 화면 단위 34명)·편성안·체험 교체·교체 손익·정렬 순위·최종 병종 덮어쓰기·백마술 강조·지양 명단·최종 명단 근거(final-roster)·인물 설명(character-copy reasons)
//     옛 곳: content/display-parity.json team(= react-content.json team)·teamWhite, content/data/final-roster.json, content/character-copy.json reasons
//   - content/canon/recruits.json: 영입 배정(recruit-all-plan assignments)·루트별 영입 명단(final-roster recruitByRoute)·영입만 카드(recruit-only-cards)·영입 조건(recruitment-gates 전부)
//   - 루트판(content/canon/builds/*.json)에 더하는 칸: 인물 목록 순서(cards)·카드 정렬 열쇠(order)·카드 id 예외(cardSlug)·루트 사본 설명(description, character-copy routeReasons)
//   - 글 속 인물·병종·기능·물품 이름은 참조로. 그 인물 경로 밖 병종은 {class:id:other}. 이름을 풀어 원래 글과 글자 그대로 같은지 확인한다.
// 정본을 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathClasses } from '../../lib/canon/templates/path.ts';
import { parseRefs, plainText } from '../../lib/canon/refs.ts';
import { loadCanon } from '../../lib/canon/load.ts';

const r = f => JSON.parse(readFileSync(f, 'utf8'));
const canon = loadCanon();
const dp = r('content/display-parity.json'), team = dp.team, prop = team.proposal, fr = r('content/data/final-roster.json'), copy = r('content/character-copy.json');
const plan = r('content/data/recruit-all-plan.json'), gatesFile = r('content/data/recruitment-gates.json'), cardsFile = r('content/data/recruit-only-cards.json');
const people = r('content/derived/presentation.json').parity.people;

const charId = new Map(canon.characters.characters.map(c => [c.ko, c.id]));
const classId = new Map(canon.classes.classes.filter(c => c.ko).map(c => [c.ko, c.id]));
const skillId = new Map(canon.skills.skills.map(s => [s.ko, s.id]));
const itemIds = new Set(canon.items.items.map(i => i.id));
const need = (m, k, what) => { if (!m.has(k)) throw new Error(`${what} 없음: ${k}`); return m.get(k); };
const P = k => need(charId, k, '인물'), C = k => need(classId, k, '병종'), S = k => need(skillId, k, '기능');

// 이름 → 참조(scripts/archive/make-builds-20261204.mjs와 같은 규칙)
const names = [];
for (const c of canon.characters.characters) names.push([c.ko, `c:${c.id}`]);
for (const c of canon.classes.classes) if (c.ko) names.push([c.ko, `class:${c.id}`]);
for (const s of canon.skills.skills) names.push([s.ko, `skill:${s.id}`]);
for (const i of canon.items.items) if (i.ko && i.ko === i.id) names.push([i.ko, `item:${i.id}`]);
names.sort((a, b) => b[0].length - a[0].length);
const ref = new Map(names);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAME = new RegExp(`(?<![가-힣A-Za-z])(${names.map(n => esc(n[0])).join('|')})( [SABCDE]\\+?(?![A-Za-z0-9]))?`, 'g');
let converted = 0, marked = 0;
/** 맨글 → 참조 글. allowed(병종 id 모음)가 있으면 그 밖 병종은 {class:id:other}. 풀어서 원래 글과 같은지 확인한다. */
function R(text, allowed) {
  if (text == null) return text;
  const safe = text.replace(/[{}]/g, m => m + m);
  const out = safe.replace(NAME, (m, name, rank) => {
    const k = ref.get(name);
    if (k.startsWith('skill:') && rank) return `{${k}:${rank.trim()}}`;
    if (k.startsWith('class:') && allowed && !allowed.has(k.slice(6))) { marked++; return `{${k}:other}` + (rank || ''); }
    return `{${k}}` + (rank || '');
  });
  if (plainText(parseRefs(out), canon) !== text) throw new Error(`참조로 바꾼 글이 원래와 다르다: ${text}`);
  if (out !== safe) converted++;
  return out;
}
const opt = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

// 인물마다 경로 병종(모든 루트 사본) — 낡은 참조 표시 기준
const copies = id => Object.values(canon.builds).flatMap(f => f.records.filter(b => b.character === id));
const personClasses = new Map();
const classesOf = (id, extra = []) => { const s = new Set(extra.filter(Boolean)); for (const b of copies(id)) for (const c of pathClasses(b)) s.add(c); for (const b of copies(id)) for (const c of b.plan?.path || []) s.add(c); return s; };

// ---- team.json ----
const units = Object.entries(team.units).map(([name, u]) => {
  const id = P(name);
  const extra = [C(u.class), prop.finalClassOverrides[name] && C(prop.finalClassOverrides[name]), prop.growthGoals[name] && C(prop.growthGoals[name].via)];
  const allowed = classesOf(id, extra); personClasses.set(id, allowed);
  const T = s => R(s, allowed);
  const portrait = canon.characters.characters.find(c => c.id === id).portrait;
  const cand = prop.candidates.find(c => c.name === name);
  return opt({
    character: id, role: T(u.role), class: C(u.class),
    weapons: u.weapons.map(w => ({ skill: S(w.skill), priority: w.priority })),
    female: u.female, portrait: u.portrait !== portrait ? u.portrait : undefined, presentation: T(u.presentation),
    classReason: T(u.classReason), overviewReason: T(u.overviewReason), keyBadge: u.keyBadge,
    group: u.displayGroup, groupRank: u.displayGroupRank, priority: u.displayPriority, reviewUrl: u.reviewUrl,
    strengths: u.strengths?.map(S), favorite: u.favorite,
    signatureWeapons: u.signatureWeapons.map(w => { const { name: n, skill, note, ...rest } = w; return { ...(itemIds.has(n) ? { item: n } : { name: n }), skill: S(skill), ...rest, note: T(note) }; }),
    candidate: u.slug !== undefined ? opt({ slug: u.slug, proposalRole: cand && cand.role !== u.role ? T(cand.role) : undefined, join: T(u.join), gain: T(u.gain), cost: T(u.cost), decision: u.decision, replace: T(u.replace), loss: T(u.loss), source: u.source }) : undefined,
  });
});
// 후보 목록 = 후보 칸이 있는 단위(순서 같음), 후보 칸은 단위와 같아야 한다(역할만 따로)
const candNames = units.filter(u => u.candidate).map(u => canon.characters.characters.find(c => c.id === u.character).ko);
if (JSON.stringify(candNames) !== JSON.stringify(prop.candidates.map(c => c.name))) throw new Error('후보 순서가 단위 순서와 다르다');
const whiteSrc = (() => {
  // 백마술 강조: 화면이 쓰는 옛 표시 자료(teamWhite 트리)에서 읽는다(team-white-highlights.json은 세오도라 배리어처럼 낡은 곳이 있어 화면 값을 따른다)
  const out = {};
  for (const [name, w] of Object.entries(dp.teamWhite)) {
    if (!w.tree.length) continue;
    const root = w.tree[0], els = root.children.filter(c => typeof c !== 'string');
    const spells = els.find(e => e.tag === 'div').children.map(b => ({ item: b.children[0].trim(), rank: b.children[1].children[0], purpose: b.attrs.title, slug: b.attrs['data-spell-jump'] }));
    for (const s of spells) { const it = canon.items.items.find(i => i.id === s.item); if (!it || it.slug !== s.slug) throw new Error(`백마술 물품·slug 다름: ${name} ${s.item}`); delete s.slug; }
    const notes = els.filter(e => e.tag === 'p').map(p => p.children.join(''));
    const allowedFlag = root.attrs['data-white-allowed'] === 'true';
    const id = P(name), allowed = personClasses.get(id);
    const note = notes.filter(n => n !== '현재 병종에서는 사용 불가');
    if (notes.length !== (allowedFlag ? 0 : 1) + note.length) throw new Error(`백마술 메모 모양 다름: ${name}`);
    out[id] = opt({ spells: spells.map(s => ({ ...s, purpose: R(s.purpose, allowed) })), note: note.length ? R(note.join('\n'), allowed) : undefined });
  }
  // 팀 화면 단위가 아니지만 루트 편성 카드에 백마술이 보이던 인물(보나파르트): 옛 강조 자료 team-white-highlights.json에서
  const highlights = r('content/data/team-white-highlights.json');
  for (const [name, list] of Object.entries(highlights.spells)) { const id = P(name); if (out[id]) continue; const allowed = personClasses.get(id) ?? classesOf(id); out[id] = opt({ spells: list.map(x => ({ item: x.name, rank: x.rank, purpose: R(x.purpose, allowed) })), note: highlights.notes[name] === undefined ? undefined : R(highlights.notes[name], allowed) }); }
  return out;
})();
const teamJson = {
  note: '팀 화면 정본(docs/canon-restructure-plan.md 1절·3단계). 최종 25인(final)·팀 화면 단위(units: 25명 + 교체 후보)·편성안(scenarios)·체험 교체(trials)·교체 손익(roleTradeoffs)·정렬(group·groupRank·priority)·백마술 강조(white)·지양 명단(avoid)·최종 명단 근거(roster)·인물 설명(descriptions). 융합 기준판은 루트판 사본의 base(같은 인물의 사본은 모두 같은 기준판, canon-check가 확인). 병종·무기 그림·등급·사용 가능 무기·후보 목록·백마술 HTML은 저장하지 않고 lib/canon/legacy-team.ts·views.ts가 만든다. 글 속 이름은 참조.',
  date: prop.date, status: prop.status, defaultScenario: prop.defaultScenario,
  final: team.baseline.map(P),
  units,
  white: whiteSrc,
  scenarios: prop.scenarios.map(s => ({ id: s.id, title: R(s.title), short: R(s.short), description: R(s.description), swaps: Object.fromEntries(Object.entries(s.swaps).map(([a, b]) => [P(a), P(b)])) })),
  trials: prop.trials.map(t => ({ id: t.id, incoming: P(t.incoming), outgoing: P(t.outgoing), label: R(t.label) })),
  finalClassOverrides: Object.fromEntries(Object.entries(prop.finalClassOverrides).map(([n, c]) => [P(n), C(c)])),
  growthGoals: Object.fromEntries(Object.entries(prop.growthGoals).map(([n, g]) => [P(n), { via: C(g.via), skill: S(g.skill), rank: g.rank, unlock: R(g.unlock) }])),
  pendingDivineClasses: prop.pendingDivineClasses,
  roleTradeoffs: Object.entries(prop.roleTradeoffs).map(([k, text]) => { const [a, b] = k.split('→'); return { from: P(a), to: P(b), text: R(text) }; }),
  sortingNote: R(prop.sortingNote),
  avoid: prop.avoidDefault.map(P), avoidRule: R(fr.avoidRule),
  roster: {
    count: fr.count, uniquePool: fr.uniquePool.map(P), trainedCandidates: fr.trainedCandidates.map(P), backup: fr.backup.map(P), minimumPrepOnly: fr.minimumPrepOnly.map(P),
    notCounted: fr.notCounted.map(s => R(s)), stageDeployments: fr.stageDeployments, proof: R(fr.proof), classNotes: fr.classNotes.map(s => R(s)), weaponMeaning: R(fr.weaponMeaning),
    approved: R(fr.approved), appliedToPersonalGuide: fr.appliedToPersonalGuide,
    dance: { person: P(fr.dance.person), class: C(fr.dance.class), range: fr.dance.range, reason: R(fr.dance.reason), healers: fr.dance.healers.map(P), otherDancer: R(fr.dance.otherDancer), notRequired: R(fr.dance.notRequired), sources: fr.dance.sources },
  },
  descriptions: Object.fromEntries(Object.entries(copy.reasons).map(([n, s]) => { const id = P(n); return [id, R(s, personClasses.get(id) ?? classesOf(id))]; })),
};
if (JSON.stringify(prop.avoidDefault) !== JSON.stringify(fr.avoidDefault)) throw new Error('지양 명단이 두 곳에서 다르다');
if (JSON.stringify(team.baseline) !== JSON.stringify(fr.final25Example.map(x => x.name))) throw new Error('최종 25인 순서가 두 곳에서 다르다');

// ---- recruits.json ----
const routeCopy = (route, id) => canon.builds[route]?.records.find(b => b.character === id);
const allowedFor = (route, id) => { const b = id && routeCopy(route, id); return b?.parts ? pathClasses(b) : id ? (personClasses.get(id) ?? classesOf(id)) : undefined; };
const who = name => charId.has(name) ? { character: P(name) } : { name };
const recruitsJson = {
  note: '영입 정본(docs/canon-restructure-plan.md 1절·3단계). 영입 배정(assignments, 한 인물 한 루트 기준)·루트별 영입 명단(byRoute)·영입만 카드(cards)·영입 조건(gates: 루트별 지원·명성·첫 병종과 추가 조건). 인물 사전에 없는 인물(클라프카)은 name. 글 속 이름은 참조.',
  plan: { date: plan.date, version: plan.version },
  assignments: plan.assignments.map(a => { const id = charId.get(a.name); const T = s => R(s, allowedFor(a.route, id)); return { ...who(a.name), route: a.route, fame: a.fame, sup: a.sup, items: a.items.map(s => R(s)), gold: a.gold, prerequisite: T(a.prerequisite), deadline: { chapter: T(a.deadline.chapter), dates: T(a.deadline.dates) }, role: a.role, avoid: a.avoid, reason: T(a.reason), sources: a.sources }; }),
  byRoute: Object.fromEntries(Object.entries(fr.recruitByRoute).map(([k, v]) => [k, v.map(P)])),
  cards: { date: cardsFile.date, note: R(cardsFile.note), list: cardsFile.cards.map(c => opt({ route: c.route, character: P(c.name), chapter: c.chapter, pairs: c.pairs.map(p => p.split('–').map(P)), pairs3: c.pairs3.map(p => p.split('–').map(P)), note: R(c.note) })) },
  gates: {
    reviewed: gatesFile.reviewed, scope: R(gatesFile.scope),
    characters: Object.entries(gatesFile.characters).map(([name, c]) => { const id = charId.get(name); return opt({ ...who(name),
      routes: Object.fromEntries(Object.entries(c.routes).map(([route, x]) => [route, { sup: x.sup, fame: x.fame, init: C(x.init) }])),
      gates: c.gates.map(g => opt({ route: g.route, localCondition: R(g.localCondition, allowedFor(g.route, id)), corrected: g.corrected === undefined ? undefined : R(g.corrected, allowedFor(g.route, id)) })),
      materials: c.materials, join: R(c.join, id && (personClasses.get(id) ?? classesOf(id))), sources: c.sources }); }),
    materials: Object.fromEntries(Object.entries(gatesFile.materials).map(([k, m]) => [k, { ...m, name: R(m.name) }])),
    uncertainties: gatesFile.uncertainties.map(s => R(s)),
  },
};
// gates corrected 칸의 모양 확인(글이 아니면 그대로)
for (const c of Object.values(gatesFile.characters)) for (const g of c.gates) if (g.corrected !== undefined && typeof g.corrected !== 'string') throw new Error('corrected가 글이 아님');

writeFileSync('content/canon/team.json', JSON.stringify(teamJson, null, 2) + '\n');
writeFileSync('content/canon/recruits.json', JSON.stringify(recruitsJson, null, 2) + '\n');

// ---- 루트판에 더하는 칸 ----
for (const route of ['theodora', 'leda', 'dietrich', 'cai']) {
  const path = `content/canon/builds/${route}.json`, raw = readFileSync(path, 'utf8'), f = JSON.parse(raw);
  const list = people.filter(p => p.route === route);
  const cards = list.map(p => P(p.name));
  const records = f.records.map(b => {
    const p = list.find(x => P(x.name) === b.character), ko = canon.characters.characters.find(c => c.id === b.character).ko;
    const rr = copy.routeReasons[`${route}:${ko}`];
    if (!p) { if (rr) throw new Error(`카드 없는 사본에 설명: ${route} ${ko}`); return b; }
    const slug = p.id.replace(`person-${route}-`, '');
    return opt({ ...b, order: p.order, cardSlug: slug !== b.character ? slug : undefined, description: rr === undefined ? undefined : R(rr, b.parts ? pathClasses(b) : undefined) });
  });
  const { records: _, ...head } = f;
  const out = { ...head, cards, records };
  const ind = raw.match(/^\{\n( +)/)?.[1]?.length || 1;
  writeFileSync(path, JSON.stringify(out, null, ind) + '\n');
}
console.log(`team.json 단위 ${units.length}명 · 백마술 ${Object.keys(whiteSrc).length}명 · recruits.json 배정 ${recruitsJson.assignments.length} · 카드 ${recruitsJson.cards.list.length} · 조건 ${recruitsJson.gates.characters.length}명 · 참조로 바꾼 글 ${converted}개 · 경로 밖 표시 ${marked}개`);
