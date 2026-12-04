// 한 번 쓴 이전 스크립트(2026-12-04 4단계): 옛 content/data/starter-handoffs.json의 루트·장 칸 → 루트판 roster.handoff.
// 계산할 수 있는 칸은 저장하지 않는다: 루트 이름(진영장), after(= 명단 요약 roster.summaries['1']), source(= capacities['1'].source),
// 장마다 planningSlots(= capacities['1'].planningSlots, 12장은 chapter12Slots), handoff(= after), actualWindowFirst(항상 참), anchor(= 체크 id에서 '--deployment-budget'을 뗀 것).
// 장 체크 id(checkId)는 계산하지 않고 그대로 적는다(ID 지키기). 루트 전체 규칙(rules)·근거(evidence)·지원 순서(supportQueues)는 옮기지 않는다(옛 파일에 남음).
// 정본을 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).
import { readFileSync, writeFileSync } from 'node:fs';
import { parseRefs, plainText } from '../../lib/canon/refs.ts';
import { loadCanon } from '../../lib/canon/load.ts';

const canon = loadCanon();
const s = JSON.parse(readFileSync('content/data/starter-handoffs.json', 'utf8'));
const charId = new Map(canon.characters.characters.map(c => [c.ko, c.id]));
const P = k => { if (!charId.has(k)) throw new Error(`인물 없음: ${k}`); return charId.get(k); };
const names = [];
for (const c of canon.characters.characters) names.push([c.ko, `c:${c.id}`]);
for (const c of canon.classes.classes) if (c.ko) names.push([c.ko, `class:${c.id}`]);
for (const k of canon.skills.skills) names.push([k.ko, `skill:${k.id}`]);
for (const i of canon.items.items) if (i.ko && i.ko === i.id) names.push([i.ko, `item:${i.id}`]);
names.sort((a, b) => b[0].length - a[0].length);
const ref = new Map(names), esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAME = new RegExp(`(?<![가-힣A-Za-z])(${names.map(n => esc(n[0])).join('|')})( [SABCDE]\\+?(?![A-Za-z0-9]))?`, 'g');
// 루트 글이라 병종 낡은 참조 표시(other)는 하지 않는다(canon-builds-check는 roster 글을 경로 없이 본다).
function R(text) {
  const safe = text.replace(/[{}]/g, m => m + m);
  const out = safe.replace(NAME, (m, name, rank) => { const k = ref.get(name); if (k.startsWith('skill:') && rank) return `{${k}:${rank.trim()}}`; return `{${k}}` + (rank || ''); });
  if (plainText(parseRefs(out), canon) !== text) throw new Error(`참조로 바꾼 글이 원래와 다르다: ${text}`);
  return out;
}
const SUFFIX = '--deployment-budget';
for (const [route, v] of Object.entries(s.routes)) {
  const file = `content/canon/builds/${route}.json`, f = JSON.parse(readFileSync(file, 'utf8'));
  const chs = Object.values(s.chapters).filter(c => c.route === route).sort((a, b) => a.chapter - b.chapter);
  const finish = [...new Set(chs.map(c => c.finish))];
  if (finish.length !== 1) throw new Error(`${route} 장마다 막타 배분 글이 다르다`);
  for (const c of chs) if (c.checkId !== c.anchor + SUFFIX || c.actualWindowFirst !== true || c.handoff !== v.after) throw new Error(`${route} ${c.chapter}장 계산 칸이 다르다`);
  const handoff = { core: v.core.map(P), bridge: v.bridge.map(P), extraSlots: v.extraSlots.map(P), dungeonAndPart2: v.dungeonAndPart2.map(P), text: R(v.handoff), finish: R(finish[0]), part2: R(v.part2), checks: chs.map(c => c.checkId) };
  const { plan, ...rest } = f.roster;
  f.roster = { ...rest, plan, handoff };
  writeFileSync(file, JSON.stringify(f, null, 2) + '\n');
  console.log(`${file}: roster.handoff (장 ${chs.length})`);
}
