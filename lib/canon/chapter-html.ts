// 할 일 장 정본(content/canon/chapters/<stage>.json) → 옛 할 일 HTML과 같은 꼴의 HTML(docs/canon-restructure-plan.md 5단계 계획, 2026-12-04 공통 기반).
// 이 HTML을 옛 경로와 같은 변환(lib/canon/derive.mjs deriveStages)에 넣으므로, 화면 부품은 바뀌지 않고 "옛 트리 = 새 트리"를 노드 단위로 비교할 수 있다.
// class 이름 대부분은 safeTree가 버리지만, 변환이 읽는 것(.group-heading h3·.action-item·.action-text·.action-list·.group-count·a.map-button·그림 경로)은 옛 꼴 그대로 낸다.
// 가져오기 없는 순수 함수(타입만)라 node 검사와 빌드가 함께 쓴다.
import type { Canon } from './schema';
import { parseRefs, plainText, resolveComputed, skillName, type RefToken } from './refs.ts';
import { sentences } from './readable.ts';
import { goldAmount, goldTotals } from './gold-calc.ts';

/** 장 파일의 블록·묶음 모양(zod는 schema.ts ChapterFile). */
/** bare: 크게 보기 링크 없이 그림만(옛 꼴). */
export type Figure = { src: string; alt: string; zoom?: string; href?: string; title?: string; bare?: true; caption: string };
export type SupportRow = { targets: string[]; text: string };
export type El = { tag: string; attrs?: Record<string, string>; children?: (El | string)[] };
export type NoteBlock =
  | { type: 'caution'; items: string[]; category?: string | string[] }
  | { type: 'para'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'table'; head?: string[]; rows: string[][] }
  | { type: 'image'; group?: boolean; images: Figure[] }
  | { type: 'doc'; url: string; label: string; aria?: string }
  | { type: 'training' }
  | { type: 'handoff'; support?: SupportRow[]; finish?: boolean; war?: boolean; bare?: string[] }
  | { type: 'tree'; kind: 'acquisition' | 'purchase-links' | 'spoiler'; nodes: (El | string)[] };
export type ChapterAction = { id: string; inheritLegacy: boolean; cat?: string; text?: string; line?: string; plain?: boolean };
export type ChapterPerson = { c: string; card?: boolean };
export type ChapterGroup = {
  kind: 'group'; id: string; title: string; displayTitle?: string; map?: { href: string; label: string }; people?: ChapterPerson[];
  gen?: string; args?: Record<string, unknown>; actions: ChapterAction[]; notes: NoteBlock[]; plainNotes?: { category: string; text: string }[];
};
/** 묶음 밖 블록만 쓰는 종류(zod는 schema.ts OuterNote). 감싸는 section·h3(블록 title)·id(블록 id)는 blockHtml이 낸다. */
export type DocLink = { url: string; label: string };
export type OuterNote =
  | { type: 'gold'; war?: true; chapter?: number }
  | { type: 'gold-rule'; war?: true }
  | { type: 'progression'; lead?: string; rows: { heads: string[]; text: string }[]; text?: string; docs: DocLink[] }
  | { type: 'carry'; intro: string; core: string[]; docs: DocLink[] };
/** 묶음 밖 블록(골드·점검·시작 요약 등). 주의 블록을 차례로 그린다. notes가 비고 id가 있으면 빈 자리표시(span id)만. */
export type ChapterBlock = { kind: 'block'; id?: string; title: string; notes: (NoteBlock | OuterNote)[] };
export type ChapterFileT = { stage: string; label: string; chapters: { title: string; blocks: (ChapterGroup | ChapterBlock)[] }[] };

/** 그릴 때 필요한 것: 정본, 루트(인물 링크 주소), 신 그림 표. */
export type HtmlCtx = { canon: Canon; route: string; gods: Record<string, string> };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s: string) => esc(s).replace(/"/g, '&quot;');
/** 옛 할 일 HTML처럼 한글 바로 뒤 숫자 앞에 한 칸(인계 '막타 배분'·1부·3부 골드 글, 루트판·gold.json 글은 붙여 씀). */
const spaceNum = (s: string) => s.replace(/([가-힣])(?=\d)/g, '$1 ');
const find = <T extends { id: string }>(list: T[], id: string, kind: string) => { const x = list.find((e) => e.id === id); if (!x) throw new Error(`없는 ${kind} id: ${id}`); return x; };

/** 인물 링크 주소의 카드 slug(리네 카드처럼 루트판 cardSlug가 있으면 그것). */
function cardSlug(ctx: HtmlCtx, id: string): string {
  const build = (ctx.canon.builds as Record<string, { records: { character: string; cardSlug?: string }[] }>)[ctx.route];
  return build?.records.find((r) => r.character === id && r.cardSlug)?.cardSlug || id;
}
function person(ctx: HtmlCtx, k: Extract<RefToken, { t: 'person' }>): string {
  const c = find(ctx.canon.characters.characters, k.id, '인물'), name = esc(c.ko);
  const img = (h: number, w: number) => `<img alt="" height="${h}" loading="lazy" src="${attr(c.portrait)}" width="${w}"/>`;
  switch (k.form) {
    case undefined: return name;
    case 'link': case 'link0': return `<a class="inline-person" href="#person-${ctx.route}-${cardSlug(ctx, k.id)}">${k.form === 'link' ? img(26, 22) : ''}<span>${name}</span></a>`;
    case 'chip': case 'chip0': return `<span class="inline-person">${k.form === 'chip' ? img(26, 22) : ''}<span>${name}</span></span>`;
    case 'read': case 'read0': return `<span class="reading-person">${k.form === 'read' ? img(33, 28) : ''}<b>${name}</b></span>`;
    default: throw new Error(`인물 꼴 표식이 틀렸다: ${k.form}`);
  }
}
function cls(ctx: HtmlCtx, k: Extract<RefToken, { t: 'class' }>): string {
  const c = find(ctx.canon.classes.classes, k.id, '병종'), ko = c.ko || c.en || c.id;
  if (k.form === 'plain') return esc(ko);
  if (!c.local) throw new Error(`병종 칩에 우리 자료 칸이 없다: ${k.id}`);
  return `<span class="class-token" data-class="${attr(ko)}"><img alt="" aria-hidden="true" height="23" loading="lazy" src="${attr(c.local.image)}" width="23"/><span class="class-label"><button aria-haspopup="dialog" aria-label="${attr(ko)} 시험 조건, 병과 스킬, 마스터 보상" class="class-name-button" data-reference-doc="true" data-reference-url="/notes/classes/${attr(c.local.slug)}.html" type="button">${esc(ko)}</button><small class="tier-badge">${esc(c.local.tier)}</small></span></span>`;
}
function skill(ctx: HtmlCtx, k: Extract<RefToken, { t: 'skill' }>): string {
  const s = find(ctx.canon.skills.skills, k.id, '기능'), name = skillName(s, k.form);
  if (k.form === 'plain') return esc(name + (k.rank ? ` ${k.rank}` : ''));
  return `<span class="skill-token" data-skill-explicit="true"><img alt="" aria-hidden="true" height="19" loading="lazy" src="${attr(s.icon)}" width="19"/>${esc(name)}${k.rank ? `<b class="rank-badge">${esc(k.rank)}</b>` : ''}</span>`;
}

/** 참조 글 → 옛 꼴 HTML 조각. plain이면 모든 참조를 맨글로(옛 표시 대체 줄과 같음). */
export function inlineHtml(text: string, ctx: HtmlCtx, where = '', plain = false): string {
  const tokens = parseRefs(text, where);
  if (plain) return esc(plainText(tokens, ctx.canon)).replace(/\n/g, '<br class="copy-break"/>');
  return tokens.map((k) => {
    switch (k.t) {
      case 'text': return esc(k.text).replace(/\n/g, '<br class="copy-break"/>');
      case 'person': return person(ctx, k);
      case 'class': return cls(ctx, k);
      case 'skill': return skill(ctx, k);
      case 'item': { const label = plainText([k], ctx.canon); if (k.form === 'gift') { const src = find(ctx.canon.items.items, k.id, '물품').game8?.file; if (!src) throw new Error(`선물 그림이 없다: ${k.id}`); return `<span class="gift-token"><img alt="" aria-hidden="true" height="24" loading="lazy" src="${attr(src)}" width="24"/><span>${esc(label)}</span></span>`; } return k.form === 'plain' ? esc(label) : `<strong class="item-token">${esc(label)}</strong>`; }
      case 'gold': case 'renown': case 'lv': case 'date': case 'num': case 'em': return `<span class="number-token">${esc(plainText([k], ctx.canon))}</span>`;
      case 'support': return esc(plainText([k], ctx.canon));
      case 'god': { const src = ctx.gods[k.name]; if (!src && k.form !== 'bare') throw new Error(`신 그림이 없다: ${k.name}`); return `<span class="god-token" data-god="${attr(k.name)}">${k.form === 'bare' ? '' : `<img alt="" aria-hidden="true" height="36" loading="lazy" src="${attr(src)}" width="30"/>`}<span>${esc(plainText([k], ctx.canon))}</span></span>`; }
      case 'link': return `<a href="${attr(k.url)}" rel="noopener" target="_blank">${esc(k.label)}</a>`;
      case 'term': return `<button aria-haspopup="dialog" aria-label="${attr(k.label)} 설명" class="term-help" data-reference-doc="true" data-reference-url="${attr(k.url)}" type="button">${esc(k.label)}</button>`;
      case 'mat': return `<button aria-haspopup="dialog" class="recruit-material-button" data-recruit-material="${attr(k.slug)}" data-reference-doc="true" data-reference-url="notes/recruitment/${attr(k.slug)}.html" type="button"><span>${esc(plainText([k], ctx.canon))}</span><small class="recruit-material-hint">위치</small></button>`;
      case 'build': case 'exam': return esc(resolveComputed(k, ctx.canon));
    }
  }).join('');
}

/** tree 블록의 요소 → HTML(글 조각은 참조 글). */
function elHtml(n: El | string, ctx: HtmlCtx, where: string): string {
  if (typeof n === 'string') return inlineHtml(n, ctx, where);
  const attrs = Object.entries(n.attrs || {}).map(([k, v]) => ` ${k}="${attr(v)}"`).join('');
  if (['img', 'br', 'input', 'col'].includes(n.tag)) return `<${n.tag}${attrs}/>`;
  return `<${n.tag}${attrs}>${(n.children || []).map((c) => elHtml(c, ctx, where)).join('')}</${n.tag}>`;
}

/** 인계 메모(dl.chapter-memo): '지원 집중'은 장 파일의 줄, '막타 배분'은 루트판 roster.handoff.finish(2부 warFinish)를 인물 링크 꼴로. */
function handoffHtml(b: Extract<NoteBlock, { type: 'handoff' }>, ctx: HtmlCtx, where: string): string {
  const parts: string[] = [];
  if (b.support?.length) parts.push(`<dt><span class="number-token support-token support-req">지원 집중</span></dt><dd class="support-focus">${b.support.map((r) => `<div class="support-focus-row"><div class="support-targets">${r.targets.map((id) => { const c = find(ctx.canon.characters.characters, id, '인물'); return `<a class="support-person" href="#person-${ctx.route}-${cardSlug(ctx, id)}"><img alt="" height="54" loading="lazy" src="${attr(c.portrait)}" width="46"/><span>${esc(c.ko)}</span></a>`; }).join('')}</div><p>${inlineHtml(r.text, ctx, where)}</p></div>`).join('')}</dd>`);
  if (b.finish) {
    const h = (ctx.canon.builds as Record<string, { roster: { handoff: { finish?: string; warFinish?: string } } }>)[ctx.route]?.roster.handoff;
    const text = b.war ? h?.warFinish : h?.finish;
    if (text === undefined) throw new Error(`${where}: 루트판 ${ctx.route} 인계 ${b.war ? 'warFinish' : 'finish'}가 없다`);
    const bare = new Set(b.bare || []);
    // 옛 메모처럼 한글 바로 뒤 숫자 앞에 한 칸(옛 루트 편성 카드의 spaced와 같은 규칙, 참조 밖 글만)
    const spacedText = text.split(/(\{[^}]*\})/).map((p) => (p.startsWith('{') ? p : spaceNum(p))).join('');
    const linked = spacedText.replace(/\{c:([a-z0-9_-]+)\}/g, (m, id: string) => `{c:${id}|${bare.has(id) ? 'link0' : 'link'}}`);
    parts.push(`<dt>막타 배분</dt><dd>${inlineHtml(linked, ctx, where)}</dd>`);
  }
  return `<dl class="chapter-memo">${parts.join('')}</dl>`;
}

/** 주의 블록 하나 → HTML. */
export function noteHtml(b: NoteBlock, ctx: HtmlCtx, where: string): string {
  switch (b.type) {
    case 'caution': return `<ul class="chapter-cautions">${b.items.map((t) => `<li>${inlineHtml(t, ctx, where)}</li>`).join('')}</ul>`;
    case 'para': return `<p>${inlineHtml(b.text, ctx, where)}</p>`;
    case 'list': { const tag = b.ordered ? 'ol' : 'ul'; return `<${tag}>${b.items.map((t) => `<li>${inlineHtml(t, ctx, where)}</li>`).join('')}</${tag}>`; }
    case 'table': return `<table>${b.head ? `<thead><tr>${b.head.map((t) => `<th>${inlineHtml(t, ctx, where)}</th>`).join('')}</tr></thead>` : ''}<tbody>${b.rows.map((r) => `<tr>${r.map((t) => `<td>${inlineHtml(t, ctx, where)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    case 'image': { const figs = b.images.map((f) => { const img = `<img alt="${attr(f.alt)}" decoding="async" loading="lazy" src="${attr(f.src)}"${f.title ? ` title="${attr(f.title)}"` : ''}/>`; return `<figure class="step-visual">${f.bare ? img : `<a${f.zoom ? ` aria-label="${attr(f.zoom)}"` : ''} href="${attr(f.href || f.src)}" rel="noopener" target="_blank">${img}</a>`}<figcaption>${inlineHtml(f.caption, ctx, where)}</figcaption></figure>`; }).join(''); return b.group ? `<div class="group-figures">${figs}</div>` : figs; }
    case 'doc': return `<button aria-haspopup="dialog"${b.aria ? ` aria-label="${attr(b.aria)}"` : ''} class="training-source" data-reference-doc="true" data-reference-url="${attr(b.url)}" type="button">${inlineHtml(b.label, ctx, where)}</button>`;
    // 1부 훈련 표: 자리만 낸다. 표·얼굴은 lib/canon/views.ts withTraining이 정본 계산으로 바꿔 넣는다(얼굴을 장 파일에 적지 않음).
    case 'training': return `<section class="weekly-training-plan"><h4>${esc(ctx.canon.training.table.heading)}</h4></section>`;
    case 'handoff': return handoffHtml(b, ctx, where);
    case 'tree': return b.nodes.map((n) => elHtml(n, ctx, where)).join('');
  }
}

/** 묶음 → 옛 action-group HTML. */
export function groupHtml(g: ChapterGroup, lines: { id: string; cat: string; text: string; inheritLegacy: boolean; plain?: boolean }[], ctx: HtmlCtx): string {
  const where = g.id, memo = g.notes.filter((b) => b.type === 'handoff'), rest = g.notes.filter((b) => b.type !== 'handoff');
  const map = g.map ? `<a class="map-button event-map-button" href="${attr(g.map.href)}" rel="noopener" target="_blank"><span>${esc(g.map.label)}</span></a>` : '';
  const people = g.people?.length ? `<div class="task-people">${g.people.map((p) => { const c = find(ctx.canon.characters.characters, p.c, '인물'), inner = `<img alt="${attr(c.ko)} 초상화" height="66" loading="lazy" src="${attr(c.portrait)}" width="56"/><b>${esc(c.ko)}</b>`; return p.card ? `<a class="task-person" href="#person-${ctx.route}-${cardSlug(ctx, p.c)}">${inner}</a>` : `<span class="task-person">${inner}</span>`; }).join('')}</div>` : '';
  const items = lines.map((a) => { const plain = plainText(parseRefs(a.text, `${where} ${a.id}`), ctx.canon); return `<li class="action-item" data-done="false"><input aria-label="${attr(plain)}" data-inherit-legacy="${a.inheritLegacy}" data-parent-task="${attr(g.id)}" data-task-id="${attr(a.id)}" disabled="" id="${attr(a.id)}" type="checkbox"/><div class="action-label"><span class="action-category">${esc(a.cat)}</span><span class="action-text">${inlineHtml(a.text, ctx, `${where} ${a.id}`, a.plain)}</span></div></li>`; }).join('');
  return `<section class="action-group" data-group-id="${attr(g.id)}" id="${attr(g.id)}"><div class="group-heading"><h3>${inlineHtml(g.title, ctx, where)}</h3><div class="group-tools">${map}<span class="group-count" data-group-count="${attr(g.id)}">—</span></div></div>${people}${memo.map((b) => noteHtml(b, ctx, where)).join('')}<ol class="action-list">${items}</ol>${rest.map((b) => noteHtml(b, ctx, where)).join('')}</section>`;
}

/** 1부·3부 골드 글(gold.json 글은 숫자 앞을 붙여 씀) → 옛 할 일 HTML 꼴 참조 글: 참조 밖 글과 물품 뒤 글(|+)의 한글 바로 뒤 숫자 앞에 한 칸
 *  (이름 참조 바로 뒤 숫자 포함), 글 속 금액(8,000G)은 금액 표식. */
function goldText(text: string, ctx: HtmlCtx, where: string): string {
  let prev = '';
  return text.split(/(\{[^}]*\})/).map((p) => {
    if (p.startsWith('{')) {
      const k = parseRefs(p, where)[0];
      if (k.t === 'item' && /^\+\d/.test(k.form || '') && /[가-힣]$/.test(plainText([{ ...k, form: undefined }], ctx.canon))) p = p.replace('|+', '|+ ');
      // 영입 재료 단추 뒤 글도 같은 규칙(스테이지 6, 1부 '철의 활 3개'): 단추 글 안 숫자 앞 한 칸
      if (k.t === 'mat' && /^\d/.test(k.suffix)) p = p.replace('|', '| ');
      prev = plainText(parseRefs(p, where), ctx.canon);
      return p;
    }
    let s = spaceNum(p);
    if (/^\d/.test(s) && /[가-힣]$/.test(prev)) s = ' ' + s;
    if (s) prev = s;
    return s.replace(/(\d[\d,]*)G/g, (m, n: string) => (Number(n.replace(/,/g, '')).toLocaleString('en-US') === n ? `{gold:${n.replace(/,/g, '')}}` : m));
  }).join('');
}
/** 골드 항목 이름 줄 나눔: '… 뒤 · ' 바로 뒤(옛 1부·3부 골드 HTML 이름 칸 모두 이 자리, 스테이지 8). canon-gold-check 자체 시험이 쓴다. */
export const goldLabelBreaks = (t: string) => t.replace(/ 뒤 · (?=\S)/g, ' 뒤 · \n');
/** 골드 장 메모 문단: 옛 HTML처럼 앞 두 문장은 한 줄, 셋째 문장부터 줄 나눔. */
const goldNote = (t: string) => sentences(t).map((s, i) => (i < 2 ? s : '\n' + s)).join(' ');
/** 골드 항목 종류 → 옛 표의 종류 글. */
const GOLD_KIND = { carry: '지급 전까지 보관', due: '이번 장', buffer: '추천 여유금' } as const;
/** 1부·3부 장 골드: 그 스테이지 루트의 gold.json 장 하나(목표 = 항목 합, 지출 뒤 = 목표 − 이번 장(due) 합, lib/canon/gold-calc.ts). 끝 공유 안내는 gold.json screen.notice.
 *  3부 6곳(스테이지 5)·카이 1부 12곳(스테이지 6, 1~3장 빈 표 포함 [U93] 사용자 결정 12-07)이 이 한 갈래. 옮기지 않은 1부 스테이지는 옮길 때 gold.json 꼴 표식으로 맞춘다. */
function chapterGoldHtml(chapter: number, open: string, ctx: HtmlCtx, where: string): string {
  const c = (ctx.canon.gold.chapters as Record<string, Canon['gold']['chapters']['part3']>)[ctx.route]?.find((x) => x.chapter === chapter);
  if (!c) throw new Error(`${where}: gold.json ${ctx.route}에 ${chapter}장이 없다`);
  // 줄 나눔(옛 HTML의 br): 메모 줄 나눔은 gold.json 글의 줄바꿈 글자가 정한다(끝맺음에 기대지 않음 — 6단계에 gold.json 글을 명사형으로 바꿔도 남음, Fable 검토 54 M2).
  //   항목 이름은 '… 뒤 · ' 뒤에서 나눈다(goldLabelBreaks, 옛 1부·3부 골드 이름 칸 모두 이 자리).
  const L = (t: string) => T(goldLabelBreaks(t));
  const T = (t: string) => inlineHtml(goldText(t, ctx, where), ctx, where), G = (v: number) => inlineHtml(`{gold:${v}}`, ctx, where);
  const { target, afterScheduledSpend: after } = goldTotals(c.items);
  const rows = c.items.map((i) => `<tr><td><span class="gold-kind">${GOLD_KIND[i.kind]}</span><span class="gold-purpose">${L(i.label)}</span><small class="gold-item-note">${T(i.note)}</small></td><td>${G(goldAmount(i))}</td></tr>`).join('');
  const extras = c.extras.length ? `<h4>해당할 때만 추가</h4><ul class="gold-extras">${c.extras.map((e) => `<li>${L(e.label)} <b>+${G(e.amount)}</b><small>${T(e.note)}</small></li>`).join('')}</ul>` : '';
  // 목표 0G(1부 1~3장)는 유지 줄을 그리지 않는다([U93] 진행 담당 결정 12-07, 3부는 모두 0G가 아님)
  const afterLine = target === 0 ? '' : after < target ? `아래 이번 장 지출을 마치면 ${G(after)} 유지` : '이 금액은 적립금·여유금으로 유지합니다.';
  return `${open}<p class="gold-target">지출 전 권장 최소 ${G(target)}</p>${afterLine ? `<p class="gold-after">${afterLine}</p>` : ''}<table class="gold-table"><thead><tr><th>용도</th><th>준비액</th></tr></thead><tbody>${rows}</tbody></table>${extras}${c.notes.map((t) => `<p class="gold-note">${T(goldNote(t))}</p>`).join('')}<p class="gold-note">${inlineHtml(ctx.canon.gold.screen.notice, ctx, where)}</p></section>`;
}
const docsHtml = (docs: DocLink[], ctx: HtmlCtx, where: string) => docs.map((d) => noteHtml({ type: 'doc', url: d.url, label: d.label }, ctx, where)).join('');
/** 묶음 밖 블록만 쓰는 종류 → 옛 꼴 HTML(감싸는 section·h3는 블록 title, id는 블록 id). */
function outerHtml(n: OuterNote, b: ChapterBlock, ctx: HtmlCtx, where: string): string {
  const open = (cls: string) => `<section class="${cls}"${b.id ? ` id="${attr(b.id)}"` : ''}><h3>${inlineHtml(b.title, ctx, where)}</h3>`;
  switch (n.type) {
    // 2부 공통 골드: 장·금액(목표)은 gold.json war 계산, 줄 글·표 아래 글은 gold.json warScreen. 1부·3부는 장 골드(chapterGoldHtml)
    case 'gold': {
      if (n.chapter !== undefined) return chapterGoldHtml(n.chapter, open('chapter-gold'), ctx, where);
      const war = ctx.canon.gold.chapters.war, screen = ctx.canon.gold.warScreen;
      if (war.length !== screen.rows.length) throw new Error(`${where}: gold.json warScreen 줄 수(${screen.rows.length})가 war 장 수(${war.length})와 다르다`);
      const rows = war.map((c, i) => { const { target } = goldTotals(c.items); return `<tr data-gold-war-chapter="${c.chapter}"><td><b>${c.chapter}장</b><small>${inlineHtml(screen.rows[i], ctx, where)}</small></td><td>${inlineHtml(`{gold:${target}}`, ctx, where)}</td></tr>`; }).join('');
      return `${open('chapter-gold')}<table class="gold-table"><thead><tr><th>장·용도</th><th>추가 확보액</th></tr></thead><tbody>${rows}</tbody></table><p class="gold-note">${inlineHtml(screen.foot, ctx, where)}</p></section>`;
    }
    // 골드 규칙 문장: 2부는 gold.json warScreen.rule, 1부·3부는 gold.json screen(굵은 머리 lead + rule)
    case 'gold-rule': return n.war ? `<p class="gold-rule">${inlineHtml(ctx.canon.gold.warScreen.rule, ctx, where)}</p>` : `<p class="gold-rule"><b>${inlineHtml(ctx.canon.gold.screen.lead, ctx, where)}</b> ${inlineHtml(ctx.canon.gold.screen.rule, ctx, where)}</p>`;
    case 'progression':
      return `${open('chapter-progression')}${n.lead === undefined ? '' : `<p>${inlineHtml(n.lead, ctx, where)}</p>`}<table class="progression-table"><tbody>${n.rows.flatMap((r) => r.heads.map((h) => `<tr><th>${inlineHtml(h, ctx, where)}</th><td>${inlineHtml(r.text, ctx, where)}</td></tr>`)).join('')}</tbody></table>${n.text === undefined ? '' : `<p>${inlineHtml(n.text, ctx, where)}</p>`}${docsHtml(n.docs, ctx, where)}</section>`;
    // 시작 요약: 이야기 주력은 적은 인물, 추가 칸·준비 합류는 루트판 roster.handoff
    case 'carry': {
      const h = (ctx.canon.builds as Record<string, { roster: { handoff: { extraSlots?: string[]; dungeonAndPart2?: string[] } } }>)[ctx.route]?.roster.handoff;
      if (!h) throw new Error(`${where}: 루트판 ${ctx.route} 인계가 없다`);
      const faces = (ids: string[]) => `<div class="training-pair">${ids.map((id) => { const c = find(ctx.canon.characters.characters, id, '인물'); return `<span class="training-person"><img alt="" height="26" loading="lazy" src="${attr(c.portrait)}" width="22"/><b>${esc(c.ko)}</b></span>`; }).join(' ')}</div>`;
      const lane = (label: string, ids: string[]) => `<p><b>${label}</b></p>${faces(ids)}`;
      return `${open('carry-summary sequential-summary')}<p>${inlineHtml(n.intro, ctx, where)}</p>${lane('이야기 주력 · 실제 합류 뒤', n.core)}${lane('추가 칸·역할 교대', h.extraSlots || [])}${lane('기능과 역할을 준비해 합류', h.dungeonAndPart2 || [])}${docsHtml(n.docs, ctx, where)}</section>`;
    }
  }
}
/** 묶음 밖 블록 → HTML. */
export function blockHtml(b: ChapterBlock, ctx: HtmlCtx): string {
  const where = b.id || b.title;
  if (!b.notes.length && b.id) return `<span id="${attr(b.id)}"></span>`;
  return b.notes.map((n) => (n.type === 'gold' || n.type === 'gold-rule' || n.type === 'progression' || n.type === 'carry' ? outerHtml(n, b, ctx, where) : noteHtml(n, ctx, where))).join('');
}
