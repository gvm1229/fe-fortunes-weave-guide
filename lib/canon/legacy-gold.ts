// 골드 정본 → 옛 파일 모양(docs/canon-restructure-plan.md 4단계). 옛 content/data/chapter-gold.json·purchase-plan.json을 지우기(7단계) 전까지
// scripts/canon-check.mjs가 이 결과와 지금 파일을 비교한다(다른 곳은 content/canon/migration-allow.json regen과 정확히 같아야 한다).
// 계산 칸: 장 목표 target = 항목 금액 합, afterScheduledSpend = 목표 − 정해진 지출(kind due) 합, 항목 금액 = 단가 × 수량, 축복 묶음 합계 packageTotal = 묶음 값 합.
// 칸 순서는 옛 파일 그대로(구매 계획은 화면이 칸 순서대로 그린다).
import type { Canon, GoldChapter } from './schema.ts';
import { textOf } from './legacy-builds.ts';

const ko = (canon: Canon, id: string) => { const c = canon.characters.characters.find((x) => x.id === id); if (!c) throw new Error(`없는 인물 id: ${id}`); return c.ko; };
const opt = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
const map = <V, W>(o: Record<string, V>, f: (v: V) => W) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));

/** 장 하나: 항목 금액·목표·지출 뒤를 계산한다. order는 옛 파일의 칸 순서(루트 1부·2부·3부가 다르다). */
function chapterOut(canon: Canon, c: GoldChapter, order: 'route' | 'war' | 'part3') {
  const T = (s: string) => textOf(canon, s, 'gold.json');
  const items = c.items.map((i) => opt({ label: T(i.label), amount: i.amount ?? (i.unit as number) * (i.count as number), kind: i.kind, note: T(i.note), unit: i.unit, count: i.count }));
  const target = items.reduce((s, i) => s + i.amount, 0), afterScheduledSpend = target - items.filter((i) => i.kind === 'due').reduce((s, i) => s + i.amount, 0);
  const extras = c.extras.map((e) => ({ label: T(e.label), amount: e.amount, note: T(e.note) })), notes = c.notes.map(T);
  if (order === 'war') return { chapter: c.chapter, target, afterScheduledSpend, items, notes, extras };
  if (order === 'part3') return opt({ chapter: c.chapter, anchor: c.anchor, items, notes, extras, target, afterScheduledSpend });
  return opt({ chapter: c.chapter, anchor: c.anchor, items, extras, notes, target, afterScheduledSpend });
}
/** 장 목록 하나(루트·war·part3). */
export function goldChapters(canon: Canon, key: keyof Canon['gold']['chapters']) {
  return canon.gold.chapters[key].map((c) => chapterOut(canon, c, key === 'war' ? 'war' : key === 'part3' ? 'part3' : 'route'));
}
/** content/data/chapter-gold.json 전부. */
export function chapterGoldFile(canon: Canon) {
  const g = canon.gold, T = (s: string) => textOf(canon, s, 'gold.json');
  return {
    reviewed: g.reviewed, mode: g.mode, unit: g.unit, meaning: T(g.meaning), rule: T(g.rule),
    routes: { theodora: goldChapters(canon, 'theodora'), leda: goldChapters(canon, 'leda'), dietrich: goldChapters(canon, 'dietrich'), cai: goldChapters(canon, 'cai') },
    war: goldChapters(canon, 'war'), part3: goldChapters(canon, 'part3'),
    starts: g.starts, groupBudget: g.groupBudget, warAnchor: g.warAnchor, sources: g.sources, assumptions: g.assumptions.map(T),
  };
}
/** content/data/purchase-plan.json 전부. */
export function purchasePlanFile(canon: Canon) {
  const p = canon.gold.purchases, T = (s: string) => textOf(canon, s, 'gold.json purchases'), b = p.boons;
  return {
    version: p.version, reviewed: p.reviewed, sources: p.sources, rules: p.rules.map(T), reserves: map(p.reserves, T),
    routes: map(p.routes, (l) => l.map((x) => ({ weapon: x.weapon, priority: x.priority, target: T(x.target), users: x.users.map((id) => ko(canon, id)), condition: T(x.condition) }))),
    boons: {
      firstTierPackage: b.firstTierPackage.map((x) => ({ name: x.name, price: x.price, taskId: x.taskId, reason: T(x.reason) })),
      packageTotal: b.firstTierPackage.reduce((s, x) => s + x.price, 0), reserveFloor: b.reserveFloor, hardBattlePriority: T(b.hardBattlePriority),
      nextRoute: map(b.nextRoute, T), conditional: b.conditional.map(T), source: b.source, discountPricing: b.discountPricing, reservePolicy: T(b.reservePolicy),
      expPurchasePolicy: { ...b.expPurchasePolicy, default: T(b.expPurchasePolicy.default), twentyWhen: T(b.expPurchasePolicy.twentyWhen), thirtyWhen: T(b.expPurchasePolicy.thirtyWhen) },
    },
  };
}
