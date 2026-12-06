// 할 일 장 정본 → 옛 모양(docs/canon-restructure-plan.md 5단계 계획, 2026-12-04 공통 기반).
//   stageSource: 옛 react-content 스테이지 모양({id, label, blocks:[{id, title, html}]})과 playbook 묶음 모양. 화면(lib/canon/views.ts chapterView)이 이것을 옛 변환(lib/canon/derive.mjs)에 넣는다.
//   playbookGroups·overridesOf·actionLinksOf: 검사(scripts/lib/canon-read.mjs, scripts/canon-chapters-check.mjs)가 옛 파일과 비교하거나 옛 파일 대신 읽는 모양.
// 묶음 메모(playbook notes)는 보이는 블록에서 만든다. 블록 종류 ↔ category 표는 아래 NOTE_CATEGORY 한 벌(Fable 계획 검토 8).
// node 검사와 빌드(서버)가 함께 읽는다. @/ 경로 별칭·server-only를 쓰지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import type { Canon, ChapterFile } from './schema';
import { parseRefs, plainText } from './refs.ts';
import { groupHtml, blockHtml, type HtmlCtx, type ChapterGroup, type ChapterBlock, type NoteBlock } from './chapter-html.ts';
import { groupLines } from './templates/tasks.ts';

export type LegacyAction = { id: string; category: string; text: string; inheritLegacy: boolean; plain?: true };
export type LegacyGroup = { id: string; stage: string; route?: string; title: string; people: string[]; actions: LegacyAction[]; notes: { category: string; text: string }[]; figures: string[]; plainTitle?: true; plainNotes?: true };

/** 스테이지 → 루트(인물 링크 주소의 루트). */
export const stageRoute = (stage: string) => (stage === 'part3-plan' ? 'part3' : stage.replace(/-war-plan$|-plan$/, ''));
/** 스테이지 → 부. */
export const stagePart = (stage: string) => (stage === 'part3-plan' ? '3' : stage.includes('-war-') ? '2' : '1');
/** 블록 종류 → playbook 메모 category(종류의 기본값, 블록의 category 칸이 있으면 그것). */
export const NOTE_CATEGORY = { caution: '주의', support: '지원 집중', finish: '막타 배분' } as const;

let gods: { root: string; map: Record<string, string> } | undefined;
function godImages(root: string): Record<string, string> {
  if (gods?.root !== root) {
    const m = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'gods', 'manifest.json'), 'utf8')) as { portraits: Record<string, { file: string }> };
    gods = { root, map: Object.fromEntries(Object.entries(m.portraits).map(([k, v]) => [k, v.file])) };
  }
  return gods.map;
}
export const htmlCtx = (canon: Canon, stage: string, root: string = process.cwd()): HtmlCtx => ({ canon, route: stageRoute(stage), gods: godImages(root) });
// playbook 글(체크 칸 aria-label·'다음 할 일')은 줄 나눔 없이(옛 HTML aria-label처럼 br을 뺀 글)
const plainOf = (canon: Canon, text: string, where: string) => plainText(parseRefs(text, where), canon).replace(/\n/g, '');
// 옛 react-content 블록 title(날짜 뽑기·장 나누기·사건 그림 alt 대신 글이 읽음)은 화면 제목 글: 병종 칩은 '이름 등급'(옛 h3 글과 같음, Fable 검토 47 L3). playbook 제목(plainOf)은 등급 없이 그대로.
const titleOf = (canon: Canon, text: string, where: string) => parseRefs(text, where).map((k) => {
  const t = plainText([k], canon);
  if (k.t !== 'class' || k.form === 'plain') return t;
  const tier = canon.classes.classes.find((c) => c.id === k.id)?.local?.tier;
  return tier ? `${t} ${tier}` : t;
}).join('').replace(/\n/g, '')
  // 날짜 범위는 옛 title처럼 ' ~ '(할 일 화면 장 머리 날짜 chapterDates가 이 칸을 그대로 보임, Fable 검토 51 M1. 옛 react-content title 84곳이 모두 이 꼴)
  .replace(/(\d{1,2}\/\d{1,2})\s*~\s*(?=\d{1,2}\/\d{1,2})/g, '$1 ~ ');

function chapterFile(canon: Canon, stage: string): ChapterFile {
  const f = canon.chapters[stage as keyof Canon['chapters']];
  if (!f) throw new Error(`옮기지 않은 스테이지: ${stage}`);
  return f;
}
const groupsOf = (f: ChapterFile) => f.chapters.flatMap((ch) => ch.blocks.filter((b): b is ChapterGroup & ChapterFile['chapters'][number]['blocks'][number] => b.kind === 'group')) as unknown as ChapterGroup[];

/** 블록 메모(playbook notes 모양). 보이는 블록만(안 보이던 옛 메모는 migration-allow regen). */
function notesOf(g: ChapterGroup, canon: Canon, stage: string): { category: string; text: string }[] {
  const out: { category: string; text: string }[] = [];
  const add = (category: string, text: string) => out.push({ category, text: plainOf(canon, text, g.id) });
  for (const b of g.notes as NoteBlock[]) {
    if (b.type === 'caution') b.items.forEach((t, i) => add((Array.isArray(b.category) ? b.category[i] : b.category) || NOTE_CATEGORY.caution, t));
    if (b.type === 'handoff') {
      for (const r of b.support || []) add(NOTE_CATEGORY.support, r.text);
      if (b.finish) { const h = canon.builds[stageRoute(stage) as keyof Canon['builds']]?.roster.handoff as { finish?: string; warFinish?: string } | undefined; const t = b.war ? h?.warFinish : h?.finish; if (t !== undefined) add(NOTE_CATEGORY.finish, t); }
    }
  }
  return out;
}

/** 옛 playbook 묶음 모양(화면 groupsFor·검사가 읽는 칸만, Fable 계획 검토 13). 표시 대체 줄은 plain 표시와 대체 글. */
export function playbookGroups(canon: Canon, stage: string): LegacyGroup[] {
  return groupsOf(chapterFile(canon, stage)).map((g) => {
    const { title, lines } = groupLines(g, canon, stageRoute(stage)), heading = title ?? g.title;
    return {
      // people: 묶음 얼굴 줄 인물의 한국어 이름(rules-check [U90]·verify-redesign이 읽음)
      // route: 1부 영입 묶음(recruit-all-*)의 루트(verify-redesign [U81]이 읽음, 스테이지 6). 옛 playbook 값 = 스테이지 루트(canon-chapters-check가 비교)
      id: g.id, stage, ...(/^recruit-all-/.test(g.id) ? { route: stageRoute(stage) } : {}), title: g.displayTitle ?? plainOf(canon, heading, g.id), people: (g.people || []).map((p) => canon.characters.characters.find((c) => c.id === p.c)?.ko ?? p.c),
      actions: lines.map((a) => ({ id: a.id, category: a.cat, text: plainOf(canon, a.text, `${g.id} ${a.id}`), inheritLegacy: a.inheritLegacy, ...(a.plain ? { plain: true as const } : {}) })),
      notes: g.plainNotes ?? notesOf(g, canon, stage), figures: [],
      ...(g.displayTitle !== undefined ? { plainTitle: true as const } : {}), ...(g.plainNotes ? { plainNotes: true as const } : {}),
    };
  });
}

/** 옛 react-content 스테이지 모양(블록 HTML은 장 정본에서 만든 것). */
export function stageSource(canon: Canon, stage: string, root: string = process.cwd()) {
  const f = chapterFile(canon, stage), ctx = htmlCtx(canon, stage, root);
  const blocks = f.chapters.flatMap((ch) => (ch.blocks as unknown as (ChapterGroup | ChapterBlock)[]).map((b) => {
    // chapter: 장 파일의 장(deriveChecklist가 제목 대신 이것으로 장을 정함)
    // 묶음 밖 블록 제목도 화면 글(1부 골드 제목의 {c:cai} 등, 스테이지 6)
    if (b.kind === 'block') return { id: b.id, title: titleOf(canon, b.title, b.id || b.title), chapter: ch.title, html: blockHtml(b, ctx) };
    const { title, lines } = groupLines(b, canon, stageRoute(stage)), heading = title ?? b.title;
    return { id: b.id, title: titleOf(canon, heading, b.id), chapter: ch.title, html: groupHtml({ ...b, title: heading }, lines, ctx) };
  }));
  return { stage: { id: stage, label: f.label, blocks }, groups: playbookGroups(canon, stage) };
}

/** 옛 display-overrides.json 모양(그 스테이지 열쇠만). */
export function overridesOf(canon: Canon, stage: string) {
  const groups = groupsOf(chapterFile(canon, stage)), actions: Record<string, string> = {}, titles: Record<string, string> = {}, notes: Record<string, { category: string; text: string }[]> = {};
  for (const g of groups) {
    if (g.displayTitle !== undefined) titles[g.id] = g.displayTitle;
    if (g.plainNotes) notes[g.id] = g.plainNotes;
    for (const a of g.actions) if (a.plain && a.text !== undefined) actions[a.id] = plainOf(canon, a.text, `${g.id} ${a.id}`);
  }
  return { actions, groups: titles, notes };
}

/** 옛 content/action-links.json 모양(그 스테이지 몫): 스테이지 주소, 블록 id, HTML 안의 id(옛 scripts/transfer.mjs와 같은 규칙). */
export function actionLinksOf(canon: Canon, stage: string, root: string = process.cwd()): Record<string, string> {
  const { stage: st } = stageSource(canon, stage, root), base = `/${stageRoute(stage)}/${stagePart(stage)}/`, out: Record<string, string> = { [stage]: base };
  for (const b of st.blocks) { if (b.id) out[b.id] = base + '#' + b.id; for (const [, id] of b.html.matchAll(/\bid="([^"]+)"/g)) out[id] = base + '#' + id; }
  return out;
}
