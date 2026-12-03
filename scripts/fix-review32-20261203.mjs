// 2026-12-03 배포 전 Fable 재검토(32차) 지적 19건을 고친다(rules-check.mjs는 따로 직접 고침).
// - 디트리히 재진행판(디트리히·에스메랄다·미카엘라·우술라·파비오·단테·울턴드)의 인물 카드·성장 명단·편성 글을 새 병종으로.
// - 주간 훈련 짝: 그 종류 기능에 목표(선택 제외, 지금 병종으로 저절로 오르는 것 제외)가 있는 사람만 앉힌다. 없으면 1명이나 비움.
// - 울턴드: 본대 영입 묶음, 우선 명단, 장별 골드 기본 항목, 드래군 해금은 세오도라 1부 11장 군비증강 전부 달성(이월)만.
// 그림이 있는 줄은 표시 대체 글 대신 원본(react-content)과 할 일(playbook)을 함께 고친다. 여러 번 돌려도 같은 결과.
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
import { load as cheerio } from 'cheerio';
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
const manifest = JSON.parse(readFileSync('assets/classes/manifest.json', 'utf8')).classes;
const slugOf = Object.fromEntries(Object.values(yc).map(c => [c.ko, c.slug]));
const SK = { 검술: 'sword', 창술: 'lance', 도끼술: 'axe', 궁술: 'bow', 격투술: 'brawl', 기마술: 'riding', 비행술: 'flying', 흑마술: 'black-magic', 백마술: 'white-magic', 중갑술: 'armor', 중장술: 'armor', 보병술: 'infantry', 지휘술: 'authority' };
const cls = k => { const s = slugOf[k] || fail('병종 ' + k), t = cd[k]?.tier || fail('등급 ' + k); return `<span class="class-token" data-class="${k}"><img alt="" aria-hidden="true" height="23" loading="lazy" src="assets/classes/${s}.webp" width="23"/><span class="class-label"><button aria-haspopup="dialog" aria-label="${k} 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/${s}.html" type="button">${k}</button><small class="tier-badge">${t}</small></span></span>`; };
const skill = (k, r) => `<span class="skill-token" data-skill-explicit="true"><img alt="" aria-hidden="true" height="19" loading="lazy" src="assets/skills/${SK[k] || fail('기능 ' + k)}.webp" width="19"/>${k}${r ? `<b class="rank-badge">${r}</b>` : ''}</span>`;
const lv = n => `<span class="number-token level-token">Lv${n}</span>`;
const renown = n => `<span class="number-token renown-token renown-req">명성 ${n}</span>`;
const sup = n => `<span class="number-token support-token support-req">지원 ${n}</span>`;
const money = n => `<span class="number-token money-token">${Number(n).toLocaleString('en-US')}G</span>`;
const build = parts => parts.reduce(([t, h], p) => typeof p === 'string' ? [t + p, h + p] : p.c ? [t + p.c, h + cls(p.c)] : p.s ? [t + `${p.s} ${p.r}`, h + skill(p.s, p.r)] : p.lv ? [t + `Lv${p.lv}`, h + lv(p.lv)] : p.sup ? [t + `지원 ${p.sup}`, h + sup(p.sup)] : [t + `명성 ${p.renown}`, h + renown(p.renown)], ['', '']);
// 글 속 "검술 B" 같은 기능 등급과 "Lv35"를 그림 조각으로.
const toks = t => t.replace(/(검술|창술|도끼술|궁술|격투술|기마술|비행술|흑마술|백마술|중갑술|중장술|보병술|지휘술) ([SABCDE]\+?)(?![a-z])/g, (m, k, r) => skill(k, r)).replace(/Lv(\d+)/g, (m, n) => lv(n));
const tok = c => `<span class="class-token" data-class="${c}">(?:(?!</li>).)*?</small></span></span>`;

const REPLAY = { '디트리히': 'dietrich', '에스메랄다': 'esmeralda', '미카엘라': 'mikaela', '우술라': 'ursula', '파비오': 'fabio', '단테': 'dante', '울턴드': 'ultand' };
const AURORA = ' 또는 카이편 명성 8 아우로라 의뢰';
const unAurora = s => s.split(AURORA).join('');

// 1. 자료 파일
const PG = 'content/data/phase-goals.json', pg = load(PG);
{ const U = pg.routes.dietrich['울턴드']; U['1'].text = unAurora(U['1'].text); W(PG, pg); }
{
  const f = 'content/data/class-path-reasons.json', d = load(f), D = d.routes.dietrich;
  for (const p of ['1', '2']) {
    for (const s of D['울턴드'][p].steps) s.reason = unAurora(s.reason).replace('세오도라 1부 11장 군비증강 전부 달성이고', '세오도라 1부 11장 군비증강 전부 달성으로 열리고');
    for (const s of D['미카엘라'][p].steps) s.reason = s.reason.replace('도끼·격투는 옛 판에서 융합으로 받는다', '도끼·격투는 옛 판에서 같은 루트 재완료로 쌓여 받는다');
  }
  W(f, d);
}
const UR = 'content/data/unit-readiness.json', ur = load(UR);
const SEL = JSON.parse(readFileSync('content/data/roster-selection.json', 'utf8')).routes.dietrich.people;
{
  const D = ur.routes.dietrich;
  D['리네'].swapReason = '전투·성장 같은 병과 · 회복은 소피아·피아나·파비오';
  D['에스메랄다'].reason = SEL['에스메랄다'].reasons['1'];
  D['우술라'].part1Skills = '기마술 D(전차병 시험 전, 9~12장 기마·비행 훈련) · 궁술 B';
  D['단테'].part1Skills = '흑마술 B · 기마술 D(출격할 때만)';
  ur.routes.leda['에스메랄다'].part1Skills = '창술 B · 중갑술 C(가디언 전직 전)';
  W(UR, ur);
}
const TP = 'content/data/training-priorities.json', tp = load(TP);
{
  const R = tp.routes, D = R.dietrich;
  // 5: 포트리스 중갑술 C는 레다판에서.
  for (const r of Object.values(R)) for (const P of Object.values(r)) for (const ph of ['1', '2', '3']) for (const g of P?.[ph]?.goals || []) g.why = g.why.replace('디트리히판에서 C를 가져오면 재훈련 생략', '레다판(병사·중갑 보병 동안)에서 C를 가져오면 재훈련 생략');
  // 16: 디트리히는 워리어. 에스메랄다·울턴드 2부 비행술 C는 1부 드래군 시험에서 채운다.
  for (const ph of ['1', '2']) for (const g of D['디트리히'][ph].goals) g.why = g.why.replace('사도·소드 마스터·더 블레이드의 주력', '워리어·더 블레이드의 주력');
  for (const n of ['에스메랄다', '울턴드']) Object.assign(D[n]['2'].goals.find(g => g.skill === '비행술'), { when: '1부 드래군 시험에서 채움 · 드래군 유지 중', why: '드래군 시험 조건이라 1부에 채운다. 2부는 드래군으로 날며 저절로 오른다.' });
  // 8: 우술라 기마술 D는 9~12장 기마·비행 훈련, 단테는 출격할 때만.
  D['우술라']['1'].goals.find(g => g.skill === '기마술').when = '9~12장 기마·비행 훈련 · 전차병 시험 전';
  for (const ph of ['1', '2']) Object.assign(D['단테'][ph].goals.find(g => g.skill === '기마술'), { kind: '선택', when: '출격할 때만 준비 · 트루바두르 시험 전', why: '트루바두르 시험 조건. 단테 디트리히판은 선택 출격이라 출격할 때만 훈련한다.' });
  W(TP, tp);
}
{
  const f = 'content/data/weekly-training.json', d = load(f);
  d.reviewed = '2026-12-03';
  d.rule = '이번 주 메뉴에 열린 종류별 1회·최대 2명 · 목표가 있는 사람만(없으면 1명이나 비움) · 미영입자는 선택 불가 · 목표 충족자는 다음 미달자에게 교대';
  const PURPOSE = '그 종류 기능의 목표가 있는 미달자만(1~2명, 선택 목표·지금 병종으로 저절로 오르는 기능 제외) · 목표 등급이면 다음 후보 · 같은 레벨 맞추기용 반복 없음';
  for (const es of Object.values(d.chapters)) for (const e of es) if (e.purpose.startsWith('이번 부의 실제 주력/2부 예약 중 목표 미달자+해당 기능이 높은 스승')) e.purpose = PURPOSE;
  W(f, d);
}
{
  const f = 'content/data/roster-plan.json', d = load(f), rows = Object.values(d).find(r => r.id === 'dietrich').rows, row = n => rows.find(r => r.name === n);
  const U = '세오도라 1부 11장 군비증강 전부 달성, 이월';
  row('디트리히').path = ['투사', '브리건드', '워리어'];
  Object.assign(row('에스메랄다'), { path: ['병사', '천익병', '드래군'], aim: '창 비행 전열(속도·마방 보완) · 최종 포트리스', preparation: '비행술 D(훈련)·창술 C로 천익병 → 창술 B·비행술 C로 드래군. 옛 헤비 아머 판의 수비는 그대로 남음.', joinPolicy: `비행술 D·창술 C·Lv20이면 천익병 직접, 창술 B·비행술 C·Lv35와 드래군 해금(${U}) 뒤 드래군. 병사 마스터를 조건으로 삼지 않음.`, roleReason: SEL['에스메랄다'].reasons['1'] });
  Object.assign(row('파비오'), { path: ['주술사', '샤먼', '트루바두르'], preparation: '흑마술 B→A·기마술 D(훈련). 트루바두르 해금 전에는 샤먼으로 레벨업, 해금이 끝내 안 되면 바테스. 무거운 마법·보주 장착 후 공격 속도 확인.' });
  Object.assign(row('미카엘라'), { path: ['사냥병', '아처', '레인저'], aim: '카이판에 속도·기술·마방 보완. 도끼·격투는 옛 완료 자료에서.', preparation: '궁술 D로 사냥병 → 궁술 C로 아처 → 궁술 B로 레인저(활을 써 저절로 오름). 도끼·격투 훈련은 하지 않음.', joinPolicy: '궁술 B·Lv35·명성 8과 레인저 해금(열려 있으면 그대로, 아니면 명성 10 「도전자 모집! 필멸의 오우코」 클리어와 흥행 「신상품을 만들어 선보이고 싶다 4」 클리어)이면 레인저 직접. 사냥병·아처 마스터는 필수 아님.', roleReason: SEL['미카엘라'].reasons['1'] });
  Object.assign(row('우술라'), { path: ['사냥병', '전차병'], preparation: '기마술 D(9~12장 기마·비행 훈련)·궁술 C로 전차병 · 3부 섀도 시커→더 캘러미티 · S 조건은 실제 시험창 확인', joinPolicy: '사냥병에서 기마술 D·궁술 C·Lv20이면 전차병 직접. 아처·레인저는 거치지 않음.' });
  Object.assign(row('단테'), { path: ['주술사', '샤먼', '트루바두르'], preparation: '흑마술 B·기마술 D(출격할 때만)로 트루바두르(해금 안 되면 바테스). 파비오와 번갈아 마법 막타.', joinPolicy: '트루바두르가 열려 있으면 트루바두르, 아니면 샤먼으로 레벨업하다 바테스. 같은 기능을 다시 끝까지 키우지 않음.', roleReason: SEL['단테'].reasons['1'] });
  row('울턴드').joinPolicy = unAurora(row('울턴드').joinPolicy);
  W(f, d);
}
// 10: 우선 명단에 울턴드.
const PRIO_OLD = '디트리히·에스메랄다·파비오·미카엘라·우술라·리네·소피아 우선', PRIO_NEW = '디트리히·에스메랄다·파비오·미카엘라·우술라·울턴드·리네·소피아 우선';
for (const f of ['content/data/roster-selection.json', 'content/data/roster-plan.json']) { const s = readFileSync(f, 'utf8'); writeFileSync(f, s.split(PRIO_OLD).join(PRIO_NEW)); }
{
  const f = 'content/data/starter-handoffs.json', d = load(f), r = d.routes.dietrich || fail('handoff dietrich');
  if (!r.core.includes('울턴드')) r.core.splice(r.core.indexOf('우술라') + 1, 0, '울턴드');
  r.bridge = r.bridge.filter(n => n !== '울턴드');
  r.handoff = r.handoff.replace('리네는 실제 백마법 자격일 때만 리브로', '리네는 헤비 아머라 회복하지 않음');
  W(f, d);
  writeFileSync(f, readFileSync(f, 'utf8').split(PRIO_OLD).join(PRIO_NEW));
}

// 2. 원본(react-content) + 할 일(playbook) + 표시(display-parity)
const RC = 'content/source/react-content.json', rc = load(RC), DP = 'content/display-parity.json', dp = load(DP), PB = 'content/data/playbook.json', pb = load(PB), OV = 'content/display-overrides.json', ov = load(OV);
const blocks = () => rc.stages.flatMap(s => s.blocks || []), acts = () => pb.groups.flatMap(g => g.actions);
const blockOf = id => blocks().find(b => typeof b.html === 'string' && b.html.includes(`data-task-id="${id}"`)) || fail('원본 없음 ' + id);
const setAction = (id, parts, pbText) => {
  const [text, html] = build(parts), b = blockOf(id);
  const re = new RegExp(`(<input aria-label=")[^"]*(" [^>]*data-task-id="${id}"[^>]*/><div class="action-label"><span class="action-category">[^<]*</span><span class="action-text">)([^]*?)(</span></div></li>)`);
  if (!re.test(b.html)) fail('줄 모양 ' + id);
  b.html = b.html.replace(re, (m, a, c, _t, e) => a + text + c + html + e);
  (acts().find(a => a.id === id) || fail('할 일 없음 ' + id)).text = pbText || text;
  delete ov.actions[id];
};
const htmlSub = (bid, re, to, done) => { const b = blocks().find(x => x.id === bid) || fail('묶음 ' + bid); if (re.test(b.html)) b.html = b.html.replace(re, to); else if (!b.html.includes(done)) fail('html ' + bid + ' ' + re); };
const note = (gid, a, c) => { const n = (pb.groups.find(x => x.id === gid) || fail(gid)).notes.find(x => x.text === a || x.text === c) || fail('메모 ' + gid); n.text = c; };
const TAIL = '를 1부 12장 주 전투 전까지 준비 · 출격하지 않는 예약 인물도 투기장·여관 훈련 유지';
const skillsLine = (id, name, list) => setAction(id, [`${name}의 `, ...list.flatMap(([k, r, x], i) => [...(i ? [' · '] : []), { s: k, r }, ...(x ? [x] : [])]), TAIL], build([`${name}의 `, ...list.flatMap(([k, r, x], i) => [...(i ? [' · '] : []), { s: k, r }, ...(x ? [x] : [])]), TAIL])[0].replace('1부 12장', '1부12장'));
{
  // 1. di-10: 리네 헤비 아머, 단테 트루바두르.
  setAction('di-10--c1856215b3', [{ s: '창술', r: 'B' }, '·', { s: '중갑술', r: 'D' }, '·', { lv: 35 }, '·', { renown: 8 }, '로 ', { c: '헤비 아머' }, ' 시험을 확인한다.']);
  setAction('di-10--e046878346', ['현재 마법 병종을 유지한다. ', { s: '기마술', r: 'D' }, '·', { s: '흑마술', r: 'B' }, '로 ', { c: '트루바두르' }, '(해금 안 되면 ', { c: '바테스' }, ') 미합격 자격만 준비한다. 기마술 D는 출격할 때만 준비한다.']);
  note('di-10', '가디언 미합격일 때만 상급 증서 1장으로 100% 시험을 본다. 병사·중갑 보병 시험은 생략한다.', '헤비 아머 미합격일 때만 상급 증서 1장으로 100% 시험을 본다. 병사·중갑 보병 시험은 생략한다.');
  htmlSub('di-10', new RegExp(`<ul class="chapter-cautions"><li>${tok('가디언')} 미합격일 때만`, 's'), `<ul class="chapter-cautions"><li>${cls('헤비 아머')} 미합격일 때만`, `<li>${cls('헤비 아머')} 미합격일 때만`);
  // 3. 울턴드 영입 묶음: 본대 영입(대체 글 → 원본).
  { const G = 'recruit-dietrich-gift-box', T = '명성 5·지원 3 뒤 · 울턴드 영입(본대 · 천익병 → 드래군)';
    pb.groups.find(g => g.id === G).title = T; delete ov.groups[G];
    const b = blocks().find(x => x.id === G); b.title = T; b.html = b.html.replace(/<h3>(?:(?!<\/h3>).)*<\/h3>/s, `<h3>${renown(5)}·${sup(3)} 뒤 · 울턴드 영입(본대 · ${cls('천익병')} → ${cls('드래군')})</h3>`);
    setAction(`${G}--conditions`, ['울턴드 ', { sup: 3 }, '·', { renown: 5 }, '를 확인한다. 본대 지원·영입금·시험비는 따로 남긴다. 영입은 필수다(디트리히판 본대). 합류 뒤 ', { s: '비행술', r: 'D' }, '·', { s: '창술', r: 'C' }, ' 훈련 시작.']); }
  // 6·7·8: 기능 줄.
  skillsLine('ready-leda-esmeralda--readiness-skills', '에스메랄다', [['창술', 'B'], ['중갑술', 'C', '(가디언 전직 전)']]);
  skillsLine('ready-dietrich-ursula--readiness-skills', '우술라', [['기마술', 'D', '(전차병 시험 전, 9~12장 기마·비행 훈련)'], ['궁술', 'B']]);
  skillsLine('ready-dietrich-dante--readiness-skills', '단테', [['흑마술', 'B'], ['기마술', 'D', '(출격할 때만)']]);
  setAction('ready-dietrich-ursula--readiness-middle', ['9장 종료 전까지 우술라의 ', { lv: 20 }, '·', { s: '궁술', r: 'C' }, ' 확인 · ', { c: '전차병' }, '은 ', { s: '기마술', r: 'D' }, ' 확보 후(9~12장 기마·비행 훈련) · 이미 중급 이상·', { lv: 20 }, '이면 이 단계 추가 육성 생략 · 늦은 합류의 이미 지난 레벨은 되돌리지 않음']);
  { const id = 'ready-theodora-lilian--20261107-riding-d', b = blockOf(id), a = acts().find(x => x.id === id); b.html = b.html.split('릴리안+라이선더').join('릴리안+단테'); a.text = a.text.split('릴리안+라이선더').join('릴리안+단테'); if (!b.html.includes('릴리안+단테')) fail('릴리안 줄'); }
  // 10: 우선 명단(할 일 메모·원본 글).
  for (const g of pb.groups) for (const n of g.notes || []) n.text = n.text.split(PRIO_OLD).join(PRIO_NEW);
  for (const b of blocks()) b.html = b.html.split(PRIO_OLD).join(PRIO_NEW);
  // 18: 드래군 해금은 세오도라 1부 11장만(카이편은 디트리히보다 뒤).
  for (const b of blocks()) b.html = unAurora(b.html);
}
// 11. 장별 골드: 울턴드 시험비를 기본 항목으로(중급은 10장, 상급은 12장).
{
  const f = 'content/data/chapter-gold.json', d = load(f), D = d.routes.dietrich, stage = rc.stages.find(s => s.id === 'dietrich-plan');
  for (const ch of D) ch.extras = (ch.extras || []).filter(x => !x.label.startsWith('울턴드'));
  const add = (chapter, item) => { const ch = D.find(c => c.chapter === chapter); if (ch.items.some(i => i.label === item.label)) return; const buf = ch.items.findIndex(i => i.kind === 'buffer'); ch.items.splice(buf < 0 ? ch.items.length : buf, 0, item); ch.target += item.amount; };
  const I10 = { label: '울턴드 천익병 중급 시험 증서 1장용', amount: 500, kind: 'due', note: '10장 종료 전 천익병 시험. 이미 합격했거나 증서를 보유하면 제외.', unit: 500, count: 1 };
  const I12 = { label: '울턴드 드래군 상급 시험 증서 1장용', amount: 3000, kind: 'due', note: '창술 B·비행술 C·Lv35와 드래군 해금 뒤 1부 안에 시험. 이미 합격했거나 증서를 보유하면 제외.', unit: 3000, count: 1 };
  add(10, I10); add(12, I12);
  for (const ch of D) if (ch.items.reduce((s, i) => s + i.amount, 0) !== ch.target) fail('골드 합 ' + ch.chapter);
  W(f, d);
  for (const c of ['07', '08', '09', '10', '11']) { const b = stage.blocks.find(x => x.id === `gold-dietrich-${c}`); b.html = b.html.replace(/<li><span class="inline-person">(?:(?!<\/li>).)*?<span>울턴드<\/span><\/span> 천익병 중급·드래군 상급 시험비(?:(?!<\/li>).)*?<\/li>/s, ''); if (b.html.includes('천익병 중급·드래군 상급 시험비')) fail('골드 추가 줄 ' + c); }
  const person = '<span class="inline-person"><img alt="" height="26" loading="lazy" src="assets/portraits/c10.webp" width="22"/><span>울턴드</span></span>';
  const row = (who, cl, tier, amt, noteHtml) => `<tr><td><span class="gold-kind">이번 장</span><span class="gold-purpose">${who} ${cls(cl)} ${tier} 시험 증서 1장용</span><small class="gold-item-note">${noteHtml}</small></td><td>${money(amt)}</td></tr>`;
  const put = (c, html, chapter) => { const b = stage.blocks.find(x => x.id === `gold-dietrich-${c}`); if (b.html.includes(`${cls(html.cl)} ${html.tier} 시험 증서 1장용`)) return;
    const ch = D.find(x => x.chapter === chapter);
    b.html = b.html.replace(/(<p class="gold-target">지출 전 권장 최소 )<span class="number-token money-token">[^<]*<\/span>/, `$1${money(ch.target)}`).replace(/<tr><td><span class="gold-kind">추천 여유금<\/span>/, row(person, html.cl, html.tier, html.amt, html.note) + '<tr><td><span class="gold-kind">추천 여유금</span>'); if (!b.html.includes(`${cls(html.cl)} ${html.tier} 시험 증서 1장용`)) fail('골드 표 ' + c); };
  put('10', { cl: '천익병', tier: '중급', amt: 500, note: '10장 종료 전 천익병 시험. 이미 합격했거나 증서를 보유하면 제외.' }, 10);
  put('12', { cl: '드래군', tier: '상급', amt: 3000, note: `${skill('창술', 'B')}·${skill('비행술', 'C')}·${lv(35)}와 드래군 해금 뒤 1부 안에 시험. 이미 합격했거나 증서를 보유하면 제외.` }, 12);
}
// 8·12·13. 주간 훈련 짝(자료 + 할 일 표).
{
  const f = 'content/data/weekly-training.json', d = load(f), C = d.chapters, CHANGED = new Set();
  const set = (keys, type, pair) => { for (const k of keys) { CHANGED.add(`${k}|${type}`); const e = (C[k] || fail(k)).find(x => x.type === type) || fail(k + type); const out = e.pair.filter(n => !pair.includes(n)); e.alternates = [...new Set([...out, ...e.alternates])].filter(n => !pair.includes(n)).slice(0, 3); e.pair = [...pair]; } };
  const Rg = (route, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${route}:${a + i}`);
  set(['dietrich:9'], '기마·비행', ['우술라', '울턴드']);
  set(Rg('dietrich', 10, 12), '기마·비행', ['우술라', '파비오']);
  for (const k of Rg('dietrich', 9, 12)) { const e = C[k].find(x => x.type === '기마·비행'); e.alternates = ['울턴드', '단테', '이오', '파비오'].filter(n => !e.pair.includes(n)).slice(0, 3); }
  set(Rg('theodora', 5, 6), '보병', ['릴리안']);
  set(['theodora:5'], '전투병', ['토비아스']);
  set(Rg('theodora', 8, 12), '중갑병', ['세오도라']);
  set(Rg('leda', 5, 6), '중갑병', []);
  set(Rg('leda', 7, 12), '중갑병', ['에스메랄다']);
  set(Rg('leda', 5, 8), '기마·비행', ['카타냐']);
  set(Rg('dietrich', 5, 12), '보병', ['디트리히']);
  set(['dietrich:5'], '중갑병', []);
  set(Rg('dietrich', 6, 8), '중갑병', ['울턴드']);
  set(Rg('dietrich', 9, 12), '중갑병', ['리네']);
  set(Rg('dietrich', 5, 8), '전투병', ['디트리히']);
  set(Rg('dietrich', 5, 7), '마법병', ['파비오']);
  set(Rg('cai', 5, 12), '전투병', ['녹투라']);
  W(f, d);
  const faces = new Map(); for (const st of rc.stages) for (const b of st.blocks) for (const x of b.html.matchAll(/<span class="training-person">(<img [^>]*\/>)<b>([^<]+)<\/b>/g)) faces.set(x[2], x[1]);
  let withImg = false, own = new Map(), rows = 0;
  const person = n => own.get(n) || `<span class="training-person">${withImg ? faces.get(n) || fail('얼굴 ' + n) : ''}<b>${n}</b></span>`;
  for (const route of ['theodora', 'leda', 'dietrich', 'cai']) for (const b of rc.stages.find(s => s.id === `${route}-plan`).blocks) {
    const ch = (b.title || '').match(/^(\d+)장/)?.[1]; if (!ch || !b.html.includes('training-pair')) continue;
    const entries = C[`${route}:${ch}`]; if (!entries) continue;
    b.html = b.html.replace(/<tr><th><span class="readiness-badge training">([^<]+)<\/span>(?:(?!<\/tr>).)*<\/tr>/gs, tr => {
      const type = tr.match(/readiness-badge training">([^<]+)</)[1], e = entries.find(x => x.type === type); if (!e || !CHANGED.has(`${route}:${ch}|${type}`)) return tr;
      rows++;
      own = new Map([...tr.matchAll(/<span class="training-person">(?:<img [^>]*\/>)?<b>([^<]+)<\/b><\/span>/g)].map(x => [x[1], x[0]]));
      const spans = [...own.values()]; withImg = spans.length ? spans.filter(x => x.includes('<img')).length * 2 > spans.length : true;
      return tr.replace(/<div class="training-pair">(?:(?!<\/div>).)*<\/div>/s, `<div class="training-pair">${e.pair.map(person).join('')}</div>`)
        .replace(/(<div class="training-alternates"><b>[^<]*<\/b>)(?:(?!<\/div>).)*<\/div>/s, (m, head) => `${head}${e.alternates.map(person).join('')}</div>`);
    });
  }
  if (rows < 40) fail('훈련 표 줄 ' + rows);
  for (const b of blocks()) b.html = b.html.split('이번 부의 실제 주력/2부 예약 중 목표 미달자+해당 기능이 높은 스승 · 목표 등급이면 다음 후보 · 같은 레벨 맞추기용 반복 없음').join(d.chapters['dietrich:5'][0].purpose)
    .split('기능 높은 스승이 없으면 두 미달 인물을 함께 훈련').join('그 종류 기능의 목표가 있는 미달자만 1~2명 앉히고, 없으면 비움');
}
// 15. 디트리히 재진행판 인물 카드(원본): 부별 목표·경로 이유·육성 준비·기능 목표로 다시 쓴다.
const CHANGED_PEOPLE = new Set();
{
  const pgD = pg.routes.dietrich, cpr = JSON.parse(readFileSync('content/data/class-path-reasons.json', 'utf8')), cprD = cpr.routes.dietrich, P = cpr.profiles, urD = ur.routes.dietrich, tpD = tp.routes.dietrich;
  const W2 = { sword: '검술', spear: '창술', axe: '도끼술', bow: '궁술', gauntlet: '격투술', black_magic: '흑마술', white_magic: '백마술' }, M2 = { infantry: '보병술', armor: '중갑술', riding: '기마술', flying: '비행술' };
  const CAPL = { 검술: '검 사용 가능', 창술: '창 사용 가능', 도끼술: '도끼 사용 가능', 궁술: '활 사용 가능', 격투술: '격투 사용 가능', 흑마술: '흑마술 사용 가능', 백마술: '백마술 사용 가능', 보병술: '보병 특성', 중갑술: '중갑 특성', 기마술: '기마 특성', 비행술: '비행 특성' };
  const byKo = Object.fromEntries(Object.values(yc).map(c => [c.ko, c]));
  const caps = k => { const c = byKo[k] || fail('yc ' + k); return [...c.weapons.map(w => W2[w]), ...c.moves.map(m => M2[m])].filter(Boolean).map(s => `<img alt="${CAPL[s]}" class="class-capability-icon" data-capability="${s}" height="14" loading="lazy" src="assets/skills/${SK[s]}.webp" title="${CAPL[s]}" width="14"/>`).join(''); };
  const btn = k => `<button aria-haspopup="dialog" aria-label="${k} 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/${slugOf[k]}.html" type="button">${k}</button>`;
  const req = k => { const c = cd[k], parts = []; if (/^\d/.test(c.recommendedLevel)) parts.push(`권장 ${lv(c.recommendedLevel)}`); if (/^\d/.test(c.renown)) parts.push(renown(c.renown)); if (c.required && c.required !== '–') parts.push(c.required.split(', ').map(toks).join(' · ')); if (c.choice && c.choice !== '–') parts.push(`중 1 ${c.choice.split(' / ').map(toks).join(' / ')}`); return parts.join(' · '); };
  const unlockOf = (n, k) => k === '드래군' ? '세오도라 1부 11장 군비증강 전부 달성 · 뒤 루트로 이월' : (cd[k].unlock && cd[k].unlock !== '–' ? cd[k].unlock.replace(/^·\s*/, '').replace(/\s*·\s*/g, ' · ') : '');
  const gp = g => Object.entries(g || {}).map(([k, v]) => `${k}${v >= 0 ? '+' : ''}${v}`).join('<br/>');
  const cmpRow = s => { const pr = P[s.class] || {}, m = s.masterRewards?.[0]; const t = m ? `${m.name}: ${m.effect}` : ''; return `<tr data-compare-class="${s.class}"><th scope="row">${btn(s.class)}</th><td>${gp(s.growthPoints)}</td><td class="class-move">${s.movement}</td><td aria-label="${t}" title="${t}">${pr.masterSummary || ''}</td></tr>`; };
  const stepHtml = (n, s) => { const u = unlockOf(n, s.class); return `<section class="class-route-step class-path-step" data-reason-class="${s.class}"><span class="class-step class-with-capabilities" data-class="${s.class}"><img alt="" aria-hidden="true" height="38" loading="lazy" src="assets/classes/${slugOf[s.class]}.webp" width="38"/><span class="class-label">${btn(s.class)}<small class="tier-badge">${cd[s.class].tier}</small></span><span aria-label="사용 무기와 병과 특성" class="class-capabilities" role="group">${caps(s.class)}</span></span><div class="class-path-summary"><span class="class-path-status" title="${s.label}">${s.label}</span><p class="class-path-reason">${s.compact?.reason || s.reason.replace(/\.$/, '')}</p>${req(s.class) ? `<p class="class-path-requirements">${req(s.class)}</p>` : ''}${u ? `<p class="class-path-unlock">해금: ${u}</p>` : ''}</div></section>`; };
  const head = '<table class="class-path-comparison"><caption class="sr-only">병과별 성장·이동·마스터 비교</caption><colgroup><col class="compare-name"/><col class="compare-growth"/><col class="compare-move"/><col class="compare-master"/></colgroup><thead><tr><th scope="col">병과</th><th scope="col">주요 성장<br/>%p</th><th scope="col">이동</th><th scope="col">마스터 <small>· 선택</small></th></tr></thead><tbody>';
  const phasePath = (n, ph) => { const steps = cprD[n][ph].steps; return `<div data-goal-phase="${ph}"><b class="phase-label">${ph}부</b><div class="phase-classes class-path-reasons" data-path-person="${n}" data-path-phase="${ph}" data-path-route="dietrich">${head}${steps.map(cmpRow).join('')}</tbody></table>${steps.map(s => stepHtml(n, s)).join('')}</div>`; };
  const tphase = (n, ph) => `<div class="training-phase" data-goal-phase="${ph}"><ol class="training-goals">${[...tpD[n][ph].goals].sort((a, b) => (a.priority ?? 9) - (b.priority ?? 9)).map((g, i) => `<li class="training-goal"><div class="training-goal-heading"><b class="training-order">${i + 1}순위</b>${skill(g.skill, g.target.replace(/.*→\s*/, ''))}<span class="training-kind" data-kind="${g.kind}">${g.kind}</span></div><p class="training-when">${g.when}</p><p class="training-reason">${g.why}</p></li>`).join('')}</ol>${tpD[n][ph].note ? `<p class="training-note">${tpD[n][ph].note}</p>` : ''}</div>`;
  const sub = (h, name, inner, label) => { const re = new RegExp(`<tr( data-goal-phase="\\d")?><th scope="row">${name}</th><td>[^]*?</td></tr>`); if (!re.test(h)) fail(`${label} 카드 줄 ${name}`); return h.replace(re, (m, a) => `<tr${a || ''}><th scope="row">${name}</th><td>${inner}</td></tr>`); };
  for (const [n, slug] of Object.entries(REPLAY)) {
    const p = rc.people.find(x => x.id === `person-dietrich-${slug}`) || fail('카드 ' + n), u = urD[n], s = SEL[n]; let h = p.html;
    const note1 = ph => s.roles[ph] === '선택' ? '<p class="selection-note">직접 쓰기로 골랐을 때만 아래 육성 목표를 준비합니다.</p>' : '';
    h = sub(h, '선정 이유', ['1', '2', '3'].map(ph => `<div data-goal-phase="${ph}">${s.reasons[ph]}${ph !== '3' ? note1(ph) : ''}</div>`).join(''), n);
    const badge = h.match(/<th scope="row">육성판 목적<\/th><td>(<span class="readiness-badge [^"]+">[^<]*<\/span>)/)?.[1] || fail('배지 ' + n);
    h = sub(h, '육성판 목적', badge + u.merge, n);
    h = sub(h, '1부 준비 마감', `<div data-goal-phase="1"><span class="readiness-badge deadline">${u.middleBy}</span><ul class="goal-lines"><li>${lv(20)} · ${cls(u.middleClass)}</li><li>중급 시험: ${toks(u.middleExam)}</li><li>${toks(u.part1Skills)} · 1부 12장 주 전투 전</li></ul></div>`, n);
    const p3 = h.match(/<th scope="row">레벨업 병과<\/th><td>[^]*?(<div data-goal-phase="3">[^]*?<\/div>)<\/td><\/tr>/)?.[1] || fail('레벨업 3부 ' + n);
    h = sub(h, '레벨업 병과', `<div data-goal-phase="1">${cls(u.middleClass)} · ${lv(20)}부터${u.middleClass !== u.growthClass ? `, 상급 합격 뒤 ${cls(u.growthClass)}` : ''}</div><div data-goal-phase="2">${cls(pgD[n]['2'].classes.at(-1))}</div>${p3}`, n);
    h = sub(h, '실전 병과', `<div data-goal-phase="2">${cls(u.battleClass)}</div>`, n);
    h = sub(h, '융합 역할', pgD[n].fusion, n);
    { const a = h.indexOf('<tr><th scope="row">병과 경로</th><td>') + '<tr><th scope="row">병과 경로</th><td>'.length, b = h.indexOf('<p class="goal-next">', a); if (b < 0) fail('경로 ' + n); h = h.slice(0, a) + phasePath(n, '1') + '</div>' + phasePath(n, '2') + h.slice(b); }
    { const a = h.indexOf('<tr><th scope="row">준비·실행 순서</th><td>'), b = h.indexOf('<div data-goal-phase="3"><ul class="goal-lines">', a); if (b < 0) fail('순서 ' + n);
      const li1 = [pgD[n]['1'].text, ...(pgD[n]['1'].pathNotes || [])].map(t => `<li>${toks(t)}</li>`).join(''), li2 = `<li>${toks(pgD[n]['2'].text)}</li>`;
      h = h.slice(0, a) + `<tr><th scope="row">준비·실행 순서</th><td><div data-goal-phase="1"><ul class="goal-lines">${li1}</ul></div><div data-goal-phase="2"><ul class="goal-lines">${li2}</ul></div>` + h.slice(b); }
    { const a = h.indexOf('<tr><th scope="row">기능 우선순위</th><td>') + '<tr><th scope="row">기능 우선순위</th><td>'.length, b = h.indexOf('<div class="training-phase" data-goal-phase="3">', a); if (b < 0) fail('기능 ' + n); h = h.slice(0, a) + tphase(n, '1') + tphase(n, '2') + h.slice(b); }
    h = unAurora(h);
    if (h !== p.html) { p.html = h; CHANGED_PEOPLE.add(p.id); }
  }
  for (const id of CHANGED_PEOPLE) { const p = rc.people.find(x => x.id === id), q = dp.people.find(x => x.id === id) || fail('표시 카드 ' + id); q.tree = semantic(p.html); q.roles = clone(p.roles); }
}
// 4·10·19. 팀 화면: 디트리히 재진행판의 역할 글은 편성 이유와, 목표 글은 부별 목표와 같게. 우선 명단에 울턴드.
{
  let h = rc.teamSections.routes;
  const [pa, pb2] = (() => { const a = h.indexOf('id="panel-dietrich"'); return [a, h.indexOf('id="panel-', a + 10)]; })();
  let seg = h.slice(pa, pb2);
  seg = seg.replace(/<div class="phase-content" data-content-phase="([12])"[^]*?<\/ul><\/section>/g, (part, ph) => part.split(/(?=<li class="unit)/).map(li => {
    const n = li.match(/<div class="name-line"><b>([^<]+)<\/b>/)?.[1]; if (!REPLAY[n]) return li;
    return li.replace(/<p class="unit-role">[^<]*<\/p>/, `<p class="unit-role">${SEL[n].reasons[ph]}</p>`).replace(/<p>(?:(?!<\/p>).)*<\/p><\/div><\/li>/s, `<p>${pg.routes.dietrich[n][ph].text}</p></div></li>`);
  }).join(''));
  const face = (img, n) => `<span class="reading-person"><img alt="" height="33" loading="lazy" src="assets/portraits/${img}.webp" width="28"/><b>${n}</b></span>`;
  if (!seg.includes(`${face('c26', '우술라')}·${face('c10', '울턴드')}`)) { if (!seg.includes(`${face('c26', '우술라')}·${face('c30', '리네')}`)) fail('팀 우선 명단'); seg = seg.replace(`${face('c26', '우술라')}·${face('c30', '리네')}`, `${face('c26', '우술라')}·${face('c10', '울턴드')}·${face('c30', '리네')}`); }
  h = h.slice(0, pa) + seg + h.slice(pb2);
  rc.teamSections.routes = h; dp.teamSections.routes.tree = semantic(h);
  const $ = cheerio(h, null, false), panel = $('#panel-dietrich');
  dp.routeTeams.dietrich = { intro: { tree: semantic(panel.find('.route-intro').html() || '') }, parts: Object.fromEntries(['1', '2', '3'].map(part => [part, { tree: semantic(panel.find(`[data-content-phase="${part}"]`).html() || '') }])) };
}
W(RC, rc); W(DP, dp); W(PB, pb); W(OV, ov);
console.log('32차 검토 반영 완료 · 다시 만든 인물 카드:', [...CHANGED_PEOPLE].join(', ') || '없음');
