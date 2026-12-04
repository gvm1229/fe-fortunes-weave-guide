// 골드 장 계산 한 벌(Fable 검토 48 L2): 옛 파일 모양(lib/canon/legacy-gold.ts, 7단계에 지움)과 할 일 화면 골드 블록(lib/canon/chapter-html.ts)이 함께 쓴다.
// 항목 금액 = amount 또는 단가 × 수량, 목표 target = 항목 금액 합, 지출 뒤 afterScheduledSpend = 목표 − 정해진 지출(kind due) 합. 가져오기 없는 순수 함수.
export type GoldItemCalc = { amount?: number; unit?: number; count?: number; kind?: string };
export const goldAmount = (it: GoldItemCalc) => it.amount ?? (it.unit as number) * (it.count as number);
export function goldTotals(items: GoldItemCalc[]) {
  const target = items.reduce((s, i) => s + goldAmount(i), 0);
  return { target, afterScheduledSpend: target - items.filter((i) => i.kind === 'due').reduce((s, i) => s + goldAmount(i), 0) };
}
