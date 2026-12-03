// 검사 스크립트가 읽는 자료(docs/canon-restructure-plan.md 6절, 2026-12-04 2단계·3단계). 정본이 맡은 칸은 정본(루트판)에서 옛 파일 모양으로 만들어 돌려주고,
// 나머지 칸은 옛 파일 그대로 둔다. 화면이 읽는 것과 검사가 읽는 것이 같아지도록, 옛 파일을 직접 읽던 assert를 이 함수로 옮긴다(assert는 그대로).
//   canonRead('content/data/phase-goals.json') → { ...옛 파일, routes: 루트판에서 만든 것 }
//   canonText(경로) → 같은 것의 JSON 글(금지어 찾기용)
import { readFileSync } from 'node:fs';
import { loadCanon } from '../../lib/canon/load.ts';
import * as L from '../../lib/canon/legacy-builds.ts';
import * as LT from '../../lib/canon/legacy-team.ts';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v));
const made = new Map();
const OWNED = {
  'content/data/phase-goals.json': (old, c) => ({ ...old, routes: L.phaseGoalsRoutes(c) }),
  'content/data/training-priorities.json': (old, c) => ({ ...old, routes: L.trainingPrioritiesRoutes(c) }),
  'content/data/unit-readiness.json': (old, c) => ({ ...old, routes: L.unitReadinessRoutes(c) }),
  'content/data/roster-selection.json': (old, c) => ({ ...old, ...L.rosterSelectionParts(c) }),
  'content/data/roster-plan.json': (old, c) => L.rosterPlanFile(c).map((x, i) => ({ ...x, collectOnly: old[i].collectOnly })),
  'content/cai-charioteer.json': (old, c) => L.caiCharioteerFile(c),
  // 경로 이유: 루트판이 맡는 칸(병종·이유 등)은 루트판, 병종 공통 칸(성장·이동·마스터 보상·다음 시험)은 옛 파일의 같은 병종 단계에서
  'content/data/class-path-reasons.json': (old, c) => {
    const gen = L.classPathReasonParts(c);
    return { ...old, routes: Object.fromEntries(Object.entries(gen).map(([r, people]) => [r, Object.fromEntries(Object.entries(people).map(([n, parts]) => [n, Object.fromEntries(Object.entries(parts).map(([k, p]) => {
      const before = old.routes[r]?.[n]?.[k]?.steps || [];
      return [k, { ...p, steps: p.steps.map(s => ({ ...(before.find(b => b.class === s.class) || {}), ...s })) }];
    }))]))])) };
  },
  // 3단계: 팀·영입 정본(content/canon/team.json·recruits.json)과 루트판 카드 칸
  'content/data/final-roster.json': (old, c) => LT.finalRosterFile(c),
  'content/data/recruit-all-plan.json': (old, c) => ({ ...old, assignments: LT.recruitAssignments(c) }),
  'content/data/recruit-only-cards.json': (old, c) => LT.recruitOnlyCardsFile(c),
  'content/data/recruitment-gates.json': (old, c) => LT.recruitmentGatesFile(c),
  'content/character-copy.json': (old, c) => LT.characterCopyFile(c),
  'content/display-parity.json': (old, c) => ({ ...old, team: LT.displayTeamFile(c), teamWhite: LT.teamWhiteFile(c) }),
  'content/source/react-content.json': (old, c) => ({ ...old, team: LT.displayTeamFile(c) }),
  // 표시 자료: 팀(team·teamWhite)과 인물 목록(parity.people의 id·역할·묶음·정렬 열쇠, 트리는 옛 그대로)
  'content/derived/presentation.json': (old, c) => { const cards = LT.peopleCards(c); return { ...old, parity: { ...old.parity, team: LT.displayTeamFile(c), teamWhite: LT.teamWhiteFile(c, true), people: cards.map(p => ({ ...p, tree: old.parity.people.find(x => x.id === p.id)?.tree })) } }; },
};
/** 옛 파일 경로 → 정본이 맡은 칸을 정본에서 만든 자료. 정본이 맡지 않는 파일은 그대로 읽는다. */
export function canonRead(path) {
  if (!OWNED[path]) return read(path);
  if (!made.has(path)) made.set(path, plain(OWNED[path](read(path), loadCanon())));
  return made.get(path);
}
export const canonText = path => JSON.stringify(canonRead(path));
