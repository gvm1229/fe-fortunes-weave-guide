// 골드 정본 검사(docs/canon-restructure-plan.md 4단계, 2026-12-04). scripts/canon-check.mjs가 부른다.
//   1. 모양(zod GoldFile: 항목은 금액 또는 단가·수량 중 하나)·구매 계획 사용 인물 id
//   2. 참조 글·맨이름: 글 칸 전부(아래 SKIP 밖). 축복 이름(name)은 진행 기록 열쇠와 같은 이름이라 그대로 둔다.
//   3. 재생성 자체 검사(다른 줄은 diffs에 넣고 canon-check가 migration-allow.json regen과 정확히 비교):
//      content/data/chapter-gold.json·purchase-plan.json 전부(목표·지출 뒤·단가×수량·축복 묶음 합계는 계산)
//      · 표시 자료 content/derived/presentation.json records['chapter-gold']·['purchase-plan'](화면은 lib/canon/views.ts goldView로 같은 것을 만든다)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GoldFile } from '../lib/canon/schema.ts';
import { chapterGoldFile, purchasePlanFile } from '../lib/canon/legacy-gold.ts';
import { readableRecord } from '../lib/canon/readable.ts';
import { deepDiff } from '../lib/canon/diff.ts';
import { checkRefText, strings } from './canon-builds-check.mjs';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const plain = v => JSON.parse(JSON.stringify(v));
/** 글이 아닌 칸(열쇠·주소·날짜·고정 값·id). */
const SKIP = new Set(['note', 'reviewed', 'mode', 'unit', 'kind', 'anchor', 'starts', 'groupBudget', 'warAnchor', 'sources', 'source', 'weapon', 'priority', 'users', 'taskId', 'name', 'confirmedFromWebDate']);

export function checkGold(canon, diffs = []) {
  const before = diffs.length, g = canon.gold, where = 'content/canon/gold.json';
  const r = GoldFile.safeParse(g);
  assert.ok(r.success, `${where} 모양 오류:\n${r.success ? '' : r.error.issues.slice(0, 20).map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  const people = new Set(canon.characters.characters.map(c => c.id));
  for (const [route, list] of Object.entries(g.purchases.routes)) for (const x of list) for (const id of x.users) assert.ok(people.has(id), `${where} 구매 계획 ${route} 사용 인물 id 없음: ${id}`);
  let refs = 0, texts = 0;
  const walk = (v, at) => { if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`)); else if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) walk(x, at ? `${at}.${k}` : k); } else if (typeof v === 'string') { texts++; refs += checkRefText(canon, where, at, v).refs; } };
  walk(g, '');
  assert.ok([...strings(g)].length > texts, '골드 정본 글 칸 검사 범위 확인');
  const cmp = (file, b, a) => { for (const d of deepDiff(b, plain(a))) diffs.push({ path: `${file}#${d.path}`, before: d.before, after: d.after }); };
  const gold = chapterGoldFile(canon), purchases = purchasePlanFile(canon), pres = read('content/derived/presentation.json');
  cmp('content/data/chapter-gold.json', read('content/data/chapter-gold.json'), gold);
  cmp('content/data/purchase-plan.json', read('content/data/purchase-plan.json'), purchases);
  cmp('content/derived/presentation.json', { "records['chapter-gold']": pres.records['chapter-gold'], "records['purchase-plan']": pres.records['purchase-plan'] }, { "records['chapter-gold']": readableRecord(gold), "records['purchase-plan']": readableRecord(purchases) });
  const chapters = Object.values(g.chapters).reduce((s, l) => s + l.length, 0);
  return { summary: `골드 장 ${chapters}·구매 계획 ${Object.values(g.purchases.routes).reduce((s, l) => s + l.length, 0)}줄·글 ${texts}칸(참조 ${refs})·재생성 다른 줄 ${diffs.length - before}개` };
}
