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
  /** 인자 → 묶음 제목(참조 글, 없으면 장 파일 title)과 줄들. */
  make: (args: Record<string, unknown>, canon: Canon) => { title?: string; lines: TaskLine[] };
};
/** 틀 등록부. 이름 → 틀. */
export const TASK_TEMPLATES: Record<string, TaskTemplate> = {};

/** 묶음의 할 일 줄을 푼다: 이름표 줄은 틀 결과에서, 손 글 줄은 그대로. 순서는 장 파일 actions 순서. */
export function groupLines(g: { id: string; gen?: string; args?: Record<string, unknown>; actions: { id: string; inheritLegacy: boolean; cat?: string; text?: string; line?: string; plain?: boolean }[] }, canon: Canon) {
  const made = g.gen ? TASK_TEMPLATES[g.gen] : undefined;
  if (g.gen && !made) throw new Error(`${g.id}: 없는 틀 ${g.gen}`);
  const out = made ? made.make(g.args || {}, canon) : undefined;
  const byLine = new Map((out?.lines || []).map((l) => [l.line, l]));
  const lines = g.actions.map((a) => {
    if (a.line === undefined) return { id: a.id, cat: a.cat as string, text: a.text as string, inheritLegacy: a.inheritLegacy, plain: a.plain };
    const l = byLine.get(a.line);
    if (!l) throw new Error(`${g.id}: 틀 ${g.gen}이 이름표 ${a.line}을 내지 않는다(${a.id})`);
    return { id: a.id, cat: l.cat, text: l.text, inheritLegacy: a.inheritLegacy };
  });
  return { title: out?.title, lines, labels: [...byLine.keys()] };
}
