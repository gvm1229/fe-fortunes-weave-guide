// 정본 사전의 모양(zod)과 타입(docs/canon-restructure-plan.md 1절). 검사(scripts/canon-check.mjs)와 화면 코드가 같은 한 벌을 쓴다.
// node가 이 파일을 바로 읽으므로 @/ 경로 별칭·server-only·지워지지 않는 TS 문법(enum 등)을 쓰지 않는다.
import { z } from 'zod';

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
  /** 주간 훈련 종류(weekly-training.json types)에서 이 기능을 올리는 종류. */
  training: z.array(z.string()),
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
}).strict();
export const BuildFile = z.object({
  note: z.string(), route: z.enum(['theodora', 'leda', 'dietrich', 'cai']),
  roster: z.object({
    summaries: z.record(z.string(), Ref), part1Core: z.array(id), part2Core: z.array(id), part2Development: z.array(id), capacities: z.record(z.string(), z.unknown()),
    plan: z.object({ name: z.string(), count: Ref, support: Ref, omit: Ref, rows: z.array(id) }).strict(),
  }).strict(),
  /** 카이 루트 전차병 공통 글(content/cai-charioteer.json의 인물 밖 칸). */
  charioteer: z.object({ decided: Ref, source: z.string(), reason: Ref, excluded: z.array(id), skills: z.array(z.object({ skill: id, target: z.string(), kind: z.string(), when: Ref, why: Ref }).strict()), research: z.string(), part3: Ref, weaponNote: Ref, alexandra: Ref }).strict().optional(),
  records: z.array(Build),
}).strict();
export const BUILD_FILES = ['theodora', 'leda', 'dietrich', 'cai'] as const;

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
export type Canon = { skills: SkillsFile; classes: ClassesFile; items: ItemsFile; characters: CharactersFile; builds: Record<BuildRouteId, BuildFile> };
