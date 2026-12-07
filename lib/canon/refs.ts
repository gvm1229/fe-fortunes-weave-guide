// 참조 글 문법(docs/canon-restructure-plan.md 2절). 글 속 이름을 맨글자 대신 "이 인물·이 병종" 표시로 적고, 토큰 배열로 풀어 화면과 검사가 함께 쓴다.
//   이름: {c:id} 인물 · {class:id} 병종({class:id:other} = 그 인물 경로 밖 병종을 일부러 가리킴) · {skill:id:B} 기능(등급 생략 가능) · {item:id:3} 물품(수량 생략 가능)
//   값: {gold:1000} · {renown:6} · {lv:20} · {support:id:3} 지원(그 인물과의 지원 단계 1~3, 자료가 쓰는 '지원 1·2·3')
//   계산 참조: {build:dietrich/esmeralda:1.final} · {exam:class-id} — 루트판(2단계)에서 푼다. build 칸: first·final(그 부 경로의 첫·마지막 병종)·next(다음 병종). exam: 시험 기능(필수 · 선택).
//   글자 { } 자체는 {{ }}로 적는다.
//   5단계(할 일, 2026-12-04): 옛 할 일 HTML 표식을 같은 꼴로 다시 만들기 위한 것.
//     값 {date:4/6} 날짜 · {n:글} 그 밖의 숫자 표식(글 그대로, 숫자가 있어야 함) · {em:글} 숫자 없는 같은 꼴 강조 · {god:칼라:1} 신 봉사 수 · {a:주소|글} 바깥 링크 · {mat:slug:물품 id|뒤 글} 영입 재료 단추 · {term:문서 주소|글} 용어 설명 단추(스테이지 6)
//     꼴 표식(이름 뒤 |): 인물 |link·|link0(얼굴 없는 링크)·|chip·|chip0·|read·|read0 · 병종 |plain · 기능 |short·|plain · 물품 |plain·|+뒤 글(굵은 글 안 뒤 글)·|gift(선물 그림+이름, 스테이지 8 세오도라 1부 theo-03) · 신 |bare
//     줄바꿈 글자(\n)는 옛 줄 나눔(br)이다.
// 가져오기 없는 순수 함수(타입만)라 node가 바로 읽는다.
import type { Canon } from './schema';

export type RefToken =
  | { t: 'text'; text: string }
  | { t: 'person'; id: string; form?: string }
  | { t: 'class'; id: string; other?: true; form?: string }
  | { t: 'skill'; id: string; rank?: string; form?: string }
  | { t: 'item'; id: string; count?: number; form?: string }
  | { t: 'date'; text: string }
  | { t: 'num'; text: string }
  | { t: 'em'; text: string }
  | { t: 'god'; name: string; n?: string; form?: string }
  | { t: 'link'; url: string; label: string }
  | { t: 'term'; url: string; label: string }
  | { t: 'mat'; slug: string; item: string; suffix: string }
  | { t: 'gold'; n: number }
  | { t: 'renown'; n: number }
  | { t: 'lv'; n: number }
  | { t: 'support'; id: string; rank?: string }
  | { t: 'build'; route: string; character: string; part: string; field: string }
  | { t: 'exam'; id: string };

const RANK = /^[SABCDE]\+?$/, NUM = /^\d+$/, SUPPORT = /^[1-3]$/;
/** 참조 하나({ } 안 글)를 토큰으로. 모양이 틀리면 던진다. */
/** 꼴 표식(5단계): 종류마다 받는 값. 물품의 +뒤 글은 따로 본다. */
export const FORMS: Record<string, readonly string[]> = { person: ['link', 'link0', 'chip', 'chip0', 'read', 'read0'], class: ['plain'], skill: ['short', 'plain'], item: ['plain', 'gift'], god: ['bare'] };
function one(full: string, where: string): RefToken {
  const need = (ok: boolean) => { if (!ok) throw new Error(`참조 모양이 틀렸다: {${full}} (${where})`); };
  const head = full.slice(0, full.indexOf(':') + 1);
  // 글 그대로인 값(콜론·막대가 글 안에 올 수 있다)
  // {n:}은 숫자가 든 값만, 숫자 없는 강조(옛 number-token 꼴의 "명성" 등)는 {em:}(Fable 검토 44 L3)
  if (head === 'n:') { need(/\d/.test(full.slice(2))); return { t: 'num', text: full.slice(2) }; }
  if (head === 'em:') { need(full.length > 3 && !/\d/.test(full.slice(3))); return { t: 'em', text: full.slice(3) }; }
  if (head === 'a:') { const bar = full.indexOf('|'); need(bar > 2 && bar < full.length - 1); return { t: 'link', url: full.slice(2, bar), label: full.slice(bar + 1) }; }
  if (head === 'term:') { const bar = full.indexOf('|'); need(bar > 5 && bar < full.length - 1); return { t: 'term', url: full.slice(5, bar), label: full.slice(bar + 1) }; }
  if (head === 'mat:') { const bar = full.indexOf('|'), [slug, item] = (bar < 0 ? full.slice(4) : full.slice(4, bar)).split(':'); need(!!slug && !!item); return { t: 'mat', slug, item, suffix: bar < 0 ? '' : full.slice(bar + 1) }; }
  const bar = full.indexOf('|'), body = bar < 0 ? full : full.slice(0, bar), form = bar < 0 ? undefined : full.slice(bar + 1);
  const [kind, ...args] = body.split(':');
  const withForm = <T extends RefToken>(tok: T, type: string): T => {
    if (form === undefined) return tok;
    need(FORMS[type]?.includes(form) || (type === 'item' && form.startsWith('+') && form.length > 1));
    return { ...tok, form };
  };
  if (kind === 'date') { need(args.length === 1 && /^\d{1,2}\/\d{1,2}$/.test(args[0]) && form === undefined); return { t: 'date', text: args[0] }; }
  if (kind === 'god') { need(args.length >= 1 && args.length <= 2 && !!args[0]); return withForm({ t: 'god', name: args[0], ...(args[1] !== undefined ? { n: args[1] } : {}) }, 'god'); }
  if (form !== undefined && !['c', 'class', 'skill', 'item'].includes(kind)) need(false);
  const num = (s?: string) => { need(!!s && NUM.test(s)); return Number(s); };
  switch (kind) {
    case 'c': need(args.length === 1 && !!args[0]); return withForm({ t: 'person', id: args[0] }, 'person');
    // {class:id:other}: 이 인물 경로에 없는 병종을 일부러 가리킴(낡은 참조 검사 예외, 2단계).
    case 'class': need(!!args[0] && (args.length === 1 || (args.length === 2 && args[1] === 'other'))); return withForm({ t: 'class', id: args[0], ...(args[1] ? { other: true as const } : {}) }, 'class');
    case 'skill': need(args.length >= 1 && args.length <= 2 && !!args[0] && (args[1] === undefined || RANK.test(args[1]))); return withForm({ t: 'skill', id: args[0], ...(args[1] ? { rank: args[1] } : {}) }, 'skill');
    case 'item': need(args.length >= 1 && args.length <= 2 && !!args[0]); return withForm({ t: 'item', id: args[0], ...(args[1] !== undefined ? { count: num(args[1]) } : {}) }, 'item');
    case 'gold': case 'renown': case 'lv': need(args.length === 1); return { t: kind, n: num(args[0]) };
    case 'support': need(args.length >= 1 && args.length <= 2 && !!args[0] && (args[1] === undefined || SUPPORT.test(args[1]))); return { t: 'support', id: args[0], ...(args[1] ? { rank: args[1] } : {}) };
    case 'build': { need(args.length === 2); const [route, character] = args[0].split('/'), [part, field] = args[1].split('.'); need(!!route && !!character && /^[123]$/.test(part) && !!field); return { t: 'build', route, character, part, field }; }
    case 'exam': need(args.length === 1 && !!args[0]); return { t: 'exam', id: args[0] };
    default: need(false); throw new Error('닿지 않음');
  }
}
/** 참조 글 → 토큰 배열. 이웃한 글 조각은 하나로 합친다. */
export function parseRefs(text: string, where = ''): RefToken[] {
  const out: RefToken[] = [];
  const push = (s: string) => { if (!s) return; const last = out[out.length - 1]; if (last?.t === 'text') last.text += s; else out.push({ t: 'text', text: s }); };
  let i = 0;
  while (i < text.length) {
    if (text.startsWith('{{', i) || text.startsWith('}}', i)) { push(text[i]); i += 2; continue; }
    if (text[i] === '}') throw new Error(`짝 없는 }: ${where} ${JSON.stringify(text)}`);
    if (text[i] !== '{') { const next = text.slice(i).search(/[{}]/); const end = next < 0 ? text.length : i + next; push(text.slice(i, end)); i = end; continue; }
    const close = text.indexOf('}', i);
    if (close < 0 || text.slice(i + 1, close).includes('{')) throw new Error(`닫히지 않은 참조: ${where} ${JSON.stringify(text)}`);
    out.push(one(text.slice(i + 1, close), where)); i = close + 1;
  }
  return out;
}
/** 루트판 루트(계산 참조 {build:<루트>/<인물>:…}). */
export const BUILD_ROUTES = ['theodora', 'leda', 'dietrich', 'cai', 'part3'] as const;
/** 토큰이 가리키는 id가 정본에 있는지. 없는 것을 모두 돌려준다. 계산 참조는 루트·인물·병종 id만 본다(값은 2단계에서 푼다). */
export function missingRefs(tokens: RefToken[], canon: Canon): string[] {
  const has = { person: new Set(canon.characters.characters.map((c) => c.id)), class: new Set(canon.classes.classes.map((c) => c.id)), skill: new Set(canon.skills.skills.map((s) => s.id)), item: new Set(canon.items.items.map((i) => i.id)) };
  const bad: string[] = [];
  for (const k of tokens) {
    if ((k.t === 'person' || k.t === 'support') && !has.person.has(k.id)) bad.push(`${k.t}:${k.id}`);
    else if ((k.t === 'class' || k.t === 'exam') && !has.class.has(k.id)) bad.push(`${k.t}:${k.id}`);
    else if (k.t === 'skill' && !has.skill.has(k.id)) bad.push(`skill:${k.id}`);
    else if (k.t === 'item' && !has.item.has(k.id)) bad.push(`item:${k.id}`);
    else if (k.t === 'mat' && !has.item.has(k.item)) bad.push(`mat:${k.item}`);
    else if (k.t === 'build') { if (!(BUILD_ROUTES as readonly string[]).includes(k.route)) bad.push(`build-route:${k.route}`); if (!has.person.has(k.character)) bad.push(`build-person:${k.character}`); }
  }
  return bad;
}
/** 계산 참조 풀이(2단계): {build:루트/인물:부.칸}은 그 루트판 병종 이름, {exam:병종}은 시험 기능 글. */
export function resolveComputed(token: Extract<RefToken, { t: 'build' | 'exam' }>, canon: Canon): string {
  const cls = (id: string) => { const c = canon.classes.classes.find((x) => x.id === id); if (!c) throw new Error(`없는 병종 id: ${id}`); return c; };
  const name = (id: string) => { const c = cls(id); return c.ko || c.en || id; };
  if (token.t === 'exam') {
    const e = cls(token.id).local?.exam, blank = (v?: string) => !v || v === '–' || v === '-';
    if (!e) throw new Error(`시험 조건 없는 병종: ${token.id}`);
    return [blank(e.required) ? '' : e.required.replace(/, /g, ' · '), blank(e.choice) ? '' : e.choice].filter(Boolean).join(' · ');
  }
  const b = (canon.builds as Record<string, { records: { character: string; parts?: Record<string, { path: string[]; next?: string } | undefined> }[] }> | undefined)?.[token.route]?.records.find((r) => r.character === token.character);
  const p = b?.parts?.[token.part];
  if (!p) throw new Error(`루트판에 없음: {build:${token.route}/${token.character}:${token.part}.${token.field}}`);
  const id = token.field === 'final' ? p.path.at(-1) : token.field === 'first' ? p.path[0] : token.field === 'next' ? p.next : undefined;
  if (!id) throw new Error(`루트판 칸 없음: {build:${token.route}/${token.character}:${token.part}.${token.field}}`);
  return name(id);
}
/** 기능 이름: 줄인 꼴(|short)이면 short, 아니면 ko. 칩 글(chapter-html)과 맨글(plainText)이 같은 함수를 쓴다(Fable 검토 45 L1). */
export function skillName(s: { ko: string; short?: string | null }, form?: string): string { return form === 'short' ? s.short || s.ko : s.ko; }

/** 토큰 → 맨글(한국어). 이름은 정본 값으로 쓰고, 한국어가 없으면(미확인) 영어 이름을 쓴다. 검사·글 비교용. */
export function plainText(tokens: RefToken[], canon: Canon): string {
  const find = <T extends { id: string }>(list: T[], id: string) => { const x = list.find((e) => e.id === id); if (!x) throw new Error(`없는 id: ${id}`); return x; };
  const name = (x: { ko: string | null; en: string | null; id: string }) => x.ko || x.en || x.id;
  return tokens.map((k) => {
    switch (k.t) {
      case 'text': return k.text;
      case 'person': return name(find(canon.characters.characters, k.id));
      case 'class': return name(find(canon.classes.classes, k.id));
      case 'skill': return skillName(find(canon.skills.skills, k.id), k.form) + (k.rank ? ` ${k.rank}` : '');
      case 'item': return name(find(canon.items.items, k.id)) + (k.count !== undefined ? ` ×${k.count}` : '') + (k.form?.startsWith('+') ? k.form.slice(1) : '');
      case 'date': case 'num': case 'em': return k.text;
      case 'god': return k.n !== undefined ? `${k.name} ${k.n}` : k.name;
      case 'link': case 'term': return k.label;
      case 'mat': return name(find(canon.items.items, k.item)) + k.suffix;
      case 'gold': return `${k.n.toLocaleString('en-US')}G`;
      case 'renown': return `명성 ${k.n}`;
      case 'lv': return `Lv${k.n}`;
      case 'support': return `${name(find(canon.characters.characters, k.id))} 지원${k.rank ? ` ${k.rank}` : ''}`;
      case 'build': case 'exam': return resolveComputed(k, canon);
    }
  }).join('');
}
