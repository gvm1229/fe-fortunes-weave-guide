import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync , readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import ts from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { load } from 'cheerio';
// 팀·영입 자료(final-roster·recruit-all-plan·react-content team)는 정본에서 만든 것을 읽는다(2026-12-04 3단계, scripts/lib/canon-read.mjs).
import { canonRead } from './lib/canon-read.mjs';
mkdirSync('.tmp',{recursive:true});
const source=readFileSync('components/game-text.tsx','utf8')
 .replace("import { people } from '@/lib/people-display';",'const people='+JSON.stringify(Object.fromEntries(JSON.parse(readFileSync('content/canon/characters.json','utf8')).characters.map(c=>[c.ko,{portrait:c.portrait}])))+';')
 .replace("import classes from '@/assets/classes/manifest.json';",'const classes='+readFileSync('assets/classes/manifest.json','utf8')+';')
 .replace("import items from '@/assets/items/manifest.json';",'const items='+readFileSync('assets/items/manifest.json','utf8')+';')
 .replace("import abilities from '@/assets/abilities/manifest.json';",'const abilities='+readFileSync('assets/abilities/manifest.json','utf8')+';')
 // 2026-11-27 yuphastemple 이름 규칙: 영어 단추는 화면 글에 더해지는 링크다. 원문 보존은 단추([data-yuphas-link])를 뺀 글로 본다.
 .replace("import { yuphasItem, yuphasItemNames, itemUrl } from '@/lib/yuphas';",'const yLinks='+readFileSync('content/data/yuphas-links.json','utf8')+';const yuphasItem=ko=>{const r=yLinks.items[ko];return r?{ko,en:r[0],slug:r[1],kind:r[2],icon:r[3]}:undefined;};const yuphasItemNames=Object.keys(yLinks.items);const itemUrl=s=>"https://yuphastemple.com/?item="+s;')
 .replace("import { YLink, useFirstLink } from './yuphas';","import { createElement as yCe } from 'react';const YLink=({en,href})=>yCe('a',{'data-yuphas-link':'',href,lang:'en'},en);const useFirstLink=()=>()=>true;")
 .replace("import { final25Class } from '@/lib/final25';",'const final25Names=new Set('+JSON.stringify(JSON.parse(readFileSync('content/derived/final25.json','utf8')).names)+');const final25Class=n=>final25Names.has(n)?"final25-portrait":undefined;')
 .replace("import { personPortrait } from '@/lib/portraits';",'const timeskip='+readFileSync('content/source/timeskip-portraits.json','utf8')+';'+readFileSync('lib/portraits.ts','utf8').split('export function personPortrait')[1].split('export const lordFiles')[0].replace(/^/, 'function personPortrait'));
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const file=resolve('.tmp/game-text-check.mjs');writeFileSync(file,compiled);
const {GameText}=await import(pathToFileURL(file));
const plain=$$=>{const c=load($$.html(),null,false);c('[data-yuphas-link]').remove();return c.root().text();};
const text='지원 3 · 명성 6 · 1,000G · 라돈 꼬치고기 · 반짝반짝어 · 옥강 · 뇌석 · 검술 C · 백마술 B';
const $=load(renderToStaticMarkup(createElement(GameText,{text,withSkills:true})),null,false);
assert.equal(plain($),text,'아이콘을 넣어도 원문 보존');
assert.equal($('.game-icon-bond').length,1);assert.equal($('.game-icon-renown').length,1);
assert.equal($('.game-icon-gold').length,1);
// 2026-11-14: 물고기·광석은 공식 물품 그림(assets/items)으로 바뀌었다. 종류는 재료(초록) 배지다.
assert.equal($('.game-badge[data-kind=material]').length,4,'꼬치고기·반짝반짝어·옥강·뇌석은 재료');assert.equal($('.game-icon-meat').length,0,'꼬치고기는 물고기');
assert.deepEqual($('img').map((_,e)=>$(e).attr('src')).get().filter(s=>s.includes('/skills/')),['/assets/skills/sword.webp','/assets/skills/white-magic.webp']);
assert.ok($('.game-badge[data-kind=material] img').get().every(e=>$(e).attr('src').startsWith('/assets/items/')||$(e).attr('src').startsWith('/yuphas/icons/items/')),'재료는 yuphastemple 아이콘 또는 공식 그림');
const sun=load(renderToStaticMarkup(createElement(GameText,{text:'태양 열매 10개 · 선더 소드 · 적극적'})),null,false);
assert.equal(plain(sun),'태양 열매 10개 · 선더 소드 · 적극적');assert.deepEqual(sun('.game-badge').map((_,e)=>sun(e).text()).get(),['태양 열매 10개','선더 소드'],'두 글자 이하 이름은 낱말 속에서 잡지 않는다');
console.log('통과: 진행률 경계·원문 보존·지원/명성/금화/물고기/광석/기능 아이콘');

const names=load(renderToStaticMarkup(createElement(GameText,{text:'세오도라·소피아 병사 경기병',part:'3'})),null,false);
assert.equal(plain(names),'세오도라·소피아 병사 경기병');
assert.equal(names('.named-person img').length,2);assert.equal(names('.named-class img').length,2);
assert.ok(names('.named-person img').map((_,e)=>names(e).attr('src')).get().every(src=>src.includes('post-timeskip')));
console.log('통과: 인물명·병종명 그림과 3부 초상화 시기');

const skipped=load(renderToStaticMarkup(createElement(GameText,{text:'시로코 학습표 · 시로코 경기병 · 경기병',skip:new Set(['시로코'])})),null,false);
assert.equal(plain(skipped),'시로코 학습표 · 시로코 경기병 · 경기병');
assert.equal(skipped('.named-person img').length,0,'skip 인물은 그림 없음');assert.equal(skipped('.named-class img').length,1,'같은 글 안 반복 병종은 그림 1개');
console.log('통과: 같은 묶음의 인물·병종 그림 중복 제거');

const badges=load(renderToStaticMarkup(createElement(GameText,{text:'지원 3 · 명성 6 · 1,000G · 검술 C · 라돈 꼬치고기 ×3 · 세오도라 가디언',withSkills:true})),null,false);
assert.equal(plain(badges),'지원 3 · 명성 6 · 1,000G · 검술 C · 라돈 꼬치고기 ×3 · 세오도라 가디언','배지도 원문 보존');
assert.deepEqual(badges('.game-badge').map((_,e)=>badges(e).text()).get(),['지원 3','명성 6','1,000G','검술 C','라돈 꼬치고기 ×3','세오도라','가디언']);
assert.deepEqual(badges('.game-badge').map((_,e)=>badges(e).attr('data-kind')).get(),['bond','renown','gold','skill','material','person','class']);
assert.equal(badges('.named-person.game-badge').length,1);assert.equal(badges('.named-class.game-badge').length,1);
console.log('통과: 그림이 붙는 말은 값과 함께 배지 하나');
// 2026-11-30: 이름은 낱말 첫머리에서만 잡는다(스카이 헌터의 "카이", 프롤로그의 "로그", 콜로이오스의 "이오", 나타난·검사한다·카이론역).
{const inside=load(renderToStaticMarkup(createElement(GameText,{text:'스카이 헌터 · 3부 프롤로그 · 콜로이오스 요새 · 명단에 나타난 사람 · 순서를 검사한다 · 카이론역 · 대무희의 후계자 · 로그인 기록 · 결과를 검사해 · 검사기의 줄 · 뜻을 나타낸다'})),null,false);
 assert.equal(inside('.named-person,.named-class').length,0,'다른 낱말 속 이름은 배지가 아님');
 const real=load(renderToStaticMarkup(createElement(GameText,{text:'카이와 레다판, 이오는 검사로, 나타 합류'})),null,false);
 assert.deepEqual(real('.named-person .badge-label,.named-class .badge-label').map((_,e)=>real(e).text()).get(),['카이','레다','이오','검사','나타'],'조사·판이 붙은 이름은 배지');}
console.log('통과: 다른 낱말 속 인물·병종 이름은 배지로 만들지 않음');
// 2026-11-30: 모든 병종 문서의 병과 스킬·마스터 보상 줄은 기능 그림 목록(assets/abilities)에 있어야 한다. 그림 파일도 있어야 한다.
{const ab=JSON.parse(readFileSync('assets/abilities/manifest.json','utf8')).abilities,cls=JSON.parse(readFileSync('assets/classes/manifest.json','utf8')).classes;let rows=0,icons=0;
 for(const c of Object.values(cls)){const md=readFileSync(`content/notes/classes/${c.slug}.md`,'utf8');
  for(const sec of ['병과 스킬','마스터 보상']){const body=md.split(`## ${sec}`)[1]?.split(/\n## /)[0]||'';
   for(const line of body.split('\n').filter(l=>/^\| /.test(l)&&!/^\|[-| ]+\|$/.test(l)).slice(1)){const text=line.split('|')[1].trim(),e=ab[text]||ab[text.replace(/ · [^·]+$/,'')];rows++;
    assert.ok(e,`${c.slug} ${sec}: 기능 그림 목록에 없는 이름 ${text}`);if(e.file){icons++;assert.ok(existsSync(e.file),e.file);}}}}
 // 2026-12-01 [U80]: 전투 기술(마스터 보상 포함)은 모두 그림이 있어야 한다. 그림이 없는 것은 Game8에 그림이 없는 일반 스킬 5개뿐.
 for(const en of ['Sky Hunter',"War Master's Strike","Hunter's Cross",'Dropshadow Blade','Fierce Spear','Astra','Strike and Heal'])assert.ok(Object.values(ab).some(e=>e.en===en&&e.file),`전투 기술 그림 없음 ${en}`);
 assert.deepEqual(JSON.parse(readFileSync('assets/abilities/manifest.json','utf8')).missing,['Ambush','Fierce Shield','Lightning Reflexes','Makeshift','Overtake'],'그림 없는 기능 목록이 바뀜');
 const gt=readFileSync('components/game-text.tsx','utf8');assert.ok(gt.includes('combatArts.has(word)')&&gt.includes("'Sky Hunter'"),'[U80] 글 속 전투 기술 이름에도 그림 배지');
 console.log(`통과: 병종 문서 ${Object.keys(cls).length}개 · 기능 줄 ${rows}개 · 그림 ${icons}개 · [U80] 전투 기술 그림`);}
// 2026-12-01 [U79]: 팀 화면 시험 조건의 기능(백마술 C, 격투술 S 등)은 그림 배지로 보인다.
{const t=readFileSync('components/team.tsx','utf8'),line=t.split('\n').find(l=>l.includes('<dt>시험 조건</dt>'));assert.ok(line&&/<p><GameText text=\{\[e\.tier.*withSkills/.test(line),'[U79] 시험 조건 기능 배지');console.log('통과: [U79] 시험 조건 기능 배지');}
// 2026-11-30: 할 일 글의 영입 물품 단추는 그 루트에서 쓰는 물품이어야 한다(세오도라 6장의 재계의 검이 파비오 물품으로 이어졌던 문제).
{const mats=JSON.parse(readFileSync('content/data/recruit-materials.json','utf8')),list=canonRead('content/derived/checklist.json');const bad=[];
 const walk=(n,route,where)=>{if(Array.isArray(n))return n.forEach(x=>walk(x,route,where));if(!n||typeof n!=='object')return;const id=n.attrs?.['data-recruit-material'];if(id&&mats[id]?.routeDetails?.[route]?.relevant===false)bad.push(`${where} ${mats[id].name}`);for(const v of Object.values(n))if(v&&typeof v==='object')walk(v,route,where);};
 for(const st of list.stages)walk(st.chapters,st.id.split('-')[0],st.id);
 assert.deepEqual(bad,[],'루트에 맞지 않는 영입 물품 단추');console.log('통과: 할 일의 영입 물품 단추는 모두 그 루트의 물품');}

const prose=load(renderToStaticMarkup(createElement(GameText,{text:'창을 쓰는 초반 전열 · 활 사거리 밖에서 행동 · 성수를 쓴다',withSkills:true})),null,false);
assert.equal(prose('.game-badge').length,0,'값 모양이 아닌 문장은 배지가 아니다');
const qty=load(renderToStaticMarkup(createElement(GameText,{text:'태양 열매 10 · 롱 보우 1자루 · 초급 시험 증서 3장 · 뇌석 3 · 6장 준비'})),null,false);
assert.deepEqual(qty('.game-badge').map((_,e)=>qty(e).text()).get(),['태양 열매 10','롱 보우 1자루','초급 시험 증서 3장','뇌석 3'],'수량은 배지 안');
const spell=load(renderToStaticMarkup(createElement(GameText,{text:'리브로 · 루나'})),null,false);
assert.deepEqual(spell('.game-badge').map((_,e)=>spell(e).attr('data-kind')).get(),['skill','skill'],'마법은 기능 색');
console.log('통과: 문장 오탐 없음 · 수량 포함 · 마법은 기능 배지');

const f25=load(renderToStaticMarkup(createElement(GameText,{text:'세오도라 · 토비아스'})),null,false);
assert.deepEqual(f25('.named-person img').map((_,e)=>f25(e).attr('class')||'').get(),['final25-portrait',''],'최종 25인 범위만 빨간 테두리(2026-11-14 금색→빨강)');
console.log('통과: 최종 25인 초상화 빨간 테두리');
// 2026-12-01 [U78]: 최종 명단에서 활이 주력인 인물은 이니오니·우술라·춤 병종(무희·디 압사라스)을 빼고 모두 최종 보우 나이트다.
{const fr=canonRead('content/data/final-roster.json'),keep=['이니오니','우술라'],dance=['무희','디 압사라스'],bad=[];let n=0;
 for(const u of [...fr.final25Example,...fr.backup]){if(!u||typeof u!=='object'||keep.includes(u.name)||dance.includes(u.class))continue;
  if(u.weapons?.some(w=>w.skill==='궁술'&&w.priority==='주력')){n++;if(u.class!=='보우 나이트')bad.push(`${u.name} ${u.class}`);}}
 assert.deepEqual(bad,[],'[U78] 활 주력 인물의 최종 병종은 보우 나이트');assert.ok(n>=3,'[U78] 대상 인물 수');
 const team=canonRead('content/source/react-content.json').team;
 assert.equal(team.units['아스완'].class,'보우 나이트','[U78] 팀 화면 아스완 보우 나이트');
 for(const name of ['피터르','로레타'])assert.equal(team.proposal.finalClassOverrides[name],'보우 나이트',`[U78] 팀 화면 ${name} 최종 병종`);
 console.log(`통과: [U78] 활 주력 인물 ${n}명 모두 최종 보우 나이트 · 팀 화면 아스완·피터르·로레타`);}
// 2026-12-01 [U81]: 지원 대화용 영입은 대화 상대가 모이는 루트 한 곳. 자코네는 디트리히에서만, 마지데는 세오도라에서만 영입한다(recruit-all-plan assignments·routeRoster·playbook 영입 묶음).
{const plan=canonRead('content/data/recruit-all-plan.json'),pb=canonRead('content/data/playbook.json'),rr=plan.pairCoverage.routeRoster;
 for(const [name,route] of [['자코네','dietrich'],['마지데','theodora']]){
  assert.equal(plan.assignments.find(a=>a.name===name)?.route,route,`[U81] ${name} 배정 루트`);
  assert.deepEqual(Object.keys(rr).filter(r=>rr[r].includes(name)),[route],`[U81] ${name} routeRoster`);
  const groups=pb.groups.filter(g=>/^recruit-all-/.test(g.id)&&(g.people||[]).includes(name));
  assert.deepEqual(groups.map(g=>g.route),[route],`[U81] ${name} 영입 묶음 루트`);}
 console.log('통과: [U81] 자코네 디트리히·마지데 세오도라 영입');}
// 2026-12-01 [U82]: 영입 목적 배지는 목적별 배지 색(지원 대화용 bond·지참품용 item·던전 회복용 skill).
{const p=readFileSync('components/people.tsx','utf8');assert.ok(p.includes('function PurposeBadge')&&p.includes("['bond'")&&p.includes("['item'")&&p.includes("['skill'")&&p.includes('<PurposeBadge label='),'[U82] 영입 목적 배지 색');console.log('통과: [U82] 영입 목적 배지 색');}
// 2026-12-01 [U83]: 탭마다 주소(?tab=)·브라우저 제목. 개인화 공략과 팀 화면 모두.
{const g=readFileSync('components/guide.tsx','utf8'),t=readFileSync('components/team.tsx','utf8'),u=readFileSync('components/tab-url.tsx','utf8');
 for(const [n,s] of [['개인화 공략',g],['팀 화면',t]])assert.ok(s.includes('useTabUrl(')&&s.includes('usePageTitle('),`[U83] ${n} 탭 주소·제목`);
 assert.ok(u.includes("searchParams.set('tab'")&&u.includes("'popstate'")&&u.includes('pushState'),'[U83] 주소 갱신·뒤로 가기');console.log('통과: [U83] 탭 주소·제목');}
// 2026-12-01 [U84]: 그림 빠짐 없음. 음식 그림은 slug 그대로(옛 코드가 madazins를 mazadins로 바꿔 그림이 빠졌고, onError가 숨겨 브라우저 검사도 못 잡았다).
// 자료(content/data)의 /yuphas/ 그림과 코드가 만드는 그림 경로가 모두 public에 글자 그대로 있어야 한다(배포처는 대소문자를 가린다).
{const y=readFileSync('components/yuphas.tsx','utf8');assert.ok(y.includes('src={`/yuphas/meals/${m.slug}.webp`}'),'[U84] 음식 그림 경로는 slug 그대로');
 assert.ok(!/visibility\s*=\s*'hidden'/.test(y),'[U84] 깨진 그림을 숨기지 않는다');
 const dirCache=new Map(),has=p=>{const parts=p.replace(/^\//,'').split('/'),file=parts.pop(),dir='public/'+parts.join('/');if(!dirCache.has(dir))dirCache.set(dir,existsSync(dir)?new Set(readdirSync(dir)):new Set());return dirCache.get(dir).has(file);};
 const ch=JSON.parse(readFileSync('content/data/yuphas-characters.json','utf8')),meals=new Set();
 const w=o=>{if(Array.isArray(o))return o.forEach(w);if(o&&typeof o==='object'){if(o.meals)for(const k of ['loved','liked','disliked','neutral'])(o.meals[k]||[]).forEach(m=>meals.add(m.slug));Object.values(o).forEach(w);}};w(ch);
 assert.ok(meals.size>=12,'[U84] 음식 slug를 모으지 못함');
 const paths=new Set([...meals].map(s=>`/yuphas/meals/${s}.webp`));
 for(const f of readdirSync('content/data').filter(f=>f.endsWith('.json')))for(const m of readFileSync('content/data/'+f,'utf8').matchAll(/\/yuphas\/[A-Za-z0-9_.\/-]+\.(?:webp|png)/g))paths.add(m[0]);
 for(const s of ['sword','spear','axe','bow','gauntlet','authority','riding','flying','armor','infantry','black_magic','white_magic'])for(const t of ['','_boon','_bane'])paths.add(`/yuphas/icons/skills/${s}${t}.png`);
 for(const s of ['infantry','riding','flying','armor'])paths.add(`/yuphas/icons/skills/${s}-flat.png`);
 for(const g of ['great','good','bad'])paths.add(`/yuphas/icons/ui/foodHeaders-${g}.png`);
 for(const g of ['Loved','Liked'])paths.add(`/yuphas/icons/ui/gifts-gift${g}.png`);paths.add('/yuphas/icons/items/gift_common-v2.png');
 const miss=[...paths].filter(p=>!has(p));assert.deepEqual(miss,[],'[U84] 그림 파일 없음');
 console.log(`통과: [U84] 음식 ${meals.size}종 · /yuphas/ 그림 ${paths.size}개 파일 있음(대소문자 포함)`);}
