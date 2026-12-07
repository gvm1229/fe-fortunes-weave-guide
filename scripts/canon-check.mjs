// 정본 사전 검사(docs/canon-restructure-plan.md 1절·1단계 · 2026-12-04). 관문에서 가장 먼저 돈다(release.mjs fast·check 첫 단계, verify.mjs 첫 가져오기).
//   node scripts/canon-check.mjs
// 보는 것:
//   1. zod 모양(lib/canon/schema.ts)과 id 겹침
//   2. 참조 id가 실제로 있는지(인물 고유 병종·싼 선물, 병종 무기·특성·이동, 기능 별칭 겹침)
//   3. 그림 경로의 파일이 대소문자까지 그대로 있는지([U84] assets/·/yuphas/ 경로)
//   4. 재생성 자체 검사: 1단계가 대신하는 옛 파일을 정본에서 다시 만들어 지금 파일과 깊이 같은지(옛 파일은 지우기 전까지 정본과 같아야 한다).
//      전부: class-details.json · people-display.json · assets/classes/manifest.json · yuphas-classes.json · assets/items/manifest.json · affordable-gifts.json
//      일부(정본이 가진 칸만): yuphas-links.json 물품·인물·병종 · yuphas-names.json 인물·병종·물품·enOnly(usedIn 제외) · character-copy.json 인물 이름
//            · yuphas-images.json 기능 그림(skills)·물품 종류 그림(yuphasTypeIcon) · 기능 id 목록 = lib/check-state.ts SKILL_IDS(육성 기록 열쇠)
//   5. 참조 글 문법(lib/canon/refs.ts) 자체 시험(계산 참조 {build:…}·{exam:…}·경로 밖 표시 {class:id:other} 포함)
//   6. 루트판(content/canon/builds, 2단계): scripts/canon-builds-check.mjs — 모양·참조·낡은 참조·맨이름·[U91] 틀 끝맺음·옛 파일 재생성 다른 줄
//   7. 팀·영입 정본(content/canon/team.json·recruits.json, 3단계): scripts/canon-team-check.mjs — 모양·id·참조·맨이름·낡은 참조·융합 기준판·[U91] 팀 틀·옛 파일·화면 읽기 재생성 다른 줄
//   8. 훈련 정본(content/canon/training.json, 4단계): scripts/canon-training-check.mjs — 모양·id·기능 사전 training과 같은 묶음·참조 글·weekly-training.json 전부와 할 일 훈련 표 재생성 다른 줄
//   9. 골드 정본(content/canon/gold.json, 4단계): scripts/canon-gold-check.mjs — 모양·인물 id·참조 글·chapter-gold.json·purchase-plan.json 전부와 표시 자료 records 재생성 다른 줄
//   10. 할 일 장 정본(content/canon/chapters, 5단계): scripts/canon-chapters-check.mjs — 등록·옛 쪽 변환 = 표시 자료·옮기지 않은 스테이지 = 옛 파일·최소 수·옛 파일 직접 읽기 금지, 옮긴 스테이지는 모양·참조·ID·틀·트리 대조·대체·재생성·action-links, [U91] 허용 항목 뜻·숫자
//   11. 허용 목록(scripts/lib/migration-allow.mjs): 재생성 다른 줄 전부 = regen, 스냅숏 바뀐 줄 = snapshot(새 스냅숏 파일은 snapshotAdded 사본과 비교), 빠짐·남음 모두 실패
// release.mjs가 먼저 돌린 뒤 verify.mjs를 부를 때는 CANON_CHECK_DONE=1을 넘겨 같은 검사를 두 번 돌리지 않는다.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { SkillsFile, ClassesFile, ItemsFile, CharactersFile } from '../lib/canon/schema.ts';
import { loadCanon } from '../lib/canon/load.ts';
import { classDetailsFile, classManifestFile, yuphasClassesFile, peopleDisplayFile, itemManifestFile, affordableGiftsFile, yuphasLinkSections, yuphasNameSections } from '../lib/canon/legacy.ts';
import { parseRefs, missingRefs, plainText } from '../lib/canon/refs.ts';
import { SKILL_IDS } from '../lib/check-state.ts';
import { checkBuilds, checkRefText, checkCanonNoun } from './canon-builds-check.mjs';
import { checkTeam } from './canon-team-check.mjs';
import { checkTraining } from './canon-training-check.mjs';
import { checkGold } from './canon-gold-check.mjs';
import { checkChapters } from './canon-chapters-check.mjs';
import { checkAllow } from './lib/migration-allow.mjs';

if (process.env.CANON_CHECK_DONE === '1') console.log('건너뜀: 정본 사전 검사는 release.mjs 첫 단계에서 이미 돌았다(CANON_CHECK_DONE=1)');
else {
  const read = p => JSON.parse(readFileSync(p, 'utf8'));
  const canon = loadCanon();
  // 1. 모양
  for (const [name, schema] of [['skills', SkillsFile], ['classes', ClassesFile], ['items', ItemsFile], ['characters', CharactersFile]]) {
    const r = schema.safeParse(canon[name]);
    assert.ok(r.success, `content/canon/${name}.json 모양 오류:\n${r.success ? '' : r.error.issues.slice(0, 20).map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  }
  const skills = canon.skills.skills, classes = canon.classes.classes, items = canon.items.items, characters = canon.characters.characters;
  for (const [name, list] of [['skills', skills], ['classes', classes], ['items', items], ['characters', characters]]) {
    const seen = new Set(); for (const x of list) { assert.ok(!seen.has(x.id), `${name} id 겹침: ${x.id}`); seen.add(x.id); }
  }
  // 2. 참조
  const skillIds = new Set(skills.map(s => s.id)), skillKo = new Set(skills.map(s => s.ko)), classIds = new Set(classes.map(c => c.id)), itemIds = new Set(items.map(i => i.id));
  const skillWords = new Map();
  for (const s of skills) for (const w of [s.ko, s.short, ...(s.aliases || [])].filter(Boolean)) { assert.ok(!skillWords.has(w), `기능 이름·줄임말 겹침: ${w}`); skillWords.set(w, s.id); }
  for (const c of classes) {
    for (const w of [...(c.local?.weapons || []), ...(c.local?.traits || [])]) assert.ok(skillKo.has(w), `병종 ${c.id}의 무기·특성이 기능 사전에 없음: ${w}`);
    for (const w of [...(c.pick?.weapons || []), ...(c.pick?.moves || [])]) assert.ok(skillIds.has(w), `병종 ${c.id}의 고르기 무기·이동이 기능 id에 없음: ${w}`);
    if (c.pick) assert.ok(canon.classes.licenses.some(l => l.id === c.pick.license), `병종 ${c.id}의 증서가 없음: ${c.pick.license}`);
  }
  const koNames = new Set();
  for (const c of characters) {
    assert.ok(classIds.has(c.unique), `인물 ${c.id}의 고유 병종이 병종 사전에 없음: ${c.unique}`);
    assert.ok(!koNames.has(c.ko), `인물 한국어 이름 겹침: ${c.ko}`); koNames.add(c.ko);
    const a = c.affordable; if (a) for (const id of [...a.cheap, ...(a.owned || []), ...Object.keys(a.reactions || {})]) assert.ok(itemIds.has(id) && items.find(i => i.id === id).gift, `인물 ${c.id}의 싼 선물이 물품 사전(선물 가격 있음)에 없음: ${id}`);
  }
  // 3. 그림 경로(대소문자까지)
  const dirs = new Map(), entries = d => { if (!dirs.has(d)) dirs.set(d, new Set(existsSync(d) ? readdirSync(d) : [])); return dirs.get(d); };
  const exact = p => { let dir = '.'; for (const part of p.split('/')) { if (!entries(dir).has(part)) return false; dir += '/' + part; } return true; };
  const paths = new Set(), walk = v => { if (typeof v === 'string') { if (/^assets\/.+\.(?:webp|png|jpg|svg)$/.test(v)) paths.add(v); else if (/^\/yuphas\/.+\.(?:webp|png)$/.test(v)) paths.add('public' + v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(canon);
  const missing = [...paths].filter(p => !exact(p));
  assert.deepEqual(missing, [], `[U84] 정본의 그림 파일이 글자 그대로(대소문자까지) 없음:\n${missing.join('\n')}`);
  // 4. 재생성 자체 검사
  const plain = v => JSON.parse(JSON.stringify(v));
  const same = (file, made, label = file) => assert.deepStrictEqual(plain(made), read(file), `${label}이(가) 정본에서 다시 만든 것과 다르다. 정본(content/canon/)을 고치고 옛 파일도 같이 맞춘다.`);
  same('content/data/class-details.json', classDetailsFile(canon));
  same('content/data/people-display.json', peopleDisplayFile(canon));
  same('assets/classes/manifest.json', classManifestFile(canon));
  same('content/data/yuphas-classes.json', yuphasClassesFile(canon));
  same('assets/items/manifest.json', itemManifestFile(canon));
  same('content/data/affordable-gifts.json', affordableGiftsFile(canon));
  const links = read('content/data/yuphas-links.json'), madeLinks = yuphasLinkSections(canon);
  for (const k of ['items', 'people', 'classes']) assert.deepStrictEqual(plain(madeLinks[k]), links[k], `yuphas-links.json ${k}가 정본과 다르다`);
  const names = read('content/data/yuphas-names.json'), madeNames = yuphasNameSections(canon);
  const noUsed = o => Object.fromEntries(Object.entries(o).map(([k, { usedIn, ...rest }]) => [k, rest]));
  for (const k of ['people', 'classes', 'items', 'enOnly']) assert.deepStrictEqual(plain(madeNames[k]), noUsed(names[k]), `yuphas-names.json ${k}가 정본과 다르다`);
  const images = read('content/data/yuphas-images.json');
  for (const s of skills) assert.deepStrictEqual(s.yuphasIcons, images.skills[s.icon], `기능 ${s.id} 그림이 yuphas-images.json skills와 다르다`);
  for (const i of items) assert.equal(i.yuphasIcon ?? null, images.items[i.id]?.yuphasTypeIcon ?? null, `물품 ${i.id} 종류 그림이 yuphas-images.json과 다르다`);
  assert.deepEqual(new Set(skills.map(s => s.id)), new Set(SKILL_IDS), '기능 id 목록이 lib/check-state.ts SKILL_IDS(육성 기록 열쇠)와 다르다');
  const copy = read('content/character-copy.json');
  for (const name of [...Object.keys(copy.reasons), ...Object.keys(copy.routeReasons).map(k => k.split(':')[1])]) assert.ok(koNames.has(name), `character-copy.json 인물이 인물 사전에 없음: ${name}`);
  // 5. 참조 글 문법
  const sample = parseRefs('{c:esmeralda} {class:sentinel} 시험: {skill:spear:A} · {item:태양 열매:3} · {gold:1000} · {renown:6} · {lv:20} · {support:leda:3} {{그대로}}', '자체 시험');
  assert.equal(plainText(sample, canon), '에스메랄다 홀리 랜서 시험: 창술 A · 태양 열매 ×3 · 1,000G · 명성 6 · Lv20 · 레다 지원 3 {그대로}');
  assert.deepEqual(missingRefs(parseRefs('{c:nobody} {class:nothing} {skill:sword} {item:없는 물품}'), canon), ['person:nobody', 'class:nothing', 'item:없는 물품']);
  for (const bad of ['{c:}', '{skill:sword:Z}', '{gold:1,000}', '{x:1}', '{c:leda', 'a } b', '{support:leda:B}', '{support:leda:4}']) assert.throws(() => parseRefs(bad, '자체 시험'), undefined, `틀린 참조를 받아들임: ${bad}`);
  // 5단계 값·꼴 표식: 날짜·숫자 표식·신·링크·재료 단추, 꼴 표식은 정해진 값만
  assert.equal(plainText(parseRefs('{date:4/6} {n:Lv20~34} {god:칼라:1} {a:https://example.com/x|그림 출처} {mat:iron-sword:철의 검| 3개} {item:선더 소드|+ 2자루} {c:leda|link0} {skill:sword:A|short}'), canon), '4/6 Lv20~34 칼라 1 그림 출처 철의 검 3개 선더 소드 2자루 레다 검 A');
  for (const bad of ['{c:leda|x}', '{class:sentinel|link}', '{date:4-6}', '{gold:10|plain}', '{item:선더 소드|+}', '{a:https://x}', '{mat:iron-sword}']) assert.throws(() => parseRefs(bad, '자체 시험'), undefined, `틀린 참조를 받아들임: ${bad}`);
  // 계산 참조(2단계): 시험 기능 글과 루트판 병종
  assert.equal(plainText(parseRefs('{exam:charioteer} / {build:theodora/theodora:3.final} / {build:theodora/theodora:1.first}'), canon), '기마술 D · 궁술 C / 홀리 랜서 / 병사');
  assert.throws(() => plainText(parseRefs('{build:theodora/theodora:2.unknown}'), canon), /루트판 칸 없음/);
  assert.deepEqual(parseRefs('{class:sentinel:other}'), [{ t: 'class', id: 'sentinel', other: true }]);
  assert.throws(() => parseRefs('{class:sentinel:x}', '자체 시험'));
  // 맨이름 구멍(Fable 검토 44 L3): {n:}은 숫자가 있어야 하고 숫자 없는 강조는 {em:}, 글 그대로인 값 안의 맨이름도 잡는다
  for (const bad of ['{n:중급직}', '{n:명성}', '{em:Lv20}', '{em:}']) assert.throws(() => parseRefs(bad, '자체 시험'), undefined, `틀린 참조를 받아들임: ${bad}`);
  assert.equal(plainText(parseRefs('{em:명성}-레벨'), canon), '명성-레벨');
  for (const bad of ['{n:무우 5}', '{a:https://x.y|무우 보기}', '{mat:iron-sword:철의 검| 무우}', '{em:무우}']) assert.throws(() => checkRefText(canon, '자체 시험', '', bad), /맨이름/, `맨이름을 놓침: ${bad}`);
  assert.deepEqual(parseRefs('{build:dietrich/esmeralda:1.final}'), [{ t: 'build', route: 'dietrich', character: 'esmeralda', part: '1', field: 'final' }]);
  assert.deepEqual(missingRefs(parseRefs('{build:dietrich/esmeralda:1.final} {build:nowhere/nobody:2.final}'), canon), ['build-route:nowhere', 'build-person:nobody']);
  // 6. 루트판(2단계): scripts/canon-builds-check.mjs
  const diffs = [];
  const builds = checkBuilds(canon, diffs);
  // 7. 팀·영입 정본(3단계): scripts/canon-team-check.mjs
  const team = checkTeam(canon, diffs);
  // 8. 훈련 정본(4단계): scripts/canon-training-check.mjs
  const training = checkTraining(canon, diffs);
  // 9. 골드 정본(4단계): scripts/canon-gold-check.mjs
  const gold = checkGold(canon, diffs);
  // 9-1. [U91] 정본 손 글 끝맺음(6단계 6-7)
  const nounCells = checkCanonNoun(canon);
  // 10. 할 일 장 정본(5단계): scripts/canon-chapters-check.mjs
  const chapters = checkChapters(canon, diffs);
  // 11. 허용 목록(regen·snapshot): 모든 재생성 비교를 모은 뒤 한 번(scripts/lib/migration-allow.mjs)
  const allowed = checkAllow(diffs);
  console.log(`통과: 정본 사전 기능 ${skills.length} · 병종 ${classes.length} · 인물 ${characters.length} · 물품 ${items.length} · 그림 ${paths.size}개 · 옛 파일 6개 전부·4개 일부 재생성 같음 · 기능 id = SKILL_IDS · ${builds.summary} · ${team.summary} · ${training.summary} · ${gold.summary} · ${chapters.summary} · ${allowed} (${process.uptime().toFixed(1)}초)`);
}
