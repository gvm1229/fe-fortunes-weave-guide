import 'server-only';
import { loadCanon } from './canon/load';
import { examFor as canonExamFor } from './canon/views';
import { charioteerGoal as charioteerGoalOf, type Exam } from './canon/templates/person';
export { charioteerPart2Goal } from './canon/templates/person';
export type { Exam, SkillGoal, PersonData as CharacterData } from './canon/templates/person';

/** 병종 시험 조건·무기(정본 병종 사전 content/canon/classes.json). 인물별 육성 자료는 루트판(content/canon/builds)에서 lib/canon/views.ts personData가 만든다(2026-12-04 2단계). */
export function examFor(name: string): Exam | undefined { return canonExamFor(loadCanon(), name); }
/** 전차병 시험 조건을 목표 글로 쓴다(lib/canon/templates/person.ts). */
export function charioteerGoal(): string { return charioteerGoalOf(examFor('전차병')!); }
