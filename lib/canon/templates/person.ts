// 인물 카드·서랍 틀(docs/canon-restructure-plan.md 2절·2단계). 화면 자료(lib/canon/views.ts)가 서버에서 부르고, 브라우저는 결과 글만 받는다.
// 옛 lib/character-summary.ts characterSummary와 components/people.tsx pairs, lib/character-data.ts의 카이 전차병 바꾸기를 옮겼다.
// [U91] 틀이 새로 만드는 문장은 두괄식 단답형·명사형으로 끝난다("~한다"·"~함"·"~합니다" 없음). 손 글(루트판 참조 글)은 그대로 둔다.
// 가져오기는 순수 함수만(node가 바로 읽는다).
import { displayText } from '../../display.ts';
import { plainCharacterText } from '../hand-text.ts';

export type SkillGoal = { skill: string; target: string; kind: string; when: string; why: string };
export type Exam = { tier: string; level: string; renown: string; required: string; choice: string; unlock: string; weapons: string[] };
export type PersonData = {
  avoid: boolean; finalClasses: string[]; classes: string[]; next?: string; skills: SkillGoal[]; skillNote?: string; exams: Record<string, Exam>; steps: Record<string, string>;
  charioteer?: string; goalText?: string; reasonText?: string; noTalk?: boolean; caiAdvice?: { dip: string; part3: string; rule: string; weapon: string };
};
export type ClassInfo = { file: string; tier: string; slug?: string; weapons?: string[]; traits?: string[] };
type Obj = Record<string, unknown>;
export type SummaryInput = { name: string; baseRouteKo?: string; badge?: string; joinLabel?: string; joinPlan?: string; readiness: unknown; goal: unknown; data: PersonData; reason: string };
export type Summary = { reason: string; join: string; battle: string; goals: string[]; stop: string[]; caution: string[] };
export type DetailPair = { title: string; lines: string[] };

/** 영입만 하는 동료(누조는 선더 소드 지참품, 2026-11-14 사용자 결정). */
const RECRUIT_ONLY = new Set(['양계', '키로이카', '밴디츠', '마지데', '골라이어스', '자코네', '대도', '자스민', '센트리온', '타호니아', '누조']);
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? v as Obj : {});
/** 요약용: {$prose}는 " · "로 잇는다. */
const proseDots = (value: unknown): string => typeof value === 'string' ? value : value && typeof value === 'object' && '$prose' in value ? (value as { $prose: string[] }).$prose.join(' · ') : '';
/** 쌍용: 배열은 " · ", {$prose}는 빈칸으로 잇는다. */
function words(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(words).filter(Boolean).join(' · ');
  if (typeof value === 'object' && '$prose' in value) return (value as { $prose: string[] }).$prose.join(' ');
  return '';
}

/** 고정 문장(명사형, U91). 열쇠는 쓰이는 곳. */
export const PHRASES = {
  battleRecruitOnly: '영입만 · 전투·훈련·시험 투입 없음',
  battlePreserve1: '물품·탈것·대화 확보 우선 · 합류 직후 출격 없음',
  battleStory: '이야기 전투 우선 출격(실제 합류 뒤)',
  battleSkills: '필요 기능 준비 · 2부 교대 대비(지금 주력 유지)',
  battleExtra: '출격 칸 증가·같은 역할 교대 때 투입',
  battleEarly: '초반 역할 공백·주력 출격 불가 때 투입',
  battlePreserve2: '보존 상태 확인 · 실제 출격 결정 때만 육성 재개',
  battle2: '2부 진입 뒤 현재 병종·기능 확인 · 실제 출격 칸·필요 역할에 맞춰 투입',
  battleFinal25: '최종 25명 편성 목표 · 3부 정식 합류·필요 병종 해금 뒤 투입',
  battleReserve3: '3부 예비 · 주력 역할 공백 때만 투입',
  goalThunder: '선더 소드 지참품 확보 · 전투 육성 목표 없음',
  goalDungeon: '던전 반복 전투 상시 회복 · 전투 육성 목표 없음',
  goalRecruit: '영입·지원 대화 · 전투 육성 목표 없음',
  /** 지원 대화 쌍이 없는 사전 밖 영입만 카드([U95], Fable 검토 54 M1). */
  goalRecruitNoTalk: '영입 · 전투 육성 목표 없음',
  goalPreserve: '보존 상태 확인',
  goalNone: '정해진 목표 없음',
  goalSkillsB: '필요한 기능 B등급 준비',
  joinLater: '이번 부 실제 합류 확인(앞선 부에서 영입·준비)',
  joinUnknown: '실제 영입 조건·합류 여부 게임에서 확인',
  stopRecruitOnly: '출격·훈련·시험 투자 없음',
  stopDefault: '실제 출격 계획이 없으면 추가 육성 중단',
  cautionIo: '전용 말 보존 · 첫 반입은 비탑승',
} as const;
/** 알렉산드라 보존 주의. 기준 동료는 그 인물 사본의 본 루트(baseRoute)에서 보존한다(Fable 검토 L1: 루트 이름을 고정하지 않는다). baseRouteKo = 본 루트 이름. */
export const cautionAlexandra = (baseRouteKo?: string) => `전용 탈것 보존 · 첫 반입은 비탑승 · ${baseRouteKo ? `${baseRouteKo} 루트에서 보존하는 ` : ''}기준 동료의 상급 시험 합격 보류`;
/** 권장 합류 장 안내. */
export const joinChapter = (chapter: unknown) => `${chapter}장 영입 권장 · 실제 합류는 게임에서 확인`;
/** 영입만 카드(recruit-only-cards)의 합류 안내. */
export const joinFromTasks = (chapter: string) => `할 일 목록 ${chapter} 영입`;
/** 영입만 카드의 영입 이유. 3부 화면은 3부 대화를, 1·2부 화면은 그 루트의 1·2부 대화를 먼저(검토 11 L4). */
export function recruitOnlyReason(c: { dungeon: boolean; merge: boolean; pairs: string[]; pairs3: string[]; part: string; routeKo: string }): string {
  const later = c.pairs3.length ? `3부 지원 대화용 영입: ${c.pairs3.join(', ')}` : '';
  const talks = c.part === '3' ? (later || `1·2부 ${c.routeKo} 루트 지원 대화용 영입`) : c.pairs.length ? `이 루트 지원 대화용 영입: ${c.pairs.join(', ')}` : ['이 루트 1·2부 지원 대화 없음', later].filter(Boolean).join(' · ');
  return [c.dungeon && '던전 반복 전투의 매 전투 상시 회복용 영입', talks, c.merge && '3부 능력 융합 후보'].filter(Boolean).join(' · ');
}

/** 인물 카드 요약 표(영입 이유·합류·출격·목표·멈출 때·보존 주의). */
export function personSummary(p: SummaryInput, part: string): Summary {
  const ready = obj(p.readiness), goal = obj(p.goal), d = p.data;
  const lane = String(ready.investmentLane || ''), starts = ready.starts as Obj | undefined, stops = ready.stops as Obj | undefined;
  const preserve = lane === '보존·수집', blocked = RECRUIT_ONLY.has(p.name) || !!d.avoid, chapter = ready.joinTargetChapter;
  let battle: string;
  if (blocked) battle = PHRASES.battleRecruitOnly;
  else if (part === '1') battle = preserve ? PHRASES.battlePreserve1 : lane === '이야기 주력' ? PHRASES.battleStory : lane === '기능 준비·2부 교대' ? PHRASES.battleSkills : lane === '추가 칸·역할 교대' ? PHRASES.battleExtra : PHRASES.battleEarly;
  else if (part === '2') battle = preserve ? PHRASES.battlePreserve2 : PHRASES.battle2;
  else battle = ready.final25 ? PHRASES.battleFinal25 : PHRASES.battleReserve3;
  const target = p.name === '누조' ? PHRASES.goalThunder : p.badge?.includes('던전') ? PHRASES.goalDungeon : blocked ? (d.noTalk ? PHRASES.goalRecruitNoTalk : PHRASES.goalRecruit) : d.goalText ? d.goalText
    : part === '1' && preserve ? String(ready.floorLabel || PHRASES.goalPreserve) : proseDots(goal.text) || proseDots(ready.floorLabel) || PHRASES.goalNone;
  const main = d.skills.find((s) => s.kind === '주력');
  const goals = plainCharacterText(target.replace('필요한 B 준비', typeof ready.part1Skills === 'string' ? ready.part1Skills + ' 준비' : PHRASES.goalSkillsB)).split(' · ').filter(Boolean)
    .map((line) => line.replace(/주력 무기 ([SABCDE])/, (m, rank) => (main ? `${main.skill} ${rank}` : m)));
  return {
    reason: d.reasonText || p.reason,
    join: part !== '1' ? PHRASES.joinLater : p.joinLabel ? p.joinLabel : p.joinPlan ? p.joinPlan : chapter ? joinChapter(chapter) : PHRASES.joinUnknown,
    battle, goals,
    stop: blocked ? [PHRASES.stopRecruitOnly] : plainCharacterText(proseDots(stops?.[part]) || PHRASES.stopDefault).split(' · ').filter(Boolean),
    caution: p.name === '알렉산드라' ? [cautionAlexandra(p.baseRouteKo)] : p.name === '이오' ? [PHRASES.cautionIo] : [],
  };
}

/** 시험 조건 한 줄: "중급직 · 권장 Lv20 · 명성 4 · 필수 기마술 D · 선택 검술 C / 창술 C". */
export function examLine(e?: Exam): string {
  return e ? [e.tier, /^\d/.test(e.level) ? `권장 Lv${e.level}` : '', /^\d/.test(e.renown) ? `명성 ${e.renown}` : '', e.required && `필수 ${e.required}`, e.choice && `선택 ${e.choice}`].filter(Boolean).join(' · ') : '';
}
const norm = (text: string) => text.replace(/[\s·.,]/g, '');
export type DetailInput = { data: PersonData; readiness: unknown; goal: unknown; gates: unknown; recruitment: unknown };
/** 서랍의 "시험 조건·시기별 계획" 쌍. 앞 쌍이나 요약 표와 같은 설명은 버린다(시험·기능 쌍은 남긴다). */
export function personDetail(person: DetailInput, part: string, summaryText: string[], classes: Record<string, ClassInfo>): DetailPair[] {
  const d = person.data, ready = obj(person.readiness), goal = obj(person.goal);
  const list: { title: string; lines: string[]; keep?: boolean }[] = [];
  const add = (title: string, ...lines: (string | undefined)[]) => { const kept = lines.map((l) => (l ? displayText(plainCharacterText(l)).trim() : '')).filter(Boolean); if (kept.length) list.push({ title, lines: kept, keep: title.endsWith(' 시험') }); };
  /** 묶은 쌍 안의 줄 이름표("가입 병종: …"). 중복 비교는 이름표를 뺀 글로 한다. */
  const lab = (label: string, text: string) => (text.trim() ? `${label}: ${text.trim()}` : undefined);
  if (!d.avoid) {
    // 최종 병종 시험은 3부 카드에만 둔다(검토 L7: 쌍 수 줄이기).
    for (const c of [...new Set([...d.classes, ...(part === '3' ? d.finalClasses : [])])]) {
      const e = d.exams[c]; if (!e) continue;
      const weapons = e.weapons.length ? e.weapons : classes[c]?.weapons || [], unlock = e.unlock.replace(/^[\s·]+/, '');
      add(`${c} 시험`, examLine(e), weapons.length ? `무기 ${weapons.join(' · ')}` : undefined, unlock ? `해금 ${unlock}` : undefined, d.steps[c]);
    }
    // 기능 쌍은 설명이 같아도 지우지 않는다(검토 4 M3).
    for (const s of d.skills) { const line = displayText(plainCharacterText([s.when, s.why].filter(Boolean).join('. '))).trim(); if (line) list.push({ title: `${s.skill} ${s.target} · ${s.kind}`, lines: [line], keep: true }); }
    add('기능 메모', d.skillNote);
    // 전차병 안내는 쌍 하나로 묶는다(검토 3 M3).
    if (d.caiAdvice) add('전차병 육성', d.charioteer, part !== '3' ? `마스터 기술용으로 잠깐 바꿀 병종: ${d.caiAdvice.dip}` : undefined, `3부 병종 바꾸는 때: ${d.caiAdvice.rule} ${d.caiAdvice.part3}`, `무기 등급: ${d.caiAdvice.weapon}`);
    else add('전차병으로 키우는 이유', d.charioteer);
    // 전차병은 목표 줄이 시험 조건을 이미 보여 준다. 옛 중급·상급 준비 마감은 쓰지 않는다.
    if (part === '1' && !d.charioteer) add('준비 마감', [ready.middleClass, ready.middleExam, ready.middleBy].map(words).filter(Boolean).join(' · '), [ready.part1Skills, ready.skillsBy].map(words).filter(Boolean).join(' · '));
    // 카이 루트 전차병은 3부에서도 전차병으로 레벨업한다(전차병 육성 쌍).
    if (!d.charioteer && !d.caiAdvice) add('레벨업·실전 병종', [words(ready.growthClass) + (ready.battleClass && ready.battleClass !== ready.growthClass ? ` / ${words(ready.battleClass)}` : ''), words(ready.swapReason)].filter(Boolean).join(' · '));
    // 육성 시작·육성판은 쌍 하나로. 육성판 글은 원문 그대로 둔다.
    { const start = words(obj(ready.starts)[part]), board = [ready.kind, ready.merge, goal.fusion].map(words).filter(Boolean).join(' · ');
      const lines = [start && lab('시작', plainCharacterText(start)), board && lab('육성판', board)].filter((l): l is string => !!l); if (lines.length) list.push({ title: '육성', lines }); }
  }
  // 영입 조건·가입 병종·합류 순서는 쌍 하나로.
  add('영입·합류', ...((Array.isArray(person.gates) ? person.gates : []) as Obj[]).map((g) => lab('영입 조건', words(g.localCondition))), lab('가입 병종', words(obj(person.recruitment).init)), lab('합류 순서', words(ready.joinSteps)));
  if (part === '1' && !d.avoid && !d.charioteer) add('경로 안내', words(goal.pathNotes));
  const seen = new Set(summaryText.map(norm));
  return list.map((p) => ({ title: p.title, lines: p.lines.filter((l) => { const k = norm(l.replace(/^[^:]{1,12}: /, '')); if (seen.has(k) && !p.keep) return false; seen.add(k); return true; }) })).filter((p) => p.lines.length);
}

// 카이 루트 전차병(2026-11-14 사용자 결정: 마법·회복 담당을 뺀 전원 전차병, 옛 상급 병종 준비는 버린다).
const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
const rankOf = (t: string) => RANKS.indexOf(t.replace(/.*→\s*/, '').trim()[0]);
/** 3부 최종 병종 시험 전(전차병 인물의 다른 기능 기한). */
export const LATER = '3부 최종 병종 시험 전';
/** 1·2부 기능 목표를 전차병 육성에 맞춘다. 1부: 전차병 시험 기능은 시험 조건으로(주력은 등급 유지), 나머지 주력·함께 준비는 3부 최종 병종용.
 *  2부: 이미 전차병이므로 시험 기능을 더하지 않고, 선택이 아닌 기능은 모두 3부 최종 병종용. examFor는 병종 한국어 이름 → 시험 조건. */
export function charioteerSkills(skills: SkillGoal[], part: string, examSkills: SkillGoal[], pathClasses: string[], examFor: (ko: string) => Exam | undefined): SkillGoal[] {
  // 그 부 경로의 병종 시험이 기능을 요구하면 그 조건을 먼저 적는다(검토 4 M1). 여러 병종이면 가장 높은 등급.
  const pathNeed = (skill: string) => pathClasses.map((c) => { const e = examFor(c), m = e && `${e.required} ${e.choice}`.match(new RegExp(`${skill}\\s*([SABCDE])`)); return m ? { c, r: m[1] } : undefined; })
    .filter((x): x is { c: string; r: string } => !!x).sort((a, b) => rankOf(b.r) - rankOf(a.r)).map((x) => `${x.c} 시험 전 ${x.r}`)[0];
  const out = skills.map((s) => {
    const k = part === '1' ? examSkills.find((x) => x.skill === s.skill) : undefined;
    if (k) {
      if (s.kind !== '주력') return k;
      // 주력이 시험 조건보다 높으면 시험 전 등급과 그 뒤 등급을 나눈다(검토 4 L2).
      const higher = rankOf(s.target) > rankOf(k.target);
      return { ...s, target: higher ? s.target : k.target, when: higher ? `${k.when} ${k.target} · 그 뒤 ${s.target}` : k.when, why: k.why };
    }
    if (s.kind === '선택') return s;
    const need = part === '1' ? pathNeed(s.skill) : undefined;
    return { ...s, when: need ? `${need} · ${s.target}는 ${LATER}` : LATER, why: '' };
  });
  if (part === '1') out.push(...examSkills.filter((k) => !out.some((s) => s.skill === k.skill)));
  return out;
}
/** 전차병 시험 목표 글(1부): "전차병 · 권장 Lv20 · 명성 4 · 기마술 D · 궁술 C". */
export function charioteerGoal(e: Exam): string { return ['전차병', `권장 Lv${e.level}`, `명성 ${e.renown}`, e.required.replace(', ', ' · ')].join(' · '); }
/** 2부 전차병 목표: "… 기준판에 레벨업 배분"(성장 병종으로 바꾸라는 손 글)을 "전차병으로 레벨업"으로. 다른 말은 그대로. */
export function charioteerPart2Goal(text?: string): string | undefined { return text && /기준판에 레벨업 배분/.test(text) ? text.replace(/^.*?기준판에 레벨업 배분/, '전차병으로 레벨업') : undefined; }
/** "아처 · 호조, 포레스트 나이트 · 활 추격 +3"처럼 병종이 여럿이면 병종마다 바로 뒤에 시험 조건을 붙인다(검토 4 재확인). */
export function dipWithExams(dip: string, examFor: (ko: string) => Exam | undefined): string { return dip.split(', ').map((p) => { const e = examLine(examFor(p.split(' · ')[0])); return e ? `${p} (시험: ${e})` : p; }).join(', '); }
