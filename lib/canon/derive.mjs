// 할 일 화면 표시 자료 만들기(옛 scripts/checklist-source.mjs·readability.mjs·derive-checklist.mjs의 변환을 옮김, 2026-12-04 5단계 공통 기반).
// HTML 블록 → safeTree → readableTree. 옛 경로(scripts/derive-checklist.mjs, react-content.json)와 새 경로(lib/canon/views.ts chapterView, 장 정본에서 만든 HTML)가
// 같은 함수를 써서 "옛 트리 = 새 트리"를 노드 단위로 비교할 수 있게 한다. 알고리즘은 옮기기만 했다(바꾸지 않음).
// node 검사와 빌드(서버)가 함께 읽는다. @/ 경로 별칭·server-only를 쓰지 않는다. cheerio는 빌드 때만 쓴다(정적 내보내기).
import { load } from 'cheerio';
import { spaceAmounts, sentences } from './readable.ts';

export function treeText(nodes) {
  return nodes.map(n => typeof n === 'string' ? n : n.attrs['data-editorial'] ? '' : treeText(n.children)).join('');
}
export const preservedText = nodes => treeText(nodes).replace(/\s/g, '');

function sliceTree(nodes, start, end) {
  let offset = 0;
  const total = treeText(nodes).length;
  function visit(n) {
    if (typeof n === 'string') {
      const from = offset; offset += n.length;
      return n.slice(Math.max(0, start - from), Math.max(0, Math.min(n.length, end - from)));
    }
    if(n.attrs['data-editorial'])return null;
    const from = offset, children = n.children.map(visit).filter(n => n !== null && n !== '');
    if (offset === from) return from >= start && (from < end || from === total && end === total) ? {...n, children} : null;
    return children.length ? {...n, children} : null;
  }
  return nodes.map(visit).filter(n => n !== null && n !== '');
}
const node = (tag, children, attrs = {}) => ({tag, attrs, children});
const editorial = text => node('th', [text], {'data-editorial':'true'});
const group = children => [node('section',children,{'data-readable-group':'true'})];

function splitParagraph(children) {
  const text = treeText(children), parts = sentences(text);
  if (parts.length <= 2) return null;
  let offset = 0;
  return node('ul', parts.map(part => {
    const start = text.indexOf(part, offset), end = start + part.length;
    const item = node('li', sliceTree(children, offset, end)); offset = end;
    return item;
  }), {'data-sentence-list':'true'});
}

function conditionChips(children) {
  return children.flatMap(n => {
    if (typeof n !== 'string') return [{...n, children:conditionChips(n.children)}];
    return n.split(/((?:명성|지원)\s*\d+|\d{1,2}\/\d{1,2})/g).filter(Boolean)
      .map(s => /^(?:명성|지원|\d{1,2}\/)/.test(s) ? node('span',[s],{'data-condition-chip':'true'}) : s);
  });
}

export function readableTree(nodes, {disclose = false} = {}) {
  function visit(n) {
    if (typeof n === 'string') return spaceAmounts(n);
    let result = {...n, attrs:{...n.attrs}, children:n.children.map(visit)};
    if(n.tag==='table'&&treeText(n.children.find(c=>typeof c!=='string'&&c.tag==='thead')?.children||[]).replace(/\s/g,'')==='용도준비액'){
      const body=n.children.find(c=>typeof c!=='string'&&c.tag==='tbody');
      const rows=(body?.children||[]).filter(c=>typeof c!=='string'&&c.tag==='tr').map(row=>{
        const cells=row.children.filter(c=>typeof c!=='string'&&c.tag==='td'),usage=cells[0]?.children||[];
        const note=usage.filter(c=>typeof c!=='string'&&c.tag==='small'),label=usage.filter(c=>typeof c==='string'||c.tag!=='small').map(visit);
        const condition=conditionChips(note.flatMap(c=>c.children).map(visit));
        return node('tr',[node('td',group(label)),node('td',(cells[1]?.children||[]).map(visit),{'data-amount':'true'}),node('td',group([splitParagraph(condition)||node('span',condition)]))]);
      });
      result=node('table',[node('thead',[node('tr',[editorial('용도'),editorial('금액'),editorial('조건')])]),node('tbody',rows)],{'data-gold-table':'true'});
    }
    if(n.tag==='ul'){
      const items=result.children.filter(c=>typeof c!=='string');
      if(items.length&&items.every(c=>c.tag==='li'&&c.children.length===1&&typeof c.children[0]!=='string'&&c.children[0].attrs['data-gold-table'])){
        const tables=items.map(c=>c.children[0]);
        result=node('table',[tables[0].children[0],node('tbody',tables.flatMap(t=>t.children.find(c=>c.tag==='tbody').children))],{'data-gold-table':'true'});
      }
    }
    if(n.tag==='dl'){
      const rows=[];let label=[];
      for(const child of result.children){
        if(typeof child!=='string'&&child.tag==='dt')label=child.children;
        else if(typeof child!=='string'&&child.tag==='dd'){rows.push(node('tr',[node('th',label,{'scope':'row'}),node('td',group(child.children))]));label=[];}
        else if(typeof child==='string'&&child.trim())label.push(child);
      }
      if(rows.length&&!label.length)result=node('table',[node('tbody',rows)],{'data-info-table':'true'});
    }
    if(n.tag==='span'&&result.children.some(c=>typeof c!=='string'&&c.tag==='img'&&/\/(portraits|gods)\//.test(c.attrs.src||'')))result.attrs['data-face-row']='true';
    if(['div','p'].includes(n.tag)&&result.children.filter(c=>typeof c!=='string'&&c.attrs['data-face-row']).length>1)result=node('ul',result.children.map(c=>typeof c!=='string'&&c.attrs['data-face-row']?node('li',[c]):c),{'data-face-list':'true'});
    const hasBlock=children=>children.some(c=>typeof c!=='string'&&(/^(p|div|section|ul|ol|li|table|tr|td|th|dl|h[1-6])$/.test(c.tag)||hasBlock(c.children)));
    const inline = result.tag===n.tag&&!hasBlock(result.children);
    if (inline && ['p','li','td','dd','div'].includes(n.tag)) {
      const text = treeText(result.children);
      const amount = text.match(/[+−-]?\s*\d[\d,]*(?:\s*[~～]\s*\d[\d,]*)?\s*G/);
      if (amount && /명성|지원|때|경우|조건|날짜|구매|영입/.test(text) && !result.children.some(c => typeof c !== 'string' && c.tag === 'table')) {
        const start = amount.index, end = start + amount[0].length;
        result = {...result, tag:n.tag === 'p' ? 'div' : n.tag, children:[node('table',[
          node('thead',[node('tr',[editorial('용도'),editorial('금액'),editorial('조건')])]),
          node('tbody',[node('tr',[
            node('td',group(sliceTree(result.children,0,start))),
            node('td',sliceTree(result.children,start,end),{'data-amount':'true'}),
            node('td',group([splitParagraph(conditionChips(sliceTree(result.children,end,text.length)))||node('span',conditionChips(sliceTree(result.children,end,text.length)))]))
          ])])
        ],{'data-gold-table':'true'})]};
      } else {
        const list = splitParagraph(result.children);
        if (list) result = n.tag === 'p' ? list : {...result, children:[list]};
      }
    }
    if(n.tag==='p'&&['p','ul'].includes(result.tag)&&!result.attrs['data-face-list']&&treeText(result.children).trim())result.attrs['data-readable-group']='prose';
    return result;
  }
  const result = nodes.map(visit);
  return disclose && treeText(result).trim() ? [node('section',result,{'data-readable-group':'true'})] : result;
}


export const imageKind=src=>src.includes('/portraits/')?'portraits':src.includes('/skills/')?'skills':src.includes('/gods/')?'gods':src.includes('/classes/')?'classes':'guides';
export const emptyCounts=()=>({portraits:0,skills:0,gods:0,classes:0,guides:0,locations:0});
/** 묶음 제목의 장. "현재 9장 …", "세오도라 2부 3장 …", "3부 2구간 …"도 그 장으로 보낸다(2026-11-14 사용자 지시: 장 묶음에는 그 장의 할 일만). "11~12장" 같은 범위는 시작 장에 둔다. "축복 준비 뒤 · 레다 1장 시작" 같은 준비 문구는 앞 장에 둔다. */
export function chapterTitle(title,current){const m=title.match(/^(?:현재\s*)?(?:(?:세오도라|레다|디트리히|카이)\s*)?(?:\d+부\s*)?(\d+)(?:~\d+)?\s*(장|구간)/);return m?`${m[1]}${m[2]}`:current;}
export function oldCounts(html,dedupe=false){const $=load(html,null,false),counts=emptyCounts(),seen=new Set();$('img').each((i,e)=>{const src=$(e).attr('src')||'';if(dedupe&&imageKind(src)==='portraits'){if(seen.has(src))return;seen.add(src);}counts[imageKind(src)]++;});counts.locations=$('button[data-recruit-material],button[data-acquisition-modal],a.map-button').length;return counts;}
const allowed=new Set(['section','article','div','p','span','strong','b','em','small','h2','h3','h4','ul','ol','li','dl','dt','dd','table','caption','colgroup','col','thead','tbody','tfoot','tr','th','td','figure','figcaption','br','details','summary','a','img','button']);
export function safeTree(html){const $=load(html,null,false);function visit(n){if(n.type==='text')return n.data;if(!n.tagName||['script','style','iframe','object','embed','svg','input'].includes(n.tagName))return null;const attrs={};if(n.attribs?.class?.split(' ').includes('map-button'))attrs['data-map-link']='true';for(const [k,v]of Object.entries(n.attribs||{})){if(!/^(src|href|alt|title|data-reference-url|data-recruit-material|data-acquisition-modal|aria-label)$/.test(k))continue;if((k==='href'||k==='src'||k==='data-reference-url')&&(!v||/^(?:\s*(?:javascript|data|vbscript):|\/\/)/i.test(v)))continue;if(k==='src'&&!/^\/?assets\//.test(v))continue;attrs[k]=v;}return {tag:allowed.has(n.tagName)?n.tagName:'span',attrs,children:(n.children||[]).map(visit).filter(x=>x!==null)};}return $.root().contents().toArray().map(visit).filter(x=>x!==null);}
export function deriveChecklist(old,playbook){return old.stages.map(stage=>{let title='시작 전';const chapters=[];for(const [index,block]of stage.blocks.entries()){
  // 장 파일로 옮긴 스테이지는 블록이 장 파일의 장을 가져온다(장 파일이 장을 정함, 2026-12-05). 옛 스테이지만 제목에서 장을 정한다.
  title=block.chapter??chapterTitle(block.title,title);let chapter=chapters.find(c=>c.title===title);if(!chapter){chapter={title,blocks:[],event:null};chapters.push(chapter);}
  const canonical=playbook.groups.find(g=>g.stage===stage.id&&g.id===block.id),$=load(block.html,null,false);
  const portraits=[];const seen=new Set();$('img').each((i,e)=>{const src=$(e).attr('src')||'';if(imageKind(src)!=='portraits')return;if(!seen.has(src)){portraits.push({src,name:$(e).attr('alt')||$(e).parent().text().trim()});seen.add(src);}$(e).remove();});
  const id=block.id||`${stage.id}-source-${index}`;
  if(!chapter.event){const event=$('img[src*="/events/"]').first();if(event.length){chapter.event={src:event.attr('src'),alt:event.attr('alt')||block.title,blockId:id};event.remove();}}
  const heading=canonical?safeTree($('.group-heading h3').html()||''):[],actions={};if(canonical){$('.action-item').each((i,e)=>{const id=$(e).find('input[data-task-id]').attr('data-task-id');if(id)actions[id]=safeTree($(e).find('.action-text').html()||'');});$('.action-list,.group-count').remove();$('.group-heading h3').remove();}
  chapter.blocks.push({id,group:!!canonical,title:block.title,heading,portraits,actions,notes:safeTree($.root().html()||''),raw:oldCounts(block.html),expected:oldCounts(block.html,true)});
}return {id:stage.id,chapters};});}

/** 공유 안내('증서 수량은 준비 슬롯')를 모으고 그 자리에 표시를 단다(할 일 화면은 그리지 않음). */
export function collectNotices(nodes,notices){for(const n of nodes){if(typeof n==='string')continue;
  if((n.tag==='p'||n.attrs['data-sentence-list'])&&treeText(n.children).includes('증서 수량은 준비 슬롯')){
    const key=treeText(n.children).replace(/\s/g,'');notices.set(key,{...n,attrs:{...n.attrs}});n.attrs['data-shared-notice']='true';
  }else collectNotices(n.children,notices);
}}
/** 옛 react-content 모양({stages:[{id,blocks:[{id,title,html}]}]}) + playbook 모양({groups}) → 할 일 표시 자료 stages(content/derived/checklist.json의 stages와 같은 모양). */
export function deriveStages(old,playbook){
  const stages=deriveChecklist(old,playbook);
  for(const stage of stages){const notices=new Map();for(const chapter of stage.chapters)for(const block of chapter.blocks){
    block.heading=readableTree(block.heading);
    block.notes=readableTree(block.notes,{disclose:true});
    block.actions=Object.fromEntries(Object.entries(block.actions).map(([id,nodes])=>[id,readableTree(nodes,{disclose:true})]));
    collectNotices(block.notes,notices);
  }stage.chapters[0].notices=[...notices.values()];}
  return stages;
}
