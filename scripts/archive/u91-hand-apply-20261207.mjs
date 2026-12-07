// 한 번 쓰는 도구(2026-12-07, 사용자 결정 12-05 1번): 장 파일 손 글 [U91] 명사형 바꾸기.
//   node scripts/archive/u91-hand-apply-20261207.mjs <손으로 쓴 표.tsv> [--write] [--pairs=<쌍 파일>]   (스테이지 6 cai-plan: u91-cai-plan-rewrite-20261207.tsv · --pairs=scripts/archive/u91-cai-plan-pairs-20261207.json)
//   표: "번호<TAB>새 글"(번호 = u91-hand-list 순서, \n은 줄 나눔). 되풀이 꼴(상점 방문·보유 수량·자격 확인)은 아래 규칙으로 바꾼다.
//   검사: 참조 묶음(인물·병종·기능·물품 등 토큰)과 숫자 묶음이 그대로, 새 글은 명사형. --write면 장 파일에 쓰고 전·후 쌍을 u91-hand-pairs-20261207.json에 남긴다.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadCanon, CHAPTER_STAGES } from '../../lib/canon/load.ts';
import { parseRefs, plainText } from '../../lib/canon/refs.ts';
import { handTexts } from '../canon-chapters-check.mjs';
import { notNoun } from '../canon-builds-check.mjs';

const canon = loadCanon(), order = [], seen = new Set();
for (const st of CHAPTER_STAGES) for (const [, raw, text] of handTexts(canon, st)) if (notNoun(text).length && !seen.has(raw)) { seen.add(raw); order.push(raw); }
const manual = new Map(readFileSync(process.argv[2], 'utf8').split(/\r?\n/).filter(Boolean).map(l => { const i = l.indexOf('\t'); return [Number(l.slice(0, i)), l.slice(i + 1).replaceAll('\\n', '\n')]; }));
const RULES = [
  [/^(3부 자유탐색에서 .+에 처음 들를 때) 판매 목록을 연다\. 아직 길·상점이 닫혀 있으면 실제로 열린 뒤 방문한다\.$/, '$1 판매 목록 열기. 아직 길·상점이 닫혀 있으면 실제로 열린 뒤 방문'],
  [/^(\{item:[^}]+\})의 보유 수량을 확인한다\. (\n?)미보유면 실제 재고·가격과 영입\/시험\/필수 강화 예산을 보고 1자루 확보 여부를 결정한다\. (\n?)이미 보유했으면 추가 구매를 생략한다\.$/, '$1의 보유 수량 확인. $2미보유면 실제 재고·가격과 영입/시험/필수 강화 예산을 보고 1자루 확보 여부 결정. $3이미 보유했으면 추가 구매 생략'],
  [/^(\{c:[^}]+\}: \{class:[^}]+\}에서 .+ 사용)을 확인한다\. 이미 자격을 갖췄으면 반복 시험하지 않는다\.$/, '$1 확인. 이미 자격을 갖췄으면 반복 시험 없음'],
];
const tokens = s => parseRefs(s).filter(k => k.t !== 'text').map(k => JSON.stringify(k)).sort().join('|');
const digits = s => (s.match(/\d/g) || []).sort().join('');
const pairs = [], problems = [];
order.forEach((old, i) => {
  let neu = manual.get(i);
  if (neu === undefined) for (const [re, to] of RULES) if (re.test(old)) { neu = old.replace(re, to); break; }
  if (neu === undefined) { problems.push(`${i} 새 글 없음: ${JSON.stringify(old)}`); return; }
  if (tokens(neu) !== tokens(old)) problems.push(`${i} 참조 묶음 다름:\n  ${old}\n  ${neu}`);
  if (digits(neu) !== digits(old)) problems.push(`${i} 숫자 다름:\n  ${old}\n  ${neu}`);
  const bad = notNoun(plainText(parseRefs(neu), canon)); if (bad.length) problems.push(`${i} 아직 명사형 아님: ${JSON.stringify(bad)}`);
  pairs.push([old, neu]);
});
for (const k of manual.keys()) if (k >= order.length) problems.push(`${k} 표 번호가 목록 밖`);
// 같은 옛 문장 꼴 ⇒ 같은 새 글(Fable 검토 54 M1, 스테이지 8에서 더함): 전·후 문장 수가 같은 쌍을 문장(줄 나눔·' · '·마침표 뒤·', '·'이며 ' 뒤)마다 짝지어, 참조·숫자를 자리표로 바꾼 옛 꼴 하나에 새 꼴이 둘 이상이면 문제
{ const split = t => t.split(/(?<=[.!?])\s+|\n| · |, |이며 /).map(x => x.trim().replace(/\.$/, '')).filter(Boolean), form = t => t.replace(/\{[^}]*\}/g, '{}').replace(/\d+/g, '#');
  const seen = new Map();
  for (const [o, n] of pairs) { const a = split(o), b = split(n); if (a.length !== b.length) continue; a.forEach((x, i) => { const k = form(x), v = form(b[i]); if (!seen.has(k)) seen.set(k, new Set()); seen.get(k).add(v); }); }
  for (const [k, vs] of seen) if (vs.size > 1) problems.push(`같은 옛 문장 꼴의 새 글이 다름: ${k}\n  ${[...vs].join('\n  ')}`); }
console.log(problems.join('\n') || '문제 없음', `\n쌍 ${pairs.length}개`);
if (process.argv.includes('--write') && !problems.length) {
  const map = new Map(pairs), counts = {};
  const sub = v => Array.isArray(v) ? v.map(sub) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sub(x)])) : typeof v === 'string' && map.has(v) ? (counts.n++, map.get(v)) : v;
  for (const st of CHAPTER_STAGES) { const p = `content/canon/chapters/${st}.json`; counts.n = 0; const j = sub(JSON.parse(readFileSync(p, 'utf8'))); writeFileSync(p, JSON.stringify(j, null, 2) + '\n'); console.log(st, counts.n); }
  writeFileSync(process.argv.find(x => x.startsWith('--pairs='))?.slice(8) || 'scripts/archive/u91-hand-pairs-20261207.json', JSON.stringify(pairs, null, 1) + '\n');
}
