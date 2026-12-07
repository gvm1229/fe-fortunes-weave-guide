// 루트판 검사(docs/canon-restructure-plan.md 1절 검사·2단계, 2026-12-04). scripts/canon-check.mjs가 부른다.
//   1. 모양(zod BuildFile)·파일 이름 = route·인물 id 겹침·id가 사전에 있는지(인물·병종·기능·명단)
//   2. 참조 글: 모든 글 칸이 참조 문법에 맞고, 참조 id가 사전에 있다
//   3. 낡은 참조: 인물 사본 글이 그 인물 경로(모든 부의 path·next·선택·자격·가입·손 결정 병종)에 없는 병종을 가리키면 실패. 일부러 그런 곳은 {class:id:other}.
//      표시가 경로 안 병종에 붙어 있어도 실패(표시가 낡음). 기능 기한 exam:<병종>도 경로 안이어야 한다.
//   4. 맨이름: 참조 밖 글에 인물·병종·기능·물품 이름이 그대로 있으면 실패(lib/canon/names.ts)
//   5. [U91] 틀이 새로 만드는 문장은 두괄식 단답형·명사형: lib/canon/templates/*.ts의 글 조각과 틀 결과(모든 갈래를 자리표시 값으로 돌림)가 "~다"·"~함"·"~니다"로 끝나지 않는다
//   6. 재생성 자체 검사: 루트판에서 옛 파일 8개의 인물 칸(starter-handoffs는 4단계부터 루트·장 칸 전부)을 다시 만들어 지금 파일과 비교한 다른 줄을 diffs에 넣는다(허용 목록 대조는 scripts/lib/migration-allow.mjs, canon-check가 한 번에 한다)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BuildFile, BUILD_FILES } from '../lib/canon/schema.ts';
import { BUILD_ROUTE_FILES, CHAPTER_STAGES } from '../lib/canon/load.ts';
import { chapterView } from '../lib/canon/views.ts';
import { playbookGroups } from '../lib/canon/legacy-chapters.ts';
import { parseRefs, missingRefs, plainText } from '../lib/canon/refs.ts';
import { bareNames } from '../lib/canon/names.ts';
import { pathClasses, floorLabel, goalWhen, examSkills } from '../lib/canon/templates/path.ts';
import { PHRASES, personSummary, cautionAlexandra, joinChapter, joinFromTasks, recruitOnlyReason, charioteerGoal, charioteerSkills, examLine } from '../lib/canon/templates/person.ts';
import * as L from '../lib/canon/legacy-builds.ts';
import { deepDiff } from '../lib/canon/diff.ts';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v));
/** 노드 안의 모든 글(열쇠·경로와 함께). */
function* strings(v, at = '') { if (typeof v === 'string') yield [at, v]; else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* strings(v[i], `${at}[${i}]`); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* strings(x, at ? `${at}.${k}` : k); }

const ENDING = /(?:다|함|요)$/;
// 끝이 다·함·요인 명사(Fable 검토 50 L1): 이름(레다·에스메랄다 — canon-chapters-check 자체 시험이 사전의 그런 이름을 모두 확인)·보관함·필요·소요·중요·주요·개요
const NOUN_FINAL = /(?:레다|에스메랄다|보관함|필요|소요|중요|주요|개요)$/;
const segments = text => text.split(/ · |(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
/** 끝맺음 자리: 끝의 빈칸·마침표·느낌표, 괄호 묶음 "(…)"(출처·꼬리말, Fable 검토 50 M1: "남지 않는다(altema)"), 닫는 괄호·낫표를 되풀이해 벗긴다. */
//   괄호 묶음을 벗길 때 그 안 글의 끝맺음도 본다(Fable 검토 50-2 M1-2: "선택(…있다)"를 잡음, 겹친 괄호 "준비한다(A(B))"는 되풀이로, L1-2).
/** 끝 괄호 묶음의 여는 괄호 자리(겹친 괄호 짝 맞춤). 끝이 ")"가 아니거나 짝이 없으면 -1. */
const openOf = t => { if (!t.endsWith(')')) return -1; let d = 0; for (let i = t.length - 1; i >= 0; i--) { if (t[i] === ')') d++; else if (t[i] === '(' && --d === 0) return i; } return -1; };
const endsBad = s => { let t = s, prev; do { prev = t; t = t.replace(/\s+$/, '').replace(/[.!]+$/, ''); const o = openOf(t);
  if (o >= 0) { if (endsBad(t.slice(o + 1, -1))) return true; t = t.slice(0, o); } else t = t.replace(/[)」\]]+$/, ''); } while (t !== prev);
  return ENDING.test(t) && !NOUN_FINAL.test(t); };
/** [U91] 명사형이 아닌 글 조각(끝맺음 "~다"·"~함"·"~니다"·"~요", 뒤에 괄호 묶음·닫는 괄호가 붙어도, 괄호 안 글의 끝도). 줄 나눔마다 따로 본다. */
export const notNoun = text => text.split('\n').flatMap(segments).filter(endsBad);
/** [U91] 틀 문장 끝맺음 검사(팀 틀 검사 scripts/canon-team-check.mjs, 장 파일 손 글 검사 scripts/canon-chapters-check.mjs도 쓴다). */
export const nounOnly = (text, where, what = '틀 문장') => { for (const s of notNoun(text)) assert.fail(`[U91] ${what}이 명사형이 아니다(${where}): ${JSON.stringify(s)}`); };

/** 참조 글 하나: 문법·참조 id·낡은 참조(allowed = 그 인물 경로의 병종 id, 없으면 보지 않음)·맨이름. 참조 수와 경로 밖 표시 수를 돌려준다. */
export function checkRefText(canon, where, at, text, allowed) {
  let refs = 0, others = 0;
  const tokens = parseRefs(text, `${where} ${at}`);
  const missing = missingRefs(tokens, canon);
  assert.deepEqual(missing, [], `${where} ${at} 없는 참조: ${missing.join(', ')}`);
  for (const k of tokens) {
    if (k.t !== 'text') refs++;
    if (k.t === 'class' && allowed) {
      if (k.other) { others++; assert.ok(!allowed.has(k.id), `${where} ${at} 경로 안 병종에 other 표시(낡은 표시): {class:${k.id}:other}`); }
      else assert.ok(allowed.has(k.id), `${where} ${at} 낡은 참조: 이 인물 경로에 없는 병종 {class:${k.id}} — 경로를 고치거나, 일부러면 {class:${k.id}:other}`);
    }
  }
  // 맨이름은 글 조각뿐 아니라 글 그대로 들어가는 값({n:}·{em:} 글, 링크 글, 재료 단추 뒤 글)에서도 찾는다(Fable 검토 44 L3)
  const free = tokens.map(k => k.t === 'text' || k.t === 'num' || k.t === 'em' ? k.text : k.t === 'link' || k.t === 'term' ? k.label : k.t === 'mat' ? k.suffix : '').filter(Boolean);
  const bare = bareNames(free.join('\u0000'), canon);
  assert.deepEqual(bare.map(h => h.name), [], `${where} ${at} 맨이름(참조로 적는다): ${bare.map(h => `${h.name} → {${h.ref}}`).join(', ')}`);
  return { refs, others };
}
/** 노드 안의 모든 글(열쇠·경로와 함께). */
export { strings };

/** [U91] 정본 손 글 끝맺음(6단계 6-7): 루트판·gold.json·training.json·prep.json의 한글 글 칸 전부(파일 머리 note·출처·이름표 칸 뺌). 6단계 전에는 예외였다. */
const NOUN_SKIP = new Set(['source', 'nameSource', 'listSource', 'imageSource', 'reviewUrl', 'japanese', 'decision', 'slug', 'icon', 'portrait', 'reviewed', 'sources']);
export function checkCanonNoun(canon) {
  let n = 0;
  const files = { ...Object.fromEntries(Object.entries(canon.builds).map(([r, j]) => [`builds/${r}`, j])), gold: canon.gold, training: canon.training, prep: canon.prep };
  for (const [f, j] of Object.entries(files)) {
    const walk = (v, at) => { if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`)); else if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) if (!NOUN_SKIP.has(k) && `${at}.${k}` !== '.note') walk(x, `${at}.${k}`); }
      else if (typeof v === 'string' && /[가-힣]/.test(v)) { n++; let t; try { t = plainText(parseRefs(v, at), canon); } catch { t = v; } for (const s of notNoun(t)) assert.fail(`[U91] 정본 손 글이 명사형이 아니다(content/canon/${f}.json${at}): ${JSON.stringify(s)}`); } };
    walk(j, ''); }
  return n;
}
export function checkBuilds(canon, diffs = []) {
  const before = diffs.length;
  // 1. 모양·id
  assert.deepEqual([...BUILD_FILES], [...BUILD_ROUTE_FILES], 'schema.ts BUILD_FILES와 load.ts BUILD_ROUTE_FILES가 다르다');
  const has = { c: new Set(canon.characters.characters.map(c => c.id)), class: new Set(canon.classes.classes.map(c => c.id)), skill: new Set(canon.skills.skills.map(s => s.id)) };
  let records = 0, refs = 0, others = 0;
  const baselineIds = new Set(Object.keys(read('content/canon/ids-baseline.json').ids));
  for (const route of BUILD_FILES) {
    const f = canon.builds[route], where = `content/canon/builds/${route}.json`;
    const r = BuildFile.safeParse(f);
    assert.ok(r.success, `${where} 모양 오류:\n${r.success ? '' : r.error.issues.slice(0, 20).map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
    assert.equal(f.route, route, `${where} route가 파일 이름과 다르다`);
    const seen = new Set();
    for (const b of f.records) {
      records++;
      assert.ok(has.c.has(b.character), `${where} 없는 인물 id: ${b.character}`);
      assert.ok(!seen.has(b.character), `${where} 인물 겹침: ${b.character}`); seen.add(b.character);
      for (const p of Object.values(b.parts || {})) {
        for (const id of [...p.path, ...(p.optionalClasses || []), ...(p.qualificationsOnly || []), ...Object.keys(p.steps || {}), p.next, p.entry?.class, p.growth, p.battle, p.middleClass].filter(Boolean)) assert.ok(has.class.has(id), `${where} ${b.character} 없는 병종 id: ${id}`);
        for (const id of Object.keys(p.steps || {})) assert.ok(p.path.includes(id), `${where} ${b.character} 경로에 없는 병종의 이유: ${id}`);
        for (const g of p.goals || []) { assert.ok(has.skill.has(g.skill), `${where} ${b.character} 없는 기능 id: ${g.skill}`); assert.ok((g.when === undefined) !== (g.deadline === undefined), `${where} ${b.character} 기한은 when·deadline 중 하나`); }
      }
      for (const id of b.plan?.path || []) assert.ok(has.class.has(id), `${where} ${b.character} 명단 경로 병종 id 없음: ${id}`);
      assert.ok(!!b.parts === !!b.join, `${where} ${b.character} parts와 join은 함께 있다`);
      if (!b.parts) assert.ok(b.plan?.path && b.plan.role && b.plan.roleReason, `${where} ${b.character} 육성 칸이 없는 명단 인물은 경로·역할·이유를 직접 가진다`);
    }
    for (const id of [...f.roster.part1Core, ...f.roster.part2Core, ...f.roster.part2Development, ...f.roster.plan.rows, ...(f.charioteer?.excluded || []), ...(f.roster.armyExamQueue || [])]) assert.ok(has.c.has(id), `${where} 명단 인물 id 없음: ${id}`);
    for (const id of f.roster.plan.rows) assert.ok(seen.has(id), `${where} 명단 줄 인물에 사본이 없다: ${id}`);
    // 1부 출격 인계(4단계): 명단 인물 id, 장 체크 id는 ID 기준 목록에 있는 것만(ID는 계산하지 않고 적은 그대로)
    const h = f.roster.handoff;
    for (const id of [...h.bridge, ...h.extraSlots, ...h.dungeonAndPart2]) assert.ok(has.c.has(id), `${where} 인계 명단 인물 id 없음: ${id}`);
    // 주력(명단 요약 맨 앞 인물, 계산)은 비어 있지 않고 교대·추가 칸과 겹치지 않는다(Fable 검토 43 L6)
    const core = L.handoffCore(f);
    assert.ok(core.length >= 3, `${where} 명단 요약 summaries['1'] 맨 앞에서 주력 인물을 읽지 못했다`);
    // 계산한 주력은 1부 우선 전력(part1Core) 안에 있다(Fable 재검토 N4: 명단 요약 글을 읽는 계산이 7단계 뒤에도 안전하도록)
    for (const id of core) assert.ok(f.roster.part1Core.includes(id), `${where} 명단 요약 맨 앞 주력 인물이 1부 우선 전력(part1Core)에 없다: ${id}`);
    for (const id of [...h.bridge, ...h.extraSlots]) assert.ok(!core.includes(id), `${where} 인계 교대·추가 칸 인물이 주력과 겹친다: ${id}`);
    for (const id of h.checks) assert.ok(baselineIds.has(id), `${where} 인계 장 체크 id가 ID 기준 목록(content/canon/ids-baseline.json)에 없다: ${id}`);
    // 2. 참조 · 3. 낡은 참조 · 4. 맨이름
    const check = (at, text, allowed) => { const c = checkRefText(canon, where, at, text, allowed); refs += c.refs; others += c.others; };
    for (const b of f.records) {
      const allowed = pathClasses(b);
      for (const [at, text] of strings(b)) if (at !== 'character') check(`${b.character}.${at}`, text, b.parts ? allowed : undefined);
      for (const p of Object.values(b.parts || {})) for (const g of p.goals || []) if (g.deadline?.startsWith('exam:')) assert.ok(allowed.has(g.deadline.slice(5)), `${where} ${b.character} 기능 기한이 경로 밖 병종: ${g.deadline}`);
    }
    for (const [at, text] of strings({ roster: f.roster, charioteer: f.charioteer })) check(at, text);
  }
  // 5. [U91] 틀 끝맺음
  // 끝맺음 뒤 닫는 괄호·낫표가 붙어도 잡는다("…유지한다)", Fable 검토 L2). "~없음"·"~있음" 같은 명사형은 허용.
  for (const file of readdirSync('lib/canon/templates').filter(f => f.endsWith('.ts'))) {
    const src = readFileSync(`lib/canon/templates/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/(?<=[;,{}()\]])\s*\/\/.*$/gm, '');
    for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
      const lit = (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, 'X');
      if (/[가-힣]/.test(lit)) nounOnly(lit, `lib/canon/templates/${file} 글 조각`);
    }
  }
  let outputs = 0;
  const out = (text, where) => { outputs++; nounOnly(text, where); };
  for (const v of Object.values(PHRASES)) out(v, 'PHRASES');
  out(joinChapter(3), 'joinChapter'); out(cautionAlexandra('X'), 'cautionAlexandra'); out(cautionAlexandra(), 'cautionAlexandra'); out(joinFromTasks('5장'), 'joinFromTasks');
  for (const dungeon of [false, true]) for (const merge of [false, true]) for (const pairs of [[], ['X']]) for (const pairs3 of [[], ['Y']]) for (const part of ['1', '3']) out(recruitOnlyReason({ dungeon, merge, pairs, pairs3, part, routeKo: 'Z' }), 'recruitOnlyReason');
  const exam = { tier: 'T', level: '20', renown: '4', required: 'R', choice: 'Q', unlock: '', weapons: [] };
  out(charioteerGoal(exam), 'charioteerGoal'); out(examLine(exam), 'examLine');
  for (const part of ['1', '2']) for (const s of charioteerSkills([{ skill: '창술', target: 'B', kind: '함께 준비', when: 'W', why: 'Y' }], part, [], [], () => undefined)) out(s.when, 'charioteerSkills');
  for (const b of Object.values(canon.builds).flatMap(f => f.records).filter(b => b.parts)) { const fl = floorLabel(canon, b.parts['1']); if (fl) out(fl, 'floorLabel'); for (const p of Object.values(b.parts)) for (const g of p.goals || []) if (g.deadline) out(goalWhen(canon, g), 'goalWhen'); for (const id of b.parts['1'].path) { const e = examSkills(canon, id); if (e) out(e, 'examSkills'); } }
  // 요약 틀의 모든 갈래(손 글 자리에는 빈 값, 틀 문장만 남게)
  for (const name of ['X', '누조', '알렉산드라', '이오']) for (const avoid of [false, true]) for (const badge of [undefined, '던전 회복용 영입']) for (const lane of ['보존·수집', '이야기 주력', '기능 준비·2부 교대', '추가 칸·역할 교대', '']) for (const part of ['1', '2', '3']) for (const final25 of [false, true]) for (const join of [{}, { joinLabel: '시작 동료' }, { chapter: 4 }]) {
    const s = personSummary({ name, badge, joinLabel: join.joinLabel, readiness: { investmentLane: lane, final25, joinTargetChapter: join.chapter }, goal: {}, data: { avoid, finalClasses: [], classes: [], skills: [], exams: {}, steps: {} }, reason: '' }, part);
    for (const t of [s.join, s.battle, ...s.goals, ...s.stop, ...s.caution]) out(t, `personSummary ${name}/${part}/${lane}`);
  }
  // 6. 재생성 자체 검사
  const cmp = (file, before, after) => { for (const d of deepDiff(before, plain(after))) diffs.push({ path: `${file}#${d.path}`, before: d.before, after: d.after }); };
  cmp('content/data/phase-goals.json', read('content/data/phase-goals.json').routes, L.phaseGoalsRoutes(canon));
  cmp('content/data/training-priorities.json', read('content/data/training-priorities.json').routes, L.trainingPrioritiesRoutes(canon));
  cmp('content/data/unit-readiness.json', read('content/data/unit-readiness.json').routes, L.unitReadinessRoutes(canon));
  const rs = read('content/data/roster-selection.json'), rsg = L.rosterSelectionParts(canon);
  cmp('content/data/roster-selection.json', { routes: rs.routes, capacities: rs.capacities }, rsg);
  cmp('content/data/roster-plan.json', read('content/data/roster-plan.json').map(({ collectOnly, ...x }) => x), L.rosterPlanFile(canon));
  cmp('content/cai-charioteer.json', read('content/cai-charioteer.json'), L.caiCharioteerFile(canon));
  cmp('content/data/class-path-reasons.json', L.projectClassPathReasons(read('content/data/class-path-reasons.json').routes), L.classPathReasonParts(canon));
  // starter-handoffs: 루트·장 칸 전부(4단계, 루트 전체 규칙·근거·지원 순서는 아직 옛 파일만)
  const sh = read('content/data/starter-handoffs.json');
  cmp('content/data/starter-handoffs.json', { routes: sh.routes, chapters: sh.chapters }, L.starterHandoffParts(canon));
  // 7. 할 일 저장 글 = 인계 정본(4단계, 5단계에서 할 일 블록이 정본을 그릴 때까지, Fable 검토 43 M3·L16)
  //   할 일 표시 자료(content/derived/checklist.json)의 '막타 배분' 메모 = roster.handoff.finish(2부 군행동은 warFinish). 띄어쓰기와 병종 등급 작은 글(small)은 빼고 비교한다.
  //   playbook.json 묶음 메모: '막타 배분' = finish(2부 warFinish), '교대·투자' = 명단 요약 summaries['1'](장마다 교대 글).
  //   장 체크 id(handoff.checks[i])의 묶음은 그 루트 1부 i+1장 묶음이다.
  const flat = (n, skipSmall) => typeof n === 'string' ? n : n.tag === 'small' && skipSmall ? '' : n.children.map(x => flat(x, skipSmall)).join('');
  const squash = t => t.replace(/\s+/g, '');
  const memoOf = (route, war) => { const h = canon.builds[route].roster.handoff, t = war ? h.warFinish : h.finish; return t === undefined ? undefined : L.textOf(canon, t); };
  let memos = 0, notes = 0;
  //   옮긴 스테이지(5단계)는 옛 사본이 얼어 있으므로 장 정본에서 만든 쪽(chapterView·playbookGroups)을 본다(Fable 검토 44 M4). 최소 수는 그대로.
  const stagesNow = read('content/derived/checklist.json').stages.map(st => CHAPTER_STAGES.includes(st.id) ? { ...st, chapters: chapterView(st.id, canon).chapters } : st);
  const groupsNow = read('content/data/playbook.json').groups.flatMap((g, i, all) => !CHAPTER_STAGES.includes(g.stage) ? [g] : all.findIndex(x => x.stage === g.stage) === i ? playbookGroups(canon, g.stage) : []);
  for (const st of stagesNow) { const m = st.id.match(/^(theodora|leda|dietrich|cai)(-war)?-plan$/); if (!m) continue;
    const route = m[1], war = !!m[2], h = canon.builds[route].roster.handoff;
    for (const ch of st.chapters) {
      for (const b of ch.blocks) { const walk = nodes => { for (const n of nodes) { if (typeof n === 'string') continue; const kids = n.children.filter(x => typeof x !== 'string');
        if (n.tag === 'tr' && kids[0]?.tag === 'th' && /^(막타 배분|교대·투자)$/.test(flat(kids[0]))) { const want = flat(kids[0]) === '막타 배분' ? memoOf(route, war) : undefined;
          assert.ok(want !== undefined, `할 일 저장 메모 '${flat(kids[0])}'에 맞는 인계 정본 글이 없다: ${st.id} ${ch.title} ${b.id}`);
          assert.equal(squash(flat(kids[1], true)), squash(want), `할 일 저장 메모 '막타 배분'이 인계 정본(${route} ${war ? 'warFinish' : 'finish'})과 다르다: ${st.id} ${ch.title} ${b.id}`); memos++; continue; }
        walk(n.children); } }; walk(b.notes); }
      if (!war) { const num = +(ch.title.match(/^(\d+)장$/)?.[1] || 0), checkId = h.checks[num - 1];
        if (num) assert.ok(ch.blocks.some(b => b.id === checkId.replace(/--deployment-budget$/, '')), `${route} 인계 장 체크 id ${checkId}의 묶음이 1부 ${ch.title}에 없다`); }
    } }
  for (const g of groupsNow) { const m = g.stage.match(/^(theodora|leda|dietrich|cai)(-war)?-plan$/); if (!m) continue;
    for (const n of g.notes) { if (n.category === '막타 배분') { const want = memoOf(m[1], !!m[2]); assert.equal(n.text, want, `playbook.json ${g.id} '막타 배분'이 인계 정본과 다르다`); notes++; }
      if (n.category === '교대·투자') { assert.ok(!m[2], `playbook.json ${g.id} 2부 '교대·투자'에 맞는 정본 글이 없다`); // 옮긴 1부는 장 파일이 빈 글이고 불러올 때 summaries['1']에서 채운다(6단계 6-2, lib/canon/load.ts) — 줄 나눔만 빼고 같아야 한다
        const sumText = L.textOf(canon, canon.builds[m[1]].roster.summaries['1']);
        assert.equal(n.text.replace(/\n/g, ''), sumText, `playbook.json ${g.id} '교대·투자'가 명단 요약 summaries['1']과 다르다`); notes++; } } }
  assert.ok(memos >= 100 && notes >= 150, `할 일 인계 메모 비교 수가 너무 적다(표시 ${memos}·playbook ${notes})`);
  return { summary: `루트판 ${BUILD_FILES.length}개·사본 ${records}건·참조 ${refs}개(경로 밖 표시 ${others})·[U91] 틀 결과 ${outputs}개 명사형·할 일 인계 메모 ${memos}+${notes}곳 = 정본·재생성 다른 줄 ${before === undefined ? 0 : diffs.length - before}개`, outputs };
}
