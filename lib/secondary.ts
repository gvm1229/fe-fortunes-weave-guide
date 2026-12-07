import { prepPanels, type PrepPanels } from './prep';
import { json, presentation, type Route, type Part, type Tree } from './content';
import { goldView } from './canon/views';
import { loadCanon } from './canon/load';
export type Material={id:string;name:string;quantity:string;place:string;method:string;steps:string[];warning:string;images:{file:string;caption:string}[];info?:unknown};
export type Secondary = { notices:Tree[]; purchases:unknown; gold:unknown; rules:unknown; materials:Material[]; panels:PrepPanels };
export function secondaryFor(route:Route,part:Part):Secondary{
  // 구매 계획·장별 골드는 골드 정본(content/canon/gold.json)에서 만든다(2026-12-04 4단계, lib/canon/views.ts goldView).
  const {purchases,gold}=goldView();
  const materials=json<Record<string,Material&{routeDetails?:Record<string,Partial<Material>>}>>('data/recruit-materials');
  const materialInfo=presentation<Record<string,Record<string,unknown>&{routeDetails?:Record<string,Record<string,unknown>>}>>('recruit-materials');
  const scopedMaterials=Object.entries(materials).map(([id,m])=>{const {routeDetails,...info}=materialInfo[id];return {...m,...m.routeDetails?.[route],id,info:{...info,...routeDetails?.[route]}};});
  // 준비 탭은 다섯 묶음(lib/prep.ts, 2026-11-27 U69). 공통 기준 글·장별 운영 안내는 화면에서 뺐다(docs/reference/prep-common.md).
  // 골드 표 아래 공유 안내는 준비·재료 글 정본(content/canon/prep.json goldNotice, 6단계 6-5). 옛 트리와 같은 문단 하나.
  const notices:Tree[]=[{tag:'p',attrs:{'data-readable-group':'prose'},children:[loadCanon().prep.goldNotice]}];
  return {notices,purchases:part==='1'?purchases.routes[route]||[]:[],gold:part==='1'?gold.routes[route]:part==='2'?gold.war:gold.part3,rules:purchases.rules,materials:part==='1'?scopedMaterials:[],panels:prepPanels(route,part)};
}
