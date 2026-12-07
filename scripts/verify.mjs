// 정본 사전 검사가 가장 먼저 돈다(docs/canon-restructure-plan.md 1단계). release.mjs가 먼저 돌렸으면 CANON_CHECK_DONE=1로 건너뛴다.
import './canon-check.mjs';
import { canonRead } from './lib/canon-read.mjs';
import { staleDocuments } from './derive-documents.mjs';
import { loadCanon } from '../lib/canon/load.ts';
import { trainingView } from '../lib/canon/views.ts';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
// 사용자 규칙(docs/user-rules.md) 중 이 파일이 검사하는 것: [U16] 장 묶음은 그 장 할 일만(장 제목 검사) · [U21] 12장 연회 반복·외전 반복 없음 · [U23] 이오는 탈것 보존 루트만(이오 없음) · [U25] 사이트에 개인 진행 없음 · [U26] 영입만 카드 싼 선물 6개 · [U29] 바닥 날짜 계산 · [U31] 같은 말 되풀이 · [U32] 지원 대화 인물 거르기. 나머지 자료 규칙은 rules-check.mjs.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { checked, validateChecks, sanitizeStatus } from '../lib/check-state.ts';
import { scopeTree, scopeMarkdown } from '../lib/scope.ts';
import { pairNames, filterPairs } from '../lib/pair-filter.ts';
import { currentGameDate } from '../lib/game-date.ts';
import './verify-image-parity.mjs';
import './verify-readability.mjs';
import './verify-design-assets.mjs';
// 「루트별 지원 대화」(2026-11-15): 루트 표의 줄은 첫 칸(루트)으로만 고른다. 주의 칸에 다른 주인공 이름이 있어도 줄이 빠지지 않는다. 인물 거르기는 고른 인물이 든 줄만 남긴다.
{const md=readFileSync('content/notes/support-pairs-by-route.md','utf8'),names={theodora:'세오도라',leda:'레다',dietrich:'디트리히',cai:'카이'};
 for(const [r,n] of Object.entries(names)){const out=scopeMarkdown(md,r,'1').split('\n');for(const l of md.split('\n').filter(l=>l.startsWith('| '+n+' |')))assert.ok(out.includes(l),`${r} 지원 대화 줄 빠짐: ${l.slice(0,40)}`);}
 const t=scopeMarkdown(md,'theodora','1'),ns=pairNames(t);assert.ok(ns.includes('디에고')&&ns.includes('티아라'),'거르기 인물 목록');
 const f=filterPairs(t,['디에고']).split('\n').filter(l=>l.startsWith('| 세오도라 |'));assert.ok(f.length>0&&f.every(l=>l.includes('디에고')),'디에고 거르기');}
import './verify-feature-parity.mjs';
import './verify-redesign.mjs';
import './rules-check.mjs';
import './verify-character-copy.mjs';
import './verify-character-data.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const manifest=read('content/transfer-manifest.json');
const playbook=canonRead('content/data/playbook.json');
const overrides=canonRead('content/display-overrides.json');
for(const id of Object.keys(overrides.actions))assert.ok(playbook.groups.some(g=>g.actions.some(a=>a.id===id)),`없는 수정 ID ${id}`);
const parity=read('content/display-parity.json');
const ids=read('content/check-ids.json');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
assert.equal(playbook.groups.flatMap(g=>g.actions).length,1966);// 2026-12-03 +1: 디트리히 2부 울턴드 드래군 줄
assert.equal(new Set(ids).size,2969);// 2026-12-03 +1: team-war-dietrich--ultand-dragoon ·// 2026-12-01 +10: 자코네 디트리히·마지데 세오도라 새 영입 묶음(옛 ID는 은퇴로 보존)
assert.equal(canonRead('content/data/recruit-all-plan.json').assignments.length,63);
assert.equal(playbook.stages.length,9);
{const old=read('content/source/react-content.json');assert.deepEqual(new Set(ids),new Set(old.allTaskIds));const actionIds=[...old.stages.flatMap(s=>s.blocks.flatMap(b=>[...b.html.matchAll(/data-task-id="([^"]+)"/g)].map(m=>m[1])))];assert.deepEqual(new Set(actionIds),new Set(playbook.groups.flatMap(g=>g.actions.map(a=>a.id))));}
assert.equal(canonRead('content/data/final-roster.json').final25Example.length,25);
assert.equal(manifest.referenceDocs,318);
for(const f of manifest.sourceFiles){assert.ok(existsSync(f.target),f.target);assert.equal(hash(f.target),f.sha256,`이전 파일 변경: ${f.target}`);}
assert.equal(hash('content/source/react-content.json'),manifest.generatedSourceSha256,'생성 화면 대조 사본 변경');
// 개인 체크 기록은 저장소 밖(git 무시) progress/checklist.json에만 있다. 있으면 검사하고, 없으면(다른 컴퓨터) 건너뛴다.
const progressFile='progress/checklist.json',progress=existsSync(progressFile)?read(progressFile):null;
assert.ok(!existsSync('content/checklist-seed.json')&&!existsSync('content/data/checklist.json')&&!existsSync('content/theodora-progress-import.json'),'체크 기록이 content/에 있음');
for(const [route,count]of Object.entries(manifest.peopleByRoute))assert.equal(parity.people.filter(p=>p.route===route).length,count,route);
for(const [stage,count]of Object.entries(manifest.peopleByStage)){const part=stage.includes('-war-')?'2':stage==='part3-plan'?'3':'1';assert.equal(parity.people.filter(p=>(part==='3'||p.route===stage.split('-')[0])&&p.roles[part]).length,count,stage);}
for(const [stage,count]of Object.entries(manifest.oldBlockCounts))assert.equal(parity.stages.find(s=>s.id===stage).blocks.length+playbook.groups.filter(g=>g.stage===stage).length,count,`표시 블록 ${stage}`);
for(const g of playbook.groups)for(const a of g.actions){assert.ok(ids.includes(a.id),a.id);assert.equal(typeof a.inheritLegacy,'boolean',a.id);}
const files=[];
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=`${dir}/${e.name}`;if(e.isDirectory())walk(p);else if(/\.(json|md)$/.test(p))files.push(p);}}
walk('content');
const media=new Set();const missing=new Set();
for(const f of files){const text=(f.endsWith('/timeskip-portraits.json')?JSON.stringify(Object.values(read(f))):readFileSync(f,'utf8')).replaceAll('\\"','"').replace(/https?:\/\/[^\s"'<>]+/g,'');for(const m of text.matchAll(/assets\/[\w./%+ -]+\.(?:png|webp|jpg|jpeg|svg|otf|woff2?)/g)){const p=decodeURIComponent(m[0]);media.add(p);if(!existsSync(p))missing.add(p);}}
assert.deepEqual([...missing],[],`없는 미디어: ${[...missing].join(', ')}`);
const policy=read('content/data/modal-scope-plan.json');for(const name of [...policy.contextual,...policy.common])assert.ok(existsSync(`content/notes/${name}.md`),name);
assert.equal(checked({id:'child',inheritLegacy:true},'parent',{parent:true}),true);
assert.equal(checked({id:'child',inheritLegacy:true},'parent',{parent:true,child:false}),false);
assert.equal(checked({id:'child',inheritLegacy:false},'parent',{parent:true}),false);
assert.deepEqual(scopeTree([{tag:'section',attrs:{'data-buying-route':'leda'},children:['다른 자료']}],'theodora','1'),[]);
assert.deepEqual(scopeTree([{tag:'section',attrs:{'data-weekly-route':'war'},children:['2부']}],'theodora','1'),[]);
assert.equal(scopeMarkdown('## 세오도라 1부\n현재\n## 레다 1부\n다른 자료','theodora','1').trim(),'## 세오도라 1부\n현재');
assert.throws(()=>validateChecks({schemaVersion:1,revision:0,checks:{a:'true'}}));
assert.throws(()=>validateChecks({schemaVersion:1,revision:-1,checks:{}}));
if(progress)assert.deepEqual(validateChecks(JSON.parse(JSON.stringify(progress)),undefined,true),progress);
// 내 상태(2026-11-15): 축복 목록·추천 구매 연결·status 검사. 공개 자료에는 구매 여부·잔액을 두지 않는다.
{const cat=read('content/data/boon-catalog.json'),lim={boons:Object.fromEntries(cat.boons.map(b=>[b.id,b.tiers.length])),gods:Object.fromEntries(cat.gods.map(g=>[g.name,g.max]))};
 assert.ok(cat.boons.length>=13&&new Set(cat.boons.map(b=>b.id)).size===cat.boons.length,'축복 ID 중복');
 for(const b of cat.boons){assert.ok(b.name&&b.original&&b.tiers.length>0,b.id);for(const t of b.tiers)assert.ok(t.effect&&Number.isInteger(t.price)&&t.price>0,b.id+' 단계');}
 for(const g of cat.gods)assert.ok(g.name&&Number.isInteger(g.max)&&g.max>0,g.name);
 const allActs=new Map(canonRead('content/data/playbook.json').groups.flatMap(g=>g.actions.map(a=>[a.id,a.text]))),boonGroup=canonRead('content/data/playbook.json').groups.find(g=>g.id==='prep-boons');
 for(const a of boonGroup.actions.filter(a=>/파편에 산다/.test(a.text)))assert.ok(Object.hasOwn(cat.steps,a.id),a.id+' 축복 연결 없음');
 for(const [id,[b,t]] of Object.entries(cat.steps)){const boon=cat.boons.find(x=>x.id===b);assert.ok(allActs.has(id),id+' 체크 없음');assert.ok(boon&&boon.tiers[t-1],id);assert.ok(new RegExp('(?<![0-9])'+boon.tiers[t-1].price+'파편').test(allActs.get(id).replace(/[,\s]/g,'')),id+' 가격');}
 assert.ok(Object.keys(cat.steps).length>=35,'후속 루트 축복 구매 연결');for(const id of cat.conditionalSteps)assert.ok(Object.hasOwn(cat.steps,id),id+' 조건부 연결');
 const st={boons:{'class-exp':1},gods:{'아우로라':3},shards:10,gold:0};
 assert.deepEqual(validateChecks({schemaVersion:1,revision:1,checks:{},status:st},lim).status,st);
 assert.deepEqual(validateChecks({schemaVersion:1,revision:1,checks:{}},lim),{schemaVersion:1,revision:1,checks:{}});
 for(const bad of [{boons:{'class-exp':9},gods:{}},{boons:{nope:1},gods:{}},{boons:{},gods:{'아우로라':-1}},{boons:{},gods:{},shards:1.5},[]])assert.throws(()=>validateChecks({schemaVersion:1,revision:1,checks:{},status:bad},lim),JSON.stringify(bad));
 assert.deepEqual(sanitizeStatus({boons:{gone:2,'class-exp':9},gods:{'없는신':1,'주라':5},gold:3},lim),{boons:{'class-exp':lim.boons['class-exp']},gods:{'주라':lim.gods['주라']},gold:3},'저장소 내 상태는 버리고 줄여 읽음');
 const pp=JSON.stringify(canonRead('content/data/purchase-plan.json'));for(const k of ['"purchased"','purchasedPackageCount','purchasedDiscountsUserConfirmed','currentPercent'])assert.ok(!pp.includes(k),'구매 계획에 개인 구매 기록 '+k);
 const mine='progress/my-progress.json';if(existsSync(mine)){const m=JSON.parse(readFileSync(mine,'utf8'));/* 사이트 가져오기와 같은 엄격 검사(육성 기록 포함, Fable 검토 21 지적 8) */assert.deepEqual(validateChecks(m,lim,true),m);}}
// 원래 이름을 한국어로 바꾸며 생긴 "X(X)"·"X가 X다" 같은 말 되풀이 금지(2026-11-15 사용자 지적: "반짝반짝어가 반짝반짝어 위치입니다").
{const rcT=read('content/source/react-content.json'),strip=h=>h.replace(/<svg.*?<\/svg>/gs,'').replace(/<small class="recruit-material-hint">위치<\/small>/g,'').replace(/<[^>]+>/g,'');
 const texts=[...rcT.stages.flatMap(s=>s.blocks.map(b=>[s.id+':'+b.id,strip(b.html)+' '+[...b.html.matchAll(/(?:alt|aria-label)="([^"]*)"/g)].map(m=>m[1]).join(' ')])),['prep',strip(rcT.prep)],['materials',strip(rcT.materials)]];
 for(const [w,t] of texts){const a=t.match(/([가-힣][가-힣 ]{0,15}[가-힣])\(\1\)/),b=t.match(/([가-힣][가-힣 ]{1,12}?)(?:가|이|는|은) \1(?:이?다|입니다)/);assert.ok(!a,`${w} 같은 말 괄호: ${a?.[0]}`);assert.ok(!b,`${w} 같은 말 되풀이: ${b?.[0]}`);}}
// 사이트에는 체크 기록을 넣지 않는다(2026-11-14 사용자 지시). 앱 코드는 체크 원본·진행 가져오기 파일을 읽지 않고, 공개 폴더로도 복사하지 않는다.
{const {readdirSync}=await import('node:fs');const walkSrc=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walkSrc(`${d}/${e.name}`):/\.(tsx?|mjs|js)$/.test(e.name)?[`${d}/${e.name}`]:[]);
 for(const f of ['app','components','lib'].flatMap(walkSrc)){const t=readFileSync(f,'utf8');assert.ok(!/checklist-seed|data\/checklist\.json|theodora-progress-import\.json/.test(t),f+' 체크 기록을 읽음');}
 const run=readFileSync('scripts/run.mjs','utf8');assert.ok(!run.includes("cpSync('content/theodora-progress-import.json'")&&run.includes("rmSync('public/reference-data/checklist.json'"),'run.mjs가 체크 기록을 공개함');}
// 2026-11-14 전원 영입 필수 · 1부 연회 반복 필수(docs/fable-plan-recruit-feast.md 3판 C.2).
{
  const ov=canonRead('content/display-overrides.json'),plan=canonRead('content/data/recruit-all-plan.json'),checklist=canonRead('content/derived/checklist.json');
  const shown=(g,a)=>Object.hasOwn(ov.actions,a.id)?ov.actions[a.id]:a.text, title=g=>Object.hasOwn(ov.groups,g.id)?ov.groups[g.id]:g.title;
  const banned=['선택 영입','영입을 생략','추가 영입하기로 골랐으면','우리가 확인하지 않았다','식당 식사를 반복'];
  for(const g of playbook.groups){for(const w of banned){assert.ok(!title(g).includes(w),g.id+' 제목 '+w);for(const a of g.actions){assert.ok(!shown(g,a).includes(w),a.id+' '+w);assert.ok(!a.category.includes(w),a.id+' 칩 '+w);}}}
  const chapterOf=(stage,id)=>checklist.stages.find(s=>s.id===stage).chapters.find(c=>c.blocks.some(b=>b.id===id))?.title;
  for(const r of ['theodora','leda','dietrich','cai']){
    const fg=playbook.groups.find(g=>g.id===`feast-loop-${r}-part1-20261114`);assert.ok(fg&&fg.actions.length===(r==='theodora'?10:7),r+' 연회 묶음');// 세오도라는 여관 짝 식사·주 넘기기·마지막 회차 3개 더(2026-11-14)
    assert.equal(chapterOf(r+'-plan',fg.id),'12장',r+' 연회 묶음 12장');assert.equal(chapterOf(r+'-plan',`support-talks-${r}-part1-20261112`),'12장',r+' 지원 대화 묶음 12장');
    for(const g of playbook.groups.filter(g=>g.stage===r+'-war-plan'))for(const a of g.actions)assert.ok(!/연회를 반복|식사를 반복/.test(shown(g,a)),a.id+' 2부 연회');
    const audit=playbook.groups.flatMap(g=>g.actions).find(a=>a.id===`team-${r}-recruit-audit--1`);const text=ov.actions[audit.id]||audit.text;
    for(const name of plan.pairCoverage.routeRoster[r])assert.ok(text.includes(name),`${r} 합류 확인에 ${name}`);
    assert.ok(plan.pairCoverage.routeRoster[r].includes('울턴드'),r+' 울턴드');
  }
  // [U40] 3부 인과 융합은 지원 반복(연회)을 모두 끝낸 뒤(구간 다시 하기로 파편이 돌아오지 않는다). [U41] 울턴드는 던전 반복 네 루트 모두(위 assert).
  const order=checklist.stages.find(s=>s.id==='part3-plan').chapters.flatMap(c=>c.blocks.map(b=>b.id));
  assert.ok(order.indexOf('p3-feast-loop-20261114')>=0&&order.indexOf('p3-feast-loop-20261114')<order.indexOf('p3-merge'),'3부 연회 반복이 융합보다 먼저');
  // [U40] 로레타 명중 보강 궁수 묶음(융합·마스터 아치 응시)은 2구간 장의 융합 묶음·릴리안 보우 나이트 묶음 뒤(2026-12-05 사용자 결정).
  assert.equal(chapterOf('part3-plan','loretta-p3-archer'),'2구간','[U40] 로레타 3부 궁수 묶음은 2구간');
  assert.ok(order.indexOf('p3-merge')>=0&&order.indexOf('team-p3-lilian-bow-knight-20261107')>order.indexOf('p3-merge')&&order.indexOf('loretta-p3-archer')>order.indexOf('team-p3-lilian-bow-knight-20261107'),'[U40] 로레타 3부 궁수 묶음은 융합·릴리안 보우 나이트 묶음 뒤');
  // 주의 글·골드 블록도 본다(검토 6 M2: 묶음 글만 보면 놓친다).
  const flat=t=>Array.isArray(t)?t.map(flat).join(''):typeof t==='string'?t:t?flat(t.children):'';
  for(const st of checklist.stages)for(const c of st.chapters)for(const b of c.blocks){const t=flat(b.notes)+(Object.hasOwn(ov.groups,b.id)?ov.groups[b.id]:flat(b.heading));for(const w of [...banned,'추가 영입을 고른','선택 편성할 때만','이번 영입을 생략','만찬'])assert.ok(!t.includes(w),`${st.id} ${b.id} 글에 ${w}`);}
  // 덮개: 1·2부 한정 쌍(해결·위험)은 routes 중 한 루트의 명단(+외전 동석)에 두 인물이 모두 있다.
  const pc=plan.pairCoverage,inRoute=(r,n)=>pc.routeRoster[r].includes(n)||(pc.paralogues[r]||[]).includes(n);
  for(const p of pc.pairs.filter(p=>['해결','위험'].includes(p.status))){const [a,b]=p.pair.split('–');assert.ok(p.routes.some(r=>inRoute(r,a)&&inRoute(r,b)),'덮개 '+p.pair);}
  // 명단 두 곳이 같다. 합류 확인 묶음은 12장에 있다.
  const fr=canonRead('content/data/final-roster.json');for(const r of ['theodora','leda','dietrich','cai']){assert.deepEqual(fr.recruitByRoute[r],pc.routeRoster[r],r+' recruitByRoute=routeRoster');assert.equal(chapterOf(r+'-plan',`team-${r}-recruit-audit`),'12장',r+' 합류 확인 12장');}
  // 4·5판: 누조는 네 루트 12장(선더 소드), 이오는 디트리히·카이만, 레다 제스터·골라이어스는 10장, 디트리히 7장 합류 육성 묶음은 7장.
  for(const r of ['theodora','leda','dietrich','cai'])assert.ok(pc.routeRoster[r].includes('누조'),r+' 누조');
  for(const r of ['theodora','leda'])assert.ok(!pc.routeRoster[r].includes('이오'),r+' 이오 없음');
  assert.ok(!Object.hasOwn(canonRead('content/cai-charioteer.json').people,'누조'),'누조는 전차병 아님');
  for(const [st,id,ch] of [['theodora-plan','theo-recruit-nujo','12장'],['leda-plan','recruit-all-leda-nujo-20261114','12장'],['cai-plan','recruit-all-cai-nujo-20261114','12장'],['leda-plan','recruit-all-leda-jester-20261112','10장'],['leda-plan','recruit-all-leda-goliath-20261112','10장'],['dietrich-plan','ready-dietrich-catania','7장'],['dietrich-plan','di-13','9장']])assert.equal(chapterOf(st,id),ch,`${id} ${ch}`);
  for(const g of playbook.groups)for(const a of g.actions)assert.ok(!shown(g,a).includes('누조는 카이 루트에서만'),a.id+' 누조 카이 전용 문구');
  // 12장 연회 반복(2026-11-14 사용자 지시): 장 안에 있는 외전은 반복 회차마다 다시 하지 않는다. 세오도라 티아라(카이 외전)·디에고(오르헬 외전)는 여관 짝 식사로 지원을 올리고 마지막 회차에서만 외전 → 영입.
  {const act=id=>playbook.groups.flatMap(g=>g.actions).find(a=>a.id===id),txt=id=>{const g=playbook.groups.find(g=>g.actions.some(a=>a.id===id));return shown(g,act(id));};
   const T='feast-loop-theodora-part1-20261114',order=playbook.groups.find(g=>g.id===T).actions.map(a=>a.id.split('--')[1]);
   assert.deepEqual(order,['save','recruit','inn-pair','gift','spell','feast','skip-week','reset','target','final-pass'],'세오도라 연회 반복 순서');
   assert.ok(!/티아라·디에고·오르헬 외전/.test(txt(T+'--recruit'))&&/반복 회차에는 외전도 영입도 하지 않음/.test(txt(T+'--recruit')),'세오도라 반복 회차 외전 제외');
   assert.ok(/여관/.test(txt(T+'--inn-pair'))&&/자동 활동/.test(txt(T+'--skip-week'))&&/마지막 회차에서만 카이 외전 → 오르헬 외전/.test(txt(T+'--final-pass')),'여관 짝 식사·자동 활동·마지막 회차');
   assert.ok(/마지막 회차/.test(txt('recruit-all-theodora-orchel-side-20261112--order'))&&/마지막 회차/.test(txt('recruit-all-theodora-tialla-plan-20261112--side')),'세오도라 외전 일정은 마지막 회차');
   assert.ok(/디에고/.test(txt('feast-loop-leda-part1-20261114--recruit')),'레다 재영입 목록에 디에고');
   assert.equal(chapterOf('leda-plan','dated-leda-orhell-reserve'),'11장','레다 오르헬 외전은 11장(다시 하기 뒤에도 남음)');}
  // 검토 7 L8: 세오도라·레다 1·2부 화면 글(행동·제목·주의 글·골드)에 이오가 없다. 콜로이오스·이오니안 같은 낱말은 제외.
  const io=/(?<!콜로)이오(?!니|스)/;
  for(const g of playbook.groups.filter(g=>/^(theodora|leda)(-war)?-plan$/.test(g.stage))){assert.ok(!io.test(title(g)),g.id+' 제목 이오');for(const a of g.actions)assert.ok(!io.test(shown(g,a)),a.id+' 이오');}
  for(const st of checklist.stages.filter(s=>/^(theodora|leda)(-war)?-plan$/.test(s.id)))for(const c of st.chapters)for(const b of c.blocks)assert.ok(!io.test(flat(b.notes)),`${st.id} ${b.id} 주의·골드 글 이오`);
  // 누조는 카이 훈련 후보가 아니다(영입만). 화면이 그리는 정본 계산 표(lib/canon/views.ts trainingView)를 본다(Fable 검토 43 L12).
  {const canon=loadCanon(),flatT=n=>typeof n==='string'?n:n.children.map(flatT).join('');for(const ch of canon.training.chapters)assert.ok(!flatT(trainingView('cai',ch,canon).tree).includes('누조'),`카이 ${ch}장 훈련 표 누조 훈련 후보`);}
  // 골드 표: 항목 합 = 목표, 목표 − 이번 장 지출 = 지출 뒤. 정본 계산끼리의 확인이다. 옛 chapter-gold.json·할 일 저장 골드 블록과 계산의 실제 비교는 7단계까지 canon-check(scripts/canon-gold-check.mjs)가 맡는다(Fable 검토 43 L11).
  for(const [r,chs] of Object.entries(canonRead('content/data/chapter-gold.json').routes))for(const ch of chs){assert.equal(ch.items.reduce((s,i)=>s+i.amount,0),ch.target,`${r} ${ch.chapter}장 골드 합`);assert.equal(ch.target-ch.items.filter(i=>i.kind==='due').reduce((s,i)=>s+i.amount,0),ch.afterScheduledSpend,`${r} ${ch.chapter}장 지출 뒤`);}
  // 은퇴한 행동 ID도 체크 ID 목록에 남는다(체크 기록 보존).
  for(const a of [...playbook.retiredActions,...playbook.retiredGroups.flatMap(g=>g.actions)])assert.ok(ids.includes(a.id),'은퇴 ID 보존 '+a.id);
  const checkedIds=Object.entries(progress?.checks||{}).filter(([,v])=>v).map(([k])=>k);
  for(const id of checkedIds)assert.ok(ids.includes(id),'체크 보존 '+id);
}
// 장 묶음에는 그 장의 할 일만(2026-11-14 사용자 지시). 제목이 "현재 9장", "레다 2부 3장", "3부 2구간"처럼 장으로 시작하면 그 장에 있어야 한다.
{const {chapterTitle}=await import('./checklist-source.mjs');for(const [t,c] of [['현재 9장 · 예시 묶음','9장'],['레다 2부 3장 · 실제 미달에 맞춘 군행동','3장'],['3부 2구간 · 골드','2구간'],['11~12장 · 티아라 영입 일정 점검','11장'],['축복 준비 뒤 · 레다 1장 시작','시작 전'],['6장 이후 선택 · 8장 군비증강 미리 대비','6장']])assert.equal(chapterTitle(t,c==='시작 전'?'시작 전':c==='11장'?'10장':c==='6장'?'6장':'0장'),c,t);}
for(const st of canonRead('content/derived/checklist.json').stages)for(const ch of st.chapters)for(const b of ch.blocks){const m=b.title.match(/^(?:현재\s*)?(?:(?:세오도라|레다|디트리히|카이)\s*)?(?:\d+부\s*)?(\d+)(?:~\d+)?\s*(장|구간)/);if(m)assert.equal(ch.title,m[1]+m[2],`${st.id} ${b.title}이 ${ch.title}에 있음`);}
// 2026-11-15: 그 루트 카드가 없던 영입 동료(처음 13명 18장 + 다른 루트 주 카드가 있는 18장 = 36장)에 싼 선물이 있고, 할 일 목록에서 그 루트에 영입한다.
{const cards=canonRead('content/data/recruit-only-cards.json').cards,gifts=read('content/data/affordable-gifts.json');assert.equal(cards.length,36,'영입만 카드 36장');assert.equal(new Set(cards.map(c=>c.route+':'+c.name)).size,36,'루트·이름 중복');
 const have=new Set(read('content/source/react-content.json').people.map(p=>p.route+':'+p.name));for(const c of cards){assert.ok(!have.has(c.route+':'+c.name),'카드 중복 '+c.name);const g=gifts.people[c.name];assert.ok(g?.cheap?.length===6&&g.cheap.every(id=>gifts.items[id]&&gifts.items[id].cost<=500),c.name+' 싼 선물 6개');}}
// 2026-11-15: 진행 기록 문서(progress.md, git 무시)는 사이트에 없다.
// 2026-11-28 사용자 결정(U25 수정): 개인 진행 문장 금지 검사를 없앴다. 개인화 공략이라 개인 사정(예: 진행 중인 디트리히 2부 먼저 완료)을 글로 써도 된다.
{const documents=read('content/derived/documents.json');assert.ok(!Object.keys(documents).some(d=>/(^|\/)progress\.md$/.test(d)),'진행 문서가 사이트에 있음');}
// 문서 서랍 생성물(documents·reference-documents·final25)은 원본(마크다운·참고 문서·팀 정본)에서 다시 만든 것과 같다(7단계 7-2, scripts/derive-documents.mjs).
{const stale=staleDocuments();assert.deepEqual(stale,[],`문서 서랍 생성물이 원본과 다르다(node scripts/derive-documents.mjs): ${stale.join(', ')}`);}
// 2026-11-15: 바닥 게임 날짜는 순서가 날짜와 어긋나도 뒤로 가지 않고, 체크가 남은 첫 묶음까지의 가장 늦은 날짜를 보인다.
{const g=(id,title,done)=>({id,title,actions:[{id:id+'-a',done}]});const isDone=(a)=>a.done;
 assert.deepEqual(currentGameDate([g('a','5/1 출발',true),g('b','5/10 결투',true),g('c','5/3 의뢰',false),g('d','5/12 전투',false)],isDone),{m:5,d:10},'어긋난 순서에서 날짜가 뒤로 감');
 assert.deepEqual(currentGameDate([g('a','5/1 출발',true),g('b','~5/9 기한',false)],isDone),{m:5,d:1},'기한 날짜를 지금 날짜로 씀');
 assert.equal(currentGameDate([g('a','날짜 없음',false)],isDone),null,'날짜 없으면 숨김');}
// 2026-11-15: 문서의 Markdown 표는 머리줄이 있고, 줄마다 칸 수가 같다(진행 글을 지우다 표가 깨지지 않게).
{const walkMd=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walkMd(d+'/'+e.name):e.name.endsWith('.md')?[d+'/'+e.name]:[]);
 for(const f of [...walkMd('content/notes'),...walkMd('content/routes')]){const L=readFileSync(f,'utf8').split(/\r?\n/);L.forEach((l,i)=>{const t=l.trim();if(/^\|?\s*:?-{3,}/.test(t)&&t.includes('|'))assert.ok((L[i-1]||'').trim().startsWith('|'),f+':'+(i+1)+' 표 머리줄 없음');if(t.startsWith('|')&&(L[i-1]||'').trim().startsWith('|'))assert.equal(l.split('|').length,L[i-1].split('|').length,f+':'+(i+1)+' 표 칸 수');});}}
console.log(JSON.stringify({status:'passed',host:'Windows / Node.js',activeActions:1966,checkIds:2969,recruitAssignments:63,referenceDocs:318,peopleByStage:manifest.peopleByStage,sourceFiles:manifest.sourceFiles.length,referencedMedia:media.size,sourceCompared:'content/source 사본',checks:'개별 false 우선·상속 거부·형식 검사·JSON 왕복 통과'},null,2));
