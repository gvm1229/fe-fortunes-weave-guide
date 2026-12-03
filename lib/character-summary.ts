import copy from '../content/character-copy.json';
// 인물 설명(content/character-copy.json). 인물 카드 요약은 lib/canon/templates/person.ts(2026-12-04 2단계), 여기는 팀 화면이 쓰는 설명 찾기만 남았다.
export { plainCharacterText } from './canon/hand-text';

const reasons:Record<string,string>=copy.reasons;
const routeReasons:Record<string,string>=copy.routeReasons;
export function characterReason(name:string,route?:string){return routeReasons[`${route}:${name}`]||reasons[name]||'';}
