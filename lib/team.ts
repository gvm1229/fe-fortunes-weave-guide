import 'server-only';
import { examFor, type Exam } from './character-data';
import { teamView } from './canon/views';
import { yuphasProfile, type YuphasProfile } from './yuphas-profile';
export type { RouteUnit, RoutePart, RouteIntro, RouteSpell } from './canon/templates/team';
type View = ReturnType<typeof teamView>;
export type TeamUnit = View['units'][string] & { exam?: Exam; yuphas?: YuphasProfile };
/** 팀 화면 자료(2026-12-04 3단계): 최종 25인·편성안·루트 편성은 정본(content/canon/team.json·루트판)에서 lib/canon/views.ts teamView가 만든다.
 *  옛 표시 자료 HTML(루트 편성 routeTeams)을 뜯어 읽던 일은 없앴다. 여기서는 시험 조건과 yuphastemple 정보만 붙인다. */
export function teamData() {
  const view = teamView();
  const units: Record<string, TeamUnit> = Object.fromEntries(Object.entries(view.units).map(([name, unit]) => [name, { ...unit, exam: examFor(unit.class), yuphas: yuphasProfile(name) }]));
  return { ...view, units };
}
