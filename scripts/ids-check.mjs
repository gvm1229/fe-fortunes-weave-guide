// 체크 ID 기준 목록 검사(docs/canon-restructure-plan.md 0단계 · 2026-12-04).
// 체크 기록(MongoDB의 checks)은 할 일·묶음 ID를 열쇠로 쓴다. 체크 계산은 ID·부모 묶음·inheritLegacy를 함께 쓰므로(lib/check-state.ts checked) 셋이 모두 그대로여야 기록이 사라지지 않는다.
//   node scripts/ids-check.mjs          — 기준 목록(content/canon/ids-baseline.json)의 ID가 모두 지금 자료에 활성 또는 은퇴로 있고 종류·부모·inheritLegacy가 같은지,
//                                        지금 자료의 ID가 모두 기준 목록에 있는지, 기준 목록이 마지막 배포(origin/main, 없으면 HEAD) 판에서 더하기만 했는지 본다.
//   node scripts/ids-check.mjs --add    — 지금 자료에만 있는 새 ID를 기준 목록 끝에 더한다(지우기·바꾸기는 하지 않는다).
//                                        기준 목록의 retired는 그 ID를 더한 때의 상태 기록이다. 지금은 활성이든 은퇴든 기록이 남으므로 둘 다 통과한다.
//   node scripts/ids-check.mjs --live   — (관문 밖, 읽기만) 실제 진행 기록 GET /api/progress의 체크 열쇠·육성 기록 열쇠·내 상태 열쇠가 지금 자료에 모두 있는지 본다. API에 쓰지 않는다.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { CHAPTER_STAGES, loadCanon } from '../lib/canon/load.ts';
import { playbookGroups } from '../lib/canon/legacy-chapters.ts';
const BASELINE = 'content/canon/ids-baseline.json', LIVE = 'https://fe-fortunes-weave-guide-megi.netlify.app';
const read = p => JSON.parse(readFileSync(p, 'utf8'));

/** 지금 자료의 ID 표: id → {kind, parent, inheritLegacy, retired}. 순서는 content/check-ids.json 순서. */
export function currentIds() {
  const pb = read('content/data/playbook.json'), ids = read('content/check-ids.json'), rc = read('content/source/react-content.json');
  const map = new Map(), put = (id, v) => { assert.ok(!map.has(id), `playbook에 같은 ID가 두 번: ${id}`); map.set(id, v); };
  // 5단계: 옮긴 스테이지의 묶음·할 일 id·부모·inheritLegacy는 장 정본에서 읽고 옛 playbook 묶음은 건너뛴다(check-ids.json·allTaskIds 대조는 그대로, Fable 계획 검토 11)
  const canon = CHAPTER_STAGES.length ? loadCanon() : undefined;
  const groups = [...pb.groups.filter(g => !CHAPTER_STAGES.includes(g.stage)), ...CHAPTER_STAGES.flatMap(st => playbookGroups(canon, st))];
  for (const g of groups) { put(g.id, { kind: 'group', parent: null, inheritLegacy: null, retired: false }); for (const a of g.actions) put(a.id, { kind: 'action', parent: g.id, inheritLegacy: a.inheritLegacy, retired: false }); }
  for (const g of pb.retiredGroups) { put(g.id, { kind: 'group', parent: null, inheritLegacy: null, retired: true }); for (const a of g.actions) put(a.id, { kind: 'action', parent: g.id, inheritLegacy: a.inheritLegacy, retired: true }); }
  for (const a of pb.retiredActions) put(a.id, { kind: 'action', parent: a.parentTask, inheritLegacy: a.inheritLegacy, retired: true });
  assert.equal(new Set(ids).size, ids.length, 'content/check-ids.json에 같은 ID가 두 번');
  assert.deepEqual(new Set(rc.allTaskIds), new Set(ids), 'react-content.json allTaskIds와 check-ids.json이 다르다');
  const missing = ids.filter(id => !map.has(id)), extra = [...map.keys()].filter(id => !ids.includes(id));
  assert.deepEqual(missing, [], `check-ids.json에만 있는 ID(playbook에 없음): ${missing.join(', ')}`);
  assert.deepEqual(extra, [], `playbook에만 있는 ID(check-ids.json에 없음): ${extra.join(', ')}`);
  return new Map(ids.map(id => [id, map.get(id)]));
}

/** 한 줄에 ID 하나: git diff에서 더한 ID가 줄 단위로 보인다. */
function writeBaseline(entries) {
  mkdirSync('content/canon', { recursive: true });
  const lines = entries.map(([id, v]) => `    ${JSON.stringify(id)}: ${JSON.stringify(v)}`);
  writeFileSync(BASELINE, `{\n  "schemaVersion": 1,\n  "note": "체크 ID 기준 목록(2026-12-04 0단계). 더하기만 한다: 지우거나 부모·inheritLegacy를 바꾸지 않는다. 지운 줄은 playbook 은퇴 목록으로 옮긴다(retired는 그 ID를 더한 때의 상태 기록). node scripts/ids-check.mjs --add로 새 ID를 더한다.",\n  "ids": {\n${lines.join(',\n')}\n  }\n}\n`);
}

const same = (a, b) => a.kind === b.kind && a.parent === b.parent && a.inheritLegacy === b.inheritLegacy;
const show = v => `${v.kind} 부모=${v.parent} inheritLegacy=${v.inheritLegacy}${v.retired ? ' 은퇴' : ''}`;

function check(add) {
  const now = currentIds();
  if (!existsSync(BASELINE)) {
    if (!add) throw new Error(`${BASELINE}가 없다. 처음 한 번 node scripts/ids-check.mjs --add로 만든다.`);
    writeBaseline([...now]); console.log(`기준 목록을 만들었다: ID ${now.size}개`); return;
  }
  const base = read(BASELINE).ids, errors = [];
  // 1) 기준 ID는 모두 활성 또는 은퇴로 남아 있고 종류·부모·inheritLegacy가 같다.
  for (const [id, b] of Object.entries(base)) {
    const n = now.get(id);
    if (!n) errors.push(`사라진 ID: ${id} (기준 ${show(b)}) — 지우지 말고 playbook 은퇴 목록으로 옮긴다`);
    else if (!same(b, n)) errors.push(`바뀐 ID: ${id} 기준 ${show(b)} → 지금 ${show(n)}`);
  }
  // 2) 기준 목록은 마지막 배포(origin/main) 판에서 더하기만 했다(줄 삭제·값 변경 금지). origin/main에 파일이 없으면 HEAD 판과 비교한다.
  //    (HEAD만 보면 배포 전 로컬 커밋에서 지운 줄을 놓친다. Fable 검토 지적 2)
  //    origin/main과 HEAD 두 판 모두와 비교한다(배포 전 로컬 커밋 사이의 삭제도 잡음, Fable 0단계 재검토 지적 2).
  const refs = ['origin/main', 'HEAD'].map(ref => [ref, spawnSync('git', ['show', `${ref}:${BASELINE}`], { encoding: 'utf8', maxBuffer: 64 << 20 })]).filter(([, r]) => r.status === 0);
  console.log(refs.length ? `기준 목록 더하기만 비교: ${refs.map(([ref]) => ref).join('·')} 판` : '기준 목록 더하기만 비교: origin/main·HEAD 모두 파일 없음(건너뜀)');
  for (const [headRef, head] of refs) {
    for (const [id, h] of Object.entries(JSON.parse(head.stdout).ids)) {
      const b = base[id];
      if (!b) errors.push(`기준 목록에서 지운 ID: ${id} (${headRef}에 있음)`);
      else if (!same(h, b) || h.retired !== b.retired) errors.push(`기준 목록에서 바꾼 ID: ${id} ${headRef} ${show(h)} → 지금 ${show(b)}`);
    }
  }
  // 3) 지금 자료의 새 ID는 기준 목록에 더해야 한다.
  const fresh = [...now].filter(([id]) => !Object.hasOwn(base, id));
  if (add && !errors.length && fresh.length) { writeBaseline([...Object.entries(base), ...fresh]); console.log(`기준 목록에 새 ID ${fresh.length}개를 더했다.`); return; }
  if (fresh.length) errors.push(`기준 목록에 없는 새 ID ${fresh.length}개: ${fresh.slice(0, 20).map(([id]) => id).join(', ')}${fresh.length > 20 ? ' …' : ''} — node scripts/ids-check.mjs --add`);
  if (errors.length) { console.error(errors.join('\n')); throw new Error(`ID 검사 실패 ${errors.length}건`); }
  const retired = [...now.values()].filter(v => v.retired).length;
  console.log(`통과: ID 기준 목록 ${Object.keys(base).length}개 모두 남음 · 지금 활성 ${now.size - retired} · 은퇴 ${retired} · 종류·부모·inheritLegacy 같음`);
}

async function live() {
  const now = currentIds();
  const res = await fetch(LIVE + '/api/progress', { method: 'GET', headers: { accept: 'application/json' } });
  if (res.status !== 200) throw new Error(`${LIVE}/api/progress 응답 ${res.status}`);
  const raw = await res.json(), body = raw.data || { checks: {} }, problems = [];// 응답: {revision, updatedAt, data: CheckState|null}
  body.revision = raw.revision;
  const keys = Object.keys(body.checks || {}), on = keys.filter(k => body.checks[k] === true);
  for (const k of keys) if (!now.has(k)) problems.push(`체크 열쇠가 자료에 없음: ${k}=${body.checks[k]}`);
  // 육성 기록 열쇠는 정본 사전과 맞춘다(2026-12-04 1단계): 인물 id(yuphas slug)·병종 고르기 창 병종 id(classId)·기능 id(skills 열쇠).
  const slugs = new Set(read('content/canon/characters.json').characters.map(c => c.id)), classes = new Set(read('content/canon/classes.json').classes.filter(c => c.pick).map(c => c.id)), skills = new Set(read('content/canon/skills.json').skills.map(s => s.id));
  let builds = 0;
  for (const [route, rows] of Object.entries(body.builds || {})) {
    if (!['theodora', 'leda', 'dietrich', 'cai', 'part3'].includes(route)) problems.push(`육성 기록 루트가 없음: ${route}`);
    for (const [slug, b] of Object.entries(rows || {})) {
      builds++;
      if (!slugs.has(slug)) problems.push(`육성 기록 인물 slug가 자료에 없음: ${route}/${slug}`);
      if (b && b.classId !== undefined && !classes.has(b.classId)) problems.push(`육성 기록 병종이 자료에 없음: ${route}/${slug} classId=${b.classId}`);
      for (const k of Object.keys(b?.skills || {})) if (!skills.has(k)) problems.push(`육성 기록 기능 열쇠가 자료에 없음: ${route}/${slug} skills.${k}`);
    }
  }
  const cat = read('content/data/boon-catalog.json'), boons = new Set(cat.boons.map(b => b.id)), gods = new Set(cat.gods.map(g => g.name));
  for (const id of Object.keys(body.status?.boons || {})) if (!boons.has(id)) problems.push(`내 상태 축복 ID가 자료에 없음: ${id}`);
  for (const name of Object.keys(body.status?.gods || {})) if (!gods.has(name)) problems.push(`내 상태 신 이름이 자료에 없음: ${name}`);
  const retiredOn = on.filter(k => now.get(k)?.retired);
  if (problems.length) { console.error(problems.join('\n')); throw new Error(`실제 진행 기록 열쇠 ${problems.length}건이 지금 자료에 없다`); }
  console.log(`통과(읽기만): ${LIVE} revision ${body.revision} · 체크 열쇠 ${keys.length}개(켜짐 ${on.length}, 그중 은퇴 ID ${retiredOn.length}) · 육성 기록 ${builds}명 · 축복 ${Object.keys(body.status?.boons || {}).length} · 신 ${Object.keys(body.status?.gods || {}).length} 모두 자료에 있음`);
}

if (process.argv.includes('--live')) await live(); else check(process.argv.includes('--add'));
