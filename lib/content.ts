import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import overrides from '@/content/display-overrides.json';
import { displayText } from './display';
import { personPortrait } from './portraits';
import type { Chapter } from './checklist';
import { yuphasProfile, type YuphasProfile } from './yuphas-profile';
import { peopleView, withTraining, chapterView, type PersonView } from './canon/views';
import { CHAPTER_STAGES } from './canon/load';
export type Route = 'theodora' | 'leda' | 'dietrich' | 'cai' | 'part3';
export type Part = '1' | '2' | '3';
/** plain: 옛 표시 대체 줄(글 전체를 GameText로 그림, 트리를 쓰지 않음). 5단계부터 화면이 대체 파일 대신 이 칸을 읽는다. */
export type Action = { id: string; category: string; text: string; inheritLegacy: boolean; plain?: true };
export type Group = { id: string; stage: string; title: string; people: string[]; actions: Action[]; notes: { category: string; text: string }[]; figures: string[]; referenceLinks?: { url: string; label: string }[]; spoiler?: boolean; plainTitle?: true; plainNotes?: true };
export type Tree = string | { tag: string; attrs: Record<string,string>; children: Tree[] };
export function json<T = Record<string, unknown>>(name: string): T { return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', name + '.json'), 'utf8')) as T; }
export function presentation<T>(name:string):T{return json<{records:Record<string,T>}>('derived/presentation').records[name];}
export const routes: { id: Route; label: string; description: string }[] = [
  { id: 'theodora', label: '세오도라', description: '현재 전력을 지키며 다음 준비' },
  { id: 'leda', label: '레다', description: '영입과 육성을 한 걸음씩' },
  { id: 'dietrich', label: '디트리히', description: '새 여정의 기준을 다시 확인' },
  { id: 'cai', label: '카이', description: '마지막 루트까지 빠짐없이' },
  { id: 'part3', label: '3부', description: '모인 동료들과 마지막 준비' },
];
export function stageId(route: Route, part: Part) { return route === 'part3' ? 'part3-plan' : `${route}${part === '2' ? '-war' : ''}-plan`; }
/** 할 일 묶음. 옮긴 스테이지(5단계 CHAPTER_STAGES)는 장 정본(chapterView), 아니면 옛 경로(playbook + 표시 대체). 표시 대체는 plain·plainTitle·plainNotes 칸으로 넘긴다. */
export function groupsFor(route: Route, part: Part): Group[] {
  const stage=stageId(route,part);if(CHAPTER_STAGES.includes(stage))return chapterView(stage).groups as Group[];
  const titles=overrides.groups as Record<string,string>,texts=overrides.actions as Record<string,string>;
  const notes=overrides.notes as Record<string,Group['notes']>;
  return json<{groups: Group[]}>('data/playbook').groups.filter(g => g.stage === stage).map(g=>({...g,title:displayText(titles[g.id]||g.title),notes:(notes[g.id]||g.notes).map(n=>({...n,text:displayText(n.text)})),actions:g.actions.map(a=>({...a,text:displayText(texts[a.id]||a.text),...(Object.hasOwn(texts,a.id)?{plain:true as const}:{})})),...(Object.hasOwn(titles,g.id)?{plainTitle:true as const}:{}),...(Object.hasOwn(notes,g.id)?{plainNotes:true as const}:{})}));
}
/** 할 일 장 목록(옛 표시 자료). 1부 훈련 표는 정본에서 계산한 것으로 바꾼다(lib/canon/views.ts withTraining, 2026-12-04 4단계). */
export function chaptersForRoute(route:Route,part:Part):Chapter[]{if(CHAPTER_STAGES.includes(stageId(route,part)))return chapterView(stageId(route,part)).chapters as Chapter[];const chapters=json<{stages:{id:string;chapters:Chapter[]}[]}>('derived/checklist').stages.find(s=>s.id===stageId(route,part))!.chapters;return part==='1'?withTraining(route,chapters):chapters;}
export function routeParams() { return routes.flatMap(r => (r.id === 'part3' ? ['3'] : ['1','2']).map(part => ({ route: r.id, part }))); }
export function validScope(route: string, part: string): route is Route { return routeParams().some(p => p.route === route && p.part === part); }
export type { CheapGift } from './canon/views';
/** 인물 카드 자료(lib/canon/views.ts peopleView) + 부에 맞는 초상화와 yuphastemple 정보. */
export type Person = Omit<PersonView, 'portraitSrc'> & { portrait: string; yuphas?: YuphasProfile };
/** 루트·부 화면의 인물 카드. 육성 자료는 루트판(content/canon/builds)에서 화면 자료로 만든다(2026-12-04 2단계). */
export function peopleFor(route: Route, part: Part): Person[] {
  return peopleView(route, part).map(({ portraitSrc, ...p }) => ({ ...p, portrait: personPortrait(portraitSrc, part, p.name), yuphas: yuphasProfile(p.name) }));
}
