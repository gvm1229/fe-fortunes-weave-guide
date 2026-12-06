// 한 번 쓰는 도구(2026-12-07, 사용자 결정 12-05 1번): 장 파일 손 글 [U91] 바꾸기 뒤 migration-allow.json을 맞춘다.
//   node scripts/archive/u91-hand-allow-20261207.mjs regen     — 재생성 다른 줄(canon-check와 같은 diffs)로 regen 갱신(바뀐 after는 이유 뒤에 [U91]를 덧붙임, 새 항목은 [U91] 이유)
//   node scripts/archive/u91-hand-allow-20261207.mjs snapshot  — snapshotBase와 지금 스냅숏의 바뀐 줄을 파일마다 줄 비교(LCS)로 짝지어 snapshot 항목(before·after 한 쌍)으로 씀
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { loadCanon } from '../../lib/canon/load.ts';
import { checkBuilds } from '../canon-builds-check.mjs';
import { checkTeam } from '../canon-team-check.mjs';
import { checkTraining } from '../canon-training-check.mjs';
import { checkGold } from '../canon-gold-check.mjs';
import { checkChapters } from '../canon-chapters-check.mjs';

const P = 'content/canon/migration-allow.json', allow = JSON.parse(readFileSync(P, 'utf8'));
const REASON = '[U91] 사용자 결정 12-05 손 글 명사형';
const save = () => writeFileSync(P, JSON.stringify(allow, null, 2) + '\n');
const mode = process.argv[2];
if (mode === 'regen') {
  const canon = loadCanon(), diffs = [];
  for (const f of [checkBuilds, checkTeam, checkTraining, checkGold, checkChapters]) f(canon, diffs);
  const key = d => JSON.stringify([d.path, d.before ?? null, d.after ?? null]);
  const got = new Map(diffs.map(d => [key(d), d])), listed = new Map(allow.regen.map(d => [key(d), d]));
  const byPathBefore = new Map(allow.regen.filter(d => !got.has(key(d))).map(d => [JSON.stringify([d.path, d.before ?? null]), d]));
  const out = []; let kept = 0, changed = 0, added = 0, dropped = 0;
  for (const d of allow.regen) if (got.has(key(d))) { out.push(d); kept++; }
  for (const d of diffs) { if (listed.has(key(d))) continue;
    const prev = byPathBefore.get(JSON.stringify([d.path, d.before ?? null]));
    if (prev) { prev.after = d.after; prev.reason = prev.reason.includes(REASON) ? prev.reason : `${prev.reason} · ${REASON}(뜻·숫자 그대로)`; out.push(prev); byPathBefore.delete(JSON.stringify([d.path, d.before ?? null])); changed++; }
    else { out.push({ path: d.path, before: d.before ?? null, after: d.after ?? null, reason: `${REASON}(장 파일 글을 바꿨고 옛 파일 사본은 옛 글 그대로, 뜻·숫자 그대로)` }); added++; } }
  dropped = byPathBefore.size;
  for (const d of byPathBefore.values()) console.log('지움:', d.path);
  allow.regen = out; save(); console.log({ kept, changed, added, dropped, total: out.length });
} else if (mode === 'snapshot') {
  const base = allow.snapshotBase, entries = [];
  const files = new Set([...readdirSync('content/snapshot').filter(f => f.endsWith('.txt')).map(f => `content/snapshot/${f}`)]);
  for (const path of files) {
    const old = spawnSync('git', ['show', `${base}:${path}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (old.status !== 0) continue;
    const a = old.stdout.split(/\r?\n/), b = readFileSync(path, 'utf8').split(/\r?\n/);
    if (a.join('\n') === b.join('\n')) continue;
    // LCS 줄 비교: 바뀐 덩어리마다 지운 줄과 더한 줄을 순서대로 짝짓는다(수가 다르면 남는 줄은 한쪽만)
    const n = a.length, m = b.length, dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    let i = 0, j = 0, del = [], ins = [];
    const flush = () => { const k = Math.max(del.length, ins.length); for (let x = 0; x < k; x++) entries.push({ path, before: del[x] ?? null, after: ins[x] ?? null }); del = []; ins = []; };
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { flush(); i++; j++; }
      else if (j < m && (i === n || dp[i][j + 1] >= dp[i + 1][j])) ins.push(b[j++]);
      else del.push(a[i++]);
    }
    flush();
  }
  // 같은 쌍은 count로 묶는다
  const grouped = new Map();
  for (const e of entries) { const k = JSON.stringify([e.path, e.before, e.after]); const g = grouped.get(k); if (g) g.count = (g.count || 1) + 1; else grouped.set(k, { ...e }); }
  allow.snapshot = [...grouped.values()].map(e => ({ path: e.path, before: e.before, after: e.after, ...(e.count ? { count: e.count } : {}), reason: e.before != null && e.after != null ? REASON : `${REASON}(줄 수 바뀜, 짝 없는 줄)` }));
  save(); console.log({ pairs: entries.length, entries: allow.snapshot.length, unpaired: allow.snapshot.filter(e => e.before == null || e.after == null).length });
}
