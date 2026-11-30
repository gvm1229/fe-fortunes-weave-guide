// 2026-12-01 사용자 규칙 U78: 활을 주력으로 쓰는 인물 중 우술라(더 캘러미티)·이니오니(마스터 아치)·춤 병종(티아라·레다)을 빼고
// 최종 병종을 보우 나이트로 바꾼다. 대상: 피터르·로레타·교체 후보 아스완(마스터 아치 → 보우 나이트), 릴리안(보우 나이트 유지, 3부 순서만 바꿈).
// 3부 순서: 1구간 뒤 마스터 아치(최상급 증서 1장) → 마스터해 스카이 헌터 → 3구간 「칼라 신전」 복원 서브 퀘스트 뒤 보우 나이트(증서 1장 더, 8,000G).
// 돈·시간이 모자라면 마스터 아치를 건너뛴다(잃는 것은 스카이 헌터뿐). 계획: docs/bow-knight-plan.md
// 여러 번 돌려도 같은 결과가 나오게 했다(이미 고친 곳은 건너뛴다).
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
// 원래 줄바꿈(CRLF/LF)과 들여쓰기를 지킨다.
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const fail = m => { throw new Error(m); };
const log = [];
// 글 바꾸기: 새 글이 이미 있으면 건너뛰고, 옛 글이 없으면 멈춘다.
const edit = (file, pairs) => { let s = readFileSync(file, 'utf8'); const nl = s.includes('\r\n') ? '\r\n' : '\n'; for (let [a, b] of pairs) { [a, b] = [a, b].map(t => t.replace(/\r?\n/g, nl)); if (s.includes(b)) continue; if (s.includes(a)) { s = s.split(a).join(b); log.push(`${file}: 고침`); } else if (!s.includes(b)) fail(`${file}: 없음 "${a.slice(0, 50)}"`); } writeFileSync(file, s); };
const clone = o => JSON.parse(JSON.stringify(o));
const noDot = t => t.replace(/\.$/, '');

const BK = '보우 나이트', MA = '마스터 아치';
const LATER = '1구간 뒤 마스터 아치로 스카이 헌터 · ';

// 1. 최종 명단(final-roster): 병종·그림·역할 글
{
  const f = 'content/data/final-roster.json', d = load(f);
  const roles = { '피터르': '기마 활·장거리 저격', '로레타': '기마 활·명중 보강 난사·회피 보조' };
  for (const u of d.final25Example) if (roles[u.name]) Object.assign(u, { role: roles[u.name], class: BK, classTier: '최상급직', classIcon: 'assets/classes/bow-knight.webp' });
  d.classNotes[0] = '우술라 더 캘러미티 · 그자람 소드 마스터 · 이니오니 마스터 아치 유지 · 피터르·로레타·아스완·릴리안은 보우 나이트(3부 1구간 뒤 마스터 아치로 스카이 헌터 먼저)';
  d.classNotes[3] = '릴리안은 스나이퍼 → 마스터 아치 → 보우 나이트 · 궁술 A·기마술 D · 사격의 달인 명중+15 권장 · 포레스트 나이트 선행 시험/마스터 불필요 · 마스터 아치 최종은 이니오니 1명';
  W(f, d);
}

// 2. 팀 화면 자료(react-content.team과 display-parity.team은 같아야 한다)
for (const f of ['content/source/react-content.json', 'content/display-parity.json']) {
  const d = load(f), units = d.team.units, lilian = units['릴리안'];
  const patch = { class: BK, classTier: '최상급직', classIcon: 'assets/classes/bow-knight.webp', classSlug: 'bow-knight', usableWeapons: clone(lilian.usableWeapons) };
  Object.assign(units['피터르'], patch, { role: '기마 활·장거리 저격' });
  Object.assign(units['로레타'], patch, { role: '기마 활·명중 보강 난사·회피 보조', keyBadge: '활 명중+10' });
  const aswanCost = '보우 나이트의 기마술 D·궁술 A와 해금(3구간 「칼라 신전」 서브 퀘스트)을 확인한다. 5구간 합류라 마스터 아치 단계는 선택이다. 기마술 D가 없으면 그만큼만 올린다. 더 캘러미티는 우술라 확정 · 아스완은 보우 나이트';
  const fixLoss = t => t.replace('같은 보병 궁수끼리 비교한다.', '이니오니와 비교한다(아스완은 보우 나이트라 말을 탄다).');
  Object.assign(units['아스완'], patch, { role: '기마 활·명중형 궁수', cost: aswanCost, loss: fixLoss(units['아스완'].loss) });
  const cand = d.team.proposal.candidates.find(c => c.name === '아스완');
  Object.assign(cand, { class: BK, role: '기마 활·명중형 궁수', cost: aswanCost, loss: fixLoss(cand.loss) });
  Object.assign(d.team.proposal.finalClassOverrides, { '피터르': BK, '로레타': BK });
  W(f, d);
}

// 3. 팀 특기 검토(team-specialty-review)
{
  const f = 'content/data/team-specialty-review.json', d = load(f);
  d.classUpdates['피터르'] = BK; d.classUpdates['로레타'] = BK;
  for (const [k, v] of Object.entries(d)) if (v && typeof v === 'object' && !Array.isArray(v)) {
    if (v['피터르'] === '활 기술·장거리 저격') v['피터르'] = '기마 활·장거리 저격';
    if (v['로레타'] === '명중 보강 난사·회피 보조') v['로레타'] = '기마 활·명중 보강 난사·회피 보조';
    if (v['로레타'] === '활 명중+15') v['로레타'] = '활 명중+10';
  }
  d.exceptions['로레타'] = '보우 나이트 확정(3부 1구간 뒤 마스터 아치로 스카이 헌터 먼저) · 활 명중+10은 병과 스킬, 사격의 달인은 스나이퍼 마스터 후 장착 · 검 회피 운용은 검 사용 병과로 별도 교체';
  d.comparisons[0].text = '우술라 더 캘러미티 · 그자람 소드 마스터 · 이니오니 마스터 아치 유지 · 피터르·로레타·아스완·릴리안은 보우 나이트(3부 1구간 뒤 마스터 아치로 스카이 헌터 먼저)';
  W(f, d);
}

// 4. 병종 경로 이유(class-path-reasons): 3부를 마스터 아치 → 보우 나이트 두 단계로
{
  const f = 'content/data/class-path-reasons.json', d = load(f), R = d.routes;
  // 보우 나이트 시험 조건 묶음은 경로 어딘가의 next에서 가져온다(다시 돌려도 찾을 수 있게).
  const bkNext = clone(Object.values(R).flatMap(r => Object.values(r)).flatMap(p => ['1', '2', '3'].flatMap(ph => p[ph]?.steps || [])).find(s => s.next?.class === BK)?.next || fail('보우 나이트 next'));
  const maNext = clone(R.leda['이니오니']['2'].steps[0].next);
  if (bkNext.class !== BK || maNext.class !== MA) fail('다음 병종 틀');
  const maTemplate = R.cai['피터르']['3'].steps.find(s => s.class === MA) || R.leda['이니오니']['3'].steps[0];
  const bkTemplate = R.theodora['릴리안']['3'].steps.find(s => s.class === BK);
  const maStep = () => {
    const s = clone(maTemplate), reason = '3부 1구간 뒤 먼저 전직해 마스터하고 스카이 헌터를 배운다. 3구간 「칼라 신전」 서브 퀘스트 뒤 보우 나이트로 바꾼다.';
    return Object.assign(s, { label: '3부 1구간 뒤 · 선택 경유', reason, masterPurpose: true, skip: '돈·시간이 모자라면 건너뛰고 3구간에서 바로 보우 나이트(잃는 것은 스카이 헌터뿐)', next: clone(bkNext), compact: { reason: noDot(reason), exceptions: [] } });
  };
  const bkStep = (reason, skip) => { const s = clone(bkTemplate); return Object.assign(s, { label: '최종 목표', reason, skip, compact: { reason: noDot(reason), exceptions: [] } }); };
  const bkSkip = '칼라 신전 3구간 서브 퀘스트 전에는 마스터 아치 유지 · 포레스트 나이트 선행 시험·마스터 불필요';
  const plans = [
    ['cai', '피터르', '기마 이동과 탈것 친밀도 스킬로 활 기술 사거리+1 저격 위치를 넓힌다.'],
    ['cai', '로레타', '기마 이동과 탈것 친밀도 스킬을 더하고 활 명중+10과 장착한 사격의 달인+15로 난사 명중을 보강한다.'],
    ['theodora', '로레타', '기마 이동과 탈것 친밀도 스킬을 더하고 활 명중+10과 장착한 사격의 달인+15로 난사 명중을 보강한다.'],
  ];
  for (const [route, name, reason] of plans) {
    const p = R[route][name]['3'];
    if (p.steps.at(-1).class === BK) continue;
    p.steps = [maStep(), bkStep(reason, bkSkip)];
    log.push(`경로 ${route} ${name}`);
  }
  // 릴리안: 최종 보우 나이트 앞에 마스터 아치 단계를 넣는다.
  {
    const p = R.theodora['릴리안']['3'];
    if (p.steps[0].class !== MA) {
      const bk = p.steps.find(s => s.class === BK);
      bk.skip = '칼라 신전 3구간 해금 전에는 마스터 아치(없으면 스나이퍼) 유지 · 포레스트 나이트 선행 시험·마스터 불필요';
      p.steps = [maStep(), bk];
      log.push('경로 릴리안');
    }
    // 1·2부 '다음 병종'은 3부에서 먼저 볼 마스터 아치
    for (const ph of ['1', '2']) { const last = R.theodora['릴리안'][ph].steps.at(-1); if (last.next?.class === BK) last.next = clone(maNext); }
  }
  for (const s of R.cai['피터르']['2'].steps) if (s.next?.class === BK) s.next = clone(maNext);
  W(f, d);
}

// 5. 부별 목표(phase-goals)
{
  const f = 'content/data/phase-goals.json', d = load(f), R = d.routes;
  const order = '3부 1구간 뒤 마스터 아치(최상급 증서 1장)로 마스터해 스카이 헌터 · 3구간 「칼라 신전」 복원 서브 퀘스트 뒤 보우 나이트(증서 1장 더 · 8,000G) · 궁술 A·기마술 D · 돈·시간이 모자라면 마스터 아치 생략';
  R.cai['피터르']['3'] = { ...R.cai['피터르']['3'], classes: [MA, BK], text: `${order} · 활 기술 사거리+1로 반격 밖에서 적을 줄이는 저격 담당 · 한혈마 친밀도 5로 전투 뒤 이동 +2 · 이미 확보한 자격·기능 재시험·반복 훈련 생략` };
  for (const route of ['theodora', 'cai']) R[route]['로레타']['3'] = { ...R[route]['로레타']['3'], classes: [MA, BK], text: `${order} · 병과·마스터의 활 명중 보정을 모아 난사로 적을 줄이는 궁수 · 검판의 속도와 전차병의 힘·기술을 결합 · 이미 확보한 자격·기능 재시험·반복 훈련 생략` };
  const L = R.theodora['릴리안'];
  L['2'].next = MA;
  L['3'] = { ...L['3'], classes: [MA, BK], text: `${order} · Lv45 권장·합격률 확인 · 1구간 전에는 스나이퍼 유지` };
  W(f, d);
}

// 6. 릴리안 3부 육성 글(같은 문장을 쓰는 네 파일을 함께 고친다)
for (const f of ['content/data/phase-goals.json', 'content/data/unit-readiness.json', 'content/data/roster-selection.json', 'content/data/training-priorities.json']) {
  const s = readFileSync(f, 'utf8'), a = '보우 나이트 해금 뒤 궁술 A·기마술 D·필요 시험 준비 완료';
  if (!s.includes(LATER + a)) { if (!s.includes(a)) fail(f + ' 릴리안 글'); writeFileSync(f, s.split(a).join(LATER + a)); log.push(f + ' 릴리안 글'); }
}

// 7. 기능 목표(training-priorities): 3부 기마술 D 추가, 궁술 A 이유
{
  const f = 'content/data/training-priorities.json', d = load(f), R = d.routes;
  const riding = why => ({ skill: '기마술', target: 'D', kind: '시험 필수', when: '3부 보우 나이트 시험 전', why });
  const add = (route, name, why, bowWhy) => {
    const g = R[route][name]['3'].goals, bow = g.find(x => x.skill === '궁술');
    bow.why = bowWhy;
    if (!g.some(x => x.skill === '기마술')) g.splice(g.indexOf(bow) + 1, 0, riding(why));
  };
  add('cai', '피터르', '보우 나이트 시험 조건(기마술 D·궁술 A) · 1·2부 전차병에서 이미 D면 반복 생략', '마스터 아치·보우 나이트 시험 · 활 기술 사거리 보강');
  add('cai', '로레타', '보우 나이트 시험 조건(기마술 D·궁술 A) · 1·2부 전차병에서 이미 D면 반복 생략', '마스터 아치·보우 나이트 시험 · 난사 습득');
  add('theodora', '로레타', '보우 나이트 시험 조건(기마술 D·궁술 A) · 카이판에서 이미 D면 반복 생략', '마스터 아치·보우 나이트 시험 · 난사 습득');
  W(f, d);
}

// 8. 명단 계획(roster-plan)
edit('content/data/roster-plan.json', [
  ['"aim": "최종 마스터 아치 · 활 명중+15와 장착한 사격의 달인+15 · 난사 명중 확보"', '"aim": "최종 보우 나이트(3부 1구간 뒤 마스터 아치로 스카이 헌터 먼저) · 활 명중+10과 장착한 사격의 달인+15 · 난사 명중 확보"'],
  ['성장 중엔 전차병 유지, 3부 보우 나이트 후보.', '성장 중엔 전차병 유지. 3부 1구간 뒤 마스터 아치로 스카이 헌터, 3구간 뒤 최종 보우 나이트.'],
  ['스나이퍼 자연 마스터의 사격의 달인 명중+15 권장 · 최종 보우 나이트"', '스나이퍼 자연 마스터의 사격의 달인 명중+15 권장 · 3부 마스터 아치(스카이 헌터) 뒤 최종 보우 나이트"'],
]);

// 9. 3부 골드: 보우 나이트 2단계 시험 증서(1명당 1장 더)
{
  const f = 'content/data/chapter-gold.json', d = load(f), ch = d.part3.find(c => c.chapter === 3) || fail('3구간 골드');
  const label = '활 인물 보우 나이트 2단계 시험(1명당)';
  if (!ch.extras.some(e => e.label === label)) ch.extras.unshift({ label, amount: 8000, note: '마스터 아치 뒤 보우 나이트로 바꾸는 피터르·로레타·릴리안은 1명당 최상급 증서가 1장 더 든다(1장 8,000G, 3명이면 24,000G). 1구간의 6회분 적립은 전원 총액이 아니라 우선 확보액이라 이 증서는 따로 센다. 마스터 아치를 건너뛰면 필요 없다.' });
  W(f, d);
}

// 10. 할 일(playbook). 그림이 든 줄은 덮어쓰기(display-overrides)로 바꾼다.
{
  const PB = 'content/data/playbook.json', RC = 'content/source/react-content.json', OV = 'content/display-overrides.json', CK = 'content/check-ids.json', AL = 'content/action-links.json';
  const pb = load(PB), rc = load(RC), ov = load(OV), ck = load(CK), al = load(AL);
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const li = (gid, aid, cat, text) => `<li class="action-item" data-done="false"><input aria-label="${esc(text)}" data-inherit-legacy="false" data-parent-task="${gid}" data-task-id="${aid}" disabled="" id="${aid}" type="checkbox"/><div class="action-label"><span class="action-category">${esc(cat)}</span><span class="action-text">${esc(text)}</span></div></li>`;
  const allActions = () => pb.groups.flatMap(g => g.actions);
  const blockOf = id => rc.stages.flatMap(s => s.blocks).find(b => b.html.includes(`data-task-id="${id}"`)) || fail('rc ' + id);
  const setText = (id, text) => {
    const a = allActions().find(x => x.id === id) || fail(id), b = blockOf(id);
    const s = b.html.lastIndexOf('<li', b.html.indexOf(`data-task-id="${id}"`)), e = b.html.indexOf('</li>', s), item = b.html.slice(s, e);
    if (!/<img/.test(item) && item.split(esc(a.text)).length - 1 === 2) { b.html = b.html.slice(0, s) + item.split(esc(a.text)).join(esc(text)) + b.html.slice(e); a.text = text; }
    else ov.actions[id] = text;
  };
  const addAction = (gid, refId, before, aid, cat, text) => {
    if (allActions().some(a => a.id === aid)) return;
    const g = pb.groups.find(x => x.id === gid) || fail(gid), i = g.actions.findIndex(a => a.id === refId); if (i < 0) fail('기준 ' + refId);
    g.actions.splice(before ? i : i + 1, 0, { id: aid, category: cat, text, inheritLegacy: false });
    const b = blockOf(refId), s = b.html.lastIndexOf('<li', b.html.indexOf(`data-task-id="${refId}"`)), at = before ? s : b.html.indexOf('</li>', s) + 5;
    b.html = b.html.slice(0, at) + li(gid, aid, cat, text) + b.html.slice(at);
    ck.push(aid); rc.allTaskIds.push(aid); al[aid] = `/part3/3/#${aid}`; log.push('새 행동 ' + aid);
  };
  const G = 'team-p3-lilian-bow-knight-20261107', U = 'team-p3-lilian--20261107-unlock', E = 'team-p3-lilian--20261107-exam';
  ov.groups[G] = '3부 1구간 뒤 마스터 아치 · 3구간 뒤 보우 나이트(활 인물)';
  { const g = pb.groups.find(x => x.id === G); for (const n of ['피터르', '로레타']) if (!g.people.includes(n)) g.people.push(n); }
  addAction(G, U, true, 'team-p3-lilian--20261201-master-arch', '시험', '3부 1구간을 끝내면 릴리안·피터르·로레타는 먼저 마스터 아치에 응시한다(최상급 증서 1장). 마스터해 스카이 헌터(비행 적 명중 +50)를 배운다.');
  addAction(G, U, true, 'team-p3-lilian--20261201-skip', '선택', '돈이나 시간이 모자라면 마스터 아치를 건너뛰고 3구간에서 바로 보우 나이트에 응시한다. 잃는 것은 스카이 헌터뿐이다.');
  setText(U, '칼라 신전 복원 뒤 서브 퀘스트를 끝내 보우 나이트 해금을 확인한다. 그 전에는 마스터 아치(없으면 지금 병종)로 출격한다.');
  setText(E, '릴리안·피터르·로레타: 궁술 A·기마술 D·최상급 증서 1장 더(8,000G)·권장 Lv45·합격률을 확인하고 보우 나이트에 응시한다. 포레스트 나이트 중간 시험·마스터는 생략한다.');
  addAction(G, E, false, 'team-p3-lilian--20261201-mounts', '탈것', '보우 나이트가 되면 탈것 친밀도 5를 노린다. 한혈마는 Canto(전투 뒤 이동 +2), 로시난은 Paired Run(이동 +2)이다. 로시난은 이오가 데려오는 1마리뿐이라 1명만 탄다.');
  addAction(G, 'team-p3-lilian--20261201-mounts', false, 'team-p3-lilian--20261201-aswan', '교체 후보', '아스완을 쓰면 5구간 합류 뒤 기마술 D를 확인하고 바로 보우 나이트에 응시한다. 마스터 아치 단계는 선택이다.');
  setText('loretta-p3-archer--20261106-exam', '3부 1구간 완료로 최상급 해금 뒤 궁술 A·최상급 증서·시험 합격률 100%를 확인하고 로레타는 먼저 마스터 아치에 응시한다. 마스터해 스카이 헌터를 배운 뒤 3구간에서 보우 나이트로 바꾼다.');
  setText('loretta-p3-archer--20261106-hit', '마스터 아치는 활 명중 +15, 보우 나이트는 활 명중 +10을 확인한다. 습득한 사격의 달인을 따로 장착하면 활 명중 +15가 더해진다. 병과를 바꾸면 병과 보정은 남지 않는다.');
  setText('loretta-p3-archer--20261106-evade', '활 전투는 보우 나이트(3구간 전에는 마스터 아치)와 미니 보우 1~2칸으로 한다. 검 회피가 필요한 전투만 보유한 소드 마스터·섀도 시커로 바꾼다. 마스터 아치에서는 아지랑이·질풍의 검을 쓸 수 없다.');
  setText('team-p3-final25--20261106-bow-adept-17', '피터르: 보우 나이트 자격·사용 무기 확인 · 3부 1구간 뒤 마스터 아치로 스카이 헌터를 먼저 배운다 · 활 기술 사거리+1로 반격 밖에서 적을 줄이는 저격 담당');
  setText('team-p3-final25--20261106-bow-adept-21', '로레타: 보우 나이트 자격·사용 무기 확인 · 3부 1구간 뒤 마스터 아치로 스카이 헌터를 먼저 배운다 · 병과·마스터의 활 명중 보정을 모아 난사로 적을 줄이는 궁수 · 검판의 속도와 전차병의 힘·기술을 결합');
  setText('team-p3-dance--5', '리브로는 소피아·올림피아·리네에게 분담한다. 무희 티아라에게 회복 마법을 맡기지 않고 로레타는 명중 보강 보우 나이트로 운용한다.');
  W(PB, pb); W(RC, rc); W(OV, ov); W(CK, ck); W(AL, al);
}

// 11. 팀 인물 근거 문서 제목·이유(원본 HTML과 옮긴 나무를 함께)
for (const f of ['content/source/reference-documents.json', 'content/reference-source/notes/team-specialty/peter.html', 'content/reference-source/notes/team-specialty/loretta.html', 'content/reference-source/notes/team-specialty/aswan.html']) {
  const s = readFileSync(f, 'utf8'), pairs = [['피터르 · 마스터 아치', '피터르 · 보우 나이트'], ['로레타 · 마스터 아치', '로레타 · 보우 나이트'], ['아스완 · 마스터 아치', '아스완 · 보우 나이트'],
    ['마스터 아치의 활 명중+15와 습득·장착한 사격의 달인+15로 난사 명중 보강', '보우 나이트의 활 명중+10과 습득·장착한 사격의 달인+15로 난사 명중 보강(3부 1구간 뒤 마스터 아치로 스카이 헌터 먼저)']];
  let t = s; for (const [a, b] of pairs) t = t.split(a).join(b); if (t !== s) { writeFileSync(f, t); log.push(f + ' 근거 문서'); }
}

// 12. 문서(최종 25명 안내·로레타 따라하기)
edit('content/notes/final25-team-guide.md', [
  ['| 피터르 | 마스터 아치 | 활 기술·장거리 저격 | 궁술 |', '| 피터르 | 보우 나이트 | 기마 활·장거리 저격 | 궁술 |'],
  ['| 로레타 | 마스터 아치 | 명중 보강 난사·회피 보조 | 궁술 |', '| 로레타 | 보우 나이트 | 기마 활·명중 보강 난사·회피 보조 | 궁술 |'],
  ['로레타는 마스터 아치 · 피터르·이니오니·교체 후보 아스완의 마스터 아치 유지 · ', '피터르·로레타·교체 후보 아스완·릴리안은 보우 나이트(3부 1구간 뒤 마스터 아치로 스카이 헌터 먼저, 2026-12-01) · 마스터 아치 최종은 이니오니 1명 · '],
]);
edit('content/notes/loretta-archer-build.md', [
  ['**최종 마스터 아치 · 난사 명중 우선**', '**최종 보우 나이트 · 난사 명중 우선** (2026-12-01부터. 그 전 목표는 마스터 아치)'],
  ['| 3부 | 마스터 아치의 활 명중+15 · 난사 |', '| 3부 | 1구간 뒤 마스터 아치(스카이 헌터) → 3구간 뒤 보우 나이트의 활 명중+10 · 난사 |'],
  ['2. 3부1구간 완료 뒤 궁술 A·최상급 증서·시험 합격률100% 확인 → 마스터 아치\n', '2. 3부1구간 완료 뒤 궁술 A·최상급 증서·시험 합격률100% 확인 → 마스터 아치 → 마스터해 스카이 헌터\n2-1. 3구간 「칼라 신전」 복원 서브 퀘스트 뒤 기마술 D 확인 → 보우 나이트(최상급 증서 1장 더, 8,000G) · 돈·시간이 모자라면 마스터 아치를 건너뛰고 바로 보우 나이트\n'],
  ['3. 병과 **활 명중+15** 확인 · 장착한 **사격의 달인+15**는 별도 · 병과를 바꾸면 병과 명중+15는 소실', '3. 병과 **활 명중**(마스터 아치 +15, 보우 나이트 +10) 확인 · 장착한 **사격의 달인+15**는 별도 · 병과를 바꾸면 병과 명중 보정은 소실'],
  ['피터르·이니오니·교체 후보 아스완의 마스터 아치 유지 · 로레타는 그 셋의 병과를 바꾸지 않고 추가하는 명중 중심 궁수', '2026-12-01부터 피터르·로레타·교체 후보 아스완·릴리안은 보우 나이트, 마스터 아치 최종은 이니오니 1명 · 이전 결정(피터르·이니오니·아스완 마스터 아치 유지)은 대체'],
  ['### 활 전투 · 마스터 아치 유지', '### 활 전투 · 보우 나이트(3구간 전에는 마스터 아치)'],
]);

// 13. 결정 기록(지식 문서)
{
  const f = 'content/notes/knowledge/final25-targets.md';
  edit(f, [['- 피터르·이니오니·교체 후보 아스완의 마스터 아치 유지 · 로레타도 활 명중 중심 마스터 아치 목표 · 로레타는 세오도라 검·속도·회피 기능판과 카이 전차병 물리·궁술판으로 분담\n',
    '- 피터르·이니오니·교체 후보 아스완의 마스터 아치 유지 · 로레타도 활 명중 중심 마스터 아치 목표 · 로레타는 세오도라 검·속도·회피 기능판과 카이 전차병 물리·궁술판으로 분담 · **2026-12-01 대체:** 병종은 아래 「활 인물 보우 나이트」를 따른다(로레타 두 판 분담은 유지)\n']]);
  const s = readFileSync(f, 'utf8');
  if (!s.includes('## 활 인물 보우 나이트 · 2026-12-01')) writeFileSync(f, s.replace(/\s*$/, '\n') + `
## 활 인물 보우 나이트 · 2026-12-01

- 활을 주력으로 쓰는 인물 중 우술라(더 캘러미티)·이니오니(마스터 아치)를 빼고 최종 병종을 보우 나이트로 한다: 피터르·로레타·교체 후보 아스완·릴리안. 티아라(무희)·레다(디 압사라스)는 춤 병종이라 뺐다.
- 이유: 마스터 아치보다 성장률과 병과 스킬(활 명중 +15 → +10)은 조금 낮다. 대신 말을 타서 이동이 늘고 탈것 친밀도 스킬을 쓴다. 한혈마 친밀도 5는 Canto(전투 뒤 이동 +2), 로시난 친밀도 5는 Paired Run(이동 +2). 로시난은 이오가 데려오는 1마리뿐이라 1명만 탄다.
- 3부 순서: 1구간 뒤 마스터 아치(최상급 증서 1장) → 마스터해 스카이 헌터 → 3구간 「칼라 신전」 복원 서브 퀘스트 뒤 보우 나이트(증서 1장 더, 8,000G). 돈·시간이 모자라면 마스터 아치를 건너뛴다. 잃는 것은 스카이 헌터뿐이다.
- 보우 나이트 시험은 기마술 D·궁술 A가 필요하다. 기마술 D는 3부 보우 나이트 시험 전까지 갖춘다.
- 아스완은 3부 5구간에 합류하므로 마스터 아치 단계는 선택이다.
- 최상급 증서는 3부에서 1장 8,000G이고 수량 제한은 자료에 없다. 막는 것은 돈이다. 3부 골드 계획의 6회분 적립은 우선 확보액이라 보우 나이트 증서는 따로 센다.

출처: 2026-12-01 사용자 요청(사용자 규칙 U78) · 계획 docs/bow-knight-plan.md · 병종 조건은 저장소 병종 자료(game8) · 탈것 친밀도 효과는 사용자 제공 표(Mount & Tending Guide by choops)
`);
}
edit('content/notes/knowledge/team-results-page.md', [
  ['현재25명·병과 수정 기본 선택 유지 · 우술라 더 캘러미티 · 그자람 소드 마스터 · 로레타 명중 중심 마스터 아치 · 신장직8종 전원 배정 · 기존 마스터 아치3명 유지\n',
    '현재25명·병과 수정 기본 선택 유지 · 우술라 더 캘러미티 · 그자람 소드 마스터 · 로레타 명중 중심 마스터 아치 · 신장직8종 전원 배정 · 기존 마스터 아치3명 유지\n\n**2026-12-01 대체:** 피터르·로레타·교체 후보 아스완·릴리안은 보우 나이트, 마스터 아치 최종은 이니오니 1명([최종25명 정본](final25-targets.md))\n'],
]);

// 14. 사용자 규칙 U78
edit('docs/user-rules.md', [[
  '| U77 | 단추는 마우스를 올리거나 초점이 가도 돌지 않는다. 시트의 닫기(X)는 바탕색만 바뀐다. 접힌 묶음의 ▾ 표시와 가져오기 중 도는 표시는 단추 반응이 아니라 상태 표시라 둔다 | 11-28(사용자 요청: 닫기 X가 도는 것이 보기 싫음) | `scripts/rules-check.mjs` |\n',
  '| U77 | 단추는 마우스를 올리거나 초점이 가도 돌지 않는다. 시트의 닫기(X)는 바탕색만 바뀐다. 접힌 묶음의 ▾ 표시와 가져오기 중 도는 표시는 단추 반응이 아니라 상태 표시라 둔다 | 11-28(사용자 요청: 닫기 X가 도는 것이 보기 싫음) | `scripts/rules-check.mjs` |\n| U78 | 활을 주력으로 쓰는 인물은 우술라(더 캘러미티)·이니오니(마스터 아치)·춤 병종(티아라 무희·레다 디 압사라스)을 빼고 최종 병종을 보우 나이트로 한다(피터르·로레타·교체 후보 아스완·릴리안). 3부 1구간 뒤 마스터 아치로 마스터해 스카이 헌터를 배우고, 3구간 「칼라 신전」 복원 서브 퀘스트 뒤 보우 나이트로 바꾼다(최상급 증서 1장 더, 8,000G). 돈·시간이 모자라면 마스터 아치를 건너뛴다. 기마술 D는 3부 보우 나이트 시험 전에 갖춘다. 이전 결정(피터르·이니오니·아스완 마스터 아치 유지, 로레타 마스터 아치)을 대체 | 12-01(사용자 요청: 성장률·병과 스킬은 조금 낮아도 말을 타서 이동이 늘고 탈것 친밀도 스킬을 쓴다) | `scripts/verify-redesign.mjs` |\n',
]]);

console.log([...new Set(log)].join('\n'));
console.log('보우 나이트 반영 완료');
