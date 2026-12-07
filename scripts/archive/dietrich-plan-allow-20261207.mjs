// 한 번 쓰는 도구(2026-12-07, 5단계 스테이지 9 dietrich-plan): migration-allow.json을 맞춘다(theodora-plan-allow-20261207.mjs와 같은 방식).
//   node scripts/archive/dietrich-plan-allow-20261207.mjs regen     — 재생성 다른 줄(canon-check와 같은 diffs)을 regen에 이유와 함께 더하고, 더는 안 나오는 항목은 지운다
//   node scripts/archive/dietrich-plan-allow-20261207.mjs snapshot  — u91-hand-allow-20261207.mjs snapshot과 같은 줄 비교로 snapshot 항목을 만든 뒤, 전부터 있던 항목(스테이지 8)은 그 이유를 그대로 두고 새 항목에 이유를 단다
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
const ST = '스테이지 9 dietrich-plan';
const U91_HAND = `[U91] 사용자 결정 12-05 손 글 명사형(${ST}, 뜻·숫자 그대로)`;
const U91_GEN = g => `[U91] 1부 틀 ${g} 명사형(${ST}, 옛 손 글 줄을 틀 줄로, 뜻·숫자 그대로)${g === 'service-sunday' ? " · service-sunday 인자 left(디트리히 1부 봉사 줄은 봉사 신 순서 앞에 '남은 '이 붙는 꼴, 넷째 봉사 틀 대신 인자를 넓힘)" : ''}`;
const U93_GOLD = `[U93] 사용자 결정 12-07(${ST}): 디트리히 1부 1~3장 골드 칸을 3부와 같은 표 꼴로(gold.json, "지출 전 권장 최소 0G"·빈 표·안내 두 문단, 목표 0G라 유지 줄 없음). 옛 "추가 돈벌이 목표 0G"·안내 한 문단 대체`;
const U94 = `[U94] 사용자 결정 12-07(${ST}): 지원 집중 줄 대상 인물은 모두 얼굴 단추(di-02 이오, 화면은 12-07 배포부터 이미 얼굴)`;
const FABIO = `막타 배분 얼굴(${ST}): 옛 HTML은 같은 인물(파비오)의 첫 링크만 그림이 없고 같은 줄 다른 링크는 그림이 있었다 — 이전 스크립트는 그림 있는 링크로도 나오는 인물을 bare에 넣지 않아 둘 다 얼굴(miss-di05·di10-fabio-chain·miss-di12-answerer, 인물 그림 +1 — 보이는 바뀜)`;
const GOLDJSON = `gold.json 디트리히 1부 꼴 표식(${ST}: 할 일 화면 옛 꼴 인물 칩·물품 뒤 글·기능 등급 칩·재료 단추 등을 --gold-markup으로 옮김, 글자·띄어쓰기는 gold.json 그대로). 맨글이 바뀐 곳은 '궁술C'→'궁술 C' 꼴 띄어쓰기(준비 화면은 전부터 띄어 보임)`;
const PLAIN_SP = ` · 표시 대체 글 숫자 앞 띄어씀('지원2'→'지원 2' 등, 새 트리 글과 같게, 화면은 전부터 displayText로 띄어 보임)`;
const canon = loadCanon(), file = canon.chapters['dietrich-plan'], groups = playbookGroups(canon, 'dietrich-plan');
const genOf = new Map(file.chapters.flatMap(ch => ch.blocks).filter(b => b.kind === 'group' && b.gen).flatMap(b => b.actions.filter(a => a.line !== undefined).map(a => [a.id, b.gen])));
const ck = JSON.parse(readFileSync('content/derived/checklist.json', 'utf8')).stages;
const old = JSON.parse(readFileSync('content/data/playbook.json', 'utf8')).groups.filter(g => g.stage === 'dietrich-plan');
const memo = new Set(['막타 배분', '지원 집중']);
const memoMoved = new Set(old.filter(g => { const n = groups.find(x => x.id === g.id); return g.notes.some(x => memo.has(x.category)) && n && g.notes.map(x => x.category).join() !== n.notes.map(x => x.category).join(); }).map(g => g.id));
const sq = v => JSON.stringify(v ?? null).replace(/\s|\n/g, '');
const EXTRA = []; // [정규식(경로·전·후 JSON), 이유] — 스테이지에서 찾은 특수 바뀜
function reason(d) {
  const p = d.path, all = JSON.stringify([p, d.before, d.after]);
  for (const [re, r] of EXTRA) if (re.test(all)) return r;
  if (/#groupOrder$/.test(p)) return `장 안 묶음 자리(${ST}): 옛 playbook 순서(옛 HTML 블록 순서)와 장 파일 순서(옛 화면 순서)가 다름. 화면 장·순서 같음`;
  if (/#sourceId\./.test(p)) return `이름 없는 블록 자리 id 밀림(${ST}): 장 파일 순서 = 화면 순서라 옛 HTML 블록 순서와 다름. 화면 글·모양 같음`;
  if (/chapter-gold\.json|presentation\.json/.test(p)) return GOLDJSON;
  const cm = p.match(/checklist\.json\(([a-z0-9-]+)\)#\[(\d+)\]\.blocks\[(\d+)\]\.(\w+)/);
  const blockId = cm && ck.find(s => s.id === 'dietrich-plan').chapters[+cm[2]].blocks[+cm[3]].id;
  if (blockId && /^gold-dietrich-0[123]$/.test(blockId)) return U93_GOLD;
  const imgs = v => (JSON.stringify(v ?? '').match(/portraits\//g) || []).length, faceMore = imgs(d.after) > imgs(d.before);
  if (blockId && /fabio-chain|answerer/.test(blockId) && (/portraits|raw/.test(cm[4]) || faceMore)) return faceMore && cm[4] === 'notes' ? `${FABIO} · ${U91_HAND}` : FABIO;
  if (blockId === 'di-02' && cm[4] === 'notes' && faceMore) return `${U94} · ${U91_HAND}`;
  if (blockId && /^gold-dietrich-/.test(blockId)) return GOLDJSON;
  if (blockId && (cm[4] === 'portraits' || cm[4] === 'raw')) return U94;
  if (blockId && cm[4] === 'title') return `옛 react-content 블록 title 칸(${ST}): 날짜 뽑기·장 나누기만 읽음(장 머리 날짜 chapterDates는 날짜만 뽑아 같음), 화면 제목은 h3 글. 옛 title이 h3와 띄어쓰기가 달랐던 낡은 칸`;
  const gm = p.match(/playbook\.json\(dietrich-plan\)#\[(\d+)\]\.(notes|actions|title)/), g = gm && groups[+gm[1]];
  if (gm && gm[2] === 'notes' && memoMoved.has(g.id)) return `인계 메모 자리(${ST}): 옛 playbook은 '막타 배분'·'지원 집중'이 주의 줄 사이, 장 파일은 주의 줄 뒤(HTML은 늘 할 일 목록 앞에 그려 화면 같음). playbook 메모 순서만 다름${sq(d.before) !== sq(d.after) ? ' · 글은 [U91] 명사형·옛 사본 띄어쓰기' : ''}`;
  if (sq(d.before) === sq(d.after)) return `옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(${ST}, 글자는 같음)`;
  const am = p.match(/actions\.([^[\]#]+?)\[/) || p.match(/#actions\.(.+)$/);
  let id = am?.[1];
  if (!id && gm && gm[2] === 'actions') id = g.actions[+p.match(/actions\[(\d+)\]/)[1]]?.id;
  if (id && /display-overrides/.test(p) && /\d/.test(String(d.before)) && sq(String(d.before).replace(/(\D)(\d)/g, '$1 $2')) !== sq(d.before)) return U91_HAND + PLAIN_SP;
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
  // 바뀐 이유 셈은 아래
  for (const d of dropped) console.log('지움:', d.path, '·', d.reason.slice(0, 80));
  allow.regen = [...kept, ...added]; save();
  const by = {}; for (const a of allow.regen.filter(x => x.reason.includes(ST))) { const k = a.reason.replace(/\(.*$/s, '').slice(0, 50); by[k] = (by[k] || 0) + 1; }
  console.log({ kept: kept.length, added: added.length, dropped: dropped.length, total: allow.regen.length }, by);
} else if (mode === 'snapshot') {
  const key = e => JSON.stringify([e.path, e.before ?? null, e.after ?? null]);
  const prev = new Map(allow.snapshot.map(e => [key(e), e.reason]));
  const r = spawnSync(process.execPath, ['scripts/archive/u91-hand-allow-20261207.mjs', 'snapshot'], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status) { process.stderr.write(r.stderr); process.exit(1); }
  const a = JSON.parse(readFileSync(P, 'utf8'));
  const ws = s => (s || '').replace(/\s/g, '');
  for (const e of a.snapshot) {
    if (prev.has(key(e))) { e.reason = prev.get(key(e)); continue; }
    const b = e.before ?? '', f = e.after ?? '', both = e.before != null && e.after != null, tasks = /dietrich-1\.tasks/.test(e.path);
    e.reason = /dietrich-1\.materials/.test(e.path) ? `${GOLDJSON} — 재료와 구매 탭 조건 칩(gold.json 글을 그대로 읽음)이 띄어 보임(보이는 바뀜)`
      : !/dietrich-1\.tasks|task-labels/.test(e.path) ? `${ST} 다른 화면 줄(확인 필요)`
      : tasks && /^## 글 \(/.test(b) && /^## 글 \(/.test(f) ? `${U93_GOLD} — 화면 글 줄 수`
      : tasks && /^## 그림 \(/.test(b) && /^## 그림 \(/.test(f) ? `${FABIO} · ${U94} — 그림 수`
      : tasks && !both && e.before == null && (/^(용도|준비액|금액|조건)$/.test(f) || /^실제 출격할 인물의 미보유 자격만 산다\./.test(f)) ? U93_GOLD
      : tasks && /추가 돈벌이 목표/.test(b) && /지출 전 권장 최소 0G/.test(f) ? U93_GOLD
      : both && ws(b) === ws(f) ? `옛 사본 띄어쓰기(${ST}: 체크 칸 글은 옛 playbook 사본이 숫자·이름 앞을 붙여 쓴 글, 장 파일 글은 띄어 씀. 글자는 같음)`
      : both ? `[U91] 사용자 결정 12-05 손 글·1부 틀 명사형(${ST})`
      : `${ST} 줄 수 바뀜(짝 없는 줄, 확인 필요)`;
  }
  writeFileSync(P, JSON.stringify(a, null, 2) + '\n');
  const by = {}; for (const e of a.snapshot) { const k = e.reason.slice(0, 40); by[k] = (by[k] || 0) + (e.count || 1); } console.log(by);
}
