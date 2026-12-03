// 2026-12-01 지원 대화용 영입 루트 이동(한 번만 실행, 다시 돌려도 안전).
// 자코네: 세오도라 6장 → 디트리히 9장(명성7·지원3, 게이츠·시몬·하르빈 대화 상대가 모두 디트리히).
// 마지데: 카이 7장 → 세오도라 11장(명성8·지원3, 나타–마지데 C. 카이에는 대화 상대 없음).
// 근거·계획: docs/recruit-tabs-plan-20261201.md. 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → node scripts/verify.mjs
// 체크 ID: 옛 묶음은 retiredGroups로 옮기고 ID는 check-ids.json에 남긴다(체크 기록 보존). 새 묶음은 새 ID다(이름을 바꾸는 이동 장치는 없다).
import { readFileSync, writeFileSync } from 'node:fs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
const save = (p, v) => { const pretty = /^[{[]\r?\n/.test(raw[p]); let s = pretty ? JSON.stringify(v, null, 2) : JSON.stringify(v); if (raw[p].includes('\r\n')) s = s.replace(/\n/g, '\r\n'); s += raw[p].endsWith('\r\n') ? '\r\n' : raw[p].endsWith('\n') ? '\n' : ''; if (s !== raw[p]) { writeFileSync(p, s); log.push('저장 ' + p); } };
const fail = m => { throw new Error(m); };
const log = [];
const PB = 'content/data/playbook.json', RC = 'content/source/react-content.json', CK = 'content/check-ids.json', AL = 'content/action-links.json', OV = 'content/display-overrides.json', DP = 'content/display-parity.json';
const pb = load(PB), rc = load(RC), ck = load(CK), al = load(AL), ov = load(OV), dp = load(DP);
const people = JSON.parse(readFileSync('content/data/people-display.json', 'utf8'));
const stageOf = id => rc.stages.find(s => s.id === id) || fail('no stage ' + id);
const block = (stage, id) => stageOf(stage).blocks.find(b => b.id === id);
const group = id => pb.groups.find(g => g.id === id);
const reason = '2026-12-01 지원 대화용 영입 루트 이동(자코네 디트리히·마지데 세오도라)으로 제외. 체크 이력은 보존.';
const span = name => `<span class="task-person"><img alt="${name} 초상화" height="66" loading="lazy" src="${people[name].portrait}" width="56"/><b>${name}</b></span>`;
const spanRe = name => new RegExp(`<span class="task-person"><img[^>]*alt="${name} 초상화"[^>]*/><b>${name}</b></span>`);
const groupOrderAt = (stage, id) => { const order = stageOf(stage).blocks.map(b => b.id); for (let k = order.indexOf(id) - 1; k >= 0; k--) { const gi = pb.groups.findIndex(g => g.id === order[k]); if (gi >= 0) return gi + 1; } return pb.groups.findIndex(g => g.stage === stage); };

// ── 1. 새 묶음(옛 묶음의 마크업을 그대로 복제해 글자만 바꾼다) ──
const moves = [
  { name: '자코네', oldStage: 'theodora-plan', oldId: 'recruit-all-theodora-zarcone-20261112', stage: 'dietrich-plan', route: 'dietrich', id: 'recruit-all-dietrich-zarcone-20261201', after: 'recruit-all-dietrich-simon-20261112',
    lordFrom: '세오도라', lordTo: '디트리히', chFrom: 6, chTo: 9, fameFrom: 4, fameTo: 7, supFrom: 1, supTo: 3,
    talk: '같은 루트에서 볼 대화: 게이츠–자코네(2부부터), 시몬–자코네, 하르빈–자코네. 세 쌍 모두 3부에서도 열린다.' },
  { name: '마지데', oldStage: 'cai-plan', oldId: 'recruit-all-cai-majide-20261112', stage: 'theodora-plan', route: 'theodora', id: 'recruit-all-theodora-majide-20261201', after: 'recruit-all-theodora-jasmine-20261112',
    lordFrom: '카이', lordTo: '세오도라', chFrom: 7, chTo: 11, fameFrom: 5, fameTo: 8, supFrom: 2, supTo: 3,
    talk: '같은 루트에서 볼 대화: 나타–마지데(3부에서도 열린다). 오르헬–마지데는 3부에서만 열린다.' },
];
const oldTalk = '같은 루트에서 볼 대화: .';
for (const m of moves) {
  const live = group(m.oldId), retired = pb.retiredGroups.find(g => g.id === m.oldId);
  const src = live || retired || fail('옛 묶음 없음 ' + m.oldId);
  const srcBlock = block(m.oldStage, m.oldId);
  if (!group(m.id)) {
    if (!srcBlock) fail('옛 블록 없음 ' + m.oldId);
    const swapText = t => t.replaceAll(m.oldId, m.id).replace(`${m.lordFrom}와 `, `${m.lordTo}와 `)
      .replace(`${m.chFrom}장 무렵`, `${m.chTo}장 무렵`)
      .replace(`명성${m.fameFrom}`, `명성${m.fameTo}`).replace(`지원${m.supFrom}`, `지원${m.supTo}`)
      .replace(`명성 ${m.fameFrom}`, `명성 ${m.fameTo}`).replace(`지원 ${m.supFrom}`, `지원 ${m.supTo}`);
    let html = srcBlock.html.replaceAll(m.oldId, m.id).replace(`data-guide-route="${src.route}"`, `data-guide-route="${m.route}"`)
      .replace(`<h3>${m.chFrom}장 무렵 · `, `<h3>${m.chTo}장 무렵 · `)
      .replaceAll(`${m.lordFrom}와 `, `${m.lordTo}와 `)
      .replaceAll(`명성 ${m.fameFrom}<`, `명성 ${m.fameTo}<`).replaceAll(`지원 ${m.supFrom}<`, `지원 ${m.supTo}<`)
      .replaceAll(`지원 ${m.supFrom}·명성 ${m.fameFrom}을`, `지원 ${m.supTo}·명성 ${m.fameTo}을`)
      .replace(`<li>${oldTalk}</li>`, `<li>${m.talk}</li>`);
    if (html.includes(m.oldId) || html.includes(`${m.lordFrom}와 `) || !html.includes(m.talk)) fail('복제 실패 ' + m.id);
    const s = stageOf(m.stage), at = s.blocks.findIndex(b => b.id === m.after); if (at < 0) fail('anchor ' + m.after);
    const title = swapText(src.title);
    s.blocks.splice(at + 1, 0, { ...srcBlock, id: m.id, title: srcBlock.title.replace(`${m.chFrom}장 무렵`, `${m.chTo}장 무렵`).replace(`명성 ${m.fameFrom}`, `명성 ${m.fameTo}`).replace(`지원 ${m.supFrom}`, `지원 ${m.supTo}`), html });
    const g = { ...JSON.parse(JSON.stringify(src)), id: m.id, stage: m.stage, title, route: m.route, earliestChapter: m.chTo, requiredRenown: m.fameTo };
    delete g.retiredReason;
    g.actions = g.actions.map(a => ({ ...a, id: a.id.replace(m.oldId, m.id), text: swapText(a.text), inheritLegacy: false }));
    g.notes = g.notes.map(n => n.text === oldTalk ? { ...n, text: m.talk } : n);
    pb.groups.splice(groupOrderAt(m.stage, m.id), 0, g);
    for (const x of [m.id, ...g.actions.map(a => a.id)]) { if (!ck.includes(x)) ck.push(x); if (!rc.allTaskIds.includes(x)) rc.allTaskIds.push(x); al[x] = `/${m.route}/1/#${x}`; }
    log.push('새 묶음 ' + m.id);
  }
  // 옛 묶음 은퇴(ID는 check-ids에 남김)
  if (live) {
    pb.groups.splice(pb.groups.indexOf(live), 1); pb.retiredGroups.push({ ...live, retiredReason: reason });
    const s = stageOf(m.oldStage), bi = s.blocks.findIndex(b => b.id === m.oldId); if (bi >= 0) s.blocks.splice(bi, 1);
    delete al[m.oldId]; for (const a of live.actions) { delete al[a.id]; delete ov.actions[a.id]; } delete ov.groups[m.oldId];
    log.push('은퇴 묶음 ' + m.oldId);
  }
}

// ── 2. 루트별 명단(recruit-all-plan routeRoster·final-roster recruitByRoute) ──
const RP = 'content/data/recruit-all-plan.json', FR = 'content/data/final-roster.json';
const plan = load(RP), fr = load(FR);
const rr = plan.pairCoverage.routeRoster;
const without = (l, n) => l.filter(x => x !== n);
const insertAfter = (l, n, anchor) => { if (l.includes(n)) return l; const i = anchor ? l.indexOf(anchor) : -1; const c = [...l]; if (i < 0) c.push(n); else c.splice(i + 1, 0, n); return c; };
rr.theodora = insertAfter(without(rr.theodora, '자코네'), '마지데', null);
rr.dietrich = insertAfter(rr.dietrich, '자코네', '시몬');
rr.cai = without(rr.cai, '마지데');
for (const r of Object.keys(rr)) fr.recruitByRoute[r] = [...rr[r]];
const asg = n => plan.assignments.find(a => a.name === n) || fail('배정 없음 ' + n);
Object.assign(asg('자코네'), { route: 'dietrich', fame: 7, sup: 3, reason: '대화 상대 게이츠·시몬·하르빈이 모두 디트리히에 있어 한 루트에서 세 대화를 다 볼 수 있다(세오도라는 하르빈뿐). 세 쌍 모두 3부에서도 열린다. 2026-12-01 사용자 결정: 지원 대화용 영입은 대화 상대가 가장 많이 모이는 루트 한 곳(조건은 세오도라 4/1이 더 쉽다).' });
Object.assign(asg('마지데'), { route: 'theodora', fame: 8, sup: 3, reason: '카이에는 대화 상대가 없다. 세오도라에서 나타–마지데 C를 볼 수 있다(오르헬–마지데는 3부만). 2026-12-01 사용자 결정: 지원 대화용 영입은 대화 상대가 가장 많이 모이는 루트 한 곳(조건은 카이 5/2가 더 쉽다).' });
save(RP, plan); save(FR, fr);

// ── 3. 1부 종료 전 명단 묶음(사람 줄·확인 글) ──
for (const r of ['theodora', 'dietrich', 'cai']) {
  const id = `team-${r}-recruit-audit`, g = group(id) || fail(id), b = block(r + '-plan', id) || fail('block ' + id);
  const list = rr[r];
  // 사람 줄: 명단 순서대로 다시 만든다(이미 있는 span은 그대로 쓴다).
  const m = b.html.match(/<div class="task-people">(.*?)<\/div>/s) || fail('task-people ' + id);
  const have = new Map([...m[1].matchAll(/<span class="task-person">.*?<\/span>/gs)].map(x => [x[0].match(/<b>([^<]+)<\/b>/)[1], x[0]]));
  const order = g.people.filter(n => list.includes(n));
  for (const n of list) if (!order.includes(n)) { const i = n === '자코네' ? order.indexOf('시몬') + 1 : order.length; order.splice(i > 0 ? i : order.length, 0, n); }
  g.people = order;
  b.html = b.html.replace(m[0], `<div class="task-people">${order.map(n => have.get(n) || span(n)).join('')}</div>`);
  const aid = id + '--1', t = ov.actions[aid] || fail('ov ' + aid);
  ov.actions[aid] = t.replace(/실제 합류 확인\(\d+명\): [^ ]+ · /, `실제 합류 확인(${list.length}명): ${list.join('·')} · `);
}
log.push(`명단 세오도라 ${rr.theodora.length}·레다 ${rr.leda.length}·디트리히 ${rr.dietrich.length}·카이 ${rr.cai.length}`);

// ── 4. 3부 기준판 묶음: 카이에서만 영입한 동료에서 마지데를 뺀다 ──
{ const from = '카이 루트에서만 영입한 페페·마지데는 카이판뿐이다.', to = '카이 루트에서만 영입한 페페는 카이판뿐이다.';
  const a = pb.groups.flatMap(g => g.actions).find(a => a.id === 'p3-import-base-safety--cai-list') || fail('cai-list');
  a.text = a.text.replace(from, to); const b = block('part3-plan', 'p3-import-base-safety'); b.html = b.html.replaceAll(from, to);
  if (ov.actions[a.id]) ov.actions[a.id] = ov.actions[a.id].replace(from, to); }

// ── 5. 골드: 자코네 10G를 세오도라 6장 → 디트리히 9장(해당할 때만 추가) ──
{ const CG = 'content/data/chapter-gold.json', cg = load(CG);
  const t6 = cg.routes.theodora.find(c => c.chapter === 6), d9 = cg.routes.dietrich.find(c => c.chapter === 9);
  const i = t6.extras.findIndex(e => e.label.startsWith('자코네 영입금'));
  if (i >= 0) { const [e] = t6.extras.splice(i, 1); if (!d9.extras.some(x => x.label.startsWith('자코네 영입금'))) d9.extras.push(e); }
  save(CG, cg);
  const liRe = /<li><span class="inline-person"><img[^>]*src="assets\/portraits\/c52\.webp"[^>]*\/><span>자코네<\/span><\/span> 영입금.*?<\/li>/s;
  const bt = block('theodora-plan', 'gold-theodora-06'), bd = block('dietrich-plan', 'gold-dietrich-09');
  const hit = bt.html.match(liRe);
  if (hit) { bt.html = bt.html.replace(hit[0], ''); if (!liRe.test(bd.html)) { const end = bd.html.indexOf('</ul>', bd.html.indexOf('<ul class="gold-extras">')); if (end < 0) fail('gold extras'); bd.html = bd.html.slice(0, end) + hit[0] + bd.html.slice(end); } log.push('골드 자코네 → 디트리히 9장'); }
  // 대조 자료(display-parity)의 골드 나무도 같게 옮긴다.
  const text = n => typeof n === 'string' ? n : (n.children || []).map(text).join('');
  const pblock = (st, id) => dp.stages.find(s => s.id === st)?.blocks.find(b => b.id === id);
  const findUl = (nodes, test) => { for (const n of nodes) { if (typeof n !== 'object') continue; if (n.tag === 'ul' && n.children.some(c => typeof c === 'object' && c.tag === 'li' && test(c))) return n; const r = findUl(n.children || [], test); if (r) return r; } return null; };
  const pt = pblock('theodora-plan', 'gold-theodora-06'), pd = pblock('dietrich-plan', 'gold-dietrich-09');
  if (pt && pd) { const isZ = li => text(li).includes('자코네') && text(li).includes('영입금'); const ul = findUl(pt.tree, isZ);
    if (ul) { const li = ul.children.find(c => typeof c === 'object' && isZ(c)); ul.children.splice(ul.children.indexOf(li), 1); const ud = findUl(pd.tree, c => text(c).includes('시몬') && text(c).includes('영입금')) || fail('parity 디트리히 9장'); if (!ud.children.some(c => typeof c === 'object' && isZ(c))) ud.children.push(li); log.push('대조 자료 골드 이동'); } } }

// ── 6. 영입만 카드(인물 화면) ──
{ const P = 'content/data/recruit-only-cards.json', j = load(P), cards = j.cards;
  const place = (card, anchorRoute, anchorName) => { const cur = cards.findIndex(c => c.name === card.name && c.route === card.route); if (cur >= 0) cards.splice(cur, 1); const a = cards.findIndex(c => c.route === anchorRoute && c.name === anchorName); cards.splice(a >= 0 ? a + 1 : cards.length, 0, card); };
  for (const [n, from, card, ar, an] of [
    ['자코네', 'theodora', { route: 'dietrich', name: '자코네', chapter: '9장', pairs: [], pairs3: ['게이츠–자코네', '시몬–자코네', '하르빈–자코네'] }, 'dietrich', '시몬'],
    ['마지데', 'cai', { route: 'theodora', name: '마지데', chapter: '11장', pairs: [], pairs3: ['나타–마지데', '오르헬–마지데'] }, 'theodora', '자스민'],
  ]) { const i = cards.findIndex(c => c.name === n && c.route === from); if (i >= 0) cards.splice(i, 1); place(card, ar, an); }
  save(P, j); }

// ── 7. 루트 편성안(roster-plan collectOnly) ──
{ const P = 'content/data/roster-plan.json', rp = load(P);
  const byId = id => rp.find(r => r.id === id) || fail('roster-plan ' + id);
  const ids = { theodora: rp[0].id, dietrich: rp[2].id, cai: rp[3].id };
  const T = byId(ids.theodora), D = byId(ids.dietrich), C = byId(ids.cai);
  const z = T.collectOnly.find(c => c.name === '자코네') || D.collectOnly.find(c => c.name === '자코네');
  const mj = C.collectOnly.find(c => c.name === '마지데') || T.collectOnly.find(c => c.name === '마지데');
  T.collectOnly = T.collectOnly.filter(c => c.name !== '자코네' && c.name !== '마지데');
  C.collectOnly = C.collectOnly.filter(c => c.name !== '마지데');
  D.collectOnly = D.collectOnly.filter(c => c.name !== '자코네');
  const zz = { ...z, recruitment: '9장 무렵 · 명성7 · 지원3 · 교섭에서 「거절」을 반복해 10G까지 낮춘 뒤 지급', purpose: '지원 대화 · 게이츠–자코네, 시몬–자코네, 하르빈–자코네' };
  const mm = { ...mj, recruitment: '11장 무렵 · 명성8 · 지원3 · 스카우트 3번: 「필요하다」 → 「필요하다」 → 「진심으로 필요하다」', purpose: '지원 대화 · 나타–마지데' };
  D.collectOnly.splice(D.collectOnly.findIndex(c => c.name === '시몬') + 1, 0, zz);
  T.collectOnly.splice(T.collectOnly.findIndex(c => c.name === '자스민') + 1, 0, mm);
  save(P, rp); }

save(PB, pb); save(RC, rc); save(CK, ck); save(AL, al); save(OV, ov); save(DP, dp);

// ── 8. 문서(현재 계획 문서만. 옛 검토 기록은 그대로) ──
const editMd = (p, fn) => { const s = readFileSync(p, 'utf8'), crlf = s.includes('\r\n'); let t = fn(s.replace(/\r\n/g, '\n')); if (crlf) t = t.replace(/\n/g, '\r\n'); if (t !== s) { writeFileSync(p, t); log.push('문서 ' + p); } };
editMd('content/notes/support-pairs-by-route.md', s => {
  const addT = '세오도라에서 지원 대화를 보려고 영입하는 인물(2026-12-01): 마지데(대화 상대 나타. 3부에서도 열린다).';
  const addD = '디트리히에서 지원 대화를 보려고 영입하는 인물(2026-12-01): 자코네(대화 상대 게이츠(2부부터)·시몬·하르빈. 셋 모두 3부에서도 열린다).';
  if (!s.includes(addT)) s = s.replace(/(세오도라에 대화 때문에 더 영입하는 인물: [^\n]*\n)/, `$1${addT}\n`);
  if (!s.includes(addD)) s = s.replace(/(디트리히에 대화 때문에 더 영입하는 인물: [^\n]*\n)/, `$1${addD}\n`);
  return s; });
editMd('content/notes/recruit-all-review.md', s => s
  .replace('| 자코네 | 세오도라 | 4/1 | 교섭에서 거절 반복 → 10G | 수집·지양 | 가장 쉬움. 대화는 3부에서도 가능 |', '| 자코네 | **디트리히** | 7/3 | 교섭에서 거절 반복 → 10G | 수집·지양 | 2026-12-01 대체(옛 세오도라 4/1): 대화 상대 게이츠·시몬·하르빈이 모두 디트리히. 대화는 3부에서도 가능 |')
  .replace('| 마지데 | 카이 | 5/2 | 스카우트 3회 선택지 | 수집·지양 | 가장 쉬움 |', '| 마지데 | **세오도라** | 8/3 | 스카우트 3회 선택지 | 수집·지양 | 2026-12-01 대체(옛 카이 5/2, 볼 대화 없음): 세오도라에서 나타–마지데 C |'));
editMd('content/notes/part3-gates-freetime.md', s => s
  .replace('| 페페·마지데 | 카이 | 카이판 | 없음 |', '| 페페 | 카이 | 카이판 | 없음 |')
  .replace('(올림피아·이니오니 레다, 파비오 디트리히 등)', '(올림피아·이니오니 레다, 파비오·자코네 디트리히, 마지데 세오도라 등)'));
editMd('content/notes/chapter-route-plan.md', s => {
  const sec = (title) => { const i = s.indexOf(`### ${title}\n`); if (i < 0) return null; const j = s.indexOf('\n### ', i + 4); return [i, j < 0 ? s.length : j + 1]; };
  const cut = title => { const r = sec(title); if (!r) return; s = s.slice(0, r[0]) + s.slice(r[1]); };
  const insertAfterSec = (title, text) => { const r = sec(title); if (!r) fail('문서 절 ' + title); s = s.slice(0, r[1]) + text + s.slice(r[1]); };
  const zT = '9장 무렵 · 명성7·지원3 뒤 자코네 영입(지원 대화)', mT = '11장 무렵 · 명성8·지원3 뒤 마지데 영입(지원 대화)';
  cut('6장 무렵 · 명성4·지원1 뒤 자코네 영입(지원 대화)'); cut('7장 무렵 · 명성5·지원2 뒤 마지데 영입(지원 대화)');
  if (!s.includes(`### ${zT}\n`)) insertAfterSec('9장 무렵 · 명성7·지원3 뒤 시몬 영입(지원 대화)', `### ${zT}\n\n1. 디트리히와 지원3·명성7을 확인한다. 지원은 공유 수치라 앞 루트에서 올린 만큼 이어진다.\n2. 영입 전에 준비한다: 교섭에서 「거절」을 반복해 10G까지 낮춘 뒤 지급.\n3. 자코네에게 말을 걸어 스카우트를 고르고 요구를 전달한다.\n4. 동료 목록에서 합류를 확인한다. 이미 영입했으면 반복하지 않는다.\n\n- 같은 루트에서 볼 대화: 게이츠–자코네(2부부터), 시몬–자코네, 하르빈–자코네. 세 쌍 모두 3부에서도 열린다.\n\n\n`);
  if (!s.includes(`### ${mT}\n`)) insertAfterSec('11장 무렵 · 명성8·지원3 뒤 자스민 영입(지원 대화)', `### ${mT}\n\n1. 세오도라와 지원3·명성8을 확인한다. 지원은 공유 수치라 앞 루트에서 올린 만큼 이어진다.\n2. 영입 전에 준비한다: 스카우트 3번: 「필요하다」 → 「필요하다」 → 「진심으로 필요하다」.\n3. 마지데에게 말을 걸어 스카우트를 고르고 요구를 전달한다.\n4. 동료 목록에서 합류를 확인한다. 이미 영입했으면 반복하지 않는다.\n\n- 같은 루트에서 볼 대화: 나타–마지데(3부에서도 열린다). 오르헬–마지데는 3부에서만 열린다.\n\n\n`);
  return s; });

console.log(log.join('\n'));
console.log('현역 행동', pb.groups.flatMap(g => g.actions).length, '체크 ID', new Set(ck).size);
