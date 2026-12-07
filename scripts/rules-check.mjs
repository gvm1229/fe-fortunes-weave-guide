// 사용자 규칙(docs/user-rules.md) 중 자료로 검사할 수 있는 것. verify.mjs가 불러온다.
// 각 검사 앞의 [Uxx]·[Pxx]는 규칙 문서의 번호다. 규칙 문서의 '검사' 칸에 적힌 파일에는 그 번호가 반드시 있어야 한다(맨 아래 검사).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { weeklyModel } from '../lib/canon/templates/training.ts';
import { loadCanon } from '../lib/canon/load.ts';
import { handoffCore } from '../lib/canon/legacy-builds.ts';
import { canonRead, canonText } from './lib/canon-read.mjs';
import { routeRosterView, trainingView } from '../lib/canon/views.ts';
import { spaced } from '../lib/canon/templates/team.ts';
import { treeText } from '../lib/canon/derive.mjs';
// 루트판이 맡은 옛 파일(phase-goals·training-priorities·unit-readiness·roster-selection·roster-plan·cai-charioteer·class-path-reasons)은 루트판에서 만든 자료를 읽는다(2026-12-04 2단계, scripts/lib/canon-read.mjs). 나머지는 파일 그대로.
const read = f => canonRead(f);
const walk = (d, ext) => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name), ext) : ext.some(x => e.name.endsWith(x)) ? [join(d, e.name).replaceAll('\\', '/')] : []);

// [U01] 이름은 Cai(카이)다. 'Kai' 이름과 'kai' 루트 ID를 쓰지 않는다. 예외: 옛 기록을 옮기는 lib/check-state.ts, 'Kai 아님'이라는 설명.
for (const f of [...walk('app', ['.ts', '.tsx', '.css']), ...walk('components', ['.ts', '.tsx']), ...walk('lib', ['.ts', '.tsx']), ...walk('content/data', ['.json']), ...walk('content/canon', ['.json']), 'content/derived/presentation.json', '할 일 화면 자료']) {
  if (f === 'lib/check-state.ts') continue;
  // 할 일 화면 자료는 화면이 읽는 것(5단계: 옮긴 스테이지는 장 정본에서 만든 것, scripts/lib/canon-read.mjs)
  const t = (f === '할 일 화면 자료' ? canonText('content/derived/checklist.json') : readFileSync(f, 'utf8')).replace(/\(Kai 아님\)/g, '');
  const m = t.match(/.{0,30}(?:\bKai\b|["'/]kai["'/-]|\bkai-(?:plan|part|route)).{0,30}/);
  assert.ok(!m, `[U01] ${f}: Kai/kai 남음 «${m?.[0]}»`);
}

// [U03] 세오도라 최종 병종 홀리 랜서, 그 앞은 가디언. 두 병종 모두 백마술 숙련이 필요하다고 적혀 있다.
{ const manifest = read('assets/classes/manifest.json').classes;
  for (const c of ['홀리 랜서', '가디언']) assert.ok(manifest[c]?.weapons?.includes('백마술'), `[U03] ${c} 무기에 백마술`);
  const paths = JSON.stringify(read('content/source/react-content.json').people.filter(p => p.name === '세오도라'));
  assert.ok(paths.includes('가디언') && paths.includes('홀리 랜서'), '[U03] 세오도라 경로에 가디언·홀리 랜서'); }

// [U07] 팀 화면 탭은 정확히 이 셋, 이 순서다(2026-11-27: 비교 근거 탭은 docs/reference/team-comparison.md로).
{ const t = readFileSync('components/team.tsx', 'utf8').match(/const tabs=\[(.*?)\] as const/)?.[1] || '';
  assert.deepEqual([...t.matchAll(/'([^']+)'\]/g)].map(m => m[1]), ['최종 25인', '백마술', '루트 편성'], '[U07] 팀 화면 탭');
  assert.ok(existsSync('docs/reference/team-comparison.md'), '[U07] 옮긴 비교 근거 문서'); }

// [U13] 카이 루트 알렉산드라는 전차병이 아니다(고유 탈것은 비행 병종에서만).
{ const c = read('content/cai-charioteer.json'); assert.ok(!Object.keys(c.people).includes('알렉산드라'), '[U13] 알렉산드라 전차병 아님'); }

// [U14] 그림이 있는 말은 공식 게임 그림을 쓴다. 공식 그림을 못 찾은 11개만 일반 그림이다(새로 늘지 않는다).
{ const items = Object.entries(read('assets/items/manifest.json').items), noArt = items.filter(([, v]) => !v.file).map(([k]) => k).sort();
  assert.deepEqual(noArt, ['코끼리병 시험 증표', '무사의 목걸이', '대제의 복대', '요도의 코등이', '신철의 안장', '어둠의 결정', '삼차의 창', '전생의 연화', '심판의 천칭', '환상의 긴지', '차축 부품'].sort(), '[U14] 공식 그림 없는 물품 목록이 바뀜');
  for (const [k, v] of items) if (v.file) { assert.ok(existsSync(v.file), `[U14] ${k} 그림 파일`); assert.ok(/^https?:\/\//.test(v.source || ''), `[U14] ${k} 그림 출처`); } }

// [U20] 인물은 조건이 쉬운 루트에서 영입한다. 디에고는 세오도라(지원 2, 레다는 3).
{ const p = read('content/data/recruit-all-plan.json'), rr = p.pairCoverage?.routeRoster || p.routeRoster;
  assert.ok(rr.theodora.includes('디에고'), '[U20] 디에고 세오도라 영입');
// [U23] 알렉산드라는 스탯 융합을 위해 두 루트 이상에서 영입한다. 이오는 탈것을 보존할 수 있는 루트에만(verify.mjs '이오 없음').
  assert.ok(Object.values(rr).filter(l => l.includes('알렉산드라')).length >= 2, '[U23] 알렉산드라 두 루트 이상');
// [U22] 누조는 네 루트 모두 영입한다(레빈 소드).
  for (const r of ['theodora', 'leda', 'dietrich', 'cai']) assert.ok(rr[r].includes('누조'), `[U22] ${r} 누조 영입`); }

// [U22] 게임 용어는 고기·연회다(만찬·식사 연회·meat·feast 금지).
{ const text = t => Array.isArray(t) ? t.map(text).join(' ') : typeof t === 'string' ? t : t && typeof t === 'object' ? ('tag' in t ? text(t.children) : Object.entries(t).filter(([k]) => !/^(id|ref|key|src|href|kind)$/.test(k)).map(([, v]) => text(v)).join(' ')) : '';
  const t = text(canonRead('content/derived/checklist.json')); for (const w of ['만찬', '식사 연회', '\\bmeat\\b', '\\bfeast\\b']) { const m = t.match(new RegExp('.{0,30}' + w + '.{0,30}', 'i')); assert.ok(!m, `[U22] 할 일에 '${w}': ${m?.[0]}`); } }

// [U30] 공유 미리보기 그림은 시간 경과 전 초상화만. 메타 정보는 /og.png 하나만 가리킨다.
{ const lay = readFileSync('app/layout.tsx', 'utf8'), gen = readFileSync('scripts/make-og-image.mjs', 'utf8');
  assert.ok(/url: '\/og\.png'/.test(lay) && !/post-timeskip/.test(lay), '[U30] 공유 그림 = /og.png');
  assert.ok(existsSync('public/og.png') && statSync('public/og.png').size > 10000, '[U30] public/og.png 있음');
  assert.ok(!/post-timeskip/.test(gen.replace(/\/post-timeskip\/\.test\(p\)/, '')) && /pre-timeskip/.test(gen), '[U30] 생성기는 시간 경과 전 그림만');
  assert.ok(gen.includes("['cai', 'dietrich', 'theodora', 'leda']") && /카이·디트리히·세오도라·레다/.test(lay), '[U30] 공유 그림 순서 = 오벨리스크 순서'); }

// [U31] "X가 X 위치입니다"·"X(X)" 같은 말 되풀이 금지. 할 일·표시·덮어쓰기·문서 전부.
{ const text = t => Array.isArray(t) ? t.map(text).join(' ') : typeof t === 'string' ? t : t && typeof t === 'object' ? ('tag' in t ? text(t.children) : Object.values(t).map(text).join(' ¦ ')) : '';
  const places = { 할일: canonRead('content/derived/checklist.json'), 표시: read('content/derived/presentation.json'), 덮어쓰기: canonRead('content/display-overrides.json'), 문서: Object.values(read('content/derived/documents.json')).map(v => v.body) };
  for (const [k, v] of Object.entries(places)) { const t = text(v);
    const a = t.match(/([가-힣][가-힣 ]{0,15}[가-힣])\(\1\)/), b = t.match(/(?<![가-힣])([가-힣][가-힣 ]{1,12}?)(?:가|이|는|은) \1(?:이?다|입니다)/);
    assert.ok(!a, `[U31] ${k} 같은 말 괄호: ${a?.[0]}`); assert.ok(!b, `[U31] ${k} 같은 말 되풀이: ${b?.[0]}`); } }

// [U36] 지원 대화 순서 잠금은 줄마다 근거(확인 여부 표시)가 있고, 출처 목록에 주소가 있다. 근거 열과 '## 근거' 절은 파일(content/notes)에만 두고 화면에서 뺀다(2026-11-27, docs/reference/support-evidence.md).
{ const md = readFileSync('content/notes/support-pairs-by-route.md', 'utf8'), sec = md.split('## 순서 잠금')[1].split('\n## ')[0];
  const rows = sec.split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| 순서') && !l.startsWith('|---'));
  assert.ok(rows.length >= 8, '[U36] 순서 잠금 줄 수');
  for (const r of rows) { const c = r.split('|').map(s => s.trim()); assert.ok(/^(확인|공동체 자료|초안)/.test(c[3]), `[U36] 근거 표시 없음: ${c[1]}`); }
  assert.ok((sec.match(/\]\(https:\/\//g) || []).length >= 4, '[U36] 출처 주소');
  const doc = readFileSync('components/documents.tsx', 'utf8'); assert.ok(doc.includes('(근거|출처)') && readFileSync('lib/documents.ts', 'utf8').includes('evidenceSections('), '[U36] 문서 화면이 근거 절(lib/documents.ts evidenceSections)·근거 열을 거른다'); assert.ok(existsSync('docs/reference/support-evidence.md'), '[U36] 옮긴 근거 문서'); }

// [U20] 영입 루트는 조건(명성·지원)이 가장 쉬운 곳. 더 쉬운 루트가 있는데 다른 루트에 둔 인물은 이유(대화 상대·융합·지참품 등)를 적는다.
{ const p = read('content/data/recruit-all-plan.json'), g = read('content/data/recruitment-gates.json').characters, cost = x => (+x.fame || 0) * 10 + (+x.sup || 0);
  for (const a of p.assignments) { const gr = g[a.name]?.routes; if (!gr?.[a.route]) continue; const min = Math.min(...Object.values(gr).map(cost));
    if (cost(gr[a.route]) > min) assert.ok((a.reason || '').length >= 20 && /대화|융합|능력|지참|선더|실전|동석|보완|외전|상대|한정|보려면/.test(a.reason), `[U20] ${a.name}: 더 쉬운 루트가 있는데 이유 없음`); }
// [U41] 한 인물은 한 루트. 여러 루트 영입은 중복 목록(목적 적음)이나 지원 대화 추가 영입(extraRecruits, 대화 이름 적음)에 있어야 한다. 울턴드는 던전 반복 루트 전부(verify.mjs).
  const rr = p.pairCoverage.routeRoster, dup = new Set(p.duplicates.filter(d => d.purpose).map(d => d.name)), extra = new Set(Object.values(p.pairCoverage.extraRecruits).flat().filter(e => e.for?.length).map(e => e.name));
  const count = {}; for (const l of Object.values(rr)) for (const n of new Set(l)) count[n] = (count[n] || 0) + 1;
  for (const [n, c] of Object.entries(count)) if (c > 1 && !['울턴드', '누조'].includes(n)) assert.ok(dup.has(n) || extra.has(n), `[U41] ${n}: ${c}개 루트 영입인데 이유 없음`); }

// [U42] 최종 25인 밖 지양 10명은 영입만 한다. 훈련·준비·육성 자료에 넣지 않는다.
{ const av = read('content/data/final-roster.json').avoidDefault; for (const n of ['weekly-training', 'training-priorities', 'unit-readiness']) { const s = canonText(`content/data/${n}.json`); for (const a of av) assert.ok(!s.includes(a), `[U42] ${n}에 지양 인물 ${a}`); }
// 이야기 주력 8명(최종 25인 밖)은 육성을 유지한다. 누조는 선더 소드만 보고 투자하지 않는다(주간 훈련 후보에 없음).
  const all = ['weekly-training', 'training-priorities', 'unit-readiness'].map(n => canonText(`content/data/${n}.json`)).join(' ');
  for (const n of ['토비아스', '보나파르트', '라이선더', '녹투라', '루루디아', '세테스', '게이츠', '하르빈']) assert.ok(all.includes(n), `[U42] 이야기 주력 ${n} 육성 자료 없음`);
  assert.ok(!JSON.stringify(read('content/data/weekly-training.json')).includes('누조'), '[U42] 주간 훈련에 누조');
  // 2026-12-04 사용자 결정: 카이 루트 1·2부 우선 전력(루트판 part1Core·part2Core)에 누조를 넣지 않는다(카드는 영입만 · 육성 없음).
  { const roster = JSON.parse(readFileSync('content/canon/builds/cai.json', 'utf8')).roster; for (const k of ['part1Core', 'part2Core']) assert.ok(!roster[k].includes('nuzzuo'), `[U42] 카이 ${k}에 누조`); }
  // 2부 군행동 상급 증서 순서(루트판 roster.armyExamQueue, 네 루트)에도 누조를 넣지 않는다(투자 없음, 화면 카이 2부 증서 줄과 같음, 5단계 스테이지 4).
  for (const r of ['theodora', 'leda', 'dietrich', 'cai']) assert.ok(!(JSON.parse(readFileSync(`content/canon/builds/${r}.json`, 'utf8')).roster.armyExamQueue || []).includes('nuzzuo'), `[U42] ${r} 군행동 상급 증서 순서에 누조`);
  // 누조는 출격 인계 명단(주력·교대·추가 칸, 네 루트)과 구매 계획 사용자(골드 정본)에도 넣지 않는다(Fable 검토 43 M1·M2).
  for (const r of ['theodora', 'leda', 'dietrich', 'cai']) { const h = JSON.parse(readFileSync(`content/canon/builds/${r}.json`, 'utf8')).roster.handoff; for (const [k, list] of [['core', handoffCore(JSON.parse(readFileSync(`content/canon/builds/${r}.json`, 'utf8')))], ['bridge', h.bridge], ['extraSlots', h.extraSlots]]) assert.ok(!list.includes('nuzzuo'), `[U42] ${r} 인계 ${k}에 누조`); assert.ok(!h.text.includes('{c:nuzzuo}'), `[U42] ${r} 인계 글에 누조`); }
  for (const [r, list] of Object.entries(JSON.parse(readFileSync('content/canon/gold.json', 'utf8')).purchases.routes)) for (const x of list) assert.ok(!x.users.includes('nuzzuo'), `[U42] 구매 계획 사용자에 누조 없음: ${r} ${x.weapon}`);
  // 화면에 나가는 자료(파생 표시·문서)에도 카이 누조를 전력으로 적지 않는다. 카드 화면은 rules-browser-check.mjs.
  for (const n of ['presentation', 'documents', 'checklist']) assert.ok(!readFileSync(`content/derived/${n}.json`, 'utf8').includes('카이의 실제 활 전력'), `[U42] ${n}: 카이 누조를 전력으로 적음`); }

// [U46] 사용자가 확인한 사실은 사실로(여관 식사는 영입 전 두 사람끼리도 지원이 오른다), 한 곳에서만 나온 사실은 자료에 그 꼬리말을 두고(누조 선더 소드 지참·제스터–레다 명성 10),
//       화면에는 한 낱말 '미확인'만 보인다(2026-11-27, lib/display.ts verificationTail). 설명은 docs/reference/unverified.md.
{ const p = JSON.stringify(canonRead('content/data/playbook.json')), txt = id => (p.match(new RegExp('"id":"' + id + '"[^{}]*?"text":"([^"]*)"')) || [])[1] || '';
  const inn = txt('feast-loop-theodora-part1-20261114--inn-pair'); assert.ok(/아직 영입하지 않은 두 사람도 함께 식사하면 서로 지원이 오른다/.test(inn) && !/확인되지|미확인|추정/.test(inn), '[U46] 여관 식사 지원은 사실로');
  for (const id of ['theo-recruit-nujo--join', 'recruit-all-leda-nujo-20261114--scout', 'recruit-all-cai-nujo-20261114--scout']) assert.ok(/한 곳에서만 확인/.test(txt(id)), `[U46] ${id} 선더 소드 미확인 표시`);
  // 레다 1부를 장 파일로 옮기며(스테이지 7) [U91] 명사형 글은 verificationTail이 내던 꼴 그대로 '…기록: 미확인'(3부 '상점의 고정 해금 날짜: 미확인'과 같음)
  assert.ok(/기록: 미확인$/.test(txt('recruit-all-leda-jester-20261112--renown10-20261114')), '[U46] 제스터–레다 명성 10 미확인 표시(옛 꼴 "아직 확인되지 않았다"는 장 파일에 없음)');
  const { verificationTail } = await import('../lib/display.ts');
  for (const id of ['theo-recruit-nujo--join', 'recruit-all-leda-nujo-20261114--scout', 'recruit-all-cai-nujo-20261114--scout', 'recruit-all-leda-jester-20261112--renown10-20261114']) { const shown = verificationTail(txt(id)); assert.ok(/미확인/.test(shown) && !/한 곳에서만 확인|확인되지 않았다/.test(shown), `[U46] ${id} 화면 글은 '미확인' 한 낱말: ${shown}`); }
  assert.ok(existsSync('docs/reference/unverified.md'), '[U46] 미확인 설명 문서'); }

// [U47] 2026-11-13 요청 화면 기능: 반응형·카드·스크롤 맞춤·작은 움직임·화면 전환(View Transition)·고정·스크롤 연동 움직임. 색종이는 U10.
{ const css = readFileSync('app/redesign.css', 'utf8') + readFileSync('app/globals.css', 'utf8'), code = [...walk('components', ['.tsx']), ...walk('lib', ['.ts'])].map(f => readFileSync(f, 'utf8')).join(' ');
  for (const [k, re, s] of [['스크롤 맞춤', /scroll-snap-type/, css], ['고정', /position:\s*sticky/, css], ['스크롤 연동', /animation-timeline|scroll-timeline/, css], ['반응형', /@media\s*\(\s*(?:max|min)-width/, css], ['작은 움직임', /transition:/, css], ['화면 전환', /startViewTransition/, code], ['공유 요소 전환', /<ViewTransition[^>]*name=[^>]*share=/, code], ['색종이', /canvas-confetti/, code]]) assert.ok(re.test(s), `[U47] ${k} 없음`); }

// [U45] 영입 단계는 명성 조건이 맞는 장에 둔다(2026-11-14 답 '명성을 따른다'): 디트리히 카타냐는 명성 8이 되는 7장에 영입·육성 준비, 카이 누조는 선더 소드 때문에 12장.
{ const ch = canonRead('content/derived/checklist.json'), at = (stage, id) => ch.stages.find(s => s.id === stage)?.chapters.find(c => c.blocks.some(b => b.id === id))?.title;
  assert.equal(at('dietrich-plan', 'di-09'), '7장', '[U45] 디트리히 명성 8(카타냐 영입) 7장'); assert.equal(at('dietrich-plan', 'ready-dietrich-catania'), '7장', '[U45] 카타냐 육성 준비는 영입한 7장');
  assert.equal(at('cai-plan', 'recruit-all-cai-nujo-20261114'), '12장', '[U45] 카이 누조 12장'); }

// [U52] 레다는 세오도라 다음(추가 명성)이라 제스터 명성 10을 10장까지 서둘러 채우는 단계가 레다 10장 묶음에 있다. 1부 순서는 세오도라 → 레다 → 디트리히 → 카이.
{ const ch = canonRead('content/derived/checklist.json'), blk = ch.stages.find(s => s.id === 'leda-plan')?.chapters.find(c => c.blocks.some(b => b.id === 'recruit-all-leda-jester-20261112'));
  assert.ok(blk && Number.parseInt(blk.title) <= 10 && JSON.stringify(blk).includes('renown10-20261114'), '[U52] 레다 제스터 명성 10 서두르기 단계(10장까지)');
  assert.ok(readFileSync('HANDOFF.md', 'utf8').includes('세오도라 → 레다 → 디트리히(재육성, 1장부터) → 카이'), '[U52] 1부 진행 순서'); }

// [U44] 팀 루트 편성 탭의 작동하지 않던 '3부' 선택과 '변경 인물만'은 없앤다.
{ const s = readFileSync('components/team-routes.tsx', 'utf8') + readFileSync('components/team.tsx', 'utf8'); assert.ok(!/변경 인물만/.test(s), '[U44] 변경 인물만');
  assert.ok(s.includes(`aria-label="편성 부">{['1','2'].map`), '[U44] 편성 부 선택은 1·2부만'); }

// [U49] 선물 이름은 한 이름(홍소·창소)으로, 같은 물건을 두 번 적지 않는다.
{ const items = Object.values(read('content/data/affordable-gifts.json').items).map(i => i.korean); assert.equal(new Set(items).size, items.length, '[U49] 선물 이름 중복'); assert.ok(!items.some(n => /고슈/.test(n)), '[U49] 고슈 표기'); }

// [U39] 루트별 지원 대화에 빠진 쌍이 하나도 없다. 전체 목록(content/data/support-pairs-source.json, 190쌍)의 모든 쌍이 표·목록에 정확히 한 번 있고,
// 목록에 없는 쌍은 없으며, 쌍마다 단계(C·B·A) 값이 출처와 같다. 계획 자료(recruit-all-plan.json pairCoverage)도 같은 190쌍이다.
{ const src = read('content/data/support-pairs-source.json'), ko = src.names, key = (a, b) => [a, b].sort().join('|');
  const LABEL = { P1: '1부', 'P1-2': '1·2부', P2: '2부', P3: '3부', any: '어느 부', 'P2-3': '2부부터', 'P1|P3': '1부 또는 3부', none: '없음' };
  const full = new Map(src.pairs.map(p => [key(p.a, p.b), p])); assert.equal(full.size, 190, '[U39] 전체 목록 190쌍');
  const md = readFileSync('content/notes/support-pairs-by-route.md', 'utf8'), body = md.split('## 세오도라 1·2부')[1].split('\n## 근거')[0], seen = new Map();
  for (const m of body.matchAll(/([가-힣]+)–([가-힣]+)/g)) { assert.ok(ko[m[1]] && ko[m[2]], `[U39] 모르는 이름 ${m[0]}`); const k = key(ko[m[1]], ko[m[2]]); assert.ok(full.has(k), `[U39] 전체 목록에 없는 쌍 ${m[0]}`); assert.ok(!seen.has(k), `[U39] 두 번 적힌 쌍 ${m[0]}`); seen.set(k, m[0]); }
  for (const [k, p] of full) assert.ok(seen.has(k), `[U39] 빠진 쌍 ${p.a}–${p.b} (${p.raw})`);
  for (const l of body.split('\n').filter(l => l.startsWith('| '))) { const c = l.split('|').map(s => s.trim()).slice(1, -1), i = c.findIndex(x => /^[가-힣]+–[가-힣]+$/.test(x)); if (i < 0) continue;
    const [a, b] = c[i].split('–'), p = full.get(key(ko[a], ko[b]));
    for (const [r, j] of [['C', 1], ['B', 2], ['A', 3]]) assert.equal(c[i + j], LABEL[p[r]], `[U39] ${c[i]} ${r} 단계: 표 ${c[i + j]}, 출처 ${p[r]}`); }
  const pc = read('content/data/recruit-all-plan.json').pairCoverage;
  assert.deepEqual(new Set(pc.pairs.map(p => { const [a, b] = p.pair.split('–'); return key(ko[a], ko[b]); })), new Set(full.keys()), '[U39] 계획 자료 쌍 = 전체 목록');
  assert.equal(pc.counts.total, 190, '[U39] 계획 자료 전체 수');
  for (const q of pc.pairs) { const [a, b] = q.pair.split('–'), p = full.get(key(ko[a], ko[b])); for (const r of ['C', 'B', 'A']) assert.equal(q[r], LABEL[p[r]], `[U39] 계획 자료 ${q.pair} ${r}: ${q[r]}, 출처 ${p[r]}`); }
  const st = {}; for (const q of pc.pairs) st[q.status] = (st[q.status] || 0) + 1;
  assert.equal(st['해결'] + st['위험'], pc.counts.covered, '[U39] 해결 수'); assert.equal(st['해결'] + st['위험'] + st['불가'], pc.counts.prePart3, '[U39] 1·2부 한정 수');
  assert.ok(md.includes(`전체 190쌍 중 ${pc.counts.prePart3}쌍은 1·2부에만 열리는 단계가 있다. ${pc.counts.covered}쌍은`), '[U39] 문서 첫머리 수');
  // 자료·할 일 글에 나오는 모든 'A–B' 쌍 이름도('주인공–X·Y의 지원'처럼 가운뎃점으로 이어지는 인물 목록은 뺀다) 190쌍 안에 있다(지운 쌍이 글에 남지 않게). 검토 기록(checkedAgainst)은 뺀다.
  const texts = { 'recruit-all-plan': JSON.stringify({ ...read('content/data/recruit-all-plan.json'), pairCoverage: { ...pc, checkedAgainst: null } }) };
  for (const n of ['playbook', 'multi-route-audit', 'recruit-only-cards', 'roster-plan', 'recruitment-build-audit']) if (existsSync(`content/data/${n}.json`)) texts[n] = canonText(`content/data/${n}.json`);
  texts['display-overrides'] = canonText('content/display-overrides.json'); texts.checklist = canonText('content/derived/checklist.json');
  for (const [n, s] of Object.entries(texts)) { for (const m of s.matchAll(/([가-힣]+)–([가-힣]+)(?!·)/g)) if (ko[m[1]] && ko[m[2]] && m[1] !== m[2]) assert.ok(full.has(key(ko[m[1]], ko[m[2]])), `[U39] ${n}: 없는 지원 쌍 ${m[0]}`);
    // 'A·B C·B'처럼 가운뎃점 쌍 뒤에 바로 단계(C·B·A)가 오는 꼴도 쌍이다(지웠던 '세오도라·피아나 C·B' 꼴).
    for (const m of s.matchAll(/([가-힣]+)·([가-힣]+) [CBA](?![a-zA-Z])/g)) if (ko[m[1]] && ko[m[2]] && m[1] !== m[2]) assert.ok(full.has(key(ko[m[1]], ko[m[2]])), `[U39] ${n}: 없는 지원 쌍 ${m[0]}`); } }

// [U57] 아나톨리아 최종 병종은 드루이드이고 샐러맨더를 든다(공략 자료 기준). 그자람 최종 병종은 소드 마스터(드래군 검토 뒤 유지).
{ for (const f of ['content/source/react-content.json', 'content/display-parity.json']) { const u = read(f).team.units;
    assert.equal(u['아나톨리아'].class, '드루이드', `[U57] ${f} 아나톨리아 드루이드`); assert.ok(u['아나톨리아'].signatureWeapons.some(w => w.name === '샐러맨더'), `[U57] ${f} 아나톨리아 샐러맨더`);
    assert.equal(u['그자람'].class, '소드 마스터', `[U57] ${f} 그자람 소드 마스터`); } }

// [U59] 3부 기준판은 카이판이 먼저다. 다른 루트판은 카이판에 합친다(할 일·덮어쓰기·3부 문서).
{ const pb = canonRead('content/data/playbook.json'), ov = canonRead('content/display-overrides.json'), ids = pb.groups.flatMap(g => g.actions.map(a => a.id));
  for (const id of ['p3-import-base-safety--cai-list', 'p3-import-base-safety--cai-merge', 'p3-merge--20261125-cai-base']) assert.ok(ids.includes(id), '[U59] ' + id);
  // 화면 글: 옛 표시 대체. 옮긴 스테이지(3부, 5단계 스테이지 5)는 canonRead 대체 파일에서 빠지므로 playbook 글(plain 줄은 대체 글)
  const shown = id => ov.actions[id] ?? pb.groups.flatMap(g => g.actions).find(a => a.id === id)?.text ?? '';
  assert.ok(shown('p3-import-base-safety--compare-first').includes('카이판을 기준판'), '[U59] 기준판 고르기 글');
  assert.ok(readFileSync('content/notes/part3-gates-freetime.md', 'utf8').includes('카이판이 있으면 언제나 카이판을 고른다'), '[U59] 3부 문서');
  const plan = read('content/data/recruit-all-plan.json'), routes = {}; for (const x of plan.assignments) (routes[x.name] ??= new Set()).add(x.route); for (const d of plan.duplicates) for (const r of d.routes) (routes[d.name] ??= new Set()).add(r);
  const cai = Object.keys(routes).filter(n => routes[n].has('cai') && !['카이', '세오도라', '레다', '디트리히'].includes(n));
  const listed = pb.groups.flatMap(g => g.actions).find(x => x.id === 'p3-import-base-safety--cai-list').text;
  for (const n of cai) assert.ok(listed.includes(n), '[U59] 카이판 목록에 ' + n);
  for (const [route, people] of Object.entries(read('content/data/unit-readiness.json').routes)) for (const [n, v] of Object.entries(people)) if (cai.includes(n) && route !== 'cai') assert.ok(!/^(현재 루트 기준판|기준 (세오도라|레다|디트리히)판)/.test(v.merge || ''), '[U59] 육성판 글 ' + route + ' ' + n); }

// [U60] 융합은 최종 25명만 한다. 25명 밖 동료에게 융합을 권하지 않는다(할 일·인물 카드·3부 문서 표).
{ const pb = canonRead('content/data/playbook.json'), ov = canonRead('content/display-overrides.json'), text = id => ov.actions[id] || pb.groups.flatMap(g => g.actions).find(a => a.id === id)?.text || '';
  for (const id of ['p3-import-base-safety--cai-merge', 'p3-merge--20261125-cai-base', 'p3-merge--20261125-limited']) assert.ok(text(id).includes('최종 25명'), '[U60] ' + id);
  assert.ok(text('p3-io-pick--b8ae039641').includes('최종 25명 밖이라 디트리히판을 합치지 않음'), '[U60] 이오 기준판 글'); // 2026-12-07 [U91] 손 글 명사형('합치지 않는다' → '합치지 않음')
  const final = new Set(read('content/data/final-roster.json').final25Example.map(x => x.name));
  // 25명 밖 인물의 모든 글(인물 카드·목표·선발·훈련 자료): 융합 말이 있으면 '융합하지 않'·'융합 없음'·'융합 대상으로 삼지 않' 같은 부정이 같이 있어야 한다.
  const okNeg = /융합하지 않|융합 없음|대상으로 삼지 않|합치지 않/, strs = o => typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strs) : [];
  for (const f of ['unit-readiness', 'phase-goals', 'roster-selection', 'training-priorities']) for (const [route, r] of Object.entries(read(`content/data/${f}.json`).routes)) for (const [n, v] of Object.entries(r.people || r)) if (!final.has(n) && /^[가-힣]+$/.test(n))
    for (const s of strs(v)) if (/융합|합침|합친다|합치/.test(s)) assert.ok(okNeg.test(s), `[U60] 25명 밖 ${f} ${route} ${n}: ${s.slice(0, 40)}`);
  const doc = readFileSync('content/notes/part3-gates-freetime.md', 'utf8').replace(/\r/g, ''), sec = doc.split('## 3부 기준판')[1].split('\n## ')[0], rows = sec.split('\n').filter(l => /^\| [^-동]/.test(l));
  assert.ok(rows.length > 20, '[U60] 3부 문서 표 행 수');
  for (const row of rows) { const c = row.split('|').map(s => s.trim()), names = c[1].replace('★', '').trim().split('·');
    for (const n of names) assert.equal(final.has(n), c[1].includes('★'), '[U60] 3부 문서 표 ★와 최종 25명 ' + n);
    if (!c[1].includes('★')) assert.ok(/융합하지 않는다|^없음$/.test(c[4]), '[U60] 3부 문서 표 ' + c[1]); } }

// [U58] 사이트 아이콘은 네 오벨리스크 하나: 진한 바탕 #16272D, 기둥 색은 카이·디트리히·세오도라·레다 순서. 탭(icon.svg)·홈 화면(apple-icon.png)·/favicon.ico 파일 셋, 다른 아이콘 지정 없음.
{ const svg = readFileSync('app/icon.svg', 'utf8'), fills = [...svg.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map(m => m[1].toUpperCase());
  assert.deepEqual(fills, ['#16272D', '#7AA5F7', '#F5F5F2', '#F2C230', '#F06292'], '[U58] 아이콘 바탕·기둥 색 순서');
  for (const f of ['app/apple-icon.png', 'app/favicon.ico']) assert.ok(existsSync(f) && statSync(f).size > 100, `[U58] ${f} 있음`);
  assert.ok(!/icons:/.test(readFileSync('app/layout.tsx', 'utf8')), '[U58] layout에 다른 아이콘 지정 없음'); }

// [U61] 첫 화면 루트 진행 순서는 부마다 따로 1~4로 센다(2부를 5~8로 잇지 않는다).
{ const po = readFileSync('components/home.tsx', 'utf8').match(/const playOrder[^;]*;/)?.[0] || '';
  for (const o of ['1st', '2nd', '3rd', '4th']) assert.ok(po.includes('2부 ' + o), '[U61] playOrder에 2부 ' + o);
  for (const o of ['5th', '6th', '7th', '8th']) assert.ok(!po.includes('2부 ' + o), '[U61] playOrder에 2부 ' + o + ' 없음'); }

// [U62] 3부 띠의 네 군주 초상화는 같은 칸을 같은 방식(cover, 위 기준)으로 채운다.
{ const css = readFileSync('app/redesign.css', 'utf8') + readFileSync('app/globals.css', 'utf8'), rules = [...css.matchAll(/([^{}]*\.third-band \.lord-faces img[^{}]*)\{([^}]*)\}/g)].map(m => m[2]);
  assert.ok(rules.some(r => /object-fit:\s*cover/.test(r)), '[U62] 3부 띠 초상화 object-fit:cover');
  assert.ok(rules.every(r => !/object-fit:\s*contain/.test(r)), '[U62] 3부 띠 초상화에 object-fit:contain 없음');
  assert.ok(!/\.lord-faces img\{[^}]*object-fit:\s*contain/.test(css), '[U62] lord-faces img에 contain 없음'); }

// [U63] 표 칸이 '배지(얼굴 칩·그림 포함) + ·'보다 좁으면 "·"는 칸 안에서 다음 줄로 내려가도 된다(칸 밖 넘침은 안 됨). 표 칸 안 요소+"·" 묶음은 줄 넘김을 허용하는 줄 안 상자로, 상자는 줄 폭을 넘지 않고 안의 요소는 줄어들 수 있다.
{ const css = readFileSync('app/redesign.css', 'utf8'), rule = sel => [...css.matchAll(/([^{}]*)\{([^}]*)\}/g)].filter(m => m[1].includes(':is(td,th) .dot-glue:has(') && m[1].includes('img') && sel(m[1])).map(m => m[2]).join(';');
  const box = rule(s => !s.includes('>'));
  assert.ok(/display:\s*inline-flex/.test(box) && /flex-wrap:\s*wrap/.test(box) && /white-space:\s*normal/.test(box) && /max-inline-size:\s*100%/.test(box), '[U63] 표 칸 안 "·" 묶음 상자: inline-flex·줄 넘김·줄 폭 안');
  assert.ok(/min-inline-size:\s*0/.test(rule(s => s.includes('>:not(.dot-lead)'))), '[U63] 표 칸 안 묶음 속 요소는 줄어들 수 있음'); }
// [U64] 어두운 화면만(2026-11-27): 밝은 화면 전용 선택자(:not(.dark))와 next-themes가 없고, <html>에 dark가 고정이다.
{ for (const f of [...walk('app', ['.ts', '.tsx', '.css']), ...walk('components', ['.ts', '.tsx'])]) { const t = readFileSync(f, 'utf8');
    assert.ok(!t.includes(':not(.dark)'), `[U64] ${f}: :not(.dark) 남음`); assert.ok(!/from ['"]next-themes['"]/.test(t), `[U64] ${f}: next-themes 가져오기 남음`); }
  assert.ok(/<html[^>]*className="dark"/.test(readFileSync('app/layout.tsx', 'utf8')), '[U64] layout <html className="dark"> 고정');
  assert.ok(!Object.hasOwn(read('package.json').dependencies || {}, 'next-themes'), '[U64] package.json에 next-themes 없음'); }

// [U28] 폐지(2026-11-27 어두운 화면만): 테마 단추가 어디에도 없다.
{ for (const f of walk('components', ['.tsx'])) { const t = readFileSync(f, 'utf8'); assert.ok(!/ThemeSwitch|화면 테마 바꾸기/.test(t), `[U28] ${f}: 테마 단추 남음`); } }

// [U65] yuphastemple 이름 규칙(2026-11-27): 누를 수 없는 이름 배지는 한국어, yuphastemple 새 탭 단추는 영어 이름. 화면용 이름표는 정본(yuphas-names.json)에서 만든 그대로이고,
//       단추 글은 영어(한글 없음)다. 지도 링크는 game8이 아니라 yuphastemple 지도로 간다. 재료 서랍·지도 사진은 없다.
{ const links = read('content/data/yuphas-links.json');
  for (const [ko, [en, slug]] of Object.entries(links.items)) { assert.ok(en && !/[가-힣]/.test(en), `[U65] ${ko} 영어 이름 ${en}`); assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug), `[U65] ${ko} 슬러그 ${slug}`); }
  const sm = readFileSync('components/source-markup.tsx', 'utf8'); assert.ok(sm.includes("href={map?.href||mapUrl(route)}") && readFileSync('components/tasks.tsx', 'utf8').includes('map={blockMapTarget('), '[U65] 본문 지도 링크 → yuphastemple 장소 주소·물품 검색·루트 지도');
  const y = readFileSync('components/yuphas.tsx', 'utf8'); assert.ok(y.includes('target="_blank" rel="noreferrer" lang="en"') && y.includes('function YuphasGroup'), '[U65] 영어 새 탭 단추·묶음 첫 번만');
  assert.ok(!/MapSheet|MapThumbnail/.test(walk('components', ['.tsx']).map(f => readFileSync(f, 'utf8')).join('')), '[U65] 재료 서랍·지도 사진 없음'); }

// [U69] 준비 탭은 그림 다섯 묶음(lib/prep.ts): 옛 기록 표(Records)·문서 나무(Semantic)를 그리지 않는다. 뺀 글은 docs/reference/prep-common.md.
{ const s = readFileSync('components/secondary.tsx', 'utf8'), body = s.slice(s.indexOf('export function Preparation'), s.indexOf('export function Materials'));
  assert.ok(body.length > 100 && !/<Records|<Semantic|<table/.test(body), '[U69] 준비 탭에 표·문서 나무'); assert.ok(existsSync('docs/reference/prep-common.md'), '[U69] 뺀 글 docs/reference/prep-common.md'); }

// [U75] 진행 기록 고치기는 로그인한 사람만(netlify/functions/api.ts). 비밀 값은 저장소에 없다(.env는 git 무시, 추적 파일에 DB 주소·비밀번호 해시 없음). API 동작은 scripts/api-check.mjs가 시험한다.
{ const api = readFileSync('netlify/functions/api.ts', 'utf8'), ck = readFileSync('components/checks.tsx', 'utf8');
  assert.ok(api.includes("if (path === '/api/progress' && req.method === 'PUT') return session() ?"), '[U75] 저장은 로그인 확인 뒤');
  assert.ok(ck.includes('requestLogin(() => commit(make, done, prompt') && ck.includes('&& localHost()'), '[U75] 로그인 전 고치기는 로그인 창');
  assert.ok(/^\.env$/m.test(readFileSync('.gitignore', 'utf8')), '[U75] .env는 git 무시');
  const { execFileSync } = await import('node:child_process');
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(f => f && existsSync(f) && !/\.(webp|png|jpg|jpeg|gif|ico|otf|woff2?|ttf|pdf|bundle)$/i.test(f));
  const leak = [/mongodb\+srv:\/\/[^\s"'`<]+:[^\s"'`<]+@/, new RegExp('AUTH_PASS_HASH' + '=scrypt'), new RegExp('SESSION_SECRET' + '=[A-Za-z0-9_-]{32}')];
  for (const f of tracked) { const t = readFileSync(f, 'utf8'); assert.ok(!leak.some(re => re.test(t)), '[U75] 비밀 값이 추적 파일에 있음: ' + f); } }

// [U76] 저장할 때마다 변경 기록(바뀐 칸만)을 남기고, 변경 기록은 누구나 본다.
{ const api = readFileSync('netlify/functions/api.ts', 'utf8'), h = readFileSync('netlify/lib/history.ts', 'utf8');
  assert.ok(api.includes('await logChanges(revision, changes)') && api.includes('col.insertOne(entry(revision, changes, now))') && api.includes("returnDocument: 'before'"), '[U76] 저장 때 변경 기록');
  assert.ok(api.includes("path === '/api/history' && req.method === 'GET') return await getHistory(url)"), '[U76] 변경 기록 보기');
  assert.ok(/MAX_CHANGES = \d+/.test(h) &&!/data: doc/.test(h), '[U76] 바뀐 칸만(전체 사본 없음)');
  assert.ok(readFileSync('components/tasks.tsx', 'utf8').includes('<HistoryButton route={route}/>'), '[U76] 기록 관리 → 변경 기록'); }

// [U77] 단추는 올리거나 초점이 가도 돌지 않는다(시트 닫기 X는 바탕색만).
for (const f of readdirSync('app').filter(f => f.endsWith('.css'))) { const css = readFileSync(join('app', f), 'utf8');
  assert.ok(!/:(hover|focus|focus-visible|active)[^{]*\{[^}]*rotate/.test(css), '[U77] ' + f + ': 올리기·초점 때 회전');
  assert.ok(!/\.sheet-close[^{]*\{[^}]*(rotate|transform)/.test(css), '[U77] ' + f + ': 닫기 단추 회전'); }

// [U74] 디트리히 1부를 1장부터 다시 하기 전에 진행 중인 디트리히 2부를 먼저 완료한다. 새 디트리히 2부는 다시 완료(첫 보관 스킵 없음).
{ const pb = canonRead('content/data/playbook.json'), ov = canonRead('content/display-overrides.json'), text = id => ov.actions[id] || pb.groups.flatMap(g => g.actions).find(a => a.id === id)?.text || '';
  const gi = id => pb.groups.findIndex(g => g.id === id);
  // 화면 묶음 제목: 표시 대체가 있으면 그 글. 옮긴 스테이지(5단계)의 대체 제목은 canonRead 대체 파일에서 빠지고 playbook 묶음 title(plainTitle)로 온다
  const shownTitle = id => ov.groups[id] ?? pb.groups[gi(id)]?.title ?? '';
  assert.ok(gi('old-dietrich-war-clear-20261128') >= 0 && gi('old-dietrich-war-clear-20261128') < gi('start-dietrich-route'), '[U74] 먼저 하는 디트리히 2부 묶음이 1장 새로 시작 앞');
  assert.ok(text('old-dietrich-war-clear-20261128--why').includes('직접 완료'), '[U74] 먼저 한 2부 완료 글');
  assert.ok(text('leda-post-clear-boons-20261110--start-dietrich-part1').includes('진행 중인 디트리히 2부 저장을 먼저 완료'), '[U74] 레다 뒤 이동 글');
  const G = 'old-dietrich-war-clear-20261128', gIdx = gi(G);
  assert.equal(pb.groups[gIdx - 1]?.id, 'entry-dietrich-boons', '[U74] 묶음이 entry-dietrich-boons 바로 뒤');
  assert.equal(pb.groups[gIdx].stage, 'dietrich-plan', '[U74] 묶음 단계');
  for (const s of ['--mounts', '--timing', '--items', '--ch12']) assert.ok(text(G + s), '[U74] 행동 ' + s);
  assert.ok(text(G + '--mounts').includes('마구간에 있는지 확인'), '[U74] 탈것 보관은 확인으로');
  assert.ok(text(G + '--ch12').includes('1장부터 다시 시작하기 전에만'), '[U74] 12장 아이템 기한');
  assert.ok(text('war-di-new--9957d94d2b').includes('다시 완료'), '[U74] 새 2부는 다시 완료');
  assert.ok(shownTitle('war-di-new').includes('다시 완료'), '[U74] 새 2부 제목');
  assert.ok(text('di-27--use-items-20261128'), '[U74] 새 1부 아이템 사용 줄');
  assert.ok(!pb.groups[gIdx].notes.some(n => /\(U\d+\)/.test(n.text)), '[U74] 화면 메모에 규칙 번호 없음');
  // 디트리히 루트의 옛 첫 보관 절차 말이 남지 않는다(id가 바뀌어 빈 글이면 실패).
  const oldWords = /첫 (보관 )?스킵을 합니다|비탑승 중급으로 바꾼다|첫 보관 스킵 뒤|비탑승 보관|보관용 비탑승|계속하지 않고|상급 시험.{0,6}보류|첫 반입/;
  for (const id of ['war-di-new--c61f2d01d5', 'war-di-new--9957d94d2b', 'war-dietrich-restart--mounts', 'sequential-dietrich-war06-preserve-20261108--1', 'di-26--0786e0be37', 'mount-prep-dietrich--io-class', 'mount-prep-dietrich--alex-class', 'finish-dietrich-part1--battle', 'di-27--394e7fead1', 'war-di-play--b6f5c789f0', 'di-08--f0187602fe', 'recruit-dietrich-alexandra--hold-advanced']) {
    assert.ok(text(id), '[U74] 글 없음 ' + id); assert.ok(!oldWords.test(text(id)), '[U74] 옛 첫 보관 절차 글 ' + id); }
  for (const g of pb.groups.filter(g => g.stage === 'dietrich-plan' || g.stage === 'dietrich-war-plan')) {
    assert.ok(!/첫 반입|첫 보관 뒤/.test(shownTitle(g.id)), '[U74] 옛 첫 보관 제목 ' + g.id);
    for (const n of ov.notes[g.id] || g.notes) assert.ok(!/먼저 스킵하지 않는다|보관판/.test(n.text), '[U74] 옛 첫 보관 메모 ' + g.id); }
  // 디트리히 2부 묶음 밖 블록(시작 요약)도 첫 보관 스킵 없이 1장부터 직접 진행(Fable 검토 46 M1)
  const di2 = canonRead('content/derived/checklist.json').stages.find(s => s.id === 'dietrich-war-plan').chapters.flatMap(c => c.blocks).filter(b => !b.group).map(b => treeText(b.notes));
  assert.ok(di2.some(t => t.includes('첫 보관 스킵 없이 1장부터 직접 진행')), '[U74] 디트리히 2부 시작 요약 글');
  for (const t of di2) assert.ok(!oldWords.test(t) && !/첫 보관 스킵 →/.test(t), '[U74] 디트리히 2부 묶음 밖 블록의 옛 첫 보관 절차 글: ' + t.slice(0, 80));
  assert.ok(readFileSync('content/notes/dietrich-old-war-clear.md', 'utf8').includes('먼저 하는 디트리히 2부 완료'), '[U74] 근거 문서'); }

// [U71] 루트 머리 왼쪽 '첫 화면' 옆에 팀 화면(/team/) 단추(2026-11-27).
{ const sh = readFileSync('components/shell.tsx', 'utf8'); assert.ok(sh.includes('href="/team/"') && sh.includes('guide-team'), '[U71] 루트 머리 팀 화면 단추'); }

// [U66] 출처 사이트 이름은 화면에 그릴 때 뺀다(lib/display.ts stripSources, Fable 검토 21 지적 5). 자료 원문은 그대로.
// 문서의 "출처:" 목록·"…대조했다." 검증 문장·출처를 말하는 문장도 그릴 때 뺀다(stripSourceLists, Fable 재검토 K). 루트별 지원 대화 문서로 확인.
{ const { displayText, stripSourceLists } = await import('../lib/display.ts');
  { const md = readFileSync('content/notes/support-pairs-by-route.md', 'utf8').replace(/\n## 근거[\s\S]*$/, ''); const shown = displayText(stripSourceLists(md)).split('\n').filter(l => !/^\s*\|/.test(l)).join('\n');
    for (const w of ['출처', 'Fextralife', 'Serenes', 'Game8', 'Anna', 'hatenablog', 'annasnotebook', '대조했다']) assert.ok(!shown.includes(w), `[U66] 루트별 지원 대화 문서에 '${w}'`);
    assert.equal(stripSourceLists('앞 문단.\n\n출처:\n\n- [A](https://x)\n- [B](https://y)\n\n## 다음'), '앞 문단.\n\n\n## 다음', '[U66] 출처 목록 빼기'); }
  // Fable 재검토 L·M·N·P: "## 출처"·"## 검증과 한계" 절은 절째 빠지고(제목을 먼저 지워 절이 드러나지 않게), 검토 문서 링크는 글자만·링크 한 문장은 문장째, hyperWiki도 빠지고, "(초안 1곳, …)"은 (미확인).
  { const { evidenceSections, plainDocLinks } = await import('../lib/display.ts');
    const doc = '# 제목\n\n본문 문장.\n\n## 출처\n\n공개 웹 읽기로 원문을 읽었다.\n\n### 세부\n\n- 목록\n\n## 검증과 한계\n\nWindows·Codex에서 읽었다.\n\n## 다음 절\n\n남는 글.';
    const shown = displayText(stripSourceLists(plainDocLinks(evidenceSections(doc))));
    assert.ok(!/출처|원문|Windows|Codex|세부|목록/.test(shown) && /본문 문장/.test(shown) && /남는 글/.test(shown), '[U66] 근거·검증 절째 빼기 ' + JSON.stringify(shown));
    assert.equal(plainDocLinks('않는다. [장별 인터넷 대조](routes/x-review.md). 명성.\n- [실제 사례](notes/a-review.html)\n[궁병](classes/archer.md)과 [도전](notes/b.md)을 본다.'), '않는다. 명성.\n[궁병](classes/archer.md)과 도전을 본다.', '[U66] 문서 안 검토 문서 링크');
    assert.equal(displayText('가격 300은 hyperWiki 축복 표를 따른다.'), '가격 300은 축복 표를 따른다.', '[U66] hyperWiki 대소문자');
    assert.equal(displayText('티아라·보나파르트 C(초안 1곳, 상충 있음)'), '티아라·보나파르트 C(미확인)', '[U46] 초안 1곳 → 미확인');
    // Fable 재검토 R: "원문"은 낱말만 빼고 문장은 남긴다. 확인 꼬리말은 먼저 (미확인)으로 바꿔 문장이 사라지지 않는다.
    for (const [a, b] of [['- 카이5장의 원문 추천 전투 레벨11처럼 이야기별 추천 전투 레벨과도 구분한다.', '- 카이5장의 추천 전투 레벨11처럼 이야기별 추천 전투 레벨과도 구분한다.'], ['1. 원문 판매처 후보: Dagsion Vandahl Merchant · Aguino Armory.', '1. 판매처 후보: Dagsion Vandahl Merchant · Aguino Armory.'], ["- 놓치면 그 쌍은 3부에서 전부 막힌다(Anna's Notebook 단일 출처).", '- 놓치면 그 쌍은 3부에서 전부 막힌다(미확인).']]) assert.equal(displayText(stripSourceLists(a)), b, '[U66] 문서 문장 보존 ' + a); }
  for (const [a, b] of [['본다(Game8 확인). 다음', '본다. 다음'], ['막힌다(세오도라·릴리안 B는 Game8, 둘 다는 Anna\'s Notebook 초안).', '막힌다(미확인).'], ['합친다(altema·GameWith). 25명', '합친다. 25명'], ['Game8 다그시온 기본 1,500G', '다그시온 기본 1,500G'], ['Game8은 복귀까지', '공략 자료는 복귀까지'], ['Anna’s Notebook·allthings.how · 열리는 장은 미확인', '열리는 장은 미확인'],
    // 괄호 안 이름 + 조사(Fable 재검토 B): 조사만 남지 않는다.
    ['합류한다(Game8은 4장 표기).', '합류한다(공략 자료는 4장 표기).'], ['값(Game8의 표기와 다름).', '값(공략 자료의 표기와 다름).'], ['단계(Game8에서 4장 표기).', '단계(공략 자료에서 4장 표기).'],
    // 근거 글 "원문…" 말투(Fable 재검토 I).
    ['원문은 원본+최대 네 복사본을 설명하지만, 버전 1.1.0에서 실제 개수 확인이 필요하다.', '원본+최대 네 복사본(미확인).'], ['영구 추가된다는 원문 설명입니다.', '영구 추가된다(미확인).'], ['해제 시점 확인 · 원문 검증과 사용자 저장 미실측 구별', '해제 시점 확인'], ['정화 지점 · 원문의 붉은 표시', '정화 지점 · 붉은 표시']]) assert.equal(displayText(a), b, '[U66] 출처 이름 빼기 ' + a);
  // 화면에 그리는 자료 글(할 일·준비·인물 서랍의 영입 조건·기능 메모·병종 시험)에서 출처 이름과 조사만 남은 괄호가 없다(Fable 재검토 C).
  const texts = [JSON.stringify(canonRead('content/derived/checklist.json')), ...['content/derived/presentation.json', 'content/data/recruitment-gates.json', 'content/data/training-priorities.json', 'content/data/class-details.json'].map(f => JSON.stringify(read(f)))].join('');
  for (const s of texts.match(/"(?:[^"\\]|\\.)*(?:Game8|GameWith|Anna['’]s Notebook|allthings\.how|altema)(?:[^"\\]|\\.)*"/g) || []) { const t = JSON.parse(s); if (/^https?:|\.(?:jpg|png|webp)$|^(?:Game8|GameWith)\s*·/.test(t)) continue; const shown = displayText(t); assert.ok(!/Game8|GameWith|Anna['’]s Notebook|allthings|altema/.test(shown), '[U66] 화면 글에 출처 이름 남음: ' + shown.slice(0, 80)); assert.ok(!/\((?:은|는|의|에서) /.test(shown), '[U66] 조사만 남은 괄호: ' + shown.slice(0, 80)); } }

// [U66] 화면에 근거·기록용 글이 없다(2026-11-27): 원문 기록·비교 근거 탭·참고 문서 화면·그림 출처·입수 원문·특기 검토 문서·조심 문구. 옮긴 곳은 docs/reference/.
{ const code = walk('components', ['.tsx']).map(f => readFileSync(f, 'utf8')).join('');
  for (const w of ['>원문 기록<', '전체 비교·육성 근거 읽기', "'비교 근거'", "label:'참고 문서'", '특기 검토 문서', '전체 참고 문서', '실제 합류와 출격 자리는 게임 화면을 먼저 확인하세요']) assert.ok(!code.includes(w), `[U66] 화면 코드에 ${w}`);
  for (const f of ['README.md', 'people-original.md', 'team-comparison.md', 'image-sources.md', 'unverified.md', 'support-evidence.md']) assert.ok(existsSync('docs/reference/' + f), `[U66] docs/reference/${f}`); }

// 루트판 병종·기능 목표·주간 훈련(2026-12-03, docs/final25-path-review-2026-12-03.md · 배포 전 검토 31차 반영).
{ const pg = read('content/data/phase-goals.json').routes, tp = read('content/data/training-priorities.json').routes, wt = read('content/data/weekly-training.json').chapters, cpr = read('content/data/class-path-reasons.json').routes;
  const rc = read('content/source/react-content.json'), dp = read('content/display-parity.json');
  const has = (route, name, part, skill, target) => (tp[route]?.[name]?.[part]?.goals || []).some(g => g.skill === skill && (!target || g.target === target));
  const pair = (key, type) => (wt[key] || []).find(e => e.type === type)?.pair || [];
  const ARMOR = ['중갑술', '중장술'];
  // [U85] 융합의 목적은 능력치: 디트리히 재진행판 7명은 옛 판(울턴드는 옛 계획)과 다른 병종. 기능(중갑술·중장술)은 판끼리 겹치지 않아도 된다.
  const OLD = { '에스메랄다': '헤비 아머', '디트리히': '사도', '미카엘라': '워리어', '우술라': '레인저', '파비오': '바테스', '단테': '바테스', '울턴드': '워리어' };
  for (const [n, c] of Object.entries(OLD)) assert.ok(!pg.dietrich[n]['2'].classes.includes(c), `[U85] ${n} 디트리히판 2부가 옛 병종 ${c}`);
  for (const p of ['1', '2']) for (const s of ARMOR) assert.ok(!has('dietrich', '에스메랄다', p, s), `[U85] 에스메랄다 디트리히판 ${s} 목표 ${p}`);
  // [U86] 시작 기마술 D로 이미 채운 피아나는 기마·비행 칸을 쓰지 않는다(그 밖의 자리 배정은 아래 일반 검사).
  for (const [k, es] of Object.entries(wt)) if (/^(dietrich|leda):/.test(k)) assert.ok(!es.find(e => e.type === '기마·비행').pair.includes('피아나'), `[U86] ${k} 기마·비행에 피아나(시작 기마술 D)`);
  assert.deepEqual([...pair('dietrich:9', '기마·비행')].sort(), ['우술라', '울턴드'].sort(), '[U86] 디트리히 9장 기마·비행');
  for (let c = 5; c <= 12; c++) assert.ok(pair(`leda:${c}`, '마법병').includes('무우'), `[U86] 레다 ${c}장 마법병 무우(백마술 C)`);
  // [U86] 할 일 화면의 1부 훈련 표(content/derived/checklist.json에 정본 계산을 넣은 것 = 화면이 그리는 lib/canon/views.ts withTraining) 모든 줄이 주간 훈련 자료와 같다(짝·대기 명단).
  //   여기서는 정본 계산끼리 비교한다(화면 표 틀 = 계산 줄). 저장된 옛 표·weekly-training.json과 계산의 실제 비교는 7단계까지 canon-check 재생성 검사(scripts/canon-training-check.mjs)가,
  //   계산 결과 자체의 독립 기대값은 training.json lock(sha256)이 맡는다(Fable 검토 43 L11·M4).
  { const text = n => typeof n === 'string' ? n : n.children.map(text).join(''), els = n => typeof n === 'string' ? [] : n.children.filter(c => typeof c !== 'string');
    const types = new Set(Object.values(wt).flatMap(es => es.map(e => e.type))), seen = new Set();
    for (const st of canonRead('content/derived/checklist.json').stages.filter(s => /^(theodora|leda|dietrich|cai)-plan$/.test(s.id))) { const route = st.id.split('-')[0];
      for (const ch of st.chapters) { const num = ch.title.match(/^(\d+)장$/)?.[1]; if (!num) continue;
        const walk = n => { if (typeof n === 'string') return; if (n.tag === 'tr') { const [th, td] = els(n), type = th && text(els(th)[0] || ''); if (th?.tag === 'th' && types.has(type) && td) { const divs = els(td).filter(e => e.tag === 'div'), names = d => els(d).filter(e => e.tag === 'span').map(text);
          const e = (wt[`${route}:${num}`] || []).find(x => x.type === type) || assert.fail(`[U86] 표에만 있는 줄 ${route} ${num}장 ${type}`);
          assert.deepEqual(names(divs[0]), e.pair, `[U86] 할 일 표 ${route} ${num}장 ${type} 짝`); assert.deepEqual(names(divs[1]), e.alternates, `[U86] 할 일 표 ${route} ${num}장 ${type} 대기`); seen.add(`${route}:${num}|${type}`); return; } } n.children.forEach(walk); };
        for (const b of ch.blocks) (b.notes || []).forEach(walk); } }
    for (const [k, es] of Object.entries(wt)) for (const e of es) assert.ok(seen.has(`${k}|${e.type}`), `[U86] 할 일 표에 없는 줄 ${k} ${e.type}`); }
  // [U86] 주간 훈련 짝(종류마다 한 주 2명): 지금 병종으로 그 기능이 저절로 오르지 않는 미달자를 먼저 앉힌다(규칙 전문: lib/canon/templates/training.ts 머리말).
  //   남는 자리는 다른 미달자가 없을 때만 스승(teacher, 그 기능을 첫 병종·지금 병종 모두 실제로 쓰고 목표 등급이 같거나 높음) 또는 저절로 오르는 미달자.
  //   같은 마감끼리는 앉은 횟수가 적은 사람부터 돌아가며 앉는다. 1명·빈 칸은 앉을 사람이 정말 없을 때만. 대기 명단은 그 종류 목표가 있는 사람만.
  const rs0 = read('content/data/roster-selection.json').routes, avoid0 = new Set([...read('content/data/final-roster.json').avoidDefault, '누조']);
  // 아래 짝 = 계산 비교도 정본끼리다(위 주석). 독립 기대값은 training.json lock과 아래 규칙 검사들.
  const model = weeklyModel(loadCanon()), wplan = model.plan();
  for (const [k, es] of Object.entries(wt)) for (const e of es) {
    const a = wplan[k][e.type], by = Object.fromEntries(a.learners.map(l => [l.n, l])), [route, c] = k.split(':'), ch = +c;
    assert.deepEqual({ pair: e.pair, teacher: e.teacher, alternates: e.alternates }, { pair: a.pair, teacher: a.teacher, alternates: a.alternates }, `[U86] ${k} ${e.type} 짝이 훈련 규칙 계산과 다름`);
    assert.ok(e.pair.length <= 2 && (e.pair.length === 2 || !e.alternates.length), `[U86] ${k} ${e.type} 짝 수(대기 명단이 있으면 2명)`);
    for (const n of e.alternates) assert.ok(by[n], `[U86] ${k} ${e.type} 대기 ${n}: 그 종류 목표 없음`);
    for (const n of e.pair) assert.ok(by[n] || n === e.teacher, `[U86] ${k} ${e.type} 짝 ${n}: 그 종류 목표 없음(스승 표시도 없음)`);
    if (e.teacher) { const l = e.pair.map(n => by[n]).find(x => x && x.tier === 0 && x.n !== e.teacher);
      assert.ok(e.pair.includes(e.teacher) && l && model.teacherOk(route, ch, e, e.teacher, l), `[U86] ${k} ${e.type} 스승 ${e.teacher}: 그 기능을 실제로 쓰고 등급이 같거나 높아야 함`);
      assert.ok(!e.alternates.some(n => by[n].tier === 0), `[U86] ${k} ${e.type}: 미달자가 대기인데 스승이 앉음`); }
    if (e.alternates.some(n => by[n].tier === 0)) assert.ok(e.pair.every(n => by[n]?.tier === 0), `[U86] ${k} ${e.type}: 저절로 안 오르는 미달자(${e.alternates.filter(n => by[n].tier === 0).join('·')})가 대기인데 저절로 오르는 사람이 앉음`); }
  // [U86] 시험 기능(앞 병종이 저절로 올리지 못하는 중급 시험 기능 + 카이 전차병 경로의 뒤 전차병 시험 기능, model.examNeeds)과 시험 필수 목표는
  //   목표 목록에 있든 없든 마감 장(합류가 늦으면 합류 장)까지 그 종류 짝에 한 번 이상 앉는다.
  { for (const route of ['theodora', 'leda', 'dietrich', 'cai']) for (const n of Object.keys(tp[route] || {})) {
      if (rs0[route]?.people?.[n]?.roles?.['1'] === '수집' || avoid0.has(n)) continue;
      const need = [...model.examNeeds(route, n).map(x => ({ skill: x.skill, dl: x.deadline, why: x.exam + ' 시험' })), ...model.goalsOf(route, n).filter(g => g.kind === '시험 필수' && !/충족/.test(g.when)).map(g => ({ skill: g.skill, dl: model.deadline(route, n, g.skill), why: '시험 필수' }))];
      for (const x of need) { const rows = Object.entries(wt).filter(([k]) => k.startsWith(route + ':') && +k.split(':')[1] <= x.dl).flatMap(([, es]) => es.filter(e => e.skills.includes(x.skill)));
        assert.ok(rows.some(e => e.pair.includes(n)), `[U86] ${route} ${n} ${x.skill}(${x.why}): ${x.dl}장까지 훈련 짝에 없음`); } } }
  // 할 일 화면 훈련 표의 머리 글은 규칙과 같다(화면이 그리는 정본 계산 표 lib/canon/views.ts trainingView를 본다, Fable 검토 43 L12).
  assert.ok(read('content/data/weekly-training.json').rule.startsWith('이번 주 메뉴에 열린 종류별 1회·2명 · 저절로 안 오르는 미달자 먼저, 남는 자리는 스승 또는 주력 무기 미달자'), '[U86] 주간 훈련 규칙 글');
  { const flat = n => typeof n === 'string' ? n : n.children.map(flat).join(''), canon = loadCanon();
    for (const route of ['theodora', 'leda', 'dietrich', 'cai']) for (const ch of canon.training.chapters) { const head = flat(trainingView(route, ch, canon).tree.children[2].children[0]);
      assert.equal(head, '훈련·기능종류별 1회·2명 · 저절로 안 오르는 미달자 먼저, 남는 자리는 스승 또는 주력 무기 미달자', `[U86] ${route} ${ch}장 훈련 표 머리 글`); assert.ok(!head.includes('추천 2명 · 다음 후보'), '[U86] 훈련 표 머리 옛 글'); } }
  // [U87] 3부 최종 병종의 시험 조건은 1·2부에 미리.
  for (const p of ['1', '2']) { assert.ok(has('theodora', '단테', p, '기마술', 'D'), '[U87] 단테 세오도라판 기마술 D ' + p); assert.ok(has('leda', '카타냐', p, '비행술', 'C'), '[U87] 카타냐 레다판 비행술 C ' + p); assert.ok(has('cai', '티아라', p, '궁술', 'B'), '[U87] 티아라 카이판 궁술 B ' + p); assert.ok(has('leda', '무우', p, '백마술', 'C'), '[U87] 무우 레다판 백마술 C ' + p); }
  assert.ok(has('theodora', '세오도라', '1', '기마술', 'D'), '[U87] 세오도라 1부 기마술 D');
  assert.ok(has('theodora', '릴리안', '1', '기마술', 'D'), '[U87] 릴리안 세오도라판 기마술 D(보우 나이트)');
  assert.ok(ARMOR.some(s => has('leda', '에스메랄다', '1', s, 'C')), '[U87] 에스메랄다 레다판 중갑술(중장술) C(포트리스)');
  assert.ok(has('dietrich', '울턴드', '2', '창술', 'A'), '[U87] 울턴드 디트리히판 2부 창술 A(홀리 랜서)');
  for (const r of Object.values(tp)) if (r['시로코']?.['3']) assert.ok(!has(Object.keys(tp).find(k => tp[k] === r), '시로코', '3', '기마술'), '[U87] 시로코 3부 기마술 D 없음(디 아바타르)');
  // [U88] 우술라 3부: 궁술 S 주력, 검술 A.
  for (const [route, r] of Object.entries(tp)) if (r['우술라']?.['3']) { const g = r['우술라']['3'].goals; assert.ok(g.some(x => x.skill === '궁술' && x.target === 'S' && x.kind === '주력'), '[U88] 우술라 궁술 S 주력 ' + route); assert.ok(g.some(x => x.skill === '검술' && x.target === 'A'), '[U88] 우술라 검술 A ' + route); assert.ok(!g.some(x => x.skill === '검술' && x.kind === '주력'), '[U88] 우술라 검 주력 아님 ' + route); }
  // [U89] 해금은 이월: 늦게 합류한 단테·파비오 디트리히판은 트루바두르(해금 전에는 샤먼, 안 열리면 바테스).
  for (const n of ['단테', '파비오']) { assert.deepEqual(pg.dietrich[n]['2'].classes, ['트루바두르'], `[U89] ${n} 디트리히 2부`); assert.ok(pg.dietrich[n]['1'].pathNotes.some(t => t.includes('해금') && t.includes('샤먼') && t.includes('바테스')), `[U89] ${n} 해금 메모`); assert.ok(has('dietrich', n, '1', '기마술', 'D'), `[U89] ${n} 기마술 D`); }
  // [U90] 디트리히 재진행판 병종(1부 경로·2부)과 경로 이유 단계가 같다.
  const plan = { '에스메랄다': [['병사', '천익병', '드래군'], ['드래군']], '디트리히': [['투사', '브리건드', '워리어'], ['워리어']], '미카엘라': [['사냥병', '아처', '레인저'], ['레인저']], '우술라': [['사냥병', '전차병'], ['전차병']], '파비오': [['주술사', '샤먼', '트루바두르'], ['트루바두르']], '단테': [['주술사', '샤먼', '트루바두르'], ['트루바두르']], '울턴드': [['주술사', '천익병', '드래군'], ['드래군']] };
  for (const [n, [p1, p2]] of Object.entries(plan)) { assert.deepEqual(pg.dietrich[n]['1'].classes, p1, `[U90] ${n} 1부`); assert.deepEqual(pg.dietrich[n]['2'].classes, p2, `[U90] ${n} 2부`);
    for (const p of ['1', '2']) assert.deepEqual(cpr.dietrich[n][p].steps.map(s => s.class), pg.dietrich[n][p].classes, `[U90] ${n} ${p}부 경로 이유`); }
  assert.ok(!has('cai', '울턴드', '1', '창술') && !has('cai', '울턴드', '2', '창술'), '[U90] 울턴드 카이판 창술 목표는 디트리히판으로');
  // [U90] 울턴드 디트리히판은 1·2부 실제 출격(본대)하고, 3부 홀리 랜서 시험 전에 카이판으로 융합한다.
  { const sel = read('content/data/roster-selection.json').routes.dietrich.people;
    for (const p of ['1', '2']) assert.equal(sel['울턴드'].roles[p], '본대', `[U90] 울턴드 디트리히 ${p}부 본대`);
    assert.ok(['홀리 랜서', '융합', '300'].every(w => pg.dietrich['울턴드'].fusion.includes(w)), '[U90] 울턴드 디트리히판 융합 필수 글');
    // 편성 이유에 옛 병종이 남지 않는다(파비오·단테의 "해금 안 되면 바테스"는 허용).
    for (const n of Object.keys(plan)) for (const p of ['1', '2']) { const t = sel[n].reasons[p]; assert.ok(!t.includes(OLD[n]) || (OLD[n] === '바테스' && t.includes('해금')), `[U90] ${n} 디트리히 편성 이유 ${p}부에 옛 병종 ${OLD[n]}`); }
    assert.ok(!/물리|빈칸일 때만/.test(Object.values(sel['울턴드'].reasons).join(' ')), '[U90] 울턴드 편성 이유 옛 물리판'); }
  // [U90] 팀 화면 루트 편성(원본 react-content teamSections.routes와 화면 자료 lib/canon/views.ts routeRosterView — 3단계 전에는 표시 display-parity routeTeams HTML)의 디트리히 병종이 부별 목표와 같다.
  { const sel = read('content/data/roster-selection.json').routes.dietrich.people, h = rc.teamSections.routes, panel = h.slice(h.indexOf('id="panel-dietrich"'), h.indexOf('id="panel-cai"'));
    for (const p of ['1', '2']) { const s = panel.indexOf(`data-content-phase="${p}"`), part = panel.slice(s, panel.indexOf('</ul></section>', s)), view = routeRosterView('dietrich', p).part;
      const src = Object.fromEntries([...part.matchAll(/<div class="name-line"><b>([^<]+)<\/b>(?:(?!<\/li>).)*?data-class-name="([^"]+)"/gs)].map(m => [m[1], m[2]])), shown = Object.fromEntries(view.units.map(u => [u.name, u.className]));
      for (const n of Object.keys(plan)) if (n !== '단테') { assert.equal(src[n], pg.dietrich[n][p].classes.at(-1), `[U90] 팀 원본 디트리히 ${p}부 ${n}`); assert.equal(shown[n], pg.dietrich[n][p].classes.at(-1), `[U90] 팀 화면 디트리히 ${p}부 ${n}`);
        // 역할 글은 편성 이유(roster-selection)와 같다.
        assert.ok(part.includes(`<b>${n}</b></div><p class="unit-role">${sel[n].reasons[p]}</p>`), `[U90] 팀 원본 디트리히 ${p}부 ${n} 역할 글`); assert.equal(view.units.find(u => u.name === n)?.reason, spaced(sel[n].reasons[p]), `[U90] 팀 화면 디트리히 ${p}부 ${n} 역할 글`); } }
    assert.ok(!JSON.stringify(routeRosterView('cai', '1')).includes('창 A는 최종 홀리 랜서 전까지 준비'), '[U90] 팀 화면 카이 울턴드 창술은 디트리히판 융합'); }
  // [U90] 2부 본대(roster-selection 2부 역할 본대)는 모두 그 루트 2부 편성 묶음 인물에 있다. 디트리히 2부: 울턴드 본대, 카타냐 예비(사용자 결정).
  { const pbk = canonRead('content/data/playbook.json'), rsel = read('content/data/roster-selection.json').routes, GID = { theodora: 'team-war-theodora', leda: 'team-war-leda', dietrich: 'team-war-dietrich', cai: 'team-cai-war' };
    for (const [route, gid] of Object.entries(GID)) { const g = pbk.groups.find(x => x.id === gid) || assert.fail('[U90] 2부 편성 묶음 ' + gid); for (const [n, v] of Object.entries(rsel[route].people)) if (v.roles['2'] === '본대') assert.ok(g.people.includes(n), `[U90] ${route} 2부 본대 ${n}이 2부 편성 묶음에 없음`); }
    assert.equal(rsel.dietrich.people['카타냐'].roles['2'], '보완', '[U90] 카타냐 디트리히 2부 예비'); assert.ok(rsel.dietrich.part2Core.includes('울턴드') && !rsel.dietrich.part2Core.includes('카타냐'), '[U90] 디트리히 2부 핵심 명단');
    // M5: 디트리히 할 일에 '마법 가능 리네'(헤비 아머는 백마법 불가)가 남지 않는다.
    for (const g of pbk.groups.filter(g => /^dietrich/.test(g.stage))) assert.ok(!JSON.stringify(g).includes('마법 가능 리네'), '[U90] 디트리히 ' + g.id + ' 마법 가능 리네');
    assert.ok(!canonText('content/data/starter-handoffs.json').includes('마법 가능 리네'), '[U90] 1부 시작 인계 자료 마법 가능 리네');
    assert.ok(!readFileSync('content/notes/chapter-route-plan.md', 'utf8').includes('마법 가능 리네'), '[U90] 참고 문서 chapter-route-plan.md 마법 가능 리네');
    // 인물 카드 원본의 역할 칸(data-role·역할 배지)과 표시 자료 역할이 편성 이유(roster-selection)와 같다: 디트리히 재진행 7명 + 카타냐.
    for (const [n, slug] of Object.entries({ 디트리히: 'dietrich', 에스메랄다: 'esmeralda', 미카엘라: 'mikaela', 우술라: 'ursula', 파비오: 'fabio', 단테: 'dante', 울턴드: 'ultand', 카타냐: 'catania' })) { const p = rc.people.find(x => x.id === 'person-dietrich-' + slug), q = dp.people.find(x => x.id === p.id), R = rsel.dietrich.people[n].roles;
      for (const ph of ['1', '2', '3']) { assert.ok(p.html.includes(`data-role${ph}="${R[ph]}"`) && (!p.html.includes('class="unit-role') || p.html.includes(`<strong class="unit-role role-${R[ph]}" data-goal-phase="${ph}">${R[ph]}<`)), `[U90] ${n} 카드 ${ph}부 역할`); assert.equal(q.roles[ph], R[ph], `[U90] ${n} 표시 카드 ${ph}부 역할`); } }
    for (const st of rc.stages.filter(s => /^dietrich/.test(s.id))) for (const b of st.blocks) assert.ok(!/마법 가능 (<a [^>]*><span>)?리네/.test(b.html.replace(/<img [^>]*>/g, '')), '[U90] 디트리히 원본 ' + b.id + ' 마법 가능 리네'); }
  // [U90] 장별 골드의 울턴드 시험비는 기본 항목(이번 장 지출): 10장 천익병 중급, 12장 드래군 상급(옛 물리판·선택 추가 아님).
  { const g = read('content/data/chapter-gold.json').routes.dietrich, has2 = (c, w) => g.find(x => x.chapter === c).items.some(i => i.label.includes('울턴드') && i.label.includes(w)); assert.ok(has2(10, '천익병') && has2(12, '드래군'), '[U90] 울턴드 시험비 기본 항목'); assert.ok(!g.some(c => (c.extras || []).some(x => x.label.includes('울턴드'))), '[U90] 울턴드 시험비가 선택 추가에 남음'); }
  for (const ch of read('content/data/chapter-gold.json').routes.dietrich) for (const x of [...ch.items, ...(ch.extras || [])]) { const t = x.label + ' ' + (x.note || ''); if (t.includes('울턴드')) assert.ok((t.includes('천익병') || t.includes('드래군')) && !/물리판|검B/.test(t) && x.kind === 'due', `[U90] 디트리히 ${ch.chapter}장 골드 울턴드 줄`); } }

// 규칙 문서: 모든 규칙 줄은 '검사' 칸에 하나 이상의 파일을 적고, 그 파일에는 규칙 번호가 있다.
{ const doc = readFileSync('docs/user-rules.md', 'utf8'), rows = doc.split('\n').filter(l => /^\| [UP]\d\d \|/.test(l)), ids = new Set();
  assert.ok(rows.length >= 40, '규칙 줄 수');
  for (const r of rows) { const id = r.match(/^\| ([UP]\d\d)/)[1]; assert.ok(!ids.has(id), '규칙 번호 중복 ' + id); ids.add(id);
    const files = [...r.split('|').at(-2).matchAll(/`([^`]+\.(?:mjs|md|ts|tsx))`/g)].map(m => m[1]);
    assert.ok(files.length, `${id}: 검사 칸에 파일 없음`);
    for (const f of files) { assert.ok(existsSync(f), `${id}: ${f} 없음`); assert.ok(readFileSync(f, 'utf8').includes(`[${id}]`), `${id}: ${f}에 [${id}] 표시 없음`); } } }
console.log('통과: 사용자 규칙 자료 검사');
