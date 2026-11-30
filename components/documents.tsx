'use client';
import { Children, Fragment, cloneElement, isValidElement, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Markdown from 'react-markdown';
import Link from 'next/link';
import remarkGfm from 'remark-gfm';
import type { Root, RootContent } from 'mdast';
import { ArrowLeft } from 'lucide-react';
import type { ReferenceDoc } from '@/lib/documents';
import { resolveDoc, headingId, guideHref, allowedOutbound } from '@/lib/document-links';
import { Sheet, SheetContent, SheetTitle } from './ui/sheet';
import { Button } from './ui/button';
import { GuideImage } from './image-viewer';
import { ReadMore } from './read-more';
import { GameText } from './game-text';
import classManifest from '@/assets/classes/manifest.json';
import { Semantic } from './records';
import { pairNames, filterPairs } from '@/lib/pair-filter';
import people from '@/content/data/people-display.json';
import { personPortrait } from '@/lib/portraits';
import { SupportLink } from './yuphas';
import abilities from '@/assets/abilities/manifest.json';
const abilityIcons=abilities.abilities as Record<string,{file:string|null}>;
/** 병종 문서 표의 병과 스킬·마스터 보상 이름 칸: 게임 속 기능 그림(Game8)을 붙인다. "스카이 헌터 · 전투 기술"처럼 종류가 붙어도 이름으로 찾는다(2026-11-30).
 * Game8에 그림이 없는 기능은 이름 글만 둔다(이름 속 "전차병"을 병종 배지로 바꾸지 않게). */
function abilityCell(children:ReactNode):ReactNode|null{
  const kids=Children.toArray(children);if(kids.length!==1||typeof kids[0]!=='string')return null;
  const text=kids[0].trim(),name=text.replace(/ · [^·]+$/,''),icon=abilityIcons[text]||abilityIcons[name];if(!icon)return null;
  if(!icon.file)return text;
  const rest=text.slice(abilityIcons[text]?text.length:name.length);
  return <><span className="game-badge" data-kind="skill"><img className="game-skill" src={'/'+icon.file} alt="" loading="lazy" width={22} height={22}/><span className="badge-label">{abilityIcons[text]?text:name}</span></span>{rest}</>;
}
function annotated(children:ReactNode,part:string){return Children.map(children,c=>typeof c==='string'?<GameText text={c} withSkills part={part}/>:c);}
export { resolveDoc } from '@/lib/document-links';

function documentAnchors(){
  return (tree:Root)=>{
    const seen=new Map<string,number>();
    const text=(node:RootContent):string=>'value' in node?String(node.value):'children' in node?node.children.map(n=>text(n as RootContent)).join(''):'';
    function walk(node:Root|RootContent){
      if(node.type==='heading'){
        const base=headingId(text(node)),count=seen.get(base)||0;seen.set(base,count+1);
        node.data={...node.data,hProperties:{id:base+(count?'-'+count:'')}};
      }
      if(node.type==='html'){
        const id=node.value.match(/^<a\s+(?:id|name)=["']([^"']+)["']\s*>(?:<\/a>)?$/)?.[1];
        if(id)Object.assign(node,{type:'paragraph',children:[],data:{hName:'span',hProperties:{id}}});
      }
      if('children' in node)node.children.forEach(child=>walk(child as RootContent));
    }
    walk(tree);
  };
}
function DocumentTable({children}:{children?:ReactNode}){
  const elements=(nodes:ReactNode)=>Children.toArray(nodes).filter(isValidElement<{children?:ReactNode}>);
  const rows=elements(children).flatMap(section=>elements(section.props.children)).map(row=>elements(row.props.children).map(cell=>cell.props.children));
  const mobileContent=(nodes:ReactNode):ReactNode=>Children.map(nodes,node=>isValidElement<{id?:string;children?:ReactNode}>(node)?cloneElement(node,{...(node.props.id?{id:node.props.id+'-mobile'}:{}),...('children' in node.props?{children:mobileContent(node.props.children)}:{})}):node);
  const textOf=(n:ReactNode):string=>Children.toArray(n).map(c=>typeof c==='string'||typeof c==='number'?String(c):isValidElement<{children?:ReactNode}>(c)?textOf(c.props.children):'').join('');
  // '대화' 열이 있는 표(루트별 지원 대화)는 짝 이름이 한 줄에 남게 한다(2026-11-15 세로 줄바꿈).
  const pairs=(rows[0]||[]).some(c=>textOf(c).trim()==='대화');
  // 지원 대화 표는 yuphastemple 지원 탭 모양: 2열(얼굴 배경 + 대화 | 등급 C·B·A와 시기), 루트 배정은 그대로(2026-11-27).
  if(pairs){const head=(rows[0]||[]).map(c=>textOf(c).trim()),col=(n:string)=>head.indexOf(n);
    return <table className="y-support-table pair-table" data-support-pairs><thead><tr><th scope="col">대화</th><th scope="col">지원</th></tr></thead><tbody>{rows.slice(1).map((row,i)=>{const talk=textOf(row[col('대화')]).trim(),names=talk.split(/[–-]/).map(n=>n.trim()),face=(people as Record<string,{portrait:string}>)[names[0]]?.portrait,note=col('주의')>=0?textOf(row[col('주의')]).trim():'';
      return <tr key={i}><th scope="row" className="y-support-ch" style={face?{backgroundImage:`url('/${face}')`}:undefined}><span className="y-pair-name">{row[col('대화')]}</span>{col('루트')>=0&&<small className="y-pair-route">{row[col('루트')]}</small>}<span className="y-pair-links">{names.map(n=><SupportLink key={n} ko={n}/>)}</span></th><td>{(['C','B','A'] as const).filter(r=>col(r)>=0&&!/^(없음|-)?$/.test(textOf(row[col(r)]).trim())).map(r=><span key={r} className="y-rank">{r} <small>({row[col(r)]})</small></span>)}{note&&note!=='-'&&<small className="y-pair-note">{row[col('주의')]}</small>}</td></tr>;})}</tbody></table>;}
  // 근거·출처 열은 화면에서 뺀다(docs/reference/support-evidence.md).
  const drop=new Set((rows[0]||[]).map((c,j)=>/^(근거|출처)$/.test(textOf(c).trim())?j:-1).filter(j=>j>=0));
  if(drop.size){const keep=(cells:ReactNode[])=>cells.filter((_,j)=>!drop.has(j));return <><div className="document-table-scroll"><table className="document-table"><thead><tr>{keep(rows[0]).map((c,j)=><th key={j}>{c}</th>)}</tr></thead><tbody>{rows.slice(1).map((row,i)=><tr key={i}>{keep(row).map((c,j)=><td key={j}>{c}</td>)}</tr>)}</tbody></table></div><div className="document-definitions">{rows.slice(1).map((row,i)=><dl className="document-definition" key={i}>{keep(row).map((cell,j)=><Fragment key={j}><dt>{keep(rows[0])[j]}</dt><dd>{cell}</dd></Fragment>)}</dl>)}</div></>;}
  return <><div className="document-table-scroll"><table className={pairs?"document-table pair-table":"document-table"}>{children}</table></div><div className="document-definitions">{rows.slice(1).map((row,i)=><dl className="document-definition" key={i}>{row.map((cell,j)=><Fragment key={j}><dt>{mobileContent(rows[0]?.[j])}</dt><dd>{mobileContent(cell)}</dd></Fragment>)}</dl>)}</div></>;
}
export function DocumentSheet({docs,current,onOpen,onClose,route,part='3'}:{docs:ReferenceDoc[];current:string|null;onOpen:(url:string)=>void;onClose:()=>void;route:string;part?:string}){
  const [history,setHistory]=useState<{url:string;scroll:number}[]>([]);
  const scroll=useRef<HTMLDivElement>(null),positions=useRef(new Map<string,number>());
  const url=current?resolveDoc(current):null,path=url?.split('#')[0],fragment=url?.split('#')[1];
  const doc=docs.find(d=>d.path===path);
  // 지원 대화 표의 인물 거르기(2026-11-15): 이 화면 문서의 '대화' 열에 나오는 인물만 고를 수 있다. 문서를 바꾸면 풀린다.
  const [pick,setPick]=useState<{path?:string;names:string[]}>({names:[]}),selected=pick.path===path?pick.names:[];
  const names=doc?.body?pairNames(doc.body):[],body=doc?.body?filterPairs(doc.body,selected):'';
  const toggle=(name:string)=>setPick({path,names:selected.includes(name)?selected.filter(n=>n!==name):[...selected,name]});
  const classInfo=Object.values(classManifest.classes).find(c=>'slug' in c&&path===`notes/classes/${c.slug}.md`);
  useLayoutEffect(()=>{
    if(!url||!scroll.current)return;
    const pane=scroll.current;
    const target=fragment?[...pane.querySelectorAll<HTMLElement>('[id="'+CSS.escape(fragment)+'"],[id="'+CSS.escape(fragment+'-mobile')+'"]')].find(e=>e.checkVisibility()):null;
    if(target){target.scrollIntoView({block:'start'});target.tabIndex=-1;target.focus({preventScroll:true});}
    else pane.scrollTop=positions.current.get(url)||0;
  },[url,fragment]);
  function follow(next:string){
    if(url){positions.current.set(url,scroll.current?.scrollTop||0);setHistory(h=>[...h,{url,scroll:scroll.current?.scrollTop||0}]);}
    onOpen(resolveDoc(next,path||undefined));
  }
  function back(){
    const previous=history.at(-1);if(!previous)return;
    setHistory(h=>h.slice(0,-1));onOpen(previous.url);
    requestAnimationFrame(()=>{if(scroll.current)scroll.current.scrollTop=previous.scroll;});
  }
  function close(){if(url)positions.current.set(url,scroll.current?.scrollTop||0);setHistory([]);onClose();}
  function canOpen(href:string){const resolved=resolveDoc(href,path).split('#')[0];return (resolved===path||/^notes\/classes\//.test(resolved))&&docs.some(d=>d.path===resolved);}
  function link(href:string,children:ReactNode){
    const destination=guideHref(href,path);
    if(destination)return <Link href={destination} onClick={()=>{close();window.dispatchEvent(new Event('guide-jump'));}}>{children}</Link>;
    // 바깥 링크는 yuphastemple만 연다. 다른 공략·출처 사이트 링크는 글자만 남긴다(U66, Fable 재검토 K).
    // 따라하기 영상(YouTube)은 근거가 아니라 방법 안내라 링크로 둔다(Fable 재검토 S).
    if(/^https?:/.test(href))return allowedOutbound(href)?<a href={href} target="_blank" rel="noopener noreferrer">{children}</a>:<span>{children}</span>;
    if(href.includes('assets/'))return <a href={'/'+href.slice(href.indexOf('assets/'))} target="_blank" rel="noreferrer">{children}</a>;
    // 원본 자료 JSON·검증 기록·작업 화면 사진은 공개하지 않는다(개인 진행이 섞여 있음, 2026-11-15 Fable 검토 12 H1). 링크 글자만 남긴다.
    if(/(?:^|\/)data\//.test(href)||/\.(?:json|png|jpe?g|webp)(?:#.*)?$/.test(href))return <span title="공개하지 않는 작업 자료">{children}</span>;
    // 문서 안에서는 병종 문서·같은 문서 안 자리만 단추로 연다. 검토·근거 문서와 이 루트에 없는 문서는 글자만 남긴다(Fable 재검토 M·O).
    if(!canOpen(href))return <span>{children}</span>;
    return <button data-doc-url={href} className="text-link" onClick={()=>follow(href)}>{children}</button>;
  }
  return <Sheet open={current!==null} onOpenChange={open=>{if(!open)close();}}><SheetContent themeRoute={route}><div className="sheet-heading"><Button variant="ghost" onClick={back} disabled={!history.length}><ArrowLeft size={20}/> 뒤로</Button><SheetTitle>{doc?.title||'문서 확인'}</SheetTitle></div><div className="sheet-scroll" ref={scroll} onScroll={e=>{if(url)positions.current.set(url,e.currentTarget.scrollTop);}}>
    {names.length>1&&<div className="pair-filter" role="group" aria-label="인물로 거르기"><p className="pair-filter-label">인물로 거르기{selected.length>0&&<> · {selected.length}명</>}</p><div className="pair-filter-chips"><button type="button" className="pair-chip" aria-pressed={!selected.length} onClick={()=>setPick({path,names:[]})}>전체</button>{names.map(n=>{const src=(people as Record<string,{portrait:string}>)[n]?.portrait;return <button type="button" key={n} className="pair-chip" aria-pressed={selected.includes(n)} onClick={()=>toggle(n)}>{src&&<img src={'/'+personPortrait(src,part,n)} alt="" loading="lazy"/>}{n}</button>;})}</div></div>}
    {classInfo&&<div className="class-document-heading"><img src={'/'+classInfo.file} alt=""/><span className="role-chip">{classInfo.tier}</span></div>}{doc?doc.tree?<Semantic nodes={doc.tree} route={route} part={part} onDoc={follow} canOpen={canOpen}/>:<Markdown remarkPlugins={[[remarkGfm,{singleTilde:false}],documentAnchors]} components={{table:DocumentTable,h1:({children})=>classInfo?null:<h1>{annotated(children,part)}</h1>,h2:({children})=>classInfo&&Children.toArray(children).join('')===classInfo.tier?null:<h2>{annotated(children,part)}</h2>,strong:({children})=><strong>{annotated(children,part)}</strong>,td:({children})=><td>{(classInfo&&abilityCell(children))||Children.map(children,c=>typeof c==='string'?<GameText text={c} withSkills part={part}/>:c)}</td>,p:({children})=><ReadMore><p>{annotated(children,part)}</p></ReadMore>,li:({children})=><li>{annotated(children,part)}</li>,th:({children})=><th>{annotated(children,part)}</th>,a:({href,children})=>link(href||'',children),img:({src,alt})=>{const s=String(src||'');return <GuideImage src={s.includes('assets/')?'/'+s.slice(s.indexOf('assets/')):s} alt={alt||'참고 그림'}/>;}}}>{body}</Markdown>:<p>이 문서는 현재 루트·부에 없습니다.</p>}
  </div></SheetContent></Sheet>;
}
