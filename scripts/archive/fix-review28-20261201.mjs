// 검토 28 반영(2026-12-01, 커밋 58f35c3 「활 인물 보우 나이트」 검토). 여러 번 돌려도 같은 결과가 나온다(이미 고친 곳은 건너뛴다).
// M1 부별 목표의 「(증서 1장 더 · 8,000G)」는 ' · '에서 항목이 갈라지므로 쉼표로 바꾼다.
// M2 보우 나이트 해금은 3부 3구간이다. 근거: Game8 일본어 https://game8.jp/fe-banshisenko/816949
//    「救世篇第3区分でカーラ神殿を復興した後に発生するサブクエ『カーラの依頼』をクリアすると解放」 → 2구간이라고 적은 글을 3구간으로 고친다.
// L1 티아라·레다·누조·하르빈 제외는 사용자 확인 완료(2026-12-01 "그 4명은 지금처럼 둬").
// L2 회귀 검사 보강, L3 묶음 제목 초상화, L4~L6 할 일 글, L7 근거 문서·팀 화면 글, L8 병종 경로 표시, L9 증서 수량 단정 제거, L10 목록 번호.
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
// 원래 줄바꿈(CRLF/LF)과 들여쓰기를 지킨다.
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const fail = m => { throw new Error(m); };
const log = [];
// 글 바꾸기: 새 글이 이미 있으면 건너뛰고, 옛 글이 없으면 멈춘다.
const edit = (file, pairs) => { let s = readFileSync(file, 'utf8'); const nl = s.includes('\r\n') ? '\r\n' : '\n'; for (let [a, b] of pairs) { [a, b] = [a, b].map(t => t.replace(/\r?\n/g, nl)); if (s.includes(b)) continue; if (s.includes(a)) { s = s.split(a).join(b); log.push(`${file}: 고침`); } else fail(`${file}: 없음 "${a.slice(0, 50)}"`); } writeFileSync(file, s); };
const SRC = 'Game8 일본어 https://game8.jp/fe-banshisenko/816949';

// M1. 부별 목표: 괄호 안 ' · '를 쉼표로
{
  const f = 'content/data/phase-goals.json', s = readFileSync(f, 'utf8'), t = s.split('(증서 1장 더 · 8,000G)').join('(증서 1장 더, 8,000G)');
  if (t !== s) { writeFileSync(f, t); log.push(f + ' 증서 괄호'); }
}

// 할 일 글(playbook·react-content·display-overrides). 그림 없는 줄은 원본 HTML과 playbook을 함께, 그림 있는 줄은 덮어쓰기로 바꾼다.
{
  const PB = 'content/data/playbook.json', RC = 'content/source/react-content.json', OV = 'content/display-overrides.json';
  const pb = load(PB), rc = load(RC), ov = load(OV);
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const allActions = () => pb.groups.flatMap(g => g.actions);
  const blockOf = id => rc.stages.flatMap(s => s.blocks).find(b => b.html.includes(`data-task-id="${id}"`)) || fail('rc ' + id);
  const setText = (id, text) => {
    const a = allActions().find(x => x.id === id) || fail(id);
    if (a.text === text || ov.actions[id] === text) return;
    const b = blockOf(id), s = b.html.lastIndexOf('<li', b.html.indexOf(`data-task-id="${id}"`)), e = b.html.indexOf('</li>', s), item = b.html.slice(s, e);
    if (!Object.hasOwn(ov.actions, id) && !/<img/.test(item) && item.split(esc(a.text)).length - 1 === 2) { b.html = b.html.slice(0, s) + item.split(esc(a.text)).join(esc(text)) + b.html.slice(e); a.text = text; }
    else ov.actions[id] = text;
    log.push('할 일 ' + id);
  };
  // M2. 신전 해금: 칼라 보우 나이트는 3구간
  setText('p3-free02-20261125--temple', '신전을 복구하고 그 신의 부탁을 끝내 전용 최상급을 연다: 스미르노스 하이 에피타프, 크레르 그레이트 나이트, 오로라 배틀 몽크, 마르스 소드 마스터, 쥬라 발키리움. 칼라 보우 나이트는 3구간에 열린다(아래 3구간 할 일).');
  setText('p3-free03-20261125--none', '3구간에 「칼라 신전」을 복원한 뒤 나오는 서브 퀘스트 「칼라의 부탁」을 끝내면 보우 나이트가 열린다(Game8). 남은 신전 부탁과 최상급 시험을 마친다.');
  setText('team-p3-lilian--20261107-unlock', '3구간에 칼라 신전을 복원한 뒤 서브 퀘스트 「칼라의 부탁」을 끝내 보우 나이트 해금을 확인한다(Game8). 그 전에는 마스터 아치(없으면 지금 병종)로 출격한다.');
  // L4. 시험 증서 글
  setText('team-p3-lilian--20261107-exam', '릴리안·피터르·로레타: 궁술 A·기마술 D·최상급 증서 1장(8,000G · 마스터 아치를 거쳤으면 두 번째 장)·권장 Lv45·합격률을 확인하고 보우 나이트에 응시한다. 포레스트 나이트 중간 시험·마스터는 생략한다.');
  // L5. 최상급 시험은 융합 뒤(기존 규칙)
  setText('team-p3-lilian--20261201-master-arch', '2구간 자유행동에서 융합을 끝낸 뒤 릴리안·피터르·로레타는 먼저 마스터 아치에 응시한다(최상급 증서 1장). 마스터해 스카이 헌터(비행 적 명중 +50)를 배운다.');
  // L6. 보우 나이트의 검 사용은 확인하지 못했다
  setText('loretta-p3-archer--20261106-evade', '활 전투는 보우 나이트(3구간 전에는 마스터 아치)와 미니 보우 1~2칸으로 한다. 검 회피가 필요한 전투만 보유한 소드 마스터·섀도 시커로 바꾼다. 마스터 아치에서는 아지랑이·질풍의 검을 쓸 수 없다. 보우 나이트에서 아지랑이·질풍의 검을 쓸 수 있는지는 미확인이다.');
  // M2. 묶음 제목: 2구간 융합 뒤 마스터 아치, 3구간 칼라 신전 부탁 뒤 보우 나이트(묶음 자리는 원본 제목 「3부 2구간 이후」로 2구간)
  ov.groups['team-p3-lilian-bow-knight-20261107'] = '3부 2구간 융합 뒤 마스터 아치 · 3구간 칼라 신전 부탁 뒤 보우 나이트(활 인물)';
  // L3. 묶음 제목 초상화: 피터르·로레타 더하기(다른 여러 인물 묶음과 같은 task-person 꼴)
  {
    const b = rc.stages.flatMap(s => s.blocks).find(x => x.id === 'team-p3-lilian-bow-knight-20261107') || fail('릴리안 묶음');
    const person = (name, file) => `<span class="task-person"><img alt="${name} 초상화" height="66" loading="lazy" src="assets/portraits/${file}" width="56"/><b>${name}</b></span>`;
    const lilian = person('릴리안', 'c16.webp');
    if (!b.html.includes('alt="피터르 초상화"')) {
      if (!b.html.includes(lilian)) fail('릴리안 초상화 자리');
      b.html = b.html.replace(lilian, lilian + person('피터르', 'c09.webp') + person('로레타', 'c45.webp'));
      log.push('묶음 초상화');
    }
  }
  // L7. 팀 화면 상세 글(react-content HTML과 display-parity 나무를 같이)
  const teamPairs = [
    ['우술라 더 캘러미티 · 그자람 소드 마스터 · 로레타 마스터 아치 · 피터르·이니오니·아스완의 마스터 아치 유지', '우술라 더 캘러미티 · 그자람 소드 마스터 · 이니오니 마스터 아치 유지 · 피터르·로레타·아스완·릴리안은 보우 나이트(3부 1구간 뒤 마스터 아치로 스카이 헌터 먼저)'],
    ['더 캘러미티는 우술라 확정 · 아스완은 마스터 아치 유지', '더 캘러미티는 우술라 확정 · 아스완은 보우 나이트'],
    ['하르빈·피터르·우술라는 유지하고 같은 보병 궁수끼리 비교한다', '하르빈·피터르·우술라는 유지하고 이니오니와 비교한다(아스완은 보우 나이트라 말을 탄다)'],
  ];
  for (const [a, c] of teamPairs) if (rc.teamSections.details.includes(a)) { rc.teamSections.details = rc.teamSections.details.split(a).join(c); log.push('팀 상세 rc'); }
  // L7. 인물 원본 HTML의 「최종 25명 목표」 칸(아래 display-parity 나무와 같아야 한다)
  {
    const maTok = '<span class="class-token" data-class="마스터 아치"><img alt="" aria-hidden="true" height="23" loading="lazy" src="assets/classes/bow-adept.webp" width="23"/><span class="class-label"><button aria-haspopup="dialog" aria-label="마스터 아치 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/bow-adept.html" type="button">마스터 아치</button><small class="tier-badge">최상급직</small></span></span>';
    const bkTok = maTok.split('마스터 아치').join('보우 나이트').split('bow-adept').join('bow-knight');
    const htmlRoles = { '피터르': ['활 기술·장거리 저격', '기마 활·장거리 저격'], '로레타': ['명중 보강 난사·회피 보조', '기마 활·명중 보강 난사·회피 보조'] };
    const th = '<th scope="row">최종 25명 목표</th><td>';
    for (const p of rc.people.filter(x => htmlRoles[x.name])) {
      const [a, c] = htmlRoles[p.name], oldCell = `${th}${maTok}<p>${a}</p>`;
      if (p.html.includes(oldCell)) { p.html = p.html.split(oldCell).join(`${th}${bkTok}<p>${c}</p>`); log.push(`인물 HTML ${p.name} ${p.route}`); }
    }
  }
  W(PB, pb); W(RC, rc); W(OV, ov);

  const DP = 'content/display-parity.json', dp = load(DP);
  const mapStrings = (n, fn) => typeof n === 'string' ? fn(n) : (n.children = n.children.map(c => mapStrings(c, fn)), n);
  dp.teamSections.details.tree = dp.teamSections.details.tree.map(n => mapStrings(n, s => teamPairs.reduce((t, [a, c]) => t.split(a).join(c), s)));
  // L7. 인물 나무의 「최종 25명 목표」 줄: 마스터 아치 → 보우 나이트, 역할 글
  const roles = { '피터르': ['활 기술·장거리 저격', '기마 활·장거리 저격'], '로레타': ['명중 보강 난사·회피 보조', '기마 활·명중 보강 난사·회피 보조'] };
  const bkToken = { tag: 'span', attrs: { 'data-class': '보우 나이트' }, children: [{ tag: 'img', attrs: { alt: '', src: 'assets/classes/bow-knight.webp' }, children: [] }, { tag: 'span', attrs: {}, children: [{ tag: 'button', attrs: { 'aria-label': '보우 나이트 시험 조건, 병과 스킬, 마스터 보상', 'data-reference-doc': 'true', 'data-reference-url': '/notes/classes/bow-knight.html' }, children: ['보우 나이트'] }, { tag: 'small', attrs: {}, children: ['최상급직'] }] }] };
  const findRow = n => { if (typeof n === 'string') return null; if (n.tag === 'tr' && n.children[0]?.tag === 'th' && n.children[0].children[0] === '최종 25명 목표') return n; for (const c of n.children) { const r = findRow(c); if (r) return r; } return null; };
  for (const p of dp.people.filter(x => roles[x.name])) {
    const row = p.tree.map(findRow).find(Boolean); if (!row) continue;
    const td = row.children[1], i = td.children.findIndex(c => c.tag === 'span' && c.attrs['data-class']);
    if (i >= 0 && td.children[i].attrs['data-class'] === '마스터 아치') { td.children[i] = JSON.parse(JSON.stringify(bkToken)); log.push(`인물 나무 ${p.name} ${p.route}`); }
    const para = td.children.find(c => c.tag === 'p'); if (para && para.children[0] === roles[p.name][0]) para.children[0] = roles[p.name][1];
  }
  W(DP, dp);
}

// L7. 팀 인물 근거 문서의 역할 글(원본 HTML과 옮긴 나무를 함께)
{
  const roles = { peter: ['활 기술·장거리 저격', '기마 활·장거리 저격'], loretta: ['명중 보강 난사·회피 보조', '기마 활·명중 보강 난사·회피 보조'], aswan: ['명중형 궁수', '기마 활·명중형 궁수'] };
  const RD = 'content/source/reference-documents.json', rd = load(RD);
  for (const [slug, [a, b]] of Object.entries(roles)) {
    edit(`content/reference-source/notes/team-specialty/${slug}.html`, [[`<p><b>${a}</b></p>`, `<p><b>${b}</b></p>`]]);
    // 첫 <b> 역할 글 한 곳만 바꾼다.
    let done = false; const walk = n => { if (done || typeof n === 'string') return; for (const [i, c] of n.children.entries()) { if (done) return; if (typeof c !== 'string' && c.tag === 'b' && c.children.length === 1 && (c.children[0] === a || c.children[0] === b)) { c.children[0] = b; done = true; return; } walk(c); } };
    rd[`notes/team-specialty/${slug}.md`].tree.forEach(walk); if (!done) fail('근거 문서 역할 ' + slug);
  }
  W(RD, rd);
}

// L8. 병종 경로: 마지막 단계 이름을 「최종 목표」로, 3부에서 선택 경유인 마스터 아치 「다음 병종」은 선택 표시
{
  const f = 'content/data/class-path-reasons.json', d = load(f), R = d.routes;
  for (const s of R.theodora['릴리안']['3'].steps) if (s.class === '보우 나이트' && s.label === '최종 운용 목표') s.label = '최종 목표';
  const opt = (route, name, phases) => { for (const ph of phases) for (const s of R[route][name][ph].steps) if (s.next?.class === '마스터 아치') s.next.optional = true; };
  opt('theodora', '릴리안', ['1', '2']); opt('cai', '피터르', ['2']); opt('cai', '로레타', ['2']);
  W(f, d);
}

// M2. 3부 문서: 칼라 보우 나이트는 3구간
edit('content/notes/part3-gates-freetime.md', [
  ['| 칼라 | 보우 나이트 |', '| 칼라 | 보우 나이트(3구간에 열림, 아래) |'],
  ['### 3구간 (36턴)\n\n- 새로 열리는 병종은 없다.\n', `### 3구간 (36턴)\n\n- 「칼라 신전」을 복원한 뒤 나오는 서브 퀘스트 「칼라의 부탁」을 끝내면 보우 나이트가 열린다(${SRC}: 救世篇第3区分でカーラ神殿を復興した後に発生するサブクエ『カーラの依頼』をクリアすると解放). 이 밖에 새로 열리는 병종은 없다.\n`],
]);
{
  const f = 'docs/fact-audit-2026-11-25.md', s = readFileSync(f, 'utf8'), key = '보우 나이트 해금 시기';
  if (!s.includes(key)) { writeFileSync(f, s.replace(/\s*$/, '\n') + `- ${key}: 3부 3구간에 「칼라 신전」을 복원한 뒤 나오는 서브 퀘스트 「칼라의 부탁」(カーラの依頼)을 끝내면 열린다(${SRC} 「救世篇第3区分でカーラ神殿を復興した後に発生するサブクエ『カーラの依頼』をクリアすると解放」). 2구간에 열린다고 적은 3부 할 일·3부 문서를 3구간으로 고쳤다(2026-12-01). 게임 화면에서 직접 확인하지는 않았다.\n`); log.push(f); }
}

// L1. 티아라·레다·누조·하르빈 제외는 사용자 확인 완료
edit('docs/user-rules.md', [['을 빼고 최종 병종을 보우 나이트로 한다(피터르·로레타·교체 후보 아스완·릴리안). 3부 1구간 뒤', '을 빼고 최종 병종을 보우 나이트로 한다(피터르·로레타·교체 후보 아스완·릴리안). 티아라·레다·누조·하르빈은 지금 병종 그대로 둔다(12-01 사용자 확인). 3부 1구간 뒤']]);
edit('docs/bow-knight-plan.md', [
  ['- 티아라(무희)·레다(디 압사라스)는 활을 쓰지만 춤 병종이라 대상에서 뺐다(마지막에 사용자에게 확인).', '- 티아라(무희)·레다(디 압사라스)는 활을 쓰지만 춤 병종이라 대상에서 뺐다. 누조·하르빈도 지금 병종 그대로 둔다. 네 사람 제외는 2026-12-01 사용자 확인 완료("그 4명은 지금처럼 둬").'],
  ['- 이니오니·우술라·티아라·레다 병종 변경.', '- 이니오니·우술라·티아라·레다·누조·하르빈 병종 변경.'],
  // L9. 증서 수량은 단정하지 않는다
  ['수량 제한은 자료에 없음 → 막는 것은 증서 수가 아니라 돈.', '상점 재고 수는 미확인 · 1장 8,000G.'],
]);
edit('content/notes/knowledge/final25-targets.md', [
  ['- 최상급 증서는 3부에서 1장 8,000G이고 수량 제한은 자료에 없다. 막는 것은 돈이다.', '- 최상급 증서: 상점 재고 수는 미확인 · 1장 8,000G.'],
  ['티아라(무희)·레다(디 압사라스)는 춤 병종이라 뺐다.', '티아라(무희)·레다(디 압사라스)는 춤 병종이라 뺐다. 티아라·레다·누조·하르빈은 지금 병종 그대로 둔다(2026-12-01 사용자 확인).'],
]);

// L6·L10. 로레타 따라하기: 목록 번호와 보우 나이트 검 사용 미확인
edit('content/notes/loretta-archer-build.md', [
  ['2-1. 3구간 「칼라 신전」', '3. 3구간 「칼라 신전」'],
  ['3. 병과 **활 명중**(마스터 아치 +15', '4. 병과 **활 명중**(마스터 아치 +15'],
  ['4. 난사의 명중-50을', '5. 난사의 명중-50을'],
  ['5. 궁술 Lv 스킬과 필요한 명중 장비', '6. 궁술 Lv 스킬과 필요한 명중 장비'],
  ['6. 근접 반격이 필요하면 미니 보우1~2칸 · 마스터 아치에서는 검 사용 불가', '7. 근접 반격이 필요하면 미니 보우1~2칸 · 마스터 아치에서는 검 사용 불가 · 보우 나이트에서 아지랑이·질풍의 검을 쓸 수 있는지는 미확인'],
]);

// L2. 회귀 검사: 팀 화면 자료(react-content)의 아스완·피터르·로레타 최종 병종
edit('scripts/verify-redesign.mjs', [[
  " console.log(`통과: [U78] 활 주력 인물 ${n}명 모두 최종 보우 나이트`);}",
  " const team=JSON.parse(readFileSync('content/source/react-content.json','utf8')).team;\n assert.equal(team.units['아스완'].class,'보우 나이트','[U78] 팀 화면 아스완 보우 나이트');\n for(const name of ['피터르','로레타'])assert.equal(team.proposal.finalClassOverrides[name],'보우 나이트',`[U78] 팀 화면 ${name} 최종 병종`);\n console.log(`통과: [U78] 활 주력 인물 ${n}명 모두 최종 보우 나이트 · 팀 화면 아스완·피터르·로레타`);}",
]]);

console.log([...new Set(log)].join('\n'));
console.log('검토 28 반영 완료');
