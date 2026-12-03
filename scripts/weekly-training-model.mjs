// 주간 훈련 짝을 고르는 규칙(U86, 2026-12-03 사용자 결정). fix-review33 스크립트와 rules-check가 함께 쓴다.
// 1. 그 종류 기능을 지금 병종으로 저절로 올리지 못하는 미달자(선택 목표·선택 출격 제외)를 먼저, 마감이 이른 순으로 앉힌다.
// 2. 남는 자리는 다른 미달자가 없을 때만 스승(그 기능이 저절로 오르고 목표 등급이 같거나 높은 사람) 또는 주력 무기 미달자.
// 3. 앉을 사람이 정말 없을 때만 1명이나 빈 칸. 토비아스+녹투라 전투병 조는 피한다.
// 지금 병종: 중급 기한(unit-readiness middleBy) 전까지는 1부 경로 첫 병종, 그 뒤는 중급 병종.
import { readFileSync } from 'node:fs';
const J = p => JSON.parse(readFileSync(p, 'utf8'));
const W = { sword: '검술', spear: '창술', axe: '도끼술', bow: '궁술', gauntlet: '격투술', black_magic: '흑마술', white_magic: '백마술' }, M = { infantry: '보병술', armor: '중갑술', riding: '기마술', flying: '비행술' };
const KIND = { '시험 필수': 0, '함께 준비': 1, '실전 추천': 2, '주력': 3, '보조': 4 };
const RANKS = 'EDCBAS';
export const rank = t => RANKS.indexOf(String(t).replace(/.*→\s*/, '').trim()[0]);
const same = s => s === '중장술' ? '중갑술' : s, chOf = t => +((t || '').match(/(\d+)장/)?.[1] || 12);
const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
export function weeklyModel(o = {}) {
  const tp = o.tp || J('content/data/training-priorities.json').routes, pg = o.pg || J('content/data/phase-goals.json').routes, ur = o.ur || J('content/data/unit-readiness.json').routes, rs = o.rs || J('content/data/roster-selection.json').routes;
  const yc = J('content/data/yuphas-classes.json').classes, cai = J('content/cai-charioteer.json').people, avoid = new Set([...J('content/data/final-roster.json').avoidDefault, '누조']);
  const byKo = Object.fromEntries(Object.values(yc).map(c => [c.ko, c]));
  const current = (r, n, ch) => { const path = (r === 'cai' && cai[n]?.['1']?.classes) || pg[r]?.[n]?.['1']?.classes || [], u = ur[r]?.[n]; return ch <= chOf(u?.middleBy) ? path[0] : (u?.middleClass || path.at(-1)); };
  const auto = (r, n, ch, s) => { const c = byKo[current(r, n, ch)]; return !!c && [...c.weapons.map(w => W[w]), ...c.moves.map(m => M[m])].includes(same(s)); };
  const deadline = (r, n, s) => { const u = ur[r]?.[n]; return (u?.middleExam || '').split(/[\s·/,]+/).map(same).includes(same(s)) ? chOf(u.middleBy) : 12; };
  const role = (r, n) => rs[r]?.people?.[n]?.roles?.['1'];
  const joined = (r, n, ch) => { const u = ur[r]?.[n]; return !!u && (u.joinTargetChapter ?? 1) <= ch; };
  const usable = (r, n, ch) => !avoid.has(n) && role(r, n) !== '수집' && joined(r, n, ch);
  const live = g => !/충족/.test(g.when) && g.kind !== '다른 루트';
  // 그 종류에서 가장 앞선 목표와 단계: 0 저절로 안 오르는 미달자, 1 저절로 오르는 미달자(주력 무기 등), 2 선택 목표·선택 출격·마감 지남.
  const learner = (r, n, ch, e) => { if (!usable(r, n, ch)) return null; let out = null;
    for (const g of tp[r]?.[n]?.['1']?.goals || []) { if (!e.skills.includes(g.skill) || !live(g)) continue;
      const a = auto(r, n, ch, g.skill), dl = deadline(r, n, g.skill), opt = g.kind === '선택' || role(r, n) === '선택';
      const tier = opt ? 2 : (!a && dl >= ch) ? 0 : 1, key = [tier, tier === 0 ? dl : 0, KIND[g.kind] ?? 5, g.priority ?? 9];
      if (!out || cmp(key, out.key) < 0) out = { n, g, tier, dl, key }; }
    return out; };
  const banned = (e, a, b) => e.type === '전투병' && [a, b].sort().join() === ['녹투라', '토비아스'].sort().join();
  // 스승: 그 기능이 저절로 오르고 목표 등급이 배우는 사람과 같거나 높다.
  const teacherOk = (r, ch, e, t, l) => { const g = (tp[r]?.[t]?.['1']?.goals || []).find(x => x.skill === l.g.skill && !/충족/.test(x.when)); return !!g && usable(r, t, ch) && auto(r, t, ch, l.g.skill) && rank(g.target) >= rank(l.g.target) && !banned(e, l.n, t); };
  const learners = (key, e) => { const [r, c] = key.split(':'), ch = +c; return Object.keys(tp[r] || {}).map((n, i) => { const b = learner(r, n, ch, e); return b && { ...b, i }; }).filter(Boolean).sort((a, b) => cmp(a.key, b.key) || a.i - b.i); };
  function assign(key, e) {
    const [r, c] = key.split(':'), ch = +c, names = Object.keys(tp[r] || {}), ls = learners(key, e), pair = []; let teacher;
    if (ls.length) { const s1 = ls[0]; pair.push(s1.n); const rest = ls.slice(1).filter(x => !banned(e, s1.n, x.n)), t0 = rest.find(x => x.tier === 0);
      if (s1.tier === 0 && !t0) { const t = names.filter(n => n !== s1.n && teacherOk(r, ch, e, n, s1)).sort((a, b) => rank((tp[r][b]['1'].goals.find(g => g.skill === s1.g.skill)).target) - rank((tp[r][a]['1'].goals.find(g => g.skill === s1.g.skill)).target) || names.indexOf(a) - names.indexOf(b))[0];
        if (t) { pair.push(t); teacher = t; } else if (rest.length) pair.push(rest[0].n); }
      else if (rest.length) pair.push((t0 || rest[0]).n); }
    return { pair, teacher, alternates: ls.map(x => x.n).filter(n => !pair.includes(n)).slice(0, 3) };
  }
  return { assign, learner, learners, teacherOk, auto, current, deadline };
}
