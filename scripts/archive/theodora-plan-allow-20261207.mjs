// 한 번 쓰는 도구(2026-12-07, 5단계 스테이지 8 theodora-plan): migration-allow.json을 맞춘다(leda-plan-allow-20261207.mjs와 같은 방식).
//   node scripts/archive/theodora-plan-allow-20261207.mjs regen     — 재생성 다른 줄(canon-check와 같은 diffs)을 regen에 이유와 함께 더하고, 더는 안 나오는 항목은 지운다
//   node scripts/archive/theodora-plan-allow-20261207.mjs snapshot  — u91-hand-allow-20261207.mjs snapshot과 같은 줄 비교로 snapshot 항목을 만든 뒤 이유를 다시 단다
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { loadCanon } from '../../lib/canon/load.ts';
import { playbookGroups } from '../../lib/canon/legacy-chapters.ts';
import { checkBuilds } from '../canon-builds-check.mjs';
import { checkTeam } from '../canon-team-check.mjs';
import { checkTraining } from '../canon-training-check.mjs';
import { checkGold } from '../canon-gold-check.mjs';
import { checkChapters } from '../canon-chapters-check.mjs';

const P = 'content/canon/migration-allow.json', allow = JSON.parse(readFileSync(P, 'utf8'));
const save = () => writeFileSync(P, JSON.stringify(allow, null, 2) + '\n');
const ST = '스테이지 8 theodora-plan';
const U91_HAND = `[U91] 사용자 결정 12-05 손 글 명사형(${ST}, 뜻·숫자 그대로)`;
const U91_GEN = g => `[U91] 1부 틀 ${g} 명사형(${ST}, 옛 손 글 줄을 틀 줄로, 뜻·숫자 그대로)${g === 'service-sunday' ? " · service-sunday 인자 pass:false(세오도라 1부 봉사 줄은 끝의 '자유행동 없으면 넘김' 문장이 없는 꼴, 셋째 봉사 틀 대신 인자를 넓힘)" : ''}`;
export const U93_GOLD = `[U93] 사용자 결정 12-07(${ST}): 세오도라 1부 1~3장 골드 칸을 3부와 같은 표 꼴로(gold.json, "지출 전 권장 최소 0G"·빈 표·안내 두 문단, 목표 0G라 유지 줄 없음). 옛 "추가 돈벌이 목표 0G"·안내 한 문단 대체`;
export const U94 = `[U94] 사용자 결정 12-07(${ST}): 지원 집중 줄 대상 인물은 모두 얼굴 단추(theo-07 알렉산드라, 화면은 12-07 배포부터 이미 얼굴)`;
const SKILL = `옛 HTML 고침(${ST}): prep-boons 그림 없는 기능 칩 '백마술'(사이트 전체에 하나뿐)을 그림 있는 기능 칩 {skill:white_magic}으로(글 같음, 기능 그림 +1 — 보이는 바뀜)`;
const GIFT = `옛 HTML 고침(${ST}): theo-03 선물 표식의 다른 이름 '두 자루 생선칼'을 물품 사전 이름 '한 쌍의 회칼'로([U49] 선물 이름은 한 이름, 사이트 다른 화면은 '한 쌍의 회칼'). 선물 그림·모양은 꼴 표식 {item:…|gift}로 그대로`;
const KOSHA = `옛 HTML 고침(${ST}): theo-08 물품 굵은 글의 다른 이름 '코샤루가 10개'를 물품 사전 이름 '코샬루 가아 10개'로(도감 확정 표기, 같은 화면 다다오 영입 줄과 같은 이름. 참조 글 물품은 사전 이름만 냄)`;
const GOLDJSON = `gold.json 세오도라 1부 꼴 표식(${ST}: 할 일 화면 옛 꼴 인물 칩·명성 {renown:}·지원 {n:지원 N}·물품 뒤 글·기능 등급 칩·재료 단추, 메모 줄 나눔은 글 속 줄바꿈 글자 20칸 — 옛 할 일 화면 줄 나눔 자리, Fable 검토 54 M2). 맨글이 바뀐 곳은 '궁술C'→'궁술 C'·'명성6'→'명성 6'·'지원3'→'지원 3'(준비 화면은 전부터 띄어 보임)·'뒤10/24'→'뒤 10/24'(옛 할 일 화면 글과 같게)·메모 줄바꿈 글자`;
const PLACE = `장소 이름 '코샤루 호수' → '코샬루 호수'(${ST}, Fable 검토 54 L4: 영입 정본 recruits.json·옛 자료 다수가 '코샬루 호수', 물품 사전 이름 '코샬루 가아'와 같은 표기)`;
const SOURCE = `이름 없는 블록 자리 id 밀림(${ST}): 장 파일 순서 = 화면 순서라 옛 HTML 블록 순서와 다름 — ready-theodora-dante(옛 HTML 92번째, 8장 묶음 사이)를 7장 끝에 두어 8장 점검 79→80, recruit-all-theodora-tialla-plan-20261112(옛 HTML 167번째, 12장 뒤)를 11장 끝에 두어 12장 점검 148→149. 화면 글·모양 같음`;
const ORDER = `장 안 묶음 자리(${ST}): 옛 playbook 순서(옛 HTML 블록 순서)와 장 파일 순서(옛 화면 순서)가 다른 곳 — ready-theodora-dante(8장 묶음 사이 → 7장 끝), 11장 영입 묶음 다섯(부카·세테스·피아나·자스민·마지데)이 옛 순서에서는 theo-12·연회 반복 묶음 뒤, recruit-all-theodora-tialla-plan(12장 뒤 → 11장 끝). 화면 장·순서 같음`;
const NEWER = ` · 옛 playbook 사본 글('레벨·병종·…등급 확인 · …C면 추가 훈련 생략')은 화면 트리 글('{병종}·{기능 C} 확인 · C 추가 훈련 생략')과 달랐던 줄. 장 파일은 화면 글로(5단계 계획 스테이지 1 메모: 화면 글이 새것, git log -S)`;
const PLAIN_SP = ` · 표시 대체 글 숫자 앞 띄어씀('지원2'→'지원 2' 등, 새 트리 글과 같게, 화면은 전부터 displayText로 띄어 보임)`;
const canon = loadCanon(), file = canon.chapters['theodora-plan'], groups = playbookGroups(canon, 'theodora-plan');
const genOf = new Map(file.chapters.flatMap(ch => ch.blocks).filter(b => b.kind === 'group' && b.gen).flatMap(b => b.actions.filter(a => a.line !== undefined).map(a => [a.id, b.gen])));
const plainSp = new Set(['theo-02--support-queue', 'theo-03--sirocco-support-renown']);
const newer = new Set(['loretta', 'sirocco', 'dante', 'ninae'].map(w => `ready-theodora-${w}--readiness-start`));
const ck = JSON.parse(readFileSync('content/derived/checklist.json', 'utf8')).stages;
const old = JSON.parse(readFileSync('content/data/playbook.json', 'utf8')).groups.filter(g => g.stage === 'theodora-plan');
const memo = new Set(['막타 배분', '지원 집중']);
// 메모 자리가 옮겨진 묶음: 옛·새 playbook 메모 분류 순서가 다르고 인계 메모가 있는 묶음(세오도라 1부는 '지원 집중'이 맨 앞·'막타 배분'이 주의 뒤인 묶음도 있음)
const memoMoved = new Set(old.filter(g => { const n = groups.find(x => x.id === g.id); return g.notes.some(x => memo.has(x.category)) && n && g.notes.map(x => x.category).join() !== n.notes.map(x => x.category).join(); }).map(g => g.id));
const sq = v => JSON.stringify(v ?? null).replace(/\s|\n/g, '');
function reason(d) {
  const p = d.path;
  if (/#groupOrder$/.test(p)) return ORDER;
  if (/#sourceId\./.test(p)) return SOURCE;
  if (/chapter-gold\.json|presentation\.json/.test(p)) return GOLDJSON;
  const cm = p.match(/checklist\.json\(([a-z0-9-]+)\)#\[(\d+)\]\.blocks\[(\d+)\]\.(\w+)/);
  const blockId = cm && ck.find(s => s.id === 'theodora-plan').chapters[+cm[2]].blocks[+cm[3]].id;
  if (blockId && /^gold-theodora-0[123]$/.test(blockId)) return U93_GOLD;
  if (blockId === 'prep-boons' && /백마술/.test(JSON.stringify([d.before, d.after])) && /skills/.test(JSON.stringify([d.before, d.after]) + p)) return `${SKILL} · ${U91_HAND}`;
  if (blockId === 'theo-03' && /생선칼|회칼/.test(JSON.stringify([d.before, d.after]))) return `${GIFT} · ${U91_HAND}`;
  if (blockId === 'theo-08' && /코샤루가|코샬루/.test(JSON.stringify([d.before, d.after]))) return `${KOSHA} · ${U91_HAND}`;
  if (blockId && cm[4] === 'portraits') return U94;
  if (blockId && cm[4] === 'raw') return U94;
  if (blockId && cm[4] === 'title') return `옛 react-content 블록 title 칸(${ST}): 날짜 뽑기·장 나누기만 읽음(장 머리 날짜 chapterDates는 날짜만 뽑아 같음), 화면 제목은 h3 글. 옛 title이 h3와 띄어쓰기가 달랐던 낡은 칸`;
  const gm = p.match(/playbook\.json\(theodora-plan\)#\[(\d+)\]\.(notes|actions|title)/), g = gm && groups[+gm[1]];
  if (/코샤루 호수/.test(JSON.stringify(d.before ?? ''))) return `${PLACE} · ${U91_HAND}`;
  if (gm && /코샤루가/.test(String(d.before))) return `${KOSHA} · ${U91_HAND}`;
  if (gm && /두 자루 생선칼/.test(String(d.before))) return `${GIFT} · ${U91_HAND}`;
  if (gm && gm[2] === 'notes' && memoMoved.has(g.id)) return `인계 메모 자리(${ST}): 옛 playbook은 '막타 배분'·'지원 집중'이 주의 줄 사이, 장 파일은 주의 줄 뒤(HTML은 늘 할 일 목록 앞에 그려 화면 같음). playbook 메모 순서만 다름${sq(d.before) !== sq(d.after) ? ' · 글은 [U91] 명사형·옛 사본 띄어쓰기' : ''}`;
  if (sq(d.before) === sq(d.after)) return `옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(${ST}, 글자는 같음)`;
  const am = p.match(/actions\.([^[\]#]+?)\[/) || p.match(/#actions\.(.+)$/);
  let id = am?.[1];
  if (!id && gm && gm[2] === 'actions') id = g.actions[+p.match(/actions\[(\d+)\]/)[1]]?.id;
  if (id && newer.has(id)) return U91_HAND + NEWER;
  if (id && plainSp.has(id) && /display-overrides/.test(p)) return U91_HAND + PLAIN_SP;
  if (id && genOf.has(id)) return U91_GEN(genOf.get(id));
  return U91_HAND;
}
const mode = process.argv[2];
if (mode === 'regen') {
  const diffs = [];
  for (const f of [checkBuilds, checkTeam, checkTraining, checkGold, checkChapters]) f(canon, diffs);
  const key = d => JSON.stringify([d.path, d.before ?? null, d.after ?? null]);
  const got = new Set(diffs.map(key)), listed = new Map(allow.regen.map(d => [key(d), d]));
  const kept = allow.regen.filter(d => got.has(key(d))), dropped = allow.regen.filter(d => !got.has(key(d)));
  const added = diffs.filter(d => !listed.has(key(d))).map(d => ({ path: d.path, before: d.before ?? null, after: d.after ?? null, reason: reason(d) }));
  for (const d of kept) if (d.reason.includes(ST)) d.reason = reason(d);
  for (const d of dropped) console.log('지움:', d.path, '·', d.reason.slice(0, 80));
  allow.regen = [...kept, ...added]; save();
  const by = {}; for (const a of allow.regen.filter(x => x.reason.includes(ST))) { const k = a.reason.replace(/\(.*$/s, '').slice(0, 50); by[k] = (by[k] || 0) + 1; }
  console.log({ kept: kept.length, added: added.length, dropped: dropped.length, total: allow.regen.length }, by);
} else if (mode === 'snapshot') {
  const r = spawnSync(process.execPath, ['scripts/archive/u91-hand-allow-20261207.mjs', 'snapshot'], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status) { process.stderr.write(r.stderr); process.exit(1); }
  const a = JSON.parse(readFileSync(P, 'utf8'));
  const ws = s => (s || '').replace(/\s/g, '');
  for (const e of a.snapshot) {
    const b = e.before ?? '', f = e.after ?? '', both = e.before != null && e.after != null, tasks = /theodora-1\.tasks/.test(e.path);
    e.reason = /theodora-1\.materials/.test(e.path) ? `${GOLDJSON} — 재료와 구매 탭 조건 칩(gold.json 글의 '명성6'·'지원3' 꼴을 그대로 읽음)이 '명성 6'·'지원 3'으로 띄어 보임(보이는 바뀜)`
      : !/theodora-1\.tasks|task-labels/.test(e.path) ? `${ST} 다른 화면 줄(확인 필요)`
      : tasks && /^## 글 \(/.test(b) && /^## 글 \(/.test(f) ? `${U93_GOLD} — 화면 글 줄 수`
      : tasks && /^## 그림 \(/.test(b) && /^## 그림 \(/.test(f) ? `${SKILL} — 그림 수`
      : tasks && !both && e.before == null && (/^(용도|준비액|금액|조건)$/.test(f) || /^실제 출격할 인물의 미보유 자격만 산다\./.test(f)) ? U93_GOLD
      : tasks && /추가 돈벌이 목표/.test(b) && /지출 전 권장 최소 0G/.test(f) ? U93_GOLD
      : /^ready-theodora-(loretta|sirocco|dante|ninae)--readiness-start \| /.test(b) ? `체크 칸 글 = 화면 글(${ST})${NEWER.replace(' · ', ': ')} · 손 글 명사형 함께(사용자 결정 12-05)`
      : /두 자루 생선칼/.test(b) ? `${GIFT} · 손 글 명사형 함께(사용자 결정 12-05)`
      : /코샤루 호수/.test(b) ? `${PLACE} · 손 글 명사형 함께(사용자 결정 12-05)`
      : /코샤루가/.test(b) ? `${KOSHA} · 손 글 명사형 함께(사용자 결정 12-05)`
      : /white-magic\.webp/.test(f) && !both ? SKILL
      : both && ws(b) === ws(f) ? `옛 사본 띄어쓰기(${ST}: 체크 칸 글은 옛 playbook 사본이 숫자·이름 앞을 붙여 쓴 글, 장 파일 글은 띄어 씀. 글자는 같음)`
      : both ? `[U91] 사용자 결정 12-05 손 글·1부 틀 명사형(${ST})`
      : `${ST} 줄 수 바뀜(짝 없는 줄, 확인 필요)`;
  }
  writeFileSync(P, JSON.stringify(a, null, 2) + '\n');
  const by = {}; for (const e of a.snapshot) { const k = e.reason.slice(0, 40); by[k] = (by[k] || 0) + (e.count || 1); } console.log(by);
}
