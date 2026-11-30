// Fable 검토 28 후속(한 번만 실행): 보우 나이트 문구를 덮어쓰기로 바꿔 3부 그림 수 검사가 실패했다(2026-12-01).
// 덮어쓰기 문구를 그대로 원본 HTML에 쓰고, 문장에 남는 병종·기술 이름에는 원본의 그림 조각을 붙인 뒤 덮어쓰기를 지운다.
// 이미 고친 줄(덮어쓰기 없음)은 건너뛰므로 다시 실행해도 같다.
import { readFileSync, writeFileSync } from 'node:fs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\r?\n$/.test(r) ? nl : '')); };
const PB = 'content/data/playbook.json', RC = 'content/source/react-content.json', OV = 'content/display-overrides.json';
const pb = load(PB), rc = load(RC), ov = load(OV);
const fail = m => { throw new Error(m); };
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const all = rc.stages.flatMap(s => s.blocks).map(b => b.html).join('');
const log = [];

// 1. 원본에 이미 있는 그림 조각을 이름별로 모은다(보우 나이트처럼 줄에 없던 병종도 다른 줄에서 복사).
const classToken = n => (all.match(new RegExp(`<span class="class-token" data-class="${n}">[\\s\\S]*?</small></span></span>`)) || fail('병종 조각 ' + n))[0];
const skillToken = (n, file, rank) => (all.match(new RegExp(`<span class="skill-token" data-skill-explicit="true"><img [^>]*src="assets/skills/${file}.webp"[^>]*/>${n}<b class="rank-badge">${rank}</b></span>`)) || fail('기술 조각 ' + n))[0];
const tokens = {
  '궁술 A': skillToken('궁술', 'bow', 'A'),
  '기마술 D': skillToken('기마술', 'riding', 'D'),
  'Lv45': '<span class="number-token level-token">Lv45</span>',
  '미니 보우 1': '<strong class="item-token">미니 보우 1</strong>',
  '질풍의 검': '<strong class="item-token">질풍의 검</strong>',
};
for (const n of ['보우 나이트', '마스터 아치', '포레스트 나이트', '소드 마스터', '섀도 시커', '전차병', '무희']) tokens[n] = classToken(n);
// 한 번에 바꿔 조각 안의 이름(단추 글·aria-label)을 다시 바꾸지 않는다. 긴 이름을 먼저 맞춘다.
const names = Object.keys(tokens).sort((a, b) => b.length - a.length);
const markup = text => esc(text).replace(new RegExp(names.join('|'), 'g'), m => tokens[m]);

// 2. 그림이 있던 행동 8개
const ids = ['team-p3-lilian--20261107-unlock', 'team-p3-lilian--20261107-exam', 'loretta-p3-archer--20261106-exam', 'loretta-p3-archer--20261106-hit', 'loretta-p3-archer--20261106-evade', 'team-p3-final25--20261106-bow-adept-17', 'team-p3-final25--20261106-bow-adept-21', 'team-p3-dance--5'];
for (const id of ids) {
  if (!Object.hasOwn(ov.actions, id)) { log.push('이미 처리 ' + id); continue; }
  const text = ov.actions[id];
  const a = pb.groups.flatMap(g => g.actions).find(x => x.id === id) || fail(id);
  const b = rc.stages.flatMap(s => s.blocks).find(x => x.html.includes(`data-task-id="${id}"`)) || fail('block ' + id);
  const s = b.html.lastIndexOf('<li', b.html.indexOf(`data-task-id="${id}"`)), e = b.html.indexOf('</li>', s), item = b.html.slice(s, e);
  if (!/<img/.test(item)) fail('그림 없는 줄 ' + id);
  const next = item.replace(/aria-label="[^"]*"/, `aria-label="${esc(text)}"`).replace(/<span class="action-text">[\s\S]*$/, `<span class="action-text">${markup(text)}</span></div>`);
  b.html = b.html.slice(0, s) + next + b.html.slice(e); a.text = text; delete ov.actions[id]; log.push('원본 ' + id);
}

// 3. 묶음 제목(h3)
const gid = 'team-p3-lilian-bow-knight-20261107';
if (Object.hasOwn(ov.groups, gid)) {
  const title = ov.groups[gid], g = pb.groups.find(x => x.id === gid) || fail('group ' + gid);
  const b = rc.stages.flatMap(s => s.blocks).find(x => x.id === gid) || fail('block ' + gid);
  const h3 = b.html.match(/<div class="group-heading"><h3>[\s\S]*?<\/h3>/) || fail('h3 ' + gid);
  b.html = b.html.replace(h3[0], `<div class="group-heading"><h3>${markup(title)}</h3>`); g.title = title; delete ov.groups[gid]; log.push('제목 원본 ' + gid);
} else log.push('이미 처리 ' + gid);

W(PB, pb); W(RC, rc); W(OV, ov);
console.log(log.join('\n'));
