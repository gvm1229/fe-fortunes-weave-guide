// 한 번 쓰는 도구(2026-12-07, 6단계): migration-allow.json regen에 새로 나온 다른 줄을 주어진 이유로 더하고, 더는 안 나오는 항목은 지운다.
//   node scripts/archive/stage6-allow-20261207.mjs regen "<이유>"
//   node scripts/archive/stage6-allow-20261207.mjs snapshot "<이유>"  — u91-hand-allow-20261207.mjs snapshot으로 다시 만든 뒤 전부터 있던 항목은 이유 그대로, 새 항목에 주어진 이유
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { loadCanon } from '../../lib/canon/load.ts';
import { checkBuilds } from '../canon-builds-check.mjs';
import { checkTeam } from '../canon-team-check.mjs';
import { checkTraining } from '../canon-training-check.mjs';
import { checkGold } from '../canon-gold-check.mjs';
import { checkChapters } from '../canon-chapters-check.mjs';
const P = 'content/canon/migration-allow.json', [mode, why] = process.argv.slice(2);
if (!why) throw new Error('이유를 주세요');
const key = d => JSON.stringify([d.path, d.before ?? null, d.after ?? null]);
if (mode === 'regen') {
  const allow = JSON.parse(readFileSync(P, 'utf8')), canon = loadCanon(), diffs = [];
  for (const f of [checkBuilds, checkTeam, checkTraining, checkGold, checkChapters]) f(canon, diffs);
  const got = new Set(diffs.map(key)), listed = new Set(allow.regen.map(key));
  const kept = allow.regen.filter(d => got.has(key(d))), added = diffs.filter(d => !listed.has(key(d))).map(d => ({ path: d.path, before: d.before ?? null, after: d.after ?? null, reason: why }));
  allow.regen = [...kept, ...added]; writeFileSync(P, JSON.stringify(allow, null, 2) + '\n');
  console.log({ kept: kept.length, added: added.length, dropped: allow.regen.length - kept.length - added.length + (got.size - got.size), total: allow.regen.length });
} else if (mode === 'snapshot') {
  const prev = new Map(JSON.parse(readFileSync(P, 'utf8')).snapshot.map(e => [key(e), e.reason]));
  const r = spawnSync(process.execPath, ['scripts/archive/u91-hand-allow-20261207.mjs', 'snapshot'], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status) { process.stderr.write(r.stderr); process.exit(1); }
  const a = JSON.parse(readFileSync(P, 'utf8')); let n = 0;
  for (const e of a.snapshot) { if (prev.has(key(e))) e.reason = prev.get(key(e)); else { e.reason = why; n++; } }
  writeFileSync(P, JSON.stringify(a, null, 2) + '\n'); console.log({ new: n, total: a.snapshot.length });
}
