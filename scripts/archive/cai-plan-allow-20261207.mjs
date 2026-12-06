// 한 번 쓰는 도구(2026-12-07, 5단계 스테이지 6 cai-plan): migration-allow.json을 맞춘다.
//   node scripts/archive/cai-plan-allow-20261207.mjs regen     — 재생성 다른 줄(canon-check와 같은 diffs)을 regen에 이유와 함께 더하고, 더는 안 나오는 항목은 지운다
//   스냅숏(snapshot) 항목은 u91-hand-allow-20261207.mjs snapshot과 같은 줄 비교로 만든 뒤 이유를 이 도구가 다시 단다: node scripts/archive/cai-plan-allow-20261207.mjs snapshot
// 이유 분류: 장 사이 묶음 옮김(#groupOrder) · 인계 메모 자리(playbook 메모 순서) · gold.json 꼴 표식 · 띄어쓰기(옛 사본) · 옛 블록 title · [U91] 1부 틀 · [U91] 손 글.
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
const ST = '스테이지 6 cai-plan';
const U91_HAND = `[U91] 사용자 결정 12-05 손 글 명사형(${ST}, 뜻·숫자 그대로)`, U91_GEN = g => `[U91] 1부 틀 ${g} 명사형(${ST}, 옛 손 글 줄을 틀 줄로, 뜻·숫자 그대로)${g === 'xp-review' ? PARTICLE : ''}`;
const PARTICLE = " · 조사 고침(권장 Lv5·Lv35 뒤 '을'→'를', Fable 검토 51 L7)";
const canon = loadCanon(), file = canon.chapters['cai-plan'], groups = playbookGroups(canon, 'cai-plan');
const genOf = new Map(file.chapters.flatMap(ch => ch.blocks).filter(b => b.kind === 'group' && b.gen).flatMap(b => b.actions.filter(a => a.line !== undefined).map(a => [a.id, b.gen])));
// 인계 메모를 주의 줄 뒤로 옮긴 묶음(옛 playbook에서 메모가 주의 줄 사이)
const old = JSON.parse(readFileSync('content/data/playbook.json', 'utf8')).groups.filter(g => g.stage === 'cai-plan');
const memo = new Set(['막타 배분', '지원 집중']);
const memoMoved = new Set(old.filter(g => { const i = g.notes.findIndex(n => memo.has(n.category)); return i > 0; }).map(g => g.id));
// [U13] 고침(스테이지 6): 카이 루트는 마법·회복 담당이 아니면 1·2부 전차병(루트판 cai.json 경로와 같은 화면의 다른 중급 줄도 전차병), 상급 자격은 자격만·출격은 전차병
export const U13 = {
  'ready-cai-noctula--readiness-middle': `[U13] ${'스테이지 6 cai-plan'}: 녹투라 8장 중급 {class:brigand} → {class:charioteer}(카이 루트 비마법·비회복은 1·2부 전차병, 루트판 cai.json 녹투라 1부 경로 투사→전차병, 같은 8장 다른 중급 줄도 전차병) · 글의 끝맺음은 그대로(명사형)`,
  'ready-cai-mikaela--readiness-skills': `[U13] ${'스테이지 6 cai-plan'}: 미카엘라 '물리 성장은 전차병·친밀도 5 탈것을 유지 가능' → '…탈것 유지'(상급 자격은 자격만, 2부 끝까지 출격은 전차병, 12-05 사용자 결정) · 끝맺음은 명사형`,
};
const sq = v => JSON.stringify(v ?? null).replace(/\s|\n/g, '');
function reason(d) {
  const p = d.path;
  if (/#groupOrder$/.test(p)) return `장 사이 묶음 옮김(${ST}): 장 파일은 화면 순서(옛 변환이 묶음 제목의 장으로 모은 순서)라 옛 HTML 블록 순서와 다름. 장 안 순서는 같아 화면 바뀜 없음`;
  if (/chapter-gold\.json|presentation\.json/.test(p)) return `gold.json 카이 1부 꼴 표식(${ST}: 할 일 화면 옛 꼴 인물 칩·재료 단추·물품 뒤 글·기능 등급 칩·전차병 맨글). 맨글이 바뀐 곳은 '궁술C'→'궁술 C'(기능 등급 칩 {skill:bow:C})·'제외.2부'→'제외. 2부'(준비 화면은 전부터 띄어 보임)`;
  const gm = p.match(/playbook\.json\(cai-plan\)#\[(\d+)\]\.(notes|actions|title)/), g = gm && groups[+gm[1]];
  if (gm && gm[2] === 'notes' && memoMoved.has(g.id)) return `인계 메모 자리(${ST}): 옛 playbook은 '막타 배분'·'지원 집중'이 주의 줄 사이, 장 파일은 주의 줄 뒤(HTML은 늘 할 일 목록 앞에 그려 화면 같음). playbook 메모 순서만 다름${sq(d.before) !== sq(d.after) ? ' · 글은 [U91] 명사형·옛 사본 띄어쓰기' : ''}`;
  if (/blocks\[\d+\]\.title$/.test(p)) return `옛 react-content 블록 title 칸(${ST}): 날짜 뽑기·장 나누기만 읽음(장은 장 파일이 정함), 화면 제목은 h3 글. 옛 title이 h3와 띄어쓰기가 달랐던 낡은 칸`;
  if (sq(d.before) === sq(d.after)) {
    if (/playbook\.json|display-overrides/.test(p)) return `옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(${ST}, 글자는 같음)`;
    return `카이 1부 시작 요약 추가 칸의 두 칸 빈칸(${ST}): 옛 HTML '세테스  알렉산드라' → 루트판 인계 그리기 한 칸. 인라인 빈칸이라 화면 글 같음`;
  }
  const am = p.match(/actions\.([^[\]#]+?)\[/) || p.match(/#actions\.(.+)$/);
  let id = am?.[1];
  if (!id && gm && gm[2] === 'actions') id = g.actions[+p.match(/actions\[(\d+)\]/)[1]]?.id;
  if (id && U13[id]) return U13[id];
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
  for (const d of dropped) console.log('지움:', d.path, '·', d.reason);
  allow.regen = [...kept, ...added]; save();
  const by = {}; for (const a of added) { const k = a.reason.replace(/\(.*$/s, '').slice(0, 40); by[k] = (by[k] || 0) + 1; }
  console.log({ kept: kept.length, added: added.length, dropped: dropped.length, total: allow.regen.length }, by);
} else if (mode === 'snapshot') {
  const r = spawnSync(process.execPath, ['scripts/archive/u91-hand-allow-20261207.mjs', 'snapshot'], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status) { process.stderr.write(r.stderr); process.exit(1); }
  const a = JSON.parse(readFileSync(P, 'utf8'));
  for (const e of a.snapshot) e.reason = /녹투라.*전차병|녹투라 준비|브리건드/.test(`${e.before}${e.after}`) && /브리건드/.test(e.before || '') ? U13['ready-cai-noctula--readiness-middle']
    : /탈것 유지/.test(e.after || '') && /유지 가능/.test(e.before || '') ? U13['ready-cai-mikaela--readiness-skills']
    : e.before != null && e.after != null && e.before.replace(/\s/g, '') === e.after.replace(/\s/g, '') ? `옛 사본 띄어쓰기(${ST}: 체크 칸 글은 옛 playbook 사본이 숫자·이름 앞을 붙여 쓴 글, 장 파일 글은 띄어 씀. 글자는 같음, Fable 검토 51 L1)`
    : e.before != null && e.after != null ? `[U91] 사용자 결정 12-05 손 글·1부 틀 명사형(${ST})${/경험치 축복 끄기/.test(e.after) && /Lv(5|35)를/.test(e.after) ? PARTICLE : ''}` : `${ST} 줄 수 바뀜(짝 없는 줄)`;
  writeFileSync(P, JSON.stringify(a, null, 2) + '\n');
}
