// 검사 스크립트가 읽는 자료(docs/canon-restructure-plan.md 6절, 2026-12-04 2단계·3단계). 정본이 맡은 칸은 정본(루트판)에서 옛 파일 모양으로 만들어 돌려주고,
// 나머지 칸은 옛 파일 그대로 둔다. 화면이 읽는 것과 검사가 읽는 것이 같아지도록, 옛 파일을 직접 읽던 assert를 이 함수로 옮긴다(assert는 그대로).
//   canonRead('content/data/phase-goals.json') → { ...옛 파일, routes: 루트판에서 만든 것 }
//   canonText(경로) → 같은 것의 JSON 글(금지어 찾기용)
import { readFileSync } from 'node:fs';
import { loadCanon } from '../../lib/canon/load.ts';
import * as L from '../../lib/canon/legacy-builds.ts';
import * as LT from '../../lib/canon/legacy-team.ts';
import { weeklyTrainingFile } from '../../lib/canon/legacy-training.ts';
import { chapterGoldFile, purchasePlanFile } from '../../lib/canon/legacy-gold.ts';
import { readableRecord } from '../../lib/canon/readable.ts';
import { trainingPlan, withTraining, chapterView } from '../../lib/canon/views.ts';
import { CHAPTER_STAGES } from '../../lib/canon/load.ts';
import { playbookGroups } from '../../lib/canon/legacy-chapters.ts';

/** 5단계: 옮긴 스테이지는 장 정본에서 만든다. 옮기지 않은 스테이지는 옛 파일 그대로(scripts/canon-chapters-check.mjs가 정확히 같은지 본다). */
const moved = st => CHAPTER_STAGES.includes(st);
function movedGroups(old, c) {
  const out = [], done = new Set();
  for (const g of old.groups) { if (!moved(g.stage)) { out.push(g); continue; } if (done.has(g.stage)) continue; done.add(g.stage); out.push(...playbookGroups(c, g.stage)); }
  return out;
}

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
  // 4단계: 1부 출격 인계(루트판 roster.handoff). 루트 전체 규칙·근거·지원 순서는 옛 파일 그대로
  'content/data/starter-handoffs.json': (old, c) => ({ ...old, ...L.starterHandoffParts(c) }),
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
  // 4단계: 주간 훈련(content/canon/training.json + 계산)과 할 일 화면의 1부 훈련 표(화면은 lib/canon/views.ts withTraining으로 바꿔 그린다)
  'content/data/weekly-training.json': (old, c) => weeklyTrainingFile(c, trainingPlan(c)),
  // 5단계: 옮긴 스테이지는 장 정본(chapterView). 그림 수 raw·expected는 옛 HTML 기준이라 옛 파일 값을 둔다(7단계에 정리)
  'content/derived/checklist.json': (old, c) => ({ ...old, stages: old.stages.map(st => {
    if (moved(st.id)) { const before = new Map(st.chapters.flatMap(ch => ch.blocks).map(b => [b.id, b])); return { ...st, chapters: chapterView(st.id, c).chapters.map(ch => ({ ...ch, blocks: ch.blocks.map(b => ({ ...b, raw: before.get(b.id)?.raw, expected: before.get(b.id)?.expected })) })) }; }
    const route = st.id.match(/^(theodora|leda|dietrich|cai)-plan$/)?.[1]; return route ? { ...st, chapters: withTraining(route, st.chapters, c) } : st; }) }),
  // 5단계: 할 일 묶음(playbook groups)과 표시 대체. 옮긴 스테이지 묶음은 장 정본, 대체 열쇠는 뺀다(장 파일 plain 칸으로 합침)
  'content/data/playbook.json': (old, c) => ({ ...old, groups: movedGroups(old, c) }),
  'content/display-overrides.json': (old, c) => { const ids = new Set(read('content/data/playbook.json').groups.filter(g => moved(g.stage)).flatMap(g => [g.id, ...g.actions.map(a => a.id)])); const keep = o => Object.fromEntries(Object.entries(o).filter(([k]) => !ids.has(k))); return { ...old, actions: keep(old.actions), groups: keep(old.groups), notes: keep(old.notes) }; },
  // 4단계: 장별 골드·구매 계획(content/canon/gold.json)
  'content/data/chapter-gold.json': (old, c) => chapterGoldFile(c),
  'content/data/purchase-plan.json': (old, c) => purchasePlanFile(c),
  'content/derived/presentation.json': (old, c) => { const cards = LT.peopleCards(c); return { ...old, records: { ...old.records, 'chapter-gold': readableRecord(chapterGoldFile(c)), 'purchase-plan': readableRecord(purchasePlanFile(c)) }, parity: { ...old.parity, team: LT.displayTeamFile(c), teamWhite: LT.teamWhiteFile(c, true), people: cards.map(p => ({ ...p, tree: old.parity.people.find(x => x.id === p.id)?.tree })) } }; },
};
/** 옛 파일 경로 → 정본이 맡은 칸을 정본에서 만든 자료. 정본이 맡지 않는 파일은 그대로 읽는다. */
export function canonRead(path) {
  if (!OWNED[path]) return read(path);
  if (!made.has(path)) made.set(path, plain(OWNED[path](read(path), loadCanon())));
  return made.get(path);
}
export const canonText = path => JSON.stringify(canonRead(path));
