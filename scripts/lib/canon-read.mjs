// 검사 스크립트가 읽는 옛 모양 자료(docs/canon-restructure-plan.md 6절). 옛 파일은 7단계(2026-12-07)에 지웠고, 여기서 정본(content/canon/)으로 옛 파일 모양을 만든다.
// 열쇠는 옛 파일 경로 그대로 둔다: 옛 파일을 읽던 [Uxx] 단언이 같은 자리·같은 모양을 읽게(단언은 그대로). 정본이 맡지 않던 칸(파일 머리 note·출처·옛 HTML 등)은 없다.
//   canonRead('content/data/phase-goals.json') → { routes: 루트판에서 만든 것 }
//   canonText(경로) → 같은 것의 JSON 글(금지어 찾기용)
// 여기 없는 경로는 지금 있는 파일을 그대로 읽는다(recruit-all-plan.json은 assignments만 정본, class-path-reasons.json은 루트판 칸만 정본).
import { readFileSync } from 'node:fs';
import { loadCanon, CHAPTER_STAGES } from '../../lib/canon/load.ts';
import * as L from '../../lib/canon/legacy-builds.ts';
import * as LT from '../../lib/canon/legacy-team.ts';
import { classDetailsFile, peopleDisplayFile } from '../../lib/canon/legacy.ts';
import { weeklyTrainingFile } from '../../lib/canon/legacy-training.ts';
import { chapterGoldFile, purchasePlanFile } from '../../lib/canon/legacy-gold.ts';
import { readableRecord } from '../../lib/canon/readable.ts';
import { trainingPlan, chapterView } from '../../lib/canon/views.ts';
import { playbookGroups } from '../../lib/canon/legacy-chapters.ts';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v));
const made = new Map();
const OWNED = {
  // 1단계 사전
  'content/data/class-details.json': c => classDetailsFile(c),
  'content/data/people-display.json': c => peopleDisplayFile(c),
  // 2단계 루트판
  'content/data/phase-goals.json': c => ({ routes: L.phaseGoalsRoutes(c) }),
  'content/data/training-priorities.json': c => ({ routes: L.trainingPrioritiesRoutes(c) }),
  'content/data/unit-readiness.json': c => ({ routes: L.unitReadinessRoutes(c) }),
  'content/data/roster-selection.json': c => L.rosterSelectionParts(c),
  'content/data/roster-plan.json': c => L.rosterPlanFile(c),
  'content/cai-charioteer.json': c => L.caiCharioteerFile(c),
  // 4단계: 1부 출격 인계(루트판 roster.handoff)
  'content/data/starter-handoffs.json': c => L.starterHandoffParts(c),
  // 경로 이유: 루트판이 맡는 칸(병종·이유 등)은 루트판, 병종 공통 칸(성장·이동·마스터 보상·다음 시험)은 파일의 같은 병종 단계에서(파일은 남김)
  'content/data/class-path-reasons.json': (c, path) => {
    const old = read(path), gen = L.classPathReasonParts(c);
    return { ...old, routes: Object.fromEntries(Object.entries(gen).map(([r, people]) => [r, Object.fromEntries(Object.entries(people).map(([n, parts]) => [n, Object.fromEntries(Object.entries(parts).map(([k, p]) => {
      const before = old.routes[r]?.[n]?.[k]?.steps || [];
      return [k, { ...p, steps: p.steps.map(s => ({ ...(before.find(b => b.class === s.class) || {}), ...s })) }];
    }))]))])) };
  },
  // 3단계: 팀·영입 정본(content/canon/team.json·recruits.json)과 루트판 카드 칸
  'content/data/final-roster.json': c => LT.finalRosterFile(c),
  'content/data/recruit-all-plan.json': (c, path) => ({ ...read(path), assignments: LT.recruitAssignments(c) }),
  'content/data/recruit-only-cards.json': c => LT.recruitOnlyCardsFile(c),
  'content/data/recruitment-gates.json': c => LT.recruitmentGatesFile(c),
  'content/character-copy.json': c => LT.characterCopyFile(c),
  // 옛 팀 원본(react-content team = display-parity team)·백마술 강조
  'content/display-parity.json': c => ({ team: LT.displayTeamFile(c), teamWhite: LT.teamWhiteFile(c) }),
  'content/source/react-content.json': c => ({ team: LT.displayTeamFile(c) }),
  // 4단계: 주간 훈련(content/canon/training.json + 계산), 장별 골드·구매 계획(content/canon/gold.json)
  'content/data/weekly-training.json': c => weeklyTrainingFile(c, trainingPlan(c)),
  'content/data/chapter-gold.json': c => chapterGoldFile(c),
  'content/data/purchase-plan.json': c => purchasePlanFile(c),
  // 5단계: 할 일 화면 자료(장 정본 chapterView, 1부 훈련 표 계산 포함)와 할 일 묶음(playbook groups 모양)
  'content/derived/checklist.json': c => ({ stages: CHAPTER_STAGES.map(id => ({ id, chapters: chapterView(id, c).chapters })) }),
  'content/data/playbook.json': c => ({ stages: CHAPTER_STAGES, groups: CHAPTER_STAGES.flatMap(st => playbookGroups(c, st)) }),
  // 옛 표시 자료: 골드·구매 계획 records(표시용 문장 나누기), 팀·백마술·인물 목록(id·역할·묶음·정렬 열쇠)
  'content/derived/presentation.json': c => ({ records: { 'chapter-gold': readableRecord(chapterGoldFile(c)), 'purchase-plan': readableRecord(purchasePlanFile(c)) }, parity: { team: LT.displayTeamFile(c), teamWhite: LT.teamWhiteFile(c, true), people: LT.peopleCards(c) } }),
};
/** 옛 파일 경로 → 정본에서 만든 옛 모양 자료. 정본이 맡지 않는 파일은 그대로 읽는다. */
export function canonRead(path) {
  if (!OWNED[path]) return read(path);
  if (!made.has(path)) made.set(path, plain(OWNED[path](loadCanon(), path)));
  return made.get(path);
}
export const canonText = path => JSON.stringify(canonRead(path));
