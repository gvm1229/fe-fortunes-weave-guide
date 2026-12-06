// 한 번 쓰는 도구(2026-12-07, 사용자 결정 12-07 [U93]·[U94]): 카이 1부 골드 1~3장 표 꼴·5장 예시 줄 삭제·지원 집중 얼굴 뒤 migration-allow.json을 맞춘다.
//   node scripts/archive/u93-u94-allow-20261207.mjs regen     — 재생성 다른 줄(canon-check와 같은 diffs) 중 목록에 없는 것을 이유와 함께 더하고, 더는 안 나오는 항목은 지운다
//   node scripts/archive/u93-u94-allow-20261207.mjs snapshot  — snapshotBase와 지금 스냅숏의 바뀐 줄(줄 묶음)을 snapshot 항목으로 쓴다(이유는 줄 글로 나눔)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { loadCanon } from '../../lib/canon/load.ts';
import { checkBuilds } from '../canon-builds-check.mjs';
import { checkTeam } from '../canon-team-check.mjs';
import { checkTraining } from '../canon-training-check.mjs';
import { checkGold } from '../canon-gold-check.mjs';
import { checkChapters } from '../canon-chapters-check.mjs';

const P = 'content/canon/migration-allow.json', allow = JSON.parse(readFileSync(P, 'utf8'));
const save = () => writeFileSync(P, JSON.stringify(allow, null, 2) + '\n');
export const U93_GOLD = '[U93] 사용자 결정 12-07: 카이 1부 1~3장 골드 칸을 3부와 같은 gold.json 표 꼴로(지출 전 권장 최소 0G·빈 표·gold.json 안내 글 그대로, 임시 손 글 hand 없앰)';
export const U93_EXAMPLE = '[U93] 사용자 결정 12-07: 카이 1부 5장 골드 칸 예시 줄("미카엘라 영입용 3,000G만 지급했다면 9,000G부터 유지") 삭제(example 없앰)';
export const U94 = '[U94] 사용자 결정 12-07: 지원 집중 줄 대상은 모두 얼굴 단추(카이 5장 알렉산드라·이오, bare 없앰)';
const mode = process.argv[2];
if (mode === 'regen') {
  const canon = loadCanon(), diffs = [];
  for (const f of [checkBuilds, checkTeam, checkTraining, checkGold, checkChapters]) f(canon, diffs);
  const key = d => JSON.stringify([d.path, d.before ?? null, d.after ?? null]);
  const got = new Set(diffs.map(key)), listed = new Set(allow.regen.map(key));
  const kept = allow.regen.filter(d => got.has(key(d))), dropped = allow.regen.filter(d => !got.has(key(d)));
  const reason = d => { const m = d.path.match(/checklist\.json\(cai-plan\)#\[(\d+)\]/); if (!m) throw new Error(`분류 못 함: ${d.path}`); const ch = +m[1];
    if (ch <= 3) return U93_GOLD; if (ch === 5) return U93_EXAMPLE; throw new Error(`분류 못 함: ${d.path}`); };
  const added = diffs.filter(d => !listed.has(key(d))).map(d => ({ path: d.path, before: d.before ?? null, after: d.after ?? null, reason: reason(d) }));
  for (const d of dropped) console.log('지움:', d.path, '·', d.reason);
  allow.regen = [...kept, ...added]; save();
  console.log({ kept: kept.length, added: added.length, dropped: dropped.length, total: allow.regen.length });
} else if (mode === 'snapshot') {
  const base = allow.snapshotBase, out = [];
  const count = t => { const m = new Map(); for (const l of t.split(/\r?\n/)) m.set(l, (m.get(l) || 0) + 1); return m; };
  for (const f of readdirSync('content/snapshot').filter(f => f.endsWith('.txt'))) {
    const path = `content/snapshot/${f}`, old = spawnSync('git', ['show', `${base}:${path}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (old.status !== 0) throw new Error(`기준에 없는 스냅숏: ${path}`);
    const a = count(old.stdout), b = count(readFileSync(path, 'utf8'));
    for (const [side, x, y] of [['-', a, b], ['+', b, a]]) for (const [line, n] of x) { const c = n - (y.get(line) || 0); if (c > 0) out.push({ path, side, line, n: c }); }
  }
  // 카이 1부 할 일 화면만 바뀐다. 지원 집중 얼굴([U94])은 트리가 인물 그림을 묶음 얼굴 줄로 모으고(이미 있는 얼굴이라 중복 제거) 대상 이름은 전과 같은 단추라 화면 글이 바뀌지 않는다.
  // 더한 줄(+)은 1~3장 표 꼴, 지운 줄(-)은 1~3장 옛 손 글이면 표 꼴, 나머지(5장 예시 줄 표·미카엘라 칩 그림)는 예시 줄 삭제. 머리 수 줄(## 글·## 그림)은 둘 다.
  const why = e => { if (e.path !== 'content/snapshot/cai-1.tasks.txt') throw new Error(`예상 밖 스냅숏 바뀜: ${e.path} ${e.line}`);
    if (/^## /.test(e.line)) return `${U93_GOLD} · ${U93_EXAMPLE.replace('[U93] 사용자 결정 12-07: ', '')}(화면 머리 수)`;
    if (e.side === '+' || /추가 돈벌이 목표|보관\.$|강제 없음|적립 준비$/.test(e.line)) return U93_GOLD;
    return U93_EXAMPLE; };
  allow.snapshot = out.map(e => ({ path: e.path, before: e.side === '-' ? e.line : null, after: e.side === '+' ? e.line : null, ...(e.n > 1 ? { count: e.n } : {}), reason: why(e) }));
  save(); for (const e of allow.snapshot) console.log(e.path, e.count || 1, JSON.stringify(e.before), '→', JSON.stringify(e.after), '·', e.reason.slice(0, 12));
}
