// 2026-12-03: 기능 준비 줄의 새 기능(기마술·비행술·궁술 등)을 표시 대체 글(display-overrides) 대신 원본 표시(react-content)에 넣는다.
// 대체 글은 원본 기능 그림(data-source-image)을 지워 design-lead-browser-check의 그림 수 검사에 걸린다. 다시 돌려도 같은 결과.
// 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const SLUG = { 검술: 'sword', 창술: 'lance', 도끼술: 'axe', 궁술: 'bow', 격투술: 'brawl', 기마술: 'riding', 비행술: 'flying', 흑마술: 'black-magic', 백마술: 'white-magic', 중갑술: 'armor' };
const TAIL = '를 1부 12장 주 전투 전까지 준비 · 출격하지 않는 예약 인물도 투기장·여관 훈련 유지';
// [id, 이름, [[기능, 등급, 덧붙임]]]
const LINES = [
  ['ready-theodora-theodora--readiness-skills', '세오도라', [['창술', 'B'], ['기마술', 'D', '(경기병 시험)']]],
  ['ready-theodora-dante--readiness-skills', '단테', [['흑마술', 'B'], ['기마술', 'D', '(3부 발키리움 시험을 미리)']]],
  ['ready-leda-catania--readiness-skills', '카타냐', [['검술', 'B'], ['비행술', 'C', '(3부 성천익병 시험을 미리, 2부까지)']]],
  ['ready-cai-tialla--readiness-skills', '티아라', [['백마술', 'B'], ['궁술', 'B', '(3부 무희 시험을 미리, 2부까지)']]],
  ['ready-dietrich-esmeralda--readiness-skills', '에스메랄다', [['창술', 'B'], ['비행술', 'D']]],
  ['ready-dietrich-mikaela--readiness-skills', '미카엘라', [['궁술', 'B']]],
  ['ready-dietrich-ultand--readiness-skills', '울턴드', [['비행술', 'D'], ['창술', 'C']]],
  ['ready-dietrich-ursula--readiness-skills', '우술라', [['궁술', 'B'], ['기마술', 'D']]],
  ['ready-dietrich-fabio--readiness-skills', '파비오', [['흑마술', 'B'], ['기마술', 'D']]],
  ['ready-dietrich-dante--readiness-skills', '단테', [['흑마술', 'B'], ['기마술', 'D']]],
];
const plain = (n, s) => `${n}의 ${s.map(([k, r, x]) => `${k} ${r}${x ? x : ''}`).join(' · ')}${TAIL}`;
const html = (n, s) => `${n}의 ${s.map(([k, r, x]) => `<span class="skill-token" data-skill-explicit="true"><img alt="" aria-hidden="true" height="19" loading="lazy" src="assets/skills/${SLUG[k]}.webp" width="19"/>${k}<b class="rank-badge">${r}</b></span>${x || ''}`).join(' · ')}${TAIL}`;
const rc = load('content/source/react-content.json'), pb = load('content/data/playbook.json'), ov = load('content/display-overrides.json');
const blocks = rc.stages.flatMap(s => s.blocks || []);
for (const [id, name, skills] of LINES) {
  const b = blocks.find(b => typeof b.html === 'string' && b.html.includes(`data-task-id="${id}"`)); if (!b) throw new Error('원본 없음 ' + id);
  const re = new RegExp(`(<input aria-label=")[^"]*(" [^>]*data-task-id="${id}"[^>]*/><div class="action-label"><span class="action-category">[^<]*</span><span class="action-text">)([^]*?)(</span></div></li>)`);
  if (!re.test(b.html)) throw new Error('줄 모양 ' + id);
  b.html = b.html.replace(re, (m, a, c, _t, e) => a + plain(name, skills) + c + html(name, skills) + e);
  const act = pb.groups.flatMap(g => g.actions).find(a => a.id === id); if (!act) throw new Error('할 일 없음 ' + id);
  act.text = plain(name, skills).replace('1부 12장', '1부12장');
  delete ov.actions[id];
}
W('content/source/react-content.json', rc); W('content/data/playbook.json', pb); W('content/display-overrides.json', ov);
console.log('기능 준비 줄', LINES.length, '개를 원본 표시로 옮김');
