// 팀·영입 정본 검사(docs/canon-restructure-plan.md 1절 검사·3단계, 2026-12-04). scripts/canon-check.mjs가 부른다.
//   1. 모양(zod TeamFile·RecruitsFile)·id가 사전에 있는지(인물·병종·기능·물품)·편성안·체험·교체 손익·백마술·명단의 인물이 팀 단위에 있는지
//      루트판 카드 칸(cards·order·cardSlug): 카드 순서 = 정렬 열쇠가 있는 사본 전부, 카드 사본은 육성 칸이 있다
//   2. 참조 글·맨이름·낡은 참조: 글 칸(아래 TEXT_SKIP 밖의 모든 글)은 참조 문법에 맞고 참조 id가 있으며 맨이름이 없다.
//      인물 글(팀 단위·백마술·인물 설명)은 그 인물 경로(루트판 사본 전부 + 팀 최종 병종·덮어쓰기·경유 병종) 밖 병종을 {class:id:other}로만 가리킨다.
//      영입 배정·조건 글은 그 루트 사본 경로(사본이 없으면 인물 경로) 기준. 루트판 description은 scripts/canon-builds-check.mjs가 사본 경로로 본다.
//   3. 융합 기준판: 같은 인물의 루트판 사본은 모두 같은 base를 가리키고, 그 base 루트에 사본이 있다(팀 화면 인물의 route).
//   4. [U91] 팀 틀(lib/canon/templates/team.ts) 결과: 루트 편성 머리·부 제목·후보 수·안내·백마술 제목·메모가 명사형(틀 글 조각은 canon-builds-check가 본다)
//   5. 재생성 자체 검사(다른 줄은 diffs에 넣고 canon-check가 migration-allow.json regen과 정확히 비교):
//      display-parity.json team(= react-content.json team)·teamWhite · 표시 자료 presentation.json parity.teamWhite·parity.people(트리 제외)·records['recruitment-gates'](표시용 문장 나누기)
//      · final-roster.json · character-copy.json · recruit-all-plan.json assignments · recruit-only-cards.json · recruitment-gates.json · derived/final25.json
//      · 팀 루트 편성 카드: 옛 lib/team.ts가 표시 자료 HTML에서 뜯던 결과(scripts/lib/route-teams-legacy.mjs) = lib/canon/views.ts routeRosterView
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TeamFile, RecruitsFile } from '../lib/canon/schema.ts';
import { pathClasses } from '../lib/canon/templates/path.ts';
import { TEAM_PHRASES, partTitle, partCount, introTitle } from '../lib/canon/templates/team.ts';
import * as L from '../lib/canon/legacy-team.ts';
import { routeRosterView } from '../lib/canon/views.ts';
import { readable } from '../lib/canon/readable.ts';
import { deepDiff } from '../lib/canon/diff.ts';
import { legacyRouteParts } from './lib/route-teams-legacy.mjs';
import { checkRefText, nounOnly, strings } from './canon-builds-check.mjs';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v));
const ROUTES = ['theodora', 'leda', 'dietrich', 'cai'];
/** 글이 아닌 칸(id·주소·그림·열쇠·고정 값). 나머지 글 칸은 모두 참조 글로 본다. */
const TEXT_SKIP = new Set(['character', 'class', 'skill', 'item', 'id', 'slug', 'source', 'sources', 'listSource', 'imageSource', 'nameSource', 'icon', 'portrait', 'reviewUrl', 'japanese', 'kind', 'rank', 'route', 'incoming', 'outgoing', 'from', 'to', 'via', 'date', 'status', 'defaultScenario', 'group', 'priority', 'keyBadge', 'decision', 'role', 'reviewed', 'chapter', 'init', 'url', 'title', 'person', 'range', 'note', 'name', 'restrictedTo', 'materials', 'sup', 'fame', 'final', 'avoid', 'uniquePool', 'trainedCandidates', 'backup', 'minimumPrepOnly', 'healers', 'pairs', 'pairs3']);
// 위에서 뺀 칸 중 참조 글인 것(같은 이름이 다른 곳에서는 id·고정 값이라 자리로 가린다)
const REF_AT = [/^units\[\d+\]\.role$/, /^units\[\d+\]\.signatureWeapons\[\d+\]\.note$/, /^white\.[a-z0-9_-]+\.note$/, /^scenarios\[\d+\]\.title$/, /^assignments\[\d+\]\.deadline\.chapter$/, /^cards\.note$/, /^cards\.list\[\d+\]\.note$/, /^gates\.materials\.[a-z0-9-]+\.name$/];
const isText = at => { const key = at.replace(/\[\d+\]$/, '').split('.').at(-1); return REF_AT.some(re => re.test(at)) || !TEXT_SKIP.has(key); };

export function checkTeam(canon, diffs = []) {
  const before = diffs.length;
  // 1. 모양·id
  for (const [name, schema] of [['team', TeamFile], ['recruits', RecruitsFile]]) {
    const r = schema.safeParse(canon[name]);
    assert.ok(r.success, `content/canon/${name}.json 모양 오류:\n${r.success ? '' : r.error.issues.slice(0, 20).map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  }
  const t = canon.team, rc = canon.recruits;
  const has = { c: new Set(canon.characters.characters.map(c => c.id)), class: new Set(canon.classes.classes.map(c => c.id)), skill: new Set(canon.skills.skills.map(s => s.id)), item: new Set(canon.items.items.map(i => i.id)) };
  const need = (set, id, what) => assert.ok(has[set].has(id), `${what}: 사전에 없는 id ${id}`);
  const unitIds = t.units.map(u => u.character), units = new Set(unitIds);
  assert.equal(units.size, unitIds.length, 'team.json units 인물 겹침');
  for (const u of t.units) {
    need('c', u.character, 'team.json units'); need('class', u.class, `team.json ${u.character} 병종`);
    for (const w of u.weapons) need('skill', w.skill, `team.json ${u.character} 무기`);
    for (const s of u.strengths || []) need('skill', s, `team.json ${u.character} 특기`);
    for (const w of u.signatureWeapons) { need('skill', w.skill, `team.json ${u.character} 주요 무기 기능`); if (w.item) need('item', w.item, `team.json ${u.character} 주요 무기`); }
  }
  assert.equal(new Set(t.final).size, 25, 'team.json final 겹침');
  for (const id of t.final) assert.ok(units.has(id) && !t.units.find(u => u.character === id).candidate, `team.json final 인물은 후보 칸 없는 팀 단위: ${id}`);
  for (const u of t.units) assert.ok(t.final.includes(u.character) !== !!u.candidate, `team.json 최종 25인 밖 단위는 후보 칸이 있다: ${u.character}`);
  assert.ok(t.scenarios.some(s => s.id === t.defaultScenario), 'team.json defaultScenario가 편성안에 없다');
  for (const s of t.scenarios) for (const [a, b] of Object.entries(s.swaps)) assert.ok(t.final.includes(a) && units.has(b), `team.json 편성안 ${s.id} 교체가 최종 25인 → 팀 단위가 아니다: ${a} → ${b}`);
  for (const x of t.trials) assert.ok(t.final.includes(x.outgoing) && units.has(x.incoming), `team.json 체험 ${x.id} 교체가 최종 25인 → 팀 단위가 아니다`);
  for (const x of t.roleTradeoffs) assert.ok(units.has(x.from) && units.has(x.to), `team.json 교체 손익 인물이 팀 단위가 아니다: ${x.from}→${x.to}`);
  for (const [id, c] of Object.entries(t.finalClassOverrides)) { need('c', id, 'team.json finalClassOverrides'); need('class', c, 'team.json finalClassOverrides'); }
  for (const [id, g] of Object.entries(t.growthGoals)) { need('c', id, 'team.json growthGoals'); need('class', g.via, 'team.json growthGoals'); need('skill', g.skill, 'team.json growthGoals'); }
  for (const id of [...t.avoid, ...t.roster.uniquePool, ...t.roster.trainedCandidates, ...t.roster.backup, ...t.roster.minimumPrepOnly, t.roster.dance.person, ...t.roster.dance.healers, ...Object.keys(t.descriptions), ...Object.keys(t.white)]) need('c', id, 'team.json 인물');
  need('class', t.roster.dance.class, 'team.json 춤 병종');
  for (const [id, w] of Object.entries(t.white)) for (const s of w.spells) { const it = canon.items.items.find(i => i.id === s.item); assert.ok(it?.kind === 'spell' && it.slug, `team.json 백마술 ${id}: 마법 물품(slug 있음)이 아니다: ${s.item}`); }
  for (const a of rc.assignments) { if (a.character) need('c', a.character, 'recruits.json 배정'); assert.ok([...ROUTES, 'part3'].includes(a.route), `recruits.json 배정 루트: ${a.route}`); }
  const assigned = rc.assignments.map(a => a.character || a.name); assert.equal(new Set(assigned).size, assigned.length, 'recruits.json 배정은 한 인물 한 번');
  for (const [r, list] of Object.entries(rc.byRoute)) for (const id of list) need('c', id, `recruits.json byRoute ${r}`);
  for (const c of rc.cards.list) { need('c', c.character, 'recruits.json 카드'); for (const p of [...c.pairs, ...c.pairs3]) for (const id of p) need('c', id, 'recruits.json 카드 대화 쌍'); }
  for (const c of rc.gates.characters) { if (c.character) need('c', c.character, 'recruits.json 조건'); for (const x of Object.values(c.routes)) need('class', x.init, `recruits.json 조건 ${c.character || c.name} 첫 병종`); for (const m of c.materials || []) assert.ok(rc.gates.materials[m], `recruits.json 조건 재료가 materials에 없다: ${m}`); }
  // 루트판 카드 칸
  let cards = 0;
  for (const route of ROUTES) {
    const f = canon.builds[route], withOrder = f.records.filter(b => b.order !== undefined).map(b => b.character);
    assert.deepEqual([...f.cards].sort(), [...withOrder].sort(), `content/canon/builds/${route}.json cards는 정렬 열쇠(order)가 있는 사본 전부와 같아야 한다`);
    assert.equal(new Set(f.cards).size, f.cards.length, `content/canon/builds/${route}.json cards 겹침`);
    for (const id of f.cards) { cards++; assert.ok(f.records.find(b => b.character === id).parts, `${route} 카드 사본에 육성 칸이 없다: ${id}`); }
  }
  // 2. 참조 글·맨이름·낡은 참조
  const copies = id => ROUTES.flatMap(r => canon.builds[r].records.filter(b => b.character === id));
  const personAllowed = new Map();
  const allowedOf = id => {
    if (!personAllowed.has(id)) {
      const s = new Set(); for (const b of copies(id)) { for (const c of pathClasses(b)) s.add(c); for (const c of b.plan?.path || []) s.add(c); }
      const u = t.units.find(x => x.character === id);
      if (u) for (const c of [u.class, t.finalClassOverrides[id], t.growthGoals[id]?.via]) if (c) s.add(c);
      personAllowed.set(id, s);
    }
    return personAllowed.get(id);
  };
  const routeAllowed = (route, id) => { const b = id && canon.builds[route]?.records.find(x => x.character === id); return b?.parts ? pathClasses(b) : id ? allowedOf(id) : undefined; };
  let refs = 0, others = 0, texts = 0;
  const check = (where, at, text, allowed) => { texts++; const c = checkRefText(canon, where, at, text, allowed); refs += c.refs; others += c.others; };
  const walk = (where, root, allowedAt) => { for (const [at, text] of strings(root)) if (isText(at)) check(where, at, text, allowedAt(at)); };
  walk('content/canon/team.json', t, at => {
    let m = at.match(/^units\[(\d+)\]\./); if (m) return allowedOf(t.units[+m[1]].character);
    m = at.match(/^(?:white|descriptions)\.([a-z0-9_-]+)/); if (m) return allowedOf(m[1]);
    return undefined;
  });
  walk('content/canon/recruits.json', rc, at => {
    let m = at.match(/^assignments\[(\d+)\]\./); if (m) { const a = rc.assignments[+m[1]]; return routeAllowed(a.route, a.character); }
    m = at.match(/^gates\.characters\[(\d+)\]\.gates\[(\d+)\]\./); if (m) { const c = rc.gates.characters[+m[1]]; return routeAllowed(c.gates[+m[2]].route, c.character); }
    m = at.match(/^gates\.characters\[(\d+)\]\.join$/); if (m) { const c = rc.gates.characters[+m[1]]; return c.character && allowedOf(c.character); }
    return undefined;
  });
  // 3. 융합 기준판
  for (const id of unitIds) {
    const bases = [...new Set(copies(id).map(b => b.base).filter(Boolean))];
    assert.ok(bases.length <= 1, `융합 기준판이 사본마다 다르다(${id}): ${bases.join(', ')}`);
    if (bases[0]) assert.ok(canon.builds[bases[0]]?.records.some(b => b.character === id), `융합 기준판 루트에 그 인물 사본이 없다: ${id} → ${bases[0]}`);
  }
  // 4. [U91] 팀 틀 결과
  let outputs = 0;
  const out = (text, where) => { outputs++; nounOnly(text, where); };
  for (const v of Object.values(TEAM_PHRASES)) out(v, 'TEAM_PHRASES');
  out(partTitle('1'), 'partTitle'); out(partCount(9), 'partCount'); out(introTitle('X'), 'introTitle');
  // 5. 재생성 자체 검사
  const cmp = (file, before, after) => { for (const d of deepDiff(before, plain(after))) diffs.push({ path: `${file}#${d.path}`, before: d.before, after: d.after }); };
  const dp = read('content/display-parity.json'), pres = read('content/derived/presentation.json'), team = L.displayTeamFile(canon);
  cmp('content/display-parity.json', { team: dp.team, teamWhite: dp.teamWhite }, { team, teamWhite: L.teamWhiteFile(canon) });
  cmp('content/source/react-content.json', { team: read('content/source/react-content.json').team }, { team });
  cmp('content/derived/presentation.json', { 'parity.teamWhite': pres.parity.teamWhite, 'parity.people': pres.parity.people.map(({ tree, ...x }) => x), "records['recruitment-gates']": pres.records['recruitment-gates'] },
    { 'parity.teamWhite': L.teamWhiteFile(canon, true), 'parity.people': L.peopleCards(canon), "records['recruitment-gates']": readable(L.recruitmentGatesFile(canon)) });
  cmp('content/derived/final25.json', read('content/derived/final25.json'), { names: Object.keys(team.units) });
  cmp('content/data/final-roster.json', read('content/data/final-roster.json'), L.finalRosterFile(canon));
  cmp('content/character-copy.json', read('content/character-copy.json'), L.characterCopyFile(canon));
  cmp('content/data/recruit-all-plan.json', { assignments: read('content/data/recruit-all-plan.json').assignments }, { assignments: L.recruitAssignments(canon) });
  cmp('content/data/recruit-only-cards.json', read('content/data/recruit-only-cards.json'), L.recruitOnlyCardsFile(canon));
  cmp('content/data/recruitment-gates.json', read('content/data/recruitment-gates.json'), L.recruitmentGatesFile(canon));
  // 팀 루트 편성 카드: 옛 화면 읽기(표시 자료 HTML) = 새 화면 자료
  const old = legacyRouteParts(canon), made = {};
  for (const r of ROUTES) { made[r] = { intro: routeRosterView(r, '1', canon).intro, parts: {} }; for (const p of ['1', '2']) { const v = routeRosterView(r, p, canon); made[r].parts[p] = v.part; assert.deepEqual(plain(v.intro), plain(made[r].intro), `루트 편성 머리는 부와 상관없다: ${r}`); for (const u of v.part.units) for (const g of [u.reason, ...u.goal]) assert.ok(typeof g === 'string'); } }
  cmp('lib/team.ts routeParts(옛 표시 자료 HTML 읽기 → routeRosterView)', old, made);
  for (const r of ROUTES) for (const p of ['1', '2']) { const v = made[r].parts[p]; out(v.title, 'routeRosterView title'); out(v.count, 'routeRosterView count'); out(v.note, 'routeRosterView note'); for (const u of v.units) if (u.white) { out(u.white.title, 'routeRosterView white'); if (!u.white.allowed) out(u.white.notes[0], 'routeRosterView white'); } }
  return { summary: `팀 단위 ${t.units.length}명(최종 ${t.final.length})·편성안 ${t.scenarios.length}·체험 ${t.trials.length}·백마술 ${Object.keys(t.white).length}명·영입 배정 ${rc.assignments.length}·영입만 카드 ${rc.cards.list.length}·영입 조건 ${rc.gates.characters.length}명·루트판 카드 ${cards}장·글 ${texts}칸(참조 ${refs}·경로 밖 표시 ${others})·[U91] 팀 틀 결과 ${outputs}개·재생성 다른 줄 ${diffs.length - before}개`, outputs };
}
