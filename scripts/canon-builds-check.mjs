// 루트판 검사(docs/canon-restructure-plan.md 1절 검사·2단계, 2026-12-04). scripts/canon-check.mjs가 부른다.
//   1. 모양(zod BuildFile)·파일 이름 = route·인물 id 겹침·id가 사전에 있는지(인물·병종·기능·명단)
//   2. 참조 글: 모든 글 칸이 참조 문법에 맞고, 참조 id가 사전에 있다
//   3. 낡은 참조: 인물 사본 글이 그 인물 경로(모든 부의 path·next·선택·자격·가입·손 결정 병종)에 없는 병종을 가리키면 실패. 일부러 그런 곳은 {class:id:other}.
//      표시가 경로 안 병종에 붙어 있어도 실패(표시가 낡음). 기능 기한 exam:<병종>도 경로 안이어야 한다.
//   4. 맨이름: 참조 밖 글에 인물·병종·기능·물품 이름이 그대로 있으면 실패(lib/canon/names.ts)
//   5. [U91] 틀이 새로 만드는 문장은 두괄식 단답형·명사형: lib/canon/templates/*.ts의 글 조각과 틀 결과(모든 갈래를 자리표시 값으로 돌림)가 "~다"·"~함"·"~니다"로 끝나지 않는다
//   6. 재생성 자체 검사: 루트판에서 옛 파일 7개의 인물 칸을 다시 만들어 지금 파일과 비교. 다른 줄은 content/canon/migration-allow.json regen과 정확히 같아야 한다(빠짐·남음 모두 실패)
//   7. 화면 글 스냅숏: migration-allow.json snapshotBase 커밋과 비교해 바뀐 줄(content/snapshot/*.txt)은 모두 snapshot에 있고, 남는 항목도 없어야 한다
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { BuildFile, BUILD_FILES } from '../lib/canon/schema.ts';
import { BUILD_ROUTE_FILES } from '../lib/canon/load.ts';
import { parseRefs, missingRefs } from '../lib/canon/refs.ts';
import { bareNames } from '../lib/canon/names.ts';
import { pathClasses, floorLabel, goalWhen, examSkills } from '../lib/canon/templates/path.ts';
import { PHRASES, personSummary, cautionAlexandra, joinChapter, joinFromTasks, recruitOnlyReason, charioteerGoal, charioteerSkills, examLine } from '../lib/canon/templates/person.ts';
import * as L from '../lib/canon/legacy-builds.ts';
import { deepDiff } from '../lib/canon/diff.ts';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v));
/** 노드 안의 모든 글(열쇠·경로와 함께). */
function* strings(v, at = '') { if (typeof v === 'string') yield [at, v]; else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* strings(v[i], `${at}[${i}]`); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* strings(x, at ? `${at}.${k}` : k); }

export function checkBuilds(canon) {
  // 1. 모양·id
  assert.deepEqual([...BUILD_FILES], [...BUILD_ROUTE_FILES], 'schema.ts BUILD_FILES와 load.ts BUILD_ROUTE_FILES가 다르다');
  const has = { c: new Set(canon.characters.characters.map(c => c.id)), class: new Set(canon.classes.classes.map(c => c.id)), skill: new Set(canon.skills.skills.map(s => s.id)) };
  let records = 0, refs = 0, others = 0;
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
    for (const id of [...f.roster.part1Core, ...f.roster.part2Core, ...f.roster.part2Development, ...f.roster.plan.rows, ...(f.charioteer?.excluded || [])]) assert.ok(has.c.has(id), `${where} 명단 인물 id 없음: ${id}`);
    for (const id of f.roster.plan.rows) assert.ok(seen.has(id), `${where} 명단 줄 인물에 사본이 없다: ${id}`);
    // 2. 참조 · 3. 낡은 참조 · 4. 맨이름
    const check = (at, text, allowed) => {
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
      const bare = bareNames(tokens.filter(k => k.t === 'text').map(k => k.text).join('\u0000'), canon);
      assert.deepEqual(bare.map(h => h.name), [], `${where} ${at} 맨이름(참조로 적는다): ${bare.map(h => `${h.name} → {${h.ref}}`).join(', ')}`);
    };
    for (const b of f.records) {
      const allowed = pathClasses(b);
      for (const [at, text] of strings(b)) if (at !== 'character') check(`${b.character}.${at}`, text, b.parts ? allowed : undefined);
      for (const p of Object.values(b.parts || {})) for (const g of p.goals || []) if (g.deadline?.startsWith('exam:')) assert.ok(allowed.has(g.deadline.slice(5)), `${where} ${b.character} 기능 기한이 경로 밖 병종: ${g.deadline}`);
    }
    for (const [at, text] of strings({ roster: f.roster, charioteer: f.charioteer })) check(at, text);
  }
  // 5. [U91] 틀 끝맺음
  // 끝맺음 뒤 닫는 괄호·낫표가 붙어도 잡는다("…유지한다)", Fable 검토 L2). "~없음"·"~있음" 같은 명사형은 허용.
  const ENDING = /(?:다|함|니다|요)[.!]?[)」\]]*\s*$/;
  const segments = text => text.split(/ · |(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
  const nounOnly = (text, where) => { for (const s of segments(text)) assert.ok(!ENDING.test(s), `[U91] 틀 문장이 명사형이 아니다(${where}): ${JSON.stringify(s)}`); };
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
  const allow = read('content/canon/migration-allow.json');
  const diffs = [];
  const cmp = (file, before, after) => { for (const d of deepDiff(before, plain(after))) diffs.push({ path: `${file}#${d.path}`, before: d.before, after: d.after }); };
  cmp('content/data/phase-goals.json', read('content/data/phase-goals.json').routes, L.phaseGoalsRoutes(canon));
  cmp('content/data/training-priorities.json', read('content/data/training-priorities.json').routes, L.trainingPrioritiesRoutes(canon));
  cmp('content/data/unit-readiness.json', read('content/data/unit-readiness.json').routes, L.unitReadinessRoutes(canon));
  const rs = read('content/data/roster-selection.json'), rsg = L.rosterSelectionParts(canon);
  cmp('content/data/roster-selection.json', { routes: rs.routes, capacities: rs.capacities }, rsg);
  cmp('content/data/roster-plan.json', read('content/data/roster-plan.json').map(({ collectOnly, ...x }) => x), L.rosterPlanFile(canon));
  cmp('content/cai-charioteer.json', read('content/cai-charioteer.json'), L.caiCharioteerFile(canon));
  cmp('content/data/class-path-reasons.json', L.projectClassPathReasons(read('content/data/class-path-reasons.json').routes), L.classPathReasonParts(canon));
  const sh = read('content/data/starter-handoffs.json').routes;
  cmp('content/data/starter-handoffs.json', Object.fromEntries(Object.entries(sh).map(([k, v]) => [k, { starter: v.starter, automatic: v.automatic }])), L.starterParts(canon));
  const key = d => JSON.stringify([d.path, d.before ?? null, d.after ?? null]);
  const got = new Set(diffs.map(key)), listed = new Set(allow.regen.map(key));
  const missing = diffs.filter(d => !listed.has(key(d))), extra = allow.regen.filter(d => !got.has(key(d)));
  assert.deepEqual(missing.map(d => d.path), [], `루트판 재생성이 옛 파일과 다른데 허용 목록(content/canon/migration-allow.json regen)에 없다:\n${missing.slice(0, 10).map(d => `  ${d.path}: ${JSON.stringify(d.before)} → ${JSON.stringify(d.after)}`).join('\n')}`);
  assert.deepEqual(extra.map(d => d.path), [], `허용 목록 regen에 있는데 실제로는 다르지 않다(목록을 줄인다):\n${extra.slice(0, 10).map(d => `  ${d.path}`).join('\n')}`);
  for (const d of allow.regen) assert.ok(typeof d.reason === 'string' && d.reason.length > 5, `허용 목록 이유 없음: ${d.path}`);
  // 7. 스냅숏 바뀐 줄: 허용 목록의 snapshotBase 커밋과 지금 파일을 줄 묶음(같은 줄의 개수)으로 비교한다. 바뀐 줄은 모두 목록에 있어야 하고,
  //    목록에 있는데 실제로 바뀌지 않은 쌍(남는 항목)도 실패다(Fable 검토 L4). 배포 뒤에는 snapshot을 비우고 snapshotBase를 그 커밋으로 옮긴다.
  let snapLines = 0;
  const base = allow.snapshotBase;
  const git = base && spawnSync('git', ['rev-parse', '--verify', base + '^{commit}'], { encoding: 'utf8' });
  if (base) assert.ok(git.status === 0, `migration-allow.json snapshotBase 커밋이 없다: ${base}`);
  if (!base) assert.deepEqual(allow.snapshot, [], 'snapshot 항목이 있으면 snapshotBase(비교할 커밋)가 있어야 한다');
  if (base && existsSync('content/snapshot')) {
    const allowed = new Map();
    for (const e of allow.snapshot) { assert.ok(typeof e.reason === 'string' && e.reason.length > 5, `허용 목록 이유 없음: ${e.path}`); for (const [side, v] of [['-', e.before], ['+', e.after]]) if (v != null) { const k = `${e.path}\u0000${side}\u0000${v}`; allowed.set(k, (allowed.get(k) || 0) + (e.count || 1)); } }
    const changedAll = new Map();
    const count = text => { const m = new Map(); for (const l of text.split(/\r?\n/)) m.set(l, (m.get(l) || 0) + 1); return m; };
    const files = new Set([...readdirSync('content/snapshot').filter(f => f.endsWith('.txt')).map(f => `content/snapshot/${f}`), ...allow.snapshot.map(e => e.path)]);
    for (const path of files) {
      const old = spawnSync('git', ['show', `${base}:${path}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
      const before = count(old.status === 0 ? old.stdout : ''), after = count(existsSync(path) ? readFileSync(path, 'utf8') : '');
      for (const [side, x, y] of [['-', before, after], ['+', after, before]]) for (const [line, n] of x) { const changed = n - (y.get(line) || 0); if (changed > 0) { changedAll.set(`${path}\u0000${side}\u0000${line}`, changed); snapLines += changed; } }
    }
    for (const [k, n] of changedAll) { const ok = allowed.get(k) || 0, [path, side, line] = k.split('\u0000'); assert.ok(ok >= n, `화면 글 스냅숏 ${path}의 바뀐 줄(${side}, ${n}번)이 허용 목록(migration-allow.json snapshot)에 없다: ${JSON.stringify(line)}`); }
    const unused = [...allowed].filter(([k, n]) => n > (changedAll.get(k) || 0)).map(([k, n]) => { const [path, side, line] = k.split('\u0000'); return `  ${path} ${side} ${JSON.stringify(line)}: 목록 ${n}번 · 실제 ${changedAll.get(k) || 0}번`; });
    assert.deepEqual(unused, [], `허용 목록 snapshot에 실제로 바뀌지 않은 항목이 남아 있다(목록을 줄인다):\n${unused.slice(0, 15).join('\n')}`);
  }
  return `루트판 ${BUILD_FILES.length}개·사본 ${records}건·참조 ${refs}개(경로 밖 표시 ${others})·[U91] 틀 결과 ${outputs}개 명사형·재생성 다른 줄 ${diffs.length}개 = 허용 목록·스냅숏 바뀐 줄 ${snapLines}개 = 허용 목록(기준 ${base || '없음'})`;
}
