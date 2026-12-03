// 배포 관문(2026-11-15, docs/user-rules.md): [P01] 배포 전 Fable 5.2 검토 · [P02] 배포와 함께 git push · [P03] 작은 문제까지 모두 고친 뒤에만 배포(모든 검사 통과·낮음 지적 포함 0).
//   node scripts/release.mjs check   — 사이트 원본을 .tmp/complete-preview로 옮겨 정적 빌드하고, 자료 검사와 모든 브라우저 검사를 돌린다.
//                                      모두 통과하면 .tmp/release-gate.json에 원본 해시와 빌드(out) 해시를 적는다.
//   node scripts/release.mjs deploy  — 커밋 안 된 변경(새 파일 포함, .claude/·.omc/ 제외)이 없고, 원본·빌드 해시가 검사 때와 같고,
//                                      docs/fable-review-*.md 중 하나에 '검토 대상 해시: <해시>'와 '남은 지적(낮음 포함): 0'이 있을 때만
//                                      Netlify에 배포하고 git push 한다.
// 규칙 문서(docs/user-rules.md·AGENTS.md)도 해시에 들어간다. 규칙을 바꾸면 Fable 검토를 다시 받아야 배포할 수 있다.
//   node scripts/release.mjs fast    — 고치는 동안 되풀이해 돌리는 빠른 검사(2026-12-04, docs/canon-restructure-plan.md 5절). 정본 사전(canon-check) → ID 기준 목록 → 화면 글 스냅숏 비교
//                                      (.tmp/fast-preview에 따로 빌드) → 자료 검사(verify.mjs) → tsc. 관문 기록을 쓰지 않으므로 이것만으로는 배포할 수 없다.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
const SITE = 'ca844312-b942-4708-a9a2-7bcf0c812fe5', PREVIEW = '.tmp/complete-preview', OUT = join(PREVIEW, 'out'), PORT = 18764, GATE = '.tmp/release-gate.json';
const FAST_PREVIEW = '.tmp/fast-preview';
const HASHED = ['app', 'components', 'lib', 'content', 'scripts', 'public', 'assets', 'package.json', 'next.config.ts', 'tsconfig.json', 'postcss.config.mjs', 'components.json', 'docs/user-rules.md', 'AGENTS.md', 'netlify', 'netlify.toml'];
// scripts/archive: 한 번 쓰고 끝난 고치기 스크립트 보관(2026-12-04 사용자 결정). 관문 해시에서 뺀다.
const IGNORED = new Set(['public/assets', 'public/reference-data', 'public/reference-files', 'scripts/archive']);
const CONFIG = ['package.json', 'next.config.ts', 'tsconfig.json', 'postcss.config.mjs', 'components.json'];
process.env.TEMP = process.env.TMP = resolve('.tmp');

/** 파일 전체의 해시. 검토 기록(docs/fable-review-*)·HANDOFF는 넣지 않아 검토 기록을 커밋해도 바뀌지 않는다. */
function hashOf(paths) {
  const h = createHash('sha256'), files = [];
  const walk = p => { if (IGNORED.has(p.replaceAll('\\', '/'))) return; const s = statSync(p); if (s.isDirectory()) for (const e of readdirSync(p).sort()) walk(join(p, e)); else files.push(p.replaceAll('\\', '/')); };
  for (const p of paths) if (existsSync(p)) walk(p);
  for (const f of files.sort()) { h.update(f + '\0'); h.update(readFileSync(f)); h.update('\0'); }
  return h.digest('hex').slice(0, 16);
}
const sourceHash = () => hashOf(HASHED);
const run = (cmd, args, opts = {}) => { console.log('\n== ' + [cmd, ...args].join(' ')); const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' && cmd !== process.execPath, ...opts }); if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} 실패(${r.status})`); };
/** 출력을 모아 두었다가 끝날 때 한 번에 내는 실행(동시에 도는 검사의 출력이 섞이지 않게). 실패해도 던지지 않고 결과를 돌려준다. */
const runBuffered = (args, opts = {}) => new Promise(done => {
  const t = Date.now(), chunks = [], p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
  p.stdout.on('data', d => chunks.push(d)); p.stderr.on('data', d => chunks.push(d));
  p.on('close', code => done({ name: args.join(' '), code, seconds: (Date.now() - t) / 1000, output: Buffer.concat(chunks).toString() }));
  p.on('error', e => done({ name: args.join(' '), code: -1, seconds: (Date.now() - t) / 1000, output: String(e) }));
});
const printResult = r => { console.log(`\n== ${process.execPath} ${r.name}  (${r.seconds.toFixed(1)}초${r.code ? `, 실패 ${r.code}` : ''})`); process.stdout.write(r.output.endsWith('\n') || !r.output ? r.output : r.output + '\n'); };
// Windows에서 파일을 잠깐 붙잡은 프로세스가 있으면 EBUSY·EPERM이 난다. 지우기는 rmSync 재시도, 복사는 같은 간격으로 다시 한다.
const RETRY = { maxRetries: 5, retryDelay: 200 };
const cpRetry = (from, to, opts = {}) => { for (let i = 0; ; i++) { try { return cpSync(from, to, { ...opts, ...RETRY }); } catch (e) { if (i >= RETRY.maxRetries || !['EBUSY', 'EPERM', 'ENOTEMPTY', 'EACCES'].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, RETRY.retryDelay); } } };
// verify.mjs가 verify-character-copy·verify-character-data·rules-check를 불러 돌리므로(scripts/verify.mjs 19~21줄) 따로 다시 돌리지 않는다(2026-12-04 중복 제거).
const DATA = ['scripts/verify.mjs', 'scripts/yuphas-links-check.mjs', 'scripts/builds-check.mjs'];
const BROWSER = ['layout-browser-check', 'button-gap-check', 'status-browser-check', 'header-browser-check', 'feature-browser-check', 'rules-browser-check', 'team-fit-check', 'design-lead-browser-check', 'browser-check', 'corrections-browser-check', 'consistency-browser-check', 'home-visual-check'].map(n => `scripts/${n}.mjs`);
// 브라우저 검사는 4개씩 동시에 같은 정적 서버를 본다(2026-12-04). browser-check와 corrections-browser-check는 docs/screens에 같은 이름의 그림을 쓸 수 있어
// 예전처럼 이 순서로 하나씩 돈다(나중 것이 남는다). 나머지 검사의 임시·결과 경로는 검사마다 다르다.
// 오래 걸리는 것부터 시작한다(2026-12-04 하나씩 돌린 시간: button-gap 약 15분, browser+corrections 약 10분, rules-browser 약 7분, 나머지 1분 안팎).
const BROWSER_JOBS = [['scripts/button-gap-check.mjs'], ['scripts/browser-check.mjs', 'scripts/corrections-browser-check.mjs'], ['scripts/rules-browser-check.mjs'],
  ...BROWSER.filter(f => !/\/(button-gap-check|browser-check|corrections-browser-check|rules-browser-check)\.mjs$/.test(f)).map(f => [f])];
if (BROWSER_JOBS.flat().sort().join() !== [...BROWSER].sort().join()) throw new Error('BROWSER_JOBS가 BROWSER와 다르다');
const CONCURRENCY = 4;

/** 사이트 원본을 미리보기 폴더로 옮겨 정적 빌드한다(check는 .tmp/complete-preview, fast는 .tmp/fast-preview). exec(args, opts)는 node 실행기(실패하면 던짐). onPrepared는 복사를 마친 뒤 빌드 전에 부른다. */
async function buildPreview(dir, exec = async (args, opts) => run(process.execPath, args, opts), onPrepared = () => {}) {
  // 미리보기 폴더의 연결(assets·public·node_modules)이 없으면 만든다. 이미 있는 연결은 그대로 둔다.
  mkdirSync(dir, { recursive: true });
  for (const d of ['assets', 'public', 'node_modules']) if (!existsSync(join(dir, d))) symlinkSync(resolve(d), join(dir, d), 'junction');
  // content/snapshot(화면 글 스냅숏)은 빌드가 읽지 않으므로 옮기지 않는다.
  for (const d of ['app', 'components', 'lib', 'content']) { rmSync(join(dir, d), { recursive: true, force: true, ...RETRY }); cpRetry(d, join(dir, d), { recursive: true, filter: s => s.replaceAll('\\', '/') !== 'content/snapshot' }); }
  for (const f of CONFIG) if (existsSync(f)) cpRetry(f, join(dir, f));
  rmSync(join(dir, 'content/data/checklist.json'), { force: true, ...RETRY });
  cpRetry('assets', 'public/assets', { recursive: true });
  rmSync('public/reference-data', { recursive: true, force: true, ...RETRY }); rmSync('public/reference-files', { recursive: true, force: true, ...RETRY });
  onPrepared();
  await exec(['node_modules/next/dist/bin/next', 'build', '--webpack'], { cwd: dir });
  await exec(['../../scripts/flatten-prefetch.mjs', 'out'], { cwd: dir });
}
const TSC = ['node_modules/typescript/bin/tsc', '--noEmit'];
// 정본 사전 검사(scripts/canon-check.mjs)는 관문 첫 단계로 따로 돌리므로, verify.mjs가 다시 부를 때는 건너뛰게 한다(2026-12-04 1단계).
const CANON_DONE = { ...process.env, CANON_CHECK_DONE: '1' };
// 첫 단계는 바깥 환경에 CANON_CHECK_DONE이 남아 있어도 반드시 돈다(Fable 검토 지적 2).
const CANON_FIRST = { ...process.env, CANON_CHECK_DONE: '' };

async function check() {
  rmSync(GATE, { force: true });
  const hash = sourceHash(), timings = [], started = Date.now();
  const step = async (name, fn) => { const t = Date.now(); try { return await fn(); } finally { timings.push({ step: name, seconds: Math.round((Date.now() - t) / 100) / 10 }); } };
  await step('scripts/canon-check.mjs', () => run(process.execPath, ['scripts/canon-check.mjs'], { env: CANON_FIRST }));
  await step('scripts/ids-check.mjs', () => run(process.execPath, ['scripts/ids-check.mjs']));
  for (const f of DATA) await step(f, () => run(process.execPath, [f], { env: CANON_DONE }));
  await step('tsc --noEmit', () => run(process.execPath, TSC));
  await step('next build', () => buildPreview(PREVIEW));
  const server = spawn(process.execPath, ['scripts/serve-static.mjs', OUT, String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    // 포트가 이미 쓰이면(옛 서버가 옛 빌드를 내보내는 중) 검사가 옛 빌드를 보게 되므로 멈춘다.
    await new Promise((ok, fail) => { server.stdout.on('data', d => String(d).includes('serving') && ok()); server.on('exit', c => fail(new Error(`검사 서버가 뜨지 않았다(포트 ${PORT} 사용 중?) 종료 ${c}`))); });
    const env = { ...process.env, BROWSER_BASE_URL: `http://localhost:${PORT}` };
    await step('scripts/render-text.mjs --check', () => run(process.execPath, ['scripts/render-text.mjs', '--check', '--out', OUT], { env }));
    // 브라우저 검사 동시 실행. 하나라도 실패하면 관문은 실패한다(남은 검사는 끝까지 돌려 실패를 모두 보인다).
    const failed = [];
    await step(`브라우저 검사 ${BROWSER.length}개(동시 ${CONCURRENCY})`, async () => {
      let next = 0;
      await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
        while (next < BROWSER_JOBS.length) for (const f of BROWSER_JOBS[next++]) {
          const r = await runBuffered([f], { env }); printResult(r); timings.push({ step: f, seconds: Math.round(r.seconds * 10) / 10 });
          if (r.code !== 0) { failed.push(f); break; }
        }
      }));
    });
    if (failed.length) throw new Error(`브라우저 검사 실패: ${failed.join(', ')}`);
  } finally { server.kill(); }
  if (sourceHash() !== hash) throw new Error('검사 중 원본이 바뀌었다. 다시 돌린다.');
  timings.push({ step: '전체', seconds: Math.round((Date.now() - started) / 100) / 10 });
  mkdirSync('.tmp', { recursive: true });
  writeFileSync(GATE, JSON.stringify({ hash, out: hashOf([OUT]), data: DATA, browser: BROWSER, timings, at: new Date().toISOString() }, null, 2));
  console.log('\n단계별 시간(초):\n' + timings.map(t => `  ${String(t.seconds).padStart(7)}  ${t.step}`).join('\n'));
  console.log(`\n통과: 배포 관문 검사 ${DATA.length + BROWSER.length + 4}개(정본·ID·tsc·스냅숏 포함) · 원본 해시 ${hash}`);
}

/** 빠른 검사: 관문 기록(.tmp/release-gate.json)과 검사용 빌드(.tmp/complete-preview/out)를 건드리지 않는다. 실패가 있어도 모든 단계를 돌린 뒤 실패를 모아 알린다. */
async function fast() {
  const started = Date.now(), results = [];
  const canon = await runBuffered(['scripts/canon-check.mjs'], { env: CANON_FIRST }); printResult(canon); results.push(canon);
  const ids = await runBuffered(['scripts/ids-check.mjs']); printResult(ids); results.push(ids);
  // 자료 검사와 tsc는 빌드와 상관없으므로 빌드·스냅숏과 동시에 돌리고, 출력은 끝난 뒤 순서대로 낸다.
  // 다만 빌드 준비(public/assets 복사 등)가 끝난 뒤에 시작한다: 복사 중인 파일을 verify가 읽지 않게(Fable 검토 지적 3).
  let side = null; const startSide = () => { side ??= Promise.all([runBuffered(['scripts/verify.mjs'], { env: CANON_DONE }), runBuffered(TSC)]); };
  const t = Date.now(), build = { name: `next build (${FAST_PREVIEW})`, code: 0, output: '' };
  try { await buildPreview(FAST_PREVIEW, async (args, opts) => { const r = await runBuffered(args, opts); build.output += r.output; if (r.code) throw new Error(`${args.join(' ')} 실패(${r.code})`); }, startSide); }
  catch (e) { build.code = 1; build.output += String(e.message) + '\n'; }
  startSide();// 준비 단계에서 실패했어도 자료 검사·tsc는 돌린다
  build.seconds = (Date.now() - t) / 1000; results.push(build);
  if (build.code) printResult(build);
  else { console.log(`\n== next build (${FAST_PREVIEW})  (${build.seconds.toFixed(1)}초)`); const snap = await runBuffered(['scripts/render-text.mjs', '--check', '--out', `${FAST_PREVIEW}/out`]); printResult(snap); results.push(snap); }
  for (const r of await side) { printResult(r); results.push(r); }
  console.log('\n단계별 시간(초):\n' + results.map(r => `  ${r.seconds.toFixed(1).padStart(7)}  ${r.name}${r.code ? '  ← 실패' : ''}`).join('\n') + `\n  ${((Date.now() - started) / 1000).toFixed(1).padStart(7)}  전체`);
  const failed = results.filter(r => r.code);
  if (failed.length) { console.error(`\n실패 ${failed.length}개: ${failed.map(r => r.name).join(', ')}`); process.exit(1); }
  console.log('\n통과: 빠른 검사(배포 관문 기록은 쓰지 않음 · 배포 전에는 node scripts/release.mjs check)');
}

// 진행 기록 API(U75)가 그 주소에서 실제로 도는지 본다: 보기 200 JSON(revision 숫자), 머리 없는 로그인 403(Fable 검토 지적 2·5).
async function probeApi(base) {
  const p = await fetch(base + '/api/progress'); let body = {}; try { body = await p.json(); } catch { /* HTML이면 아래에서 실패 */ }
  if (p.status !== 200 || typeof body.revision !== 'number') throw new Error(`${base}/api/progress가 기록을 주지 않는다(응답 ${p.status}). 함수 배포·환경 변수·Atlas 접근을 확인한다.`);
  const l = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  if (l.status !== 403) throw new Error(`${base}/api/login이 머리 없는 요청을 막지 않는다(응답 ${l.status}).`);
  console.log(`API 확인: ${base} · revision ${body.revision}`);
}
const CLI = 'netlify-cli@27.20.1', LIVE = 'https://fe-fortunes-weave-guide-megi.netlify.app';

async function deploy() {
  const dirty = spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).stdout.split('\n').filter(l => l.trim() && !/^\?\? \.(claude|omc)\//.test(l));
  if (dirty.length) throw new Error('커밋 안 된 변경이 있다:\n' + dirty.join('\n'));
  const hash = sourceHash();
  if (!existsSync(GATE)) throw new Error('검사 기록이 없다. node scripts/release.mjs check 먼저.');
  const gate = JSON.parse(readFileSync(GATE, 'utf8'));
  if (gate.hash !== hash) throw new Error(`검사 뒤 원본이 바뀌었다(검사 ${gate.hash}, 지금 ${hash}). check를 다시 돌린다.`);
  if (gate.out !== hashOf([OUT])) throw new Error('검사한 빌드(out)가 바뀌었다. check를 다시 돌린다.');
  const review = readdirSync('docs').filter(f => /^fable-review.*\.md$/.test(f)).map(f => join('docs', f)).find(f => { const t = readFileSync(f, 'utf8'); return t.includes('검토 대상 해시: ' + hash) && /남은 지적\(낮음 포함\): 0(?!\d)/.test(t); });
  if (!review) throw new Error(`Fable 5.2 검토 기록이 없다. docs/fable-review-*.md에 '검토 대상 해시: ${hash}'와 '남은 지적(낮음 포함): 0'이 있어야 한다.`);
  console.log('Fable 검토: ' + review);
  // 먼저 미리보기(초안) 배포로 함수가 묶이고 연결되는지 본 뒤 본 배포를 한다.
  const args = ['-y', CLI, 'deploy', '--dir', OUT, '--functions', 'netlify/functions', '--site', SITE, '--no-build'];
  console.log('\n== 초안 배포');
  const draft = spawnSync('npx', [...args, '--json'], { encoding: 'utf8', shell: process.platform === 'win32' });
  if (draft.status !== 0) throw new Error('초안 배포 실패:\n' +(draft.stderr || '').slice(-2000));
  const draftUrl = JSON.parse(draft.stdout.slice(draft.stdout.indexOf('{'))).deploy_url;
  await probeApi(draftUrl);
  run('npx', [...args, '--prod']);
  await probeApi(LIVE);
  try { run('git', ['push', 'origin', 'main']); } catch (e) { console.error('배포는 끝났지만 git push가 실패했다. 원인을 고치고 git push origin main을 다시 한다.'); throw e; }
  console.log('\n배포·푸시 완료 · 원본 해시 ' + hash);
}

const cmd = process.argv[2];
if (cmd === 'check') await check(); else if (cmd === 'fast') await fast(); else if (cmd === 'deploy') await deploy(); else if (cmd === 'hash') console.log(sourceHash()); else { console.error('사용: node scripts/release.mjs fast|check|deploy|hash'); process.exit(2); }
