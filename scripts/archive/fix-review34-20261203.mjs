// 2026-12-03 배포 전 Fable 재검토(34차) 지적 6건을 고친다(scripts/weekly-training-model.mjs·rules-check.mjs는 따로 직접 고침).
// - 주간 훈련: 같은 마감끼리 돌아가며 앉고, 중급 시험 기능이 모자란 사람은 기한 뒤에도 미달자로 남으며, 스승은 그 기능을 실제로 쓰는 사람.
//   지금 병종은 중급 병종 바로 앞 병종, 카이 전차병 인물은 cai-charioteer 경로(규칙: scripts/weekly-training-model.mjs 머리말).
// - 카타냐 디트리히 2부 예비: 인물 카드 역할·꼬리표·2부 글, 육성 준비·부별 목표의 2부 운용 글.
// - 1부 시작 인계 자료의 "마법 가능 리네".
// 여러 번 돌려도 같은 결과. 실행 뒤: node scripts/derive-checklist.mjs → node scripts/refresh-manifest.mjs → npm run verify
import { readFileSync, writeFileSync } from 'node:fs';
import { load as cheerio } from 'cheerio';
import { weeklyModel } from '../weekly-training-model.mjs';
const raw = {}; const load = p => { raw[p] = readFileSync(p, 'utf8'); return JSON.parse(raw[p]); };
const W = (p, v) => { const r = raw[p]; const nl = r.includes('\r\n') ? '\r\n' : '\n'; const ind = /^[[{]\r?\n/.test(r) ? 2 : 0; writeFileSync(p, JSON.stringify(v, null, ind).replace(/\n/g, nl) + (/\n$/.test(r) ? nl : '')); };
const fail = m => { throw new Error(m); };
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
const CAT2 = '2부 선택 보완 · 현재 전력 안정 뒤 실제 쓰는 경우만';

// 1. 카타냐(디트리히) 2부 예비: 육성 준비·부별 목표.
const UR = 'content/data/unit-readiness.json', ur = load(UR);
{ const C = ur.routes.dietrich['카타냐']; C.investmentLaneByPhase['2'] = CAT2; C.scheduleByPhase['2'] = CAT2; W(UR, ur); }
const PG = 'content/data/phase-goals.json', pg = load(PG);
{ const C = pg.routes.dietrich['카타냐']; C.usageByPhase['2'] = CAT2; if (C.investmentByPhase?.['2']?.startsWith('2부1장 준비')) C.investmentByPhase['2'] = CAT2; W(PG, pg); }
// 4. 1부 시작 인계 자료.
{ const f = 'content/data/starter-handoffs.json', s = readFileSync(f, 'utf8'); writeFileSync(f, s.split('소피아/피아나/마법 가능 리네의 회복 역할 보존').join('소피아/피아나/파비오의 회복 역할 보존')); if (readFileSync(f, 'utf8').includes('마법 가능 리네')) fail('인계 자료 마법 가능 리네'); }

// 2. 주간 훈련 짝(자료 + 할 일 표).
const WT = 'content/data/weekly-training.json', wt = load(WT);
const plan = weeklyModel({ ur: ur.routes, pg: pg.routes, wt: wt.chapters }).plan();
for (const [k, es] of Object.entries(wt.chapters)) for (const e of es) { const a = plan[k][e.type]; e.pair = a.pair; e.alternates = a.alternates; if (a.teacher) e.teacher = a.teacher; else delete e.teacher; }
W(WT, wt);
const RC = 'content/source/react-content.json', rc = load(RC), DP = 'content/display-parity.json', dp = load(DP);
{
  const faces = new Map(); for (const st of rc.stages) for (const b of st.blocks) for (const x of b.html.matchAll(/<span class="training-person">(<img [^>]*\/>)<b>([^<]+)<\/b>/g)) faces.set(x[2], x[1]);
  const pd = JSON.parse(readFileSync('content/data/people-display.json', 'utf8')), face = n => faces.get(n) || `<img alt="" height="26" loading="lazy" src="${pd[n]?.portrait || fail('얼굴 ' + n)}" width="22"/>`;
  let rows = 0;
  for (const route of ['theodora', 'leda', 'dietrich', 'cai']) for (const b of rc.stages.find(s => s.id === `${route}-plan`).blocks) {
    const ch = (b.title || '').match(/^(\d+)장/)?.[1]; if (!ch || !b.html.includes('training-pair')) continue;
    const entries = wt.chapters[`${route}:${ch}`]; if (!entries) continue;
    b.html = b.html.replace(/<tr><th><span class="readiness-badge training">([^<]+)<\/span>(?:(?!<\/tr>).)*<\/tr>/gs, tr => {
      const type = tr.match(/readiness-badge training">([^<]+)</)[1], e = entries.find(x => x.type === type); if (!e) return tr;
      rows++;
      const withImg = /<span class="training-person"><img /.test(tr) || !/<span class="training-person">/.test(tr), person = n => `<span class="training-person">${withImg ? face(n) : ''}<b>${n}</b></span>`;
      return tr.replace(/<div class="training-pair">(?:(?!<\/div>).)*<\/div>/s, `<div class="training-pair">${e.pair.map(person).join('')}${e.teacher ? `<small class="training-teacher">스승 ${e.teacher}</small>` : ''}</div>`)
        .replace(/(<div class="training-alternates"><b>[^<]*<\/b>)(?:(?!<\/div>).)*<\/div>/s, (m, head) => `${head}${e.alternates.map(person).join('')}</div>`);
    });
  }
  if (rows < 150) fail('훈련 표 줄 ' + rows);
}
// 3. 카타냐 디트리히 인물 카드: 역할 칸·꼬리표·2부 글을 편성 이유와 같게.
{
  const sel = JSON.parse(readFileSync('content/data/roster-selection.json', 'utf8')).routes.dietrich.people['카타냐'], p = rc.people.find(x => x.id === 'person-dietrich-catania') || fail('카타냐 카드');
  let h = p.html; const R = sel.roles;
  h = h.replace(/data-role1="[^"]*" data-role2="[^"]*" data-role3="[^"]*"/, `data-role1="${R['1']}" data-role2="${R['2']}" data-role3="${R['3']}"`);
  for (const ph of ['1', '2', '3']) h = h.replace(new RegExp(`<strong class="unit-role role-[^"]*" data-goal-phase="${ph}">[^<]*</strong>`), `<strong class="unit-role role-${R[ph]}" data-goal-phase="${ph}">${R[ph]}</strong>`);
  h = h.split('<span class="readiness-badge deadline">2부 본대 예약</span>').join('<span class="readiness-badge deadline">2부 예비</span>');
  h = h.replace(/(<th scope="row">선정 이유<\/th><td>(?:(?!<\/td>).)*?<div data-goal-phase="2">)[^<]*(<\/div>)/s, `$1${sel.reasons['2']}$2`);
  h = h.replace(/<div data-goal-phase="2">2부 실전 주력[^<]*<\/div>/g, `<div data-goal-phase="2">${CAT2}</div>`);
  p.roles = { ...R };
  if (h !== p.html) { p.html = h; const q = dp.people.find(x => x.id === p.id); q.tree = semantic(h); q.roles = { ...R }; }
}
W(RC, rc); W(DP, dp);
console.log('34차 검토 반영 완료');
