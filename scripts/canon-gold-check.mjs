// 골드 정본 검사(docs/canon-restructure-plan.md 4단계, 2026-12-04). scripts/canon-check.mjs가 부른다.
//   1. 모양(zod GoldFile: 항목은 금액 또는 단가·수량 중 하나)·구매 계획 사용 인물 id
//   2. 참조 글·맨이름: 글 칸 전부(아래 SKIP 밖). 축복 이름(name)은 진행 기록 열쇠와 같은 이름이라 그대로 둔다.
//      열쇠 칸: 할 일 id는 ID 기준 목록(은퇴는 RETIRED_OK만), starts·groupBudget 값의 장, 무기 열쇠는 화면 이름 표 · 단가·수량 항목의 글 속 숫자 = unit·count
//   3. 재생성 자체 검사(칸 순서도 비교)(다른 줄은 diffs에 넣고 canon-check가 migration-allow.json regen과 정확히 비교):
//      content/data/chapter-gold.json·purchase-plan.json 전부(목표·지출 뒤·단가×수량·축복 묶음 합계는 계산)
//      · 표시 자료 content/derived/presentation.json records['chapter-gold']·['purchase-plan'](화면은 lib/canon/views.ts goldView로 같은 것을 만든다)
//   4. 할 일 화면 저장 골드 블록(react-content.json .chapter-gold)의 목표·지출 뒤·항목·추가 금액 = 정본 계산(5단계까지, 정확히 같음)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { GoldFile, PrepFile, DocsFile } from '../lib/canon/schema.ts';
import { chapterGoldFile, purchasePlanFile } from '../lib/canon/legacy-gold.ts';
import { readableRecord } from '../lib/canon/readable.ts';
import { deepDiff } from '../lib/canon/diff.ts';
import { textOf } from '../lib/canon/legacy-builds.ts';
import { checkRefText, strings } from './canon-builds-check.mjs';
import { blockHtml, goldLabelBreaks } from '../lib/canon/chapter-html.ts';
import { htmlCtx } from '../lib/canon/legacy-chapters.ts';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v));
/** 글이 아닌 칸(열쇠·주소·날짜·고정 값·id). */
const SKIP = new Set(['note', 'reviewed', 'mode', 'unit', 'kind', 'anchor', 'starts', 'groupBudget', 'warAnchor', 'sources', 'source', 'weapon', 'priority', 'users', 'taskId', 'name', 'confirmedFromWebDate']);

export function checkGold(canon, diffs = []) {
  const L = s => textOf(canon, s, 'gold.json');
  const before = diffs.length, g = canon.gold, where = 'content/canon/gold.json';
  const r = GoldFile.safeParse(g);
  // 준비 탭 글 정본(6단계 6-3) 모양
  { const p = PrepFile.safeParse(canon.prep); assert.ok(p.success, `content/canon/prep.json 모양 오류: ${p.success ? '' : p.error.issues.slice(0, 20).map(i => `${i.path.join('.')}: ${i.message}`).join(' / ')}`); }
  // 문서 트리 정본(6단계 6-4·6-6) 모양
  { const p = DocsFile.safeParse(canon.docs); assert.ok(p.success, `content/canon/docs.json 모양 오류: ${p.success ? '' : p.error.issues.slice(0, 20).map(i => `${i.path.join('.')}: ${i.message}`).join(' / ')}`); }
  assert.ok(r.success, `${where} 모양 오류:\n${r.success ? '' : r.error.issues.slice(0, 20).map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  const people = new Set(canon.characters.characters.map(c => c.id));
  for (const [route, list] of Object.entries(g.purchases.routes)) for (const x of list) for (const id of x.users) assert.ok(people.has(id), `${where} 구매 계획 ${route} 사용 인물 id 없음: ${id}`);
  // 2-0. 열쇠 칸(Fable 검토 43 L8): 할 일 묶음·체크 id(starts·groupBudget 열쇠, 장 anchor, warAnchor, 축복 taskId)는 ID 기준 목록에 있고 은퇴하지 않았다(아래 RETIRED_OK만 예외),
  //      starts·groupBudget 값은 정본에 있는 '목록:장', 구매 계획 무기 열쇠는 화면 이름 표(content/data/weapon-buy-sources.json weapons, components/records.tsx)에 있다.
  const RETIRED_OK = { 'recruit-theodora-io': 'groupBudget 열쇠. 화면·검사가 groupBudget을 읽지 않는다(옛 자료 그대로, 이오 세오도라 영입은 2026-11-14 은퇴)' };
  const baseline = read('content/canon/ids-baseline.json').ids;
  const keyIds = [...Object.keys(g.starts), ...Object.keys(g.groupBudget), g.warAnchor, ...Object.values(g.chapters).flat().map(c => c.anchor).filter(Boolean), ...g.purchases.boons.firstTierPackage.map(x => x.taskId)];
  for (const k of keyIds) { assert.ok(baseline[k], `${where} 할 일 id가 ID 기준 목록에 없다: ${k}`); assert.ok(!baseline[k].retired || RETIRED_OK[k], `${where} 은퇴한 할 일 id: ${k}`); }
  for (const v of new Set([...Object.values(g.starts), ...Object.values(g.groupBudget)])) { const [list, c] = v.split(':'); assert.ok(g.chapters[list]?.some(x => x.chapter === +c), `${where} starts·groupBudget 값의 장이 정본에 없다: ${v}`); }
  const weaponNames = read('content/data/weapon-buy-sources.json').weapons;
  for (const [route, list] of Object.entries(g.purchases.routes)) for (const x of list) assert.ok(weaponNames[x.weapon], `${where} 구매 계획 ${route} 무기 열쇠가 화면 이름 표(weapon-buy-sources.json)에 없다: ${x.weapon}`);
  let refs = 0, texts = 0;
  const walk = (v, at) => { if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`)); else if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) walk(x, at ? `${at}.${k}` : k); } else if (typeof v === 'string') { texts++; refs += checkRefText(canon, where, at, v).refs; } };
  walk(g, '');
  assert.ok(texts >= 500 && [...strings(g)].length > texts, `골드 정본 글 칸 검사 수가 너무 적다: ${texts}`);
  // 3. 재생성 자체 검사(아래 2-1·4는 정본 글 숫자와 할 일 저장 블록 대조)
  const cmp = (file, b, a) => { for (const d of deepDiff(b, plain(a))) diffs.push({ path: `${file}#${d.path}`, before: d.before, after: d.after }); };
  const gold = chapterGoldFile(canon), purchases = purchasePlanFile(canon), pres = read('content/derived/presentation.json');
  // 칸 순서도 같다(구매 계획은 화면 components/records.tsx가 칸 순서대로 그린다, deepDiff는 순서를 보지 않음, Fable 검토 43 L13)
  const orderDiff = (a, b, at = '') => { if (Array.isArray(a) && Array.isArray(b)) return a.flatMap((x, i) => orderDiff(x, b[i], `${at}[${i}]`));
    if (a && b && typeof a === 'object' && typeof b === 'object') { const ka = Object.keys(a), kb = Object.keys(b); const own = ka.length === kb.length && ka.every(k => k in b) && ka.join() !== kb.join() ? [at || '(맨 위)'] : []; return [...own, ...ka.filter(k => k in b).flatMap(k => orderDiff(a[k], b[k], `${at}.${k}`))]; }
    return []; };
  for (const [file, b, a] of [['content/data/chapter-gold.json', read('content/data/chapter-gold.json'), gold], ['content/data/purchase-plan.json', read('content/data/purchase-plan.json'), purchases]])
    assert.deepEqual(orderDiff(b, plain(a)), [], `${file}: 정본에서 만든 칸 순서가 옛 파일과 다르다`);
  cmp('content/data/chapter-gold.json', read('content/data/chapter-gold.json'), gold);
  cmp('content/data/purchase-plan.json', read('content/data/purchase-plan.json'), purchases);
  cmp('content/derived/presentation.json', { "records['chapter-gold']": pres.records['chapter-gold'], "records['purchase-plan']": pres.records['purchase-plan'] }, { "records['chapter-gold']": readableRecord(gold), "records['purchase-plan']": readableRecord(purchases) });
  // 2-1. 단가·수량 항목의 글 속 숫자 = unit·count(Fable 검토 43 L7). 수량은 글에 그대로 있어야 하고, 단가는 글에 있거나 시험 증서 값(초급 300·중급 500·상급 3,000G)이다.
  //      글에 단가가 없는 다른 항목은 UNIT_IN_TEXT_EXEMPT에 이유와 함께 적는다.
  const CERT = { 초급: 300, 중급: 500, 상급: 3000 }, UNIT_IN_TEXT_EXEMPT = { 'cai 7 마차 해금용 차축 부품': '부품 값 500G는 글에 없음(메가이라 시장 판매가, 옛 자료 그대로)' };
  const nums = t => [...t.matchAll(/\d[\d,]*/g)].map(m => +m[0].replace(/,/g, ''));
  let unitRows = 0;
  for (const [key, list] of Object.entries(g.chapters)) for (const ch of list) for (const i of ch.items) { if (i.unit === undefined) continue; unitRows++;
    const label = L(i.label), t = `${label} ${L(i.note)}`, ns = nums(t), cert = t.match(/(초급|중급|상급) (?:시험 )?증서/)?.[1];
    assert.ok(ns.includes(i.count), `${where} ${key} ${ch.chapter} '${label}': 수량 ${i.count}이 글에 없다`);
    const exempt = Object.keys(UNIT_IN_TEXT_EXEMPT).find(k => `${key} ${ch.chapter} ${label}`.startsWith(k));
    assert.ok(ns.includes(i.unit) || (cert && CERT[cert] === i.unit) || exempt, `${where} ${key} ${ch.chapter} '${label}': 단가 ${i.unit}이 글에도 증서 값에도 없다`);
  }
  assert.ok(unitRows >= 50, `단가·수량 항목 수가 너무 적다: ${unitRows}`);
  // 4. 할 일 화면에 저장된 골드 블록(react-content.json .chapter-gold, 5단계에서 정본 블록으로 바꿀 때까지)의 금액 = 정본 계산(Fable 검토 43 M3)
  //    목표·지출 뒤·항목 금액(순서대로)·추가 비용 금액(순서대로), 2부 표는 장마다 목표. 모두 정확히 같아야 한다(다르면 숫자를 고치지 말고 출처 확인 뒤 보고).
  const G = t => { const m = t.replace(/\s/g, '').match(/^\+?([\d,]+)G$/); return m ? +m[1].replace(/,/g, '') : NaN; };
  const found = {}; let blocks = 0, values = 0;
  const same = (key, got, want) => { values++; if (JSON.stringify(got) !== JSON.stringify(want)) found[key] = [got, want]; };
  for (const st of read('content/source/react-content.json').stages) for (const b of st.blocks) { if (!b.html.includes('chapter-gold')) continue; const $ = load(b.html, null, false);
    $('section.chapter-gold').each((i, e) => { const sec = $(e), route = sec.attr('data-gold-route'), ch = +sec.attr('data-gold-chapter'); blocks++;
      if (!route) { sec.find('tr[data-gold-war-chapter]').each((j, tr) => { const c = +$(tr).attr('data-gold-war-chapter'), want = gold.war.find(x => x.chapter === c); assert.ok(want, `할 일 2부 골드 표의 장이 정본에 없다: ${c}`); same(`war ${c} target`, G($(tr).find('td').last().text()), want.target); }); return; }
      const want = (route === 'part3' ? gold.part3 : gold.routes[route])?.find(x => x.chapter === ch);
      assert.ok(want, `할 일 골드 블록의 장이 정본에 없다: ${route} ${ch} (${b.id})`);
      same(`${route} ${ch} target`, G(sec.find('p.gold-target .money-token').first().text()), want.target);
      const after = sec.find('p.gold-after .money-token'); if (after.length) same(`${route} ${ch} after`, G(after.first().text()), want.afterScheduledSpend);
      same(`${route} ${ch} items`, sec.find('table.gold-table tbody tr').map((j, tr) => G($(tr).children('td').last().text())).get(), want.items.map(x => x.amount));
      same(`${route} ${ch} extras`, sec.find('ul.gold-extras > li').map((j, li) => G($(li).children('b').last().text())).get(), want.extras.map(x => x.amount));
    }); }
  assert.ok(blocks >= 55 && values >= 190, `할 일 골드 블록 비교 수가 너무 적다(블록 ${blocks}·값 ${values})`);
  assert.deepEqual(found, {}, '할 일 저장 골드 블록의 금액이 골드 정본 계산과 다르다(숫자를 고치지 말고 출처 확인 뒤 보고)');
  const chapters = Object.values(g.chapters).reduce((s, l) => s + l.length, 0);
  // 5. 할 일 화면 골드 칸 줄 나눔 자체 시험(Fable 검토 54 M2): 메모 줄 나눔은 gold.json 글의 줄바꿈 글자만 정하고(끝맺음에 기대지 않음), 이름 줄 나눔은 '… 뒤 · ' 뒤.
  //    세오도라 1부 5장(스테이지 8): 로레타 영입 메모(세 문장 '…아니다. …준비한다. …예산. …해제') → 줄 나눔 2(셋째 '예산.' 뒤는 없음), 롱 보우 메모('…때만. 이미 보유하면 제외') → 0, 로레타 이름 → 1.
  { const html = blockHtml({ kind: 'block', id: 'gold-theodora-05', title: 'x', notes: [{ type: 'gold', chapter: 5 }] }, htmlCtx(canon, 'theodora-plan')), $ = load(html, null, false);
    const brs = el => $(el).find('br').length, li = re => $('ul.gold-extras > li').toArray().find(e => re.test($(e).text()));
    assert.equal(brs($(li(/로레타/)).children('small')), 2, '[골드 줄 나눔] 세 문장 메모(세오도라 5장 로레타 영입)는 줄 나눔 2');
    assert.equal(brs($(li(/롱 보우/)).children('small')), 0, "[골드 줄 나눔] '…때만.' 뒤에는 줄 나눔 없음(세오도라 5장 롱 보우)");
    assert.equal(brs($(li(/로레타/)).clone().children('small,b').remove().end()), 1, "[골드 줄 나눔] 이름 칸은 '… 뒤 · ' 뒤 한 번");
    assert.equal(goldLabelBreaks('명성 5 뒤 · 로레타 영입용'), '명성 5 뒤 · \n로레타 영입용', '[골드 줄 나눔] 이름 규칙');
    assert.equal(goldLabelBreaks('외전 클리어 뒤 10/24까지'), '외전 클리어 뒤 10/24까지', "[골드 줄 나눔] ' · ' 없는 '뒤'는 나누지 않음"); }
  return { summary: `골드 장 ${chapters}·구매 계획 ${Object.values(g.purchases.routes).reduce((s, l) => s + l.length, 0)}줄·글 ${texts}칸(참조 ${refs})·할 일 골드 블록 ${blocks}곳 값 ${values}개·재생성 다른 줄 ${diffs.length - before}개` };
}
