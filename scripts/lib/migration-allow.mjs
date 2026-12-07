// 정본 이전 허용 목록 대조(content/canon/migration-allow.json, docs/canon-restructure-plan.md 4절). scripts/canon-check.mjs가 모든 재생성 비교를 모은 뒤 한 번 부른다.
//   regen: 정본(루트판·팀·영입)에서 다시 만든 옛 파일·칸이 지금 파일과 다른 곳. 다른 줄은 모두 목록에 있고, 목록에 남는 항목도 없어야 한다(정확히 같음).
//   snapshot: 화면 글 스냅숏(content/snapshot/*.txt)의 바뀐 줄을 snapshotBase 커밋과 줄 묶음(같은 줄의 개수)으로 비교. 바뀐 줄은 모두 목록에 있고, 남는 항목도 없어야 한다(Fable 검토 L4).
//   snapshotOrder: 개수가 같은 줄의 차례가 바뀐 파일(7단계 7-0). 바뀐 파일은 모두 목록에 있고 남는 항목도 없어야 한다.
//   snapshotAdded: snapshotBase에 없던 새 스냅숏 파일은 그 단계 바꾸기 전 코드로 만든 사본(base)과 비교한다(3단계에서 팀 격자·루트 편성 전부를 더함).
//   배포 뒤에는 snapshot·snapshotAdded(와 그 사본)를 비우고 snapshotBase를 그 배포 커밋으로 옮긴다. regen은 옛 파일을 지우는 7단계까지 남는다.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = p => JSON.parse(readFileSync(p, 'utf8'));

/** diffs: [{ path, before, after }] 전부. 돌려줌: 요약 글. */
export function checkAllow(diffs) {
  const allow = read('content/canon/migration-allow.json');
  const key = d => JSON.stringify([d.path, d.before ?? null, d.after ?? null]);
  const got = new Set(diffs.map(key)), listed = new Set(allow.regen.map(key));
  assert.equal(listed.size, allow.regen.length, '허용 목록 regen에 같은 항목이 두 번 있다');
  const missing = diffs.filter(d => !listed.has(key(d))), extra = allow.regen.filter(d => !got.has(key(d)));
  assert.deepEqual(missing.map(d => d.path), [], `정본 재생성이 옛 파일과 다른데 허용 목록(content/canon/migration-allow.json regen)에 없다:\n${missing.slice(0, 10).map(d => `  ${d.path}: ${JSON.stringify(d.before)} → ${JSON.stringify(d.after)}`).join('\n')}`);
  assert.deepEqual(extra.map(d => d.path), [], `허용 목록 regen에 있는데 실제로는 다르지 않다(목록을 줄인다):\n${extra.slice(0, 10).map(d => `  ${d.path}`).join('\n')}`);
  for (const d of allow.regen) assert.ok(typeof d.reason === 'string' && d.reason.length > 5, `허용 목록 이유 없음: ${d.path}`);

  let snapLines = 0;
  const base = allow.snapshotBase, added = allow.snapshotAdded || {};
  const git = base && spawnSync('git', ['rev-parse', '--verify', base + '^{commit}'], { encoding: 'utf8' });
  if (base) assert.ok(git.status === 0, `migration-allow.json snapshotBase 커밋이 없다: ${base}`);
  if (!base) assert.deepEqual([allow.snapshot, Object.keys(added)], [[], []], 'snapshot·snapshotAdded 항목이 있으면 snapshotBase(비교할 커밋)가 있어야 한다');
  if (base && existsSync('content/snapshot')) {
    const allowed = new Map();
    for (const e of allow.snapshot) { assert.ok(typeof e.reason === 'string' && e.reason.length > 5, `허용 목록 이유 없음: ${e.path}`); for (const [side, v] of [['-', e.before], ['+', e.after]]) if (v != null) { const k = `${e.path}\u0000${side}\u0000${v}`; allowed.set(k, (allowed.get(k) || 0) + (e.count || 1)); } }
    const changedAll = new Map(), orderMoved = new Set(), orderAllowed = new Set((allow.snapshotOrder || []).map(e => { assert.ok(typeof e.reason === 'string' && e.reason.length > 5, `허용 목록 이유 없음: ${e.path}`); return e.path; }));
    const count = text => { const m = new Map(); for (const l of text.split(/\r?\n/)) m.set(l, (m.get(l) || 0) + 1); return m; };
    // 기준 커밋에 있던 스냅숏 파일도 넣는다: 파일을 지워도 조용히 통과하지 않게(Fable 검토 42 L3).
    const baseList = spawnSync('git', ['ls-tree', '--name-only', base, 'content/snapshot/'], { encoding: 'utf8' });
    assert.equal(baseList.status, 0, `snapshotBase(${base})의 스냅숏 파일 목록을 읽지 못했다`);
    const baseFiles = baseList.stdout.split(/\r?\n/).filter(p => p.endsWith('.txt'));
    // snapshotAdded 사본은 content/canon/snapshot-added/<같은 파일 이름>이고, 그 폴더에는 사본만 있다(Fable 검토 42 L2).
    const ADDED = 'content/canon/snapshot-added/';
    for (const [path, a] of Object.entries(added)) assert.equal(a.base, ADDED + path.split('/').at(-1), `snapshotAdded 기준 사본 경로는 ${ADDED}<파일 이름>: ${path}`);
    const addedFiles = existsSync(ADDED) ? readdirSync(ADDED).sort() : [];
    assert.deepEqual(addedFiles, Object.values(added).map(a => a.base.slice(ADDED.length)).sort(), `${ADDED} 폴더의 파일이 migration-allow.json snapshotAdded 사본과 다르다(남은 사본을 지우거나 목록에 적는다)`);
    const files = new Set([...baseFiles, ...readdirSync('content/snapshot').filter(f => f.endsWith('.txt')).map(f => `content/snapshot/${f}`), ...allow.snapshot.map(e => e.path), ...Object.keys(added)]);
    for (const path of files) {
      const old = spawnSync('git', ['show', `${base}:${path}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
      let beforeText = old.status === 0 ? old.stdout : '';
      if (old.status !== 0 && existsSync(path)) {
        // 새 스냅숏 파일: 기준 사본이 있어야 한다(없으면 새 화면 글 전부가 검토 없이 들어온다).
        const a = added[path];
        assert.ok(a && typeof a.reason === 'string' && a.reason.length > 5, `snapshotBase(${base})에 없는 새 스냅숏 파일인데 migration-allow.json snapshotAdded에 기준 사본·이유가 없다: ${path}`);
        assert.ok(existsSync(a.base), `snapshotAdded 기준 사본이 없다: ${a.base}`);
        beforeText = readFileSync(a.base, 'utf8');
      } else if (added[path]) assert.fail(`snapshotAdded의 파일이 snapshotBase(${base})에 이미 있다(목록에서 뺀다): ${path}`);
      const afterText = existsSync(path) ? readFileSync(path, 'utf8') : '', before = count(beforeText), after = count(afterText);
      // 순서 비교(7단계 7-0, Fable 검토 49 L5): 개수가 같은 줄만 남겨 두 판의 차례가 같아야 한다(줄 개수 비교는 같은 줄의 자리 바뀜을 못 본다).
      // 일부러 차례를 바꾼 파일은 snapshotOrder에 { path, reason }으로 적는다(바뀌지 않았는데 남은 항목은 실패).
      if (beforeText && afterText) {
        const kept = text => text.split(/\r?\n/).filter(l => before.get(l) === after.get(l)), kb = kept(beforeText), ka = kept(afterText);
        let i = 0; while (i < kb.length && kb[i] === ka[i]) i++;
        const moved = i < kb.length || kb.length !== ka.length;
        if (moved) orderMoved.add(path);
        assert.ok(!moved || orderAllowed.has(path), `화면 글 스냅숏 ${path}의 줄 차례가 snapshotBase(${base})와 다르다(${i + 1}번째 남은 줄: ${JSON.stringify(kb[i])} → ${JSON.stringify(ka[i])}). 일부러 바꾼 것이면 migration-allow.json snapshotOrder에 이유와 함께 적는다`);
      }
      for (const [side, x, y] of [['-', before, after], ['+', after, before]]) for (const [line, n] of x) { const changed = n - (y.get(line) || 0); if (changed > 0) { changedAll.set(`${path}\u0000${side}\u0000${line}`, changed); snapLines += changed; } }
    }
    for (const [k, n] of changedAll) { const ok = allowed.get(k) || 0, [path, side, line] = k.split('\u0000'); assert.ok(ok >= n, `화면 글 스냅숏 ${path}의 바뀐 줄(${side}, ${n}번)이 허용 목록(migration-allow.json snapshot)에 없다: ${JSON.stringify(line)}`); }
    const unused = [...allowed].filter(([k, n]) => n > (changedAll.get(k) || 0)).map(([k, n]) => { const [path, side, line] = k.split('\u0000'); return `  ${path} ${side} ${JSON.stringify(line)}: 목록 ${n}번 · 실제 ${changedAll.get(k) || 0}번`; });
    assert.deepEqual(unused, [], `허용 목록 snapshot에 실제로 바뀌지 않은 항목이 남아 있다(목록을 줄인다):\n${unused.slice(0, 15).join('\n')}`);
    assert.deepEqual([...orderAllowed].filter(p => !orderMoved.has(p)), [], '허용 목록 snapshotOrder에 차례가 바뀌지 않은 파일이 남아 있다(목록을 줄인다)');
  }
  return `재생성 다른 줄 ${diffs.length}개 = 허용 목록 regen · 스냅숏 바뀐 줄 ${snapLines}개 = 허용 목록 snapshot(기준 ${base || '없음'}${Object.keys(added).length ? ` · 새 파일 ${Object.keys(added).length}개는 snapshotAdded 사본` : ''})`;
}
