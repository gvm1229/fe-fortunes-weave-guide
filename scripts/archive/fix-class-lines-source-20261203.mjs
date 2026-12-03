// 2026-12-03: 디트리히 중급 자격 줄·11/3 메모(di-22)·카이2부 메모(team-cai-war--3)를 표시 대체 글 대신 원본 표시(react-content)에 넣는다.
// 대체 글은 원본 병종 그림·안내 칩을 지워 browser-check의 그림 수 검사에 걸린다. 다시 돌려도 같은 결과.
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const fail = m => { throw new Error(m); };
const yc = JSON.parse(readFileSync('content/data/yuphas-classes.json', 'utf8')).classes, cd = JSON.parse(readFileSync('content/data/class-details.json', 'utf8')).classes;
const slugOf = Object.fromEntries(Object.values(yc).map(c => [c.ko, c.slug]));
const SKILL = { 검술: 'sword', 창술: 'lance', 궁술: 'bow', 기마술: 'riding', 비행술: 'flying' };
const cls = k => { const s = slugOf[k] || fail('병종 ' + k), t = cd[k]?.tier || fail('등급 ' + k); return `<span class="class-token" data-class="${k}"><img alt="" aria-hidden="true" height="23" loading="lazy" src="assets/classes/${s}.webp" width="23"/><span class="class-label"><button aria-haspopup="dialog" aria-label="${k} 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/${s}.html" type="button">${k}</button><small class="tier-badge">${t}</small></span></span>`; };
const skill = (k, r) => `<span class="skill-token" data-skill-explicit="true"><img alt="" aria-hidden="true" height="19" loading="lazy" src="assets/skills/${SKILL[k]}.webp" width="19"/>${k}<b class="rank-badge">${r}</b></span>`;
const lv = n => `<span class="number-token level-token">Lv${n}</span>`;
const renown = n => `<span class="number-token renown-token renown-req">명성 ${n}</span>`;
// 조각 목록 → [글, html]. 조각: 문자열 | {c} 병종 | {s,r} 기능 | {lv} | {renown}
const build = parts => parts.reduce(([t, h], p) => typeof p === 'string' ? [t + p, h + p] : p.c ? [t + p.c, h + cls(p.c)] : p.s ? [t + `${p.s} ${p.r}`, h + skill(p.s, p.r)] : p.lv ? [t + `Lv${p.lv}`, h + lv(p.lv)] : [t + `명성 ${p.renown}`, h + renown(p.renown)], ['', '']);
const tail = [' 확인 · 이미 중급 이상·', { lv: 20 }, '이면 이 단계 추가 육성 생략 · 늦은 합류의 이미 지난 레벨은 되돌리지 않음'];
const ACTIONS = [
  ['ready-dietrich-dietrich--readiness-middle', ['8장 종료 전까지 디트리히의 ', { lv: 20 }, '·', { c: '브리건드' }, ...tail]],
  ['ready-dietrich-esmeralda--readiness-middle', ['8장 종료 전까지 에스메랄다의 ', { lv: 20 }, '·', { c: '천익병' }, '(', { s: '비행술', r: 'D' }, '·', { s: '창술', r: 'C' }, ')', ...tail]],
  ['ready-dietrich-mikaela--readiness-middle', ['8장 종료 전까지 미카엘라의 ', { lv: 20 }, '·', { c: '아처' }, ...tail]],
  ['ready-dietrich-ultand--readiness-middle', ['8장 종료 전까지 울턴드의 ', { lv: 20 }, '·', { c: '천익병' }, '(', { s: '비행술', r: 'D' }, '·', { s: '창술', r: 'C' }, ')', ...tail]],
  ['ready-dietrich-ursula--readiness-middle', ['9장 종료 전까지 우술라의 ', { lv: 20 }, '·', { c: '전차병' }, '(', { s: '기마술', r: 'D' }, '·', { s: '궁술', r: 'C' }, ')', ...tail]],
  ['team-cai-war--3', ['카이판 미카엘라는 한혈마·', { c: '전차병' }, ' 성장 자료를 유지한다. 도끼·격투 기능은 옛 디트리히 완료 자료(', { c: '워리어' }, ')에서 합쳐 받고, 디트리히 재진행판은 ', { c: '레인저' }, '로 속도·기술·마방을 맡는다.']],
];
const rc = load('content/source/react-content.json'), pb = load('content/data/playbook.json'), ov = load('content/display-overrides.json');
const blocks = rc.stages.flatMap(s => s.blocks || []), acts = pb.groups.flatMap(g => g.actions);
for (const [id, parts] of ACTIONS) {
  const [text, html] = build(parts);
  const b = blocks.find(b => typeof b.html === 'string' && b.html.includes(`data-task-id="${id}"`)) || fail('원본 없음 ' + id);
  const re = new RegExp(`(<input aria-label=")[^"]*(" [^>]*data-task-id="${id}"[^>]*/><div class="action-label"><span class="action-category">[^<]*</span><span class="action-text">)([^]*?)(</span></div></li>)`);
  if (!re.test(b.html)) fail('줄 모양 ' + id);
  b.html = b.html.replace(re, (m, a, c, _t, e) => a + text + c + html + e);
  (acts.find(a => a.id === id) || fail('할 일 없음 ' + id)).text = text;
  delete ov.actions[id];
}
// di-22 메모 첫 줄
{
  const [text, html] = build(['리네 ', { c: '가디언' }, ', 파비오·단테 ', { c: '트루바두르' }, '(해금이 안 되면 ', { c: '바테스' }, ')를 ', { lv: 35 }, '에서 합격시킵니다. 우술라는 ', { c: '전차병' }, '(중급)으로 키웁니다.']);
  const b = blocks.find(b => b.id === 'di-22') || fail('di-22');
  const re = /(<ul class="chapter-cautions"><li>)([^]*?)(<\/li>)/;
  if (!re.test(b.html)) fail('di-22 메모 모양');
  b.html = b.html.replace(re, (m, a, _t, e) => a + html + e);
  const g = pb.groups.find(g => g.id === 'di-22') || fail('di-22 할 일');
  if (g.notes?.[0]) g.notes[0].text = text;
  delete ov.notes['di-22'];
}
W('content/source/react-content.json', rc); W('content/data/playbook.json', pb); W('content/display-overrides.json', ov);
console.log('원본 표시로 옮김:', ACTIONS.length + 1);
