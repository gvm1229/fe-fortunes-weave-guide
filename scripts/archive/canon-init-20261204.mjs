// 정본 사전 첫 만들기(2026-12-04, docs/canon-restructure-plan.md 1단계). 한 번 쓰고 끝난 스크립트라 scripts/archive에 둔다(관문 해시 제외).
// 옛 파일에서 content/canon/skills.json·classes.json·characters.json·items.json을 만든다. 이 뒤로는 정본을 고치고, 옛 파일은 정본과 같은지 scripts/canon-check.mjs가 본다.
//   node scripts/archive/canon-init-20261204.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = p => JSON.parse(readFileSync(p, 'utf8'));
const cd = read('content/data/class-details.json'), man = read('assets/classes/manifest.json'), yc = read('content/data/yuphas-classes.json');
const yn = read('content/data/yuphas-names.json'), yi = read('content/data/yuphas-images.json'), pd = read('content/data/people-display.json');
const ag = read('content/data/affordable-gifts.json'), im = read('assets/items/manifest.json'), wt = read('content/data/weekly-training.json');
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const nonEmpty = o => (Object.keys(o).length ? o : undefined);

// 기능: 순서는 병종 그림 순서(capabilityIconOrder). id는 yuphastemple 숙련 id(육성 기록 skills의 열쇠).
const yuphasSkill = { 검술: ['sword', 'Sword'], 창술: ['spear', 'Spear'], 도끼술: ['axe', 'Axe'], 궁술: ['bow', 'Bow'], 격투술: ['gauntlet', 'Gauntlet'], 흑마술: ['black_magic', 'Black Magic'], 백마술: ['white_magic', 'White Magic'], 지휘술: ['authority', 'Authority'], 보병술: ['infantry', 'Infantry'], 중갑술: ['armor', 'Armor'], 기마술: ['riding', 'Riding'], 비행술: ['flying', 'Flying'] };
const short = { 검술: '검', 창술: '창', 도끼술: '도끼', 궁술: '활', 격투술: '격투', 지휘술: '지휘', 기마술: '기마', 비행술: '비행', 중갑술: '중갑', 보병술: '보병' };
const skills = man.capabilityIconOrder.map(ko => {
  const m = man.skills[ko], [id, en] = yuphasSkill[ko];
  return { id, ko, en, koStatus: 'local', ...(short[ko] ? { short: short[ko] } : {}), ...(ko === '중갑술' ? { aliases: ['중장술'] } : {}), icon: m.file,
    game8: { slug: m.slug, ja: m.ja, url: m.url }, yuphasIcons: yi.skills[m.file], training: Object.entries(wt.types).filter(([, list]) => list.includes(ko)).map(([t]) => t) };
});
writeFileSync('content/canon/skills.json', JSON.stringify({ note: '기능(숙련) 사전. id는 yuphastemple 숙련 id(육성 기록 skills의 열쇠). 순서는 병종 그림 순서. koStatus local = 우리 공략에서 쓰는 이름(등급 기록 없음).', skills }, null, 1) + '\n');

// 병종: 순서는 yuphastemple 병종 고르기 창 순서(yuphas-classes.json), 그 뒤에 우리 자료에만 있는 병종.
const ynClassBySlug = new Map(Object.values(yn.classes).filter(r => r.slug).map(r => [r.slug, r]));
const localBySlug = new Map(Object.entries(cd.classes).map(([ko, c]) => [c.slug, ko]));
function localPart(ko) {
  const c = cd.classes[ko], m = man.classes[ko];
  if (m.slug !== c.slug || m.tier !== c.tier || m.level !== c.recommendedLevel || m.renown !== c.renown || m.choice !== c.choice || m.capabilitiesSource !== c.source || !m.required.startsWith(c.required)) throw new Error('class-details·manifest 다름 ' + ko);
  return { slug: c.slug, ja: m.ja, tier: c.tier, image: m.file, imageUrl: m.url,
    exam: { level: c.recommendedLevel, renown: c.renown, required: c.required, choice: c.choice, license: c.license, unlock: c.unlock, conditionNotes: c.conditionNotes },
    ...(m.required !== c.required ? { requiredNote: m.required.slice(c.required.length) } : {}),
    weapons: m.weapons, traits: m.traits, skills: c.skills, master: c.master, skillNotes: c.skillNotes,
    sources: { game8jp: m.source, game8: c.source, local: c.localSource, sourceType: m.sourceType, ...(m.capabilitiesNote ? { capabilitiesNote: m.capabilitiesNote } : {}) } };
}
const nameFields = r => r ? { ko: r.ko, en: r.en, koStatus: r.koGrade, linkVerified: r.linkVerified, ...(nonEmpty(pick(r, ['koSource', 'enSource', 'wikiKo', 'enOurs', 'note', 'candidate'])) ? { source: pick(r, ['koSource', 'enSource', 'wikiKo', 'enOurs', 'note', 'candidate']) } : {}) } : null;
const classes = yc.classes.map(y => {
  const r = ynClassBySlug.get(y.slug), ko = localBySlug.get(y.slug);
  const names = nameFields(r) || { ko: y.ko, en: y.en, koStatus: 'unverified', linkVerified: false };
  if (names.en !== y.en || names.ko !== y.ko) throw new Error('병종 이름 다름 ' + y.slug);
  return { id: y.slug, ...names, pick: pick(y, ['license', 'level', 'renown', 'part3', 'column', 'gender', 'mounted', 'moves', 'weapons']), ...(ko ? { local: localPart(ko) } : {}) };
});
for (const [ko, c] of Object.entries(cd.classes)) if (!classes.some(x => x.local?.slug === c.slug)) classes.push({ id: c.slug, ...nameFields(yn.classes[ko]), local: localPart(ko) });
writeFileSync('content/canon/classes.json', JSON.stringify({
  note: '병종 사전. id는 yuphastemple 병종 slug(육성 기록 classId). pick = yuphastemple 병종 고르기 창 자료, local = 우리 공략 자료(시험 조건·기술·마스터 보상·그림, Game8·로컬 원문). 순서는 병종 고르기 창 순서.',
  details: { reviewed: cd.reviewed, scope: cd.scope, conflicts: cd.conflicts }, capabilitiesReviewed: man.capabilitiesReviewed,
  yuphas: { note: yc.note, reviewed: yc.reviewed, site: yc.site }, licenses: yc.licenses, classes }, null, 1) + '\n');

// 물품: 열쇠(id)는 지금 자료의 열쇠 그대로(yuphas-names의 한국어 이름, 한국어가 없는 것은 영어 이름).
const itemOf = (key, r, enOnly) => {
  const g8 = im.items[key], gift = Object.values(ag.items).find(i => i.korean === key), y = yi.items[key];
  const out = { id: key, ko: r.ko, en: r.en, koStatus: r.koGrade, slug: r.slug, kind: r.kind, linkVerified: r.linkVerified, ...(r.aliases ? { aliases: r.aliases } : {}) };
  const src = pick(r, ['koSource', 'enSource', 'wikiKo', 'enOurs', 'note', 'candidate']); if (Object.keys(src).length) out.source = src;
  if (y) out.yuphasIcon = y.yuphasTypeIcon ?? null;
  if (g8) { if (g8.kind !== r.kind) throw new Error('물품 종류 다름 ' + key); out.game8 = pick(g8, ['file', 'source', 'image', 'japanese', 'english', 'aliases', 'note', 'fallback']); }
  if (gift) { if (gift.id !== r.slug) throw new Error('선물 id 다름 ' + key); out.gift = pick(gift, ['english', 'reaction', 'url', 'koreanSource', 'cost', 'icon', 'imageSource', 'locations', 'priceSource']); if (out.gift.english === r.en) delete out.gift.english; }
  if (enOnly && key !== r.en) throw new Error('영어 열쇠 다름 ' + key);
  return out;
};
const items = [...Object.entries(yn.items).map(([k, r]) => itemOf(k, r)), ...Object.entries(yn.enOnly).map(([k, r]) => itemOf(k, r, true))];
for (const k of Object.keys(im.items)) if (!items.some(i => i.id === k)) throw new Error('물품 그림만 있음 ' + k);
for (const i of Object.values(ag.items)) if (!items.some(x => x.gift && x.slug === i.id)) throw new Error('선물만 있음 ' + i.id);
const itemBySlug = slug => { const hit = items.filter(i => i.slug === slug && i.gift); if (hit.length !== 1) throw new Error('선물 slug ' + slug + ' ' + hit.length); return hit[0].id; };
writeFileSync('content/canon/items.json', JSON.stringify({
  note: '물품 사전(재료·물고기·광석·고기·무기·마법·선물·음식 등). id는 지금 자료의 열쇠 그대로(한국어 이름, 한국어가 없으면 yuphastemple 영어 이름). koStatus: game·wiki·wiki-temp·unverified(yuphas-names 규칙). game8 = 게임 그림(assets/items/manifest.json), gift = 싸게 사는 선물 가격·위치(affordable-gifts.json).',
  rules: yn.rules, game8: pick(im, ['reviewed', 'scope', 'sources', 'fallbackValues']), affordable: pick(ag, ['reviewed', 'errors', 'priceRule', 'sources', 'otherCosts']), items }, null, 1) + '\n');

// 인물: id는 yuphastemple slug(육성 기록 열쇠). 순서는 people-display.json.
const ycChars = yc.characters;
const characters = Object.entries(pd).map(([ko, d]) => {
  const r = yn.people[ko], c = ycChars[r.slug], a = ag.people[ko];
  if (!c) throw new Error('yuphas-classes 인물 없음 ' + r.slug);
  const out = { id: r.slug, ...nameFields(r), gender: c.gender, unique: c.unique, ...(c.noRide ? { noRide: true } : {}), portrait: d.portrait, gifts: d.gifts };
  if (a) out.affordable = { cheap: a.cheap.map(itemBySlug), ...(a.owned ? { owned: a.owned.map(itemBySlug) } : {}), ...(a.reactions ? { reactions: Object.fromEntries(Object.entries(a.reactions).map(([s, v]) => [itemBySlug(s), v])) } : {}), ...pick(a, ['categoryNote', 'source']) };
  return out;
});
if (Object.keys(ycChars).length !== characters.length) throw new Error('인물 수 다름');
writeFileSync('content/canon/characters.json', JSON.stringify({ note: '인물 사전. id는 yuphastemple slug(육성 기록 열쇠). gifts = 비싼 선물 이름(people-display), affordable = 싸게 사는 선물(물품 id), gender·unique·noRide = 병종 고르기 규칙. 순서는 people-display.json.', characters }, null, 1) + '\n');
console.log(`기능 ${skills.length} · 병종 ${classes.length} · 물품 ${items.length} · 인물 ${characters.length}`);
