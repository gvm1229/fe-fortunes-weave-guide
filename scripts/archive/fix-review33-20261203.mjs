// 2026-12-03 배포 전 Fable 재검토(33차) 지적 13건과 사용자 결정을 반영한다(rules-check.mjs·verify.mjs·user-rules.md는 따로 직접 고침).
// - 디트리히 2부 편성: 울턴드 본대, 카타냐 예비(사용자 선택). 2부 편성 묶음 제목·인물·줄, 우선 명단, 팀 화면 2부 목록.
// - 주간 훈련(U86 사용자 규칙): 저절로 안 오르는 미달자 먼저, 남는 자리는 스승 또는 주력 무기 미달자. 2명 짝을 되살린다
//   (규칙은 scripts/weekly-training-model.mjs, rules-check가 같은 규칙으로 검사).
// - 글 고치기: 미카엘라 융합 → 같은 루트 재완료, "마법 가능 리네", 포트리스 중갑술 C 출처, 디트리히 3부 검술 이유, 우술라 중급 기한, U60 문구.
// 그림이 있는 줄은 원본(react-content)과 할 일(playbook)을 함께 고친다. 여러 번 돌려도 같은 결과.
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
import { load as cheerio } from 'cheerio';
import { weeklyModel } from '../weekly-training-model.mjs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const fail = m => { throw new Error(m); };
const clone = o => JSON.parse(JSON.stringify(o));
function semantic(html) {
  const $ = cheerio(html, null, false);
  function visit(n) {
    if (n.type === 'text') return n.data;
    if (!n.tagName || ['script', 'style', 'svg', 'path', 'input', 'iframe', 'object', 'embed'].includes(n.tagName)) return null;
    const attrs = Object.fromEntries(Object.entries(n.attribs || {}).filter(([k, v]) => /^(href|src|alt|title|id|colspan|rowspan|scope|data-[\w-]+|aria-label)$/.test(k) && !(/^(href|src|data-reference-url)$/.test(k) && /^(?:\s*(?:javascript|data|vbscript):|\/\/)/i.test(v))));
    return { tag: n.tagName, attrs, children: (n.children || []).map(visit).filter(x => x !== null) };
  }
  return $.root().contents().toArray().map(visit).filter(x => x !== null);
}
const yc = JSON.parse(readFileSync('content/data/yuphas-classes.json', 'utf8')).classes, cd = JSON.parse(readFileSync('content/data/class-details.json', 'utf8')).classes;
const slugOf = Object.fromEntries(Object.values(yc).map(c => [c.ko, c.slug]));
const SK = { 검술: 'sword', 창술: 'lance', 도끼술: 'axe', 궁술: 'bow', 격투술: 'brawl', 기마술: 'riding', 비행술: 'flying', 흑마술: 'black-magic', 백마술: 'white-magic', 중갑술: 'armor' };
const cls = k => { const s = slugOf[k] || fail('병종 ' + k); return `<span class="class-token" data-class="${k}"><img alt="" aria-hidden="true" height="23" loading="lazy" src="assets/classes/${s}.webp" width="23"/><span class="class-label"><button aria-haspopup="dialog" aria-label="${k} 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/${s}.html" type="button">${k}</button><small class="tier-badge">${cd[k].tier}</small></span></span>`; };
const skill = (k, r) => `<span class="skill-token" data-skill-explicit="true"><img alt="" aria-hidden="true" height="19" loading="lazy" src="assets/skills/${SK[k]}.webp" width="19"/>${k}<b class="rank-badge">${r}</b></span>`;
const lv = n => `<span class="number-token level-token">Lv${n}</span>`;
const build = parts => parts.reduce(([t, h], p) => typeof p === 'string' ? [t + p, h + p] : p.c ? [t + p.c, h + cls(p.c)] : p.s ? [t + `${p.s} ${p.r}`, h + skill(p.s, p.r)] : [t + `Lv${p.lv}`, h + lv(p.lv)], ['', '']);

// 1. 자료
const PG = 'content/data/phase-goals.json', pg = load(PG);
{ const U = pg.routes.dietrich['울턴드']; U.fusion = U.fusion.replace('(최종 25명이라 U60 허용)', ''); W(PG, pg); }
const TP = 'content/data/training-priorities.json', tp = load(TP);
{
  const D = tp.routes.dietrich;
  for (const ph of ['1', '2']) D['미카엘라'][ph].note = D['미카엘라'][ph].note.replace('옛 디트리히 판(워리어)에서 융합으로 받는다', '옛 디트리히 판(워리어)에서 같은 루트 재완료로 쌓여 받는다');
  for (const g of D['디트리히']['3'].goals) g.why = g.why.replace('사도·소드 마스터·더 블레이드의 주력', '워리어·더 블레이드의 주력');
  D['우술라']['1'].goals.find(g => g.skill === '기마술').when = '9~12장 기마·비행 훈련 · 전차병 시험 전(늦어도 12장 주 전투 전)';
  W(TP, tp);
}
const UR = 'content/data/unit-readiness.json', ur = load(UR);
{ ur.routes.dietrich['우술라'].middleBy = '기마술 D 확보 뒤(늦어도 12장 주 전투 전)'; W(UR, ur); }
const RS = 'content/data/roster-selection.json', rs = load(RS);
{
  const D = rs.routes.dietrich;
  if (!D.part1Core.includes('울턴드')) D.part1Core.splice(D.part1Core.indexOf('우술라') + 1, 0, '울턴드');
  D.part2Core = D.part2Core.filter(n => n !== '카타냐'); if (!D.part2Core.includes('울턴드')) D.part2Core.splice(D.part2Core.indexOf('우술라') + 1, 0, '울턴드');
  const C = D.people['카타냐']; C.roles['2'] = '보완'; C.reasons['2'] = '2부 예비(울턴드가 본대) · 기준 레다판 · 마력·마방 · 빈 칸이 생길 때만 교대';
  W(RS, rs);
}
{ const f = 'content/data/starter-handoffs.json'; const s = readFileSync(f, 'utf8'); writeFileSync(f, s.split('본대9명 충족 뒤 이오 투자 중단').join('본대10명 충족 뒤 이오 투자 중단')); }

// 2. 주간 훈련 짝(자료)
const WT = 'content/data/weekly-training.json', wt = load(WT);
const RULE = '이번 주 메뉴에 열린 종류별 1회·2명 · 저절로 안 오르는 미달자 먼저, 남는 자리는 스승 또는 주력 무기 미달자 · 미영입자는 선택 불가 · 목표 충족자는 다음 미달자에게 교대';
const PURPOSE = '저절로 안 오르는 미달자 먼저(마감 순) · 남는 자리는 기능이 같거나 높은 스승 또는 주력 무기 미달자 · 목표 등급이면 다음 후보 · 같은 레벨 맞추기용 반복 없음';
const HEAD = '종류별 1회·2명 · 저절로 안 오르는 미달자 먼저, 남는 자리는 스승 또는 주력 무기 미달자';
{
  wt.reviewed = '2026-12-03'; wt.rule = RULE;
  const model = weeklyModel({ tp: tp.routes, pg: pg.routes, ur: ur.routes, rs: rs.routes });
  for (const [k, es] of Object.entries(wt.chapters)) for (const e of es) {
    const a = model.assign(k, e); e.pair = a.pair; e.alternates = a.alternates; if (a.teacher) e.teacher = a.teacher; else delete e.teacher;
    if (e.purpose.startsWith('그 종류 기능의 목표가 있는 미달자만') || e.purpose.startsWith('이번 부의 실제 주력')) e.purpose = PURPOSE;
  }
  W(WT, wt);
}

// 3. 원본(react-content) + 할 일(playbook) + 표시(display-parity)
const RC = 'content/source/react-content.json', rc = load(RC), DP = 'content/display-parity.json', dp = load(DP), PB = 'content/data/playbook.json', pb = load(PB), OV = 'content/display-overrides.json', ov = load(OV);
const CK = 'content/check-ids.json', ck = load(CK), AL = 'content/action-links.json', al = load(AL);
const blocks = () => rc.stages.flatMap(s => s.blocks || []), acts = () => pb.groups.flatMap(g => g.actions);
const blockOf = id => blocks().find(b => typeof b.html === 'string' && b.html.includes(`data-task-id="${id}"`)) || fail('원본 없음 ' + id);
const setAction = (id, parts) => {
  const [text, html] = build(parts), b = blockOf(id);
  const re = new RegExp(`(<input aria-label=")[^"]*(" [^>]*data-task-id="${id}"[^>]*/><div class="action-label"><span class="action-category">[^<]*</span><span class="action-text">)([^]*?)(</span></div></li>)`);
  if (!re.test(b.html)) fail('줄 모양 ' + id);
  b.html = b.html.replace(re, (m, a, c, _t, e) => a + text + c + html + e);
  (acts().find(a => a.id === id) || fail('할 일 없음 ' + id)).text = text; delete ov.actions[id];
};
{
  // 주간 훈련 표: 머리·안내 글과 모든 줄의 짝(스승 표시)·대기 명단.
  for (const b of blocks()) b.html = b.html.split('<th>추천 2명 · 다음 후보</th>').join(`<th>${HEAD}</th>`)
    .split('그 종류 기능의 목표가 있는 미달자만 1~2명 앉히고, 없으면 비움').join('남는 자리는 기능이 높은 스승(낮은 쪽에 차이 보너스) 또는 주력 무기 미달자')
    .split('그 종류 기능의 목표가 있는 미달자만(1~2명, 선택 목표·지금 병종으로 저절로 오르는 기능 제외) · 목표 등급이면 다음 후보 · 같은 레벨 맞추기용 반복 없음').join(PURPOSE);
  const faces = new Map(); for (const b of blocks()) for (const x of b.html.matchAll(/<span class="training-person">(<img [^>]*\/>)<b>([^<]+)<\/b>/g)) faces.set(x[2], x[1]);
  const pd = JSON.parse(readFileSync('content/data/people-display.json', 'utf8')), face = n => `<img alt="" height="26" loading="lazy" src="${pd[n]?.portrait || fail('얼굴 ' + n)}" width="22"/>`;
  let rows = 0;
  for (const route of ['theodora', 'leda', 'dietrich', 'cai']) for (const b of rc.stages.find(s => s.id === `${route}-plan`).blocks) {
    const ch = (b.title || '').match(/^(\d+)장/)?.[1]; if (!ch || !b.html.includes('training-pair')) continue;
    const entries = wt.chapters[`${route}:${ch}`]; if (!entries) continue;
    b.html = b.html.replace(/<tr><th><span class="readiness-badge training">([^<]+)<\/span>(?:(?!<\/tr>).)*<\/tr>/gs, tr => {
      const type = tr.match(/readiness-badge training">([^<]+)</)[1], e = entries.find(x => x.type === type); if (!e) return tr;
      rows++;
      const withImg = /<span class="training-person"><img /.test(tr) || !/<span class="training-person">/.test(tr);
      const person = n => `<span class="training-person">${withImg ? faces.get(n) || face(n) : ''}<b>${n}</b></span>`;
      return tr.replace(/<div class="training-pair">(?:(?!<\/div>).)*<\/div>/s, `<div class="training-pair">${e.pair.map(person).join('')}${e.teacher ? `<small class="training-teacher">스승 ${e.teacher}</small>` : ''}</div>`)
        .replace(/(<div class="training-alternates"><b>[^<]*<\/b>)(?:(?!<\/div>).)*<\/div>/s, (m, head) => `${head}${e.alternates.map(person).join('')}</div>`);
    });
  }
  if (rows < 150) fail('훈련 표 줄 ' + rows);
}
{
  // 7: 디트리히 "마법 가능 리네" → 소피아/피아나/파비오.
  const OLD = '소피아/피아나/마법 가능 리네의 회복 역할 보존', NEW = '소피아/피아나/파비오의 회복 역할 보존';
  for (const g of pb.groups.filter(g => /^dietrich/.test(g.stage))) for (const n of g.notes || []) n.text = n.text.split(OLD).join(NEW);
  const fabio = '<a class="inline-person" href="#person-dietrich-fabio"><img alt="" height="26" loading="lazy" src="assets/portraits/c11.webp" width="22"/><span>파비오</span></a>';
  for (const s of rc.stages.filter(s => /^dietrich/.test(s.id))) for (const b of s.blocks) b.html = b.html.replace(/\/마법 가능 <a class="inline-person" href="#person-dietrich-rine">(?:<img[^>]*\/>)?<span>리네<\/span><\/a>의 회복 역할 보존/g, `/${fabio}의 회복 역할 보존`).split('/마법 가능 리네의 회복 역할 보존').join('/파비오의 회복 역할 보존');
  // L5: 우술라 중급 줄(기마술 D 확보 뒤, 늦어도 12장 주 전투 전).
  setAction('ready-dietrich-ursula--readiness-middle', ['기마술 D 확보 뒤(늦어도 12장 주 전투 전) 우술라의 ', { lv: 20 }, '·', { c: '전차병' }, '(', { s: '기마술', r: 'D' }, '·', { s: '궁술', r: 'C' }, ') 확인 · 이미 중급 이상·', { lv: 20 }, '이면 이 단계 추가 육성 생략 · 늦은 합류의 이미 지난 레벨은 되돌리지 않음']);
  { const G = 'ready-dietrich-ursula-middle', T = '9장부터 · 우술라 중급 자격(기마술 D 확보 뒤)'; const g = pb.groups.find(x => x.id === G); g.title = T; delete ov.groups[G];
    const b = blocks().find(x => x.id === G); b.title = T; b.html = b.html.replace(/<h3>(?:(?!<\/h3>).)*<\/h3>/s, `<h3>${T}</h3>`); }
  // 2부 편성 묶음: 울턴드 본대, 카타냐 예비.
  const G = 'team-war-dietrich', T = '디트리히2부 · 재진행 성장판(울턴드 드래군 창술 A)', g = pb.groups.find(x => x.id === G), b = blocks().find(x => x.id === G);
  g.title = T; b.title = '디트리히 2부 · 재진행 성장판(울턴드 드래군 창술 A)'; b.html = b.html.replace(/<h3>(?:(?!<\/h3>).)*<\/h3>/s, `<h3>${b.title}</h3>`); delete ov.groups[G];
  g.people = g.people.map(n => n === '카타냐' ? '울턴드' : n); if (!g.people.includes('울턴드')) g.people.push('울턴드');
  b.html = b.html.replace('<a class="task-person" href="#person-dietrich-catania"><img alt="카타냐 초상화" height="66" loading="lazy" src="assets/portraits/c36.webp" width="56"/><b>카타냐</b></a>', '<a class="task-person" href="#person-dietrich-ultand"><img alt="울턴드 초상화" height="66" loading="lazy" src="assets/portraits/c10.webp" width="56"/><b>울턴드</b></a>');
  if (!b.html.includes('href="#person-dietrich-ultand"')) fail('2부 편성 울턴드 얼굴');
  setAction(`${G}--2`, ['디트리히·에스메랄다·파비오·미카엘라·우술라·울턴드·리네·알렉산드라·소피아·게이츠·피아나 11명과 키릭·네이선 2칸 · 카타냐는 예비 · 회복 소피아·피아나·파비오, 리네 중갑 성장']);
  const N = `${G}--ultand-dragoon`;
  if (!acts().some(a => a.id === N)) {
    const [text, html] = build(['울턴드 ', { c: '드래군' }, ' 출격 유지 · ', { s: '창술', r: 'A' }, ' 확인(3부 ', { c: '홀리 랜서' }, ' 전 카이판 융합)']);
    g.actions.push({ id: N, text, category: '육성', inheritLegacy: false });
    b.html = b.html.replace('</li></ol>', `</li><li class="action-item" data-done="false"><input aria-label="${text}" data-inherit-legacy="false" data-parent-task="${G}" data-task-id="${N}" disabled="" id="${N}" type="checkbox"/><div class="action-label"><span class="action-category">육성</span><span class="action-text">${html}</span></div></li></ol>`);
    if (!ck.includes(N)) ck.push(N); if (!rc.allTaskIds.includes(N)) rc.allTaskIds.push(N); al[N] = `/dietrich/2/#${N}`;
  }
}
{
  // L1: 포트리스 중갑술 C 출처(인물 카드 원본).
  for (const id of ['person-dietrich-esmeralda', 'person-leda-esmeralda']) { const p = rc.people.find(x => x.id === id), h = p.html.split('디트리히판에서 C를 가져오면 재훈련 생략').join('레다판(병사·중갑 보병 동안)에서 C를 가져오면 재훈련 생략'); if (h !== p.html) { p.html = h; dp.people.find(x => x.id === id).tree = semantic(h); } }
  // L5: 우술라 카드 준비 마감 배지, 미카엘라 카드 기능 메모, 울턴드 카드 융합 글.
  const fix = (id, pairs) => { const p = rc.people.find(x => x.id === id); let h = p.html; for (const [a, c] of pairs) h = h.split(a).join(c); if (h !== p.html) { p.html = h; dp.people.find(x => x.id === id).tree = semantic(h); } };
  fix('person-dietrich-ursula', [['<span class="readiness-badge deadline">9장 종료 전</span>', `<span class="readiness-badge deadline">${ur.routes.dietrich['우술라'].middleBy}</span>`]]);
  fix('person-dietrich-mikaela', [['옛 디트리히 판(워리어)에서 융합으로 받는다', '옛 디트리히 판(워리어)에서 같은 루트 재완료로 쌓여 받는다']]);
  fix('person-dietrich-ultand', [['(최종 25명이라 U60 허용)', '']]);
  fix('person-dietrich-dietrich', [['사도·소드 마스터·더 블레이드의 주력', '워리어·더 블레이드의 주력']]);
}
{
  // 팀 화면 디트리히 2부 목록: 카타냐는 예비라 빼고 후보 수를 다시 센다.
  let h = rc.teamSections.routes; const a = h.indexOf('id="panel-dietrich"'), z = h.indexOf('id="panel-', a + 10);
  let seg = h.slice(a, z);
  seg = seg.replace(/(<div class="phase-content" data-content-phase="2"[^]*?<\/ul><\/section>)/, part => {
    const lis = part.split(/(?=<li class="unit)/), kept = lis.filter(li => !/<div class="name-line"><b>카타냐<\/b>/.test(li));
    const count = kept.filter(li => li.startsWith('<li class="unit')).length;
    let out = kept.join(''); if (!/<\/ul><\/section>$/.test(out)) out += '</ul></section>';
    return out.replace(/<span class="count">\d+명 후보<\/span>/, `<span class="count">${count}명 후보</span>`);
  });
  h = h.slice(0, a) + seg + h.slice(z);
  rc.teamSections.routes = h; dp.teamSections.routes.tree = semantic(h);
  const $ = cheerio(h, null, false), panel = $('#panel-dietrich');
  dp.routeTeams.dietrich = { intro: { tree: semantic(panel.find('.route-intro').html() || '') }, parts: Object.fromEntries(['1', '2', '3'].map(part => [part, { tree: semantic(panel.find(`[data-content-phase="${part}"]`).html() || '') }])) };
}
W(RC, rc); W(DP, dp); W(PB, pb); W(OV, ov); W(CK, ck); W(AL, al);

// 4. 훈련 근거 문서(각 훈련 표에서 열림): 2026-12-03 순서 안내.
{
  const f = 'content/notes/arena-training-review.md', s = readFileSync(f, 'utf8'), nl = s.includes('\r\n') ? '\r\n' : '\n', mark = '**2026-12-03 순서(사용자 규칙 U86)**';
  if (!s.includes(mark)) writeFileSync(f, s.replace(`**미달인 육성 대상 + 해당 기능이 높은 스승**${nl}`, `**미달인 육성 대상 + 해당 기능이 높은 스승**${nl}${nl}${mark}: 지금 병종으로 그 기능이 저절로 오르지 않는 미달자를 먼저(마감이 이른 순) 앉힌다. 남는 자리는 다른 미달자가 없을 때만 기능이 같거나 높은 스승(낮은 쪽에 차이 보너스) 또는 주력 무기 미달자에게 준다.${nl}`));
  if (!readFileSync(f, 'utf8').includes(mark)) fail('훈련 근거 문서');
}
console.log('33차 검토 반영 완료');
