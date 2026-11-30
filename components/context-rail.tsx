'use client';
import { GameIcon, glueDots } from './game-text';
import type { Chapter } from '@/lib/checklist';
import { chapterGroups, walkTree } from '@/lib/checklist';
import type { Group, Person } from '@/lib/content';
import type { Secondary } from '@/lib/secondary';
import { checked } from '@/lib/check-state';
import { useChecks } from './checks';
import { chapterDates } from './tasks';
import { MaterialChip } from './yuphas';
import { personPortrait } from '@/lib/portraits';
import { final25Class } from '@/lib/final25';
import { MessagesSquare } from 'lucide-react';
export function ContextRail({chapter,groups,people,data,onPerson,onDoc,route}:{chapter:Chapter;groups:Group[];people:Person[];data:Secondary;onPerson:(name:string)=>void;onDoc?:(url:string)=>void;route:string}){
  const checks=useChecks(),cg=chapterGroups(chapter,groups),total=cg.reduce((n,g)=>n+g.actions.length,0),done=cg.reduce((n,g)=>n+g.actions.filter(a=>checked(a,g.id,checks.effective)).length,0);
  const part=groups[0]?.stage==='part3-plan'?'3':'1';
  const portraits=new Set(chapter.blocks.flatMap(b=>b.portraits.map(p=>personPortrait(p.src,part,p.name)))),members=[...new Map(people.filter(p=>portraits.has(p.portrait)).map(p=>[p.name,p])).values()],materialIds=new Set<string>();
  for(const b of chapter.blocks)for(const nodes of [b.heading,b.notes,...Object.values(b.actions)])walkTree(nodes,n=>{if(n.attrs['data-recruit-material'])materialIds.add(n.attrs['data-recruit-material']);});
  // 이 루트의 영입에 쓰지 않는 물품은 빼고, 누구 영입용인지 함께 보인다(2026-11-30: 세오도라 6장에 파비오용 "정화의 검 · 보여줄1개"가 뜻 없이 떴다).
  const materials=data.materials.filter(m=>materialIds.has(m.id)&&(m.info as {relevant?:boolean}|undefined)?.relevant!==false);
  // 목표 금액이 없는 자료(3부 구간 등)는 0G가 아니라 미확인으로 둔다.
  const gold=Array.isArray(data.gold)?data.gold.find(g=>String(g.chapter)===chapter.title.replace(/\D/g,'')&&g.target!==undefined):undefined;
  return <aside className="context-rail" aria-label="이 장의 정보"><section><h2>{chapter.title}</h2>{chapterDates(chapter)&&<p>{glueDots(chapterDates(chapter))}</p>}{total>0&&<p>이 장 완료 <strong>{done}/{total}</strong></p>}</section><section><h2>이 장의 인물</h2><div className="context-people">{members.map(p=><button className="icon-button" key={p.name} onClick={()=>onPerson(p.name)} aria-label={`${p.name} 인물 보기`}><img className={final25Class(p.name)} src={'/'+p.portrait} alt={p.name} loading="lazy"/></button>)}</div>{!members.length&&<p>0명</p>}{/* 2026-11-15 사용자 지시: 할 일을 뒤지지 않고 지원 대화 목록을 연다. */}{onDoc&&<button type="button" className="button button-outline support-doc-button" aria-haspopup="dialog" onClick={()=>onDoc('notes/support-pairs-by-route.html')}><MessagesSquare size={20} aria-hidden="true"/>루트별 지원 대화</button>}</section><section><h2>골드 목표</h2><p>{gold?<span className="game-badge" data-kind="gold"><GameIcon kind="gold"/><b className="badge-value">{Number(gold.target||0).toLocaleString()}G</b></span>:'미확인'}</p></section><section><h2>이 장의 재료</h2>{materials.map(m=><MaterialChip key={m.id} name={m.name} quantity={m.quantity} people={(m.info as {people?:string[]}|undefined)?.people} route={route}/>)}{!materials.length&&<p>0개</p>}</section></aside>;
}
