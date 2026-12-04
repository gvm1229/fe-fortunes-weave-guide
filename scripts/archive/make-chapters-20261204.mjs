// 할 일 장 정본 이전 스크립트(docs/canon-restructure-plan.md 5단계 계획 공통 기반 10, 2026-12-04). 한 번 쓰는 도구(관문 해시 밖).
//   node scripts/archive/make-chapters-20261204.mjs --dry-run [stage…]   — 쓰지 않고 바꿀 수 있는 비율만 보고(옛 HTML → 장 정본 → 옛 꼴 HTML → 옛 변환 트리가 같은지 블록마다)
//   node scripts/archive/make-chapters-20261204.mjs <stage>              — content/canon/chapters/<stage>.json을 쓴다(모든 블록이 같을 때만). 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).
// 바꾸는 것: react-content.json 그 스테이지 블록 HTML + playbook.json 묶음 + display-overrides.json(plain 칸으로 합침).
// 글 속 표식은 참조 글로(lib/canon/refs.ts), 맨글 이름은 같은 글자를 내는 참조로(인물 {c:id}, 병종·기능·물품 |plain). 모르는 표식·블록은 멈추고 보고한다(Fable 계획 검토 12).
// 틀(gen)은 아직 붙이지 않는다: 틀 함수는 그 틀을 처음 쓰는 스테이지에서 더하고, 그때 이 스크립트에 맞추기를 더한다.
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { loadCanon } from '../../lib/canon/load.ts';
import { bareNames } from '../../lib/canon/names.ts';
import { deriveStages } from '../../lib/canon/derive.mjs';
import { groupHtml } from '../../lib/canon/chapter-html.ts';
import { htmlCtx } from '../../lib/canon/legacy-chapters.ts';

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
      else { if (/[{}|]/.test(text)) miss('number', text); out += `{n:${text}}`; }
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

const stages = args.filter(a => !a.startsWith('--'));
const report = {};
for (const st of rc.stages) {
  if (stages.length && !stages.includes(st.id)) continue;
  const ctx = htmlCtx(canon, st.id), groups = new Map(pb.groups.filter(g => g.stage === st.id).map(g => [g.id, g]));
  const r = report[st.id] = { groups: 0, same: 0, diff: 0, miss: 0, blocks: 0, missKinds: {}, samples: [] };
  for (const b of st.blocks) {
    const g = groups.get(b.id);
    if (!g) { r.blocks++; continue; }
    r.groups++;
    try {
      const cg = groupOf(b, g, ctx);
      const lines = cg.actions.map(a => ({ id: a.id, cat: a.cat, text: a.text, inheritLegacy: a.inheritLegacy, plain: a.plain }));
      const html = groupHtml(cg, lines, ctx), same = sameBlock(st.id, b, html, true, new Set(cg.actions.filter(a => a.plain).map(a => a.id)), cg.notes.some(n => n.type === 'training'));
      if (same === true) r.same++; else { r.diff++; if (r.samples.length < 3) r.samples.push({ id: b.id, ...same }); }
    } catch (e) { if (!(e instanceof Miss)) throw e; r.miss++; const k = e.message.split(':')[0]; r.missKinds[k] = (r.missKinds[k] || 0) + 1; if (r.samples.length < 3) r.samples.push({ id: b.id, miss: e.message }); }
  }
}
for (const [id, r] of Object.entries(report)) {
  console.log(`${id}: 묶음 ${r.groups} → 같음 ${r.same} · 다름 ${r.diff} · 모르는 표식·블록 ${r.miss} ${JSON.stringify(r.missKinds)} · 묶음 밖 블록 ${r.blocks}(아직 블록 종류 없음: gold·progression·carry는 그 스테이지에서)`);
  if (process.argv.includes('--samples')) for (const s of r.samples) { if (s.miss) { console.log('   ', s.id, s.miss); continue; } let i = 0; while (i < s.old.length && s.old[i] === s.now[i]) i++; console.log('   ', s.id, i < s.old.length || i < s.now.length ? `
      옛: …${s.old.slice(Math.max(0, i - 120), i + 160)}
      새: …${s.now.slice(Math.max(0, i - 120), i + 160)}` : `그림 수 ${JSON.stringify(s.raw)}`); }
}
if (!DRY) console.log('쓰기는 묶음 밖 블록 종류(gold·progression·carry)를 더한 뒤에 연다(첫 스테이지 작업).');
