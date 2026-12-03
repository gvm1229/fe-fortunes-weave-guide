// 주간 훈련 짝을 고르는 규칙(U86, 2026-12-03 사용자 결정). fix-review33·34 스크립트와 rules-check가 함께 쓴다.
// 1. 그 종류 기능을 지금 병종으로 저절로 올리지 못하는 미달자(선택 목표·선택 출격 제외)를 먼저 앉힌다.
//    순서: 마감이 이른 사람 → 그 기능으로 이미 앉은 횟수가 적은 사람(같은 마감끼리 돌아가며) → 목표 종류(시험 필수·함께 준비·실전 추천·주력) → 목표 우선순위.
// 2. 남는 자리는 다른 미달자가 없을 때만 스승 또는 주력 무기 미달자. 스승은 그 기능을 첫 병종과 지금 병종 모두 실제로 쓰고(저절로 오름)
//    목표 등급이 배우는 사람과 같거나 높은 사람이다. 등급이 높은 사람 → 그 기능이 주력 목표인 사람 순.
// 3. 앉을 사람이 정말 없을 때만 1명이나 빈 칸. 토비아스+녹투라 전투병 조는 피한다.
// 지금 병종: 중급 기한(unit-readiness middleBy)까지는 중급 병종 바로 앞 병종(중급 시험을 준비하며 쓰는 병종)을 5장부터 쓴다고 본다
//   (바꾸는 정확한 시점은 자료에 없다). 기한 뒤는 중급 병종이다.
// 중급 시험 기능을 그 앞 병종이 저절로 올리지 못하면, 기한이 지나도 그 기능으로 "모자란 등급 단계 수"(E→D 1번, E→C 2번 …)만큼
//   앉을 때까지는 저절로 안 오르는 미달자로 남는다(중급 병종이 되려면 그 기능이 먼저 있어야 하므로).
// 목표·경로·준비도·역할·전차병 경로는 루트판(content/canon/builds, 2026-12-04 2단계)에서 옛 모양으로 만들어 읽는다(lib/canon/legacy-builds.ts). 옛 파일은 읽지 않는다.
// 카이 루트 전차병 인물은 전차병 경로(옛 content/cai-charioteer.json)가 우선이다(경로·중급 병종·중급 시험을 그 경로에서 읽는다).
//   경로에서 중급 병종 뒤에 전차병이 오면(병사→경기병→전차병) 전차병 시험 기능도 그 바로 앞 병종 기준으로 세고, 마감은 12장(합류가 늦으면 합류 장)이다.
// 시험 기능(중급 시험·전차병 시험)이 목표 목록에 없으면 "시험 필수" 목표로 더해 계산한다(카이 전차병 인물은 cai-charioteer skills의 글).
import { readFileSync } from 'node:fs';
import { loadCanon } from '../lib/canon/load.ts';
import { canonRead } from './lib/canon-read.mjs';
import { yuphasClassesFile, classDetailsFile } from '../lib/canon/legacy.ts';
import { phaseGoalsRoutes, trainingPrioritiesRoutes, unitReadinessRoutes, rosterSelectionParts, caiCharioteerFile } from '../lib/canon/legacy-builds.ts';
const J = p => JSON.parse(readFileSync(p, 'utf8'));
// 지양 명단은 팀 정본(content/canon/team.json avoid, 2026-12-04 3단계)에서 만든 final-roster 모양.
let built;
/** 루트판에서 만든 옛 모양(한 번만 만든다). */
export function fromBuilds() {
  if (built) return built;
  const canon = loadCanon(), plain = v => JSON.parse(JSON.stringify(v));
  return (built = { tp: plain(trainingPrioritiesRoutes(canon)), pg: plain(phaseGoalsRoutes(canon)), ur: plain(unitReadinessRoutes(canon)), rs: plain(rosterSelectionParts(canon).routes), cai: plain(caiCharioteerFile(canon)), yc: yuphasClassesFile(canon).classes, cd: classDetailsFile(canon).classes });
}
const W = { sword: '검술', spear: '창술', axe: '도끼술', bow: '궁술', gauntlet: '격투술', black_magic: '흑마술', white_magic: '백마술' }, M = { infantry: '보병술', armor: '중갑술', riding: '기마술', flying: '비행술' };
const KIND = { '시험 필수': 0, '함께 준비': 1, '실전 추천': 2, '주력': 3, '보조': 4 };
const RANKS = 'EDCBAS';
export const rank = t => RANKS.indexOf(String(t).replace(/.*→\s*/, '').trim()[0]);
const same = s => s === '중장술' ? '중갑술' : s, chOf = t => +((t || '').match(/(\d+)장/)?.[1] || 12);
const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
export function weeklyModel(o = {}) {
  const B = fromBuilds(), tp = o.tp || B.tp, pg = o.pg || B.pg, ur = o.ur || B.ur, rs = o.rs || B.rs;
  const wt = o.wt || J('content/data/weekly-training.json').chapters;
  const yc = B.yc, cd = B.cd, cai = B.cai.people, avoid = new Set([...canonRead('content/data/final-roster.json').avoidDefault, '누조']);
  const byKo = Object.fromEntries(Object.values(yc).map(c => [c.ko, c]));
  const uses = (cls, s) => { const c = byKo[cls]; return !!c && [...c.weapons.map(w => W[w]), ...c.moves.map(m => M[m])].includes(same(s)); };
  const charioteer = (r, n) => r === 'cai' && !!cai[n]?.['1']?.classes;
  const path = (r, n) => (charioteer(r, n) && cai[n]['1'].classes) || pg[r]?.[n]?.['1']?.classes || [];
  const midClass = (r, n) => { const P = path(r, n), m = ur[r]?.[n]?.middleClass; return P.includes(m) ? m : P.find(c => cd[c]?.tier === '중급직') || P.at(-1); };
  const preClass = (r, n) => { const P = path(r, n), i = P.indexOf(midClass(r, n)); return i > 0 ? P[i - 1] : P[0]; };
  const midBy = (r, n) => Math.max(chOf(ur[r]?.[n]?.middleBy), ur[r]?.[n]?.joinTargetChapter ?? 1);
  const midExam = (r, n) => { const u = ur[r]?.[n], m = midClass(r, n); if (u?.middleClass === m) return u.middleExam || ''; const c = cd[m]; return [c?.required, c?.choice].filter(x => x && x !== '–').join(' · '); };
  // 중급 시험 기능 중 앞 병종이 저절로 올리지 못하는 것: [{ skill, rank }]. "A / B"는 하나만 있으면 되므로 둘 다 안 오를 때만, 목표가 있는 쪽을 센다.
  const midNeeds = (r, n) => { const goals = tp[r]?.[n]?.['1']?.goals || [], pre = preClass(r, n), out = [];
    for (const part of midExam(r, n).split(/\s*[·,]\s*/).filter(Boolean)) { const opts = part.split(/\s*\/\s*/).map(x => x.match(/^(\S+)\s+([SABCDE])/)).filter(Boolean).map(m => ({ skill: same(m[1]), rank: m[2] }));
      if (!opts.length || opts.some(x => uses(pre, x.skill))) continue; out.push(opts.find(x => goals.some(g => same(g.skill) === x.skill)) || opts[0]); }
    return out; };
  // 시험 기능 전부: 중급 시험(마감 중급 기한) + 카이 전차병 경로의 뒤 전차병 시험(마감 12장, 합류가 늦으면 합류 장).
  const examNeeds = (r, n) => { const out = midNeeds(r, n).map(x => ({ ...x, deadline: midBy(r, n), exam: midClass(r, n) })), P = path(r, n), i = P.indexOf('전차병');
    if (charioteer(r, n) && i > 0 && i > P.indexOf(midClass(r, n))) { const before = P[i - 1], c = cd['전차병'];
      for (const part of [c.required, c.choice].filter(x => x && x !== '–').join(' · ').split(/\s*[·,]\s*/)) { const m = part.match(/^(\S+)\s+([SABCDE])/); if (m && !uses(before, m[1]) && !out.some(x => x.skill === same(m[1]))) out.push({ skill: same(m[1]), rank: m[2], deadline: Math.max(12, ur[r]?.[n]?.joinTargetChapter ?? 1), exam: '전차병' }); } }
    return out; };
  const caiSkill = s => (B.cai.skills || []).find(k => same(k.skill) === s);
  // 계산에 쓰는 1부 목표: training-priorities 목표 + 목록에 없는 시험 기능("시험 필수", 카이 전차병 인물은 cai-charioteer skills 글).
  const goalsOf = (r, n) => { const gs = [...(tp[r]?.[n]?.['1']?.goals || [])];
    for (const x of examNeeds(r, n)) if (!gs.some(g => same(g.skill) === x.skill)) { const k = charioteer(r, n) ? caiSkill(x.skill) : null; gs.push({ skill: x.skill, target: x.rank, kind: '시험 필수', when: k?.when || `${x.exam} 시험 전`, why: k?.why || `${x.exam} 시험 조건`, priority: 0 }); }
    return gs; };
  const steps = rk => Math.max(1, RANKS.indexOf(rk) - RANKS.indexOf('E'));
  const current = (r, n, ch) => ch <= midBy(r, n) ? preClass(r, n) : midClass(r, n);
  const auto = (r, n, ch, s) => uses(current(r, n, ch), s);
  const deadline = (r, n, s) => { const x = examNeeds(r, n).find(x => x.skill === same(s)); return x ? x.deadline : midExam(r, n).split(/[\s·/,]+/).map(same).includes(same(s)) ? midBy(r, n) : 12; };
  const role = (r, n) => rs[r]?.people?.[n]?.roles?.['1'];
  const joined = (r, n, ch) => { const u = ur[r]?.[n]; return !!u && (u.joinTargetChapter ?? 1) <= ch; };
  const usable = (r, n, ch) => !avoid.has(n) && role(r, n) !== '수집' && joined(r, n, ch);
  const live = g => !/충족/.test(g.when) && g.kind !== '다른 루트';
  const banned = (e, a, b) => e.type === '전투병' && [a, b].sort().join() === ['녹투라', '토비아스'].sort().join();
  // 그 종류에서 가장 앞선 목표와 단계: 0 저절로 안 오르는 미달자, 1 저절로 오르는 미달자(주력 무기 등), 2 선택 목표·선택 출격.
  const learner = (r, n, ch, e, seats) => { if (!usable(r, n, ch)) return null; let out = null; const need = examNeeds(r, n);
    for (const g of goalsOf(r, n)) { if (!e.skills.includes(g.skill) || !live(g)) continue;
      const sat = seats?.[n]?.[same(g.skill)] || 0, mn = need.find(x => x.skill === same(g.skill)), stuck = !!mn && sat < steps(mn.rank);
      const a = auto(r, n, ch, g.skill) && !stuck, dl = deadline(r, n, g.skill), opt = g.kind === '선택' || role(r, n) === '선택';
      const tier = opt ? 2 : (!a && (dl >= ch || stuck)) ? 0 : 1, key = [tier, tier === 0 ? dl : 0, sat, KIND[g.kind] ?? 5, g.priority ?? 9];
      if (!out || cmp(key, out.key) < 0) out = { n, g, tier, dl, key }; }
    return out; };
  const teacherGoal = (r, t, s) => (tp[r]?.[t]?.['1']?.goals || []).find(x => x.skill === s && !/충족/.test(x.when));
  const teacherOk = (r, ch, e, t, l) => { const g = teacherGoal(r, t, l.g.skill); return !!g && usable(r, t, ch) && uses(path(r, t)[0], l.g.skill) && auto(r, t, ch, l.g.skill) && rank(g.target) >= rank(l.g.target) && !banned(e, l.n, t); };
  const learners = (key, e, seats) => { const [r, c] = key.split(':'), ch = +c; return Object.keys(tp[r] || {}).map((n, i) => { const b = learner(r, n, ch, e, seats); return b && { ...b, i }; }).filter(Boolean).sort((a, b) => cmp(a.key, b.key) || a.i - b.i); };
  function assign(key, e, seats) {
    const [r, c] = key.split(':'), ch = +c, names = Object.keys(tp[r] || {}), ls = learners(key, e, seats), pair = []; let teacher;
    if (ls.length) { const s1 = ls[0]; pair.push(s1.n); const rest = ls.slice(1).filter(x => !banned(e, s1.n, x.n)), t0 = rest.find(x => x.tier === 0);
      if (s1.tier === 0 && !t0) { const s = s1.g.skill, t = names.filter(n => n !== s1.n && teacherOk(r, ch, e, n, s1)).sort((a, b) => rank(teacherGoal(r, b, s).target) - rank(teacherGoal(r, a, s).target) || (teacherGoal(r, a, s).kind === '주력' ? 0 : 1) - (teacherGoal(r, b, s).kind === '주력' ? 0 : 1) || names.indexOf(a) - names.indexOf(b))[0];
        if (t) { pair.push(t); teacher = t; } else if (rest.length) pair.push(rest[0].n); }
      else if (rest.length) pair.push((t0 || rest[0]).n); }
    return { pair, teacher, alternates: ls.map(x => x.n).filter(n => !pair.includes(n)).slice(0, 3), learners: ls };
  }
  // 루트마다 장 순서대로 배정하고, 앉은 사람의 그 종류 목표 기능마다 앉은 횟수를 센다.
  function plan() {
    const out = {}, byRoute = {};
    for (const k of Object.keys(wt)) (byRoute[k.split(':')[0]] ??= []).push(k);
    for (const [r, keys] of Object.entries(byRoute)) { const seats = {};
      for (const k of keys.sort((a, b) => +a.split(':')[1] - +b.split(':')[1])) { out[k] = {};
        for (const e of wt[k]) { const a = assign(k, e, seats); out[k][e.type] = a;
          for (const n of a.pair) for (const g of goalsOf(r, n)) if (e.skills.includes(g.skill)) { const s = same(g.skill); (seats[n] ??= {})[s] = (seats[n][s] || 0) + 1; } } } }
    return out;
  }
  return { plan, assign, learners, teacherOk, auto, current, preClass, midClass, midNeeds, examNeeds, goalsOf, midBy, deadline, usable };
}
