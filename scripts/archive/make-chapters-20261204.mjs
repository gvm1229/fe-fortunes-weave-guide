// 할 일 장 정본 이전 스크립트(docs/canon-restructure-plan.md 5단계 계획 공통 기반 10, 2026-12-04). 한 번 쓰는 도구(관문 해시 밖).
//   node scripts/archive/make-chapters-20261204.mjs --dry-run [stage…]   — 쓰지 않고 바꿀 수 있는 비율만 보고(옛 HTML → 장 정본 → 옛 꼴 HTML → 옛 변환 트리가 같은지 블록마다)
//   node scripts/archive/make-chapters-20261204.mjs <stage>              — content/canon/chapters/<stage>.json을 쓴다(모든 블록이 같을 때만). 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).
//   --samples: 다른 블록의 앞뒤 글을 찍는다.
// 바꾸는 것: react-content.json 그 스테이지 블록 HTML + playbook.json 묶음 + display-overrides.json(plain 칸으로 합침).
// 글 속 표식은 참조 글로(lib/canon/refs.ts), 맨글 이름은 같은 글자를 내는 참조로(인물 {c:id}, 병종·기능·물품 |plain). 모르는 표식·블록은 멈추고 보고한다(Fable 계획 검토 12).
// 틀(gen): 틀 줄이 낸 참조 글·분류가 옛 줄과 글자까지 같을 때만 그 줄을 {id, line}으로 적는다. 틀의 줄이 하나라도 안 맞으면 그 묶음은 손 글 그대로(군행동 틀은 스테이지 1, 2026-12-04).
// 묶음 밖 블록: 빈 블록·빈 자리표시(span id)·골드 규칙 문장(para)·2부 공통 골드(gold war)·장별 성장 점검(progression)·시작 요약(carry). 1부 골드(루트·장)는 그 스테이지에서 더한다.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { load } from 'cheerio';
import { loadCanon } from '../../lib/canon/load.ts';
import { bareNames } from '../../lib/canon/names.ts';
import { deriveStages, chapterTitle } from '../../lib/canon/derive.mjs';
import { groupHtml, blockHtml } from '../../lib/canon/chapter-html.ts';
import { TASK_TEMPLATES } from '../../lib/canon/templates/tasks.ts';
import { htmlCtx, stageRoute } from '../../lib/canon/legacy-chapters.ts';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const args = process.argv.slice(2), DRY = args.includes('--dry-run');
const rc = read('content/source/react-content.json'), pb = read('content/data/playbook.json'), ov = read('content/display-overrides.json');
const canon = loadCanon();
const byKo = (list, ko) => list.find(x => x.ko === ko);
class Miss extends Error {}
const miss = (kind, html) => { throw new Miss(`${kind}: ${String(html).slice(0, 160)}`); };

/** 맨글 → 참조 글(이름은 같은 글자를 내는 참조, { }는 {{ }}). */
function textRefs(t) {
  t = t.replace(/[{}]/g, m => m + m);
  const hits = bareNames(t, canon);
  if (!hits.length) return t;
  let out = '', i = 0;
  const re = new RegExp(`(?<![가-힣A-Za-z])(${hits.map(h => h.name.replace(/[.*+?^${}()|[\]\\]/g, m => '\\' + m)).sort((a, b) => b.length - a.length).join('|')})`, 'g');
  for (const m of t.matchAll(re)) { const ref = hits.find(h => h.name === m[1]).ref, [kind, id] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)];
    out += t.slice(i, m.index) + (kind === 'c' ? `{c:${id}}` : `{${kind}:${id}|plain}`); i = m.index + m[1].length; }
  return out + t.slice(i);
}
/** 옛 글 속 표식 HTML(요소의 자식들) → 참조 글. */
function inline($, el, ctx) {
  let out = '';
  for (const n of $(el).contents().toArray()) {
    if (n.type === 'text') { out += textRefs(n.data); continue; }
    if (n.type !== 'tag') continue;
    const $n = $(n), cls = ($n.attr('class') || '').split(' ')[0], text = $n.text();
    if (n.name === 'br') { if (cls !== 'copy-break') miss('br', $.html(n)); out += '\n'; continue; }
    if (n.name === 'span' && cls === 'number-token') {
      if (/^\d{1,2}\/\d{1,2}$/.test(text)) out += `{date:${text}}`;
      else if (/^Lv\d+$/.test(text)) out += `{lv:${text.slice(2)}}`;
      else if (/^명성 \d+$/.test(text)) out += `{renown:${text.slice(3)}}`;
      else if (/^[\d,]+G$/.test(text) && Number(text.slice(0, -1).replace(/,/g, '')).toLocaleString('en-US') + 'G' === text) out += `{gold:${text.slice(0, -1).replace(/,/g, '')}}`;
      else { if (/[{}|]/.test(text)) miss('number', text); out += /\d/.test(text) ? `{n:${text}}` : `{em:${text}}`; }
      continue;
    }
    if ((n.name === 'a' && cls === 'inline-person') || (n.name === 'span' && (cls === 'inline-person' || cls === 'reading-person'))) {
      const name = $n.children('span,b').last().text(), c = byKo(canon.characters.characters, name);
      if (!c) miss('인물 없음', name);
      const img = $n.children('img').length > 0, base = n.name === 'a' ? 'link' : cls === 'inline-person' ? 'chip' : 'read';
      if (img && $n.children('img').attr('src') !== c.portrait) miss('인물 그림', $.html(n));
      out += `{c:${c.id}|${base}${img ? '' : '0'}}`; continue;
    }
    if (n.name === 'span' && cls === 'class-token') { const c = canon.classes.classes.find(x => x.ko === $n.attr('data-class') && x.local); if (!c) miss('병종', $.html(n)); out += `{class:${c.id}}`; continue; }
    if (n.name === 'span' && cls === 'skill-token') {
      const name = $n.contents().toArray().filter(x => x.type === 'text').map(x => x.data).join(''), rank = $n.children('b').text(), s = canon.skills.skills.find(x => x.ko === name || x.short === name);
      if (!s || !$n.children('img').length) miss('기능', $.html(n));
      out += `{skill:${s.id}${rank ? ':' + rank : ''}${s.ko === name ? '' : '|short'}}`; continue;
    }
    if (n.name === 'strong' && cls === 'item-token') {
      if ($n.children().length) miss('물품 겹침', $.html(n));
      const i = canon.items.items.filter(x => x.ko && text.startsWith(x.ko)).sort((a, b) => b.ko.length - a.ko.length)[0];
      if (!i) miss('물품', text);
      out += `{item:${i.id}${text === i.ko ? '' : '|+' + text.slice(i.ko.length)}}`; continue;
    }
    if (n.name === 'span' && cls === 'god-token') { const g = $n.attr('data-god'), t = $n.children('span').text(), m = t.match(/^(\S+) (\S+)$/); if (!m || m[1] !== g) miss('신', $.html(n)); out += `{god:${g}:${m[2]}${$n.children('img').length ? '' : '|bare'}}`; continue; }
    if (n.name === 'a' && !cls && $n.attr('href') && !$n.children().length) { out += `{a:${$n.attr('href')}|${text}}`; continue; }
    if (n.name === 'button' && cls === 'recruit-material-button') { const label = $n.children('span').text(), slug = $n.attr('data-recruit-material'), i = canon.items.items.filter(x => x.ko && label.startsWith(x.ko)).sort((a, b) => b.ko.length - a.ko.length)[0]; if (!i) miss('재료', label); out += `{mat:${slug}:${i.id}|${label.slice(i.ko.length)}}`; continue; }
    miss(`표식 ${n.name}.${cls}`, $.html(n));
  }
  return out;
}
/** 드문 모양(tree 블록) → 요소(글 조각은 참조 글). */
function elOf($, n, ctx) {
  if (n.type === 'text') return textRefs(n.data);
  const attrs = { ...n.attribs }, children = $(n).contents().toArray().filter(x => x.type === 'text' || x.type === 'tag').map(x => elOf($, x, ctx));
  return { tag: n.name, ...(Object.keys(attrs).length ? { attrs } : {}), ...(children.length ? { children } : {}) };
}
function figureOf($, f, ctx) {
  const a = $(f).children('a'), bare = !a.length, img = bare ? $(f).children('img') : a.children('img'), cap = $(f).children('figcaption');
  if (!img.length || !cap.length) miss('그림', $.html(f));
  return { ...(bare ? { bare: true } : {}), src: img.attr('src'), alt: img.attr('alt') || '', ...(a.attr('aria-label') ? { zoom: a.attr('aria-label') } : {}), ...(!bare && a.attr('href') !== img.attr('src') ? { href: a.attr('href') } : {}), ...(img.attr('title') ? { title: img.attr('title') } : {}), caption: inline($, cap, ctx) };
}
/** 묶음 블록 HTML → 장 파일 묶음. */
function groupOf(block, g, ctx) {
  const $ = load(block.html, null, false), sec = $('section.action-group').first();
  const head = sec.children('.group-heading'), tools = head.children('.group-tools');
  const map = tools.children('a.map-button');
  if (tools.children().length - map.length !== 1) miss('묶음 도구', $.html(tools));
  const out = { kind: 'group', id: g.id, title: inline($, head.children('h3'), ctx) };
  if (Object.hasOwn(ov.groups, g.id)) out.displayTitle = ov.groups[g.id];
  if (map.length) out.map = { href: map.attr('href'), label: map.children('span').text() };
  const notes = [];
  for (const k of sec.children().toArray().slice(1)) {
    const $k = $(k), cls = ($k.attr('class') || '').split(' ')[0];
    if (cls === 'task-people') out.people = $k.children().toArray().map(p => { const name = $(p).children('b').text(), c = byKo(canon.characters.characters, name); if (!c) miss('얼굴 인물', name); return { c: c.id, ...(p.name === 'a' ? { card: true } : {}) }; });
    else if (cls === 'chapter-memo') {
      const b = { type: 'handoff' };
      for (const dt of $k.children('dt').toArray()) { const label = $(dt).text(), dd = $(dt).next('dd');
        if (label === '지원 집중') b.support = dd.children('.support-focus-row').toArray().map(r => ({ targets: $(r).find('.support-targets > a').toArray().map(a => byKo(canon.characters.characters, $(a).children('span').text())?.id || miss('지원 대상', $.html(a))), text: inline($, $(r).children('p'), ctx) }));
        else if (label === '막타 배분') { b.finish = true; if (g.stage.includes('-war-')) b.war = true; const bare = dd.children('a.inline-person').toArray().filter(a => !$(a).children('img').length).map(a => byKo(canon.characters.characters, $(a).children('span').text())?.id); if (bare.length) b.bare = [...new Set(bare)]; }
        else miss('메모', label); }
      notes.push(b);
    }
    else if (cls === 'action-list') out.actions = $k.children('li').toArray().map(li => { const inp = $(li).find('input[data-task-id]'), id = inp.attr('data-task-id'), il = inp.attr('data-inherit-legacy') === 'true', cat = $(li).find('.action-category').text();
      return Object.hasOwn(ov.actions, id) ? { id, inheritLegacy: il, cat, text: textRefs(ov.actions[id]), plain: true } : { id, inheritLegacy: il, cat, text: inline($, $(li).find('.action-text'), ctx) }; });
    else if (cls === 'chapter-cautions') notes.push({ type: 'caution', items: $k.children('li').toArray().map(li => inline($, li, ctx)) });
    else if (cls === 'group-figures') notes.push({ type: 'image', group: true, images: $k.children('figure').toArray().map(f => figureOf($, f, ctx)) });
    else if (cls === 'step-visual') notes.push({ type: 'image', images: [figureOf($, k, ctx)] });
    else if (cls === 'training-source') notes.push({ type: 'doc', url: $k.attr('data-reference-url'), label: inline($, k, ctx), ...($k.attr('aria-label') ? { aria: $k.attr('aria-label') } : {}) });
    else if (cls === 'weekly-training-plan') notes.push({ type: 'training' });
    else if (cls === 'buying-table') notes.push({ type: 'tree', kind: 'acquisition', nodes: [elOf($, k, ctx)] });
    else if (cls === 'purchase-links') notes.push({ type: 'tree', kind: 'purchase-links', nodes: [elOf($, k, ctx)] });
    else if (cls === 'spoiler-button') notes.push({ type: 'tree', kind: 'spoiler', nodes: [elOf($, k, ctx)] });
    else miss(`블록 ${k.name}.${cls}`, $.html(k));
  }
  out.notes = notes;
  if (Object.hasOwn(ov.notes, g.id)) out.plainNotes = ov.notes[g.id];
  return out;
}
/** 옛 블록 하나와 새 블록 하나를 옛 변환에 넣어 비교(훈련 표는 자리만 내므로 그 묶음은 훈련 표 밖만 비교). */
function sameBlock(stage, oldB, newHtml, isGroup, plainIds = new Set(), training = false) {
  const one = html => deriveStages({ stages: [{ id: stage, blocks: [{ ...oldB, html }] }] }, { groups: isGroup ? [{ id: oldB.id, stage }] : [] })[0].chapters[0].blocks[0];
  const strip = b => JSON.stringify({ ...b, notes: b.notes.map(n => n), raw: undefined, expected: undefined }, (k, v) => (v && v.tag === 'section' && v.children?.[0]?.tag === 'h4' && v.children[0].children?.[0] === canon.training.table.heading ? '(훈련 표)' : v));
  const a = one(oldB.html), b = one(newHtml);
  for (const x of [a, b]) { for (const id of plainIds) delete x.actions[id]; if (training) x.portraits = '(훈련 표 얼굴: withTraining이 바꿈)'; }
  return strip(a) === strip(b) && (training || JSON.stringify(a.raw) === JSON.stringify(b.raw)) ? true : { old: strip(a), now: strip(b), raw: [a.raw, b.raw] };
}

const army = read('content/data/army-actions.json');
/** 묶음 밖 블록 HTML → 장 파일 블록. */
function blockOf(block, ctx) {
  const out = { kind: 'block', ...(block.id ? { id: block.id } : {}), title: textRefs(block.title), notes: [] };
  if (!block.html) return out;
  const $ = load(block.html, null, false), top = $.root().children().toArray();
  if (top.length !== 1) miss('블록 여러 개', block.html);
  const k = top[0], $k = $(k), cls = ($k.attr('class') || '').split(' ')[0];
  const docs = () => $k.children('button.training-source').toArray().map(b => { if ($(b).attr('aria-label') || $(b).children().length) miss('문서 단추', $.html(b)); return { url: $(b).attr('data-reference-url'), label: $(b).text() }; });
  const heading = () => { if ($k.children('h3').text() !== block.title) miss('블록 제목', $.html($k.children('h3'))); if (($k.attr('id') || '') !== (block.id || '')) miss('블록 id', block.id); };
  if (k.name === 'span' && !cls && $k.attr('id') === block.id && !$k.contents().length) return out;
  // 골드 규칙 문장·2부 골드 글은 gold.json warScreen 한 벌(Fable 검토 44 M5). 1부 규칙 문장은 그 스테이지에서 더한다.
  if (k.name === 'p' && cls === 'gold-rule') {
    // 1부·3부 규칙 문장은 굵은 머리 + 나머지: gold.json screen lead·rule(스테이지 5)
    const b = $k.children('b');
    if (b.length) { const rest = $k.clone(); rest.children('b').first().remove();
      if (b.length !== 1 || $k.contents().first()[0] !== b[0] || b.text() !== canon.gold.screen.lead || inline($, rest, ctx) !== ' ' + canon.gold.screen.rule) miss('골드 규칙 문장(gold.json screen과 다름)', block.html); out.notes.push({ type: 'gold-rule' }); return out; }
    if (inline($, k, ctx) !== canon.gold.warScreen.rule) miss('골드 규칙 문장(gold.json warScreen.rule과 다름)', block.html); out.notes.push({ type: 'gold-rule', war: true }); return out;
  }
  if (k.name === 'section' && cls === 'chapter-gold') {
    // 1부·3부 장 골드: 그 스테이지 루트의 gold.json 장(금액·글은 그리는 쪽이 gold.json에서, 같은지는 아래 트리 비교가 본다)
    if ($k.attr('data-gold-route')) { if ($k.attr('data-gold-route') !== ctx.route) miss('골드 루트', block.id); heading(); out.notes.push({ type: 'gold', chapter: +$k.attr('data-gold-chapter') }); return out; }
    heading();
    const rows = $k.find('tbody tr').toArray().map(tr => inline($, $(tr).find('small'), ctx)), note = inline($, $k.children('p.gold-note'), ctx);
    if (JSON.stringify([rows, note]) !== JSON.stringify([canon.gold.warScreen.rows, canon.gold.warScreen.foot])) miss('2부 골드 글(gold.json warScreen과 다름)', block.id);
    out.notes.push({ type: 'gold', war: true });
    return out;
  }
  if (k.name === 'section' && cls === 'chapter-progression') {
    heading();
    // 같은 글이 이어지는 장은 heads로 묶는다(Fable 검토 44 M5)
    const rows = [];
    for (const tr of $k.find('tbody tr').toArray()) { const head = inline($, $(tr).children('th'), ctx), text = inline($, $(tr).children('td'), ctx), last = rows.at(-1); if (last && last.text === text) last.heads.push(head); else rows.push({ heads: [head], text }); }
    out.notes.push({ type: 'progression', rows, docs: docs() });
    return out;
  }
  if (k.name === 'section' && cls === 'carry-summary') {
    heading();
    const core = $k.children('div.training-pair').first().children('span').toArray().map(sp => byKo(canon.characters.characters, $(sp).children('b').text())?.id || miss('시작 요약 인물', $.html(sp)));
    out.notes.push({ type: 'carry', intro: inline($, $k.children('p').first(), ctx), core, docs: docs() });
    return out;
  }
  miss(`묶음 밖 블록 ${k.name}.${cls}`, block.html);
}
/** 틀 맞추기: 그 묶음 이름에 맞는 틀과 인자. 없으면 undefined. */
function templateFor(g) {
  const m = g.id.match(/^army-(theodora|leda|dietrich|cai)-(\d)$/);
  // 상급 증서 순서는 루트판 roster.armyExamQueue(Fable 검토 44 L10). 옛 army-actions.json examQueue와 같은지 여기서 한 번 본다.
  if (m) { const chapter = +m[2], q = canon.builds[m[1]].roster.armyExamQueue || [], old = army.routes[m[1]].examQueue.map(ko => byKo(canon.characters.characters, ko)?.id || miss('군행동 시험 순서 인물', ko));
    if (JSON.stringify(q) !== JSON.stringify(old)) miss('군행동 시험 순서', m[1]); return { gen: 'army', args: { chapter }, route: m[1] }; }
}
/** 묶음 메모(playbook notes) 분류·순서를 옛 묶음에 맞춘다: 주의 줄의 분류(기본 '주의'와 다르면 category, 줄마다 다르면 배열),
 *  인계 메모 블록의 자리(HTML에서는 늘 할 일 목록 앞에 그려지므로 notes 안 자리는 메모 순서만 정한다). 맞출 수 없으면 멈춘다. */
function matchNotes(cg, g) {
  const memo = new Set(['막타 배분', '지원 집중']), old = g.notes, rest = old.filter(n => !memo.has(n.category));
  const cautions = cg.notes.filter(n => n.type === 'caution'), items = cautions.flatMap(n => n.items);
  if (Object.hasOwn(ov.notes, g.id)) return cg;
  if (rest.length !== items.length) miss('메모 수', `${g.id} 옛 ${rest.length} · 주의 줄 ${items.length}`);
  let k = 0;
  for (const b of cautions) { const cats = b.items.map(() => rest[k++].category); if (cats.some(c => c !== '주의')) b.category = cats.every(c => c === cats[0]) ? cats[0] : cats; }
  const first = old.findIndex(n => memo.has(n.category)), before = first < 0 ? 0 : old.slice(0, first).length, h = cg.notes.find(n => n.type === 'handoff');
  if (h && before) { if (before !== items.length) miss('인계 메모 자리', g.id); cg.notes = [...cg.notes.filter(n => n !== h), h]; }
  return cg;
}
function applyTemplate(cg) {
  const t = templateFor(cg);
  if (!t) return { cg, lines: 0 };
  const made = TASK_TEMPLATES[t.gen].make(t.args, canon, t.route).lines, used = new Set();
  const actions = cg.actions.map(a => { const l = !a.plain && made.find(l => !used.has(l.line) && l.cat === a.cat && l.text === a.text); if (!l) return a; used.add(l.line); return { id: a.id, inheritLegacy: a.inheritLegacy, line: l.line }; });
  if (used.size !== made.length) return { cg, lines: 0, unmatched: made.filter(l => !used.has(l.line)).map(l => l.line) };
  return { cg: { kind: cg.kind, id: cg.id, title: cg.title, ...(cg.displayTitle !== undefined ? { displayTitle: cg.displayTitle } : {}), ...(cg.map ? { map: cg.map } : {}), ...(cg.people ? { people: cg.people } : {}), gen: t.gen, args: t.args, actions, notes: cg.notes, ...(cg.plainNotes ? { plainNotes: cg.plainNotes } : {}) }, lines: used.size };
}

const stages = args.filter(a => !a.startsWith('--'));
const report = {};
for (const st of rc.stages) {
  if (stages.length && !stages.includes(st.id)) continue;
  const ctx = htmlCtx(canon, st.id), groups = new Map(pb.groups.filter(g => g.stage === st.id).map(g => [g.id, g]));
  const r = report[st.id] = { groups: 0, same: 0, diff: 0, miss: 0, blocks: 0, blocksSame: 0, genGroups: 0, genLines: 0, unmatched: [], trees: 0, missKinds: {}, samples: [] };
  const chapters = []; let title = '시작 전';
  for (const b of st.blocks) {
    const g = groups.get(b.id);
    title = chapterTitle(b.title, title);
    let ch = chapters.find(c => c.title === title); if (!ch) chapters.push(ch = { title, blocks: [] });
    try {
      if (!g) {
        r.blocks++;
        const cb = blockOf(b, ctx), same = sameBlock(st.id, b, blockHtml(cb, ctx), false);
        if (same === true) r.blocksSame++; else { r.diff++; if (r.samples.length < 3) r.samples.push({ id: b.id || b.title, ...same }); }
        ch.blocks.push(cb); continue;
      }
      r.groups++;
      const { cg, lines: n, unmatched } = applyTemplate(matchNotes(groupOf(b, g, ctx), g));
      if (unmatched) r.unmatched.push(`${cg.id}: ${unmatched.join(',')}`);
      if (n) { r.genGroups++; r.genLines += n; }
      r.trees += cg.notes.filter(x => x.type === 'tree').length;
      const made = cg.gen ? TASK_TEMPLATES[cg.gen].make(cg.args, canon, stageRoute(st.id)).lines : [];
      const lines = cg.actions.map(a => { if (a.line === undefined) return { id: a.id, cat: a.cat, text: a.text, inheritLegacy: a.inheritLegacy, plain: a.plain }; const l = made.find(x => x.line === a.line); return { id: a.id, cat: l.cat, text: l.text, inheritLegacy: a.inheritLegacy }; });
      const html = groupHtml(cg, lines, ctx), same = sameBlock(st.id, b, html, true, new Set(cg.actions.filter(a => a.plain).map(a => a.id)), cg.notes.some(n => n.type === 'training'));
      if (same === true) r.same++; else { r.diff++; if (r.samples.length < 3) r.samples.push({ id: b.id, ...same }); }
      ch.blocks.push(cg);
    } catch (e) { if (!(e instanceof Miss)) throw e; r.miss++; const k = e.message.split(':')[0]; r.missKinds[k] = (r.missKinds[k] || 0) + 1; if (r.samples.length < 3) r.samples.push({ id: b.id, miss: e.message }); }
  }
  r.file = { stage: st.id, label: st.label, chapters };
}
let failed = false;
for (const [id, r] of Object.entries(report)) {
  console.log(`${id}: 묶음 ${r.groups} → 같음 ${r.same} · 묶음 밖 블록 ${r.blocks} → 같음 ${r.blocksSame} · 다름 ${r.diff} · 모르는 표식·블록 ${r.miss} ${JSON.stringify(r.missKinds)} · 틀 묶음 ${r.genGroups}(틀 줄 ${r.genLines}) · tree 블록 ${r.trees}${r.unmatched.length ? ` · 틀 안 맞음 ${r.unmatched.join(' / ')}` : ''}`);
  if (process.argv.includes('--samples')) for (const s of r.samples) { if (s.miss) { console.log('   ', s.id, s.miss); continue; } let i = 0; while (i < s.old.length && s.old[i] === s.now[i]) i++; console.log('   ', s.id, i < s.old.length || i < s.now.length ? `
      옛: …${s.old.slice(Math.max(0, i - 120), i + 160)}
      새: …${s.now.slice(Math.max(0, i - 120), i + 160)}` : `그림 수 ${JSON.stringify(s.raw)}`); }
  if (r.diff || r.miss) failed = true;
}
if (!DRY) {
  if (failed) { console.error('다른 블록이나 모르는 표식이 있어 쓰지 않았다.'); process.exit(1); }
  mkdirSync('content/canon/chapters', { recursive: true });
  for (const [id, r] of Object.entries(report)) { writeFileSync(`content/canon/chapters/${id}.json`, JSON.stringify(r.file, null, 2) + '\n'); console.log(`썼다: content/canon/chapters/${id}.json(장 ${r.file.chapters.length}개). lib/canon/load.ts CHAPTER_STAGES와 schema.ts CHAPTER_FILES에 더한다.`); }
}
