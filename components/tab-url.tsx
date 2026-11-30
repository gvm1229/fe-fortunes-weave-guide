'use client';
import { useEffect, useRef } from 'react';
/** 지금 탭을 주소의 ?tab= 값과 맞춘다(2026-12-01 사용자 요청 U83). 기본 탭은 주소에 붙이지 않는다.
 * 기록(뒤로 가기 한 칸)은 사용자가 탭을 누를 때 돌려주는 select에서만 남긴다. 그 밖의 탭 변화(처음 열기·기억한 탭 읽기·다른 이동)는
 * 주소만 바꾸고 기록은 늘리지 않는다. Next 라우터가 주소를 따라가도록 history 상태는 null로 넘긴다(Next 문서 방식, Fable 검토 29). */
export function useTabUrl(tab:string,setTab:(tab:string)=>void,ids:readonly string[],fallback:string){
  const started=useRef(false);
  const write=(t:string,push:boolean)=>{
    const url=new URL(window.location.href);
    if(t===fallback)url.searchParams.delete('tab');else url.searchParams.set('tab',t);
    const next=url.pathname+url.search+url.hash;
    if(next!==window.location.pathname+window.location.search+window.location.hash)window.history[push?'pushState':'replaceState'](null,'',next);
  };
  useEffect(()=>{
    const param=()=>{const t=new URLSearchParams(window.location.search).get('tab');return t&&ids.includes(t)?t:null;};
    const first=param();if(first&&first!==fallback)setTab(first);
    const back=()=>setTab(param()||fallback);
    window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  // 탭이 바뀌면 주소를 맞춘다(잘못된 값·기본 탭 값도 이때 정리된다). 처음 열 때 주소의 탭이 반영되기 전 한 번은 건너뛴다.
  useEffect(()=>{
    const t=new URLSearchParams(window.location.search).get('tab');
    const skip=!started.current&&!!t&&ids.includes(t)&&t!==fallback&&tab===fallback;started.current=true;if(skip)return;
    write(tab,false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tab,fallback]);
  return (t:string)=>{write(t,true);setTab(t);};
}
/** 탭 이름이 든 브라우저 제목. Next가 메타데이터 제목을 나중에(스트리밍) 다시 쓰므로, 제목이 바뀌면 다시 맞춘다. 떠날 때 처음 제목으로 돌린다. */
export function usePageTitle(title:string){
  useEffect(()=>{
    const before=document.title;
    const apply=()=>{if(document.title!==title)document.title=title;};
    apply();
    const watch=new MutationObserver(apply);watch.observe(document.head,{subtree:true,childList:true,characterData:true});
    return()=>{watch.disconnect();document.title=before;};
  },[title]);
}
