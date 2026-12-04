// 한 번 쓴 이전 스크립트(2026-12-04 4단계): 옛 content/data/chapter-gold.json·purchase-plan.json → content/canon/gold.json.
// 계산할 수 있는 칸(장 목표 target = 항목 합, afterScheduledSpend = 목표 − 정해진 지출(due), 항목 amount = unit × count,
// 축복 묶음 합계 packageTotal)은 저장하지 않는다. 글 속 인물·병종·기능·물품 이름은 참조로 바꾸고, 풀어서 원래 글과 같은지 확인한다.
// 정본을 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).
import { readFileSync, writeFileSync } from 'node:fs';
import { parseRefs, plainText } from '../../lib/canon/refs.ts';
import { loadCanon } from '../../lib/canon/load.ts';

const canon = loadCanon();
const J = p => JSON.parse(readFileSync(p, 'utf8'));
const gold = J('content/data/chapter-gold.json'), pp = J('content/data/purchase-plan.json');
const charId = new Map(canon.characters.characters.map(c => [c.ko, c.id]));
const P = k => { if (!charId.has(k)) throw new Error(`인물 없음: ${k}`); return charId.get(k); };

// 이름 → 참조(scripts/archive/make-team-20261204.mjs와 같은 규칙)
const names = [];
for (const c of canon.characters.characters) names.push([c.ko, `c:${c.id}`]);
for (const c of canon.classes.classes) if (c.ko) names.push([c.ko, `class:${c.id}`]);
for (const s of canon.skills.skills) names.push([s.ko, `skill:${s.id}`]);
for (const i of canon.items.items) if (i.ko && i.ko === i.id) names.push([i.ko, `item:${i.id}`]);
names.sort((a, b) => b[0].length - a[0].length);
const ref = new Map(names);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAME = new RegExp(`(?<![가-힣A-Za-z])(${names.map(n => esc(n[0])).join('|')})( [SABCDE]\\+?(?![A-Za-z0-9]))?`, 'g');
let converted = 0;
function R(text) {
  if (text == null) return text;
  const safe = text.replace(/[{}]/g, m => m + m);
  const out = safe.replace(NAME, (m, name, rank) => { const k = ref.get(name); if (k.startsWith('skill:') && rank) return `{${k}:${rank.trim()}}`; return `{${k}}` + (rank || ''); });
  if (plainText(parseRefs(out), canon) !== text) throw new Error(`참조로 바꾼 글이 원래와 다르다: ${text}`);
  if (out !== safe) converted++;
  return out;
}
const opt = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const item = i => { if (i.unit !== undefined && i.unit * i.count !== i.amount) throw new Error(`단가×수량 ≠ 금액: ${i.label}`); return opt({ label: R(i.label), amount: i.unit !== undefined ? undefined : i.amount, kind: i.kind, note: R(i.note), unit: i.unit, count: i.count }); };
const chapter = c => {
  const sum = c.items.reduce((s, i) => s + i.amount, 0), due = c.items.filter(i => i.kind === 'due').reduce((s, i) => s + i.amount, 0);
  if (c.target !== sum || c.afterScheduledSpend !== sum - due) throw new Error(`목표 계산이 다르다: ${c.anchor || c.chapter}`);
  return opt({ chapter: c.chapter, anchor: c.anchor, items: c.items.map(item), extras: c.extras.map(e => ({ label: R(e.label), amount: e.amount, note: R(e.note) })), notes: c.notes.map(R) });
};
if (pp.boons.firstTierPackage.reduce((s, x) => s + x.price, 0) !== pp.boons.packageTotal) throw new Error('packageTotal ≠ 묶음 합');
const { packageTotal, ...boons } = pp.boons;

const out = {
  note: '장별 골드·구매 계획 정본(docs/canon-restructure-plan.md 1절·4단계). 장 목표(target) = 항목 합, 지출 뒤(afterScheduledSpend) = 목표 − 정해진 지출(kind due), 항목 금액 = 단가 × 수량(unit·count가 있을 때), 축복 묶음 합계(packageTotal)는 저장하지 않고 계산한다(lib/canon/legacy-gold.ts). 옛 content/data/chapter-gold.json·purchase-plan.json과 표시 자료 records는 7단계까지 이 정본에서 다시 만든 것과 같아야 한다(scripts/canon-check.mjs).',
  reviewed: gold.reviewed, mode: gold.mode, unit: gold.unit, meaning: R(gold.meaning), rule: R(gold.rule),
  chapters: { ...Object.fromEntries(Object.entries(gold.routes).map(([r, l]) => [r, l.map(chapter)])), war: gold.war.map(chapter), part3: gold.part3.map(chapter) },
  starts: gold.starts, groupBudget: gold.groupBudget, warAnchor: gold.warAnchor, sources: gold.sources, assumptions: gold.assumptions.map(R),
  purchases: {
    version: pp.version, reviewed: pp.reviewed, sources: pp.sources, rules: pp.rules.map(R),
    reserves: Object.fromEntries(Object.entries(pp.reserves).map(([k, v]) => [k, R(v)])),
    routes: Object.fromEntries(Object.entries(pp.routes).map(([r, l]) => [r, l.map(x => ({ weapon: x.weapon, priority: x.priority, target: R(x.target), users: x.users.map(P), condition: R(x.condition) }))])),
    boons: { ...boons, firstTierPackage: boons.firstTierPackage.map(b => ({ name: b.name, price: b.price, taskId: b.taskId, reason: R(b.reason) })), hardBattlePriority: R(boons.hardBattlePriority), nextRoute: Object.fromEntries(Object.entries(boons.nextRoute).map(([k, v]) => [k, R(v)])), conditional: boons.conditional.map(R), reservePolicy: R(boons.reservePolicy), expPurchasePolicy: { ...boons.expPurchasePolicy, default: R(boons.expPurchasePolicy.default), twentyWhen: R(boons.expPurchasePolicy.twentyWhen), thirtyWhen: R(boons.expPurchasePolicy.thirtyWhen) } },
  },
};
writeFileSync('content/canon/gold.json', JSON.stringify(out, null, 2) + '\n');
console.log(`content/canon/gold.json: 참조로 바꾼 글 ${converted}개`);
