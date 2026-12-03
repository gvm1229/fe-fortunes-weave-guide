// 2026-12-03 배포 전 Fable 검토(31차) 지적 H1~H3·M1~M7·L1~L6을 고친다(rules-check.mjs는 따로 직접 고침).
// - H2: 울턴드 디트리히판은 천익병 → 드래군으로 1·2부 실제 출격하며 창술 A까지 올리고, 3부 홀리 랜서 시험 전 카이판에 융합한다(파편 300).
// - H1·M6: 팀 화면 루트 편성(react-content teamSections.routes → display-parity routeTeams)과 편성 이유를 부별 목표와 맞춘다.
// - H3·M1~M4·L3·L4: 주간 훈련 짝은 그 종류 기능의 1부 목표가 있는 두 사람만. 기능 준비 줄·준비 마감을 드래군·전차병 조건과 맞춘다.
// - M5: 디트리히 리네는 헤비 아머라 백마법을 쓰지 않는다(회복은 소피아·피아나·파비오).
// - L1~L6: 검토 문서, 레인저·드래군 해금 글, 피아나 기마술 D, 우술라 전차병 성장 보정, 사도 마스터 기술 글.
// 그림(병종·기능)이 있는 줄은 표시 대체 글(display-overrides) 대신 원본(react-content)과 할 일(playbook)을 함께 고친다.
// 여러 번 돌려도 같은 결과가 나온다.
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
import { load as cheerio } from 'cheerio';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const fail = m => { throw new Error(m); };
const clone = o => JSON.parse(JSON.stringify(o));
const edit = (file, pairs) => { let s = readFileSync(file, 'utf8'); const nl = s.includes('\r\n') ? '\r\n' : '\n'; for (let [a, b] of pairs) { [a, b] = [a, b].map(t => t.replace(/\r?\n/g, nl)); if (s.includes(b)) continue; if (s.includes(a)) s = s.split(a).join(b); else fail(`${file}: 없음 "${a.slice(0, 60)}"`); } writeFileSync(file, s); };
// transfer.mjs의 semantic()과 같은 변환(원본 HTML → 표시 나무).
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

// 그림 조각(원본 표시와 같은 꼴).
const yc = JSON.parse(readFileSync('content/data/yuphas-classes.json', 'utf8')).classes, cd = JSON.parse(readFileSync('content/data/class-details.json', 'utf8')).classes;
const manifest = JSON.parse(readFileSync('assets/classes/manifest.json', 'utf8')).classes;
const slugOf = Object.fromEntries(Object.values(yc).map(c => [c.ko, c.slug]));
const SK = { 검술: 'sword', 창술: 'lance', 도끼술: 'axe', 궁술: 'bow', 격투술: 'brawl', 기마술: 'riding', 비행술: 'flying', 흑마술: 'black-magic', 백마술: 'white-magic', 중갑술: 'armor', 보병술: 'infantry' };
const cls = k => { const s = slugOf[k] || fail('병종 ' + k), t = cd[k]?.tier || fail('등급 ' + k); return `<span class="class-token" data-class="${k}"><img alt="" aria-hidden="true" height="23" loading="lazy" src="assets/classes/${s}.webp" width="23"/><span class="class-label"><button aria-haspopup="dialog" aria-label="${k} 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/${s}.html" type="button">${k}</button><small class="tier-badge">${t}</small></span></span>`; };
const skill = (k, r) => `<span class="skill-token" data-skill-explicit="true"><img alt="" aria-hidden="true" height="19" loading="lazy" src="assets/skills/${SK[k] || fail('기능 ' + k)}.webp" width="19"/>${k}${r ? `<b class="rank-badge">${r}</b>` : ''}</span>`;
const lv = n => `<span class="number-token level-token">Lv${n}</span>`;
const renown = n => `<span class="number-token renown-token renown-req">명성 ${n}</span>`;
const money = t => `<span class="number-token money-token">${t}</span>`;
// 조각 목록 → [글, html]. 조각: 문자열 | {c} 병종 | {s,r} 기능 | {lv} | {renown}
const build = parts => parts.reduce(([t, h], p) => typeof p === 'string' ? [t + p, h + p] : p.c ? [t + p.c, h + cls(p.c)] : p.s ? [t + `${p.s} ${p.r}`, h + skill(p.s, p.r)] : p.lv ? [t + `Lv${p.lv}`, h + lv(p.lv)] : [t + `명성 ${p.renown}`, h + renown(p.renown)], ['', '']);

const ULT_MERGE = '3부 홀리 랜서 시험 전 카이판에 융합(파편 300)';
const DRAGOON_UNLOCK = '세오도라 1부 11장 군비증강 전부 달성 또는 카이편 명성 8 아우로라 의뢰(뒤 루트로 이월)';
const HEAL = '회복은 소피아·피아나·파비오';

// 1. 부별 목표(phase-goals)
const PG = 'content/data/phase-goals.json', pg = load(PG);
{
  const D = pg.routes.dietrich, U = D['울턴드'];
  U['1'].classes = ['주술사', '천익병', '드래군'];
  U['1'].text = `합류(6장, 명성 5) 뒤 비행술 D·창술 C를 훈련해 천익병 → 창술 B·비행술 C로 드래군 · 드래군 해금은 ${DRAGOON_UNLOCK} · 날면서 창을 쓰면 창술이 저절로 오름`;
  U['2'].text = `드래군으로 실제 출격 유지 · 창술 A까지(날면서 창을 써 저절로 오름) · ${ULT_MERGE} 필수`;
  U.fusion = `창술 A판 · ${ULT_MERGE}이 필수(최종 25명이라 U60 허용) · 카이 비숍판의 마력·마방에 드래군의 HP·수비·마방을 더함`;
  U.usage = '드래군 창 전열 · 창술 A까지 1·2부 실제 출격 · 최종 홀리 랜서의 창·엔젤로 전열 보조';
  U.usageByPhase = {
    '1': '권장6장 실제 합류 뒤 이야기 주력 · 천익병 → 드래군으로 실제 출격 유지 · 창술은 날면서 창을 써 저절로 오름',
    '2': '2부 실전 주력 · 드래군으로 창술 A까지 실제 출격 유지 · 필수 기능·시험은4장까지 · 정원 채우기용 반복 육성 없음',
    '3': `최종25명 목표 · ${ULT_MERGE}해 창술 A를 넘김 · 판별 중복 육성 없음`,
  };
  U.investmentByPhase = {
    '1': '권장6장 실제 합류 뒤 · 현재 자격·기능 확인 · 이야기 주력 · 1부12장 실제 전투까지 출격 성장 · 천익병 시험의 비행술 D·창술 C 훈련',
    '2': '2부1장 준비 · 드래군 실제 출격 유지 · 창술 A까지 · 정원 채우기용 반복 육성 없음',
    '3': ULT_MERGE,
  };
  // 리네(디트리히): 헤비 아머는 백마법을 쓰지 않는다. 가디언으로 바꿔 회복하는 안내를 지운다.
  const R = D['리네'];
  for (const p of ['1', '2']) R[p].text = R[p].text.replace('헤비 아머 · 회복 필요 전투는 가디언·백마술 B로 교체', `헤비 아머(백마법 불가) · ${HEAL}`);
  R['1'].pathNotes = R['1'].pathNotes.map(n => n === '리브로가 필요한 전투는 가디언·백마술 B · 헤비 아머는 백마법 불가' ? `헤비 아머는 백마법 불가 · ${HEAL}가 맡음` : n);
  R.usage = R.usage.replace('원거리 회복이 부족한 전투는 가디언 리브로', HEAL);
  // 미카엘라(디트리히) 레인저 해금 글.
  const M = D['미카엘라']['1'];
  M.text = M.text.replace(/ · 레인저는 옛 디트리히 판에서 이미 해금\(아니면 명성 10 「필멸의 오우코」 \+ 흥행 4\)$/, ' · 레인저가 열려 있으면 그대로, 아니면 명성 10 「도전자 모집! 필멸의 오우코」 클리어와 흥행 「신상품을 만들어 선보이고 싶다 4」 클리어로 연다');
  // 울턴드 카이판: 창술 A는 디트리히판에서 융합으로(필수).
  const C = pg.routes.cai['울턴드'];
  for (const p of ['1', '2']) C[p].text = C[p].text.replace('창술은 디트리히판(드래군)에서 저절로 올라 융합으로 받음', `창술 A는 디트리히판(드래군)이 올리고 ${ULT_MERGE}`);
  C.fusion = `기준판 · 카이 비숍의 마력·마방 + 디트리히 드래군판의 창술 A·HP·수비·마방 · ${ULT_MERGE} 필수`;
  W(PG, pg);
}

// 2. 병종 경로 이유(class-path-reasons)
{
  const f = 'content/data/class-path-reasons.json', d = load(f), P = d.profiles, D = d.routes.dietrich;
  const U1 = D['울턴드']['1'].steps;
  if (U1[0].class !== '주술사') {
    const c = cd['천익병'], p = P['주술사'] || fail('profile 주술사');
    U1.unshift({ class: '주술사', label: '합류 기준 · 유지 가능', purposes: clone(p.purposes), reason: '합류 병종. 창을 쓰지 않아 비행술 D·창술 C를 훈련해 천익병 시험을 준비한다.', growthPoints: clone(p.growthPoints), movement: p.movement, masterPurpose: false, masterRequired: false, masterRewards: clone(p.masterRewards), skip: '합류 화면에서 보유 자격을 먼저 확인한다. 이미 가진 자격은 다시 시험 보지 않는다.',
      next: { phase: '1', class: '천익병', previousClassRequired: false, previousMasterRequired: false, required: c.required, choice: c.choice, recommendedLevel: c.recommendedLevel, renown: c.renown, license: c.license, unlock: c.unlock, conditionNotes: clone(c.conditionNotes || []), source: c.source, optional: false, tier: c.tier },
      source: p.source, compact: { reason: '합류 병종', exceptions: [] } });
  }
  const dg = U1.find(s => s.class === '드래군');
  if (!dg.reason.includes('아우로라')) dg.reason += ` 해금은 ${DRAGOON_UNLOCK}다.`.replace('(뒤 루트로 이월)다.', '이고 뒤 루트로 이월된다.');
  // 우술라 전차병: 성장 보정(class-path-reasons 전차병 growthByLevel 20 기준 기술 +15·수비 +10).
  for (const p of ['1', '2']) for (const s of D['우술라'][p].steps) if (s.class === '전차병') s.growthPoints = { 기술: 15, 수비: 10 };
  // 디트리히 워리어: 사도 마스터 기술은 같은 루트 재완료로 쌓인다.
  for (const p of ['1', '2']) for (const s of D['디트리히'][p].steps) s.reason = s.reason.replace('사도 마스터 기술은 융합으로 남는다', '사도 마스터 기술은 같은 루트 재완료로 쌓여 남는다');
  // 리네 헤비 아머: 가디언 교체 안내를 지운다.
  const old = '수비 보완 성장판 · 회복 필요 전투는 가디언으로 교체 · 백마법 사용 불가', neu = `수비 보완 성장판 · 백마법 사용 불가 · ${HEAL}`;
  for (const p of ['1', '2']) for (const s of D['리네'][p].steps) { if (s.reason === old) s.reason = neu; if (s.compact?.reason === old) s.compact.reason = neu; }
  W(f, d);
}

// 3. 육성 준비(unit-readiness)
{
  const f = 'content/data/unit-readiness.json', d = load(f), D = d.routes.dietrich;
  Object.assign(D['울턴드'], {
    merge: `기준 카이판 · 창술 A·HP·수비·마방(드래군) · ${ULT_MERGE} 필수`,
    reason: `기준 카이판 · 창술 A·HP·수비·마방(드래군) · 1·2부 실제 출격 · ${ULT_MERGE}`,
    schedule: pg.routes.dietrich['울턴드'].usageByPhase['1'],
    scheduleByPhase: clone(pg.routes.dietrich['울턴드'].usageByPhase),
    middleBy: '10장 종료 전', part1Skills: '창술 B · 비행술 C',
    starts: { '1': '권장6장 실제 합류 뒤 · 현재 자격·기능 확인 · 이야기 주력', '2': '2부1장 준비 · 드래군 실제 출격 유지', '3': ULT_MERGE },
    stops: { '1': '1부12장 실제 전투까지 출격 성장 · 천익병·드래군 시험 기능 준비 · 빈칸 채우기용 균등 육성·추가 파밍 없음', '2': '창술 A가 되면 추가 훈련 중단 · 정원 채우기용 반복 육성 없음', '3': '카이판 융합 뒤 이 판의 추가 육성 없음' },
    investmentLane: '이야기 주력',
    investmentLaneByPhase: { '1': '이야기 주력', '2': '2부 실전 주력 · 창술 A까지 출격 유지', '3': '최종25명 목표 · 카이판에 융합' },
  });
  D['에스메랄다'].part1Skills = '창술 B · 비행술 C';
  D['우술라'].part1Skills = '기마술 D(9장 종료 전 전차병 시험) · 궁술 B';
  W(f, d);
}

// 4. 기능 목표(training-priorities)
{
  const f = 'content/data/training-priorities.json', d = load(f), R = d.routes, D = R.dietrich;
  const U = D['울턴드'];
  U['1'].goals = [
    { skill: '비행술', target: 'D → C', kind: '시험 필수', when: '천익병 시험 전 D · 1부 드래군 시험 전 C', why: 'D는 천익병 시험 조건(합류 병종은 날지 않아 훈련). C는 드래군 시험 조건(천익병이 되면 저절로 오름).', priority: 1 },
    { skill: '창술', target: 'C → B', kind: '시험 필수', when: '천익병 시험 전 C · 1부 드래군 시험 전 B', why: 'C는 천익병 시험 조건(합류 병종은 창을 쓰지 않아 훈련). B는 드래군 시험 조건(날면서 창을 써 저절로 오름).', priority: 2 },
  ];
  U['2'].goals = [
    { skill: '창술', target: 'A', kind: '주력', when: '3부 홀리 랜서 시험 전 · 카이판 융합 전', why: '홀리 랜서 시험 조건. 드래군으로 실제 출격해 날면서 창을 써 저절로 오른다. A가 되면 3부 홀리 랜서 시험 전에 카이판으로 융합한다.', priority: 1 },
    { skill: '비행술', target: 'C', kind: '함께 준비', when: '드래군 시험 전', why: '드래군 시험 조건. 비행 병종이라 저절로 오른다.', priority: 2 },
  ];
  for (const p of ['1', '2']) U[p].note = `천익병이 되면 창·비행이 전투로 저절로 오른다 · ${ULT_MERGE} 필수 · 카이 백마 기능은 이 판에서 반복하지 않음`;
  U['1'].investmentGate = pg.routes.dietrich['울턴드'].investmentByPhase['1'];
  U['2'].investmentGate = pg.routes.dietrich['울턴드'].investmentByPhase['2'];
  // 에스메랄다(디트리히): 드래군 시험의 비행술 C도 1부에.
  Object.assign(D['에스메랄다']['1'].goals.find(g => g.skill === '비행술'), { target: 'D → C', when: '천익병 시험 전 D · 1부 드래군 시험 전 C', why: 'D는 천익병 시험 조건(시작 E라 훈련). C는 드래군 시험 조건(천익병이 되면 저절로 오름).' });
  // 우술라(디트리히): 기마술 D는 9장 종료 전 전차병 시험 전.
  D['우술라']['1'].goals.find(g => g.skill === '기마술').when = '9장 종료 전 · 전차병 시험 전';
  // 피아나: 시작 기마술 D로 트루바두르·발키리움 시험 조건을 이미 채운다.
  for (const p of ['1', '2']) {
    Object.assign(D['피아나'][p].goals.find(g => g.skill === '기마술'), { when: '시작 등급으로 충족', why: '트루바두르 시험 조건. 시작 기마술 D라 훈련 칸이 필요 없다.' });
    Object.assign(R.leda['피아나'][p].goals.find(g => g.skill === '기마술'), { when: '시작 기마술 D로 충족', why: '시작 기마술 D로 충족. 3부 발키리움으로 바꿀 때도 사용.' });
  }
  // 에스메랄다(레다): 3부 포트리스 시험의 중갑술(중장술) C는 레다판 병사·중갑 보병이 저절로 올린다.
  { const L = R.leda['에스메랄다'];
    Object.assign(L['1'].goals.find(g => g.skill === '중갑술'), { kind: '함께 준비', when: '가디언 전직 전에 C 확인', why: '병사·중갑 보병 동안 저절로 오름 + 레다 중갑병 훈련(7~12장 배정). 3부 포트리스 시험 조건(디트리히 재진행판은 드래군이라 오르지 않음).', priority: 2 });
    Object.assign(L['2'].goals.find(g => g.skill === '중갑술'), { kind: '함께 준비', when: '1부 가디언 전직 전에 채움', why: '가디언은 중갑 이동이 아니라 오르지 않는다. 3부 포트리스 시험 조건.', priority: 2 });
    for (const p of ['1', '2']) { L[p].goals.find(g => g.skill === '백마술').priority = 3; L[p].goals.sort((a, b) => (a.priority ?? 9) - (b.priority ?? 9)); } }
  // 리네(디트리히): 헤비 아머는 백마법 불가.
  for (const p of ['1', '2']) { const L = D['리네'][p]; L.note = `헤비 아머는 백마법 불가 · ${HEAL}가 맡음`; const s = L.goals.find(g => g.skill === '창술'); if (s.why === '헤비 아머·가디언 창') s.why = '헤비 아머 창'; }
  // 울턴드(카이): 창술 A는 디트리히판에서 융합으로(필수).
  for (const p of ['1', '2']) R.cai['울턴드'][p].note = R.cai['울턴드'][p].note.replace('창술은 디트리히판(드래군)에서 저절로 올라 융합으로 받음', `창술 A는 디트리히판(드래군)이 올리고 ${ULT_MERGE}로 받음(필수)`);
  W(f, d);
}

// 5. 주간 훈련(weekly-training) + 할 일 화면의 훈련 표(react-content)
const RC = 'content/source/react-content.json', rc = load(RC);
const DP = 'content/display-parity.json', dp = load(DP);
const PB = 'content/data/playbook.json', pb = load(PB);
const OV = 'content/display-overrides.json', ov = load(OV);
{
  const f = 'content/data/weekly-training.json', d = load(f), C = d.chapters, CHANGED = new Set();
  const set = (keys, type, pair, alternates) => { for (const k of keys) { CHANGED.add(`${k}|${type}`); const e = (C[k] || fail(k)).find(x => x.type === type) || fail(k + type); e.pair = [...pair]; e.alternates = [...alternates]; } };
  const Rg = (route, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${route}:${a + i}`);
  // 세오도라: 기마·비행 8~12장은 기마술 D가 필요한 릴리안·단테(M1), 중갑병 8~12장은 리네(창술은 다른 루트) 대신 토비아스(도끼술 B).
  set(Rg('theodora', 8, 12), '기마·비행', ['릴리안', '단테'], ['라이선더', '세오도라', '로레타']);
  set(Rg('theodora', 8, 12), '중갑병', ['세오도라', '토비아스'], ['라이선더', '녹투라', '알렉산드라']);
  // 레다: 무우는 백마술 C까지 마법병 5~12장(M2). 피아나는 시작 기마술 D라 기마·비행 칸에서 뺀다(L3).
  set(['leda:5'], '마법병', ['무우', '올림피아'], ['시로코', '레다', '버커니어']);
  set(Rg('leda', 7, 8), '마법병', ['무우', '피아나'], ['시로코', '올림피아', '레다']);
  set(Rg('leda', 9, 12), '마법병', ['무우', '시로코'], ['소피아', '피아나', '올림피아']);
  set(['leda:6'], '기마·비행', ['카타냐', '버커니어'], ['레다', '무우', '시로코']);
  set(Rg('leda', 7, 8), '기마·비행', ['카타냐', '버커니어'], ['레다', '무우']);
  set(Rg('leda', 9, 12), '기마·비행', ['하르빈', '카타냐'], ['버커니어', '레다']);
  // 디트리히 기마·비행(M1): 에스메랄다 비행술 D → 울턴드 비행술 D·창술 C → 우술라·단테 기마술 D. 이오는 대기.
  set(['dietrich:5'], '기마·비행', ['에스메랄다', '파비오'], ['이오', '미카엘라', '디트리히']);
  set(Rg('dietrich', 6, 7), '기마·비행', ['에스메랄다', '울턴드'], ['파비오', '이오', '미카엘라']);
  set(['dietrich:8'], '기마·비행', ['울턴드', '파비오'], ['에스메랄다', '이오']);
  set(Rg('dietrich', 9, 12), '기마·비행', ['우술라', '단테'], ['파비오', '울턴드', '이오']);
  // 디트리히: 목표 없는 짝 빼기(L4).
  set(['dietrich:5'], '중갑병', ['에스메랄다', '디트리히'], ['이오', '미카엘라', '파비오']);
  set(Rg('dietrich', 6, 7), '마법병', ['파비오', '디트리히'], ['에스메랄다', '미카엘라', '이오']);
  set(Rg('dietrich', 11, 12), '마법병', ['소피아', '파비오'], ['피아나', '단테', '카타냐']);
  set(Rg('dietrich', 5, 8), '전투병', ['디트리히', '파비오'], ['미카엘라', '이오', '에스메랄다']);
  set(Rg('dietrich', 9, 12), '전투병', ['디트리히', '알렉산드라'], ['파비오', '카타냐', '우술라']);
  // 카이: 보병 8~12장은 티아라 궁술 B(M3). 전투병·중갑병·마법병의 목표 없는 짝을 뺀다.
  set(Rg('cai', 8, 12), '보병', ['티아라', '로레타'], ['피터르', '미카엘라', '그자람']);
  set(['cai:5'], '전투병', ['녹투라', '카이'], ['그자람', '미카엘라', '티아라']);
  set(Rg('cai', 6, 12), '전투병', ['녹투라', '카이'], ['그자람', '미카엘라']);
  set(['cai:5'], '중갑병', ['카이', '녹투라'], ['미카엘라', '티아라', '그자람']);
  set(['cai:5'], '마법병', ['티아라'], ['카이', '피터르', '그자람']);
  W(f, d);

  // 화면 표: 1부 루트 단계의 'N장 ·' 묶음마다, 같은 종류 줄의 짝·대기 명단을 자료와 같게 쓴다.
  const faces = new Map(); for (const st of rc.stages) for (const b of st.blocks) for (const x of b.html.matchAll(/<span class="training-person">(<img [^>]*\/>)<b>([^<]+)<\/b>/g)) faces.set(x[2], x[1]);
  let withImg = false, own = new Map(), rows = 0;
  const person = n => own.get(n) || `<span class="training-person">${withImg ? faces.get(n) || fail('얼굴 ' + n) : ''}<b>${n}</b></span>`;
  for (const route of ['theodora', 'leda', 'dietrich', 'cai']) {
    const stage = rc.stages.find(s => s.id === `${route}-plan`) || fail('stage ' + route);
    for (const b of stage.blocks) {
      const ch = (b.title || '').match(/^(\d+)장/)?.[1]; if (!ch || !b.html.includes('training-pair')) continue;
      const entries = C[`${route}:${ch}`]; if (!entries) continue;
      b.html = b.html.replace(/<tr><th><span class="readiness-badge training">([^<]+)<\/span>(?:(?!<\/tr>).)*<\/tr>/gs, tr => {
        const type = tr.match(/readiness-badge training">([^<]+)</)[1], e = entries.find(x => x.type === type); if (!e || !CHANGED.has(`${route}:${ch}|${type}`)) return tr;
        rows++;
        own = new Map([...tr.matchAll(/<span class="training-person">(?:<img [^>]*\/>)?<b>([^<]+)<\/b><\/span>/g)].map(x => [x[1], x[0]]));
        const spans = [...own.values()]; withImg = spans.filter(x => x.includes('<img')).length * 2 > spans.length;
        return tr.replace(/<div class="training-pair">(?:(?!<\/div>).)*<\/div>/s, `<div class="training-pair">${e.pair.map(person).join('')}</div>`)
          .replace(/(<div class="training-alternates"><b>[^<]*<\/b>)(?:(?!<\/div>).)*<\/div>/s, (m, head) => `${head}${e.alternates.map(person).join('')}</div>`);
      });
    }
  }
  if (rows < 40) fail('훈련 표 줄 수 ' + rows);
}

// 6. 편성 이유(roster-selection)·성장 명단(roster-plan)·인물 글(character-copy)
const ULT_REASON = `창술 A판 · 천익병 → 드래군으로 1·2부 실제 출격 · ${ULT_MERGE}`;
{
  const f = 'content/data/roster-selection.json', d = load(f), D = d.routes.dietrich.people;
  const reasons = (n, t) => { for (const p of ['1', '2', '3']) D[n].reasons[p] = t; };
  Object.assign(D['울턴드'].roles, { '1': '본대', '2': '본대' });
  reasons('울턴드', ULT_REASON);
  D['울턴드'].investmentByPhase = clone(pg.routes.dietrich['울턴드'].investmentByPhase);
  reasons('미카엘라', '기준 카이판 · 디트리히 재진행 레인저로 속도·기술·마방 보완 · 도끼·격투는 옛 완료 자료에서');
  reasons('단테', '기준 세오도라판 · 디트리히 트루바두르로 마력·마방·수비 보완(해금 안 되면 바테스) · 선택 편성일 때만');
  reasons('에스메랄다', '1·2부 드래군: 창 비행 전열(속도·마방 보완) · 3부 포트리스');
  W(f, d);
}
{
  const f = 'content/data/roster-plan.json', d = load(f), byId = id => Object.values(d).find(r => r.id === id).rows;
  const u = byId('dietrich').find(r => r.name === '울턴드');
  Object.assign(u, { role: '본대', path: ['주술사', '천익병', '드래군'], aim: '창 전열 · 창술 A판 · 최종 홀리 랜서', preparation: `비행술 D·창술 C 훈련으로 천익병 → 창술 B·비행술 C로 드래군 · 창술 A까지 실제 출격 · ${ULT_MERGE}`, joinPolicy: `합류 병종(주술사)에서 비행술 D·창술 C를 훈련해 천익병 직접 응시. 하급 마스터 불필요. 드래군은 해금(${DRAGOON_UNLOCK}) 뒤 창술 B·비행술 C·Lv35.`, roleReason: ULT_REASON });
  const r = byId('dietrich').find(x => x.name === '리네');
  Object.assign(r, { aim: `세오도라 비숍판에 HP·힘·수비 보완. ${HEAL}.`, preparation: pg.routes.dietrich['리네']['1'].text, joinPolicy: `경기병에서 창 B·중갑술 D·Lv35로 헤비 아머 직접. 병사·중갑 보병 시험 생략 가능. 헤비 아머는 백마법 불가라 ${HEAL}.` });
  const c = byId('cai').find(x => x.name === '울턴드');
  c.preparation = c.preparation.replace('창 A는 최종 홀리 랜서 전까지 준비', `창술 A는 디트리히판(드래군)이 올리고 ${ULT_MERGE}`);
  W(f, d);
}
{
  const f = 'content/character-copy.json', d = load(f);
  d.routeReasons['dietrich:울턴드'] = '천익병 → 드래군으로 1·2부에 실제로 출격시키며 창술과 HP·수비·마방을 보탭니다. 3부 홀리 랜서에 필요한 창술 A를 여기서 올리고, 홀리 랜서 시험 전에 카이판에 합칩니다(파편 300).';
  W(f, d);
}

// 7. 장별 골드(chapter-gold): 울턴드 시험비는 천익병 중급 + 드래군 상급.
const ULT_GOLD = { label: '울턴드 천익병 중급·드래군 상급 시험비', amount: 3500, note: '1·2부 출격 유지판(창술 A까지). 천익병 중급 500G + 드래군 상급 3,000G. 보유 증서·합격 자격만큼 제외.' };
{
  const f = 'content/data/chapter-gold.json', d = load(f);
  let n = 0; for (const ch of d.routes.dietrich) for (const [i, x] of (ch.extras || []).entries()) if (x.label.startsWith('울턴드')) { ch.extras[i] = clone(ULT_GOLD); n++; }
  if (n !== 5) fail('골드 울턴드 줄 ' + n);
  W(f, d);
  const li = person => `<li>${person} 천익병 중급·드래군 상급 시험비 <b>+${money('3,500G')}</b><small>1·2부 출격 유지판(${skill('창술', 'A')}까지). ${cls('천익병')} 중급 ${money('500G')} + ${cls('드래군')} 상급 ${money('3,000G')}. 보유 증서·합격 자격만큼 제외.</small></li>`;
  const stage = rc.stages.find(s => s.id === 'dietrich-plan');
  for (const c of ['07', '08', '09', '10', '11']) {
    const b = stage.blocks.find(x => x.id === `gold-dietrich-${c}`) || fail('골드 ' + c), before = b.html;
    b.html = b.html.replace(/<li>(<span class="inline-person">(?:(?!<\/li>).)*?<span>울턴드<\/span><\/span>) 선택 물리판의 상급 시험을 실제로 보면(?:(?!<\/li>).)*?<\/li>/s, (m, p) => li(p));
    if (!b.html.includes('천익병 중급·드래군 상급 시험비')) fail('골드 html ' + c);
    // 표시 나무(display-parity)가 원본과 같았으면 같이 바꾼다.
    const q = dp.stages.find(s => s.id === 'dietrich-plan').blocks.find(x => x.id === b.id);
    if (q && JSON.stringify(q.tree) === JSON.stringify(semantic(before))) q.tree = semantic(b.html);
  }
}

// 8. 할 일(react-content 원본 + playbook)
const blocks = () => rc.stages.flatMap(s => s.blocks || []), acts = () => pb.groups.flatMap(g => g.actions);
const blockOf = id => blocks().find(b => typeof b.html === 'string' && b.html.includes(`data-task-id="${id}"`)) || fail('원본 없음 ' + id);
const setAction = (id, parts) => {
  const [text, html] = build(parts), b = blockOf(id);
  const re = new RegExp(`(<input aria-label=")[^"]*(" [^>]*data-task-id="${id}"[^>]*/><div class="action-label"><span class="action-category">[^<]*</span><span class="action-text">)([^]*?)(</span></div></li>)`);
  if (!re.test(b.html)) fail('줄 모양 ' + id);
  b.html = b.html.replace(re, (m, a, c, _t, e) => a + text + c + html + e);
  (acts().find(a => a.id === id) || fail('할 일 없음 ' + id)).text = text;
  delete ov.actions[id];
};
const note = (gid, oldText, parts) => { const g = pb.groups.find(x => x.id === gid) || fail('묶음 ' + gid), n = g.notes.find(x => x.text === oldText || x.text === build(parts)[0]) || fail('메모 ' + gid); n.text = build(parts)[0]; delete ov.notes?.[gid]; };
// 바꿀 조각이 없으면 이미 고친 글(done)이 있어야 한다.
const htmlSub = (bid, re, to, done = to) => { const b = blocks().find(x => x.id === bid) || fail('묶음 ' + bid); if (re.test(b.html)) b.html = b.html.replace(re, to); else if (!b.html.includes(done)) fail('html ' + bid + ' ' + re); };
const tok = c => `<span class="class-token" data-class="${c}">(?:(?!</li>).)*?</small></span></span>`;
{
  // M4·M1: 12장 기능 줄(드래군 조건, 우술라 전차병 기한)과 울턴드 중급 줄(10장 종료 전).
  const TAIL = '를 1부 12장 주 전투 전까지 준비 · 출격하지 않는 예약 인물도 투기장·여관 훈련 유지';
  const skills = (id, name, list) => { setAction(id, [`${name}의 `, ...list.flatMap(([k, r, x], i) => [...(i ? [' · '] : []), { s: k, r }, ...(x ? [x] : [])]), TAIL]); acts().find(a => a.id === id).text = acts().find(a => a.id === id).text.replace('1부 12장', '1부12장'); };
  skills('ready-dietrich-esmeralda--readiness-skills', '에스메랄다', [['창술', 'B'], ['비행술', 'C', '(드래군 시험)']]);
  skills('ready-dietrich-ultand--readiness-skills', '울턴드', [['창술', 'B'], ['비행술', 'C', '(드래군 시험)']]);
  skills('ready-dietrich-ursula--readiness-skills', '우술라', [['기마술', 'D', '(전차병 시험 전, 9장 종료 전)'], ['궁술', 'B']]);
  setAction('ready-dietrich-ultand--readiness-middle', ['10장 종료 전까지 울턴드의 ', { lv: 20 }, '·', { c: '천익병' }, '(', { s: '비행술', r: 'D' }, '·', { s: '창술', r: 'C' }, ')', ' 확인 · 이미 중급 이상·', { lv: 20 }, '이면 이 단계 추가 육성 생략 · 늦은 합류의 이미 지난 레벨은 되돌리지 않음']);
  // 울턴드 중급 자격 묶음을 10장 종료 전 자리로 옮긴다(원본·할 일 순서와 제목).
  const G = 'ready-dietrich-ultand-middle', T = '10장 종료 전 · 울턴드 중급 자격', stage = rc.stages.find(s => s.id === 'dietrich-plan');
  const move = (arr, key, after) => { const i = arr.findIndex(x => x.id === key), item = arr.splice(i, 1)[0]; arr.splice(arr.findIndex(x => x.id === after) + 1, 0, item); return item; };
  const b = move(stage.blocks, G, 'ready-dietrich-ninae-middle'); b.title = T; b.html = b.html.replace(/<h3>8장 종료 전 · 울턴드 중급 자격<\/h3>/, `<h3>${T}</h3>`);
  if (!b.html.includes(`<h3>${T}</h3>`)) fail('울턴드 중급 제목');
  move(pb.groups, G, 'ready-dietrich-ninae-middle').title = T; delete ov.groups?.[G];
  // H2: 울턴드 디트리히판은 이야기 주력(초반 대체 아님).
  { const rb = blocks().find(x => x.id === 'ready-dietrich-ultand'); rb.html = rb.html.split('초반 대체·실전 예비').join('이야기 주력');
    const g = pb.groups.find(x => x.id === 'ready-dietrich-ultand'); for (const a of g.actions) a.text = a.text.split('초반 대체·실전 예비').join('이야기 주력'); for (const n of g.notes) n.text = n.text.split('초반 대체·실전 예비').join('이야기 주력'); }
  // M5: 리네(디트리히)는 헤비 아머라 백마법 불가. 회복은 소피아·피아나·파비오.
  note('di-02', '디트리히·에스메랄다·파비오만 독점하지 않도록 실제 준비된 미카엘라·우술라에게 안전한 막타 · 소피아/피아나/마법 가능 리네의 회복 역할 보존', ['디트리히·에스메랄다·파비오만 독점하지 않도록 실제 준비된 미카엘라·우술라에게 안전한 막타 · 소피아/피아나/파비오의 회복 역할 보존']);
  htmlSub('di-02', /\/마법 가능 <a class="inline-person" href="#person-dietrich-rine"><span>리네<\/span><\/a>의 회복 역할 보존/, '/<a class="inline-person" href="#person-dietrich-fabio"><img alt="" height="26" loading="lazy" src="assets/portraits/c11.webp" width="22"/><span>파비오</span></a>의 회복 역할 보존');
  note('di-02', '초기 회복은 실제 사용 가능한 파비오 마법·회복 도구 · 피아나 명성7 합류 뒤 근접 회복, 리네 가디언 합류 뒤 리브로', ['초기 회복은 실제 사용 가능한 파비오 마법·회복 도구 · 피아나 명성7 합류 뒤 근접 회복 · 소피아 합류 뒤 리브로']);
  htmlSub('di-02', new RegExp(`, 리네 ${tok('가디언')} 합류 뒤 리브로</li>`, 's'), ' · 소피아 합류 뒤 리브로</li>');
  note('team-dietrich-healing', '소피아 합류 전 피아나 근접 회복·파비오 보조·도구 · 리네 가디언 리브로 · 소피아 비숍 합류 뒤 원격 회복을 넘기고 리네 헤비 아머 성장', ['소피아 합류 전 피아나 근접 회복·파비오 보조·도구 · 소피아 비숍 합류 뒤 원격 회복을 넘기고 리네 헤비 아머 성장(백마법 없음)']);
  htmlSub('team-dietrich-healing', new RegExp(` · 리네 ${tok('가디언')} 리브로 · `, 's'), ' · ', '도구 · 소피아 ');
  htmlSub('team-dietrich-healing', new RegExp(`(합류 뒤 원격 회복을 넘기고 리네 ${tok('헤비 아머')}) 성장</li>`, 's'), '$1 성장(백마법 없음)</li>', ' 성장(백마법 없음)</li>');
  setAction('team-dietrich-healing--20261106-rine-libro', ['리네는 ', { c: '헤비 아머' }, '라 백마법을 쓰지 않는다 · 원격 회복은 소피아, 근접 회복은 피아나·파비오 · 리네는 수비 성장 · 초급/', { c: '경기병' }, ' 상태를 힐러로 세지 않음']);
  setAction('restore-dietrich-sofia--readiness-handoff', ['원격 회복은 소피아에게, 근접 회복은 피아나·파비오에게 분담 · 리네는 ', { c: '헤비 아머' }, ' 수비 성장(백마법 없음)']);
  note('di-22', '리네 가디언, 파비오·단테 트루바두르(해금이 안 되면 바테스)를 Lv35에서 합격시킵니다. 우술라는 전차병(중급)으로 키웁니다.', ['리네 헤비 아머, 파비오·단테 트루바두르(해금이 안 되면 바테스)를 Lv35에서 합격시킵니다. 우술라는 전차병(중급)으로 키웁니다.']);
  htmlSub('di-22', new RegExp(`<ul class="chapter-cautions"><li>리네 ${tok('가디언')},`, 's'), `<ul class="chapter-cautions"><li>리네 ${cls('헤비 아머')},`);
}

// 9. 인물 카드 원본(react-content people): 울턴드 디트리히판 다시 쓰기, 리네 디트리히판·울턴드 카이판 글
const CHANGED_PEOPLE = new Set();
{
  const p = rc.people.find(x => x.id === 'person-dietrich-ultand') || fail('울턴드 카드'); let h = p.html;
  p.roles = { ...p.roles, '1': '본대', '2': '본대' };
  h = h.replace('data-role1="선택" data-role2="선택"', 'data-role1="본대" data-role2="본대"').replace('<strong class="unit-role role-선택" data-goal-phase="1">선택</strong><strong class="unit-role role-선택" data-goal-phase="2">선택</strong>', '<strong class="unit-role role-본대" data-goal-phase="1">본대</strong><strong class="unit-role role-본대" data-goal-phase="2">본대</strong>');
  const row = (th, inner, attr = '') => `<tr${attr}><th scope="row">${th}</th><td>${inner}</td></tr>`;
  const phases = list => list.map((t, i) => `<div data-goal-phase="${i + 1}">${t}</div>`).join('');
  const sp = t => t.replace(/권장(\d)/g, '권장 $1').replace(/1부12장/g, '1부 12장').replace(/2부1장/g, '2부 1장').replace(/은4장/g, '은 4장').replace(/최종25명/g, '최종 25명');
  const U = pg.routes.dietrich['울턴드'], ready = JSON.parse(readFileSync('content/data/unit-readiness.json', 'utf8')).routes.dietrich['울턴드'], tpU = JSON.parse(readFileSync('content/data/training-priorities.json', 'utf8')).routes.dietrich['울턴드'];
  const rowsMid = [
    row('선정 이유', phases([ULT_REASON, ULT_REASON, ULT_REASON])),
    row('경험치 배분', phases(['이야기 주력 · 천익병 → 드래군으로 실제 출격 · 창술은 날면서 창을 써 저절로 오름', '2부 실전 주력 · 드래군으로 창술 A까지 실제 출격 유지', `최종 25명 목표 · ${ULT_MERGE}`])),
    row('육성판 목적', `<span class="readiness-badge donor">능력·기능 보완</span>${ready.merge}`),
    row('출격 일정', phases(['1', '2', '3'].map(k => sp(U.usageByPhase[k])))),
    row('육성 시작', phases(['1', '2', '3'].map(k => sp(ready.starts[k])))),
    row('육성 종료', phases(['1', '2', '3'].map(k => sp(ready.stops[k])))),
    row('1부 준비 마감', `<div data-goal-phase="1"><span class="readiness-badge deadline">10장 종료 전</span><ul class="goal-lines"><li>${lv(20)} · ${cls('천익병')}</li><li>중급 시험: ${skill('비행술', 'D')} · ${skill('창술', 'C')}</li><li>${skill('창술', 'B')} · ${skill('비행술', 'C')} · 1부 12장 주 전투 전</li></ul></div>`, ' data-goal-phase="1"'),
    row('레벨업 병과', phases([`${cls('천익병')} · ${lv(20)}부터, 드래군 해금·합격 뒤 ${cls('드래군')}`, cls('드래군'), cls('홀리 랜서')])),
    row('실전 병과', `<div data-goal-phase="2">${cls('드래군')}</div>`, ' data-goal-phase="2"'),
    row('병과 교체 이유', '<div data-goal-phase="2">전투·성장 같은 병과 · 추가 교대 불필요</div>', ' data-goal-phase="2"'),
  ].join('');
  const a = h.indexOf('<tr><th scope="row">선정 이유</th>'), b = h.indexOf('<tr><th scope="row">영입 계획</th>');
  if (a < 0 || b < 0) fail('울턴드 카드 줄'); h = h.slice(0, a) + rowsMid + h.slice(b);
  // 병과 경로(1·2부)
  const cap = (k, label) => `<img alt="${label}" class="class-capability-icon" data-capability="${k}" height="14" loading="lazy" src="assets/skills/${SK[k]}.webp" title="${label}" width="14"/>`;
  const CAPS = { 주술사: [['검술', '검 사용 가능'], ['도끼술', '도끼 사용 가능'], ['격투술', '격투 사용 가능'], ['흑마술', '흑마술 사용 가능'], ['백마술', '백마술 사용 가능'], ['보병술', '보병 특성']], 천익병: [['검술', '검 사용 가능'], ['창술', '창 사용 가능'], ['비행술', '비행 특성']], 드래군: [['검술', '검 사용 가능'], ['창술', '창 사용 가능'], ['도끼술', '도끼 사용 가능'], ['비행술', '비행 특성']] };
  const CMP = { 주술사: ['마력+15<br/>마방+10', 4, '마도의 기본: 마력·마방 +1.', '마력·마방+1'], 천익병: ['마방+5<br/>마력+5', 6, '천마의 가호: 마방 +3.', '마방+3'], 드래군: ['수비+10<br/>마방+10', 6, '농성 무너트리기: 적이 유리한 지형에 있으면 해당 전투 동안 명중 +20.', '적이 유리한 지형일 때 명중+20'] };
  const REQ = { 주술사: `권장 ${lv(5)} · ${renown(1)} · 중 1 ${skill('흑마술', 'D')} / ${skill('백마술', 'D')}`, 천익병: `권장 ${lv(20)} · ${renown(4)} · ${skill('비행술', 'D')} · 중 1 ${skill('검술', 'C')} / ${skill('창술', 'C')}`, 드래군: `권장 ${lv(35)} · ${renown(8)} · ${skill('비행술', 'C')} · 중 1 ${skill('도끼술', 'B')} / ${skill('창술', 'B')}` };
  const btn = k => `<button aria-haspopup="dialog" aria-label="${k} 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/${slugOf[k]}.html" type="button">${k}</button>`;
  const cmpRow = k => `<tr data-compare-class="${k}"><th scope="row">${btn(k)}</th><td>${CMP[k][0]}</td><td class="class-move">${CMP[k][1]}</td><td aria-label="${CMP[k][2]}" title="${CMP[k][2]}">${CMP[k][3]}</td></tr>`;
  const step = (k, status, reason, unlock) => `<section class="class-route-step class-path-step" data-reason-class="${k}"><span class="class-step class-with-capabilities" data-class="${k}"><img alt="" aria-hidden="true" height="38" loading="lazy" src="assets/classes/${slugOf[k]}.webp" width="38"/><span class="class-label">${btn(k)}<small class="tier-badge">${cd[k].tier}</small></span><span aria-label="사용 무기와 병과 특성" class="class-capabilities" role="group">${CAPS[k].map(([s, l]) => cap(s, l)).join('')}</span></span><div class="class-path-summary"><span class="class-path-status" title="${status}">${status}</span><p class="class-path-reason">${reason}</p><p class="class-path-requirements">${REQ[k]}</p>${unlock ? `<p class="class-path-unlock">해금: ${unlock}</p>` : ''}</div></section>`;
  const head = '<table class="class-path-comparison"><caption class="sr-only">병과별 성장·이동·마스터 비교</caption><colgroup><col class="compare-name"/><col class="compare-growth"/><col class="compare-move"/><col class="compare-master"/></colgroup><thead><tr><th scope="col">병과</th><th scope="col">주요 성장<br/>%p</th><th scope="col">이동</th><th scope="col">마스터 <small>· 선택</small></th></tr></thead><tbody>';
  const UNLOCK = '세오도라 1부 11장 군비증강 전부 달성 또는 카이편 명성 8 아우로라 의뢰 · 뒤 루트로 이월';
  const phasePath = (ph, list) => `<div data-goal-phase="${ph}"><b class="phase-label">${ph}부</b><div class="phase-classes class-path-reasons" data-path-person="울턴드" data-path-phase="${ph}" data-path-route="dietrich">${head}${list.map(([k]) => cmpRow(k)).join('')}</tbody></table>${list.map(x => step(...x)).join('')}</div>`;
  const path1 = phasePath('1', [['주술사', '합류 병과', '합류 병종. 창을 쓰지 않아 비행술 D·창술 C를 훈련해 천익병 시험을 준비한다'], ['천익병', '첫 전직 · 시험 필요', '날면서 창을 써 창술·비행술이 저절로 오른다'], ['드래군', '이 부의 목표', 'HP +15·수비 +10·마방 +10으로 카이 비숍판과 다른 능력을 키운다', UNLOCK]]) + '</div>';
  const path2 = phasePath('2', [['드래군', '현재 목표 유지', '창술 A까지 실제 출격하며 날면서 창을 써 올린다', UNLOCK]]);
  { const a2 = h.indexOf('<tr><th scope="row">병과 경로</th><td>') + '<tr><th scope="row">병과 경로</th><td>'.length, b2 = h.indexOf('<p class="goal-next">3부 후보:', a2);
    if (b2 < 0) fail('울턴드 병과 경로'); h = h.slice(0, a2) + path1 + path2 + h.slice(b2); }
  // 준비·실행 순서(1·2부)
  { const a3 = h.indexOf('<tr><th scope="row">준비·실행 순서</th><td>'), b3 = h.indexOf('<div data-goal-phase="3"><ul class="goal-lines">', a3);
    const li1 = [
      `합류 병종 ${cls('주술사')}에서 ${skill('비행술', 'D')}·${skill('창술', 'C')}를 훈련해 ${lv(20)}에 ${cls('천익병')} 시험을 본다(10장 종료 전).`,
      `${cls('천익병')}이 되면 날면서 창을 써 창술·비행술이 저절로 오른다. ${skill('창술', 'B')}·${skill('비행술', 'C')}·${lv(35)}·${renown(8)}와 해금(${DRAGOON_UNLOCK}) 뒤 ${cls('드래군')}.`,
      `${lv(20)} 도달 즉시 중급 자격 · 이후 실전 레벨업은 목표 성장 병과 · 2부 평준화 전 미전직 초급직 방치 금지`,
      '이야기 출격과 던전 보충 구별 · 중급/목표 기능 준비 후 불필요한 반복 중단 · 늦은 상위 합류 자격은 소급하지 않음',
    ];
    const li2 = [`${cls('드래군')}으로 실제 출격을 유지해 ${skill('창술', 'A')}까지 올린다. 3부 ${cls('홀리 랜서')} 시험 전에 카이판으로 융합한다(파편 300, 최종 25명이라 융합 허용).`];
    h = h.slice(0, a3) + `<tr><th scope="row">준비·실행 순서</th><td><div data-goal-phase="1"><ul class="goal-lines">${li1.map(x => `<li>${x}</li>`).join('')}</ul></div><div data-goal-phase="2"><ul class="goal-lines">${li2.map(x => `<li>${x}</li>`).join('')}</ul></div>` + h.slice(b3); }
  // 기능 우선순위(1·2부)
  { const a4 = h.indexOf('<tr><th scope="row">기능 우선순위</th><td>') + '<tr><th scope="row">기능 우선순위</th><td>'.length, b4 = h.indexOf('<div class="training-phase" data-goal-phase="3">', a4);
    const tphase = ph => `<div class="training-phase" data-goal-phase="${ph}"><ol class="training-goals">${tpU[ph].goals.map((g, i) => `<li class="training-goal"><div class="training-goal-heading"><b class="training-order">${i + 1}순위</b>${skill(g.skill, g.target.replace(/.*→\s*/, ''))}<span class="training-kind" data-kind="${g.kind}">${g.kind}</span></div><p class="training-when">${g.when}</p><p class="training-reason">${g.why}</p></li>`).join('')}</ol><p class="training-note">${tpU[ph].note}</p></div>`;
    h = h.slice(0, a4) + tphase('1') + tphase('2') + h.slice(b4); }
  // 운용·융합 역할·시험 예산
  { const a5 = h.indexOf('<tr><th scope="row">운용</th>'), b5 = h.indexOf('<tr><th scope="row">영입</th>');
    h = h.slice(0, a5) + row('운용', phases(['1', '2', '3'].map(k => sp(U.usageByPhase[k])))) + row('융합 역할', U.fusion) + h.slice(b5); }
  h = h.replace(/<tr data-goal-phase="1"><th scope="row">시험 예산<\/th><td>[^]*?<\/td><\/tr>/, `<tr data-goal-phase="1"><th scope="row">시험 예산</th><td>미보유 증서 기본 예산: 중급 1장(${money('500G')}/장) · 상급 1장(${money('3,000G')}/장) · 생략한 경유만큼 제외</td></tr>`);
  for (const w of ['워리어', '물리 보완', '빈칸일 때만', '선택 물리', 'HP·힘·수비']) if (h.includes(w)) fail('울턴드 카드에 옛 글 ' + w);
  if (h !== p.html) { p.html = h; CHANGED_PEOPLE.add(p.id); }
}
{
  // 리네 디트리히판 카드: 가디언 교체 안내 → 회복 담당.
  const p = rc.people.find(x => x.id === 'person-dietrich-rine') || fail('리네 카드'), before = p.html;
  p.html = p.html.split('수비 보완 성장판 · 회복 필요 전투는 가디언으로 교체 · 백마법 사용 불가').join(`수비 보완 성장판 · 백마법 사용 불가 · ${HEAL}`)
    .replace(new RegExp(` · 회복 필요 전투는 ${tok('가디언')}·<span class="skill-token"[^>]*><img[^>]*/>백마술<b class="rank-badge">B</b></span>로 교체`, 'gs'), ` · ${HEAL}`)
    .replace(new RegExp(`<li>리브로가 필요한 전투는 ${tok('가디언')}·<span class="skill-token"[^>]*><img[^>]*/>백마술<b class="rank-badge">B</b></span> · `, 'gs'), '<li>');
  if (/회복 필요 전투는|리브로가 필요한 전투는/.test(p.html)) fail('리네 카드 옛 글');
  if (p.html !== before) CHANGED_PEOPLE.add(p.id);
}
{
  // 울턴드 카이판 카드: 창술 A는 디트리히판에서 융합(필수).
  const p = rc.people.find(x => x.id === 'person-cai-ultand') || fail('울턴드 카이 카드'), before = p.html;
  p.html = p.html.replace(/<span class="skill-token"[^>]*><img[^>]*\/>창<b class="rank-badge">A<\/b><\/span>는 최종 <span class="class-token" data-class="홀리 랜서">[^]*?<\/small><\/span><\/span> 전까지 준비/g, `${skill('창술', 'A')}는 디트리히판(드래군)이 올리고 ${ULT_MERGE}`)
    .split('의 마력·마방과 디트리히 선택 물리판 비교 · 디트리히는 빈 출격 칸·지원·예산이 있을 때만').join(`의 마력·마방 + 디트리히 드래군판의 창술 A·HP·수비·마방 · ${ULT_MERGE} 필수`);
  if (/>창<b class="rank-badge">A<\/b><\/span>는 최종|선택 물리판/.test(p.html)) fail('울턴드 카이 카드 옛 글');
  if (p.html !== before) CHANGED_PEOPLE.add(p.id);
}
for (const id of CHANGED_PEOPLE) { const p = rc.people.find(x => x.id === id), q = dp.people.find(x => x.id === id) || fail('표시 카드 ' + id); q.tree = semantic(p.html); q.roles = clone(p.roles); }

// 10. 팀 화면 루트 편성(react-content teamSections.routes → display-parity teamSections·routeTeams)
{
  const goals = pg.routes, ready = JSON.parse(readFileSync('content/data/unit-readiness.json', 'utf8')).routes.dietrich, sel = JSON.parse(readFileSync('content/data/roster-selection.json', 'utf8')).routes.dietrich.people;
  const icon = { '검술': 'sword', '창술': 'lance', '도끼술': 'axe', '궁술': 'bow', '격투술': 'brawl', '흑마술': 'black-magic', '백마술': 'white-magic' };
  const classSpan = c => { const m = manifest[c] || fail('manifest ' + c); return `<span class="class-label"><img alt="" height="27" src="${m.file}" width="23"/><button class="class-name-button" data-class-icon="${m.file}" data-class-name="${c}" data-class-slug="${m.slug}" type="button">${c}</button><small>${m.tier}</small></span>`; };
  const weapons = c => `<span class="legacy-weapon-label">사용 가능 무기</span>${(manifest[c].weapons || []).map(w => `<span class="weapon secondary"><img alt="" height="22" src="assets/skills/${icon[w] || 'sword'}.webp" width="22"/>${w}</span>`).join('')}`;
  let h = rc.teamSections.routes;
  const panelRange = route => { const a = h.indexOf(`id="panel-${route}"`), next = h.indexOf('id="panel-', a + 10); return [a, next < 0 ? h.length : next]; };
  const phaseRange = (route, ph) => { const [a, b] = panelRange(route), s = h.indexOf(`data-content-phase="${ph}"`, a); if (s < 0 || s > b) fail(`팀 ${route} ${ph}부`); const e = h.indexOf('</ul></section>', s); return [s, e]; };
  const editLis = (route, ph, fn) => { const [s, e] = phaseRange(route, ph), seg = h.slice(s, e), i = seg.indexOf('<li class="unit'), lis = seg.slice(i).split(/(?=<li class="unit)/); h = h.slice(0, s) + seg.slice(0, i) + fn(lis).join('') + h.slice(e); };
  const nameOf = li => li.match(/<div class="name-line"><b>([^<]+)<\/b>/)?.[1];
  const lastP = (li, t) => li.replace(/<p>(?:(?!<\/p>).)*<\/p><\/div><\/li>$/s, `<p>${t}</p></div></li>`);
  const ultLi = ph => `<li class="unit keep" data-change="keep"><img alt="울턴드 초상화" class="face" loading="lazy" src="assets/portraits/c10.webp"/><div class="unit-text"><div class="name-line"><b>울턴드</b></div><p class="unit-role">${sel['울턴드'].reasons[ph]}</p>${classSpan(goals.dietrich['울턴드'][ph].classes.at(-1))}<div aria-label="병과 사용 가능 무기" class="weapons legacy-weapons">${weapons(goals.dietrich['울턴드'][ph].classes.at(-1))}</div><p>${goals.dietrich['울턴드'][ph].text}</p></div></li>`;
  for (const ph of ['1', '2']) {
    editLis('dietrich', ph, lis => {
      const out = lis.map(li => {
        const n = nameOf(li); if (!['디트리히', '에스메랄다', '파비오', '미카엘라', '우술라', '리네', '울턴드'].includes(n)) return li;
        const c = goals.dietrich[n][ph].classes.at(-1);
        let x = li.replace(/<span class="class-label">(?:(?!<\/span>).)*?<\/small><\/span>/s, classSpan(c)).replace(/(<div aria-label="병과 사용 가능 무기" class="weapons legacy-weapons">)(?:(?!<\/div>).)*<\/div>/s, `$1${weapons(c)}</div>`);
        x = lastP(x, goals.dietrich[n][ph].text);
        if (n === '미카엘라') x = x.replace(/<p class="unit-role">[^<]*<\/p>/, `<p class="unit-role">${ready['미카엘라'].reason}</p>`);
        if (n === '울턴드') x = x.replace(/<p class="unit-role">[^<]*<\/p>/, `<p class="unit-role">${sel['울턴드'].reasons[ph]}</p>`);
        return x;
      });
      if (!out.some(li => nameOf(li) === '울턴드')) out.splice(out.findIndex(li => nameOf(li) === '우술라') + 1, 0, ultLi(ph));
      return out;
    });
    // 후보 수
    { const [s, e] = phaseRange('dietrich', ph), seg = h.slice(s, e), count = (seg.match(/<li class="unit/g) || []).length; h = h.slice(0, s) + seg.replace(/<span class="count">\d+명 후보<\/span>/, `<span class="count">${count}명 후보</span>`) + h.slice(e); }
    // 카이 울턴드: 창술 A는 디트리히판에서 융합(필수).
    editLis('cai', ph, lis => lis.map(li => nameOf(li) === '울턴드' ? lastP(li, goals.cai['울턴드'][ph].text) : li));
  }
  // 디트리히 2부 편성 요약의 울턴드 줄.
  { const [a, b] = panelRange('dietrich'), seg = h.slice(a, b), re = /(<p><span class="reading-person"><img [^>]*src="assets\/portraits\/c10\.webp"[^>]*\/><b>울턴드<\/b><\/span>: )(?:(?!<\/p>).)*<\/p>/s;
    const to = `$1${renown(5)}·<span class="number-token support-token support-req">지원 3</span>로 6장 합류 뒤 ${cls('천익병')} → ${cls('드래군')}으로 1·2부 실제 출격(${skill('창술', 'A')}까지) · 3부 ${cls('홀리 랜서')} 시험 전 카이판에 융합(파편 300)</p>`;
    if (re.test(seg)) h = h.slice(0, a) + seg.replace(re, to) + h.slice(b); else if (!seg.includes('카이판에 융합(파편 300)</p>')) fail('디트리히 요약 울턴드'); }
  rc.teamSections.routes = h;
  dp.teamSections.routes.tree = semantic(h);
  const $ = cheerio(h, null, false);
  for (const route of ['dietrich', 'cai']) { const panel = $(`#panel-${route}`); dp.routeTeams[route] = { intro: { tree: semantic(panel.find('.route-intro').html() || '') }, parts: Object.fromEntries(['1', '2', '3'].map(part => [part, { tree: semantic(panel.find(`[data-content-phase="${part}"]`).html() || '') }])) }; }
}
W(RC, rc); W(DP, dp); W(PB, pb); W(OV, ov);

// 11. 검토 문서(L1)
edit('docs/final25-path-review-2026-12-03.md', [
  ['이 문서는 검토와 제안만 담는다. 사용자 지시("지금은 문서만 고친다")에 따라 공략 자료는 아직 고치지 않았다.', '처음에는 검토와 제안만 담았고, 사용자 승인 뒤 공략 자료에 반영했다(자료 반영 완료, 3행). 배포 전 검토(Fable 31차) 반영은 9절에 있다.'],
  ['| 울턴드 | 홀리 랜서 | 창술 A | 카이판 비숍·디트리히판 워리어 모두 창을 쓰지 않는다 | **1·2부에 창술 훈련 시작(S4)**. A까지 못 가면 3부에 마저 채운다 |', '| 울턴드 | 홀리 랜서 | 창술 A | 디트리히판을 천익병 → 드래군으로 바꿨다(8절, 승인). 날면서 창을 써 창술이 저절로 오른다 | **디트리히판을 창술 A까지 1·2부 실제 출격 유지**하고, 3부 홀리 랜서 시험 전에 카이판에 융합한다(파편 300). S4는 철회 |'],
  ['| 피아나 | 발키리움 | 기마술 D, 백마술 A | 디트리히판 트루바두르 시험 전에 기마술 D를 훈련한다 | S2로 확실히 채운다 |', '| 피아나 | 발키리움 | 기마술 D, 백마술 A | 시작 기마술 D라 트루바두르·발키리움 시험의 기마술 조건을 이미 채운다 | 없음(시작 기마술 D라 훈련 칸 불필요) |'],
  ['| S2 | 디트리히 기마·비행 9~12장 | 알렉산드라 + 이오(경기병) | 피아나(트루바두르 시험의 기마술 D)에게 준다. 지금은 8장 1회뿐이다. 그다음은 단테 디트리히판(B2) |', '| S2 | 디트리히 기마·비행 9~12장 | 알렉산드라 + 이오(경기병) | 우술라(전차병 시험의 기마술 D)·단테(트루바두르 시험의 기마술 D)에게 준다. 피아나는 시작 기마술 D라 훈련 칸이 필요 없다 |'],
  ['| S4 | 카이 중갑병 5~12장 | 카이·세테스·미카엘라(창이 저절로 오름) | 울턴드(창술, 홀리 랜서)를 넣는다 |', '| S4 | 카이 중갑병 5~12장 | 카이·세테스·미카엘라(창이 저절로 오름) | **철회**: 울턴드 창술은 디트리히판 드래군이 올린다(8절 승인). 카이판은 창 훈련이 필요 없다 |'],
  ['| S10 | 디트리히 기마·비행 남는 칸 | — | 우술라 재진행판 전차병 시험(기마술 D)을 피아나·단테 다음에 넣는다(8절) |', '| S10 | 디트리히 기마·비행 9~12장 | — | 우술라 재진행판 전차병 시험(기마술 D)을 단테와 함께 넣는다(8절) |'],
  ['그대로 맞는 배정: 세오도라 기마·비행 5~7장(세오도라는 병사라 경기병 전에 기마술 D가 필요하다), 카이 기마·비행 5~6장(카이·피터르가 아직 말을 타지 않는다), 디트리히 기마·비행 8장(피아나).', '그대로 맞는 배정: 세오도라 기마·비행 5~7장(세오도라는 병사라 경기병 전에 기마술 D가 필요하다), 카이 기마·비행 5~6장(카이·피터르가 아직 말을 타지 않는다).'],
  ['아래 "제안" 열은 사용자가 그대로 승인했다(울턴드 참고는 아직 미정).', '아래 "제안" 열은 사용자가 그대로 승인했다(울턴드도 승인).'],
  ['다만 천익병 시험 전에 비행술 D·창술 C를 훈련해야 한다. 디트리히 루트에서 울턴드가 맡는 역할도 확인이 필요하다. **질문**', '다만 천익병 시험 전에 비행술 D·창술 C를 훈련해야 한다. **승인(2026-12-03)**: 디트리히판은 천익병 → 드래군으로 1·2부 실제 출격하며 창술 A까지 올리고, 3부 홀리 랜서 시험 전에 카이판에 융합한다(파편 300).'],
  ['검을 그대로 쓰고 검술이 저절로 오른다. 주인공이라 다른 판과도 늘 무료로 합쳐진다. 옛 판의 사도 마스터 기술은 합쳐져 남는다 |', '검을 그대로 쓰고 검술이 저절로 오른다. 주인공이라 다른 판과도 늘 무료로 합쳐진다. 옛 판의 사도 마스터 기술은 같은 루트 재완료로 쌓여 남는다 |'],
  ['레인저는 옛 디트리히 판에서 이미 해금됐다.', '레인저가 열려 있으면 그대로, 아니면 명성 10 「도전자 모집! 필멸의 오우코」 클리어와 흥행 「신상품을 만들어 선보이고 싶다 4」 클리어로 연다.'],
  ['- 옛 디트리히 판의 병종은 개인 진행 기록(`progress/`)에서 읽었다. 이 문서를 커밋할 때는 그 기록을 공개 문서에 둘지 정해야 한다.', '- 옛 디트리히 판의 병종은 개인 진행 기록(`progress/`)에서 읽었다. 결정: docs/는 사이트에 나오지 않고 병종 이름만(레벨·수치 없음)이라 U25에 맞아 그대로 둔다.'],
]);
{
  const f = 'docs/final25-path-review-2026-12-03.md', s = readFileSync(f, 'utf8'), nl = s.includes('\r\n') ? '\r\n' : '\n';
  if (!s.includes('## 9. 배포 전 검토(Fable 31차) 반영')) {
    const add = `
## 9. 배포 전 검토(Fable 31차) 반영 · 2026-12-03

- 울턴드 디트리히판: 주술사(합류) → 천익병 → 드래군으로 1·2부 실제 출격(본대)하며 창술 A까지 올린다. 3부 홀리 랜서 시험 전에 기준 카이판에 융합한다(파편 300, 최종 25명이라 U60 허용). 중급 자격 기한은 합류(6장, 명성 5)에 맞춰 10장 종료 전.
- 에스메랄다 레다판: 3부 포트리스의 중갑술(중장술) C는 병사·중갑 보병 동안 저절로 오르고, 레다 중갑병 훈련(7~12장)으로 보탠다. 가디언 전직 전에 C를 확인한다.
- 주간 훈련 짝은 그 종류 기능의 1부 목표가 있는 두 사람만 둔다. 디트리히 기마·비행: 5장 에스메랄다·파비오, 6~7장 에스메랄다·울턴드, 8장 울턴드·파비오, 9~12장 우술라·단테. 세오도라 기마·비행 8~12장 릴리안·단테. 레다 마법병 5~12장 무우(백마술 C). 카이 보병 8~12장 티아라·로레타.
- 디트리히 리네는 헤비 아머라 백마법을 쓰지 않는다. 회복은 소피아·피아나·파비오가 맡는다.
- 피아나는 시작 기마술 D라 기마술 훈련 칸이 필요 없다.
`.replace(/\n/g, nl);
    writeFileSync(f, s.replace(`${nl}## 근거의 한계`, `${add}${nl}## 근거의 한계`));
  }
}

console.log('31차 검토 반영 완료 · 다시 만든 인물 카드:', [...CHANGED_PEOPLE].join(', ') || '없음');
