// 한 번 쓰는 이전 스크립트(2026-12-04, 정본 재구성 2단계). 옛 파일 7개의 인물 칸을 루트판 content/canon/builds/<루트>.json으로 옮긴다.
//   node scripts/archive/make-builds-20261204.mjs
// 규칙(docs/canon-restructure-plan.md "2단계 작업 계획"):
//   - 같은 글이 여러 파일에 있으면 한 번만, 다를 때만 따로 칸. 계산 칸(lib/canon/templates/path.ts)은 계산과 다를 때만 손 글 칸.
//   - 계산과 다른 병종 이름이 그 인물 경로에 없는 병종이면 낡은 사본으로 보고 남기지 않는다(재생성 차이는 migration-allow.json).
//   - 카이 루트 전차병 4명: 경로는 cai-charioteer.json, 옛 경로에만 있던 병종을 말하는 기능 문장은 지운다(화면이 이미 지우던 문장, lib/character-data.ts 옛 drop).
//   - 글 속 인물·병종·기능·물품 이름은 참조로. 경로 밖 병종 참조는 {class:id:other}.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { goalWhen, middleClass, growthClass, mainSkills, floorLabel, examSkills, SKILLS_BY, pathClasses } from '../../lib/canon/templates/path.ts';

const r = f => JSON.parse(readFileSync(f, 'utf8'));
const D = f => r(`content/data/${f}.json`);
const canon = Object.fromEntries(['skills', 'classes', 'items', 'characters'].map(f => [f, r(`content/canon/${f}.json`)]));
const pg = D('phase-goals').routes, tp = D('training-priorities').routes, ur = D('unit-readiness').routes, rs = D('roster-selection'), rp = D('roster-plan'), cpr = D('class-path-reasons').routes, sh = D('starter-handoffs').routes;
const cai = r('content/cai-charioteer.json');

const charId = new Map(canon.characters.characters.map(c => [c.ko, c.id]));
const classId = new Map(canon.classes.classes.filter(c => c.ko).map(c => [c.ko, c.id]));
const skillId = new Map(canon.skills.skills.map(s => [s.ko, s.id]));
const need = (m, k, what) => { if (!m.has(k)) throw new Error(`${what} 없음: ${k}`); return m.get(k); };
const C = k => need(classId, k, '병종'), P = k => need(charId, k, '인물'), S = k => need(skillId, k, '기능');

// 이름 → 참조
const names = [];
for (const c of canon.characters.characters) names.push([c.ko, `c:${c.id}`]);
for (const c of canon.classes.classes) if (c.ko) names.push([c.ko, `class:${c.id}`]);
for (const s of canon.skills.skills) names.push([s.ko, `skill:${s.id}`]);
for (const i of canon.items.items) if (i.ko && i.ko === i.id) names.push([i.ko, `item:${i.id}`]);
names.sort((a, b) => b[0].length - a[0].length);
const ref = new Map(names);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAME = new RegExp(`(?<![가-힣A-Za-z])(${names.map(n => esc(n[0])).join('|')})( [SABCDE]\\+?(?![A-Za-z0-9]))?`, 'g');
/** 맨글 → 참조 글. 기능 바로 뒤 등급(" B")은 기능 참조에 넣는다. */
export function R(text) {
  if (text == null) return text;
  const safe = text.replace(/[{}]/g, m => m + m);
  return safe.replace(NAME, (m, name, rank) => { const k = ref.get(name); if (k.startsWith('skill:') && rank) return `{${k}:${rank.trim()}}`; return `{${k}}` + (rank || ''); });
}
const drop0 = v => v === undefined ? undefined : v;

const order = ['theodora', 'leda', 'dietrich', 'cai'];
const files = {};
let overrides = 0, stale = 0, marked = 0;
const lists = { stale: [], overrides: [] };
for (const route of order) {
  const records = [];
  const people = Object.keys(tp[route]);
  const plan = rp.find(x => x.id === route);
  for (const name of people) {
    const g = pg[route][name], t = tp[route][name], u = ur[route][name], s = rs.routes[route].people[name], row = plan.rows.find(x => x.name === name), steps = cpr[route][name];
    const ch = route === 'cai' ? cai.people[name] : undefined;
    const b = { character: P(name), kind: u.kind, final25: u.final25, base: u.baseRoute, merge: R(u.merge), fusion: R(g.fusion), usage: R(g.usage), reason: R(u.reason), swap: R(u.swapReason), exclusive: s.routeExclusive, floorRequired: u.floorRequired };
    b.sources = Object.fromEntries(Object.entries({ readiness: u.source, selection: s.source, training: t.source }).filter(([, v]) => v !== undefined));
    b.join = { chapter: u.joinTargetChapter, support: u.supportStartChapter, planning: u.joinIsPlanningTarget, plan: R(u.joinPlan), steps: u.joinSteps.map(R) };
    if (sh[route].starter.includes(name)) b.join.how = 'starter';
    else if (Object.hasOwn(sh[route].automatic, name)) { b.join.how = 'automatic'; if (sh[route].automatic[name] !== u.joinTargetChapter) throw new Error(`자동 합류 장 다름: ${route} ${name}`); }
    if (s.recruitDecision !== u.joinPlan) b.join.decision = R(s.recruitDecision);
    // 카이 전차병: 옛 경로에만 있던 병종(화면이 이미 지우던 문장의 기준, lib/character-data.ts 옛 drop)
    const finalClasses = g['3']?.classes || [];
    let staleNames = [];
    if (ch) {
      const allowed = new Set([...['1', '2'].flatMap(p => ch[p]?.classes || []), ...finalClasses]);
      staleNames = [...new Set(['1', '2', '3'].flatMap(p => [...(g[p]?.classes || []), ...(steps?.[p]?.steps || []).map(x => x.class)]))].filter(c => !allowed.has(c));
    }
    const drop = text => text.split(/(?<=\.)\s+/).filter(x => !staleNames.some(c => x.includes(c)) && !x.includes('현재 병종의 주력 무기')).join(' ');
    b.parts = {};
    for (const k of ['1', '2', '3']) {
      const gp = g[k] || {}, tk = t[k], cpart = steps[k];
      const path = (ch && k !== '3' ? ch[k].classes : gp.classes || []).map(C);
      const p = { role: s.roles[k], path };
      const next = ch && k === '2' ? ch['2'].next : gp.next;
      if (next !== undefined) p.next = C(next);
      p.text = R(gp.text);
      if (k === '1') { p.entry = { class: gp.entryClass == null ? null : C(gp.entryClass), tier: gp.entryTier, basis: R(gp.entryBasis) }; p.pathNotes = gp.pathNotes.map(R); }
      if (gp.qualificationsOnly) p.qualificationsOnly = gp.qualificationsOnly.map(C);
      if (gp.optionalClasses) p.optionalClasses = gp.optionalClasses.map(C);
      p.goals = tk.goals.map(x => {
        let when = x.when, why = x.why;
        if (ch) { when = drop(when) || `${finalClasses.at(-1) || '다음 병종'} 시험 전`; why = drop(why); }
        const out = { skill: S(x.skill), target: x.target, kind: x.kind };
        const m = when.match(/^(.+) 시험 전$/);
        if (m && classId.has(m[1])) out.deadline = `exam:${C(m[1])}`; else out.when = R(when);
        out.why = R(why);
        if (x.priority !== undefined) out.priority = x.priority;
        return out;
      });
      p.note = R(tk.note);
      p.use = R(g.usageByPhase[k]); p.start = R(u.starts[k]); p.stop = R(u.stops[k]); p.lane = R(u.investmentLaneByPhase[k]);
      p.mode = cpart.mode;
      if (Object.hasOwn(cpart, 'emptyReason')) p.emptyReason = R(cpart.emptyReason);
      p.steps = {};
      for (const st of cpart.steps) {
        const id = C(st.class);
        if (!path.includes(id)) continue; // 전차병 경로로 바뀌어 없어진 병종의 이유
        const o = { label: R(st.label), purposes: st.purposes.map(R), reason: R(st.reason), skip: R(st.skip), masterPurpose: st.masterPurpose, masterRequired: st.masterRequired };
        if (st.compact.reason !== st.reason.split(/\.\s*/)[0]) o.compact = R(st.compact.reason);
        if (st.compact.exceptions.length) o.exceptions = st.compact.exceptions.map(R);
        p.steps[id] = o;
      }
      // 계산과 다를 때만
      const invest = [u.starts[k], u.stops[k]].filter(Boolean).join(' · ');
      if (g.investmentByPhase[k] !== invest) { p.invest = R(g.investmentByPhase[k]); overrides++; }
      const inv = g.investmentByPhase[k];
      if (tk.investmentGate !== inv) { p.gate = R(tk.investmentGate); overrides++; }
      if (u.scheduleByPhase[k] !== g.usageByPhase[k]) { p.schedule = R(u.scheduleByPhase[k]); overrides++; }
      if (s.reasons[k] !== u.reason) { p.reason = R(s.reasons[k]); overrides++; }
      if (s.investmentByPhase[k] !== inv) { p.selectionInvest = R(s.investmentByPhase[k]); overrides++; }
      b.parts[k] = p;
    }
    // 1부 계산 칸
    const p1 = b.parts['1'], allowed = pathClasses(b);
    const ko = id => canon.classes.classes.find(c => c.id === id).ko;
    p1.middleBy = R(u.middleBy);
    if (u.skillsBy !== SKILLS_BY) { p1.skillsBy = R(u.skillsBy); overrides++; }
    const classOverride = (field, old, computed) => {
      if (ch) { if (old !== (computed == null ? null : ko(computed))) { stale++; lists.stale.push(`${route}/${name} ${field}(전차병 전 경로): ${old}`); } return; }
      if (old === (computed == null ? null : ko(computed))) return;
      if (old == null) { p1[field] = null; overrides++; lists.overrides.push(`${route}/${name} ${field}=null`); return; }
      const id = C(old);
      if (!allowed.has(id)) { stale++; lists.stale.push(`${route}/${name} ${field}: ${old} → ${computed == null ? null : ko(computed)}`); return; }
      p1[field] = id; overrides++; lists.overrides.push(`${route}/${name} ${field}=${old}`);
    };
    classOverride('middleClass', u.middleClass, middleClass(canon, p1));
    classOverride('growth', u.growthClass, growthClass(p1));
    classOverride('battle', u.battleClass, (() => { const g0 = growthClass(p1); return g0; })());
    const textOverride = (field, old, computed) => {
      if (old !== computed && ((ch && (field === 'middleExam' || /^Lv20·/.test(old || ''))) || (field === 'middleExam' && old?.replace(/, /g, ' · ') === computed))) { stale++; lists.stale.push(`${route}/${name} ${field}: ${old} → ${computed}`); return; }
      if (old !== computed) { p1[field] = old == null ? null : R(old); overrides++; lists.overrides.push(`${route}/${name} ${field}=${old}`); } };
    const mid = middleClass(canon, p1);
    textOverride('middleExam', u.middleExam, mid ? examSkills(canon, mid) : null);
    textOverride('floor', u.floorLabel, floorLabel(canon, p1));
    textOverride('skills', u.part1Skills, mainSkills(canon, p1));
    // 명단 줄
    if (row) {
      const pl = {};
      for (const k of ['aim', 'recruitment', 'preparation', 'pathMeaning', 'joinPolicy']) if (row[k] !== undefined) pl[k] = R(row[k]);
      if (row.lowerMasteryRequired !== undefined) pl.lowerMasteryRequired = row.lowerMasteryRequired;
      if (row.recruitmentMode !== undefined) pl.recruitmentMode = row.recruitmentMode;
      if (row.role !== s.roles['1']) { pl.role = row.role; overrides++; }
      if (row.roleReason !== u.reason) { pl.roleReason = R(row.roleReason); overrides++; }
      if (row.path.join() !== (ch ? ch['1'].classes : g['1'].classes).join()) { stale++; lists.stale.push(`${route}/${name} roster-plan path: ${row.path.join('>')} → ${(ch ? ch['1'].classes : g['1'].classes).join('>')}`); }
      b.plan = pl;
    }
    if (ch) b.charioteer = { dip: R(ch.advice.dip), part3: R(ch.advice.part3), ...(ch.reason ? { card: R(ch.reason.card), team: R(ch.reason.team) } : {}) };
    records.push(b);
  }
  // 명단에만 있는 인물(육성 칸 없음)
  for (const row of plan.rows) if (!people.includes(row.name)) {
    const pl = {};
    for (const k of ['aim', 'recruitment', 'preparation', 'pathMeaning', 'joinPolicy']) if (row[k] !== undefined) pl[k] = R(row[k]);
    if (row.lowerMasteryRequired !== undefined) pl.lowerMasteryRequired = row.lowerMasteryRequired;
    if (row.recruitmentMode !== undefined) pl.recruitmentMode = row.recruitmentMode;
    pl.role = row.role; pl.roleReason = R(row.roleReason); pl.path = row.path.map(C);
    records.push({ character: P(row.name), plan: pl });
  }
  // 경로 밖 병종 참조 표시
  for (const b of records) {
    const allowed = pathClasses(b);
    const mark = v => {
      if (typeof v === 'string') return v.replace(/\{class:([a-z0-9_-]+)\}/g, (m, id) => { if (allowed.has(id)) return m; marked++; return `{class:${id}:other}`; });
      if (Array.isArray(v)) return v.map(mark);
      if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mark(x)]));
      return v;
    };
    for (const k of Object.keys(b)) if (k !== 'character') b[k] = mark(b[k]);
    for (const p of Object.values(b.parts || {})) for (const g of p.goals || []) if (g.deadline?.startsWith('exam:') && !allowed.has(g.deadline.slice(5))) { g.when = `{class:${g.deadline.slice(5)}:other} 시험 전`; delete g.deadline; marked++; }
  }
  const rsr = rs.routes[route];
  const f = {
    note: `루트판(docs/canon-restructure-plan.md 2단계): ${plan.name} 루트의 인물 사본 한 건씩. 계산 칸은 lib/canon/templates/path.ts, 옛 파일 모양은 lib/canon/legacy-builds.ts.`,
    route,
    roster: { summaries: Object.fromEntries(Object.entries(rsr.summaries).map(([k, v]) => [k, R(v)])), part1Core: rsr.part1Core.map(P), part2Core: rsr.part2Core.map(P), part2Development: rsr.part2Development.map(P), capacities: rs.capacities[route],
      plan: { name: R(plan.name), count: R(plan.count), support: R(plan.support), omit: R(plan.omit), rows: plan.rows.map(x => P(x.name)) } },
  };
  if (plan.intro !== rsr.summaries['1']) throw new Error(`roster-plan intro가 summaries.1과 다름: ${route}`);
  if (route === 'cai') f.charioteer = { decided: R(cai.decided), source: cai.source, reason: R(cai.reason), excluded: cai.excluded.map(P), skills: cai.skills.map(k => ({ skill: S(k.skill), target: k.target, kind: R(k.kind), when: R(k.when), why: R(k.why) })), research: R(cai.research), part3: R(cai.part3), weaponNote: R(cai.weaponNote), alexandra: R(cai.alexandra) };
  f.records = records;
  files[route] = f;
}
mkdirSync('content/canon/builds', { recursive: true });
for (const [route, f] of Object.entries(files)) writeFileSync(`content/canon/builds/${route}.json`, JSON.stringify(f, null, 2) + '\n');
console.log(`루트판 ${Object.keys(files).length}개 · 인물 사본 ${Object.values(files).reduce((n, f) => n + f.records.length, 0)}건 · 손 글 칸 ${overrides} · 낡은 사본(남기지 않음) ${stale} · 경로 밖 병종 표시 ${marked}`);
console.log('낡은 사본:\n  ' + lists.stale.join('\n  '));
console.log('병종·글 손 결정:\n  ' + lists.overrides.join('\n  '));
