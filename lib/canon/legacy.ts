// 정본 사전 → 옛 파일 모양(docs/canon-restructure-plan.md 1단계). 옛 파일을 지우기 전까지 scripts/canon-check.mjs가 이 결과와 지금 파일이 같은지 본다(재생성 자체 검사).
// 화면 코드도 옛 모양이 필요한 곳은 이 함수로 정본에서 바로 만든다. 가져오기 없는 순수 함수(타입만)라 node가 바로 읽는다.
import type { Canon, Class, LocalClass } from './schema';

const locals = (canon: Canon) => canon.classes.classes.filter((c): c is Class & { ko: string; local: LocalClass } => !!c.local && !!c.ko);
const opt = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

/** content/data/class-details.json */
export function classDetailsFile(canon: Canon) {
  const d = canon.classes.details;
  return { reviewed: d.reviewed, scope: d.scope, classes: Object.fromEntries(locals(canon).map(({ ko, local: l }) => [ko, {
    slug: l.slug, tier: l.tier, recommendedLevel: l.exam.level, renown: l.exam.renown, required: l.exam.required, choice: l.exam.choice, license: l.exam.license, unlock: l.exam.unlock,
    conditionNotes: l.exam.conditionNotes, skills: l.skills, master: l.master, source: l.sources.game8, localSource: l.sources.local, skillNotes: l.skillNotes,
  }])), conflicts: d.conflicts };
}
/** assets/classes/manifest.json의 병종 한 칸(화면 코드가 쓰는 그림·등급·무기 표). */
export function classManifestEntry(l: LocalClass) {
  return opt({ slug: l.slug, ja: l.ja, tier: l.tier, level: l.exam.level, renown: l.exam.renown, required: l.exam.required + (l.requiredNote || ''), choice: l.exam.choice, url: l.imageUrl, source: l.sources.game8jp,
    file: l.image, weapons: l.weapons, traits: l.traits, capabilitiesSource: l.sources.game8, sourceType: l.sources.sourceType, capabilitiesNote: l.sources.capabilitiesNote });
}
/** assets/classes/manifest.json */
export function classManifestFile(canon: Canon) {
  return {
    classes: Object.fromEntries(locals(canon).map((c) => [c.ko, classManifestEntry(c.local)])),
    skills: Object.fromEntries(canon.skills.skills.map((s) => [s.ko, { slug: s.game8.slug, ja: s.game8.ja, url: s.game8.url, file: s.icon }])),
    capabilityIconOrder: canon.skills.skills.map((s) => s.ko), capabilitiesReviewed: canon.classes.capabilitiesReviewed,
  };
}
/** content/data/yuphas-classes.json */
export function yuphasClassesFile(canon: Canon) {
  const y = canon.classes.yuphas;
  return { note: y.note, reviewed: y.reviewed, site: y.site, licenses: canon.classes.licenses,
    classes: canon.classes.classes.filter((c) => c.pick).map((c) => opt({ slug: c.id, en: c.en, ko: c.ko, ...c.pick! })),
    characters: Object.fromEntries(canon.characters.characters.map((c) => [c.id, opt({ gender: c.gender, unique: c.unique, noRide: c.noRide })])) };
}
/** content/data/people-display.json */
export function peopleDisplayFile(canon: Canon) {
  return Object.fromEntries(canon.characters.characters.map((c) => [c.ko, { portrait: c.portrait, gifts: c.gifts }]));
}
/** assets/items/manifest.json */
export function itemManifestFile(canon: Canon) {
  const g = canon.items.game8;
  return { reviewed: g.reviewed, scope: g.scope, sources: g.sources, fallbackValues: g.fallbackValues,
    items: Object.fromEntries(canon.items.items.filter((i) => i.game8).map((i) => { const m = i.game8!; return [i.id, opt({ file: m.file, source: m.source, image: m.image, kind: i.kind, aliases: m.aliases, japanese: m.japanese, english: m.english, note: m.note, fallback: m.fallback })]; })) };
}
/** content/data/affordable-gifts.json */
export function affordableGiftsFile(canon: Canon) {
  const items = canon.items.items, slug = (id: string) => items.find((i) => i.id === id)!.slug as string, a = canon.items.affordable;
  return { reviewed: a.reviewed,
    people: Object.fromEntries(canon.characters.characters.filter((c) => c.affordable).map((c) => { const p = c.affordable!; return [c.ko, opt({ cheap: p.cheap.map(slug), owned: p.owned?.map(slug), categoryNote: p.categoryNote, source: p.source, reactions: p.reactions && Object.fromEntries(Object.entries(p.reactions).map(([k, v]) => [slug(k), v])) })]; })),
    items: Object.fromEntries(items.filter((i) => i.gift).map((i) => { const g = i.gift!; return [i.slug, opt({ id: i.slug, english: g.english ?? i.en, reaction: g.reaction, url: g.url, korean: i.ko, koreanSource: g.koreanSource, cost: g.cost, icon: g.icon, imageSource: g.imageSource, locations: g.locations, priceSource: g.priceSource })]; })),
    errors: a.errors, priceRule: a.priceRule, sources: a.sources, otherCosts: a.otherCosts };
}
/** content/data/yuphas-links.json의 물품·인물·병종 칸(scripts/yuphas/build-links.mjs 규칙: slug가 있고 linkVerified인 이름만, 물품은 별칭도 열쇠). 장소는 정본 밖. */
export function yuphasLinkSections(canon: Canon) {
  const items: Record<string, [string, string, string, string | null]> = {};
  for (const i of canon.items.items) {
    if (!i.ko || !i.slug || !i.linkVerified) continue;
    const row: [string, string, string, string | null] = [i.en as string, i.slug, i.kind, i.yuphasIcon ?? null];
    for (const k of [i.ko, ...(i.aliases || [])]) items[k] ||= row;
  }
  const named = <T extends { ko: string | null; en: string | null; linkVerified: boolean }>(list: T[], slug: (x: T) => string | null) => Object.fromEntries(list.filter((x) => x.ko && slug(x) && x.linkVerified).map((x) => [x.ko as string, [x.en, slug(x)]]));
  return { items, people: named(canon.characters.characters, (c) => c.id), classes: named(canon.classes.classes, (c) => c.id) };
}
/** content/data/yuphas-names.json의 이름 칸(인물·병종·물품·enOnly)에서 정본이 가진 값(usedIn 같은 출처 목록은 뺀다). */
export function yuphasNameSections(canon: Canon) {
  const row = (x: { ko: string | null; en: string | null; koStatus: string; linkVerified: boolean; source?: object }, slug: string | null, kind: string, extra: object = {}) => opt({ ko: x.ko, en: x.en, slug, kind, koGrade: x.koStatus, linkVerified: x.linkVerified, ...x.source, ...extra });
  const items = canon.items.items;
  return {
    people: Object.fromEntries(canon.characters.characters.map((c) => [c.ko, row(c, c.id, 'character')])),
    classes: Object.fromEntries(canon.classes.classes.filter((c) => c.ko && (c.local || c.linkVerified)).map((c) => [c.ko as string, row(c, c.local && !c.linkVerified ? null : c.id, 'class')])),
    items: Object.fromEntries(items.filter((i) => i.ko).map((i) => [i.id, row(i, i.slug, i.kind, { aliases: i.aliases })])),
    enOnly: Object.fromEntries(items.filter((i) => !i.ko).map((i) => [i.id, row(i, i.slug, i.kind, { aliases: i.aliases })])),
  };
}
