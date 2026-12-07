import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { load } from 'cheerio';
import { resolveDoc, guideHref, headingId } from '../lib/document-links.ts';
import { treeText } from './readability.mjs';
import { canonRead } from './lib/canon-read.mjs';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const compact=text=>text.replace(/\s/g,'');
let fragments=0,buttons=0,images=0;
function compare(html,tree,label){
  const $=load(html,null,false);$('script,style,svg,path,input,iframe,object,embed').remove();
  assert.equal(compact(treeText(tree)),compact($.root().text()),label+' 전체 글자');
  const sourceImages=$('img').map((_,e)=>$(e).attr('src')).get(),sourceButtons=$('button').map((_,e)=>compact($(e).text())).get();
  const actualImages=[],actualButtons=[];
  function walk(nodes){for(const n of nodes){if(typeof n==='string')continue;if(n.tag==='img')actualImages.push(n.attrs.src);if(n.tag==='button')actualButtons.push(compact(treeText(n.children)));walk(n.children);}}
  walk(tree);assert.deepEqual(actualImages,sourceImages,label+' 그림');assert.deepEqual(actualButtons,sourceButtons,label+' 버튼');
  fragments++;buttons+=actualButtons.length;images+=actualImages.length;
}
// 옛 원본 HTML(react-content)과 옛 표시 자료(display-parity)의 인물·준비·재료·시험·예산·팀 조각 대조는 7단계(2026-12-07)에 옛 파일과 함께 지웠다(화면 글 스냅숏이 맡음).
// 팀 자료는 정본(content/canon/team.json, 2026-12-04 3단계)에서 만든 것으로 본다.
const team=canonRead('content/source/react-content.json').team;
assert.deepEqual(team.baseline,canonRead('content/data/final-roster.json').final25Example.map(p=>p.name));
for(const scenario of team.proposal.scenarios)for(const trials of [[],...team.proposal.trials.map(t=>[t]),team.proposal.trials]){
  const swaps={...scenario.swaps};for(const t of trials)swaps[t.outgoing]=t.incoming;
  const names=team.baseline.map(n=>swaps[n]||n);assert.equal(new Set(names).size,25);names.forEach(name=>assert.ok(team.units[name],name));
}
const manifest=read('content/transfer-manifest.json');
const inventory=new Set(manifest.sourceFiles.map(f=>f.source));
// 2026-11-14: 이전 프로젝트는 읽기 전용 참고이며 이 저장소는 content/ 사본만 정본으로 쓴다(cai 이름 변경 뒤 원본과 글자가 다르다).
for(const f of manifest.sourceFiles)assert.ok(inventory.has(f.source));
const media=read('content/media-manifest.json');
for(const file of media){assert.equal(hash(file.target),file.sha256,file.target);}
const refs=read('content/source/reference-documents.json'),derivedRefs=read('content/derived/reference-documents.json');
for(const [path,doc]of Object.entries(refs)){
  const html=readFileSync('content/reference-source/'+path.replace(/\.md$/,'.html'),'utf8'),$=load(html);
  const main=$('.reference-content, .reading-document, main').first(),body=main.length?main:$('body');body.find('script,style,.reference-toolbar,.side-nav,.hero,.footer').remove();
  compare(body.html()||'',doc.tree,path);assert.equal(compact(treeText(derivedRefs[path].tree)),compact(treeText(doc.tree)),path+' 표시 문서');
}
const docs=read('content/derived/documents.json');
for(const unit of Object.values(team.units)){
  if(unit.reviewUrl){const review=resolveDoc(unit.reviewUrl).split('#')[0];assert.ok(docs[review]||refs[review],review);}
  assert.ok(docs['notes/classes/'+unit.classSlug+'.md'],unit.classSlug);
}
assert.equal(resolveDoc('/notes/classes/soldier.html#시험'),'notes/classes/soldier.md#시험');
assert.equal(resolveDoc('../plan.md','routes/theodora/roster.md'),'routes/plan.md');
assert.equal(resolveDoc('#현재','개인화 사용법.md'),'개인화 사용법.md#현재');
assert.equal(headingId('3부 · 지원 C'),'3부--지원-c');
assert.equal(guideHref('personalized.html#theodora-plan'),'/theodora/1/');
assert.equal(guideHref('../personalized-team.html','notes/example.md'),'/team/');
// 루트 순서 정본 줄(--start- 할 일)은 표시 대체(plain 줄)로 덮지 않는다(7단계: 옛 표시 대체 파일 대신 장 정본의 plain 표시를 본다).
const transitions=canonRead('content/data/playbook.json').groups.flatMap(g=>g.actions).filter(a=>a.id.includes('--start-'));
assert.ok(transitions.length>0,'루트 순서 정본 줄(--start-)이 없다');for(const a of transitions)assert.ok(!a.plain,'루트 순서 정본을 덮는 표시: '+a.id);
const report={status:'passed',host:'Codex / Windows / Node.js',sourceFiles:manifest.sourceFiles.length,mediaFiles:media.length,personalDocuments:Object.keys(docs).length,generatedDocuments:Object.keys(refs).length,fragments,buttons,images,teamCandidates:Object.keys(team.units).length,scenarioTrialCombinations:12,excluded:'참고 보관·archive: 2026-11-13 사용자 확인',limits:'원본과 복사본의 일치 및 개인화 표시 자료의 보존 검사. 실제 게임 정보의 정확성·사용자 브라우저 기록 자동 동기화는 증명하지 않음.'};
writeFileSync('docs/feature-parity.json',JSON.stringify(report,null,2));console.log(report);
