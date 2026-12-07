// 할 일 장 정본 검사(docs/canon-restructure-plan.md 5단계 계획 '새 검사', 2026-12-04 공통 기반). scripts/canon-check.mjs가 부른다.
// 7단계(2026-12-07): 모든 스테이지가 장 파일이고 옛 파일(react-content·playbook·derived/checklist·display-overrides)을 지웠다. 옛 쪽 대조(옛 1·2·4번, 5번의 트리·ID·대체·playbook 대조)를 지우고 정본 자체 검사만 남겼다.
//   0. 등록: schema.ts CHAPTER_FILES = load.ts CHAPTER_STAGES
//   3. 최소 수(화면 자료 chapterView 기준): 묶음 748·할 일 1,966·골드 블록 55·'막타 배분' 109·'지원 집중' 24
//   5. 스테이지마다: zod·참조 글(문법·id·맨이름)·ID(기준 목록에 활성으로 있음, 묶음·할 일 id 겹침 없음)·틀 이름표 집합·[U91] 틀 결과·화면 장·블록 순서 = 장 파일·표시 대체 줄 새 트리 글 = 대체 글·지도 단추 자리·action-links 정확히
//      ·[U91] 손 글 명사형(사용자 결정 12-05 1번, handTexts 전부를 틀 글과 같은 끝맺음 검사로)
//   6. [U91] 허용 항목(이유에 [U91])의 전·후 줄은 참조 묶음(인물·병종·기능+등급·물품)과 숫자 묶음이 같다(Fable 계획 검토 3)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ChapterFile, ChapterGroup, CHAPTER_FILES } from '../lib/canon/schema.ts';
import { CHAPTER_STAGES, ROTATION } from '../lib/canon/load.ts';
import { treeText } from '../lib/canon/derive.mjs';
import { chapterView } from '../lib/canon/views.ts';
import { playbookGroups, actionLinksOf, stageRoute, stagePart } from '../lib/canon/legacy-chapters.ts';
import { TASK_TEMPLATES, groupLines } from '../lib/canon/templates/tasks.ts';
import { hasMapLink } from '../lib/map-target.ts';
import { bareNames } from '../lib/canon/names.ts';
import { parseRefs, plainText } from '../lib/canon/refs.ts';
import { checkRefText, nounOnly, notNoun } from './canon-builds-check.mjs';

const read = p => JSON.parse(readFileSync(p, 'utf8'));
const GODS = new Set(Object.keys(read('assets/gods/manifest.json').portraits));
/** 글 속 참조 묶음과 숫자 묶음([U91] 바뀜 확인). 맨글이면 이름을 이름 사전으로 찾는다. */
export function meaning(text, canon) {
  const refs = bareNames(text, canon).map(h => h.ref).sort();
  const nums = (text.match(/\d[\d,]*/g) || []).map(n => n.replace(/,/g, '')).sort();
  return JSON.stringify({ refs, nums });
}

/** 장 파일 손 글 전부(사용자 결정 12-05 1번, [U91]): [경로, 참조 글, 맨글]. 열쇠·주소·id·속성 칸은 빼고, 표시 대체 글(plain 줄 text·displayTitle·plainNotes text)·tree 글 조각·그림 alt(화면 읽기 글 = 캡션, Fable 검토 50 L2)는 넣는다. */
const HAND_SKIP = new Set(['id', 'kind', 'stage', 'type', 'gen', 'line', 'cat', 'href', 'src', 'url', 'zoom', 'aria', 'args', 'c', 'targets', 'bare', 'category', 'map', 'tag', 'attrs']);
export function* handTexts(canon, stage) {
  const where = `content/canon/chapters/${stage}.json`;
  function* walk(v, at) { if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* walk(v[i], `${at}[${i}]`); else if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) if (!HAND_SKIP.has(k)) yield* walk(x, `${at}.${k}`); } else if (typeof v === 'string' && v.trim()) yield [at, v, plainText(parseRefs(v, `${where} ${at}`), canon)]; }
  yield* walk(canon.chapters[stage].chapters, 'chapters');
}

/** 지원 집중 줄의 '이미 영입한 {c:…}·…는 제외' 절(대상이 아니라 뺄 인물, 스테이지 8 세오도라 1부 9장 theo-08·11장 theo-10). */
const EXCLUDED_ONLY = /이미 영입한 (?:\{c:[^}]+\}·?)+는 제외/g;
export function checkChapters(canon) {
  // 0. 등록
  assert.deepEqual([...CHAPTER_FILES], [...CHAPTER_STAGES], 'schema.ts CHAPTER_FILES와 load.ts CHAPTER_STAGES가 다르다');
  // 0-2. [U91] 끝맺음 자체 시험(Fable 검토 50 M1·L1): 괄호 꼬리·닫는 괄호 뒤 끝맺음은 잡고, 끝이 다·함·요인 명사(필요·소요·보관함·사전 이름)는 통과
  for (const bad of ['남지 않는다(altema)', '확인한다(1곳)', '열린다(Game8)', '준비한다(A)(B).', '「보관한다」', '갑니다', '돌아와요', '확인 · 지킨다(초안, 미검증)',
    '기준판으로 선택(탈것 유대 레벨은 카이 루트에만 있다)', '확인(게임에서 확인한다).', '준비한다(A(B))', '확인(A(B 확인한다))', '선택(A)(B한다)']) assert.ok(notNoun(bad).length, `[U91] 끝맺음 검사가 놓친다: ${bad}`);
  for (const ok of ['재완료 필요', '각 1턴 소요', '보관함', '주요', '선택(카이 루트에만 있음)', '확인(A(B 미확인))', '없음(altema)', '확인(미확인)', '2부 완료가 조건', '전투 담당(1곳).'])
    assert.deepEqual(notNoun(ok), [], `[U91] 끝맺음 검사가 명사형을 잘못 잡는다: ${ok}`);
  // 참조가 글 끝에 오면 이름이 끝맺음 자리에 온다: 사전의 이름 중 끝이 다·함·요인 것({c:leda} 레다 등)은 모두 통과해야 한다
  for (const n of [...canon.characters.characters, ...canon.classes.classes, ...canon.items.items, ...canon.skills.skills].map(x => x.ko).filter(n => n && /(?:다|함|요)$/.test(n)))
    assert.deepEqual(notNoun(`확인 대상 ${n}`), [], `[U91] 끝맺음 검사가 이름을 끝맺음으로 잡는다: ${n}(canon-builds-check NOUN_FINAL에 더한다)`);
  // 0-1. 모양 자체 시험(Fable 검토 44 L6): 틀 줄에 손 글 칸, 없는 틀, 훈련 묶음의 people은 막는다
  const g0 = { kind: 'group', id: 'x', title: 't', notes: [] };
  for (const [name, bad] of [['틀 줄 + text', { ...g0, gen: 'army', actions: [{ id: 'a', inheritLegacy: false, line: 'action', text: 'x' }] }], ['틀 줄 + plain', { ...g0, gen: 'army', actions: [{ id: 'a', inheritLegacy: false, line: 'action', plain: true }] }],
    ['손 글 cat 없음', { ...g0, actions: [{ id: 'a', inheritLegacy: false, text: 'x' }] }], ['없는 틀', { ...g0, gen: 'nope', actions: [] }], ['훈련 묶음 people', { ...g0, people: [{ c: 'leda' }], notes: [{ type: 'training' }], actions: [] }]])
    assert.ok(!ChapterGroup.safeParse(bad).success, `장 파일 모양 검사가 틀린 묶음을 받아들인다: ${name}`);
  // 3. 최소 수(화면이 읽는 것: 장 정본 chapterView·playbookGroups)
  const pb = { groups: CHAPTER_STAGES.flatMap(st => playbookGroups(canon, st)) }, ck = { stages: CHAPTER_STAGES.map(id => ({ id, chapters: chapterView(id, canon).chapters })) };
  const groups = pb.groups.length, actions = pb.groups.reduce((s, g) => s + g.actions.length, 0);
  let gold = 0, finish = 0, support = 0;
  const rows = nodes => { for (const n of nodes) { if (typeof n === 'string') continue; const kids = n.children.filter(x => typeof x !== 'string');
    if (n.tag === 'tr' && kids[0]?.tag === 'th') { const t = treeText(kids[0].children); if (t === '막타 배분') finish++; if (t === '지원 집중') support++; }
    rows(n.children); } };
  for (const st of ck.stages) for (const ch of st.chapters) for (const b of ch.blocks) { if (/^gold-/.test(b.id)) gold++; rows(b.notes); }
  assert.ok(groups >= 748 && actions >= 1966 && gold >= 55 && finish >= 109 && support >= 24, `할 일 화면 자료 수가 너무 적다(묶음 ${groups}·할 일 ${actions}·골드 ${gold}·막타 배분 ${finish}·지원 집중 ${support})`);
  // 5. 스테이지마다
  const baseline = read('content/canon/ids-baseline.json').ids, links = read('content/action-links.json');
  let lines = 0, refs = 0, gens = 0, hand = 0;
  for (const stage of CHAPTER_STAGES) {
    const file = canon.chapters[stage], where = `content/canon/chapters/${stage}.json`;
    // [U93] 사용자 결정 12-07: 1부 골드 블록은 장 번호만(1~3장도 3부와 같은 gold.json 표 꼴, 임시 손 글 hand·5장 예시 줄 example 없음), 1~3장 골드 블록이 있다.
    // [U94] 사용자 결정 12-07: 지원 집중 줄 대상은 모두 얼굴 단추. 장 파일에는 얼굴 없음 표시 bare가 없다(화면 얼굴 하나는 render-text [U94]). zod(strict)보다 먼저 봐서 규칙 번호로 실패한다.
    const blocksOf = kind => (file.chapters || []).flatMap(ch => (ch.blocks || []).filter(b => b.kind === kind));
    if (stagePart(stage) === '1') {
      const golds = blocksOf('block').flatMap(b => (b.notes || []).filter(n => n.type === 'gold').map(n => [b.id, n]));
      for (const [id, n] of golds) assert.deepEqual(Object.keys(n).sort(), ['chapter', 'type'], `[U93] ${where} ${id}: 1부 골드 블록은 gold.json 장 표 꼴(type·chapter만, hand·example 없음)`);
      for (const c of [1, 2, 3]) assert.ok(golds.some(([, n]) => n.chapter === c), `[U93] ${where}: 1부 ${c}장 골드 블록(gold.json 표 꼴)이 없다`);
    }
    for (const g of blocksOf('group')) for (const n of g.notes || []) if (n.type === 'handoff') for (const row of n.support || []) assert.ok(!('bare' in row), `[U94] ${where} ${g.id}: 지원 집중 대상 칸에 얼굴 없음 표시(bare) 금지(화면 얼굴은 scripts/render-text.mjs [U94]가 봄)`);
    // 지원 집중 줄 빈 대상 칸(레다 1부 5장 leda-03, 스테이지 7, Fable 검토 53 L2): 줄 글에 인물 참조가 없을 때만(인물을 말하면서 대상 단추를 빼지 않게)
    //   예외(스테이지 8 세오도라 1부 9장 theo-08·11장 theo-10): '이미 영입한 {c:…}·{c:…}는 제외' 절의 인물은 대상이 아니라 뺄 인물이라 세지 않는다(EXCLUDED_ONLY)
    for (const g of blocksOf('group')) for (const n of g.notes || []) if (n.type === 'handoff') for (const row of n.support || []) if (!row.targets.length) assert.ok(!/\{c:/.test(row.text.replace(EXCLUDED_ONLY, '')), `${where} ${g.id}: 지원 집중 대상 칸이 비었는데 줄 글에 인물 참조가 있다(대상 단추로 적는다)`);
    const r = ChapterFile.safeParse(file);
    assert.ok(r.success, `${where} 모양 오류:\n${r.success ? '' : r.error.issues.slice(0, 20).map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
    assert.equal(file.stage, stage, `${where}: stage 칸이 파일 이름과 다르다`);
    // 참조 글(글 칸 전부. 열쇠·주소·id 칸은 뺀다)
    const SKIP = new Set(['id', 'kind', 'stage', 'type', 'gen', 'line', 'cat', 'href', 'src', 'url', 'zoom', 'alt', 'aria', 'args', 'c', 'targets', 'bare', 'category', 'map', 'tag', 'attrs', 'displayTitle', 'plainNotes']);
    // 문서 단추 label은 참조 글로 그리므로 검사한다(Fable 검토 44 L11: 지도 칸 map만 뺌). 신 이름은 신 그림 목록에 있어야 한다(L3).
    const walkText = (v, at) => { if (Array.isArray(v)) v.forEach((x, i) => walkText(x, `${at}[${i}]`)); else if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) walkText(x, `${at}.${k}`); } else if (typeof v === 'string') { refs += checkRefText(canon, where, at, v).refs; for (const k of parseRefs(v, `${where} ${at}`)) if (k.t === 'god') assert.ok(GODS.has(k.name), `${where} ${at}: 신 그림 목록(assets/gods/manifest.json)에 없는 신: {god:${k.name}}`); } };
    walkText(file.chapters, 'chapters');
    // [U91] 손 글도 명사형(사용자 결정 12-05 1번): 할 일·묶음 제목·주의·문단·목록·표·시작 요약·점검·tree 글 조각·표시 대체 글 전부, 틀 글과 같은 끝맺음 검사(canon-builds-check notNoun)
    for (const [at, , text] of handTexts(canon, stage)) { nounOnly(text, `${where} ${at}`, '장 파일 손 글'); hand++; }
    // 골드 갈래 = 스테이지(Fable 검토 48 L3): war(2부 공통 표·규칙)는 2부 스테이지에만, chapter·war 없는 규칙(1부·3부, 그 스테이지 루트의 gold.json)은 1부·3부 스테이지에만
    for (const ch of file.chapters) for (const b of ch.blocks) if (b.kind === 'block') for (const n of b.notes) if (n.type === 'gold' || n.type === 'gold-rule')
      assert.equal(n.war === true, stagePart(stage) === '2', `${where} ${b.id || b.title}: 골드 블록 갈래(${n.war ? 'war' : '1부·3부'})가 스테이지(${stagePart(stage)}부)와 맞지 않다`);
    // 틀 인자 = 정본 값(Fable 검토 51 M2): 레벨 설정(xp-review) level·renown은 같은 장 '전직 준비 점검'의 '다음 시험' 권장 값과 같다(준비도 ready는 루트판을 직접 읽음)
    for (const ch of file.chapters) { const next = ch.blocks.flatMap(b => b.kind === 'block' ? b.notes.filter(n => n.type === 'progression') : []).flatMap(n => n.rows).find(r => r.heads.includes('다음 시험'));
      for (const g of ch.blocks) if (g.kind === 'group' && g.gen === 'xp-review') assert.equal(`권장 {lv:${g.args.level}} · {renown:${g.args.renown}}`, next?.text, `${where} ${g.id}: 레벨 설정 틀 인자(level·renown)가 같은 장 점검 '다음 시험' 권장 값과 다르다`); }
    // ID: 기준 목록에 활성으로 있다(새 ID는 node scripts/ids-check.mjs --add로 기준 목록에 더한 뒤에만, 부모·inheritLegacy·순서 보존은 ids-check). 옛 playbook 대조는 7단계에 지움.
    const made = playbookGroups(canon, stage);
    for (const g of made) for (const id of [g.id, ...g.actions.map(a => a.id)]) assert.ok(baseline[id] && !baseline[id].retired, `${where}: ID 기준 목록에 활성으로 없는 ID: ${id}`);
    // 틀 이름표 집합·[U91] 틀 결과
    for (const ch of file.chapters) for (const g of ch.blocks) { if (g.kind !== 'group' || !g.gen) continue; gens++;
      const t = TASK_TEMPLATES[g.gen]; assert.ok(t, `${where} ${g.id}: 없는 틀 ${g.gen}`);
      const { labels, title } = groupLines(g, canon, stageRoute(stage)), written = g.actions.filter(a => a.line !== undefined).map(a => a.line);
      assert.deepEqual([...written].sort(), [...labels].sort(), `${where} ${g.id}: 틀 ${g.gen} 이름표 집합(${labels})과 적힌 이름표(${written})가 다르다`);
      if (title) nounOnly(title, `${where} ${g.id} 제목`); }
    // 봉사 신 순서는 루트판 service 한 칸(6단계 6-1)이라 장 파일 묶음끼리 같은지 볼 필요가 없다. 장 파일에 옛 순서 인자가 남으면 실패.
    for (const g of file.chapters.flatMap(ch => ch.blocks)) if (g.kind === 'group' && /^service/.test(g.gen || '')) for (const k of ['first', 'rest', 'gods', 'left']) assert.ok(g.args?.[k] === undefined, `${where} ${g.id}: 봉사 신 순서 인자 ${k}는 루트판 service 칸에 둔다(6단계 6-1)`);
    // '교대·투자' 주의 줄(6단계 6-2): 장 파일 원본에는 빈 글만(글은 불러올 때 루트판 summaries['1']에서 채움, lib/canon/load.ts)
    { const raw = JSON.parse(readFileSync(`content/canon/chapters/${stage}.json`, 'utf8')); let rot = 0;
      const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (Array.isArray(v.items)) v.items.forEach((t, i) => { if ((Array.isArray(v.category) ? v.category[i] : v.category) === ROTATION) { assert.equal(t, '', `${where}: '교대·투자' 주의 줄은 빈 글로 둔다(루트판 summaries['1']에서 채움)`); rot++; } }); Object.values(v).forEach(walk); } };
      walk(raw); if (/^(theodora|leda|dietrich|cai)-plan$/.test(stage)) assert.ok(rot >= 12, `${where}: '교대·투자' 주의 줄이 너무 적다(${rot})`); }
    const view = chapterView(stage, canon);
    // 화면 장 = 장 파일 장(블록마다, 2026-12-05): 묶음 제목의 'N구간'·'N장'이 아니라 장 파일 위치가 장을 정한다(장 사이로 옮긴 묶음이 제목 때문에 옛 장에 남지 않게)
    const fileSeq = file.chapters.flatMap(ch => ch.blocks.map(b => `${ch.title}|${b.id || ''}`)), viewSeq = view.chapters.flatMap(ch => ch.blocks.map(b => `${ch.title}|${b.id.startsWith(`${stage}-source-`) ? '' : b.id}`));
    assert.deepEqual(viewSeq, fileSeq, `${where}: 화면 장·블록 순서가 장 파일과 다르다(장은 장 파일 위치가 정한다)`);
    // 표시 대체 줄: 새 트리 글 = 대체 글(맨글)
    // 금액 뒤 조사 앞 빈칸은 옛 변환이 금액 span 뒤에 넣는 것이라 비교에서 뺀다(스테이지 9 dietrich-plan '8,000G로', 화면은 대체 글 그대로)
    const plainText0 = new Map(made.flatMap(g => g.actions.filter(a => a.plain).map(a => [a.id, a.text]))), norm = t => t.replace(/\s+/g, ' ').replace(/(\d[\d,]*G) (?=[가-힣])/g, '$1').trim();
    for (const ch of view.chapters) for (const blk of ch.blocks) for (const [id, nodes] of Object.entries(blk.actions)) if (plainText0.has(id)) assert.equal(norm(treeText(nodes)), norm(plainText0.get(id)), `${where} ${id}: 표시 대체 줄의 새 트리 글이 대체 글과 다르다`);
    // 지도 대상은 주의 글 안 지도 단추(data-map-link)만 쓴다(components/tasks.tsx, yuphas-links-check와 같음).
    // 위 비교의 전제: 지도 단추는 주의 글에만 있고 제목·할 일 줄에는 없다(Fable 검토 46 L2)
    for (const b of view.chapters.flatMap(ch => ch.blocks)) assert.ok(![...b.heading, ...Object.values(b.actions).flat()].some(hasMapLink), `${where} ${b.id}: 제목·할 일 줄에 지도 단추(data-map-link)가 있다(지도 대상 비교는 주의 글 단추만 본다)`);
    // action-links
    const mine = actionLinksOf(canon, stage), theirs = Object.fromEntries(Object.entries(links).filter(([, v]) => v.startsWith(`/${stageRoute(stage)}/${stagePart(stage)}/`)));
    assert.deepEqual(mine, theirs, `${where}: action-links(장 정본으로 만든 것)이 content/action-links.json과 다르다`);
    lines += made.reduce((s, g) => s + g.actions.length, 0);
  }
  // 5-0. 스테이지끼리 같은 블록(Fable 검토 44 M5): 2부 골드 규칙 문장·골드 표 글은 gold.json warScreen 한 벌이라 같다.
  //      시작 요약 글(intro·문서 단추)은 레다·카이 2부가 같은 글이라 옮긴 파일끼리 같아야 한다. 세오도라 2부는 첫 완료 보관 글이 다르고,
  //      디트리히 2부는 첫 보관 스킵 없이 1장부터 직접 진행하는 글이다([U74], Fable 검토 46 M1, rules-check [U74]가 그 글을 본다).
  const carries = CHAPTER_STAGES.filter(st => /^(leda|cai)-war-plan$/.test(st)).map(st => [st, JSON.stringify(canon.chapters[st].chapters.flatMap(c => c.blocks).flatMap(b => b.kind === 'block' ? b.notes.filter(n => n.type === 'carry').map(n => [n.intro, n.docs]) : []))]);
  for (const [st, v] of carries) assert.equal(v, carries[0][1], `${st}: 2부 시작 요약 글(intro·문서 단추)이 ${carries[0][0]}와 다르다(레다·카이 공통 글)`);
  // 5-1. [U91] 틀의 모든 갈래(틀마다 branches 인자 × 루트판 4개, Fable 검토 44 L9). 묶음 제목은 장 파일 손 글이고 틀 줄만 본다.
  let branchLines = 0;
  for (const [name, t] of Object.entries(TASK_TEMPLATES)) { assert.ok(t.branches.length, `틀 ${name}에 갈래 인자(branches)가 없다`);
    for (const args of t.branches) for (const route of Object.keys(canon.builds)) { if (args.route !== undefined && args.route !== route) continue; const out = t.make(args, canon, route);
      for (const l of out.lines) { assert.ok(t.lines.includes(l.line), `틀 ${name}이 목록 밖 이름표를 낸다: ${l.line}`); nounOnly(l.text, `틀 ${name} ${JSON.stringify(args)} ${route} ${l.line}`); branchLines++; } if (out.title) nounOnly(out.title, `틀 ${name} 제목`); } }
  // 6. [U91] 허용 항목의 뜻·숫자
  const allow = read('content/canon/migration-allow.json');
  let u91 = 0;
  // 이유가 [U91]인 항목은 전·후가 둘 다 있어야 한다(Fable 검토 44 L9: 한쪽만 있으면 뜻·숫자 비교를 건너뛰게 되므로 실패)
  for (const e of allow.snapshot) { if (!/\[U91\]/.test(e.reason || '')) continue; assert.ok(e.before != null && e.after != null, `[U91] 허용 항목은 before·after가 둘 다 있어야 한다: ${e.path}`); u91++;
    assert.equal(meaning(e.after, canon), meaning(e.before, canon), `[U91] 허용 항목의 참조·숫자 묶음이 다르다(뜻·숫자는 그대로여야 한다): ${e.path} ${JSON.stringify(e.before)} → ${JSON.stringify(e.after)}`); }
  return { summary: `할 일 장 정본 ${CHAPTER_STAGES.length}개 스테이지(할 일 ${lines}줄·틀 묶음 ${gens}·참조 ${refs})·화면 자료 묶음 ${groups}·할 일 ${actions}·골드 ${gold}·막타 배분 ${finish}·지원 집중 ${support}·[U91] 손 글 ${hand}칸 명사형·[U91] 틀 갈래 ${branchLines}줄·[U91] 허용 ${u91}` };
}
