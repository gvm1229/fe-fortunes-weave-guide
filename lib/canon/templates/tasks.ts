// 할 일 틀(docs/canon-restructure-plan.md 5단계 계획 '틀', 2026-12-04 공통 기반): 묶음 하나에 함수 하나. "틀 이름 + 인자 + 정본" → 묶음 제목과 줄(줄마다 고정 이름표).
// 장 파일의 틀 묶음은 줄마다 {id, line}을 적고, 검사는 틀이 낸 이름표 집합과 적힌 이름표 집합이 같은지 본다(Fable 계획 검토 1: id를 줄 순서에 묶지 않음).
// 틀에 맞지 않는 줄은 같은 묶음에 손 글 {id, cat, text}로 둔다(섞인 묶음). 틀은 주의 글을 내지 않는다(Fable 계획 검토 4).
// 틀 함수는 그 틀을 처음 쓰는 스테이지에서 더한다(결과는 옛 트리 대조로만 확인되므로). 틀 문장은 [U91] 두괄식 명사형.
// 가져오기 없는 순수 함수(타입만).
import type { Canon } from '../schema';

export type TaskLine = { line: string; cat: string; text: string };
export type TaskTemplate = {
  /** 이 틀이 낼 수 있는 이름표 전부(검사·[U91] 갈래 시험용). */
  lines: readonly string[];
  /** 인자 → 묶음 제목(참조 글, 없으면 장 파일 title)과 줄들. route는 스테이지의 루트(루트판을 읽는 틀). */
  make: (args: Record<string, unknown>, canon: Canon, route: string) => { title?: string; lines: TaskLine[] };
  /** 모든 갈래를 도는 인자 목록([U91] 검사가 루트마다 전부 돌린다, Fable 검토 44 L9). 갈래에 route가 있으면 그 루트에서만 돈다(루트판 인물을 읽는 틀, Fable 검토 51-2 L2). */
  branches: Record<string, unknown>[];
};
/** 2부 군행동(스테이지 1, 2026-12-04): 인자 chapter(1~6). 상급 증서 배분 순서는 루트판 roster.armyExamQueue(1~4장). 5·6장은 군행동 시설이 없어 줄이 없다.
 *  growth = 1·4장 자격 확인 · action = 군행동 고르기(1장은 기본 평준화, 2~4장은 미달에 맞춤) · exams = 상급 증서 배분. 그 밖의 줄(객원·영입 전투)은 손 글. 묶음 제목은 장 파일 title(손 글). */
const army: TaskTemplate = {
  lines: ['growth', 'action', 'exams'],
  branches: [1, 2, 3, 4, 5, 6].map((chapter) => ({ chapter })),
  make: (args, canon, route) => {
    const chapter = Number(args.chapter), queue = (canon.builds as Record<string, { roster: { armyExamQueue?: string[] } }>)[route]?.roster.armyExamQueue || [];
    if (!Number.isInteger(chapter) || chapter < 1 || chapter > 6) throw new Error(`군행동 틀: 장 값 오류(${String(args.chapter)})`);
    if (chapter > 4) return { lines: [] };
    if (!queue.length) throw new Error(`군행동 틀: 루트판 ${route} 상급 증서 순서(roster.armyExamQueue) 없음`);
    const lines: TaskLine[] = [];
    if (chapter === 1 || chapter === 4) lines.push({ line: 'growth', cat: '준비', text: '레벨을 올리기 전 현재 자격 확인 · {n:Lv20~34}는 목표 중급, 이미 {lv:35} 이상·필수 기능 완료면 상급 시험부터 · {class:charioteer} 성장판은 친밀도 5 탈것 탑승' });
    lines.push({ line: 'action', cat: '준비', text: chapter === 1
      ? '기본 선택: 레벨 평준화 · 상승 예정 레벨을 확인하고 실행 · 상승 대상이 없으면 전군 기술 훈련 · 결과가 35 미만이어도 상급 합격으로 기록하지 않음'
      : '실제 예약 본대가 {lv:35} 미만이고 상승 이득이 있으면 평준화 · \n그렇지 않고 필요한 가호 미달이면 봉사 · \n나머지는 전군 기술 훈련 · \n목표 달성자는 반복 제외 · \n무작위 기능 강화로 목표 등급 달성 보장 없음' });
    lines.push({ line: 'exams', cat: '준비', text: `{lv:35} 이상·필수 기능·시험 100%인 실제 투입 후보의 미합격 자격에 상급 증서 최대 5장 배분 · \n${queue.map((id) => `{c:${id}}`).join('→')} · \n이미 합격/조건 미달이면 다음 후보 · \n인원 채우기용 시험 없음` });
    return { lines };
  },
};
// ── 1부 틀(스테이지 6 cai-plan, 2026-12-07). 옛 손 글과 참조·숫자 묶음이 같은 줄만 틀로 옮겼다([U91] 명사형, 뜻·숫자 그대로). 묶음 제목·주의 글은 장 파일 손 글.
const str = (v: unknown, what: string) => { if (typeof v !== 'string' || !v) throw new Error(`틀 인자 오류: ${what}(${String(v)})`); return v; };
const int = (v: unknown, what: string) => { if (!Number.isInteger(v)) throw new Error(`틀 인자 오류: ${what}(${String(v)})`); return v as number; };
/** 숫자 뒤 목적격 조사: 끝자리를 우리말로 읽어 받침이 없으면(2·4·5·9) '를', 있으면 '을'(Fable 검토 51 L7: Lv5를·Lv20을·Lv35를). */
const objParticle = (n: number) => ([2, 4, 5, 9].includes(n % 10) ? '를' : '을');
/** 레벨 설정(xp-review): 인자 level(권장 레벨)·renown(명성). 같은 장 '전직 준비 점검'의 '다음 시험' 권장 값과 같아야 한다(canon-chapters-check, Fable 검토 51 M2). 줄 setting 하나. */
const xpReview: TaskTemplate = {
  lines: ['setting'],
  branches: [{ level: 5, renown: 1 }, { level: 20, renown: 4 }, { level: 35, renown: 8 }],
  make: (args) => { const lv = int(args.level, 'level'); return { lines: [{ line: 'setting', cat: '레벨 도달 시', text: `주력이 권장 {lv:${lv}}${objParticle(lv)} 넘기기 전, {renown:${int(args.renown, 'renown')}}·기능·해금이 모자라 이 시점의 목표 성장 병과로 전직하지 못했다면 보유한 인물 경험치 축복 끄기(OFF). 전직 후에는 원래 쓰던 보너스(ON) 복구, 이미 목표 병과인 주력은 ON 상태만 확인` }] }; },
};
/** 준비도(ready): 인자 who(인물 id)와 deadline(참이면 중급 마감 줄). 값은 루트판(content/canon/builds/<루트>.json) 그 인물 1부 칸에서 읽는다(Fable 검토 51 M2):
 *  start = 합류 뒤 육성 시작(역할 글 = parts.1.lane, heal이면 분류 '회복 준비'), deadline = 중급 자격 마감(장 = parts.1.middleBy의 'N장', 병종 = 1부 경로의 첫 중급직, 레벨 = 중급 기준 Lv20).
 *  루트판에 그 인물이 없으면 던진다. 그 밖의 꼴(기능 준비 등)은 손 글. */
type ReadyPart = { lane?: string; middleBy?: string; path: string[] };
const MIDDLE_LEVEL = 20;
const ready: TaskTemplate = {
  lines: ['start', 'deadline'],
  // 루트마다 그 루트판에 있는 인물로 시작·마감 줄을 모두 돈다(루트 4개가 실제 줄을 냄)
  branches: [...(['theodora', 'leda', 'dietrich', 'cai'] as const).flatMap((route) => [{ route, who: route }, { route, who: route, deadline: true }]), { route: 'cai', who: 'ninae', heal: true }],
  make: (args, canon, route) => {
    const who = str(args.who, 'who'), part = (canon.builds as Record<string, { records: { character: string; parts?: Record<string, ReadyPart | undefined> }[] }>)[route]?.records.find((r) => r.character === who)?.parts?.['1'];
    if (!part) throw new Error(`준비도 틀: 루트판 ${route}에 ${who} 1부 칸 없음`);
    if (!args.deadline) return { lines: [{ line: 'start', cat: args.heal ? '회복 준비' : '육성 시작', text: `${str(part.lane, `${route} ${who} parts.1.lane`)} · \n실제 합류 뒤 역할 수행 가능 여부 확인 · \n이야기 전투 주력 강제 교체 없음 · \n시험 레벨에 가까운데 필수 기능만 부족하면 던전 별도 편성 · \n실제 시험 전 현재 자격·합격률 확인` }] };
    const chapter = Number(str(part.middleBy, `${route} ${who} parts.1.middleBy`).match(/(\d+)장/)?.[1]), cls = part.path.find((id) => canon.classes.classes.find((c) => c.id === id)?.local?.tier === '중급직');
    if (!chapter || !cls) throw new Error(`준비도 틀: 루트판 ${route} ${who} 1부 중급 마감 장·중급 병종 없음`);
    const lv = `{lv:${MIDDLE_LEVEL}}`;
    return { lines: [{ line: 'deadline', cat: '준비', text: `${chapter}장 종료 전까지 {c:${who}}의 ${lv}·{class:${cls}} 확인 · 이미 중급 이상·${lv}이면 이 단계 추가 육성 생략 · 늦은 합류의 이미 지난 레벨은 되돌리지 않음` }] };
  },
};
/** 달력(calendar): 자유행동 시작 때 달력 확인. 인자 없음. 줄 open. */
const calendar: TaskTemplate = {
  lines: ['open'],
  branches: [{}],
  make: () => ({ lines: [{ line: 'open', cat: '자유행동 시작 확인', text: '자유행동이 열리면 이 루트 달력의 관전·공휴일·행사·생일·아직 안 본 선택 장면 확인. \n날짜별 귀환·참가 체크를 먼저 보고 원정 시간 정하기. \n실제 달력과 자료의 날짜·시간이 다르면 현재 표시 우선' }] }),
};
/** 시험 직전 던전(exam-dungeon): 인자 없음. 줄 check·dungeon. */
const examDungeon: TaskTemplate = {
  lines: ['check', 'dungeon'],
  branches: [{}],
  make: () => ({ lines: [
    { line: 'check', cat: '시험 조건', text: '목표 병과의 시험 화면 확인. 해당 인물이 시험 권장 레벨에 가까우면서 필수 기능 등급이 부족할 때만 던전 반복 준비' },
    { line: 'dungeon', cat: '조건부 던전', text: '조건을 충족한 인물만 던전에서 쓸 수 있는 부족한 기능 올리기. 필요한 등급에 닿으면 귀환해 시험 확인' },
  ] }),
};
/** 공휴일·행사일(holiday): 인자 date(월/일). 줄 return·attend. */
const holiday: TaskTemplate = {
  lines: ['return', 'attend'],
  branches: [{ date: '3/17' }],
  make: (args) => { const d = `{date:${str(args.date, 'date')}}`; return { lines: [
    { line: 'return', cat: '행사일 귀환·위치 확인', text: `${d} 달력에서 실제 참가할 수 있는 행사·알현·대화 표시와 장소 먼저 확인. \n제도 방문이 필요한 참가 표시가 있으면 정해진 시각 전에 귀환, 이미 제도에 있으면 추가 왕복 없음. \n공휴일 표시만 있고 참가할 내용이 없으면 귀환 불필요로 확인` },
    { line: 'attend', cat: '당일 행사 표시 확인', text: `${d}에 실제 열린 행사·알현·대화가 있으면 참가 후 체크. \n전용 행사가 없으면 달력의 공휴일 확인으로 마침, 존재하지 않는 퀘스트·보상·참가비는 만들어 기록하지 않음` },
  ] }; },
};
/** 관전(watch): 인자 date, time(시각 글, 없으면 '관전 접수 시각'). 줄 return 하나(관전 참가 줄은 관련 기능 글이 묶음마다 달라 손 글). */
const watch: TaskTemplate = {
  lines: ['return'],
  branches: [{ date: '3/21', time: '12:00' }, { date: '10/4' }],
  make: (args) => ({ lines: [{ line: 'return', cat: '관전 전 귀환', text: `{date:${str(args.date, 'date')}} ${args.time === undefined ? '관전 접수 시각' : str(args.time, 'time')} 전에 다그시온으로 귀환. 가능하면 전날 귀환, 이미 제도에 있으면 관전까지 머물기. 다른 루트의 날짜는 그대로 쓰지 않음` }] }),
};
/** 주간 봉사·훈련(service): 인자 weeks = [{date?, reset}](reset 0 = 첫 주 미사용분, N = N번째 일요일 리셋 뒤, date 없음 = 실제 달력 추가 주차),
 *  first·rest = 봉사 신 순서([신, 수, 'bare'?], 첫 주는 first 전체, 그 뒤는 남은 rest). 줄 temple-K(봉사)·training-K(훈련, date 있는 주만), K = weeks 자리.
 *  주의 꼴은 한 번만 고른다(kind: extra·first·rest, 갈래 조건 2개) — 꼴마다 봉사 글과 훈련 줄 유무는 WEEK 표(Fable 검토 51 L2). */
type God = [string, number, 'bare'?];
const chain = (v: unknown, what: string) => { if (!Array.isArray(v) || !v.length) throw new Error(`틀 인자 오류: ${what}`); return (v as God[]).map(([g, n, bare]) => `{god:${g}:${n}${bare ? '|bare' : ''}}`).join(' → '); };
const SKIP = '이미 이번 주 봉사했거나 이야기 진행으로 해당 리셋까지 가지 않았으면 이 줄은 생략. \n모두 3이면 추가 봉사 없음. \n';
const restText = (reset: number, args: Record<string, unknown>) => `${reset}번째 일요일 리셋 뒤에 이번 주 1회만 봉사. \n남은 ${chain(args.rest, 'rest')}이 기본 목표, 앞 목표가 미달이면 그 신부터. \n${SKIP}`;
const WEEK: Record<'extra' | 'first' | 'rest', { temple: (d: string, reset: number, args: Record<string, unknown>) => string; training: boolean }> = {
  extra: { training: false, temple: (d, reset, args) => `실제 달력의 추가 주차가 있을 때만: ${restText(reset, args)}해당 주차가 없으면 넘김으로 확인, 실제 봉사 횟수에 더하지 않음` },
  first: { training: true, temple: (d, reset, args) => `자료상 ${d} 주차: 첫 주의 미사용분에 이번 주 1회만 봉사. \n${chain(args.first, 'first')} 중 첫 미달 목표 선택. \n${SKIP}현재 게임의 해당 주차·미사용 여부 우선` },
  rest: { training: true, temple: (d, reset, args) => `자료상 ${d} 주차: ${restText(reset, args)}현재 게임의 해당 주차·미사용 여부 우선` },
};
/** 주간 훈련 줄(service·service-sunday 공통). */
const trainingLine = (k: number, d: string): TaskLine => ({ line: `training-${k}`, cat: '주간 훈련', text: `${d} 주간 갱신 뒤 · \n아래 5종 중 이번 주 메뉴에 열린 훈련에서 목표 미달인 종류만 선택 · \n현재 영입·의욕·기능 등급 확인 후 실행 · \n이미 목표 이상인 종류는 생략` });
const service: TaskTemplate = {
  lines: Array.from({ length: 8 }, (_, k) => [`temple-${k}`, `training-${k}`]).flat(),
  branches: [{ weeks: [{ date: '3/15', reset: 0 }, { date: '3/18', reset: 1 }, { reset: 7 }], first: [['크레르', 1], ['칼라', 3], ['크레르', 3, 'bare']], rest: [['마스', 3], ['스미르노스', 3]] }],
  make: (args) => {
    // 인자 값 검사(갈래 조건으로 세지 않음, 계획 문서 스테이지 6 결과)
    if (!Array.isArray(args.weeks) || !args.weeks.length || args.weeks.length > 8) throw new Error('주간 봉사 틀: weeks 오류(1~8주 배열)');
    const weeks = args.weeks as { date?: string; reset: number }[];
    const temples: TaskLine[] = [], trainings: TaskLine[] = [];
    weeks.forEach((w, k) => {
      const reset = int(w.reset, 'reset'), d = `{date:${w.date}}`, kind = w.date === undefined ? 'extra' : reset === 0 ? 'first' : 'rest';
      temples.push({ line: `temple-${k}`, cat: '주간 봉사', text: WEEK[kind].temple(d, reset, args) });
      if (WEEK[kind].training) trainings.push(trainingLine(k, d));
    });
    return { lines: [...temples, ...trainings] };
  },
};
/** 주간 봉사·훈련 일요일 갱신 꼴(service-sunday, 스테이지 7 leda-plan): 인자 opening(참이면 장 첫날 봉사 확인 줄), temples = 일요일 갱신 날짜 목록, trainings = 훈련 줄 날짜 목록(temples 안, 같은 순서),
 *  gods = 봉사 신 순서([신, 수, 'bare'?]). 줄 opening · temple-K(K = temples 자리) · training-K(K = trainings 자리).
 *  pass(스테이지 8 theodora-plan): 거짓이면 봉사 줄 끝의 '자유행동 없으면 넘김' 문장을 내지 않는다(세오도라 1부 봉사 줄 꼴, 셋째 봉사 틀 대신 인자를 넓힘). 없으면 그 문장을 냄(레다 1부).
 *  left(스테이지 9 dietrich-plan): 참이면 봉사 신 순서 앞에 '남은 '(디트리히 1부 봉사 줄 꼴, 넷째 봉사 틀 대신 인자를 넓힘).
 *  갈래 조건은 opening·pass·left 셋(인자 값 검사로 던지는 것은 세지 않음). */
const serviceSunday: TaskTemplate = {
  lines: ['opening', ...Array.from({ length: 8 }, (_, k) => [`temple-${k}`, `training-${k}`]).flat()],
  branches: [{ opening: true, temples: ['3/25', '4/1'], trainings: [], gods: [['크레르', 3], ['주라', 3], ['마스', 3]] }, { opening: false, temples: ['4/29', '5/6'], trainings: ['4/29', '5/6'], gods: [['크레르', 3], ['주라', 3], ['마스', 3]] }, { opening: true, temples: ['3/4'], trainings: [], gods: [['크레르', 1], ['칼라', 3], ['크레르', 3]], pass: false }, { opening: true, temples: ['4/1'], trainings: [], gods: [['마스', 3], ['스미르노스', 3]], left: true }],
  make: (args) => {
    const dates = (v: unknown, what: string) => { if (!Array.isArray(v) || v.length > 8) throw new Error(`주간 봉사(일요일) 틀: ${what} 오류(0~8개 배열)`); return v.map((d) => str(d, what)); };
    const temples = dates(args.temples, 'temples'), trainings = dates(args.trainings, 'trainings');
    if (typeof args.opening !== 'boolean') throw new Error('주간 봉사(일요일) 틀: opening 오류(참·거짓)');
    if (args.pass !== undefined && args.pass !== false) throw new Error('주간 봉사(일요일) 틀: pass는 없거나 거짓(없으면 넘김 문장을 냄)');
    if (args.pass === false && !temples.length) throw new Error('주간 봉사(일요일) 틀: 봉사 줄이 없으면 pass 없음');
    if (args.left !== undefined && (args.left !== true || !temples.length)) throw new Error('주간 봉사(일요일) 틀: left는 없거나 참(봉사 줄이 있을 때만)');
    if (!temples.length && !args.opening) throw new Error('주간 봉사(일요일) 틀: 줄 없음');
    // 봉사 줄이 없는 묶음(장 첫날 확인만)은 gods를 적지 않는다. 있으면 봉사 줄마다 chain이 검사한다.
    if (!temples.length && args.gods !== undefined) throw new Error('주간 봉사(일요일) 틀: 봉사 줄이 없으면 gods 없음');
    if (new Set(temples).size !== temples.length || trainings.some((d, k) => !temples.includes(d) || (k > 0 && temples.indexOf(d) <= temples.indexOf(trainings[k - 1])))) throw new Error('주간 봉사(일요일) 틀: temples는 겹치지 않는 날짜, trainings는 temples 안 날짜·같은 순서');
    const lines: TaskLine[] = [];
    if (args.opening) lines.push({ line: 'opening', cat: '첫 주 확인', text: '이 장 첫날 이번 주 봉사 여부 확인. 아직 안 했으면 현재 목표 신의 길일 또는 일요일에 1회 사용. 장이 바뀌어도 일요일 전에는 새 횟수 아님' });
    temples.forEach((d, k) => lines.push({ line: `temple-${k}`, cat: '주간 봉사', text: `{date:${d}} 일요일 갱신 후 신전 접수에서 이번 주 1회 봉사. \n${args.left ? '남은 ' : ''}${chain(args.gods, 'gods')} 중 첫 미달 목표 선택. \n앞 루트 목표가 밀렸다면 전체 우선순위의 첫 미달부터. \n별표 인물 2명·의욕 1씩 확인${args.pass === false ? '' : '. \n이야기 진행으로 이날 자유행동이 없으면 이 줄을 넘김으로 확인, 봉사 실행 횟수에 더하지 않음'}` }));
    trainings.forEach((d, k) => lines.push(trainingLine(k, `{date:${d}}`)));
    return { lines };
  },
};
/** 틀 등록부. 이름 → 틀. */
export const TASK_TEMPLATES: Record<string, TaskTemplate> = { army, 'xp-review': xpReview, ready, calendar, 'exam-dungeon': examDungeon, holiday, watch, service, 'service-sunday': serviceSunday };

/** 묶음의 할 일 줄을 푼다: 이름표 줄은 틀 결과에서, 손 글 줄은 그대로. 순서는 장 파일 actions 순서. */
export function groupLines(g: { id: string; gen?: string; args?: Record<string, unknown>; actions: { id: string; inheritLegacy: boolean; cat?: string; text?: string; line?: string; plain?: boolean }[] }, canon: Canon, route: string) {
  const made = g.gen ? TASK_TEMPLATES[g.gen] : undefined;
  if (g.gen && !made) throw new Error(`${g.id}: 없는 틀 ${g.gen}`);
  const out = made ? made.make(g.args || {}, canon, route) : undefined;
  const byLine = new Map((out?.lines || []).map((l) => [l.line, l]));
  const lines = g.actions.map((a) => {
    if (a.line === undefined) return { id: a.id, cat: a.cat as string, text: a.text as string, inheritLegacy: a.inheritLegacy, plain: a.plain };
    const l = byLine.get(a.line);
    if (!l) throw new Error(`${g.id}: 틀 ${g.gen}의 이름표 ${a.line} 없음(${a.id})`);
    return { id: a.id, cat: l.cat, text: l.text, inheritLegacy: a.inheritLegacy };
  });
  return { title: out?.title, lines, labels: [...byLine.keys()] };
}
