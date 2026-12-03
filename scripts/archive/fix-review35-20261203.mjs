// 2026-12-03 배포 전 Fable 재검토(35차) 지적 3건을 고친다(scripts/weekly-training-model.mjs·rules-check.mjs는 따로 직접 고침).
// - 카이판 녹투라(투사→전차병): 전차병 시험의 기마술 D·궁술 C를 1부 목표에 더한다. 카이·세테스(병사→경기병→전차병)는 뒤 전차병 시험의 궁술 C.
// - 주간 훈련 짝을 고친 규칙(시험 기능을 목표로 더하고 전차병 시험도 센다)으로 다시 계산한다.
// - 참고 문서 chapter-route-plan.md의 "마법 가능 리네".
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

// 1. 카이 전차병 인물의 시험 기능 목표(training-priorities, 카드·자료·훈련 표가 같게).
const TP = 'content/data/training-priorities.json', tpd = load(TP);
{
  const C = tpd.routes.cai, k = JSON.parse(readFileSync('content/cai-charioteer.json', 'utf8')).skills, of = s => k.find(x => x.skill === s);
  const add = (n, s, when) => { const gs = C[n]['1'].goals; if (gs.some(g => g.skill === s)) return; gs.push({ skill: s, target: of(s).target, kind: '시험 필수', when, why: of(s).why, priority: 0 }); gs.sort((a, b) => (a.priority ?? 9) - (b.priority ?? 9)); };
  add('녹투라', '기마술', '8장 종료 전 · Lv20 전차병 시험 전'); add('녹투라', '궁술', '8장 종료 전 · Lv20 전차병 시험 전');
  add('카이', '궁술', '12장 주 전투 전 · 전차병 시험 전'); add('세테스', '궁술', '12장 주 전투 전 · 전차병 시험 전');
  W(TP, tpd);
}
const ur = JSON.parse(readFileSync('content/data/unit-readiness.json', 'utf8')), pg = JSON.parse(readFileSync('content/data/phase-goals.json', 'utf8'));
// 2. 주간 훈련 짝(자료 + 할 일 표).
const WT = 'content/data/weekly-training.json', wt = load(WT);
const plan = weeklyModel({ tp: tpd.routes, ur: ur.routes, pg: pg.routes, wt: wt.chapters }).plan();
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
W(RC, rc); W(DP, dp);
// 3. 참고 문서(chapter-route-plan.md).
{ const f = 'content/notes/chapter-route-plan.md', s = readFileSync(f, 'utf8'); writeFileSync(f, s.split('소피아/피아나/마법 가능 리네의 회복 역할 보존').join('소피아/피아나/파비오의 회복 역할 보존')); if (readFileSync(f, 'utf8').includes('마법 가능 리네')) fail('chapter-route-plan 마법 가능 리네'); }
console.log('35차 검토 반영 완료');
