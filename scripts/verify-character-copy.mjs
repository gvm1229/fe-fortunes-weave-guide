import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {loadCanon} from '../lib/canon/load.ts';
import {peopleView} from '../lib/canon/views.ts';
import {PHRASES} from '../lib/canon/templates/person.ts';
import {canonRead} from './lib/canon-read.mjs';
// 인물 카드 요약(2026-12-04 2단계부터 루트판 → lib/canon/views.ts peopleView → lib/canon/templates/person.ts personSummary). 화면과 같은 함수를 부른다.
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const canon=loadCanon(),evidence=[];
for(const route of ['theodora','leda','dietrich','cai'])for(const part of ['1','2','3'])for(const p of peopleView(route,part,canon).filter(p=>p.route===route&&!p.id.includes('-recruit-'))){
 const summary=p.summary,name=p.name;
 assert.ok(!JSON.stringify(summary).includes('[object Object]'),name+' 값 직렬화');
 assert.ok(summary.reason,`${route} ${name}: 이유 누락`);
 assert.ok(summary.reason.length<150,`${name}: 긴 이유`);
 assert.ok(summary.battle.length<150,`${name}: 긴 출격 설명`);
 assert.ok(summary.goals.length&&summary.stop.length,`${name}: 목표·종료 누락`);
 if(name==='자스민')assert.equal(summary.battle,PHRASES.battleRecruitOnly);
 if(['이오','알렉산드라'].includes(name))assert.ok(summary.caution.length);
 evidence.push({route,name,part,...summary});
}
// 2026-11-14: 세오도라·레다 이오와 레다 자스민을 빼고 레다 누조를 더함(59명).
assert.equal(evidence.length,177);
// 팀 단위·인물 설명은 정본(content/canon/team.json)에서 만든 것(2026-12-04 3단계).
const team=canonRead('content/source/react-content.json').team,copy=canonRead('content/character-copy.json');
for(const name of Object.keys(team.units))assert.ok(copy.reasons[name],name+' 팀 설명');
writeFileSync('docs/character-copy-review.json',JSON.stringify({routeCharacters:59,phaseDescriptions:177,teamCandidates:Object.keys(team.units).length,source:'content/canon/builds + lib/canon/templates/person.ts + authored character-copy',descriptions:evidence},null,2));
console.log('통과: 루트별 59명 × 3부 = 177개 설명, 팀 후보 34명, 보존·수집 예외');
