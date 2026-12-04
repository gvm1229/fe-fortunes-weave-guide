// 훈련 정본 → 옛 파일 모양(docs/canon-restructure-plan.md 4단계). 옛 content/data/weekly-training.json을 지우기(7단계) 전까지
// scripts/canon-check.mjs가 이 결과와 지금 파일을 비교한다(다른 곳은 content/canon/migration-allow.json regen과 정확히 같아야 한다).
import type { Canon } from './schema.ts';
import { skillKo } from './templates/path.ts';
import { trainingRows, trainingSlots, trainingRule, type Assignment } from './templates/training.ts';

/** content/data/weekly-training.json 전부(장마다 줄은 계산 결과). */
export function weeklyTrainingFile(canon: Canon, plan: Record<string, Record<string, Assignment>>) {
  const t = canon.training;
  return {
    reviewed: t.reviewed,
    types: Object.fromEntries(t.types.map((x) => [x.name, x.skills.map((s) => skillKo(canon, s))])),
    rule: trainingRule(t), source: t.source,
    chapters: Object.fromEntries(Object.keys(trainingSlots(canon)).map((k) => [k, trainingRows(canon, plan, k)])),
  };
}
