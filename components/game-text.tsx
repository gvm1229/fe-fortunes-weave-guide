import people from '@/content/data/people-display.json';
import classes from '@/assets/classes/manifest.json';
import { personPortrait } from '@/lib/portraits';
import items from '@/assets/items/manifest.json';
import abilities from '@/assets/abilities/manifest.json';
import { Fragment } from 'react';
import { yuphasItem, yuphasItemNames, itemUrl } from '@/lib/yuphas';
import { YLink, useFirstLink } from './yuphas';
import { final25Class } from '@/lib/final25';
import { Heart, Sparkles, Coins, Fish, Gem, Beef, Gift, Sword, Package } from 'lucide-react';
const symbols={bond:Heart,renown:Sparkles,gold:Coins,fish:Fish,ore:Gem,meat:Beef,gift:Gift};
export function GameIcon({kind}:{kind:keyof typeof symbols}) {
  const Icon=symbols[kind];
  return <Icon className={`game-icon game-icon-${kind}`} size={22} aria-hidden="true"/>;
}
const skills:Record<string,string>={'검술':'sword','창술':'lance','도끼술':'axe','궁술':'bow','격투술':'brawl','지휘술':'authority','기마술':'riding','비행술':'flying','중갑술':'armor','중장술':'armor','보병술':'infantry','검':'sword','창':'lance','도끼':'axe','활':'bow','격투':'brawl','흑마술':'black-magic','백마술':'white-magic','지휘':'authority','기마':'riding','비행':'flying','중갑':'armor','보병':'infantry'};
const skillNames='검술|창술|도끼술|궁술|격투술|지휘술|기마술|비행술|중갑술|중장술|보병술|흑마술|백마술';
const rank=String.raw`\s*[SABCDE]\+?(?:\s*→\s*[SABCDE]\+?)?`;
const materials='라돈 잉어|라돈 꼬치고기|반짝반짝어|물고기|생선|꼬치고기|고기|자철광석|철광석|은광석|금광석|광석|옥강|뇌석|선물';
/** 수량: ×3, 3개, 3마리, 1자루, 단위 없는 10. 금액·장 번호·비율·날짜(6장, 2부, 50%, 3/4)와는 섞지 않는다. */
const count=String.raw`(?:\s*[×x]\s*\d+|\s*\d+(?:개|마리|자루)|\s*\d+(?![\d,.]*(?:G|%|장|부|구간|일|/)))?`;
/** 시험 증서류만 3장처럼 '장'을 수량으로 받는다. */
const sealCount=String.raw`(?:\s*\d+장|\s*[×x]\s*\d+|\s*\d+(?:개|매)|\s*\d+(?![\d,.]*(?:G|%|장|부|구간|일|/)))?`;
/** 그림이 붙는 말과 그 뒤의 값(지원 3, 명성 6, 1,000G, 검술 C, 라돈 꼬치고기 ×3)을 한 조각으로 잡는다. */
const basePattern=new RegExp(String.raw`(?:지원|유대)(?:\s*(?:Lv\.?\s*)?\d+|\s*[SABC](?![가-힣A-Za-z]))?|명성(?:\s*(?:Lv\.?\s*)?\d+)?|[\d,]+G|골드|(?:${materials})${count}|(?:${skillNames})(?:${rank})?|(?:흑마술|백마술|격투|지휘|기마|비행|중갑|보병|도끼|검|창|활)${rank}`,'g');
const portraits=people as Record<string,{portrait:string}>;
const classImages=classes.classes as Record<string,{file:string}>;
const names=[...Object.keys(portraits),...Object.keys(classImages)].sort((a,b)=>b.length-a.length);
type ItemEntry={file:string|null;kind:string;fallback?:string;aliases?:string[];bounded?:boolean};
/** 공식 물품 그림(assets/items/manifest.json). 게임은 종류·등급별 공용 그림을 쓴다. 별칭도 같은 그림으로 잡는다. */
const itemByName=new Map<string,ItemEntry>();
for(const [name,entry] of Object.entries((items as {items:Record<string,ItemEntry>}).items))for(const n of [name,...(entry.aliases||[])])if(n.length>=2&&!portraits[n]&&!classImages[n]&&!skills[n]&&!itemByName.has(n))itemByName.set(n,entry);
/** yuphastemple 이름표에만 있는 무기·마법·선물 이름(2026-11-27). 다른 낱말 속에서 잡히지 않게 한글 경계를 둔다. */
for(const n of yuphasItemNames)if(n.length>=2&&!portraits[n]&&!classImages[n]&&!skills[n]&&!itemByName.has(n))itemByName.set(n,{file:null,kind:yuphasItem(n)!.kind,fallback:yuphasItem(n)!.kind==='weapon'?'sword':yuphasItem(n)!.kind==='gift'?'gift':undefined,bounded:true});
const escape=(n:string)=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/** 두 글자 물품 이름(로카·성수·루나 등)은 다른 낱말 속에서 잡히지 않게 한글 경계를 둔다. */
const itemPattern=Array.from(itemByName.keys()).sort((a,b)=>b.length-a.length).map(n=>(n.length<=2||itemByName.get(n)!.bounded?`(?<![가-힣])${escape(n)}(?![가-힣])`:escape(n))+(itemByName.get(n)!.kind==='seal'?sealCount:count)).join('|');
/** 인물·병종 이름은 낱말 첫머리에서만 잡는다(스카이의 "카이", 프롤로그의 "로그", 콜로이오스의 "이오"를 막는다). 뒤에는 조사·"편"·"판"이 붙을 수 있다.
 * 이름 뒤에 붙으면 다른 낱말이 되는 글: 나타나다·나타내다, 검사하다·검사기, 카이론역, 로그인(2026-11-30). */
const nameStops:Record<string,string>={'나타':'[나난날났내낸냈]','검사':'하|해|했|한(?!테)|합|기','카이':'론','로그':'인'};
const namePattern='(?<![가-힣])(?:'+names.map(n=>escape(n)+(nameStops[n]?`(?!${nameStops[n]})`:'')).join('|')+')';
/** 전투 기술(마스터 보상 포함)은 글 어디에 나와도 게임 그림을 붙인다(2026-12-01 사용자 지시). 그림은 assets/abilities(Game8). */
const combatArtEn=new Set(['Sky Hunter',"War Master's Strike","Hunter's Cross",'Dropshadow Blade','Fierce Spear','Astra','Strike and Heal']);
const combatArts=new Map(Object.entries((abilities as {abilities:Record<string,{en:string;file:string|null}>}).abilities).filter(([,e])=>combatArtEn.has(e.en)&&e.file).map(([n,e])=>[n,e.file as string]));
const artPattern=Array.from(combatArts.keys()).sort((a,b)=>b.length-a.length).map(n=>`(?<![가-힣A-Za-z])${escape(n)}(?![A-Za-z])`).join('|');
const pattern=new RegExp('('+artPattern+'|'+namePattern+'|'+itemPattern+'|'+basePattern.source+')','g');
const itemNameRe=new RegExp('^('+Array.from(itemByName.keys()).sort((a,b)=>b.length-a.length).map(escape).join('|')+')(\\s*(?:[×x]\\s*)?\\d+(?:개|마리|자루|장|매)?)?$');
const fileName=(src:string)=>src.replace(/^\/+/,'').replace(/^assets\/portraits\/post-timeskip\//,'assets/portraits/');
export const portraitNames=new Map<string,string>(Object.entries(portraits).map(([name,v])=>[fileName(v.portrait),name]));
export const classNamesByFile=new Map<string,string>(Object.entries(classImages).map(([name,v])=>[fileName(v.file),name]));
/** 그림 경로·대체 글로 인물·병종 이름을 찾는다. 같은 묶음의 중복 그림을 막는 데 쓴다. */
export function imageName(src:string,alt?:string):string|undefined{const f=fileName(src);return portraitNames.get(f)||classNamesByFile.get(f)||(alt?alt.replace(/ (초상화|병종).*$/,'').trim():undefined)||undefined;}
/** 글에 나오는 인물·병종 이름(그림이 붙는 이름). */
export function namesInText(text:string):string[]{return text.split(pattern).filter(w=>w&&(portraits[w]||classImages[w]));}
/** 줄 머리에 "·"가 오지 않게 "·"를 앞 글자(사이 빈칸 하나 포함)와 묶는다. 글자는 그대로, "·" 뒤에서는 줄을 나눌 수 있다(2026-11-26 화면 다듬기 11).
 * 묶을 때는 결과 전체를 바깥 span 하나(.dot-run)로 감싼다. flex·grid 부모(.button, 목록 grid)가 글을 여러 칸으로 쪼개 칸 사이 간격이 생기지 않게(2026-11-26 검토 1). */
export function glueDots(text:string):React.ReactNode{const parts=text.split(/(\S\s?·)/);return parts.length<2?text:<span className="dot-run">{parts.map((p,i)=>i%2?<span key={i} className="dot-glue">{p}</span>:p||null)}</span>;}
const leadDot=/^\s?·/;
/** 글줄 안 요소만 묶는다. 목록(ul·ol, list=true) 바로 안이나 li 같은 덩어리 요소는 묶지 않는다: span 안에 li를 넣지 않고 grid 목록(data-face-list)의 칸을 바꾸지 않게. */
const inlineTags=new Set(['span','strong','b','em','small','a','img','button']);
/** 요소(배지·굵은 글·단추) 바로 뒤 글이 "·"(앞 빈칸 하나 포함)로 시작하면 그 요소와 "·"를 한 묶음(.dot-glue)으로 그린다. 글자는 그대로(2026-11-26 검토 3). */
export function glueLeadDots<T extends string|{tag:string}>(kids:T[],draw:(c:T,j:number)=>React.ReactNode,list=false):React.ReactNode[]{
  if(list)return kids.map(draw);
  const out:React.ReactNode[]=[];
  kids.forEach((c,j)=>{const prev=kids[j-1],m=typeof c==='string'&&prev!==undefined&&typeof prev!=='string'&&inlineTags.has(prev.tag)?c.match(leadDot):null,last=out[out.length-1];
    if(!m||typeof c!=='string'||last==null||last===false){out.push(draw(c,j));return;}
    out[out.length-1]=<span key={'dot'+j} className="dot-glue">{last}<span className="dot-lead">{m[0]}</span></span>;
    if(c.length>m[0].length)out.push(draw(c.slice(m[0].length) as T,j));});
  return out;
}
type BadgeKind='bond'|'renown'|'gold'|'material'|'gift'|'skill'|'item'|'person'|'class';
/** 배지 하나: 그림 + 이름 + 값. 글은 원문 조각 그대로(이름·공백·값). */
function Badge({kind,icon,label,rest,className}:{kind:BadgeKind;icon:React.ReactNode;label:string;rest?:string;className?:string}){
  const space=rest?.match(/^\s*/)?.[0]||'',value=rest?.slice(space.length);
  return <span className={'game-badge'+(className?' '+className:'')} data-kind={kind}>{icon}<span className="badge-label">{label}</span>{space}{value&&<b className="badge-value">{value}</b>}</span>;
}
function classify(word:string):{kind:BadgeKind;icon:keyof typeof symbols|'skill';label:string;rest:string}|null{
  // 값 모양까지 맞을 때만 배지로 한다(검토 3 H1: "창을 쓰는…" 같은 문장이 통째로 배지가 되던 문제).
  let m=word.match(/^(지원|유대)(\s*(?:Lv\.?\s*)?\d+|\s*[SABC])?$/);if(m)return {kind:'bond',icon:'bond',label:m[1],rest:m[2]||''};
  m=word.match(/^(명성)(\s*(?:Lv\.?\s*)?\d+)?$/);if(m)return {kind:'renown',icon:'renown',label:m[1],rest:m[2]||''};
  if(word==='골드'||/^[\d,]+G$/.test(word))return {kind:'gold',icon:'gold',label:word,rest:''};
  m=word.match(new RegExp(`^(${materials})(${count})$`));
  if(m){const label=m[1],icon:keyof typeof symbols=/^(라돈 잉어|라돈 꼬치고기|반짝반짝어|물고기|생선|꼬치고기)$/.test(label)?'fish':/광석$|^(옥강|뇌석)$/.test(label)?'ore':label==='고기'?'meat':'gift';return {kind:icon==='gift'?'gift':'material',icon,label,rest:m[2]};}
  m=word.match(new RegExp(`^(${skillNames})(${rank})?$`))||word.match(new RegExp(`^(격투|지휘|기마|비행|중갑|보병|도끼|검|창|활)(${rank})$`));
  if(m&&skills[m[1]])return {kind:'skill',icon:'skill',label:m[1],rest:m[2]};
  return null;
}
export function GameText({text,withSkills=false,part='1',skip}:{text:string;withSkills?:boolean;part?:string;skip?:ReadonlySet<string>}) {
  const shown=new Set<string>(),words=text.replaceAll('백마법','백마술').split(pattern),first=useFirstLink();
  const nodes=words.map((word,i)=>{
    if(!word)return null;
    if(combatArts.has(word))return <Badge key={i} kind="skill" icon={<img className="game-skill" src={'/'+combatArts.get(word)} alt="" loading="lazy" width={22} height={22}/>} label={word}/>;
    if((portraits[word]||classImages[word])&&(skip?.has(word)||shown.has(word)))return classImages[word]&&!portraits[word]?<strong key={i}>{word}</strong>:word;
    if(portraits[word]||classImages[word])shown.add(word);
    if(portraits[word])return <Badge key={i} kind="person" className="named-person" icon={<img className={final25Class(word)} src={'/'+personPortrait(portraits[word].portrait,part,word)} alt="" loading="lazy"/>} label={word}/>;
    if(classImages[word])return <Badge key={i} kind="class" className="named-class" icon={<img src={'/'+classImages[word].file} alt="" loading="lazy"/>} label={word}/>;
    const it=word.match(itemNameRe);
    if(it){const entry=itemByName.get(it[1])!,kind=/^(fish|ore|meat|material)$/.test(entry.kind)?'material':entry.kind==='gift'?'gift':entry.kind==='spell'?'skill':'item';
      const Fallback={gem:Gem,box:Package,sword:Sword,fish:Fish,ore:Gem,meat:Beef,gift:Gift,coin:Coins}[entry.fallback||'']||Package;
      const y=yuphasItem(it[1]),icon=y?.icon||(entry.file?'/'+entry.file:null);
      // 이름 규칙: 한국어 배지(누를 수 없음) + 묶음에서 처음 나올 때만 영어 단추(yuphastemple 새 탭).
      const badge=<Badge key={i} kind={kind} icon={icon?<img src={icon} alt="" loading="lazy" width={22} height={22}/>:<Fallback className="game-icon game-icon-item" size={22} aria-hidden="true"/>} label={it[1]} rest={it[2]}/>;
      return y&&first(y.slug,i)?<span key={i} className="y-pair">{badge}<YLink en={y.en} href={itemUrl(y.slug)}/></span>:badge;}
    const c=classify(word);
    if(!c)return <Fragment key={i}>{glueDots(word)}</Fragment>;
    if(c.kind==='skill')return withSkills?<Badge key={i} kind="skill" icon={<img className="game-skill" src={`/assets/skills/${skills[c.label]}.webp`} alt="" loading="lazy"/>} label={c.label} rest={c.rest}/>:<Fragment key={i}>{glueDots(word)}</Fragment>;
    return <Badge key={i} kind={c.kind} icon={<GameIcon kind={c.icon as keyof typeof symbols}/>} label={c.label} rest={c.rest}/>;
  });
  // 배지·이름 바로 뒤 글이 "·"로 시작하면 앞 조각과 "·"를 묶는다(검토 3).
  for(let i=1;i<words.length;i++){const m=words[i].match(leadDot);if(!m||nodes[i-1]==null)continue;nodes[i-1]=<span key={'dot'+i} className="dot-glue">{nodes[i-1]}<span className="dot-lead">{m[0]}</span></span>;const rest=words[i].slice(m[0].length);nodes[i]=rest?<Fragment key={i}>{glueDots(rest)}</Fragment>:null;}
  return <>{nodes}</>;
}
