// 주간 훈련 틀(docs/canon-restructure-plan.md 2절·4단계): 장마다 종류별 짝·스승·대기 명단을 루트판에서 계산하고, 할 일 화면의 훈련 표를 만든다.
// 규칙과 손으로 정한 예외는 content/canon/training.json, 목표·경로·준비도·역할·전차병 경로는 루트판(content/canon/builds)에서 옛 모양으로 만들어 읽는다.
// 계산 결과를 파일에 저장하지 않는다(옛 content/data/weekly-training.json은 7단계까지 비교용). 화면(lib/canon/views.ts withTraining)과 검사(scripts/rules-check.mjs [U86])가 같은 함수를 쓴다.
// 짝 고르기 규칙(U86, 2026-12-03 사용자 결정. 옛 scripts/weekly-training-model.mjs를 옮김):
// 1. 그 종류 기능을 지금 병종으로 저절로 올리지 못하는 미달자(선택 목표·선택 출격 제외)를 먼저 앉힌다.
//    순서: 마감이 이른 사람 → 그 기능으로 이미 앉은 횟수가 적은 사람(같은 마감끼리 돌아가며) → 목표 종류(시험 필수·함께 준비·실전 추천·주력) → 목표 우선순위.
// 2. 남는 자리는 다른 미달자가 없을 때만 스승 또는 주력 무기 미달자. 스승은 그 기능을 첫 병종과 지금 병종 모두 실제로 쓰고(저절로 오름)
//    목표 등급이 배우는 사람과 같거나 높은 사람이다. 등급이 높은 사람 → 그 기능이 주력 목표인 사람 순.
// 3. 앉을 사람이 정말 없을 때만 1명이나 빈 칸. 피할 조(training.json avoidPairs, 토비아스+녹투라 전투병 조)는 피한다.
// 지금 병종: 중급 기한(unit-readiness middleBy)까지는 중급 병종 바로 앞 병종(중급 시험을 준비하며 쓰는 병종)을 5장부터 쓴다고 본다
//   (바꾸는 정확한 시점은 자료에 없다). 기한 뒤는 중급 병종이다.
// 중급 시험 기능을 그 앞 병종이 저절로 올리지 못하면, 기한이 지나도 그 기능으로 "모자란 등급 단계 수"(E→D 1번, E→C 2번 …)만큼
//   앉을 때까지는 저절로 안 오르는 미달자로 남는다(중급 병종이 되려면 그 기능이 먼저 있어야 하므로).
// 카이 루트 전차병 인물은 전차병 경로(옛 content/cai-charioteer.json)가 우선이다(경로·중급 병종·중급 시험을 그 경로에서 읽는다).
//   경로에서 중급 병종 뒤에 전차병이 오면(병사→경기병→전차병) 전차병 시험 기능도 그 바로 앞 병종 기준으로 세고, 마감은 12장(합류가 늦으면 합류 장)이다.
// 시험 기능(중급 시험·전차병 시험)이 목표 목록에 없으면 "시험 필수" 목표로 더해 계산한다(카이 전차병 인물은 cai-charioteer skills의 글).
// 가져오기는 타입과 순수 함수만(node가 바로 읽는다).
import type { Canon, TrainingFile } from '../schema.ts';
import { textOf, phaseGoalsRoutes, trainingPrioritiesRoutes, unitReadinessRoutes, rosterSelectionParts, caiCharioteerFile } from '../legacy-builds.ts';
import { yuphasClassesFile, classDetailsFile } from '../legacy.ts';
import { finalRosterFile } from '../legacy-team.ts';
import { skillKo } from './path.ts';
import { commaSpace } from './team.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = Record<string, any>;
export type TrainingTree = string | { tag: string; attrs: Record<string, string>; children: TrainingTree[] };
export type Goal = { skill: string; target: string; kind: string; when: string; why?: string; priority?: number };
export type Learner = { n: string; g: Goal; tier: number; dl: number; key: number[]; i?: number };
/** 장 하나의 한 종류(옛 weekly-training.json chapters 항목에서 계산 칸을 뺀 것). */
export type TrainingSlot = { type: string; skills: string[] };
export type Assignment = { pair: string[]; teacher?: string; alternates: string[]; learners: Learner[] };

const KIND: Record<string, number> = { '시험 필수': 0, '함께 준비': 1, '실전 추천': 2, '주력': 3, '보조': 4 };
const RANKS = 'EDCBAS';
export const rank = (t: string) => RANKS.indexOf(String(t).replace(/.*→\s*/, '').trim()[0]);
const chOf = (t?: string) => +((t || '').match(/(\d+)장/)?.[1] || 12);
const cmp = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
const ko = (canon: Canon, id: string) => { const c = canon.characters.characters.find((x) => x.id === id); if (!c) throw new Error(`없는 인물 id: ${id}`); return c.ko; };
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** 장마다 표를 내는 칸: `<루트>:<장>` → 종류 목록(종류 순서·기능은 training.json types). */
export function trainingSlots(canon: Canon): Record<string, TrainingSlot[]> {
  const t = canon.training, slots = t.types.map((x) => ({ type: x.name, skills: x.skills.map((s) => skillKo(canon, s)) }));
  return Object.fromEntries(Object.keys(canon.builds).flatMap((r) => t.chapters.map((ch) => [`${r}:${ch}`, slots.map((s) => ({ ...s, skills: [...s.skills] }))])));
}

/** 짝 고르기 계산. 화면과 검사가 같은 것을 쓴다. */
export function weeklyModel(canon: Canon) {
  const tp: Any = plain(trainingPrioritiesRoutes(canon)), pg: Any = plain(phaseGoalsRoutes(canon)), ur: Any = plain(unitReadinessRoutes(canon)), rs: Any = plain(rosterSelectionParts(canon).routes);
  const caiFile: Any = plain(caiCharioteerFile(canon)), yc: Any = yuphasClassesFile(canon).classes, cd: Any = classDetailsFile(canon).classes, cai: Any = caiFile.people;
  const wt = trainingSlots(canon), t: TrainingFile = canon.training;
  // 지양 명단(팀 정본). 누조 같은 영입만 인물은 루트판 1부 역할 '수집'이라 아래 usable에서 빠진다.
  const avoid = new Set(finalRosterFile(canon).avoidDefault);
  // 기능 이름: 병종의 무기·이동 id = 기능 사전 id(ko), 별칭(중장술 → 중갑술)도 기능 사전에서.
  const skillName = new Map(canon.skills.skills.map((k) => [k.id, k.ko])), alias = new Map(canon.skills.skills.flatMap((k) => (k.aliases || []).map((a) => [a, k.ko] as [string, string])));
  const same = (s: string) => alias.get(s) ?? s;
  const avoidPairs = t.avoidPairs.map((p) => ({ type: p.type, key: p.pair.map((id) => ko(canon, id)).sort().join() }));
  const byKo: Any = Object.fromEntries(Object.values(yc).map((c: any) => [c.ko, c]));
  const uses = (cls: string, s: string) => { const c = byKo[cls]; return !!c && [...c.weapons, ...c.moves].map((w: string) => skillName.get(w)).includes(same(s)); };
  const charioteer = (r: string, n: string) => r === 'cai' && !!cai[n]?.['1']?.classes;
  const path = (r: string, n: string): string[] => (charioteer(r, n) && cai[n]['1'].classes) || pg[r]?.[n]?.['1']?.classes || [];
  const midClass = (r: string, n: string): string => { const P = path(r, n), m = ur[r]?.[n]?.middleClass; return P.includes(m) ? m : P.find((c) => cd[c]?.tier === '중급직') || (P.at(-1) as string); };
  const preClass = (r: string, n: string) => { const P = path(r, n), i = P.indexOf(midClass(r, n)); return i > 0 ? P[i - 1] : P[0]; };
  const midBy = (r: string, n: string) => Math.max(chOf(ur[r]?.[n]?.middleBy), ur[r]?.[n]?.joinTargetChapter ?? 1);
  const midExam = (r: string, n: string): string => { const u = ur[r]?.[n], m = midClass(r, n); if (u?.middleClass === m) return u.middleExam || ''; const c = cd[m]; return [c?.required, c?.choice].filter((x) => x && x !== '–').join(' · '); };
  // 중급 시험 기능 중 앞 병종이 저절로 올리지 못하는 것: [{ skill, rank }]. "A / B"는 하나만 있으면 되므로 둘 다 안 오를 때만, 목표가 있는 쪽을 센다.
  const midNeeds = (r: string, n: string) => { const goals: Goal[] = tp[r]?.[n]?.['1']?.goals || [], pre = preClass(r, n), out: { skill: string; rank: string }[] = [];
    for (const part of midExam(r, n).split(/\s*[·,]\s*/).filter(Boolean)) { const opts = part.split(/\s*\/\s*/).map((x) => x.match(/^(\S+)\s+([SABCDE])/)).filter((m): m is RegExpMatchArray => !!m).map((m) => ({ skill: same(m[1]), rank: m[2] }));
      if (!opts.length || opts.some((x) => uses(pre, x.skill))) continue; out.push(opts.find((x) => goals.some((g) => same(g.skill) === x.skill)) || opts[0]); }
    return out; };
  // 시험 기능 전부: 중급 시험(마감 중급 기한) + 카이 전차병 경로의 뒤 전차병 시험(마감 12장, 합류가 늦으면 합류 장).
  const examNeeds = (r: string, n: string) => { const out: { skill: string; rank: string; deadline: number; exam: string }[] = midNeeds(r, n).map((x) => ({ ...x, deadline: midBy(r, n), exam: midClass(r, n) })), P = path(r, n), i = P.indexOf('전차병');
    if (charioteer(r, n) && i > 0 && i > P.indexOf(midClass(r, n))) { const before = P[i - 1], c = cd['전차병'];
      for (const part of [c.required, c.choice].filter((x: string) => x && x !== '–').join(' · ').split(/\s*[·,]\s*/)) { const m = part.match(/^(\S+)\s+([SABCDE])/); if (m && !uses(before, m[1]) && !out.some((x) => x.skill === same(m[1]))) out.push({ skill: same(m[1]), rank: m[2], deadline: Math.max(12, ur[r]?.[n]?.joinTargetChapter ?? 1), exam: '전차병' }); } }
    return out; };
  const caiSkill = (s: string) => (caiFile.skills || []).find((k: Any) => same(k.skill) === s);
  // 계산에 쓰는 1부 목표: training-priorities 목표 + 목록에 없는 시험 기능("시험 필수", 카이 전차병 인물은 cai-charioteer skills 글).
  const goalsOf = (r: string, n: string): Goal[] => { const gs: Goal[] = [...(tp[r]?.[n]?.['1']?.goals || [])];
    for (const x of examNeeds(r, n)) if (!gs.some((g) => same(g.skill) === x.skill)) { const k = charioteer(r, n) ? caiSkill(x.skill) : null; gs.push({ skill: x.skill, target: x.rank, kind: '시험 필수', when: k?.when || `${x.exam} 시험 전`, why: k?.why || `${x.exam} 시험 조건`, priority: 0 }); }
    return gs; };
  const steps = (rk: string) => Math.max(1, RANKS.indexOf(rk) - RANKS.indexOf('E'));
  const current = (r: string, n: string, ch: number) => (ch <= midBy(r, n) ? preClass(r, n) : midClass(r, n));
  const auto = (r: string, n: string, ch: number, s: string) => uses(current(r, n, ch), s);
  const deadline = (r: string, n: string, s: string) => { const x = examNeeds(r, n).find((x) => x.skill === same(s)); return x ? x.deadline : midExam(r, n).split(/[\s·/,]+/).map(same).includes(same(s)) ? midBy(r, n) : 12; };
  const role = (r: string, n: string) => rs[r]?.people?.[n]?.roles?.['1'];
  const joined = (r: string, n: string, ch: number) => { const u = ur[r]?.[n]; return !!u && (u.joinTargetChapter ?? 1) <= ch; };
  const usable = (r: string, n: string, ch: number) => !avoid.has(n) && role(r, n) !== '수집' && joined(r, n, ch);
  const live = (g: Goal) => !/충족/.test(g.when) && g.kind !== '다른 루트';
  const banned = (e: TrainingSlot, a: string, b: string) => avoidPairs.some((p) => p.type === e.type && p.key === [a, b].sort().join());
  // 그 종류에서 가장 앞선 목표와 단계: 0 저절로 안 오르는 미달자, 1 저절로 오르는 미달자(주력 무기 등), 2 선택 목표·선택 출격.
  const learner = (r: string, n: string, ch: number, e: TrainingSlot, seats?: Any): Learner | null => { if (!usable(r, n, ch)) return null; let out: Learner | null = null; const need = examNeeds(r, n);
    for (const g of goalsOf(r, n)) { if (!e.skills.includes(g.skill) || !live(g)) continue;
      const sat = seats?.[n]?.[same(g.skill)] || 0, mn = need.find((x) => x.skill === same(g.skill)), stuck = !!mn && sat < steps(mn.rank);
      const a = auto(r, n, ch, g.skill) && !stuck, dl = deadline(r, n, g.skill), opt = g.kind === '선택' || role(r, n) === '선택';
      const tier = opt ? 2 : (!a && (dl >= ch || stuck)) ? 0 : 1, key = [tier, tier === 0 ? dl : 0, sat, KIND[g.kind] ?? 5, g.priority ?? 9];
      if (!out || cmp(key, out.key) < 0) out = { n, g, tier, dl, key }; }
    return out; };
  const teacherGoal = (r: string, t: string, s: string): Goal | undefined => (tp[r]?.[t]?.['1']?.goals || []).find((x: Goal) => x.skill === s && !/충족/.test(x.when));
  const teacherOk = (r: string, ch: number, e: TrainingSlot, t: string, l: Learner) => { const g = teacherGoal(r, t, l.g.skill); return !!g && usable(r, t, ch) && uses(path(r, t)[0], l.g.skill) && auto(r, t, ch, l.g.skill) && rank(g.target) >= rank(l.g.target) && !banned(e, l.n, t); };
  const learners = (key: string, e: TrainingSlot, seats?: Any): Learner[] => { const [r, c] = key.split(':'), ch = +c; return Object.keys(tp[r] || {}).map((n, i) => { const b = learner(r, n, ch, e, seats); return b && { ...b, i }; }).filter((x): x is Learner & { i: number } => !!x).sort((a, b) => cmp(a.key, b.key) || a.i - b.i); };
  function assign(key: string, e: TrainingSlot, seats?: Any): Assignment {
    const [r, c] = key.split(':'), ch = +c, names = Object.keys(tp[r] || {}), ls = learners(key, e, seats), pair: string[] = []; let teacher: string | undefined;
    if (ls.length) { const s1 = ls[0]; pair.push(s1.n); const rest = ls.slice(1).filter((x) => !banned(e, s1.n, x.n)), t0 = rest.find((x) => x.tier === 0);
      if (s1.tier === 0 && !t0) { const s = s1.g.skill, tg = (n: string) => teacherGoal(r, n, s) as Goal;
        const t = names.filter((n) => n !== s1.n && teacherOk(r, ch, e, n, s1)).sort((a, b) => rank(tg(b).target) - rank(tg(a).target) || (tg(a).kind === '주력' ? 0 : 1) - (tg(b).kind === '주력' ? 0 : 1) || names.indexOf(a) - names.indexOf(b))[0];
        if (t) { pair.push(t); teacher = t; } else if (rest.length) pair.push(rest[0].n); }
      else if (rest.length) pair.push((t0 || rest[0]).n); }
    return { pair, teacher, alternates: ls.map((x) => x.n).filter((n) => !pair.includes(n)).slice(0, 3), learners: ls };
  }
  // 루트마다 장 순서대로 배정하고, 앉은 사람의 그 종류 목표 기능마다 앉은 횟수를 센다.
  function plan(): Record<string, Record<string, Assignment>> {
    const out: Record<string, Record<string, Assignment>> = {}, byRoute: Record<string, string[]> = {};
    for (const k of Object.keys(wt)) (byRoute[k.split(':')[0]] ??= []).push(k);
    for (const [r, keys] of Object.entries(byRoute)) { const seats: Any = {};
      for (const k of keys.sort((a, b) => +a.split(':')[1] - +b.split(':')[1])) { out[k] = {};
        for (const e of wt[k]) { const a = assign(k, e, seats); out[k][e.type] = a;
          for (const n of a.pair) for (const g of goalsOf(r, n)) if (e.skills.includes(g.skill)) { const s = same(g.skill); (seats[n] ??= {})[s] = (seats[n][s] || 0) + 1; } } } }
    return out;
  }
  return { plan, assign, learners, teacherOk, auto, current, preClass, midClass, midNeeds, examNeeds, goalsOf, midBy, deadline, usable };
}

/** 장 하나의 종류별 줄(옛 weekly-training.json chapters 항목 모양): 짝·스승·대기 명단은 계산, 목적·주의는 training.json(예외 포함). */
export function trainingRows(canon: Canon, plan: Record<string, Record<string, Assignment>>, key: string) {
  const t = canon.training, [route, c] = key.split(':'), ch = +c, T = (s: string) => textOf(canon, s, 'training.json');
  return trainingSlots(canon)[key].map((e) => {
    const a = plan[key][e.type], over = t.purposeOverrides.find((o) => o.route === route && o.type === e.type && o.chapters.includes(ch));
    return { type: e.type, skills: e.skills, pair: a.pair, alternates: a.alternates, purpose: T(over?.purpose ?? t.purpose), limit: T(t.limit), ...(a.teacher ? { teacher: a.teacher } : {}) };
  });
}

const el = (tag: string, children: TrainingTree[], attrs: Record<string, string> = {}): TrainingTree => ({ tag, attrs, children });
/**
 * 할 일 화면의 '이번 장 · 매주 훈련 조' 표(표시 자료 트리 모양, 옛 content/derived/checklist.json과 같은 꼴).
 * faces: 얼굴 그림을 보이는 줄(training.json faces)의 사람 초상화 — 표시 자료는 그림을 묶음 얼굴 목록(portraits)으로 옮긴다.
 */
export function trainingSection(canon: Canon, plan: Record<string, Record<string, Assignment>>, route: string, ch: number) {
  const t = canon.training, tb = t.table, rows = trainingRows(canon, plan, `${route}:${ch}`);
  const faceTypes = new Set([...((t.faces as Record<string, { from: number; types: string[] }[]>)[route] || [])].filter((f) => f.from <= ch).sort((a, b) => b.from - a.from)[0]?.types || []);
  const skillIcon = new Map(canon.skills.skills.map((s) => [s.ko, s.icon]));
  const portrait = new Map(canon.characters.characters.map((c) => [c.ko, c.portrait]));
  const faces: { src: string; name: string }[] = [];
  const person = (n: string) => el('span', [el('b', [n])]);
  const prose = (s: string) => el('p', [s], { 'data-readable-group': 'prose' });
  const body = rows.map((r) => {
    if (faceTypes.has(r.type)) for (const n of [...r.pair, ...r.alternates]) { const src = portrait.get(n); if (src && !faces.some((f) => f.src === src)) faces.push({ src, name: n }); }
    const pair = el('div', [...r.pair.map(person), ...(r.teacher ? [el('small', [`${tb.teacher} ${r.teacher}`])] : [])]);
    return el('tr', [
      el('th', [el('span', [r.type]), el('div', r.skills.map((s) => el('span', [el('img', [], { alt: '', src: skillIcon.get(s) as string }), s])))]),
      el('td', [pair, prose(commaSpace(r.purpose)), el('div', [el('b', [tb.alternates]), ...r.alternates.map(person)])]),
    ]);
  });
  const tree = el('section', [
    el('h4', [tb.heading]), prose(tb.intro),
    el('table', [el('thead', [el('tr', [el('th', [tb.typeColumn]), el('th', [t.pairRule])])]), el('tbody', body)]),
    prose(tb.footer), el('button', [tb.sourceButton.label], { 'data-reference-url': tb.sourceButton.url }),
  ]);
  return { tree, faces };
}

/** 주간 훈련 규칙 한 줄(옛 weekly-training.json rule): 앞말 + 짝 규칙(표 머리와 같은 글) + 뒷말. */
export const trainingRule = (t: TrainingFile) => [`${t.ruleLead} ${t.pairRule}`, t.ruleTail].join(' · ');
/** 계산 잠금용 글: 장 열쇠·종류 순서로 정렬한 짝·스승·대기 명단 JSON(training.json lock = 이 글의 sha256). */
export function planLockText(plan: Record<string, Record<string, Assignment>>): string {
  const keys = Object.keys(plan).sort((a, b) => a.split(':')[0].localeCompare(b.split(':')[0]) || +a.split(':')[1] - +b.split(':')[1]);
  return JSON.stringify(keys.map((k) => [k, Object.entries(plan[k]).map(([type, a]) => [type, a.pair, a.teacher ?? null, a.alternates])]));
}
