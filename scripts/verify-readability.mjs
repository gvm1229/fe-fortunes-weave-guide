// 표시용 문장 나누기 검사(verify.mjs가 불러온다). 7단계 7-3(2026-12-07): 옛 HTML(react-content)·옛 표시 자료(display-parity·presentation)와의 원문 대조는 옛 파일과 함께 지웠다.
//   1. 할 일 화면 자료(장 정본 chapterView)의 문단(p)은 모두 2문장 이하
//   2. 화면이 읽는 표시 자료 records(장별 골드·구매 계획 = lib/canon/views.ts goldView, 재료 정보 = lib/secondary.ts)는 원본 자료의 글자·문장 수를 그대로 둔다
//   3. 문서 서랍 생성물(content/derived/documents.json)은 원문 해시·글자·문장 수를 그대로 두고 문단은 2문장 이하
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {treeText,sentences,spaceAmounts,readableRecord} from './readability.mjs';
import {markdownTree,markdownText} from './markdown-presentation.mjs';
import {createHash} from 'node:crypto';
import {loadCanon,CHAPTER_STAGES} from '../lib/canon/load.ts';
import {chapterView} from '../lib/canon/views.ts';
import {chapterGoldFile,purchasePlanFile} from '../lib/canon/legacy-gold.ts';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const canon=loadCanon();
let trees=0,paragraphs=0;
const failures=[];
function inspect(nodes,label){for(const n of nodes){if(typeof n==='string')continue;if(n.tag==='p'){paragraphs++;if(sentences(treeText(n.children)).length>2)failures.push(label);}inspect(n.children,label);}}
for(const stage of CHAPTER_STAGES)for(const c of chapterView(stage,canon).chapters)for(const b of c.blocks){
  const label=`${stage}/${c.title}/${b.id}`;
  for(const key of ['heading','notes']){inspect(b[key],`${label}/${key}`);trees++;}
  for(const id in b.actions){inspect(b.actions[id],`${label}/${id}`);trees++;}
}
let recordSentences=0;
function compareRecord(before,after,label){
  if(typeof before==='string'){
    const text=typeof after==='string'?after:after.$prose.join(' ');
    assert.equal(text.replace(/\s/g,''),before.replace(/\s/g,''),`${label}: 문자열 보존`);
    assert.equal(sentences(spaceAmounts(before)).length,sentences(text).length,`${label}: 자료 문장 수 보존`);
    recordSentences+=sentences(text).length;
  }else if(before&&typeof before==='object')for(const [key,v]of Object.entries(before))compareRecord(v,after[key],`${label}/${key}`);
  else assert.equal(after,before,label);
}
const plain=v=>JSON.parse(JSON.stringify(v));
for(const [name,value]of [['chapter-gold',plain(chapterGoldFile(canon))],['purchase-plan',plain(purchasePlanFile(canon))],['recruit-materials',read('content/data/recruit-materials.json')]])compareRecord(value,plain(readableRecord(value)),name);
assert.deepEqual(failures,[],'3문장 이상인 할 일 화면 문단');
let documentCount=0,documentSentences=0;
for(const [path,item]of Object.entries(read('content/derived/documents.json'))){
  const source=readFileSync(`content/${path}`,'utf8');assert.equal(item.sourceSha256,createHash('sha256').update(source).digest('hex'),path);
  const before=markdownText(markdownTree(source)),tree=markdownTree(item.body),after=markdownText(tree);
  assert.equal(after.replace(/\s/g,''),before.replace(/\s/g,''),`${path}: 문서 원문 보존`);
  assert.equal(sentences(spaceAmounts(before)).length,sentences(spaceAmounts(after)).length,`${path}: 문서 문장 수 보존`);
  function inspectDoc(n){if(n.type==='paragraph')assert.ok(sentences(markdownText(n)).length<=2,`${path}: 문단 2문장`);n.children?.forEach(inspectDoc);}
  inspectDoc(tree);documentCount++;documentSentences+=sentences(spaceAmounts(after)).length;
}
const report={status:'passed',host:'Windows / Node.js',trees,recordSentences,documentCount,documentSentences,paragraphs,paragraphViolations:failures.length,method:'할 일 화면 자료(장 정본)의 문단 문장 수, 화면이 읽는 표시 자료 records(골드·구매 계획·재료)와 문서 서랍의 원문 대비 공백 제외 문자·문장 수를 대조. 옛 HTML 대조는 7단계에 지움. 원문 파일은 수정하지 않음.'};
writeFileSync('docs/sentence-preservation.json',JSON.stringify(report,null,2));
console.log(`통과: 할 일 화면 문단 ${paragraphs}개 2문장 이하 · 자료 ${recordSentences}문장·문서 ${documentCount}개 ${documentSentences}문장 보존, 3문장 이상 문단 0개`);
