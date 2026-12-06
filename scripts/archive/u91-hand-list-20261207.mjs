// 한 번 쓰는 도구(2026-12-07, 사용자 결정 12-05 1번): 옮긴 장 파일 손 글 중 [U91] 명사형이 아닌 글 조각을 파일마다 찾는다.
//   node scripts/archive/u91-hand-list-20261207.mjs [--json]
import { loadCanon, CHAPTER_STAGES } from '../../lib/canon/load.ts';
import { handTexts } from '../canon-chapters-check.mjs';
import { notNoun } from '../canon-builds-check.mjs';

const canon = loadCanon(), out = {};
for (const stage of CHAPTER_STAGES) {
  const bad = [];
  for (const [at, raw, text] of handTexts(canon, stage)) { const s = notNoun(text); if (s.length) bad.push({ at, raw, bad: s }); }
  out[stage] = bad;
}
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else for (const [st, bad] of Object.entries(out)) { console.log(`## ${st}: ${bad.length}칸 · 조각 ${bad.reduce((s, b) => s + b.bad.length, 0)}`); for (const b of bad) console.log(`${b.at}\n  ${JSON.stringify(b.raw)}`); }
