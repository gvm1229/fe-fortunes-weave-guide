import assert from 'node:assert/strict';
import { canonRead } from './lib/canon-read.mjs';
import { readFileSync } from 'node:fs';
// 인물 경로·전차병·준비도는 루트판에서 만든 자료(2026-12-04 2단계, scripts/lib/canon-read.mjs).
const read=p=>canonRead(p);
const goals=read('content/data/phase-goals.json').routes;
const details=read('content/data/class-details.json').classes;
const manifest=read('assets/classes/manifest.json').classes;
const cai=read('content/cai-charioteer.json');
const avoid=read('content/data/final-roster.json').avoidDefault;
assert.equal(avoid.length,10,'지양 10명');
const paths=[];
for(const [route,people]of Object.entries(goals))for(const [name,phases]of Object.entries(people))for(const part of ['1','2','3'])paths.push([route,name,part,(route==='cai'&&cai.people[name]?.[part]?.classes)||phases[part]?.classes||[]]);
for(const [route,name,part,classes]of paths)for(const c of classes){assert.ok(manifest[c],`${route}/${name} ${part}부 병종 그림 없음: ${c}`);assert.ok(details[c],`${route}/${name} ${part}부 시험 자료 없음: ${c}`);}
// [U13] 카이 루트: 마법·회복 담당이 아니면 1·2부 전차병(2부 끝까지 유지). 알렉산드라(고유 탈것은 비행 병종)·누조(투자 없음)는 예외.
for(const [name,phases]of Object.entries(cai.people)){assert.ok(goals.cai[name],`카이 루트 인물 아님: ${name}`);assert.ok(!cai.excluded.includes(name));assert.ok(phases['1'].classes.includes('전차병')&&phases['2'].classes.includes('전차병'),`${name} 전차병 경로`);assert.equal(phases['2'].next,goals.cai[name]['3'].classes.at(-1),`${name} 3부 최종 병종 유지`);}
for(const name of cai.excluded)assert.ok(goals.cai[name]['1'].classes.some(c=>/프리스트|비숍/.test(c)),`${name} 마법·회복 담당`);
for(const [name,phases]of Object.entries(goals.cai))if(!cai.excluded.includes(name)&&!['알렉산드라','누조'].includes(name)){const c=[...(cai.people[name]?.['1']?.classes||phases['1'].classes),...(cai.people[name]?.['2']?.classes||phases['2'].classes)];assert.ok(c.includes('전차병'),`카이 루트 ${name}은 전차병 경로가 있어야 함`);}
// [U13] 로레타(카이 루트)는 2부에서 스나이퍼 자격만 따고 출격은 전차병(2026-12-05 사용자 결정). 정본 카드·2부 할 일 글에 전차병 아닌 병종 출격·실전·선택 글이 없어야 한다.
{const J=p=>JSON.parse(readFileSync(p,'utf8')),lo=J('content/canon/builds/cai.json').records.find(b=>b.character==='loretta'),grp=(function f(n){if(n&&typeof n==='object'){if(n.id==='loretta-war-cai')return n;for(const v of Object.values(n)){const r=f(v);if(r)return r;}}})(J('content/canon/chapters/cai-war-plan.json'));
const bad=s=>String(s||'').split(/ · |, /).filter(c=>/\{class:(?!charioteer\})[\w-]+(:\w+)?\}/.test(c)&&/출격|실전|전투 자격|선택/.test(c)&&!/자격만|미습득/.test(c)),[p1,p2]=[lo.parts['1'],lo.parts['2']];
assert.equal(p1.battle??p1.growth??p1.path.at(-1),'charioteer','[U13] 로레타 1·2부 실전 병종은 전차병');
// 단계 구조(Fable 검토 49 M2): 1·2부에서 전차병·합류 병종이 아닌 단계는 목적이 자격뿐이고 이름에 실전·출격이 없다(2부는 battle·growth 칸이 없어 이것으로 본다)
for(const [n,p] of [['1',p1],['2',p2]])for(const [id,x] of Object.entries(p.steps||{}))if(id!=='charioteer'&&id!==p.entry?.class){assert.deepEqual(x.purposes,['자격'],`[U13] 로레타 ${n}부 ${id} 단계 목적은 자격만`);assert.ok(!/실전|출격/.test(x.label),`[U13] 로레타 ${n}부 ${id} 단계 이름: ${x.label}`);}assert.ok(grp,'[U13] 로레타 2부 묶음 loretta-war-cai');
for(const s of [lo.swap,...[p1,p2].flatMap(p=>[p.text,...(p.pathNotes||[]),...Object.entries(p.steps||{}).filter(([id])=>id!=='charioteer').flatMap(([,x])=>[x.label,x.reason])]),...grp.actions.map(a=>a.text)])assert.deepEqual(bad(s),[],`[U13] 로레타 2부 전차병 아닌 출격 글: ${s}`);}
// 빈 값은 알려진 목록과 같아야 한다: 신장직은 레벨·명성 없음, 최상급직은 명성 없음, 상급직은 아래 5개만 명성 없음.
const blank=v=>!v||v==='–'||v==='-';
const noRenown=Object.entries(details).filter(([,d])=>blank(d.renown)).map(([c])=>c),noLevel=Object.entries(details).filter(([,d])=>blank(d.recommendedLevel)).map(([c])=>c);
const byTier=t=>Object.entries(details).filter(([,d])=>d.tier===t).map(([c])=>c);
assert.deepEqual(noLevel.sort(),byTier('신장직').sort(),'레벨 빈 값은 신장직만');
assert.deepEqual(noRenown.sort(),[...byTier('신장직'),...byTier('최상급직'),'대장장이','드래군','칼라드리오스','코끼리병','트루바두르'].sort(),'명성 빈 값 목록이 바뀜');
// 최종 25인 팀 카드 병종 = 본 루트의 3부 최종 병종
const units=read('content/derived/presentation.json').parity.team.units,ready=read('content/data/unit-readiness.json').routes;
let matched=0;
for(const [name,unit]of Object.entries(units)){const base=Object.values(ready).map(r=>r[name]?.baseRoute).find(Boolean);if(!base)continue;assert.equal(unit.class,goals[base][name]['3'].classes.at(-1),`${name} 팀 카드 병종과 3부 최종 병종이 다름`);matched++;}
assert.ok(matched>=24,'본 루트가 있는 팀 인물 24명 이상');
assert.deepEqual(goals.theodora['세오도라']['3'].classes,['홀리 랜서']);
assert.deepEqual(manifest['홀리 랜서'].weapons.includes('백마술'),true);
console.log(`통과: 인물 병종 경로 ${paths.length}개 · 그림·시험 자료 연결 · 카이 루트 전차병 ${Object.keys(cai.people).length}명 · 지양 ${avoid.length}명`);
