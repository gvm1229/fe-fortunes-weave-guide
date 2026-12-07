// 정본 사전의 모양(zod)과 타입(docs/canon-restructure-plan.md 1절). 검사(scripts/canon-check.mjs)와 화면 코드가 같은 한 벌을 쓴다.
// node가 이 파일을 바로 읽으므로 @/ 경로 별칭·server-only·지워지지 않는 TS 문법(enum 등)을 쓰지 않는다.
import { z } from 'zod';
import { TASK_TEMPLATES } from './templates/tasks.ts';

/** 한국어 이름 등급(yuphas-names 규칙): game = 게임 화면 확인, wiki = 도감 확정, wiki-temp = 도감 임시 표기, unverified = 미확인(P09), local = 우리 공략 용어(등급 기록 없음). */
export const KoStatus = z.enum(['game', 'wiki', 'wiki-temp', 'unverified', 'local']);
const Candidate = z.object({ en: z.string(), slug: z.string(), status: z.number() }).strict();
/** 이름의 근거(도감 주소·도감 표기·메모·같은 것으로 보이는 후보). */
const NameSource = z.object({ koSource: z.string(), enSource: z.string(), wikiKo: z.string(), enOurs: z.string(), note: z.string(), candidate: Candidate }).partial().strict();
const id = z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/);
const asset = z.string().regex(/^assets\/[\w./-]+\.(?:webp|png|jpg|svg)$/);
const sitePath = z.string().regex(/^\/yuphas\/[\w./-]+\.(?:webp|png)$/);

export const Skill = z.object({
  id, ko: z.string(), en: z.string(), koStatus: KoStatus, short: z.string().optional(), aliases: z.array(z.string()).optional(), icon: asset,
  game8: z.object({ slug: z.string(), ja: z.string(), url: z.string() }).strict(),
  yuphasIcons: z.object({ plain: sitePath, boon: sitePath, bane: sitePath, flat: sitePath.optional() }).strict(),
}).strict();
export const SkillsFile = z.object({ note: z.string(), skills: z.array(Skill) }).strict();

const Ability = z.object({ name: z.string(), effect: z.string(), originalName: z.string(), originalEffect: z.string(), kind: z.string().optional() }).strict();
export const Pick = z.object({
  license: z.string(), level: z.number().nullable(), renown: z.number().nullable(), part3: z.boolean(), column: z.string(), gender: z.string().optional(),
  mounted: z.boolean(), moves: z.array(z.string()), weapons: z.array(z.string()),
}).strict();
export const LocalClass = z.object({
  /** 우리 자료의 slug: 병종 문서 notes/classes/<slug>.md, 그림 assets/classes/<slug>.webp. 대개 id와 같다. */
  slug: z.string(), ja: z.string(), tier: z.string(), image: asset, imageUrl: z.string(),
  exam: z.object({ level: z.string(), renown: z.string(), required: z.string(), choice: z.string(), license: z.string(), unlock: z.string(), conditionNotes: z.array(z.string()) }).strict(),
  /** 그림 목록(assets/classes/manifest.json)의 필수 조건 뒤에만 붙은 메모. */
  requiredNote: z.string().optional(),
  /** 병과 사용 가능 무기·특성(기능 한국어 이름). */
  weapons: z.array(z.string()), traits: z.array(z.string()),
  skills: z.array(Ability), master: z.array(Ability), skillNotes: z.array(z.string()),
  sources: z.object({ game8jp: z.string(), game8: z.string(), local: z.string(), sourceType: z.string(), capabilitiesNote: z.string().optional() }).strict(),
}).strict();
export const Class = z.object({
  id, ko: z.string().nullable(), en: z.string().nullable(), koStatus: KoStatus, linkVerified: z.boolean(), source: NameSource.optional(),
  /** yuphastemple 병종 고르기 창 자료(없으면 그 창에 없는 우리 자료 병종). */
  pick: Pick.optional(),
  /** 우리 공략 자료(없으면 yuphastemple에만 있는 병종). */
  local: LocalClass.optional(),
}).strict();
const License = z.object({ id: z.string(), en: z.string(), ko: z.string(), level: z.number().nullable(), renown: z.number().nullable(), part3: z.boolean().optional(), single: z.boolean().optional() }).strict();
export const ClassesFile = z.object({
  note: z.string(), details: z.object({ reviewed: z.string(), scope: z.string(), conflicts: z.array(z.unknown()) }).strict(), capabilitiesReviewed: z.string(),
  yuphas: z.object({ note: z.string(), reviewed: z.string(), site: z.string() }).strict(), licenses: z.array(License), classes: z.array(Class),
}).strict();

export const Item = z.object({
  /** 지금 자료의 열쇠 그대로(한국어 이름, 한국어가 없으면 yuphastemple 영어 이름). 참조 글 {item:id:N}에 들어가므로 : { }는 쓰지 않는다. */
  id: z.string().regex(/^[^:{}]+$/), ko: z.string().nullable(), en: z.string().nullable(), koStatus: KoStatus, slug: z.string().nullable(), kind: z.string(), linkVerified: z.boolean(),
  aliases: z.array(z.string()).optional(), source: NameSource.optional(),
  /** yuphastemple 종류 그림(yuphas-images.json yuphasTypeIcon). */
  yuphasIcon: sitePath.nullable().optional(),
  game8: z.object({ file: asset.nullable(), source: z.string().nullable(), image: z.string().nullable(), japanese: z.string().optional(), english: z.string().nullable().optional(), aliases: z.array(z.string()), note: z.string().optional(), fallback: z.string().optional() }).strict().optional(),
  gift: z.object({ english: z.string().optional(), reaction: z.string(), url: z.string(), koreanSource: z.string().optional(), cost: z.number().nullable(), icon: asset.optional(), imageSource: z.string().optional(), locations: z.array(z.string()).optional(), priceSource: z.string().optional() }).strict().optional(),
}).strict();
export const ItemsFile = z.object({
  note: z.string(), rules: z.record(z.string(), z.string()), game8: z.object({ reviewed: z.string(), scope: z.string(), sources: z.array(z.string()), fallbackValues: z.array(z.string()) }).strict(),
  affordable: z.object({ reviewed: z.string(), errors: z.array(z.unknown()), priceRule: z.string(), sources: z.array(z.string()), otherCosts: z.record(z.string(), z.union([z.string(), z.number()])) }).strict(),
  items: z.array(Item),
}).strict();

export const Character = z.object({
  id, ko: z.string(), en: z.string(), koStatus: KoStatus, linkVerified: z.boolean(), source: NameSource.optional(),
  gender: z.enum(['male', 'female']), unique: id, noRide: z.literal(true).optional(),
  portrait: asset, gifts: z.array(z.string()),
  /** 싸게 사는 선물(물품 id). reactions는 이 인물에게만 다른 반응. */
  affordable: z.object({ cheap: z.array(z.string()), owned: z.array(z.string()).optional(), reactions: z.record(z.string(), z.string()).optional(), categoryNote: z.string().optional(), source: z.string().optional() }).strict().optional(),
}).strict();
export const CharactersFile = z.object({ note: z.string(), characters: z.array(Character) }).strict();

// 루트판(docs/canon-restructure-plan.md 1절·2단계): 한 인물의 그 루트 사본 한 건. 글 칸은 참조 글(lib/canon/refs.ts)이고 이름은 참조로만 적는다(맨이름 금지).
// 경로·시험 조건에서 나오는 칸(중급 병종·중급 시험·바닥 목표·레벨업 병종·1부 기능 등)은 저장하지 않고 lib/canon/templates/path.ts가 만든다.
// 계산과 다른 손 글만 같은 이름의 칸에 남긴다(아래 "손 글" 칸).
/** 참조 글. */
const Ref = z.string();
const Goal = z.object({
  skill: id, target: z.string(), kind: z.string(),
  /** 기한 글. `deadline`이 있으면 틀이 "<병종> 시험 전"을 만든다. */
  when: Ref.optional(), deadline: z.string().regex(/^(?:exam:[a-z0-9_-]+|chapter:\d+)$/).optional(),
  why: Ref, priority: z.number().optional(),
}).strict();
const Step = z.object({
  label: z.string(), purposes: z.array(z.string()), reason: Ref, skip: Ref, masterPurpose: z.boolean(), masterRequired: z.boolean(),
  /** 짧은 이유가 이유의 첫 문장과 다를 때만. */
  compact: Ref.optional(), exceptions: z.array(z.string()).optional(),
}).strict();
export const BuildPart = z.object({
  role: z.string().optional(),
  path: z.array(id), next: id.optional(), text: Ref.optional(),
  entry: z.object({ class: id.nullable(), tier: z.number().nullable(), basis: z.string().nullable() }).strict().optional(),
  pathNotes: z.array(Ref).optional(), qualificationsOnly: z.array(id).optional(), optionalClasses: z.array(id).optional(),
  goals: z.array(Goal).optional(), note: Ref.optional(),
  use: Ref.optional(), start: Ref.optional(), stop: Ref.optional(), lane: Ref.optional(),
  /** 병종별 경로 이유(class-path-reasons). 열쇠 = 병종 id, path 순서로 쓴다. */
  mode: z.string().optional(), emptyReason: Ref.nullable().optional(), steps: z.record(id, Step).optional(),
  // 1부만: 중급 기한·기능 기한(기본 "1부12장 주 전투 전")
  middleBy: Ref.nullable().optional(), skillsBy: Ref.nullable().optional(),
  // 손 글: 계산과 다를 때만(계산 규칙은 lib/canon/templates/path.ts)
  invest: Ref.optional(), gate: Ref.optional(), schedule: Ref.optional(), reason: Ref.optional(), selectionInvest: Ref.optional(),
  floor: Ref.nullable().optional(), skills: Ref.nullable().optional(), growth: id.nullable().optional(), battle: id.nullable().optional(),
  middleClass: id.nullable().optional(), middleExam: Ref.nullable().optional(),
}).strict();
const Plan = z.object({
  aim: Ref.optional(), recruitment: Ref.optional(), preparation: Ref.optional(), pathMeaning: Ref.optional(), joinPolicy: Ref.optional(),
  lowerMasteryRequired: z.boolean().optional(), recruitmentMode: z.string().optional(),
  /** 루트판 육성 칸(parts)이 없는 명단 전용 인물의 경로. */
  path: z.array(id).optional(),
  // 손 글·낡은 사본: 계산과 다를 때만
  role: z.string().optional(), roleReason: Ref.optional(),
}).strict();
export const Build = z.object({
  character: id,
  /** 육성 묶음(unit-readiness kind). */
  kind: z.string().optional(), final25: z.boolean().optional(),
  base: z.string().optional(), merge: Ref.optional(), fusion: Ref.optional(), usage: Ref.optional(), reason: Ref.optional(), swap: Ref.optional(),
  exclusive: z.boolean().optional(), floorRequired: z.boolean().optional(),
  sources: z.object({ readiness: z.string(), selection: z.string(), training: z.string() }).partial().strict().optional(),
  join: z.object({
    chapter: z.number().nullable(), support: z.number().nullable(), planning: z.boolean(), plan: Ref, steps: z.array(Ref),
    /** 시작 동료·자동 합류(starter-handoffs). */
    how: z.enum(['starter', 'automatic']).optional(),
    /** 편성 이유의 영입 결정이 합류 계획과 다를 때만. */
    decision: Ref.optional(),
  }).strict().optional(),
  parts: z.object({ 1: BuildPart, 2: BuildPart, 3: BuildPart }).partial().strict().optional(),
  /** 카이 루트 전차병(content/cai-charioteer.json people). */
  charioteer: z.object({ dip: Ref, part3: Ref, card: Ref.optional(), team: Ref.optional() }).strict().optional(),
  /** 루트 명단(roster-plan rows)의 칸. */
  plan: Plan.optional(),
  // 인물 카드(3단계, 옛 content/derived/presentation.json parity.people·content/character-copy.json routeReasons)
  /** 인물 카드 정렬 열쇠(역할 다음 숫자 순). 카드가 있는 사본만. */
  order: z.string().regex(/^\d+(?:-\d+)*$/).optional(),
  /** 카드 id(person-<루트>-<slug>)의 slug가 인물 id와 다를 때만(옛 링크 #person-… 보존). */
  cardSlug: id.optional(),
  /** 이 루트 사본의 인물 설명(없으면 팀 정본 descriptions의 인물 설명). 손 글. */
  description: Ref.optional(),
}).strict();
/** 봉사 신 한 칸(6단계 6-1): [신 이름, 목표 수 1~3, 'bare'?]. */
const GodStep = z.union([z.tuple([z.string(), z.number().int().min(1).max(3)]), z.tuple([z.string(), z.number().int().min(1).max(3), z.literal('bare')])]);
export const BuildFile = z.object({
  note: z.string(), route: z.enum(['theodora', 'leda', 'dietrich', 'cai']),
  roster: z.object({
    summaries: z.record(z.string(), Ref), part1Core: z.array(id), part2Core: z.array(id), part2Development: z.array(id),
    /** 2부 군행동 상급 증서 배분 순서(5단계, 옛 army-actions.json examQueue, 할 일 틀 army가 읽음). */
    armyExamQueue: z.array(id).min(1).optional(),
    capacities: z.record(z.string(), z.unknown()),
    plan: z.object({ name: z.string(), count: Ref, support: Ref, omit: Ref, rows: z.array(id) }).strict(),
    /**
     * 1부 출격 인계(4단계, 옛 starter-handoffs.json 루트·장 칸): 교대·추가 칸·던전/2부 명단(주력은 명단 요약 summaries['1'] 맨 앞 인물들, lib/canon/legacy-builds.ts handoffCore), 루트 인계 글, 장마다 막타 배분 글(finish), 2부 인계 글.
     * checks = 1~12장 출격 예산 체크 id(그대로 적음, 장 첫 묶음 = id에서 '--deployment-budget'을 뗀 것). 장마다 교대·투자 글은 명단 요약 summaries['1'], 정원은 capacities['1'].
     */
    handoff: z.object({ bridge: z.array(id), extraSlots: z.array(id), dungeonAndPart2: z.array(id), text: Ref, finish: Ref, part2: Ref, /** 2부 군행동 장의 막타 배분 글(그 루트 2부 화면에 메모가 있을 때만, 레다). */ warFinish: Ref.optional(), checks: z.array(z.string().regex(/--deployment-budget$/)).length(12) }).strict(),
  }).strict(),
  /** 카이 루트 전차병 공통 글(content/cai-charioteer.json의 인물 밖 칸). */
  /** 1부 주간 봉사 신 순서(6단계 6-1, 옛 장 파일 틀 인자 service.first·rest · service-sunday.gods·left와 준비 탭 god-service-plan.json queue 글). [신, 수, 'bare'?] — bare = 그림 없는 신 이름.
   *  카이: first(첫 주 전체 순서)·rest(남은 순서, 틀 service). 그 밖: gods(틀 service-sunday), left = 순서 앞에 '남은 '(디트리히). */
  service: z.object({ gods: z.array(GodStep).min(1).optional(), left: z.literal(true).optional(), first: z.array(GodStep).min(1).optional(), rest: z.array(GodStep).min(1).optional() }).strict()
    .refine((v) => (v.gods !== undefined) !== (v.first !== undefined && v.rest !== undefined), 'gods 또는 first·rest 중 하나'),
  charioteer: z.object({ decided: Ref, source: z.string(), reason: Ref, excluded: z.array(id), skills: z.array(z.object({ skill: id, target: z.string(), kind: z.string(), when: Ref, why: Ref }).strict()), research: z.string(), part3: Ref, weaponNote: Ref, alexandra: Ref }).strict().optional(),
  /** 인물 탭 카드 순서(3단계). 같은 정렬 열쇠끼리는 이 순서. */
  cards: z.array(id),
  records: z.array(Build),
}).strict();
export const BUILD_FILES = ['theodora', 'leda', 'dietrich', 'cai'] as const;

// 팀 정본(docs/canon-restructure-plan.md 1절·3단계): content/canon/team.json. 글 칸은 참조 글.
const Rank = z.string().regex(/^[SABCDE]\+?$/);
const SignatureWeapon = z.object({
  /** 물품 사전 id(사전에 없으면 name). */
  item: z.string().optional(), name: z.string().optional(), skill: id, japanese: z.string(), kind: z.string(), rank: z.string().nullable(),
  source: z.string(), listSource: z.string(), imageSource: z.string(), cursed: z.boolean(), restrictedTo: z.array(z.string()), icon: asset, nameSource: z.string().optional(), id: z.string(),
  note: Ref, curse: z.number().optional(), requirements: z.unknown().optional(),
}).strict().refine((w) => (w.item === undefined) !== (w.name === undefined), '물품 id(item)와 이름(name) 중 하나만');
export const TeamUnit = z.object({
  character: id, role: Ref, class: id,
  /** 최종 병종에서 실제로 쓸 무기·마법(주력·보조). 라벨·그림은 기능 사전에서. */
  weapons: z.array(z.object({ skill: id, priority: z.string() }).strict()),
  female: z.boolean(), portrait: asset.optional(), presentation: Ref.optional(),
  classReason: Ref, overviewReason: Ref, keyBadge: z.string(),
  /** 정렬: 역할 묶음(group·groupRank) → 우선순위(priority)([U06]). */
  group: z.string(), groupRank: z.number(), priority: z.number(), reviewUrl: z.string(),
  strengths: z.array(id).optional(), favorite: z.boolean(), signatureWeapons: z.array(SignatureWeapon),
  /** 교체 후보(최종 25인 밖)의 편입 검토. proposalRole은 후보 표의 역할이 단위 역할과 다를 때만. */
  candidate: z.object({ slug: z.string(), proposalRole: Ref.optional(), join: Ref, gain: Ref, cost: Ref, decision: z.string(), replace: Ref, loss: Ref, source: z.string() }).strict().optional(),
}).strict();
export const TeamFile = z.object({
  note: z.string(), date: z.string(), status: z.string(), defaultScenario: z.string(),
  /** 최종 25인(편성안 '현재'의 순서 = final-roster final25Example 순서). */
  final: z.array(id).length(25),
  units: z.array(TeamUnit),
  /** 백마술 강조(팀 인물 창·루트 편성 카드). 물품 id·등급·쓰임, note는 병종 변경 시 메모. */
  white: z.record(id, z.object({ spells: z.array(z.object({ item: z.string(), rank: Rank, purpose: Ref }).strict()), note: Ref.optional() }).strict()),
  scenarios: z.array(z.object({ id: z.string(), title: Ref, short: Ref, description: Ref, swaps: z.record(id, id) }).strict()),
  trials: z.array(z.object({ id: z.string(), incoming: id, outgoing: id, label: Ref }).strict()),
  finalClassOverrides: z.record(id, id),
  growthGoals: z.record(id, z.object({ via: id, skill: id, rank: Rank, unlock: Ref }).strict()),
  pendingDivineClasses: z.array(z.unknown()),
  roleTradeoffs: z.array(z.object({ from: id, to: id, text: Ref }).strict()),
  sortingNote: Ref, avoid: z.array(id), avoidRule: Ref,
  roster: z.object({
    count: z.number(), uniquePool: z.array(id), trainedCandidates: z.array(id), backup: z.array(id), minimumPrepOnly: z.array(id), notCounted: z.array(Ref),
    stageDeployments: z.record(z.string(), z.number()), proof: Ref, classNotes: z.array(Ref), weaponMeaning: Ref, approved: Ref, appliedToPersonalGuide: z.boolean(),
    dance: z.object({ person: id, class: id, range: z.string(), reason: Ref, healers: z.array(id), otherDancer: Ref, notRequired: Ref, sources: z.array(z.string()) }).strict(),
  }).strict(),
  /** 인물 설명(팀 인물 창 '역할 설명'·인물 카드 요약의 영입 이유). 루트 사본 설명은 루트판 description. 손 글. */
  descriptions: z.record(id, Ref),
}).strict();
// 영입 정본(3단계): content/canon/recruits.json. 인물 사전에 없는 인물은 character 대신 name.
const Who = { character: id.optional(), name: z.string().optional() };
const oneWho = (x: { character?: string; name?: string }) => (x.character === undefined) !== (x.name === undefined);
const RouteId = z.enum(['theodora', 'leda', 'dietrich', 'cai']);
export const RecruitsFile = z.object({
  note: z.string(), plan: z.object({ date: z.string(), version: z.number() }).strict(),
  /** 영입 배정(한 인물 한 루트, 옛 recruit-all-plan assignments). */
  assignments: z.array(z.object({ ...Who, route: z.enum(['theodora', 'leda', 'dietrich', 'cai', 'part3']), fame: z.number().nullable(), sup: z.number().nullable(), items: z.array(Ref), gold: z.number().nullable(), prerequisite: Ref, deadline: z.object({ chapter: Ref, dates: Ref }).strict(), role: z.string(), avoid: z.boolean(), reason: Ref, sources: z.array(z.string()) }).strict().refine(oneWho, 'character·name 중 하나')),
  /** 루트별 영입 명단(옛 final-roster recruitByRoute, 지원 대화·융합용 중복 포함). */
  byRoute: z.record(RouteId, z.array(id)),
  /** 영입만 카드(그 루트 카드가 없던 영입 동료). pairs = 그 루트 1·2부 지원 대화 쌍, pairs3 = 3부 대화 쌍. 사전에 없는 인물(1.2 새 동료, [U95])은 name·chapter '3부'·note(영입 이유)·badge(목적 배지). */
  cards: z.object({ date: z.string(), note: Ref, list: z.array(z.object({ ...Who, route: RouteId, chapter: z.string().regex(/^(\d+장|3부)$/), pairs: z.array(z.tuple([id, id])), pairs3: z.array(z.tuple([id, id])), note: Ref.optional(), badge: z.string().optional() }).strict().refine(oneWho, 'character·name 중 하나').refine((x) => !x.name || (!!x.note && !!x.badge), '사전 밖 인물 카드는 note·badge가 있다')) }).strict(),
  /** 영입 조건(옛 recruitment-gates 전부). routes = 루트별 지원·명성·첫 병종(병종 id), gates = 추가 조건 글. */
  gates: z.object({
    reviewed: z.string(), scope: Ref,
    characters: z.array(z.object({ ...Who, routes: z.partialRecord(RouteId, z.object({ sup: z.string(), fame: z.string(), init: id }).strict()), gates: z.array(z.object({ route: RouteId, localCondition: Ref, corrected: Ref.optional() }).strict()), materials: z.array(z.string()).optional(), join: Ref.optional(), sources: z.array(z.string()).optional() }).strict().refine(oneWho, 'character·name 중 하나')),
    materials: z.record(z.string(), z.object({ name: Ref, kind: z.string(), sources: z.array(z.object({ title: z.string(), url: z.string() }).strict()) }).strict()),
    uncertainties: z.array(Ref),
  }).strict(),
}).strict();

// 주간 훈련 정본(4단계): content/canon/training.json. 규칙과 손으로 정한 예외만(짝·대기 명단은 lib/canon/templates/training.ts가 계산).
const TrainingType = z.object({ name: z.string(), skills: z.array(id) }).strict();
export const TrainingFile = z.object({
  note: z.string(), reviewed: z.string(), source: z.string(),
  /** 규칙 한 줄 = ruleLead + pairRule + ruleTail(옛 weekly-training.json rule). pairRule은 할 일 훈련 표 머리에도 쓴다. */
  ruleLead: z.string(), pairRule: z.string(), ruleTail: z.string(),
  /** 종류 순서와 종류마다 표에 보이는 기능 id 순서. 종류별 기능은 여기 한 곳(기능 사전에는 없다). */
  types: z.array(TrainingType),
  /** 표를 내는 1부 장(루트 4개 모두). */
  chapters: z.array(z.number().int()),
  /** 함께 앉히지 않는 조. */
  avoidPairs: z.array(z.object({ type: z.string(), pair: z.tuple([id, id]) }).strict()),
  purpose: Ref, limit: Ref,
  /** 장마다 짝·스승·대기 명단 계산의 잠금(sha256, 정렬한 JSON). 글을 고쳐 짝이 바뀌면 canon-check가 실패한다(바꾼 뜻이 맞으면 새 값으로). */
  lock: z.string().regex(/^[0-9a-f]{64}$/),
  /** 그 루트·장·종류만 다른 목적 글(손 글). */
  purposeOverrides: z.array(z.object({ route: RouteId, chapters: z.array(z.number().int()), type: z.string(), purpose: Ref }).strict()),
  table: z.object({ heading: z.string(), intro: z.string(), typeColumn: z.string(), alternates: z.string(), teacher: z.string(), footer: z.string(), sourceButton: z.object({ label: z.string(), url: z.string() }).strict() }).strict(),
}).strict();

// 장별 골드·구매 계획 정본(4단계): content/canon/gold.json. 목표·지출 뒤·단가×수량·축복 묶음 합계는 lib/canon/legacy-gold.ts가 계산한다.
const Gold = z.number().int().nonnegative();
const GoldItem = z.object({ label: Ref, amount: Gold.optional(), kind: z.enum(['due', 'buffer', 'carry']), note: Ref, unit: Gold.optional(), count: z.number().int().positive().optional() }).strict()
  .refine((i) => (i.amount !== undefined && i.unit === undefined && i.count === undefined) || (i.amount === undefined && i.unit !== undefined && i.count !== undefined), '금액(amount) 하나 또는 단가·수량(unit·count) 둘 중 한 가지만');
const GoldChapter = z.object({ chapter: z.number().int(), anchor: z.string().optional(), items: z.array(GoldItem), extras: z.array(z.object({ label: Ref, amount: Gold, note: Ref }).strict()), notes: z.array(Ref) }).strict();
const Boon = z.object({ name: z.string(), price: z.number(), taskId: z.string(), reason: Ref }).strict();
/** 준비 탭 글(6단계 6-3): '장을 넘기기 전' 세 줄과 2·3부 식사 칸. */
const PrepMeal = z.object({ title: Ref, lines: z.array(Ref).min(1) }).strict();
export const PrepFile = z.object({ note: z.string(), before: z.array(Ref).length(3), meals: z.object({ '2': PrepMeal, '3': PrepMeal }).strict(), goldNotice: Ref }).strict();
/** 문서 트리 정본(6단계 6-4·6-6): 시험 안내 서랍·백마술 책. 화면 트리(tag·attrs·children) 그대로. */
/** 문서 트리 태그 허용 목록(지금 docs.json에 쓰이는 것만, Fable 검토 54 L6). */
const DocTag = z.enum(['a', 'article', 'b', 'br', 'button', 'caption', 'div', 'figcaption', 'figure', 'h2', 'h3', 'h4', 'img', 'li', 'ol', 'p', 'section', 'small', 'span', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul']);
const DocTree: z.ZodType<unknown> = z.lazy(() => z.union([z.string(), z.object({ tag: DocTag, attrs: z.record(z.string(), z.string()), children: z.array(DocTree) }).strict()]));
export const DocsFile = z.object({ note: z.string(), exam: z.array(DocTree).min(1), spells: z.object({ tree: z.array(DocTree).min(1) }).strict() }).strict();
export const GoldFile = z.object({
  note: z.string(), reviewed: z.string(), mode: z.string(), unit: z.string(), meaning: Ref, rule: Ref,
  /** 루트 4개(1부 장)·war(2부)·part3(3부 구간). */
  chapters: z.object({ theodora: z.array(GoldChapter), leda: z.array(GoldChapter), dietrich: z.array(GoldChapter), cai: z.array(GoldChapter), war: z.array(GoldChapter), part3: z.array(GoldChapter) }).strict(),
  /** 할 일 묶음 id → 그 묶음이 시작하는 골드 장(루트:장). */
  starts: z.record(z.string(), z.string()), groupBudget: z.record(z.string(), z.string()), warAnchor: z.string(),
  /** 할 일 화면 2부 골드 글(5단계, Fable 검토 44 M5: 네 루트 공통 글 한 벌): 골드 규칙 문장, 2부 표 줄마다 작은 글(war 장 순서), 표 아래 글. */
  warScreen: z.object({ rule: Ref, rows: z.array(Ref).min(1), foot: Ref }).strict(),
  /** 할 일 화면 1부·3부 골드 글(5단계 스테이지 5, 다섯 스테이지 공통 한 벌): 골드 규칙 문장(굵은 머리 lead + 나머지 rule), 장 골드 블록 끝 공유 안내(notice, 할 일 화면은 그리지 않고 준비 화면이 모음).
   *  rule의 줄 나눔 앞 빈칸(". \n")은 옛 HTML의 "빼세요. <br>" 글 조각과 같게 하려고 둔다(빼면 할 일 트리 대조가 다르다, Fable 검토 48 L5). */
  screen: z.object({ lead: Ref, rule: Ref, notice: Ref }).strict(),
  sources: z.record(z.string(), z.union([z.string(), z.array(z.string())])), assumptions: z.array(Ref),
  purchases: z.object({
    version: z.number(), reviewed: z.string(), sources: z.record(z.string(), z.string()), rules: z.array(Ref), reserves: z.record(z.string(), Ref),
    routes: z.record(z.string(), z.array(z.object({ weapon: z.string(), priority: z.string(), target: Ref, users: z.array(id), condition: Ref }).strict())),
    boons: z.object({
      firstTierPackage: z.array(Boon), reserveFloor: z.number(), hardBattlePriority: Ref, nextRoute: z.record(z.string(), Ref), conditional: z.array(Ref), source: z.string(),
      discountPricing: z.object({ aurora20: z.number(), jurah20: z.number(), unverifiedPrice: z.boolean(), source: z.string(), confirmedFromWebDate: z.string() }).strict(),
      reservePolicy: Ref,
      expPurchasePolicy: z.object({ currentCapPercent: z.number(), canSelectLowerRate: z.boolean(), twentyAdditionalCost: z.number(), thirtyAdditionalCost: z.number(), default: Ref, twentyWhen: Ref, thirtyWhen: Ref }).strict(),
    }).strict(),
  }).strict(),
}).strict();

/** 할 일 장 정본(5단계, content/canon/chapters/<stage>.json). 글 칸은 참조 글(scripts/canon-chapters-check.mjs가 문법·id·맨이름을 본다). */
export const STAGES = ['theodora-plan', 'leda-plan', 'dietrich-plan', 'cai-plan', 'theodora-war-plan', 'leda-war-plan', 'dietrich-war-plan', 'cai-war-plan', 'part3-plan'] as const;
/** 옮긴 스테이지(장 파일이 정본). lib/canon/load.ts CHAPTER_STAGES와 같아야 한다(canon-check 비교). 여기 없는 스테이지는 옛 경로(react-content·playbook·표시 대체). */
export const CHAPTER_FILES: readonly (typeof STAGES)[number][] = ['leda-war-plan', 'theodora-war-plan', 'dietrich-war-plan', 'cai-war-plan', 'part3-plan', 'cai-plan', 'leda-plan', 'theodora-plan', 'dietrich-plan'];
type ElT = { tag: string; attrs?: Record<string, string>; children?: (ElT | string)[] };
const El: z.ZodType<ElT> = z.lazy(() => z.object({ tag: z.string(), attrs: z.record(z.string(), z.string()).optional(), children: z.array(z.union([El, z.string()])).optional() }).strict());
const Figure = z.object({ src: asset, alt: z.string(), zoom: z.string().optional(), href: z.string().optional(), title: z.string().optional(), bare: z.literal(true).optional(), caption: z.string() }).strict();
export const NoteBlock = z.discriminatedUnion('type', [
  // category: playbook 메모 분류(기본 '주의'와 다를 때만). 줄마다 다르면 items와 같은 길이의 배열
  z.object({ type: z.literal('caution'), items: z.array(z.string()).min(1), category: z.union([z.string(), z.array(z.string())]).optional() }).strict()
    .refine((b) => !Array.isArray(b.category) || b.category.length === b.items.length, { message: '줄마다 분류(category 배열)는 items와 길이가 같아야 한다' }),
  z.object({ type: z.literal('para'), text: z.string() }).strict(),
  z.object({ type: z.literal('list'), ordered: z.boolean().optional(), items: z.array(z.string()).min(1) }).strict(),
  z.object({ type: z.literal('table'), head: z.array(z.string()).optional(), rows: z.array(z.array(z.string())).min(1) }).strict(),
  z.object({ type: z.literal('image'), group: z.boolean().optional(), images: z.array(Figure).min(1) }).strict(),
  z.object({ type: z.literal('doc'), url: z.string(), label: z.string(), aria: z.string().optional() }).strict(),
  // 훈련 표는 자리만(표·얼굴은 정본 계산, Fable 계획 검토 보류 b: 장 파일에 훈련 얼굴 칸을 두지 않는다)
  z.object({ type: z.literal('training') }).strict(),
  // 지원 집중 줄 targets는 빈 칸도 있다(레다 1부 5장 leda-03 '필요한 전열·회복 인물…', 옛 HTML 빈 대상 칸 그대로, 스테이지 7)
  z.object({ type: z.literal('handoff'), support: z.array(z.object({ targets: z.array(id), text: z.string() }).strict()).optional(), finish: z.boolean().optional(), war: z.boolean().optional(), bare: z.array(id).optional() }).strict(),
  // 드문 모양만(Fable 계획 검토 12: 종류를 넓히지 않는다, 맞는 블록이 없으면 멈추고 묻는다)
  z.object({ type: z.literal('tree'), kind: z.enum(['acquisition', 'purchase-links', 'spoiler']), nodes: z.array(z.union([El, z.string()])).min(1) }).strict(),
]);
const ChapterAction = z.object({ id: z.string(), inheritLegacy: z.boolean(), cat: z.string().optional(), text: z.string().optional(), line: z.string().optional(), plain: z.literal(true).optional() }).strict()
  // 틀 줄은 이름표만(cat·text·plain 금지), 손 글 줄은 cat·text 둘 다(Fable 검토 44 L6)
  .refine((a) => (a.line !== undefined ? a.cat === undefined && a.text === undefined && a.plain === undefined : a.cat !== undefined && a.text !== undefined), { message: '할 일 줄은 틀 이름표(line)만, 또는 손 글(cat·text, plain 선택) 하나' });
export const ChapterGroup = z.object({
  kind: z.literal('group'), id: z.string(), title: z.string(), displayTitle: z.string().optional(),
  map: z.object({ href: z.string(), label: z.string() }).strict().optional(),
  people: z.array(z.object({ c: id, card: z.literal(true).optional() }).strict()).optional(),
  gen: z.enum(Object.keys(TASK_TEMPLATES) as [string, ...string[]]).optional(), args: z.record(z.string(), z.unknown()).optional(),
  // 할 일 없는 묶음도 있다(2부 5·6장 군행동 묶음: 머리·메모·주의만)
  actions: z.array(ChapterAction), notes: z.array(NoteBlock), plainNotes: z.array(z.object({ category: z.string(), text: z.string() }).strict()).optional(),
}).strict().refine((g) => !g.actions.some((a) => a.line !== undefined) || g.gen !== undefined, { message: '틀 이름표 줄이 있으면 gen이 있어야 한다' })
  // 훈련 묶음의 얼굴은 정본 계산(withTraining)이 정한다: 장 파일에 people을 적지 않는다(보류 b, Fable 검토 44 L6)
  .refine((g) => !g.notes.some((n) => n.type === 'training') || g.people === undefined, { message: '훈련 표 묶음에는 people을 적지 않는다' });
// 묶음 밖 블록만 쓰는 종류(5단계 스테이지 1, 2026-12-04). 감싸는 section과 h3(블록 title)·id(블록 id)는 그리는 쪽이 낸다(lib/canon/chapter-html.ts).
const DocLink = z.object({ url: z.string(), label: z.string() }).strict();
export const OuterNote = z.discriminatedUnion('type', [
  // 골드 표: war = 2부 공통 표(장과 금액은 gold.json war 계산(목표), 줄 작은 글·표 아래 글은 gold.json warScreen(네 루트 공통 한 벌)),
  // chapter = 1부·3부 장 골드(그 스테이지 루트의 gold.json 장 하나, 금액·글 모두 gold.json, 5단계 스테이지 5). 둘 중 하나만
  // 1부 1~3장(항목 없는 장)도 같은 표 꼴, 장 파일에 골드 글을 적지 않는다([U93] 사용자 결정 12-07: 임시 손 글 hand·예시 문단 example 없앰)
  z.object({ type: z.literal('gold'), war: z.literal(true).optional(), chapter: z.number().int().optional() }).strict()
    .refine((n) => (n.war === true) !== (n.chapter !== undefined), { message: '골드 블록은 war 또는 chapter 하나만' }),
  // 골드 규칙 문장(p): war면 gold.json warScreen.rule(2부 네 스테이지 공통 한 벌), 아니면 gold.json screen lead·rule(1부·3부 공통 한 벌)
  z.object({ type: z.literal('gold-rule'), war: z.literal(true).optional() }).strict(),
  // 장별 성장 점검 표(옛 chapter-progression.json에서 만든 글, 정본 자리가 아직 없어 손 글). 같은 글의 장은 heads로 묶어 한 번만 적는다(줄마다 tr 하나)
  // text: 표 뒤 문단(1부 점검, 스테이지 6) · lead: 표 앞 문단(세오도라 1부 5~12장, 스테이지 8)
  z.object({ type: z.literal('progression'), lead: z.string().optional(), rows: z.array(z.object({ heads: z.array(z.string()).min(1), text: z.string() }).strict()).min(1), text: z.string().optional(), docs: z.array(DocLink) }).strict(),
  // 시작 요약: 이야기 주력은 적은 인물, 추가 칸·준비 합류는 루트판 roster.handoff(extraSlots·dungeonAndPart2)
  z.object({ type: z.literal('carry'), intro: z.string(), core: z.array(id).min(1), docs: z.array(DocLink) }).strict(),
]);
// notes가 빈 블록에 id가 있으면 빈 자리표시(span id)만 낸다(옛 2부 'war-plan' 자리).
export const ChapterBlock = z.object({ kind: z.literal('block'), id: z.string().optional(), title: z.string(), notes: z.array(z.union([NoteBlock, OuterNote])) }).strict();
export const ChapterFile = z.object({
  stage: z.enum(STAGES), label: z.string(),
  // 장 사건 그림은 따로 적지 않는다: 옛 변환처럼 그 장 블록의 첫 events 그림을 쓴다(lib/canon/derive.mjs). 장 제목도 옛 변환이 블록 제목에서 정한 것과 같아야 한다(chapterView가 확인).
  chapters: z.array(z.object({ title: z.string(), blocks: z.array(z.union([ChapterGroup, ChapterBlock])) }).strict()).min(1),
}).strict();

export type Skill = z.infer<typeof Skill>;
export type Class = z.infer<typeof Class>;
export type LocalClass = z.infer<typeof LocalClass>;
export type Item = z.infer<typeof Item>;
export type Character = z.infer<typeof Character>;
export type SkillsFile = z.infer<typeof SkillsFile>;
export type ClassesFile = z.infer<typeof ClassesFile>;
export type ItemsFile = z.infer<typeof ItemsFile>;
export type CharactersFile = z.infer<typeof CharactersFile>;
export type Build = z.infer<typeof Build>;
export type BuildPart = z.infer<typeof BuildPart>;
export type BuildFile = z.infer<typeof BuildFile>;
export type BuildRouteId = (typeof BUILD_FILES)[number];
export type TeamFile = z.infer<typeof TeamFile>;
export type TeamUnit = z.infer<typeof TeamUnit>;
export type RecruitsFile = z.infer<typeof RecruitsFile>;
export type TrainingFile = z.infer<typeof TrainingFile>;
export type GoldFile = z.infer<typeof GoldFile>;
export type PrepFile = z.infer<typeof PrepFile>;
export type DocsFile = { note: string; exam: import('../content').Tree[]; spells: { tree: import('../content').Tree[] } };
export type GoldChapter = z.infer<typeof GoldChapter>;
export type Canon = { skills: SkillsFile; classes: ClassesFile; items: ItemsFile; characters: CharactersFile; builds: Record<BuildRouteId, BuildFile>; team: TeamFile; recruits: RecruitsFile; training: TrainingFile; gold: GoldFile; prep: PrepFile; docs: DocsFile; chapters: Partial<Record<(typeof STAGES)[number], ChapterFile>> };
export type ChapterFile = z.infer<typeof ChapterFile>;
export type ChapterGroup = z.infer<typeof ChapterGroup>;
export type NoteBlock = z.infer<typeof NoteBlock>;
