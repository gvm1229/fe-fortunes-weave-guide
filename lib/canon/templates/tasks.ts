// 할 일 틀(docs/canon-restructure-plan.md 5단계 계획 '틀', 2026-12-04 공통 기반): 묶음 하나에 함수 하나. "틀 이름 + 인자 + 정본" → 묶음 제목과 줄(줄마다 고정 이름표).
// 장 파일의 틀 묶음은 줄마다 {id, line}을 적고, 검사는 틀이 낸 이름표 집합과 적힌 이름표 집합이 같은지 본다(Fable 계획 검토 1: id를 줄 순서에 묶지 않음).
// 틀에 맞지 않는 줄은 같은 묶음에 손 글 {id, cat, text}로 둔다(섞인 묶음). 틀은 주의 글을 내지 않는다(Fable 계획 검토 4).
// 틀 함수는 그 틀을 처음 쓰는 스테이지에서 더한다(결과는 옛 트리 대조로만 확인되므로). 틀 문장은 [U91] 두괄식 명사형.
// 가져오기 없는 순수 함수(타입만).
import type { Canon } from '../schema';

export type TaskLine = { line: string; cat: string; text: string };
export type TaskTemplate = {
  /** 이 틀이 낼 수 있는 이름표 전부(검사·[U91] 갈래 시험용). */
  lines: readonly string[];
  /** 인자 → 묶음 제목(참조 글, 없으면 장 파일 title)과 줄들. route는 스테이지의 루트(루트판을 읽는 틀). */
  make: (args: Record<string, unknown>, canon: Canon, route: string) => { title?: string; lines: TaskLine[] };
  /** 모든 갈래를 도는 인자 목록([U91] 검사가 루트마다 전부 돌린다, Fable 검토 44 L9). */
  branches: Record<string, unknown>[];
};
/** 2부 군행동(스테이지 1, 2026-12-04): 인자 chapter(1~6). 상급 증서 배분 순서는 루트판 roster.armyExamQueue(1~4장). 5·6장은 군행동 시설이 없어 줄이 없다.
 *  growth = 1·4장 자격 확인 · action = 군행동 고르기(1장은 기본 평준화, 2~4장은 미달에 맞춤) · exams = 상급 증서 배분. 그 밖의 줄(객원·영입 전투)은 손 글. 묶음 제목은 장 파일 title(손 글). */
const army: TaskTemplate = {
  lines: ['growth', 'action', 'exams'],
  branches: [1, 2, 3, 4, 5, 6].map((chapter) => ({ chapter })),
  make: (args, canon, route) => {
    const chapter = Number(args.chapter), queue = (canon.builds as Record<string, { roster: { armyExamQueue?: string[] } }>)[route]?.roster.armyExamQueue || [];
    if (!Number.isInteger(chapter) || chapter < 1 || chapter > 6) throw new Error(`군행동 틀: 장 값 오류(${String(args.chapter)})`);
    if (chapter > 4) return { lines: [] };
    if (!queue.length) throw new Error(`군행동 틀: 루트판 ${route} 상급 증서 순서(roster.armyExamQueue) 없음`);
    const lines: TaskLine[] = [];
    if (chapter === 1 || chapter === 4) lines.push({ line: 'growth', cat: '준비', text: '레벨을 올리기 전 현재 자격 확인 · {n:Lv20~34}는 목표 중급, 이미 {lv:35} 이상·필수 기능 완료면 상급 시험부터 · {class:charioteer} 성장판은 친밀도 5 탈것 탑승' });
    lines.push({ line: 'action', cat: '준비', text: chapter === 1
      ? '기본 선택: 레벨 평준화 · 상승 예정 레벨을 확인하고 실행 · 상승 대상이 없으면 전군 기술 훈련 · 결과가 35 미만이어도 상급 합격으로 기록하지 않음'
      : '실제 예약 본대가 {lv:35} 미만이고 상승 이득이 있으면 평준화 · \n그렇지 않고 필요한 가호 미달이면 봉사 · \n나머지는 전군 기술 훈련 · \n목표 달성자는 반복 제외 · \n무작위 기능 강화로 목표 등급 달성 보장 없음' });
    lines.push({ line: 'exams', cat: '준비', text: `{lv:35} 이상·필수 기능·시험 100%인 실제 투입 후보의 미합격 자격에 상급 증서 최대 5장 배분 · \n${queue.map((id) => `{c:${id}}`).join('→')} · \n이미 합격/조건 미달이면 다음 후보 · \n인원 채우기용 시험 없음` });
    return { lines };
  },
};
/** 틀 등록부. 이름 → 틀. */
export const TASK_TEMPLATES: Record<string, TaskTemplate> = { army };

/** 묶음의 할 일 줄을 푼다: 이름표 줄은 틀 결과에서, 손 글 줄은 그대로. 순서는 장 파일 actions 순서. */
export function groupLines(g: { id: string; gen?: string; args?: Record<string, unknown>; actions: { id: string; inheritLegacy: boolean; cat?: string; text?: string; line?: string; plain?: boolean }[] }, canon: Canon, route: string) {
  const made = g.gen ? TASK_TEMPLATES[g.gen] : undefined;
  if (g.gen && !made) throw new Error(`${g.id}: 없는 틀 ${g.gen}`);
  const out = made ? made.make(g.args || {}, canon, route) : undefined;
  const byLine = new Map((out?.lines || []).map((l) => [l.line, l]));
  const lines = g.actions.map((a) => {
    if (a.line === undefined) return { id: a.id, cat: a.cat as string, text: a.text as string, inheritLegacy: a.inheritLegacy, plain: a.plain };
    const l = byLine.get(a.line);
    if (!l) throw new Error(`${g.id}: 틀 ${g.gen}이 이름표 ${a.line}을 내지 않는다(${a.id})`);
    return { id: a.id, cat: l.cat, text: l.text, inheritLegacy: a.inheritLegacy };
  });
  return { title: out?.title, lines, labels: [...byLine.keys()] };
}
