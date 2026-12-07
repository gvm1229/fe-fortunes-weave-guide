// 한 번 쓰는 도구(2026-12-07, 5단계 스테이지 7 leda-plan): migration-allow.json을 맞춘다(cai-plan-allow-20261207.mjs와 같은 방식).
//   node scripts/archive/leda-plan-allow-20261207.mjs regen     — 재생성 다른 줄(canon-check와 같은 diffs)을 regen에 이유와 함께 더하고, 더는 안 나오는 항목은 지운다
//   node scripts/archive/leda-plan-allow-20261207.mjs snapshot  — u91-hand-allow-20261207.mjs snapshot과 같은 줄 비교로 snapshot 항목을 만든 뒤 이유를 다시 단다
// 이유 분류: [U93] 1~3장 골드 표 꼴·5장 예시 줄 삭제 · [U94] 지원 대상 얼굴 · 옛 HTML 고침(이름 없는 기능 칩·닫히지 않은 굵은 글·12장 골드 금액 표식) ·
//   gold.json 꼴 표식 · 인계 메모 자리 · 옛 블록 title · 옛 사본 띄어쓰기 · 옛 playbook 글이 화면 글과 달랐던 줄 · [U91] 1부 틀 · [U91] 손 글.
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
const ST = '스테이지 7 leda-plan';
const PARTICLE = " · 조사 고침(권장 Lv5·Lv35 뒤 '을'→'를', Fable 검토 51 L7과 같은 틀)";
const U91_HAND = `[U91] 사용자 결정 12-05 손 글 명사형(${ST}, 뜻·숫자 그대로)`;
const U91_GEN = (g, d) => `[U91] 1부 틀 ${g} 명사형(${ST}, 옛 손 글 줄을 틀 줄로, 뜻·숫자 그대로)${g === 'xp-review' && /을 넘기기/.test(d.before || '') && /를 넘기기/.test(d.after || '') ? PARTICLE : ''}${g === 'service-sunday' ? ' · 새 틀 service-sunday(레다 1부 일요일 갱신 봉사 꼴 23묶음)' : ''}`;
export const U93_GOLD = `[U93] 사용자 결정 12-07(${ST}): 레다 1부 1~3장 골드 칸을 3부와 같은 표 꼴로(gold.json, "지출 전 권장 최소 0G"·빈 표·안내 두 문단, 목표 0G라 유지 줄 없음). 옛 "추가 돈벌이 목표 0G"·안내 한 문단 대체`;
export const U93_EXAMPLE = `[U93] 사용자 결정 12-07(${ST}): 레다 1부 5장 골드 칸 예시 줄("피아나 영입용 3,000G만 지급했다면 10,400G부터 유지하면 됩니다.") 삭제`;
export const U94 = `[U94] 사용자 결정 12-07(${ST}): 지원 집중 줄 대상 인물은 모두 얼굴 단추(장 파일 bare 없음)`;
const SKILL_CHIP = `옛 HTML 고침(${ST}): 이름 없는 기능 칩(검 그림만) + 뒤 맨글 '검술'을 칩 하나 {skill:sword}로(화면 글 같음, 그림 수 같음. 이름이 칩 안에 들어가 기존 기능 칩 모양이 됨 — 조금 보이는 바뀜)`;
const STRONG = `옛 HTML 고침(${ST}): leda-04 '선더 소드 교환은…' 줄의 닫히지 않은 물품 굵은 글이 뒤 할 일·주의·그림까지 굵은 글로 감쌌던 것을 물품 이름 뒤에서 닫음(화면 글 같음, 그 할 일 글·재료 주의 줄·탐색 그림의 굵기 풀림)`;
const GOLD12 = `12장 골드 '해당할 때만 추가' 누조 줄 메모의 금액 1,500G를 금액 표식으로(${ST}: 같은 글의 11장 표 메모와 같은 꼴, 화면 글 같음)`;
const TALBOS = ` · 옛 playbook 사본의 '탈보스 남도(Talbos South Road)'는 화면 트리 글에서 b4e6a86(11-15, 같은 말 괄호 [U31])로 이미 뺀 글. 화면 글이 새것(git log -S)`;
const PLAIN_SP = ` · 표시 대체 글 숫자 앞 띄어씀('지원2'→'지원 2'·'지원3·명성10'→'지원 3·명성 10', 새 트리 글과 같게, 화면은 전부터 displayText로 띄어 보임)`;
const canon = loadCanon(), file = canon.chapters['leda-plan'], groups = playbookGroups(canon, 'leda-plan');
const genOf = new Map(file.chapters.flatMap(ch => ch.blocks).filter(b => b.kind === 'group' && b.gen).flatMap(b => b.actions.filter(a => a.line !== undefined).map(a => [a.id, b.gen])));
const plainSp = new Set(['leda-02--support-queue', 'recruit-all-leda-jester-20261112--cond']);
const oldCk = JSON.parse(readFileSync('content/derived/checklist.json', 'utf8')).stages.find(s => s.id === 'leda-plan');
const old = JSON.parse(readFileSync('content/data/playbook.json', 'utf8')).groups.filter(g => g.stage === 'leda-plan');
const memo = new Set(['막타 배분', '지원 집중']);
const memoMoved = new Set(old.filter(g => g.notes.findIndex(n => memo.has(n.category)) > 0).map(g => g.id));
const sq = v => JSON.stringify(v ?? null).replace(/\s|\n/g, '');
function reason(d) {
  const p = d.path;
  if (/#groupOrder$/.test(p)) return `장 사이 묶음 옮김(${ST})`;
  if (/chapter-gold\.json|presentation\.json/.test(p)) return `gold.json 레다 1부 꼴 표식(${ST}: 할 일 화면 옛 꼴 인물 칩·물품 뒤 글·기능 등급 칩·12장 누조 줄 철의 활 맨글). 맨글이 바뀐 곳은 '궁술C'→'궁술 C'(기능 등급 칩 {skill:bow:C})·'제외.2부'→'제외. 2부'(준비 화면은 전부터 띄어 보임)`;
  const cm = p.match(/checklist\.json\(leda-plan\)#\[(\d+)\]\.blocks\[(\d+)\]\.(\w+)/), blockId = cm && oldCk.chapters[+cm[1]].blocks[+cm[2]].id;
  if (blockId && /^gold-leda-0[123]$/.test(blockId)) return U93_GOLD;
  if (blockId === 'gold-leda-05') return U93_EXAMPLE;
  if (blockId === 'gold-leda-12') return GOLD12;
  if (blockId === 'entry-leda-boons' && cm[3] === 'notes' && /검술/.test(JSON.stringify([d.before, d.after]))) return `${SKILL_CHIP} · ${U91_HAND}`;
  if (blockId === 'leda-04' && (/leda-04--739e3a3951/.test(p) || /\.notes\[0\]\.children\[0\]\.children\[(2\]\.children\[0\]|3\])/.test(p))) return `${STRONG} · ${U91_HAND}`;
  if (blockId && cm[3] === 'portraits') return U94;
  if (blockId && cm[3] === 'title') return `옛 react-content 블록 title 칸(${ST}): 날짜 뽑기·장 나누기만 읽음(장 머리 날짜 chapterDates는 날짜만 뽑아 같음), 화면 제목은 h3 글. 옛 title이 h3와 띄어쓰기가 달랐던 낡은 칸`;
  const gm = p.match(/playbook\.json\(leda-plan\)#\[(\d+)\]\.(notes|actions|title)/), g = gm && groups[+gm[1]];
  if (gm && gm[2] === 'notes' && memoMoved.has(g.id)) return `인계 메모 자리(${ST}): 옛 playbook은 '막타 배분'·'지원 집중'이 주의 줄 사이, 장 파일은 주의 줄 뒤(HTML은 늘 할 일 목록 앞에 그려 화면 같음). playbook 메모 순서만 다름${sq(d.before) !== sq(d.after) ? ' · 글은 [U91] 명사형·옛 사본 띄어쓰기' : ''}`;
  if (sq(d.before) === sq(d.after)) return `옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(${ST}, 글자는 같음)`;
  const am = p.match(/actions\.([^[\]#]+?)\[/) || p.match(/#actions\.(.+)$/);
  let id = am?.[1];
  if (!id && gm && gm[2] === 'actions') id = g.actions[+p.match(/actions\[(\d+)\]/)[1]]?.id;
  if (id === 'team-leda-halvin-material--2' && /Talbos/.test(d.before || '')) return U91_HAND + TALBOS;
  if (id && plainSp.has(id) && /display-overrides/.test(p)) return U91_HAND + PLAIN_SP;
  if (id && genOf.has(id)) return U91_GEN(genOf.get(id), d);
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
  // 이번 스테이지가 단 이유는 다시 계산한다(다시 돌릴 때 갱신)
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
    const b = e.before ?? '', f = e.after ?? '', both = e.before != null && e.after != null;
    // [U94] 대상 얼굴은 화면 부품이 12-07 배포(Fable 검토 52)부터 이미 그려 이 스테이지 스냅숏 바뀜 없음. [U93]: 1~3장 표 꼴(장마다 표 머리 3줄·gold.json 둘째 안내 문단 1줄 +), 5장 예시 표(머리 3줄·피아나 칩·금액·예시 글, 그림 1) −
    const tasks = /leda-1\.tasks/.test(e.path);
    e.reason = tasks && /^## 글 \(/.test(b) && /^## 글 \(/.test(f) ? `${U93_GOLD} · ${U93_EXAMPLE} — 화면 글 줄 수(1~3장 표 꼴 +12줄, 5장 예시 표 −6줄)`
      : tasks && /^## 그림 \(/.test(b) && /^## 그림 \(/.test(f) ? `${U93_EXAMPLE} — 그림 수(5장 예시 표의 피아나 칩 그림 −1)`
      : tasks && !both && e.after == null && (/^(용도|금액|조건|피아나 영입용|3,000G)$/.test(b) || /만 지급했다면 .*부터 유지/.test(b) || /^\/assets\/portraits\/c50\.webp \| $/.test(b)) ? U93_EXAMPLE
      : tasks && !both && e.before == null && (/^(용도|금액|조건)$/.test(f) || /^실제 출격할 인물의 미보유 자격만 산다\./.test(f)) ? U93_GOLD
      : tasks && /추가 돈벌이 목표/.test(b) && /지출 전 권장 최소 0G/.test(f) ? U93_GOLD
      : both && ws(b) === ws(f) ? `옛 사본 띄어쓰기(${ST}: 체크 칸 글은 옛 playbook 사본이 숫자·이름 앞을 붙여 쓴 글, 장 파일 글은 띄어 씀. 글자는 같음)`
      : both ? `[U91] 사용자 결정 12-05 손 글·1부 틀 명사형(${ST})${/경험치 축복 끄기/.test(f) && /Lv(5|35)를/.test(f) ? PARTICLE : ''}${/Talbos/.test(b) ? TALBOS : ''}`
      : `${ST} 줄 수 바뀜(짝 없는 줄, 확인 필요)`;
  }
  // 관문은 같은 줄의 더함·지움을 순수 수로 센다: 표 머리(용도·금액·조건)는 1~3장 +3, 5장 예시 표 −1 → +2 한 항목
  for (const h of ['용도', '금액', '조건']) {
    const add = a.snapshot.find(e => /leda-1\.tasks/.test(e.path) && e.before == null && e.after === h), del = a.snapshot.find(e => /leda-1\.tasks/.test(e.path) && e.before === h && e.after == null);
    if (!add || !del) continue;
    const n = (add.count || 1) - (del.count || 1); add.count = n; if (n === 1) delete add.count;
    add.reason = `${U93_GOLD} · ${U93_EXAMPLE} — 표 머리 줄 '${h}'(1~3장 +3, 5장 예시 표 −1, 순수 +${n})`;
    a.snapshot.splice(a.snapshot.indexOf(del), 1);
  }
  writeFileSync(P, JSON.stringify(a, null, 2) + '\n');
  const by = {}; for (const e of a.snapshot) { const k = e.reason.slice(0, 40); by[k] = (by[k] || 0) + (e.count || 1); } console.log(by);
}
