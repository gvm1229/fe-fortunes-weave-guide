// 할 일 장 정본 이전 스크립트(docs/canon-restructure-plan.md 5단계 계획 공통 기반 10, 2026-12-04). 한 번 쓰는 도구(관문 해시 밖).
//   node scripts/archive/make-chapters-20261204.mjs --dry-run [stage…]   — 쓰지 않고 바꿀 수 있는 비율만 보고(옛 HTML → 장 정본 → 옛 꼴 HTML → 옛 변환 트리가 같은지 블록마다)
//   node scripts/archive/make-chapters-20261204.mjs <stage>              — content/canon/chapters/<stage>.json을 쓴다(모든 블록이 같을 때만). 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).
//   --samples: 다른 블록의 앞뒤 글을 찍는다.
// 바꾸는 것: react-content.json 그 스테이지 블록 HTML + playbook.json 묶음 + display-overrides.json(plain 칸으로 합침).
// 글 속 표식은 참조 글로(lib/canon/refs.ts), 맨글 이름은 같은 글자를 내는 참조로(인물 {c:id}, 병종·기능·물품 |plain). 모르는 표식·블록은 멈추고 보고한다(Fable 계획 검토 12).
// 틀(gen): 틀 줄이 낸 참조 글·분류가 옛 줄과 글자까지 같을 때만 그 줄을 {id, line}으로 적는다. 틀의 줄이 하나라도 안 맞으면 그 묶음은 손 글 그대로(군행동 틀은 스테이지 1, 2026-12-04).
// 묶음 밖 블록: 빈 블록·빈 자리표시(span id)·골드 규칙 문장(para)·2부 공통 골드(gold war)·장별 성장 점검(progression)·시작 요약(carry). 1부 골드(루트·장)는 그 스테이지에서 더한다.
// 스테이지 6(cai-plan, 2026-12-07): 1부 골드(gold chapter, 12-07부터 1~3장·5장 예시도 장 번호만 [U93])·점검 표 뒤 문단(text)·지원 집중 대상(12-07부터 모두 얼굴 [U94])·용어 단추({term:})·1부 틀(part1Template: 줄 꼴 정규식 → 인자, 같은 분류·참조·숫자 묶음일 때만)·--allow=<블록>.
// 스테이지 7(leda-plan, 2026-12-07): 준비도 틀 인자는 who(+heal·deadline)만(역할 글 = 루트판 lane일 때만)·주간 봉사 일요일 갱신 꼴(service-sunday)·이름 없는 기능 칩 합치기·leda-04 닫히지 않은 굵은 글 고침(HTML_FIX)·지원 대상 얼굴 섞임도 모두 얼굴·--allow를 묶음에도·--samples=all.
// 스테이지 8(theodora-plan, 2026-12-07): service-sunday 넘김 문장 없는 꼴(pass:false)·점검 표 앞 문단(progression.lead)·그림 없는 기능 칩(prep-boons 백마술 → 그림 있는 기능 칩)·선물 표식(theo-03 → {item:id|gift}, 사전 이름)·
//   다른 이름 물품 굵은 글(theo-08 '코샤루가' → 사전 이름 코샬루 가아)·--gold-markup(옛 1부 골드 HTML의 꼴 표식을 gold.json 글에 옮김, 띄어쓰기는 gold.json 그대로).
// 스테이지 9(dietrich-plan, 2026-12-07): service-sunday 봉사 신 순서 앞 '남은 ' 꼴(left:true).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { load } from 'cheerio';
import { loadCanon } from '../../lib/canon/load.ts';
import { bareNames } from '../../lib/canon/names.ts';
import { deriveStages, chapterTitle } from '../../lib/canon/derive.mjs';
import { parseRefs, plainText } from '../../lib/canon/refs.ts';
import { groupHtml, blockHtml } from '../../lib/canon/chapter-html.ts';
import { TASK_TEMPLATES } from '../../lib/canon/templates/tasks.ts';
import { htmlCtx, stageRoute } from '../../lib/canon/legacy-chapters.ts';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const args = process.argv.slice(2), DRY = args.includes('--dry-run'), ALLOW = args.filter(a => a.startsWith('--allow=')).map(a => a.slice(8));
const SAMPLE_MAX = args.includes('--samples=all') ? Infinity : 3;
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
  let out = '', strip = '';
  for (const n of $(el).contents().toArray()) {
    if (n.type === 'text') { out += textRefs(n.data.slice(strip.length)); strip = ''; continue; }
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
      const name = $n.contents().toArray().filter(x => x.type === 'text').map(x => x.data).join(''), rank = $n.children('b').text();
      // 스테이지 7(leda-plan): 이름 없는 기능 칩(그림만) 바로 뒤 맨글이 그 기능 이름으로 시작하면 칩 하나로 합친다(화면 글 같음, 트리는 다름 → --allow·regen)
      if (!name && !rank && n.next?.type === 'text') { const s0 = canon.skills.skills.find(x => x.icon === $n.children('img').attr('src')); if (s0 && n.next.data.startsWith(s0.ko)) { out += `{skill:${s0.id}}`; strip = s0.ko; continue; } }
      const s = canon.skills.skills.find(x => x.ko === name || x.short === name);
      // 스테이지 8(theodora-plan): 그림 없는 기능 칩(prep-boons '백마술' 하나뿐)은 다른 기능 칩과 같은 그림 있는 칩으로(그림 +1 → --allow·regen)
      if (s && !$n.children('img').length && !rank && STAGE8_FIX.skillNoIcon.includes(s.id)) { out += `{skill:${s.id}}`; continue; }
      if (!s || !$n.children('img').length) miss('기능', $.html(n));
      out += `{skill:${s.id}${rank ? ':' + rank : ''}${s.ko === name ? '' : '|short'}}`; continue;
    }
    // 스테이지 8(theodora-plan): 선물 표식(theo-03 한 곳, 그림+이름)은 물품 꼴 표식 |gift(같은 그림·모양), 다른 이름(두 자루 생선칼)은 사전 이름으로(--allow·regen)
    if (n.name === 'span' && cls === 'gift-token') { const nm = $n.children('span').text(), i = canon.items.items.find(x => x.kind === 'gift' && (x.ko === nm || (x.aliases || []).includes(nm))); if (!i || !STAGE8_FIX.gift) miss('선물', $.html(n)); out += `{item:${i.id}|gift}`; continue; }
    if (n.name === 'strong' && cls === 'item-token') {
      if ($n.children().length) miss('물품 겹침', $.html(n));
      const alias = STAGE8_FIX.alias.find(([a]) => text.startsWith(a));
      if (alias) { out += `{item:${alias[1]}|+${text.slice(alias[0].length)}}`; continue; }
      const i = canon.items.items.filter(x => x.ko && text.startsWith(x.ko)).sort((a, b) => b.ko.length - a.ko.length)[0];
      if (!i) miss('물품', text);
      out += `{item:${i.id}${text === i.ko ? '' : '|+' + text.slice(i.ko.length)}}`; continue;
    }
    if (n.name === 'span' && cls === 'god-token') { const g = $n.attr('data-god'), t = $n.children('span').text(), m = t.match(/^(\S+) (\S+)$/); if (!m || m[1] !== g) miss('신', $.html(n)); out += `{god:${g}:${m[2]}${$n.children('img').length ? '' : '|bare'}}`; continue; }
    if (n.name === 'a' && !cls && $n.attr('href') && !$n.children().length) { out += `{a:${$n.attr('href')}|${text}}`; continue; }
    // 용어 설명 단추(스테이지 6): aria-label은 '글 설명'
    if (n.name === 'button' && cls === 'term-help') { if ($n.children().length || $n.attr('aria-label') !== `${text} 설명`) miss('용어 단추', $.html(n)); out += `{term:${$n.attr('data-reference-url')}|${text}}`; continue; }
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
// 스테이지 7(leda-plan): 옛 HTML의 닫히지 않은 물품 굵은 글(leda-04 '선더 소드 교환은…')은 뒤 할 일·주의·그림까지 굵은 글로 감쌌다. 물품 이름 뒤에서 닫는다(화면 글 같음, 트리는 다름 → --allow·regen).
// 스테이지 8: 다른 이름 물품 굵은 글('코샤루가 10개' → 사전 이름 '코샬루 가아 10개')·그림 없는 기능 칩·선물 표식 고침을 켬(theodora-plan만)
const STAGE8_FIX = { alias: args.includes('theodora-plan') ? [['코샤루가', '코샬루 가아']] : [], skillNoIcon: args.includes('theodora-plan') ? ['white_magic'] : [], gift: args.includes('theodora-plan') };
const HTML_FIX = { 'leda-04': [['<strong class="item-token">선더 소드 교환은', '<strong class="item-token">선더 소드</strong> 교환은']] };
function groupOf(block, g, ctx) {
  let html = block.html;
  for (const [a, b] of HTML_FIX[g.id] || []) { if (html.split(a).length !== 2) miss('HTML 고침 자리', g.id); html = html.replace(a, b); }
  const $ = load(html, null, false), sec = $('section.action-group').first();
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
        if (label === '지원 집중') b.support = dd.children('.support-focus-row').toArray().map(r => { const as = $(r).find('.support-targets > a').toArray();
          // [U94] 12-07: 얼굴 섞임도 모두 얼굴 단추(스테이지 7 레다 하르빈)
          return { targets: as.map(a => byKo(canon.characters.characters, $(a).children('span').text())?.id || miss('지원 대상', $.html(a))), text: inline($, $(r).children('p'), ctx) }; }); // [U94] 12-07: 얼굴 없던 대상도 얼굴 단추(bare 없음, --dry-run에서 그 블록은 다름 → --allow)
        else if (label === '막타 배분') { b.finish = true; if (g.stage.includes('-war-')) b.war = true; const ps = dd.children('a.inline-person').toArray(), idOf = a => byKo(canon.characters.characters, $(a).children('span').text())?.id, withImg = new Set(ps.filter(a => $(a).children('img').length).map(idOf));
          // 스테이지 9(dietrich-plan): 같은 인물이 그림 있는 링크로도 나오면 bare에 넣지 않는다(옛 HTML 파비오 첫 링크만 그림 없음 → 둘 다 얼굴, 그림 +1 → --allow·regen)
          const bare = ps.filter(a => !$(a).children('img').length).map(idOf).filter(id => !withImg.has(id)); if (bare.length) b.bare = [...new Set(bare)]; }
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
    if ($k.attr('data-gold-route')) { if ($k.attr('data-gold-route') !== ctx.route) miss('골드 루트', block.id); heading();
      const n = { type: 'gold', chapter: +$k.attr('data-gold-chapter') };
      // [U93] 12-07: 1~3장(표 없는 장)도 gold.json 표 꼴, 5장 예시 문단은 지움(장 번호만 적음, --dry-run에서 그 블록은 다름 → --allow)
      out.notes.push(n); return out; }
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
    // 표 앞 문단(스테이지 8 세오도라 1부 5~12장)은 lead, 표 뒤 문단은 text. 그 밖의 자리·여러 개는 멈춘다.
    const paras = $k.children('p').toArray(), table = $k.children('table')[0], lead = paras.filter(p => p.next === table), after = paras.filter(p => p.prev === table);
    if (paras.length !== lead.length + after.length || lead.length > 1 || after.length > 1 || (lead.length && $k.children()[1] !== lead[0])) miss('점검 문단', block.title);
    out.notes.push({ type: 'progression', ...(lead.length ? { lead: inline($, lead[0], ctx) } : {}), rows, ...(after.length ? { text: inline($, after[0], ctx) } : {}), docs: docs() });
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
// 1부 틀(스테이지 6): 옛 손 글 줄을 줄마다 꼴(정규식, 줄 전체)로 알아보고 인자를 뽑는다. 틀 글은 [U91] 명사형이라 옛 글과 다르므로,
// 같은 분류이고 참조·숫자 묶음이 같을 때만 틀 줄로 바꾼다(바뀐 화면 글은 허용 목록 [U91]). 꼴에 안 맞는 줄은 같은 묶음의 손 글로 남는다.
const RE = s => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/@@/g, '(.+?)').replace(/##/g, '(\\d+)') + '$');
const START_TAIL = ' · \n실제 합류 뒤 역할 수행 가능 여부 확인 · \n이야기 전투 주력 강제 교체 없음 · \n시험 레벨에 가까운데 필수 기능만 부족하면 던전 별도 편성 · \n실제 시험 전 현재 자격·합격률 확인';
const SKIP_OLD = ' \n이미 이번 주 봉사했거나 이야기 진행으로 해당 리셋까지 가지 않았으면 이 줄은 생략한다. \n모두 3이면 추가 봉사를 하지 않는다. \n';
const P1 = {
  'xp-review': [[RE('주력이 권장 {lv:##}을 넘기기 전, {renown:##}·기능·해금이 모자라 이 시점의 목표 성장 병과로 전직하지 못했다면 보유한 인물 경험치 축복을 끈다(OFF). 전직 후에는 원래 쓰던 보너스(ON)를 복구하며, 이미 목표 병과인 주력은 ON 상태만 확인한다.'), (m, A) => { A.level = +m[1]; A.renown = +m[2]; return 'setting'; }]],
  // 준비도 인자는 who(+heal·deadline)만(Fable 검토 51 M2). 역할 글·마감 장·중급 병종·Lv20은 틀이 루트판에서 읽으므로 옛 글과 글자까지 같을 때만 틀 줄(스테이지 7에서 이 꼴로 고침).
  ready: [[RE('@@' + START_TAIL), (m, A, a, cg, route) => { const who = cg.id.match(/^ready-[a-z]+-(.+)$/)?.[1]; if (!who || readyPart(route, who)?.lane !== m[1]) return; A.who = who; if (a.cat === '회복 준비') A.heal = true; return 'start'; }],
    [RE('##장 종료 전까지 {c:@@}의 {lv:##}·{class:@@} 확인 · 이미 중급 이상·{lv:##}이면 이 단계 추가 육성 생략 · 늦은 합류의 이미 지난 레벨은 되돌리지 않음'), (m, A) => { if (m[3] !== m[5] || m[3] !== '20') return; Object.assign(A, { who: m[2], deadline: true }); return 'deadline'; }]],
  calendar: [[RE('자유행동이 열리면 이 루트 달력의 관전·공휴일·행사·생일·아직 안 본 선택 장면을 확인한다. \n날짜별 귀환·참가 체크를 먼저 보고 원정 시간을 잡는다. \n실제 달력과 자료의 날짜·시간이 다르면 현재 표시를 우선한다.'), () => 'open']],
  'exam-dungeon': [[RE('목표 병과의 시험 화면을 확인한다. 해당 인물이 시험 권장 레벨에 가까우면서 필수 기능 등급이 부족할 때만 던전 반복을 준비한다.'), () => 'check'],
    [RE('조건을 충족한 인물만 던전에서 쓸 수 있는 부족한 기능을 올린다. 필요한 등급에 닿으면 귀환해 시험을 확인한다.'), () => 'dungeon']],
  holiday: [[RE('{date:@@} 달력에서 실제 참가할 수 있는 행사·알현·대화 표시와 장소를 먼저 확인한다. \n제도 방문이 필요한 참가 표시가 있으면 정해진 시각 전에 귀환하고, 이미 제도에 있으면 추가 왕복하지 않는다. \n공휴일 표시만 있고 참가할 내용이 없으면 귀환 불필요로 확인한다.'), (m, A) => { A.date = m[1]; return 'return'; }],
    [RE('{date:@@}에 실제 열린 행사·알현·대화가 있으면 참가 후 체크한다. \n전용 행사가 없으면 달력의 공휴일 확인으로 마치며 존재하지 않는 퀘스트·보상·참가비를 만들어 기록하지 않는다.'), (m, A) => (A.date === undefined || A.date === m[1] ? (A.date = m[1], 'attend') : undefined)]],
  watch: [[RE('{date:@@} @@ 전에 다그시온으로 돌아온다. 가능하면 전날 귀환하고 이미 제도에 있으면 관전까지 머문다. 다른 루트의 날짜를 그대로 쓰지 않는다.'), (m, A) => { A.date = m[1]; if (m[2] !== '관전 접수 시각') A.time = m[2]; return 'return'; }]],
  service: [[RE('자료상 {date:@@} 주차: 첫 주의 미사용분에 이번 주 1회만 봉사한다. \n@@ 중 첫 미달 목표를 고른다.' + SKIP_OLD + '현재 게임의 해당 주차·미사용 여부를 우선한다.'), (m, A) => { A.first = gods(m[2]); return week(A, { date: m[1], reset: 0 }); }],
    [RE('자료상 {date:@@} 주차: ##번째 일요일 리셋 뒤에 이번 주 1회만 봉사한다. \n남은 @@이 기본 목표이며 앞 목표가 미달이면 그 신부터다.' + SKIP_OLD + '현재 게임의 해당 주차·미사용 여부를 우선한다.'), (m, A) => { A.rest = gods(m[3]); return week(A, { date: m[1], reset: +m[2] }); }],
    [RE('실제 달력의 추가 주차가 있을 때만: ##번째 일요일 리셋 뒤에 이번 주 1회만 봉사한다. \n남은 @@이 기본 목표이며 앞 목표가 미달이면 그 신부터다.' + SKIP_OLD + '해당 주차가 없으면 넘김으로 확인하고 실제 봉사 횟수에 더하지 않는다.'), (m, A) => { A.rest = gods(m[2]); return week(A, { reset: +m[1] }); }],
    [RE('{date:@@} 주간 갱신 뒤 · \n아래 5종 중 이번 주 메뉴에 열린 훈련에서 목표 미달인 종류만 선택 · \n현재 영입·의욕·기능 등급 확인 후 실행 · \n이미 목표 이상인 종류는 생략'), (m, A) => { const k = (A.weeks || []).findIndex(w => w.date === m[1]); return k < 0 ? undefined : `training-${k}`; }]],
};
const readyPart = (route, who) => canon.builds[route]?.records.find(r => r.character === who)?.parts?.['1'];
// 주간 봉사 일요일 갱신 꼴(스테이지 7 레다 1부, 틀 service-sunday): 장 첫날 확인 줄·일요일 봉사 줄·훈련 줄(훈련 줄 꼴은 service와 같음)
const SUNDAY_TRAINING = P1.service[3][0];
P1['service-sunday'] = [
  [RE('이 장 첫날, 이번 주 봉사를 이미 했는지 확인한다. 아직 안 했으면 현재 목표 신의 길일 또는 일요일에 1회를 쓴다. 장이 바뀌어도 일요일 전에는 새 횟수가 아니다.'), (m, A) => { A.opening = true; return 'opening'; }],
  [RE('{date:@@} 일요일 갱신 후 신전 접수에서 이번 주 1회 봉사한다. \n@@ 중 첫 미달 목표를 고른다. \n앞 루트 목표가 밀렸다면 전체 우선순위의 첫 미달부터다. \n별표 인물 2명·의욕 1씩을 확인한다. \n이야기 진행으로 이날 자유행동이 없으면 이 줄을 넘김으로 확인하고 봉사를 실행한 횟수에 더하지 않는다.'),
    (m, A) => { const [g, left] = leftGods(m[2]); if (A.gods && (JSON.stringify(A.gods) !== JSON.stringify(g) || !!A.left !== left)) return; A.gods = g; if (left) A.left = true; (A.temples ||= []).push(m[1]); return `temple-${A.temples.length - 1}`; }],
  // 스테이지 8(theodora-plan): 끝의 '자유행동 없으면 넘김' 문장이 없는 꼴(pass:false). 한 묶음 안 봉사 줄은 같은 꼴이어야 한다.
  [RE('{date:@@} 일요일 갱신 후 신전 접수에서 이번 주 1회 봉사한다. \n@@ 중 첫 미달 목표를 고른다. \n앞 루트 목표가 밀렸다면 전체 우선순위의 첫 미달부터다. \n별표 인물 2명·의욕 1씩을 확인한다.'),
    (m, A) => { const [g, left] = leftGods(m[2]); if (A.gods && (JSON.stringify(A.gods) !== JSON.stringify(g) || !!A.left !== left)) return; if ((A.temples || []).length && A.pass !== false) return; A.gods = g; if (left) A.left = true; A.pass = false; (A.temples ||= []).push(m[1]); return `temple-${A.temples.length - 1}`; }],
  [SUNDAY_TRAINING, (m, A) => { if (!(A.temples || []).includes(m[1])) return; (A.trainings ||= []).push(m[1]); return `training-${A.trainings.length - 1}`; }],
];
const P1_FINAL = { 'service-sunday': A => { const o = { opening: A.opening ?? false, temples: A.temples ?? [], trainings: A.trainings ?? [], ...(A.gods ? { gods: A.gods } : {}), ...(A.left ? { left: true } : {}), ...(A.pass === false ? { pass: false } : {}) }; for (const k of Object.keys(A)) delete A[k]; Object.assign(A, o); } };
const gods = t => t.split(' → ').map(x => { const m = x.match(/^\{god:([^:}]+):(\d)(\|bare)?\}$/); if (!m) throw new Miss(`봉사 신 순서: ${t}`); return [m[1], +m[2], ...(m[3] ? ['bare'] : [])]; });
// 스테이지 9(dietrich-plan): 봉사 신 순서 앞 '남은 '(디트리히 1부 봉사 줄 꼴) → service-sunday 인자 left
const leftGods = t => t.startsWith('남은 ') ? [gods(t.slice(3)), true] : [gods(t), false];
const week = (A, w) => { (A.weeks ||= []).push(w); return `temple-${A.weeks.length - 1}`; };
const P1_KIND = id => (id.match(/^(xp-review|ready|calendar|holiday|watch|service)-/) || [])[1] || (/^sequential-dungeon-/.test(id) ? 'exam-dungeon' : undefined);
/** 1부 틀: 줄마다 꼴을 알아보고 인자·이름표를 뽑는다(같은 이름표·다른 인자면 그 줄은 손 글). 뽑힌 줄이 없으면 undefined. */
function part1Template(cg, route) {
  const kind0 = P1_KIND(cg.id); if (!kind0) return;
  // 주간 봉사는 카이 꼴(service)과 일요일 갱신 꼴(service-sunday, 스테이지 7) 중 줄이 맞는 쪽
  for (const kind of kind0 === 'service' ? ['service', 'service-sunday'] : [kind0]) {
    const A = {}, labels = new Map();
    for (const a of cg.actions) { if (a.plain) continue; for (const [re, f] of P1[kind]) { const m = a.text.match(re); if (!m) continue; const l = f(m, A, a, cg, route); if (l && ![...labels.values()].includes(l)) labels.set(a.id, l); break; } }
    if (labels.size) { P1_FINAL[kind]?.(A); return { gen: kind, args: A, labels }; }
  }
}
const meaningOf = t => JSON.stringify([parseRefs(t).filter(k => k.t !== 'text').map(k => JSON.stringify(k)).sort(), (t.match(/\d/g) || []).sort()]);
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
  // 인계 메모가 주의 줄 사이에 있던 묶음(1부, 스테이지 6)은 주의 줄 뒤로 둔다: HTML은 늘 할 일 목록 앞에 그리므로 화면은 같고, 옛 playbook 메모 순서만 다르다(regen)
  if (h && before) cg.notes = [...cg.notes.filter(n => n !== h), h];
  return cg;
}
function applyTemplate(cg, route) {
  const p = part1Template(cg, route);
  if (p) {
    // 틀 줄: 이름표가 붙은 줄은 같은 분류·같은 참조·숫자 묶음일 때만. 틀이 낸 줄을 모두 쓰지 못하면 묶음 전체를 손 글로 둔다.
    let made; try { made = TASK_TEMPLATES[p.gen].make(p.args, canon, route).lines; } catch { return { cg, lines: 0, unmatched: ['인자'] }; }
    const used = new Set(), actions = cg.actions.map(a => { const l = p.labels.has(a.id) && made.find(x => x.line === p.labels.get(a.id)); if (!l || l.cat !== a.cat || meaningOf(l.text) !== meaningOf(a.text)) return a; used.add(l.line); return { id: a.id, inheritLegacy: a.inheritLegacy, line: l.line }; });
    if (used.size !== made.length) return { cg, lines: 0, unmatched: made.filter(l => !used.has(l.line)).map(l => l.line) };
    return { cg: { kind: cg.kind, id: cg.id, title: cg.title, ...(cg.displayTitle !== undefined ? { displayTitle: cg.displayTitle } : {}), ...(cg.map ? { map: cg.map } : {}), ...(cg.people ? { people: cg.people } : {}), gen: p.gen, args: p.args, actions, notes: cg.notes, ...(cg.plainNotes ? { plainNotes: cg.plainNotes } : {}) }, lines: used.size };
  }
  const t = templateFor(cg);
  if (!t) return { cg, lines: 0 };
  const made = TASK_TEMPLATES[t.gen].make(t.args, canon, t.route).lines, used = new Set();
  const actions = cg.actions.map(a => { const l = !a.plain && made.find(l => !used.has(l.line) && l.cat === a.cat && l.text === a.text); if (!l) return a; used.add(l.line); return { id: a.id, inheritLegacy: a.inheritLegacy, line: l.line }; });
  if (used.size !== made.length) return { cg, lines: 0, unmatched: made.filter(l => !used.has(l.line)).map(l => l.line) };
  return { cg: { kind: cg.kind, id: cg.id, title: cg.title, ...(cg.displayTitle !== undefined ? { displayTitle: cg.displayTitle } : {}), ...(cg.map ? { map: cg.map } : {}), ...(cg.people ? { people: cg.people } : {}), gen: t.gen, args: t.args, actions, notes: cg.notes, ...(cg.plainNotes ? { plainNotes: cg.plainNotes } : {}) }, lines: used.size };
}

const stages = args.filter(a => !a.startsWith('--'));
// --gold-markup <stage>(스테이지 8): 옛 1부 골드 블록(4~12장) HTML의 꼴 표식(인물 칩·명성·지원·강조·물품 뒤 글·기능 등급·재료 단추)을 gold.json 그 루트 장 글에 옮긴다.
//   글자·띄어쓰기는 gold.json 글 그대로(준비 화면·옛 chapter-gold.json 맨글이 바뀌지 않게), 표식만 옛 HTML에서. 줄 나눔(br)은 그리는 쪽 규칙(chapter-html goldBreaks)이 내므로 적지 않는다.
if (args.includes('--gold-markup')) {
  const st = rc.stages.find(s => s.id === stages[0]), ctx = htmlCtx(canon, st.id), route = stageRoute(st.id), G = read('content/canon/gold.json');
  const ws = c => /\s/.test(c);
  // S(gold.json 글)의 맨글에 R(옛 HTML 참조 글)의 토큰을 공백 빼고 맞춰, 글 조각은 S 맨글 그대로·참조는 R 것으로
  function merge(S, R, where) {
    const PS = plainText(parseRefs(S, where), canon);
    let c = 0, out = '';
    const take = n => { const s0 = c; let k = 0; while (c < PS.length && ws(PS[c])) c++; const f = c; while (k < n) { if (c >= PS.length) throw new Miss(`골드 글 맞추기(${where}): ${S} ⇄ ${R}`); if (!ws(PS[c])) k++; c++; } return [PS.slice(s0, f), PS.slice(f, c)]; };
    // 참조 글 조각 그대로 다시 쓰기 위해 R을 토큰 단위로 잘라 둔다
    const pieces = R.replace(/\n/g, '').split(/(\{(?!\{)[^{}]*\})/).filter(x => x !== '');
    for (const pc of pieces) {
      if (!pc.startsWith('{') || pc.startsWith('{{')) { const t = pc.replace(/\{\{/g, '{').replace(/\}\}/g, '}'); const [lead, body] = take(t.replace(/\s/g, '').length); out += (lead + body).replace(/[{}]/g, m => m + m); continue; }
      const k = parseRefs(pc, where)[0], n = plainText([k], canon).replace(/\s/g, '').length, [lead, body] = take(n);
      if (k.t === 'gold') { out += lead + body; continue; }
      if (k.t === 'item' && k.form?.startsWith('+')) { const ko = plainText([{ ...k, form: undefined }], canon); if (!body.startsWith(ko)) throw new Miss(`골드 물품 이름(${where}): ${body}`); out += `${lead}{item:${k.id}|+${body.slice(ko.length)}}`; continue; }
      if (k.t === 'mat') { const ko = plainText([{ t: 'item', id: k.item }], canon); if (!body.startsWith(ko)) throw new Miss(`골드 재료 이름(${where}): ${body}`); out += `${lead}{mat:${k.slug}:${k.item}|${body.slice(ko.length)}}`; continue; }
      out += lead + pc;
    }
    if (PS.slice(c).trim()) throw new Miss(`골드 글 남음(${where}): ${PS.slice(c)}`);
    return out + PS.slice(c);
  }
  let n = 0;
  for (const b of st.blocks.filter(b => b.html?.includes('data-gold-route'))) {
    const $ = load(b.html, null, false), ch = +$('section').attr('data-gold-chapter'), c = G.chapters[route].find(x => x.chapter === ch);
    if (!c.items.length) continue;
    const rows = $('tbody tr').toArray(), lis = $('ul.gold-extras > li').toArray(), notes = $('p.gold-note').toArray().slice(0, -1);
    if (rows.length !== c.items.length || lis.length !== c.extras.length || notes.length !== c.notes.length) throw new Error(`${b.id}: 골드 줄 수가 gold.json과 다르다`);
    const set = (o, k, el, where) => { const v = merge(o[k], inline($, el, ctx), where); if (v !== o[k]) { o[k] = v; n++; } };
    rows.forEach((tr, i) => { set(c.items[i], 'label', $(tr).find('span.gold-purpose')[0], `${b.id} items[${i}].label`); set(c.items[i], 'note', $(tr).find('small.gold-item-note')[0], `${b.id} items[${i}].note`); });
    lis.forEach((li, i) => { const lab = $(li).clone(); lab.children('b,small').remove(); set(c.extras[i], 'label', lab[0], `${b.id} extras[${i}].label`); c.extras[i].label = c.extras[i].label.replace(/\s+$/, ''); set(c.extras[i], 'note', $(li).children('small')[0], `${b.id} extras[${i}].note`); });
    notes.forEach((p, i) => { const v = merge(c.notes[i], inline($, p, ctx), `${b.id} notes[${i}]`); if (v !== c.notes[i]) { c.notes[i] = v; n++; } });
  }
  writeFileSync('content/canon/gold.json', JSON.stringify(G, null, 2) + '\n');
  console.log(`gold.json ${route} 바꾼 칸 ${n}`); process.exit(0);
}
const report = {};
for (const st of rc.stages) {
  if (stages.length && !stages.includes(st.id)) continue;
  const ctx = htmlCtx(canon, st.id), groups = new Map(pb.groups.filter(g => g.stage === st.id).map(g => [g.id, g]));
  const r = report[st.id] = { groups: 0, same: 0, diff: 0, miss: 0, blocks: 0, blocksSame: 0, genGroups: 0, genLines: 0, unmatched: [], allowed: [], trees: 0, missKinds: {}, samples: [] };
  const chapters = []; let title = '시작 전';
  for (const b of st.blocks) {
    const g = groups.get(b.id);
    title = chapterTitle(b.title, title);
    let ch = chapters.find(c => c.title === title); if (!ch) chapters.push(ch = { title, blocks: [] });
    try {
      if (!g) {
        r.blocks++;
        const cb = blockOf(b, ctx), same = sameBlock(st.id, b, blockHtml(cb, ctx), false);
        // --allow=<블록 id 또는 제목>: 다름을 알고 쓰는 블록(트리 차이는 canon-chapters-check가 regen으로 요구, 스테이지 6 카이 1부 시작 요약의 두 칸 빈칸)
        if (same === true || ALLOW.includes(b.id || b.title)) { r.blocksSame++; if (same !== true) r.allowed.push(b.id || b.title); } else { r.diff++; if (r.samples.length < SAMPLE_MAX) r.samples.push({ id: b.id || b.title, ...same }); }
        ch.blocks.push(cb); continue;
      }
      r.groups++;
      // 옛 트리와 같은지는 틀을 붙이기 전(손 글 그대로)으로 본다: 1부 틀 글은 [U91] 명사형이라 옛 글과 다르다(뜻·숫자는 applyTemplate이 봄). 군행동 틀은 글자까지 같을 때만 붙는다.
      const cg0 = matchNotes(groupOf(b, g, ctx), g), { cg, lines: n, unmatched } = applyTemplate(cg0, stageRoute(st.id));
      if (unmatched) r.unmatched.push(`${cg.id}: ${unmatched.join(',')}`);
      if (n) { r.genGroups++; r.genLines += n; }
      r.trees += cg.notes.filter(x => x.type === 'tree').length;
      const lines = cg0.actions.map(a => ({ id: a.id, cat: a.cat, text: a.text, inheritLegacy: a.inheritLegacy, plain: a.plain }));
      const html = groupHtml(cg0, lines, ctx), same = sameBlock(st.id, b, html, true, new Set(cg.actions.filter(a => a.plain).map(a => a.id)), cg.notes.some(n => n.type === 'training'));
      if (same === true || ALLOW.includes(b.id)) { r.same++; if (same !== true) r.allowed.push(b.id); } else { r.diff++; if (r.samples.length < SAMPLE_MAX) r.samples.push({ id: b.id, ...same }); }
      ch.blocks.push(cg);
    } catch (e) { if (!(e instanceof Miss)) throw e; r.miss++; const k = e.message.split(':')[0]; r.missKinds[k] = (r.missKinds[k] || 0) + 1; if (r.samples.length < SAMPLE_MAX) r.samples.push({ id: b.id, miss: e.message }); }
  }
  r.file = { stage: st.id, label: st.label, chapters };
}
let failed = false;
for (const [id, r] of Object.entries(report)) {
  console.log(`${id}: 묶음 ${r.groups} → 같음 ${r.same} · 묶음 밖 블록 ${r.blocks} → 같음 ${r.blocksSame} · 다름 ${r.diff} · 모르는 표식·블록 ${r.miss} ${JSON.stringify(r.missKinds)} · 틀 묶음 ${r.genGroups}(틀 줄 ${r.genLines}) · tree 블록 ${r.trees}${r.allowed.length ? ` · 알고 쓰는 다른 블록 ${r.allowed.join(' / ')}` : ''}${r.unmatched.length ? ` · 틀 안 맞음 ${r.unmatched.join(' / ')}` : ''}`);
  if (process.argv.some(a => a.startsWith('--samples'))) for (const s of r.samples) { if (s.miss) { console.log('   ', s.id, s.miss); continue; } let i = 0; while (i < s.old.length && s.old[i] === s.now[i]) i++; console.log('   ', s.id, i < s.old.length || i < s.now.length ? `
      옛: …${s.old.slice(Math.max(0, i - 120), i + 160)}
      새: …${s.now.slice(Math.max(0, i - 120), i + 160)}` : `그림 수 ${JSON.stringify(s.raw)}`); }
  if (r.diff || r.miss) failed = true;
}
if (!DRY) {
  if (failed) { console.error('다른 블록이나 모르는 표식이 있어 쓰지 않았다.'); process.exit(1); }
  mkdirSync('content/canon/chapters', { recursive: true });
  for (const [id, r] of Object.entries(report)) { writeFileSync(`content/canon/chapters/${id}.json`, JSON.stringify(r.file, null, 2) + '\n'); console.log(`썼다: content/canon/chapters/${id}.json(장 ${r.file.chapters.length}개). lib/canon/load.ts CHAPTER_STAGES와 schema.ts CHAPTER_FILES에 더한다.`); }
}
