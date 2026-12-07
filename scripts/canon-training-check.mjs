// 훈련 정본 검사(docs/canon-restructure-plan.md 4단계, 2026-12-04). scripts/canon-check.mjs가 부른다.
//   1. 모양(zod TrainingFile)·id: 피할 조의 인물, 얼굴·목적 예외의 종류·장
//   2. 종류의 기능 id가 기능 사전에 있다 · 주의 글이 피할 조를 말한다 · 계산 잠금(lock, sha256)
//   3. 참조 글·맨이름: purpose·limit·purposeOverrides
//   4. 계산 잠금(lock)과 할 일 화면 자료(chapterView)의 '이번 장 · 매주 훈련 조' 표·그 묶음 얼굴 목록 = 정본 계산(trainingSection). 옛 weekly-training.json 비교는 7단계에 지움.
import assert from 'node:assert/strict';

import { createHash } from 'node:crypto';
import { TrainingFile } from '../lib/canon/schema.ts';
import { trainingSection, trainingRows, planLockText } from '../lib/canon/templates/training.ts';
import { textOf } from '../lib/canon/legacy-builds.ts';
import { weeklyTrainingFile } from '../lib/canon/legacy-training.ts';
import { trainingPlan, chapterView } from '../lib/canon/views.ts';
import { CHAPTER_STAGES } from '../lib/canon/load.ts';
import { checkRefText } from './canon-builds-check.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const text = n => typeof n === 'string' ? n : n.children.map(text).join('');

export function checkTraining(canon) {
  const t = canon.training, where = 'content/canon/training.json';
  // 1. 모양·id
  const r = TrainingFile.safeParse(t);
  assert.ok(r.success, `${where} 모양 오류:\n${r.success ? '' : r.error.issues.slice(0, 20).map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  const people = new Set(canon.characters.characters.map(c => c.id)), types = new Set(t.types.map(x => x.name));
  assert.equal(types.size, t.types.length, `${where} 종류 이름 겹침`);
  for (const id of t.avoidPairs.flatMap(p => p.pair)) assert.ok(people.has(id), `${where} 인물 id 없음: ${id}`);
  // 주의 글(limit, 옛 파일에만 나옴)은 피할 조를 모두 말한다(Fable 검토 43 L4: 같은 사실 두 곳 → 일치 검사)
  for (const p of t.avoidPairs) { const lt = textOf(canon, t.limit); assert.ok(lt.includes(`${p.pair.map(id => canon.characters.characters.find(c => c.id === id).ko).join('+')} ${p.type} 조`), `${where} limit에 피할 조가 없다: ${p.pair.join('+')} ${p.type}`); }
  for (const x of [...t.avoidPairs, ...t.purposeOverrides]) assert.ok(types.has(x.type), `${where} 없는 종류: ${x.type}`);
  for (const o of t.purposeOverrides) for (const c of o.chapters) assert.ok(t.chapters.includes(c), `${where} 목적 예외의 장이 표 장 밖: ${o.route} ${c}`);
  // 2. 종류의 기능은 기능 사전에 있다(종류별 기능은 training.json 한 곳, 4단계 Fable 검토 43 L2로 skills.json training을 뺐다)
  for (const x of t.types) for (const k of x.skills) assert.ok(canon.skills.skills.some(z => z.id === k), `${where} 기능 id 없음: ${k}`);
  // 3. 참조 글
  let refs = 0;
  for (const [at, s] of [['purpose', t.purpose], ['limit', t.limit], ...t.purposeOverrides.map((o, i) => [`purposeOverrides[${i}]`, o.purpose])]) refs += checkRefText(canon, where, at, s).refs;
  // 4. 계산 잠금과 화면 자료
  const plan = trainingPlan(canon);
  // 잠금(Fable 검토 43 M4): 계산은 루트판 글(기한 'N장'·'충족'·시험 조건 글·역할 이름)을 읽으므로, 글을 고쳐 짝이 바뀌면 여기서 바로 실패한다.
  //   옛 weekly-training.json을 지운 뒤(7단계)에도 남는 독립 기대값. 바꾼 뜻이 맞으면 training.json lock을 새 값으로 고친다.
  const digest = createHash('sha256').update(planLockText(plan)).digest('hex');
  if (digest !== t.lock) {
    const rows = weeklyTrainingFile(canon, plan).chapters, NL = '\n  ';
    const all = Object.keys(rows).flatMap(k => rows[k].map(e => `${k} ${e.type}: ${e.pair.join('+')}${e.teacher ? ` (스승 ${e.teacher})` : ''} / 대기 ${e.alternates.join('·')}`));
    assert.fail(`주간 훈련 계산 결과가 잠금(training.json lock)과 다르다: ${digest}${NL}지금 계산(앞 15줄, git diff로 이전 화면 스냅숏과 비교):${NL}${all.slice(0, 15).join(NL)}`);
  }
  let sections = 0; const seen = new Set();
  // 할 일 화면 자료(장 정본 chapterView, 훈련 표는 정본 계산)를 본다(Fable 검토 44 M4)
  for (const st of CHAPTER_STAGES.map(id => ({ id }))) { const route = st.id.match(/^(theodora|leda|dietrich|cai)-plan$/)?.[1]; if (!route) continue;
    for (const ch of chapterView(st.id, canon).chapters) for (const b of ch.blocks) { const found = [];
      const walk = (nodes, at) => nodes.forEach((n, i) => { if (typeof n === 'string') return; if (n.tag === 'section' && n.children[0]?.tag === 'h4' && text(n.children[0]) === t.table.heading) found.push({ n, at: `${at}[${i}]` }); else walk(n.children, `${at}[${i}].children`); });
      walk(b.notes, 'notes');
      if (!found.length) continue;
      const num = +(ch.title.match(/^(\d+)장$/)?.[1] || NaN);
      assert.ok(t.chapters.includes(num), `훈련 표가 표 장 밖에 있다: ${st.id} ${ch.title} ${b.id}`);
      assert.equal(found.length, 1, `한 묶음에 훈련 표가 둘 이상: ${b.id}`);
      sections++; seen.add(`${route}:${num}`);
      const v = trainingSection(canon, plan, route, num);
      assert.deepStrictEqual(plain({ tree: found[0].n, portraits: b.portraits }), plain({ tree: v.tree, portraits: v.faces }), `할 일 화면 훈련 표·얼굴 목록이 정본 계산과 다르다: ${st.id} ${b.id}`);
      // [U92] 주간 훈련 표는 모든 줄에 인물 얼굴(2026-12-05 사용자 결정): 줄마다 짝·대기 이름이 인물 사전에 있고(표 줄의 얼굴 칩, GameText) 모두가 그 묶음 머리 얼굴 목록(portraits)에 있다
      for (const r of trainingRows(canon, plan, `${route}:${num}`)) { assert.ok(r.pair.length > 0, `[U92] ${route} ${num}장 ${r.type}: 얼굴을 보일 인물이 없다`); for (const n of [...r.pair, ...r.alternates]) { assert.ok(canon.characters.characters.some(c => c.ko === n), `[U92] ${route} ${num}장 ${r.type}: ${n}이 인물 사전에 없다(표 줄 얼굴 칩이 안 됨)`); assert.ok(v.faces.some(f => f.name === n), `[U92] ${route} ${num}장 ${r.type}: ${n} 얼굴 없음`); } }
    } }
  // 루트 4개 × 표 장마다 적어도 한 곳(Fable 검토 43 L10)
  for (const r of Object.keys(canon.builds)) for (const c of t.chapters) assert.ok(seen.has(`${r}:${c}`), `할 일 표시 자료에 훈련 표가 없다: ${r} ${c}장`);
  return { summary: `훈련 종류 ${t.types.length}·표 장 ${Object.keys(canon.builds).length}×${t.chapters.length}·할 일 훈련 표 ${sections}곳·참조 ${refs}개` };
}
