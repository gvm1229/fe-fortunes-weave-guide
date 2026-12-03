// 2026-12-03 사용자 승인: docs/final25-path-review-2026-12-03.md 1~8절(B1 철회, 8절 울턴드 천익병 → 드래군 승인)을 공략 자료에 반영한다.
// - 디트리히 재진행판: 옛 완료 자료와 성장 보정이 다른 병종(에스메랄다·울턴드 천익병 → 드래군, 디트리히 워리어, 미카엘라 레인저, 우술라 전차병, 파비오·단테 트루바두르).
// - 3부 최종 병종의 시험 조건을 1·2부 목표로 당기기, 우술라 궁술 S 주력·검술 A, 시로코 기마술 D 지우기 등 기능 목표.
// - 주간 훈련: 지금 병종으로 저절로 오르지 않는 사람에게 칸을 먼저 준다(자료와 할 일 화면 표를 함께).
// - 사용자 규칙 U85~U90.
// 여러 번 돌려도 같은 결과가 나오게 했다(이미 고친 곳은 건너뛴다).
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
// 원래 줄바꿈(CRLF/LF)과 들여쓰기를 지킨다.
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const fail = m => { throw new Error(m); };
const log = [];
// 글 바꾸기: 새 글이 이미 있으면 건너뛰고, 옛 글이 없으면 멈춘다.
const edit = (file, pairs) => { let s = readFileSync(file, 'utf8'); const nl = s.includes('\r\n') ? '\r\n' : '\n'; for (let [a, b] of pairs) { [a, b] = [a, b].map(t => t.replace(/\r?\n/g, nl)); if (s.includes(b)) continue; if (s.includes(a)) { s = s.split(a).join(b); log.push(`${file}: 고침`); } else fail(`${file}: 없음 "${a.slice(0, 50)}"`); } writeFileSync(file, s); };
const clone = o => JSON.parse(JSON.stringify(o));
const noDot = t => t.replace(/\.$/, '');
const firstSentence = t => noDot(t.split(/(?<=\.)\s+/)[0]);

const details = load('content/data/class-details.json').classes;

// 디트리히 재진행판 병종(1부·2부). 3부 최종 병종은 그대로.
const PLAN = {
  '에스메랄다': { 1: ['병사', '천익병', '드래군'], 2: ['드래군'] },
  '디트리히': { 1: ['투사', '브리건드', '워리어'], 2: ['워리어'] },
  '미카엘라': { 1: ['사냥병', '아처', '레인저'], 2: ['레인저'] },
  '우술라': { 1: ['사냥병', '전차병'], 2: ['전차병'] },
  '파비오': { 1: ['주술사', '샤먼', '트루바두르'], 2: ['트루바두르'] },
  '단테': { 1: ['주술사', '샤먼', '트루바두르'], 2: ['트루바두르'] },
  '울턴드': { 1: ['천익병', '드래군'], 2: ['드래군'] },
};
const TROUBADOUR_NOTE = '트루바두르 해금(명성 10 백발귀의 의뢰 + 흥행 「신상품을 만들어 선보이고 싶다 4」, 앞 루트에서 열면 이월) 전이면 샤먼으로 레벨업하고, 해금되면 바로 전직한다. 해금이 끝내 안 되면 바테스.';
const REPLAY_NOTE = '재진행판: 옛 디트리히 완료 자료와 성장 보정이 다른 병종으로 키운다. 재완료 능력치는 항목마다 높은 쪽이 파편 없이 쌓인다.';

// 1. 부별 목표(phase-goals)
{
  const f = 'content/data/phase-goals.json', d = load(f), R = d.routes, D = R.dietrich;
  const text = {
    '에스메랄다': ['비행술 D(훈련)·창술 C로 천익병 → 창술 B·비행술 C로 드래군 · 드래군 해금은 세오도라 1부 11장 군비증강 전부 달성(뒤 루트로 이월) · 권장 Lv35', '드래군에서 속도·마방 보완 · 창술 A·비행술 C 준비(날면서 창을 써 저절로 오름)'],
    '디트리히': ['검술 C로 브리건드 → 검술 B로 워리어 · 권장 Lv35 · 명성 8', '워리어에서 HP·힘·수비 보완 · 검술 A 준비(검을 써 저절로 오름)'],
    '미카엘라': ['궁술 D로 사냥병 → 궁술 C로 아처 → 궁술 B로 레인저 · 권장 Lv35 · 명성 8 · 레인저는 옛 디트리히 판에서 이미 해금(아니면 명성 10 「필멸의 오우코」 + 흥행 4)', '레인저에서 속도·기술·마방 보완 · 궁술 A 준비(활을 써 저절로 오름)'],
    '우술라': ['합류(명성 7) 뒤 사냥병에서 기마술 D(훈련)·궁술 C로 전차병', '전차병에서 기술·수비 보완 · 궁술 A 준비(활을 써 저절로 오름)'],
    '파비오': ['흑마술 C로 샤먼 → 기마술 D(훈련)·흑마술 B로 트루바두르 · 권장 Lv35', '트루바두르에서 마력·마방·수비 보완 · 흑마술 A 준비 · 해금이 끝내 안 되면 바테스'],
    '단테': ['흑마술 C로 샤먼 → 기마술 D(훈련)·흑마술 B로 트루바두르 · 권장 Lv35', '트루바두르에서 마력·마방·수비 보완 · 흑마술 A 준비 · 해금이 끝내 안 되면 바테스'],
    '울턴드': ['비행술 D·창술 C를 훈련해 천익병 → 창술 B·비행술 C로 드래군 · 날면서 창을 쓰면 창술이 저절로 오름', '드래군에서 HP·수비·마방 보완 · 3부 홀리 랜서의 창술 A 준비(저절로 오름)'],
  };
  const fusion = {
    '에스메랄다': '속도·마방 보완판(재진행) · 옛 판 헤비 아머의 수비는 그대로 남음',
    '디트리히': 'HP·힘 보완판(재진행) · 옛 판 사도의 속도·기술과 마스터 기술은 그대로 남음',
    '우술라': '세오도라 워리어(HP·힘·검)와 디트리히 재진행 전차병(기술·수비·활) · 옛 판 레인저의 속도·마방도 남음',
    '파비오': '마력·마방·수비판(재진행 트루바두르) · 옛 판 바테스 자료에 파편 없이 쌓임',
    '단테': '마력·마방·수비판(재진행 트루바두르) · 옛 디트리히 판에 파편 없이 쌓임 · 세오도라판과의 융합은 필수가 아니고 3부에 비교',
    '울턴드': '카이 비숍판의 마력·마방에 드래군의 HP·수비·마방과 창술을 더함. 파편을 무조건 쓰는 계획 아님.',
  };
  for (const [name, plan] of Object.entries(PLAN)) {
    const p = D[name] || fail('phase-goals ' + name);
    p['1'].classes = [...plan[1]]; p['1'].text = text[name][0];
    p['2'].classes = [...plan[2]]; p['2'].text = text[name][1];
    if (fusion[name]) p.fusion = fusion[name];
    const ULT_NOTE = '합류하면 비행술 D·창술 C를 훈련해 바로 천익병 시험을 본다. 둘 다 잘 오르는 기능이다.';
    const notes = (p['1'].pathNotes || []).filter(n => n !== REPLAY_NOTE && n !== TROUBADOUR_NOTE && n !== ULT_NOTE && !/워리어에 필요한 하급 시험/.test(n));
    if (name === '파비오' || name === '단테') notes.unshift(TROUBADOUR_NOTE);
    if (name !== '단테' && name !== '울턴드') notes.unshift(REPLAY_NOTE);
    if (name === '울턴드') notes.unshift(ULT_NOTE);
    p['1'].pathNotes = notes;
    if (name === '울턴드') p['1'].optionalClasses = [];
  }
  // 미카엘라 융합 글(루트마다 같은 문장).
  const oldMk = '카이 전차병·한혈마의 물리 능력 + 디트리히 워리어의 도끼·격투 기능. 궁술은 최종 주력이 아님.';
  const newMk = '카이 전차병의 기술·수비 + 디트리히 재진행 레인저의 속도·기술·마방 · 도끼·격투 기능은 옛 디트리히 판(워리어)에서 합쳐 받음.';
  for (const r of Object.values(R)) if (r['미카엘라']?.fusion === oldMk) r['미카엘라'].fusion = newMk;
  // 울턴드 카이판: 창은 디트리히판에서 받는다.
  for (const ph of ['1', '2']) { const t = R.cai['울턴드'][ph]; if (t?.text) t.text = t.text.replace('창 A는 최종 홀리 랜서 전까지 준비', '창술은 디트리히판(드래군)에서 저절로 올라 융합으로 받음'); }
  W(f, d);
}

// 2. 병종 경로 이유(class-path-reasons): 재진행판 경로를 병종 자료(profiles·class-details)로 새로 만든다.
{
  const f = 'content/data/class-path-reasons.json', d = load(f), P = d.profiles, D = d.routes.dietrich;
  const goals = JSON.parse(readFileSync('content/data/phase-goals.json', 'utf8')).routes.dietrich;
  const nextOf = (cls, phase) => { const c = details[cls] || fail('class-details ' + cls); return { phase, class: cls, previousClassRequired: false, previousMasterRequired: false, required: c.required, choice: c.choice, recommendedLevel: c.recommendedLevel, renown: c.renown, license: c.license, unlock: c.unlock, conditionNotes: clone(c.conditionNotes || []), source: c.source, optional: false, tier: c.tier }; };
  const step = (cls, label, reason, skip, next) => { const p = P[cls] || fail('profile ' + cls); return { class: cls, label, purposes: clone(p.purposes), reason, growthPoints: clone(p.growthPoints), movement: p.movement, masterPurpose: false, masterRequired: false, masterRewards: clone(p.masterRewards), skip, next, source: p.source, compact: { reason: firstSentence(reason), exceptions: [] } }; };
  const SKIP_FIRST = '합류 화면에서 보유 자격을 먼저 확인한다. 이미 가진 자격은 다시 시험 보지 않는다.', SKIP = '동급 대체 가능. 상위 자격 보유 시 생략한다.', SKIP2 = '보유 자격이면 재시험·하급 마스터 반복 없음.';
  const R = {
    '병사': '창을 쓰는 초반 전열. 비행술 D를 훈련해 천익병 시험을 준비한다.',
    '천익병E': '헤비 아머의 속도·마방 깎임을 없앤다(속도 0·마방 +5·HP +10). 날면서 창을 써 창술이 저절로 오른다.',
    '드래군E': '속도 +5·마방 +10·수비 +10·HP +15로 옛 헤비 아머 판의 약점을 메운다. 해금은 세오도라 1부 11장 군비증강 전부 달성이고 뒤 루트로 이월된다.',
    '투사': '초반 힘·HP를 보완하며 검·도끼·격투를 사용한다.',
    '브리건드': '힘을 보완하며 검을 계속 쓴다. 워리어 시험(검술 B)으로 가는 길이다.',
    '워리어': '옛 판 사도(속도·기술)와 다른 HP +20·힘 +20·수비 +5로 큰다. 검을 그대로 써 검술이 저절로 오르고, 사도 마스터 기술은 융합으로 남는다.',
    '사냥병M': '시작 궁술 D로 바로 시험을 본다. 활 전투로 궁술이 저절로 오른다.',
    '아처': '활 전투로 궁술을 올리고 기술·속도를 보완한다.',
    '레인저': '옛 워리어 판(HP·힘)과 다른 속도 +15·기술 +15·마방 +10으로 큰다. 도끼·격투는 옛 판에서 융합으로 받는다.',
    '사냥병U': '활 전투로 궁술을 올린다. 기마술 D를 훈련해 전차병 시험을 준비한다.',
    '전차병': '옛 레인저 판·세오도라 워리어 판과 다른 기술 +15·수비 +10으로 큰다(속도 -5). 활만 써 궁술이 저절로 오른다.',
    '주술사': '마법과 회복을 쓰는 초급 선택. 마력·마방을 보완한다.',
    '샤먼': '흑마법 횟수를 늘린다. 트루바두르 해금 전에는 샤먼으로 레벨업한다.',
    '트루바두르': '바테스(수비 -10)와 달리 마력 +15·마방 +15·수비 +5로 큰다. 해금되면 바로 전직하고, 끝내 안 열리면 바테스로 간다.',
    '천익병U': '날면서 창을 써 창술·비행술이 저절로 오른다. 시험 전 비행술 D·창술 C는 훈련으로 채운다.',
    '드래군U': 'HP +15·수비 +10·마방 +10으로 카이 비숍판과 다른 능력을 키운다. 창술이 저절로 올라 3부 홀리 랜서의 창술 A를 채운다.',
  };
  const key = (name, cls) => ({ '에스메랄다': { '천익병': '천익병E', '드래군': '드래군E' }, '울턴드': { '천익병': '천익병U', '드래군': '드래군U' }, '미카엘라': { '사냥병': '사냥병M' }, '우술라': { '사냥병': '사냥병U' } }[name]?.[cls] || cls);
  for (const [name, plan] of Object.entries(PLAN)) {
    const final = goals[name]['3'].classes[0] || fail('3부 병종 ' + name), why = c => R[key(name, c)] || fail('이유 ' + name + c);
    const p1 = plan[1], p2 = plan[2];
    D[name]['1'] = { mode: 'progression', steps: p1.map((c, i) => step(c, i === p1.length - 1 ? '이 부의 목표' : i === 0 ? (name === '울턴드' ? '첫 전직 · 시험 필요' : '합류 기준 · 유지 가능') : '선택 경유', why(c), i === 0 && name !== '울턴드' ? SKIP_FIRST : SKIP, i === p1.length - 1 ? nextOf(final, '3') : nextOf(p1[i + 1], '1'))), emptyReason: null };
    D[name]['2'] = { mode: 'progression', steps: p2.map(c => step(c, '현재 목표 유지', why(c), SKIP2, nextOf(final, '3'))), emptyReason: null };
  }
  W(f, d);
}

// 3. 육성 준비(unit-readiness): 준비 마감·레벨업 병종
{
  const f = 'content/data/unit-readiness.json', d = load(f), D = d.routes.dietrich;
  const set = (name, v) => Object.assign(D[name] || fail('readiness ' + name), v);
  set('에스메랄다', { floorLabel: 'Lv20·천익병', middleClass: '천익병', middleExam: '비행술 D · 검술 C / 창술 C', part1Skills: '창술 B · 비행술 D', growthClass: '드래군', battleClass: '드래군' });
  set('디트리히', { floorLabel: 'Lv20·브리건드', middleClass: '브리건드', middleExam: '검술 C / 도끼술 C', growthClass: '워리어', battleClass: '워리어' });
  set('미카엘라', { merge: '기준 카이판 · 속도·기술·마방(재진행 레인저)', reason: '기준 카이판 · 속도·기술·마방(재진행 레인저) · 도끼·격투는 옛 디트리히 판에서 합쳐 받음', floorLabel: 'Lv20·아처', middleClass: '아처', middleExam: '궁술 C', part1Skills: '궁술 B', growthClass: '레인저', battleClass: '레인저' });
  set('우술라', { floorLabel: 'Lv20·전차병', middleClass: '전차병', middleExam: '기마술 D · 궁술 C', part1Skills: '궁술 B · 기마술 D', growthClass: '전차병', battleClass: '전차병' });
  set('파비오', { part1Skills: '흑마술 B · 기마술 D', growthClass: '트루바두르', battleClass: '트루바두르' });
  set('단테', { part1Skills: '흑마술 B · 기마술 D', growthClass: '트루바두르', battleClass: '트루바두르' });
  set('울턴드', { merge: '기준 카이판 · 창술·HP·수비·마방(드래군)', reason: '기준 카이판 · 창술·HP·수비·마방(드래군) · 해당 성장·기능을 확보할 추가 판', floorLabel: 'Lv20·천익병', middleClass: '천익병', middleExam: '비행술 D · 검술 C / 창술 C', part1Skills: '비행술 D · 창술 C', growthClass: '드래군', battleClass: '드래군' });
  W(f, d);
}

// 4. 기능 목표(training-priorities)
{
  const f = 'content/data/training-priorities.json', d = load(f), R = d.routes;
  const g = (skill, target, kind, when, why, priority) => ({ skill, target, kind, when, why, priority });
  const D = R.dietrich;
  // 에스메랄다(디트리히): 중갑술 목표를 빼고 비행술.
  D['에스메랄다']['1'].goals = [
    g('비행술', 'D', '시험 필수', '천익병 시험 전', '천익병 시험 조건. 시작 E라 훈련으로 올린다.', 1),
    g('창술', 'B', '주력', '1부 드래군 시험 전', '천익병 시험의 창술 C는 저절로 채운다. 드래군 시험은 창술 B.', 2),
    g('지휘술', 'D', '선택', '주력·시험 조건을 채운 뒤', '장착 시 인접 적 필살 -5.', 3),
  ];
  D['에스메랄다']['2'].goals = [
    g('창술', 'A', '주력', '3부 포트리스 시험 전', '고유 창 2종을 계속 사용. 날면서 창을 써 저절로 오른다.', 1),
    g('비행술', 'C', '함께 준비', '드래군 시험 전', '드래군 시험 조건. 비행 병종이라 저절로 오른다.', 2),
    g('지휘술', 'D', '선택', '주력·시험 조건을 채운 뒤', '장착 시 인접 적 필살 -5.', 3),
  ];
  // 미카엘라(디트리히): 궁술. 도끼·격투는 옛 판에서 융합으로.
  const mkNote = '도끼·격투 기능은 옛 디트리히 판(워리어)에서 융합으로 받는다. 이 판은 레인저의 속도·기술·마방을 맡는다.';
  D['미카엘라']['1'].goals = [g('궁술', 'B', '주력', '1부 레인저 시험 전', '시작 궁술 D. 사냥병·아처·레인저에서 활을 써 저절로 오른다.', 1)]; D['미카엘라']['1'].note = mkNote;
  D['미카엘라']['2'].goals = [g('궁술', 'A', '주력', '3부 전', '레인저에서 활을 써 저절로 오른다.', 1)]; D['미카엘라']['2'].note = mkNote;
  // 우술라(디트리히): 전차병.
  D['우술라']['1'].goals = [
    g('기마술', 'D', '시험 필수', '전차병 시험 전', '전차병 시험 조건. 시작 E라 훈련으로 올린다.', 1),
    g('궁술', 'B', '주력', '1부 종료 전', '활을 써 저절로 오른다. 전차병 시험은 궁술 C.', 2),
  ];
  D['우술라']['2'].goals = [g('궁술', 'A', '주력', '3부 전', '전차병에서 활을 써 저절로 오른다.', 1)];
  // 파비오·단테(디트리히): 트루바두르 시험의 기마술 D.
  for (const name of ['파비오', '단테']) for (const ph of ['1', '2']) {
    const gs = D[name][ph].goals;
    if (!gs.some(x => x.skill === '기마술')) gs.splice(1, 0, g('기마술', 'D', '시험 필수', '트루바두르 시험 전', '트루바두르 시험 조건. 시작 E라 훈련으로 올린다.', 2));
    for (const x of gs) { if (x.skill !== '흑마술' && x.skill !== '기마술' && (x.priority ?? 9) < 3) x.priority = 3; if (x.skill === '백마술' && x.when === '바테스 운용 중') { x.when = '트루바두르·바테스 운용 중'; x.why = x.why.replace('바테스에서 사용.', '트루바두르·바테스에서 사용.'); } }
  }
  // 울턴드(디트리히): 천익병 → 드래군.
  D['울턴드']['1'].goals = [
    g('비행술', 'D', '시험 필수', '천익병 시험 전', '천익병 시험 조건. 잘 오르는 기능이라 훈련으로 빨리 채운다.', 1),
    g('창술', 'C', '시험 필수', '천익병 시험 전', '천익병 시험 조건. 합류 병종은 창을 쓰지 않아 훈련으로 채운다.', 2),
  ];
  D['울턴드']['1'].note = '천익병이 되면 창·비행이 전투로 저절로 오른다 · 카이 백마 기능은 이 판에서 반복하지 않음';
  D['울턴드']['2'].goals = [
    g('창술', 'B → A', '주력', '3부 홀리 랜서 시험 전', 'B는 드래군 시험, A는 홀리 랜서 시험. 날면서 창을 써 저절로 오른다.', 1),
    g('비행술', 'C', '함께 준비', '드래군 시험 전', '드래군 시험 조건. 비행 병종이라 저절로 오른다.', 2),
  ];
  D['울턴드']['2'].note = D['울턴드']['1'].note;
  // 울턴드(카이): 창은 디트리히판에서 융합으로 받는다.
  for (const ph of ['1', '2']) { const c = R.cai['울턴드'][ph]; c.goals = c.goals.filter(x => x.skill !== '창술'); c.note = '마력·마방 성장과 인접 회복 · 창술은 디트리히판(드래군)에서 저절로 올라 융합으로 받음 · 흑마 A·칼라드리오스 추가 육성 제외'; }
  // 리네(디트리히): 백마술은 세오도라 비숍판이 저절로 올린다. 2부 창술 A.
  for (const ph of ['1', '2']) D['리네'][ph].goals = D['리네'][ph].goals.filter(x => x.skill !== '백마술');
  Object.assign(D['리네']['2'].goals.find(x => x.skill === '창술'), { target: 'A', when: '3부 홀리 랜서 시험 전', why: '홀리 랜서 시험 조건. 헤비 아머가 창을 써 저절로 오른다.' });
  // 알렉산드라(세오도라·디트리히) 2부 검술 B.
  for (const r of ['theodora', 'dietrich']) R[r]['알렉산드라']['2'].goals.find(x => x.skill === '검술').target = 'B';
  // 미카엘라(카이) 2부 궁술 B.
  R.cai['미카엘라']['2'].goals.find(x => x.skill === '궁술').target = 'B';
  // 3부 시험 조건을 1·2부에 미리(기준 4).
  const addGoal = (route, name, phases, goal, at = 1) => { for (const ph of phases) { const gs = R[route][name][ph].goals; if (!gs.some(x => x.skill === goal.skill)) gs.splice(Math.min(at, gs.length), 0, clone(goal)); } };
  addGoal('leda', '카타냐', ['1', '2'], g('비행술', 'C', '시험 필수', '3부 성천익병 시험 전 · 1·2부에 미리', '성천익병 시험 조건. 사도는 날지 않아 저절로 오르지 않는다.', 2));
  addGoal('theodora', '단테', ['1', '2'], g('기마술', 'D', '시험 필수', '3부 발키리움 시험 전 · 1·2부에 미리', '발키리움 시험 조건. 바테스는 말을 타지 않아 저절로 오르지 않는다.', 2));
  addGoal('theodora', '세오도라', ['1'], g('기마술', 'D', '시험 필수', '경기병 시험 전', '경기병 시험 조건. 병사는 말을 타지 않아 훈련으로 올린다.', 2));
  R.theodora['세오도라']['1'].note = R.theodora['세오도라']['1'].note.replace('경기병 경로를 거칠 때는 기마술 D도 그 시험 전에 준비. ', '');
  addGoal('cai', '티아라', ['1', '2'], g('궁술', 'B', '함께 준비', '3부 무희 시험 전 · 1·2부에 미리', '무희 시험 조건(궁술 B 또는 검술 B). 비숍은 활을 쓰지 않아 훈련으로 올린다.'), 1);
  for (const ph of ['1', '2']) { const b = R.cai['티아라'][ph].goals.find(x => x.skill === '궁술'); Object.assign(b, { when: '3부 무희 시험 전 · 1·2부에 미리', why: '무희 시험 조건(궁술 B 또는 검술 B). 비숍은 활을 쓰지 않아 훈련으로 올린다.' }); }
  // 무우(레다): 백마술 C는 1·2부에 한다.
  for (const ph of ['1', '2']) Object.assign(R.leda['무우'][ph].goals.find(x => x.skill === '백마술'), { kind: '시험 필수', when: '1·2부에 미리(3부 더 갓 핸드 시험)', why: '더 갓 핸드의 시험 조건. 워리어는 백마법을 쓰지 않아 훈련으로 올린다.' });
  // 우술라 3부: 궁술 S 주력, 검술 A 함께 준비(사용자 결정: 활 주력, 검도 믿고 쓸 수 있게).
  for (const r of Object.values(R)) if (r['우술라']?.['3']) r['우술라']['3'].goals = [
    g('궁술', 'S', '주력', '3부 더 캘러미티 시험 전', '활 주력. 디트리히판 전차병이 활을 저절로 올린다.', 1),
    g('검술', 'A', '함께 준비', '3부 전', '검도 믿고 쓸 수 있게. 세오도라판 워리어가 검을 저절로 올린다.', 2),
  ];
  // 시로코: 디 아바타르는 백마술 S 또는 흑마술 S만 필요하다. 기마술 D 목표·메모를 지운다.
  for (const r of Object.values(R)) { const s = r['시로코']; if (!s) continue; for (const ph of ['1', '2', '3']) { const p = s[ph]; if (!p) continue;
    p.goals = p.goals.filter(x => x.skill !== '기마술');
    for (const x of p.goals) x.why = x.why.replace(/\s*기마술 D도 함께 필요\./, '');
    p.note = (p.note || '').replace(/\s*3부 기마술 D도 시험 전에 필요하며, 아래 별도 조건대로 준비\./, ''); } }
  W(f, d);
}

// 5. 주간 훈련(weekly-training) + 할 일 화면의 훈련 표(react-content)
{
  const f = 'content/data/weekly-training.json', d = load(f), C = d.chapters;
  const CHANGED = new Set();
  const set = (keys, type, pair, alternates) => { for (const k of keys) { CHANGED.add(`${k}|${type}`); const e = (C[k] || fail(k)).find(x => x.type === type) || fail(k + type); e.pair = [...pair]; e.alternates = [...alternates]; } };
  const R = (route, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${route}:${a + i}`);
  set(R('theodora', 8, 10), '기마·비행', ['릴리안', '라이선더'], ['단테', '세오도라', '로레타']);
  set(R('theodora', 11, 12), '기마·비행', ['단테', '라이선더'], ['릴리안', '세오도라', '로레타']);
  set(R('leda', 7, 8), '기마·비행', ['카타냐', '버커니어'], ['피아나', '레다', '무우']);
  set(R('leda', 9, 12), '기마·비행', ['하르빈', '카타냐'], ['피아나', '버커니어', '레다']);
  set(['leda:6'], '마법병', ['무우', '시로코'], ['피아나', '올림피아', '레다']);
  set(['dietrich:8'], '기마·비행', ['울턴드', '이오'], ['에스메랄다', '파비오']);
  set(R('dietrich', 9, 12), '기마·비행', ['우술라', '이오'], ['울턴드', '단테', '파비오']);
  set(R('dietrich', 6, 8), '중갑병', ['울턴드', '에스메랄다'], ['이오', '미카엘라', '디트리히']);
  set(R('dietrich', 9, 10), '마법병', ['단테', '피아나'], ['파비오', '소피아', '카타냐']);
  set(R('cai', 7, 8), '기마·비행', ['로레타', '그자람'], ['미카엘라', '피터르', '카이']);
  set(R('cai', 9, 12), '기마·비행', ['미카엘라', '그자람'], ['로레타', '피터르', '카이']);
  set(['cai:5'], '보병', ['티아라', '미카엘라'], ['피터르', '그자람', '카이']);
  set(['cai:7'], '보병', ['로레타', '티아라'], ['미카엘라', '그자람']);
  // 디트리히 기마·비행 5~7장은 그대로(이오 + 에스메랄다, 이제 천익병 시험의 비행술 D).
  W(f, d);

  // 화면 표: 1부 루트 단계의 'N장 ·' 묶음마다, 같은 종류 줄의 짝·대기 명단을 자료와 같게 쓴다.
  const RC = 'content/source/react-content.json', rc = load(RC);
  // 얼굴 그림이 있는 표는 그림을 그대로 둔다(이름마다 같은 그림 태그).
  const faces = new Map(); for (const st of rc.stages) for (const b of st.blocks) for (const x of b.html.matchAll(/<span class="training-person">(<img [^>]*\/>)<b>([^<]+)<\/b>/g)) faces.set(x[2], x[1]);
  // 그 줄에 이미 있던 이름은 원래 조각을 그대로 쓰고, 새 이름만 그 줄의 꼴(그림 있음·없음)을 따른다.
  let withImg = false, own = new Map();
  const person = n => own.get(n) || `<span class="training-person">${withImg ? faces.get(n) || fail('얼굴 ' + n) : ''}<b>${n}</b></span>`;
  let rows = 0;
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
  if (rows < 50) fail('훈련 표 줄 수 ' + rows);
  W(RC, rc);
}

// 6. 할 일(playbook): 디트리히 준비 마감·기능 줄, 2부 미카엘라 글, 11/3 메모
{
  const PB = 'content/data/playbook.json', RC = 'content/source/react-content.json', OV = 'content/display-overrides.json';
  const pb = load(PB), rc = JSON.parse(readFileSync(RC, 'utf8')), ov = load(OV); raw[RC] = readFileSync(RC, 'utf8');
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const allActions = () => pb.groups.flatMap(g => g.actions);
  const blockOf = id => rc.stages.flatMap(s => s.blocks).find(b => b.html.includes(`data-task-id="${id}"`)) || fail('rc ' + id);
  const setText = (id, text) => {
    const a = allActions().find(x => x.id === id) || fail(id);
    if (ov.actions[id] !== undefined) { ov.actions[id] = text; return; }
    if (a.text === text) return;
    const b = blockOf(id), s = b.html.lastIndexOf('<li', b.html.indexOf(`data-task-id="${id}"`)), e = b.html.indexOf('</li>', s), item = b.html.slice(s, e);
    if (!/<img/.test(item) && item.split(esc(a.text)).length - 1 === 2) { b.html = b.html.slice(0, s) + item.split(esc(a.text)).join(esc(text)) + b.html.slice(e); a.text = text; }
    else ov.actions[id] = text;
  };
  const mid = (ch, name, what) => `${ch}장 종료 전까지 ${name}의 Lv20·${what} 확인 · 이미 중급 이상·Lv20이면 이 단계 추가 육성 생략 · 늦은 합류의 이미 지난 레벨은 되돌리지 않음`;
  const skills = (name, what) => `${name}의 ${what}를1부12장 주 전투 전까지 준비 · 출격하지 않는 예약 인물도 투기장·여관 훈련 유지`;
  setText('ready-dietrich-dietrich--readiness-middle', mid(8, '디트리히', '브리건드'));
  setText('ready-dietrich-esmeralda--readiness-middle', mid(8, '에스메랄다', '천익병(비행술 D·창술 C)'));
  setText('ready-dietrich-mikaela--readiness-middle', mid(8, '미카엘라', '아처'));
  setText('ready-dietrich-ultand--readiness-middle', mid(8, '울턴드', '천익병(비행술 D·창술 C)'));
  setText('ready-dietrich-ursula--readiness-middle', mid(9, '우술라', '전차병(기마술 D·궁술 C)'));
  setText('ready-dietrich-esmeralda--readiness-skills', skills('에스메랄다', '창술 B · 비행술 D'));
  setText('ready-dietrich-mikaela--readiness-skills', skills('미카엘라', '궁술 B'));
  setText('ready-dietrich-ultand--readiness-skills', skills('울턴드', '비행술 D · 창술 C'));
  setText('ready-dietrich-ursula--readiness-skills', skills('우술라', '궁술 B · 기마술 D'));
  setText('ready-dietrich-fabio--readiness-skills', skills('파비오', '흑마술 B · 기마술 D'));
  setText('ready-dietrich-dante--readiness-skills', skills('단테', '흑마술 B · 기마술 D'));
  setText('team-cai-war--3', '카이판 미카엘라는 한혈마·전차병 성장 자료를 유지한다. 도끼·격투 기능은 옛 디트리히 완료 자료(워리어)에서 합쳐 받고, 디트리히 재진행판은 레인저로 속도·기술·마방을 맡는다.');
  // 11/3 메모: 우술라는 전차병(중급), 파비오·단테는 트루바두르.
  { const g = pb.groups.find(x => x.id === 'di-22') || fail('di-22'), notes = clone(ov.notes['di-22'] || g.notes), n = notes.find(x => /우술라 레인저|트루바두르/.test(x.text)) || fail('di-22 메모');
    n.text = '리네 가디언, 파비오·단테 트루바두르(해금이 안 되면 바테스)를 Lv35에서 합격시킵니다. 우술라는 전차병(중급)으로 키웁니다.'; ov.notes['di-22'] = notes; }
  W(PB, pb); W(RC, rc); W(OV, ov);
}

// 7. 루트 편성 카드(display-parity routeTeams): 디트리히 1·2부 병종·무기·목표 글
{
  const DP = 'content/display-parity.json', dp = load(DP), manifest = JSON.parse(readFileSync('assets/classes/manifest.json', 'utf8')).classes;
  const goals = JSON.parse(readFileSync('content/data/phase-goals.json', 'utf8')).routes.dietrich, ready = JSON.parse(readFileSync('content/data/unit-readiness.json', 'utf8')).routes.dietrich;
  const icon = { '검술': 'sword', '창술': 'lance', '도끼술': 'axe', '궁술': 'bow', '격투술': 'brawl', '흑마술': 'black-magic', '백마술': 'white-magic' };
  const el = (tag, attrs, children) => ({ tag, attrs, children });
  const walk = (n, f) => { if (typeof n === 'string') return; f(n); n.children.forEach(c => walk(c, f)); };
  for (const part of ['1', '2']) {
    const lis = []; dp.routeTeams.dietrich.parts[part].tree.forEach(n => walk(n, e => { if (e.tag === 'li' && e.children.some(c => c.tag === 'img')) lis.push(e); }));
    for (const name of ['디트리히', '에스메랄다', '파비오', '미카엘라', '우술라']) {
      const li = lis.find(l => JSON.stringify(l.children.find(c => c.tag === 'div')?.children[0]).includes(`"${name}"`)); if (!li) continue;
      const body = li.children.find(c => c.tag === 'div'), cls = goals[name][part].classes.at(-1), m = manifest[cls] || fail('manifest ' + cls);
      const ps = body.children.filter(c => c.tag === 'p'), span = body.children.find(c => c.tag === 'span'), wdiv = body.children.find(c => c.attrs?.['aria-label'] === '병과 사용 가능 무기');
      span.children = [el('img', { alt: '', src: m.file }, []), el('button', { 'data-class-icon': m.file, 'data-class-name': cls, 'data-class-slug': m.slug }, [cls]), el('small', {}, [m.tier])];
      wdiv.children = [wdiv.children[0], ...(m.weapons || []).map(w => el('span', {}, [el('img', { alt: '', src: `assets/skills/${icon[w] || 'sword'}.webp` }, []), w]))];
      ps.at(-1).children = [goals[name][part].text];
      if (name === '미카엘라') ps[0].children = [ready[name].reason];
    }
  }
  W(DP, dp);
}

// 8. 다른 자료의 같은 내용
{
  const f = 'content/data/multi-route-audit.json', d = load(f);
  const es = d.reviewedRows.find(r => r.name === '에스메랄다'), mk = d.reviewedRows.find(r => r.name === '미카엘라');
  Object.assign(es.current.find(c => c.route === 'dietrich'), { phase2: ['드래군'], currentPurpose: '속도·마방 보완(재진행)' });
  es.purposes = es.purposes.map(p => p.startsWith('디트리히:') ? '디트리히: 재진행판은 천익병 → 드래군의 속도·마방 축. 옛 판 헤비 아머의 수비+30% 축은 그대로 남음.' : p);
  const mkPurpose = '카이 전차병의 기술·수비 + 디트리히 재진행 레인저의 속도·기술·마방 · 도끼·격투 기능은 옛 디트리히 판(워리어)에서 합쳐 받음.';
  for (const c of mk.current) { c.currentPurpose = mkPurpose; if (c.route === 'dietrich') c.phase2 = ['레인저']; }
  mk.purposes = mk.purposes.map(p => p.startsWith('디트리히:') ? '디트리히: 옛 판 워리어의 도끼·격투, 재진행 레인저의 속도·기술·마방.' : p);
  W(f, d);
}
{
  const f = 'content/character-copy.json', d = load(f), r = d.routeReasons;
  Object.assign(r, {
    'dietrich:미카엘라': '디트리히를 다시 진행할 때 레인저로 키워 속도·기술·마방을 보탭니다. 도끼·격투 기능은 옛 디트리히 완료 자료에서 합쳐 받습니다.',
    'dietrich:울턴드': '천익병 → 드래군으로 키워 창술과 HP·수비·마방을 보탭니다. 3부 홀리 랜서에 필요한 창술 A가 여기서 저절로 오릅니다.',
    'dietrich:단테': '트루바두르가 열려 있으면 트루바두르로 키웁니다. 세오도라의 단테와 수비·기술 성장이 다릅니다. 융합은 3부에 비교해 정합니다.',
    'dietrich:에스메랄다': '디트리히를 다시 진행할 때 천익병 → 드래군으로 키워 속도와 마방을 보탭니다. 옛 디트리히 판의 헤비 아머 수비는 그대로 남습니다.',
    'dietrich:우술라': '디트리히를 다시 진행할 때 전차병으로 키워 기술과 수비를 보탭니다. 활은 전투로 저절로 오릅니다.',
    'dietrich:파비오': '디트리히를 다시 진행할 때 트루바두르가 열려 있으면 트루바두르로 키워 수비를 보탭니다. 안 열려 있으면 샤먼으로 레벨업하다가 바테스로 갑니다.',
  });
  W(f, d);
}

// 9. 사용자 규칙 U85~U90
{
  const f = 'docs/user-rules.md'; let s = readFileSync(f, 'utf8');
  if (!s.includes('| U85 |')) {
    const i = s.indexOf('| U84 |'); if (i < 0) fail('U84 줄');
    const e = s.indexOf('\n', i), nl = s[e - 1] === '\r' ? '\r\n' : '\n', C = '`scripts/rules-check.mjs`';
    const rows = [
      `| U85 | 융합의 목적은 능력치다. 루트판은 성장 보정이 다른 병종에 둔다. 기능은 융합으로 합쳐지므로 판끼리 겹쳐도 된다 | 12-03(사용자 승인: docs/final25-path-review-2026-12-03.md) | ${C} |`,
      `| U86 | 지금 병종이 쓰는 무기·이동은 전투로 저절로 오른다. 주간 훈련은 지금 병종으로 오르지 않는 사람에게 먼저 준다 | 12-03(사용자 승인) | ${C} |`,
      `| U87 | 3부 최종 병종의 시험 조건은 1·2부에 미리 채운다(낮은 등급은 1부 훈련으로, 높은 등급은 1·2부에 시작). 병종이 열리면 바로 전직해 성장 보정을 놓치지 않기 위해서다 | 12-03(사용자 승인) | ${C} |`,
      `| U88 | 우술라는 활 주력, 검도 믿고 쓸 수 있게 키운다(3부 궁술 S 주력·검술 A) | 12-03(사용자 결정) | ${C} |`,
      `| U89 | 병종 해금은 뒤 루트로 이월된다. 늦게 합류한 판도 해금 상태에 따라 병종을 다시 고려하고, 융합은 필수가 아니어도 3부 비교 대상으로 둔다 | 12-03(사용자 승인) | ${C} |`,
      `| U90 | 같은 루트를 다시 진행할 때는 옛 완료 자료와 성장 보정이 다른 병종을 고른다(재완료 능력치는 항목마다 높은 쪽이 파편 없이 쌓인다). 디트리히 재진행: 에스메랄다 천익병 → 드래군, 디트리히 워리어, 미카엘라 레인저, 우술라 전차병, 파비오·단테 트루바두르, 울턴드 천익병 → 드래군 | 12-03(사용자 승인) | ${C} |`,
    ];
    s = s.slice(0, e + 1) + rows.join(nl) + nl + s.slice(e + 1); writeFileSync(f, s); log.push(f + ' U85~U90');
  }
}

// 10. 결정 기록(지식 문서)
{
  const f = 'content/notes/knowledge/preferences.md', s = readFileSync(f, 'utf8');
  if (!s.includes('## 루트판 병종과 주간 훈련 · 2026-12-03')) writeFileSync(f, s.replace(/\s*$/, '\n') + `
## 루트판 병종과 주간 훈련 · 2026-12-03

- 융합의 목적은 능력치다. 루트판은 성장 보정이 다른 병종에 두고, 기능은 융합으로 합쳐지므로 판끼리 겹쳐도 된다. 같은 루트를 다시 진행하면 옛 완료 자료와 성장 보정이 다른 병종을 고른다(디트리히 재진행: 에스메랄다·울턴드 천익병 → 드래군, 디트리히 워리어, 미카엘라 레인저, 우술라 전차병, 파비오·단테 트루바두르).
- 지금 병종이 쓰는 무기·이동은 전투로 저절로 오르므로 주간 훈련은 저절로 오르지 않는 사람에게 먼저 준다. 3부 최종 병종의 시험 조건은 1·2부에 미리 채운다. 우술라는 활 주력, 검도 믿고 쓸 수 있게 키운다. 병종 해금은 뒤 루트로 이월된다(U85~U90).
출처: 2026-12-03 현재 대화 사용자 답 · docs/final25-path-review-2026-12-03.md
`);
}

// 11. 검토 문서 첫 줄
edit('docs/final25-path-review-2026-12-03.md', [['# 최종 25인 병종 경로·훈련 검토 (2026-12-03, 5차)\n', '# 최종 25인 병종 경로·훈련 검토 (2026-12-03, 5차)\n\n자료 반영: 2026-12-03 (scripts/apply-final25-path-review-20261203.mjs)\n']]);

console.log([...new Set(log)].join('\n'));
console.log('최종 25인 경로 검토 반영 완료');
