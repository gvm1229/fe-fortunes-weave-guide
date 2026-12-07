// 화면 글 스냅숏(docs/canon-restructure-plan.md 0단계 · 2026-12-04).
// 빌드 결과(out/)에서 화면마다 보이는 글(빈칸 차이 없이 줄 단위)·그림 경로·단추·링크 목록을 content/snapshot/*.txt로 낸다.
// 자료를 고치면 바뀐 화면 문장이 git diff로 모두 보이고, 정본 이전 단계마다 옛 결과와 새 결과가 같은지 대조한다.
//   node scripts/render-text.mjs [--out <out 폴더>]          — content/snapshot/을 새로 쓴다(사라진 화면 파일은 지운다).
//   node scripts/render-text.mjs --check [--out <out 폴더>]  — 지금 빌드로 만든 결과를 커밋된 content/snapshot/과 비교한다. 다르면 diff를 보이고 실패한다.
// 범위:
//   - 정적 HTML(cheerio): 첫 화면, 루트×부 9개 화면의 '할 일' 탭(접힌 장 포함 전체), 팀 화면 '최종 25인' 탭.
//   - 브라우저(Playwright, 정적 서버): 루트×부 9개의 '인물'·'준비'(+ '시험 안내' 문서 서랍)·'재료와 구매' 탭, 인물 탭의 모든 인물 서랍(접기를 연 상태),
//     팀 화면 '백마술'·'루트 편성' 탭, 팀 '최종 25인'의 인물 창 25개. 이 부분은 클라이언트에서 그려지므로 정적 HTML에 없다.
//   - 1단계 전에 더함(2026-12-04, 계획 4절 1단계): 병종 문서 서랍(notes/classes/* 전부, 루트×부 9개 화면과 팀 화면에서 각각 열어 같은 글은 한 번만 적음 → class-docs.txt),
//     팀 인물 창에서 여는 문서(최종 병종 단추 → team.sheet-docs.txt), 병종 고르기 창(인물 서랍의 '병종 고르기' 단추, 인물마다 → class-pickers.txt).
//     루트 화면의 인물 서랍에는 문서를 여는 단추가 없다(PersonSheet에 onDoc이 없음). 병종 문서는 화면의 병종 단추가 부르는 onDoc을 React 내부에서 찾아 경로를 넣어 연다(모든 문서를 빠짐없이 보려고).
//   - 3단계 전에 더함(2026-12-04, 계획 4절 3단계): 편성안·체험 교체·시간 경과 초상화를 바꾼 뒤의 팀 '최종 25인' 격자(→ team.scenarios.txt),
//     팀 '루트 편성' 탭의 루트 4개 × 1·2부 전부(→ team.route-parts.txt, 전에는 처음 보이는 세오도라 1부만 team.routes.txt에 있었다).
//   - 5단계 스테이지 1 뒤에 더함(2026-12-04, Fable 검토 44 M2): 루트×부 9개 할 일 탭의 체크 칸 글(aria-label, 정적 HTML → task-labels.txt). '다음 할 일' 상자가 그리는 글의 원문이다.
//   - 7단계 7-0에 더함(2026-12-07, Fable 검토 49-3 L2): 루트×부 9개 할 일 탭 옆 칸(이 장의 정보)을 '장 선택'으로 장마다 바꿔 읽음(→ <루트>-<부>.rail.txt). 정적 HTML에는 첫 장만 있다.
//   - 포함하지 않음: 루트 예산 문서(notes/<루트>-budget.md, 화면에 여는 단추가 없음), 병종 문서 밖의 참고 문서 서랍.
//   BROWSER_BASE_URL을 주면 그 서버를 쓰고, 없으면 out 폴더를 직접 띄운다.
import { load } from 'cheerio';
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { IMAGE_COUNTS } from './lib/image-counts.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('--out', '.tmp/complete-preview/out'), CHECK = process.argv.includes('--check');
const PAGES = Number(arg('--pages', '6')), SNAP = 'content/snapshot', DEST = CHECK ? '.tmp/snapshot-now' : SNAP, PORT = Number(arg('--port', '18766'));
const SCOPES = [...['theodora', 'leda', 'dietrich', 'cai'].flatMap(r => ['1', '2'].map(p => [r, p])), ['part3', '3']];
process.env.TEMP = process.env.TMP = resolve('.tmp');

const squash = s => s.replace(/[\s\u00a0\u200b]+/g, ' ').trim();
const BLOCK = new Set('address article aside blockquote br caption dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li main nav ol p pre section summary table tbody thead tfoot tr td th ul'.split(' '));

/** 정적 HTML 한 장: 보이는 글 줄·그림·단추·링크. script·style·template·hidden은 뺀다. */
function staticPage(file, select = 'body') {
  const $ = load(readFileSync(file, 'utf8'));
  $('script,style,noscript,template,[hidden]').remove();
  const root = $(select).first(), lines = [];
  let buf = '';
  const flush = () => { const t = squash(buf); if (t) lines.push(t); buf = ''; };
  const walk = node => {
    for (const n of node.children || []) {
      if (n.type === 'text') buf += n.data;
      else if (n.type === 'tag') { const block = BLOCK.has(n.name); if (block) flush(); if (n.name !== 'svg') walk(n); if (block) flush(); }
    }
  };
  walk(root.get(0)); flush();
  const images = root.find('img').map((_, e) => `${$(e).attr('src') || ''} | ${squash($(e).attr('alt') || '')}`).get();
  const buttons = root.find('button').map((_, e) => button(squash($(e).text()), $(e).attr('aria-label'))).get();
  const links = root.find('a').map((_, e) => `${$(e).attr('href') || ''} | ${squash($(e).text())}`).get();
  return { title: squash($('title').first().text()), lines, images, buttons, links };
}
const button = (text, label) => label && squash(label) !== text ? `${text} [${squash(label)}]` : text;
const section = (name, rows) => [`## ${name} (${rows.length})`, ...rows];
const render = (head, p) => [`# ${head}`, ...(p.title ? [`제목: ${p.title}`] : []), ...section('글', p.lines), ...section('그림', p.images), ...section('단추', p.buttons), ...section('링크', p.links)];

/** 브라우저에서 한 요소의 보이는 글(innerText)·그림·단추·링크. */
const grab = loc => loc.evaluate(el => {
  const sq = s => (s || '').replace(/[\s\u00a0\u200b]+/g, ' ').trim();
  const btn = e => { const t = sq(e.innerText), l = sq(e.getAttribute('aria-label')); return l && l !== t ? `${t} [${l}]` : t; };
  return {
    title: '', lines: (el.innerText || '').split('\n').map(sq).filter(Boolean),
    images: [...el.querySelectorAll('img')].map(i => `${i.getAttribute('src') || ''} | ${sq(i.getAttribute('alt'))}`),
    buttons: [...el.querySelectorAll('button,[role=button],[role=tab],[role=radio]')].map(btn),
    links: [...el.querySelectorAll('a')].map(a => `${a.getAttribute('href') || ''} | ${sq(a.innerText)}`),
  };
});

async function settle(page) { await page.waitForLoadState('networkidle'); await page.waitForTimeout(300); }

const sub = lines => lines.map(l => l.startsWith('#') ? '#' + l : l);
const newPage = async browser => (await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark', reducedMotion: 'reduce' })).newPage();
const SHEET_CHUNK = 30;
const CLASS_DOCS = Object.keys(JSON.parse(readFileSync('content/derived/documents.json', 'utf8'))).filter(p => p.startsWith('notes/classes/')).sort();
const scopeName = ([r, p]) => r === 'all' ? '팀 화면' : `${r} ${p}부`;
/** 화면마다 연 같은 서랍을 묶는다. rows: 화면 순서대로 [화면 이름, [[열쇠, 줄]]]. 열쇠마다 글이 같은 화면끼리 한 번만 적는다(순서는 처음 나온 화면·자리 순). */
function variants(head, rows) {
  const keys = new Map();
  for (const [scope, list] of rows) for (const [key, lines] of list) { if (!keys.has(key)) keys.set(key, new Map()); const k = JSON.stringify(lines), m = keys.get(key); if (!m.has(k)) m.set(k, { lines, scopes: [] }); m.get(k).scopes.push(scope); }
  const out = [`# ${head} ${keys.size}개`];
  for (const [key, m] of keys) for (const { lines, scopes } of m.values()) out.push('', ...sub([`# ${key} · ${scopes.join(', ')}`, ...lines.slice(1)]));
  return out;
}
/** 화면의 병종 단추가 부르는 문서 열기(onDoc)를 from 요소에서 위로 올라가며 찾아 path 문서를 연다. */
const openDoc = (page, from, path) => page.evaluate(([sel, p]) => {
  const el = document.querySelector(sel), k = el && Object.keys(el).find(x => x.startsWith('__reactFiber$'));
  let f = k ? el[k] : null; while (f && typeof f.memoizedProps?.onDoc !== 'function') f = f.return;
  if (!f) throw new Error(`${sel}에서 onDoc을 찾지 못했다`); f.memoizedProps.onDoc(p);
}, [from, path]);
/** 병종 문서 서랍을 모두 차례로 연다. */
async function classDocs(browser, url, ready, from) {
  const page = await newPage(browser), list = [];
  try {
    await page.goto(url); await page.locator(ready).first().waitFor(); await settle(page);
    for (const p of CLASS_DOCS) {
      await openDoc(page, from, p); const d = page.getByRole('dialog'); await d.waitFor(); await page.waitForTimeout(50);
      list.push([p, render(p, await grab(d))]);
      await page.keyboard.press('Escape'); await d.waitFor({ state: 'detached' });
    }
  } finally { await page.context().close(); }
  return list;
}

/** 루트×부 하나의 인물·준비·재료 탭. 인물 서랍은 SHEET_CHUNK개씩 나눠 따로 연다(addJob). */
async function scopeTabs(browser, base, [route, part], out, extra, addJob) {
  const page = await newPage(browser), url = tab => `${base}/${route}/${part}/?tab=${tab}`;
  try {
    await page.goto(url('people')); await page.locator('.people-grid .person-card').first().waitFor(); await settle(page);
    out.people = render(`${route} ${part}부 · 인물 탭`, await grab(page.locator('main').first()));
    const names = await page.locator('.people-grid .person-card').evaluateAll(es => es.map(e => e.dataset.person));
    out.sheets = [[`# ${route} ${part}부 · 인물 서랍 ${names.length}개(접기를 연 상태)`]];
    extra.pickers = [];
    for (let from = 0, k = 1; from < names.length; from += SHEET_CHUNK, k++) { const slot = k; addJob(async () => { const r = await scopeSheets(browser, url('people'), names, from, Math.min(from + SHEET_CHUNK, names.length)); out.sheets[slot] = r.lines; extra.pickers[slot] = r.pickers; }); }
    addJob(async () => { extra.docs = await classDocs(browser, url('people'), '.people-grid .person-card', '.people-grid'); });
    // 다시 읽지 않고 화면 안 탭 단추로 옮긴다(큰 HTML을 다시 받지 않아 빠르다).
    const view = label => page.getByRole('navigation', { name: '공략 화면' }).getByRole('button', { name: label, exact: true }).click();
    await view('준비'); await page.locator('.prep-panel').first().waitFor(); await settle(page);
    const prep = render(`${route} ${part}부 · 준비 탭`, await grab(page.locator('main').first()));
    const exam = page.getByRole('button', { name: '시험 안내', exact: true });
    if (await exam.count()) { await exam.first().click(); const d = page.getByRole('dialog'); await d.waitFor(); await page.waitForTimeout(200); prep.push('', ...sub(render('시험 안내 문서 서랍', await grab(d)))); await page.keyboard.press('Escape'); await d.waitFor({ state: 'detached' }); }
    out.prep = prep;
    await view('재료와 구매'); await page.getByRole('heading', { name: '재료와 위치' }).or(page.locator('main h2').first()).first().waitFor(); await settle(page);
    out.materials = render(`${route} ${part}부 · 재료와 구매 탭`, await grab(page.locator('main').first()));
  } finally { await page.context().close(); }
}

/** 할 일 탭 옆 칸(이 장의 정보: 장 날짜·인물·골드 목표·재료)을 '장 선택'으로 장마다 바꿔 읽는다(7단계 7-0, Fable 검토 49-3 L2: 정적 HTML에는 첫 장만 있다). */
async function railViews(browser, base, [route, part]) {
  const page = await newPage(browser);
  try {
    await page.goto(`${base}/${route}/${part}/`); await page.locator('.context-rail').first().waitFor(); await settle(page);
    const select = page.locator('select#chapter'), titles = await select.locator('option').evaluateAll(os => os.map(o => o.value)), lines = [`# ${route} ${part}부 · 할 일 옆 칸(이 장의 정보) · 장 ${titles.length}개`];
    for (const t of titles) {
      await select.selectOption(t); await page.locator('.context-rail h2').first().filter({ hasText: t }).waitFor(); await page.waitForTimeout(50);
      lines.push('', ...sub(render(t, await grab(page.locator('.context-rail').first()))));
    }
    return lines;
  } finally { await page.context().close(); }
}

/** 인물 탭 카드 from~to-1번의 서랍을 차례로 열어(접기를 모두 연 뒤) 읽는다. */
async function scopeSheets(browser, url, names, from, to) {
  const page = await newPage(browser), lines = [], pickers = [];
  try {
    await page.goto(url); const cards = page.locator('.people-grid .person-card'); await cards.first().waitFor(); await settle(page);
    for (let i = from; i < to; i++) {
      const name = await cards.nth(i).getAttribute('data-person');
      if (name !== names[i]) throw new Error(`인물 카드 순서가 다르다: ${i}번 ${name} ≠ ${names[i]}`);
      await cards.nth(i).locator('.person-card-open').click();
      const dialog = page.getByRole('dialog'); await dialog.waitFor(); await page.waitForTimeout(100);
      for (let k = 0; k < 10; k++) { const closed = dialog.locator('.person-more button[aria-expanded="false"]'); if (!(await closed.count())) break; await closed.first().click(); await page.waitForTimeout(50); }
      lines.push('', ...sub(render(`${i + 1}. ${name}`, await grab(dialog))));
      // 병종 고르기 창: 서랍 글을 읽은 뒤 연다. Esc는 이 창만 닫는다(class-picker.tsx). 칩은 누르지 않는다(기록이 바뀜).
      const pick = dialog.locator('button.build-class');
      if (await pick.count()) {
        await pick.click(); const picker = page.locator('.class-picker'); await picker.waitFor(); await page.waitForTimeout(50);
        pickers.push([name, render(name, await grab(picker))]);
        await page.keyboard.press('Escape'); await picker.waitFor({ state: 'detached' });
      }
      await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
    }
  } finally { await page.context().close(); }
  return { lines, pickers };
}

async function teamViews(browser, base) {
  const page = await newPage(browser), out = {};
  try {
    await page.goto(`${base}/team/`); await page.locator('.unit-card').first().waitFor(); await settle(page);
    const cards = page.locator('.unit-card'), n = await cards.count(), sheets = [`# 팀 · 최종 25인 인물 창 ${n}개`], sheetDocs = [], docRenders = new Map();
    for (let i = 0; i < n; i++) {
      const label = await cards.nth(i).getAttribute('aria-label');
      await cards.nth(i).click(); const d = page.getByRole('dialog'); await d.waitFor(); await page.waitForTimeout(100);
      sheets.push('', ...sub(render(`${i + 1}. ${label}`, await grab(d))));
      // 인물 창에서 여는 문서: 최종 병종 단추(병종 문서). 문서 서랍은 인물 창 위에 겹쳐 열리고 Esc는 위 서랍만 닫는다.
      const cls = d.locator('.route-unit-class button.text-link');
      if (await cls.count()) {
        const title = squash(await cls.first().innerText());
        // 겹친 창이 열리면 아래 창은 aria-hidden이 되므로 역할 찾기 대신 CSS로 센다.
        await cls.first().click(); const docs = page.locator('[role=dialog]'); await docs.nth(1).waitFor(); await page.waitForTimeout(50);
        const doc = docs.nth(1), heading = squash(await doc.locator('h2').first().innerText());
        sheetDocs.push(`${i + 1}. ${label} → ${title} → ${heading}`); docRenders.set(heading, render(heading, await grab(doc)));
        await page.keyboard.press('Escape'); await docs.nth(1).waitFor({ state: 'detached' });
      }
      await page.keyboard.press('Escape'); await d.waitFor({ state: 'detached' });
    }
    out.sheets = sheets;
    out['sheet-docs'] = [`# 팀 · 인물 창에서 여는 문서(최종 병종 단추) ${sheetDocs.length}개 · 문서 ${docRenders.size}개`, ...sheetDocs, ...[...docRenders.values()].flatMap(l => ['', ...sub(l)])];
    // 고른 탭은 브라우저 저장소에 남으므로 기본 탭(최종 25인)을 먼저 본 뒤 다른 탭으로 간다.
    for (const [tab, label] of [['spells', '백마술'], ['routes', '루트 편성']]) {
      await page.goto(`${base}/team/?tab=${tab}`); await page.locator(`main.team-page[data-tab="${tab}"]`).waitFor(); await settle(page);
      out[tab] = render(`팀 · ${label} 탭`, await grab(page.locator('main').first()));
      if (tab === 'routes') out.docs = await classDocs(browser, `${base}/team/?tab=routes`, 'main.team-page[data-tab="routes"] .team-routes', '.team-routes');
    }
  } finally { await page.context().close(); }
  return out;
}

/** 팀 화면 선택을 바꾼 뒤의 격자·루트 편성(3단계 전에 더함). 고른 값은 브라우저 저장소에 남으므로 새 창(새 저장소)에서 차례로 바꾼다. */
async function teamOptions(browser, base) {
  const page = await newPage(browser), out = { scenarios: [], 'route-parts': [] };
  try {
    await page.goto(`${base}/team/`); await page.locator('.unit-card').first().waitFor(); await settle(page);
    const grid = async head => render(head, await grab(page.locator('main').first()));
    const scenarios = page.locator('.scenario-toggles [role=radio]'), titles = await scenarios.allInnerTexts();
    const trials = page.locator('.wide-options [aria-label="체험 교체"] button'), labels = await trials.evaluateAll(es => es.map(e => e.getAttribute('aria-label')));
    const timeskip = page.locator('.wide-options').getByRole('button', { name: '시간 경과 후 초상화' });
    const rows = [];
    // 편성안마다(기본 편성안은 정적 HTML team.final.txt와 같은 화면이지만 브라우저 모양으로 함께 적는다)
    for (let i = 0; i < titles.length; i++) { await scenarios.nth(i).click(); await settle(page); rows.push(...sub(await grid(`편성안 ${squash(titles[i])}`)), ''); }
    // 첫 편성안에서 체험 교체 하나씩, 모두, 그리고 시간 경과 초상화
    await scenarios.first().click(); await settle(page);
    for (let i = 0; i < labels.length; i++) { await trials.nth(i).click(); await settle(page); rows.push(...sub(await grid(`편성안 ${squash(titles[0])} · 체험 ${labels[i]}`)), ''); await trials.nth(i).click(); await settle(page); }
    if (labels.length > 1) { for (let i = 0; i < labels.length; i++) await trials.nth(i).click(); await settle(page); rows.push(...sub(await grid(`편성안 ${squash(titles[0])} · 체험 모두`)), ''); for (let i = 0; i < labels.length; i++) await trials.nth(i).click(); await settle(page); }
    await timeskip.click(); await settle(page); rows.push(...sub(await grid(`편성안 ${squash(titles[0])} · 시간 경과 후 초상화`)));
    out.scenarios = [`# 팀 · 최종 25인 · 편성안·체험 교체·시간 경과 초상화를 바꾼 뒤(편성안 ${titles.length}개 · 체험 ${labels.length}개)`, '', ...rows];
    // 루트 편성: 루트 4개 × 1·2부
    await page.goto(`${base}/team/?tab=routes`); await page.locator('main.team-page[data-tab="routes"] .team-routes').waitFor(); await settle(page);
    const routeButtons = page.locator('[aria-label="편성 루트"] [role=radio]'), partButtons = page.locator('[aria-label="편성 부"] [role=radio]');
    const routeNames = await routeButtons.allInnerTexts(), partNames = await partButtons.allInnerTexts(), parts = [];
    for (let r = 0; r < routeNames.length; r++) for (let p = 0; p < partNames.length; p++) {
      await routeButtons.nth(r).click(); await partButtons.nth(p).click(); await settle(page);
      parts.push('', ...sub(render(`${squash(routeNames[r])} ${squash(partNames[p])}`, await grab(page.locator('.team-routes').first()))));
    }
    out['route-parts'] = [`# 팀 · 루트 편성 탭 루트 ${routeNames.length}개 × ${partNames.length}부`, ...parts];
  } finally { await page.context().close(); }
  return out;
}

async function main() {
  if (!existsSync(join(OUT, 'index.html'))) throw new Error(`${OUT}/index.html이 없다. 먼저 빌드한다(node scripts/release.mjs fast 또는 check).`);
  const files = new Map();
  files.set('home', render('첫 화면 /', staticPage(join(OUT, 'index.html'))));
  for (const [r, p] of SCOPES) files.set(`${r}-${p}.tasks`, render(`${r} ${p}부 · 할 일 탭(정적 HTML, 접힌 장 포함)`, staticPage(join(OUT, r, p, 'index.html'))));
  files.set('team.final', render('팀 · 최종 25인 탭(정적 HTML)', staticPage(join(OUT, 'team', 'index.html'))));
  // 할 일 체크 칸 글(aria-label, 정적 HTML). 화면 글 줄에는 없지만 '다음 할 일' 상자가 같은 글(playbook 글)을 GameText로 그린다(Fable 검토 44 M2, 2026-12-04 5단계).
  files.set('task-labels', [`# 할 일 체크 칸 글(aria-label = '다음 할 일' 글의 원문) · 루트×부 ${SCOPES.length}개`, ...SCOPES.flatMap(([r, p]) => { const $ = load(readFileSync(join(OUT, r, p, 'index.html'), 'utf8')), rows = $('input[type=checkbox][id]').map((_, e) => `${$(e).attr('id')} | ${squash($(e).attr('aria-label') || '')}`).get(); return ['', `## ${r} ${p}부 (${rows.length})`, ...rows]; })]);

  // [U94] 지원 집중 대상 단추는 모두 얼굴 단추(사용자 결정 12-07): 정적 할 일 화면의 대상 단추(data-support-target)마다 얼굴 그림이 정확히 하나,
  // 단추 수 = 장 파일(content/canon/chapters/*.json) 인계 묶음의 지원 대상(support[].targets) 합(7단계 7-0, 옛 HTML의 support-person 링크 수 50과 같았다). 단추를 고르는 규칙과 따로 센 수와 맞춰 빠진 줄을 잡는다.
  { const targets = v => Array.isArray(v) ? v.reduce((n, x) => n + targets(x), 0) : v && typeof v === 'object' ? (v.type === 'handoff' ? (v.support || []).reduce((n, s) => n + s.targets.length, 0) : 0) + Object.values(v).reduce((n, x) => n + targets(x), 0) : 0;
    const want = readdirSync('content/canon/chapters').filter(f => f.endsWith('.json')).reduce((n, f) => n + targets(JSON.parse(readFileSync(join('content/canon/chapters', f), 'utf8'))), 0), bad = []; let got = 0;
    if (want !== 50) throw new Error(`[U94] 장 파일 지원 대상 합이 50이 아니다(${want}개, Fable 검토 54 L6: 대상이 늘거나 줄면 이 수를 함께 고친다)`);
    for (const [r, p] of SCOPES) { const $ = load(readFileSync(join(OUT, r, p, 'index.html'), 'utf8'));
      $('[data-support-target]').each((_, e) => { got++; const n = $(e).find('img').length; if (n !== 1) bad.push(`${r} ${p}부 ${squash($(e).text())}: 얼굴 ${n}개`); }); }
    if (bad.length || got !== want) throw new Error(`[U94] 지원 집중 대상 단추는 모두 얼굴 하나(단추 ${got}개 · 장 파일 대상 ${want}개): ${bad.join(' / ')}`); }
  // 할 일 화면 그림·위치 단추 수 = 고정 기준(scripts/lib/image-counts.mjs, 7단계 7-0). 브라우저 검사(browser-check)와 같은 셈을 정적 HTML로 한다(fast에서도 돈다).
  { const bad = [];
    for (const [r, p] of SCOPES) { const $ = load(readFileSync(join(OUT, r, p, 'index.html'), 'utf8')), root = $('[data-checklist-source]'), n = { portraits: 0, skills: 0, gods: 0, classes: 0, guides: 0, locations: 0 };
      root.find('[data-source-image]').each((_, e) => { const s = $(e).attr('src') || ''; n[s.includes('/portraits/') ? 'portraits' : s.includes('/skills/') ? 'skills' : s.includes('/gods/') ? 'gods' : s.includes('/classes/') ? 'classes' : 'guides']++; });
      n.locations = root.find('[data-source-location]').length;
      const stage = r === 'part3' ? 'part3-plan' : `${r}${p === '2' ? '-war' : ''}-plan`;
      if (JSON.stringify(n) !== JSON.stringify(IMAGE_COUNTS[stage])) bad.push(`${stage}: 화면 ${JSON.stringify(n)} · 기준 ${JSON.stringify(IMAGE_COUNTS[stage])}`); }
    if (bad.length) throw new Error(`할 일 그림·위치 단추 수가 고정 기준(scripts/lib/image-counts.mjs)과 다르다:\n${bad.join('\n')}`); }

  let base = process.env.BROWSER_BASE_URL, server;
  if (!base) {
    server = spawn(process.execPath, ['scripts/serve-static.mjs', OUT, String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
    await new Promise((ok, fail) => { server.stdout.on('data', d => String(d).includes('serving') && ok()); server.on('exit', c => fail(new Error(`스냅숏 서버가 뜨지 않았다(포트 ${PORT} 사용 중?) 종료 ${c}`))); });
    base = `http://localhost:${PORT}`;
  }
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    // 화면 묶음을 PAGES개씩 동시에 연다. 결과는 정해진 자리에 넣으므로 순서는 실행 순서와 상관없다.
    const scopes = SCOPES.map(() => ({})), extras = SCOPES.map(() => ({})), rails = SCOPES.map(() => []), team = {}, teamExtra = {}, jobs = [];
    const addJob = fn => jobs.push(fn);
    SCOPES.forEach((s, i) => addJob(() => scopeTabs(browser, base, s, scopes[i], extras[i], addJob)));
    SCOPES.forEach((s, i) => addJob(async () => { rails[i] = await railViews(browser, base, s); }));
    addJob(async () => Object.assign(team, await teamViews(browser, base)));
    addJob(async () => Object.assign(teamExtra, await teamOptions(browser, base)));
    let next = 0, running = 0;
    await Promise.all(Array.from({ length: PAGES }, async () => {
      for (;;) {
        if (next < jobs.length) { running++; const id = next, t = Date.now(); try { await jobs[next++](); } finally { running--; if (process.env.RENDER_TIMING) console.error(`작업 ${id} ${((Date.now() - t) / 1000).toFixed(1)}초`); } }
        else if (running) await new Promise(r => setTimeout(r, 50)); else break;
      }
    }));
    SCOPES.forEach(([r, p], i) => { const v = scopes[i]; v.sheets = v.sheets.flat(); for (const [k, lines] of Object.entries(v)) files.set(`${r}-${p}.${k}`, lines); files.set(`${r}-${p}.rail`, rails[i]); });
    const teamDocs = team.docs; delete team.docs;
    for (const [k, lines] of Object.entries({ ...team, ...teamExtra })) files.set(`team.${k}`, lines);
    files.set('class-docs', variants('병종 문서 서랍(notes/classes/*)', [...SCOPES.map((s, i) => [scopeName(s), extras[i].docs]), [scopeName(['all']), teamDocs]]));
    files.set('class-pickers', variants('병종 고르기 창(인물 서랍 · 인물마다)', SCOPES.map((s, i) => [scopeName(s), extras[i].pickers.flat()])));
  } finally { await browser.close(); server?.kill(); }

  rmSync(DEST, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); mkdirSync(DEST, { recursive: true });
  for (const [name, lines] of [...files].sort(([a], [b]) => a.localeCompare(b))) writeFileSync(join(DEST, name + '.txt'), lines.join('\n') + '\n');
  if (!CHECK) { console.log(`스냅숏 ${files.size}개를 ${SNAP}/에 썼다.`); return; }
  const d = spawnSync('git', ['-c', 'core.quotepath=false', 'diff', '--no-index', '--no-color', '--stat=160', '-U1', SNAP, DEST], { encoding: 'utf8', maxBuffer: 256 << 20 });
  if (d.status === 0) { console.log(`통과: 화면 글 스냅숏 ${files.size}개가 커밋된 ${SNAP}/과 같다`); return; }
  const text = (d.stdout || '') + (d.stderr || ''), lines = text.split('\n');
  console.error(lines.slice(0, 400).join('\n') + (lines.length > 400 ? `\n… (${lines.length - 400}줄 더. 전체: git diff --no-index ${SNAP} ${DEST})` : ''));
  console.error(`\n실패: 화면 글이 커밋된 스냅숏과 다르다. 일부러 바꾼 것이면 node scripts/render-text.mjs --out ${OUT}로 ${SNAP}/을 새로 쓰고 diff를 함께 커밋한다.`);
  process.exit(1);
}
await main();
