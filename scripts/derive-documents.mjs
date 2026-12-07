// 문서 서랍 생성물(7단계 7-2, 2026-12-07: 옛 scripts/derive-checklist.mjs에서 할 일·표시 자료 만들기를 빼고 남은 것).
//   content/derived/documents.json            ← content/notes·content/routes·content/personalized-app의 마크다운(+ '개인화 사용법.md'), 표시용 문장 나누기(markdown-presentation.mjs)
//   content/derived/reference-documents.json  ← content/source/reference-documents.json 트리, 표시용 문장 나누기(readableTree)
//   content/derived/final25.json              ← 팀 정본(content/canon/team.json units: 최종 25명 + 팀 화면 교체 후보)의 한국어 이름. lib/final25.ts가 브라우저에서 읽는다
//                                                (정본 team.json을 브라우저 묶음에 넣으면 약 +58KB라 작은 생성물로 둔다, 7단계 7-1)
//   node scripts/derive-documents.mjs          — 세 파일을 다시 쓴다(마크다운·참고 문서·팀 정본을 고친 뒤).
//   node scripts/derive-documents.mjs --check  — 다시 만든 것과 커밋된 세 파일이 바이트까지 같은지 본다(verify.mjs가 같은 함수를 부른다).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { readableTree } from './readability.mjs';
import { deriveMarkdown } from './markdown-presentation.mjs';

const sha = s => createHash('sha256').update(s).digest('hex');
/** 경로 → 파일 글. */
export function derivedDocuments() {
  const documents = {};
  const add = (path, rel) => { const source = readFileSync(path, 'utf8'); documents[rel] = { sourceSha256: sha(source), body: deriveMarkdown(source) }; };
  const walk = dir => { for (const entry of readdirSync(dir, { withFileTypes: true })) { const path = `${dir}/${entry.name}`; if (entry.isDirectory()) walk(path); else if (entry.name.endsWith('.md') && entry.name !== 'progress.md') add(path, path.slice('content/'.length)); } };
  walk('content/notes'); walk('content/routes'); walk('content/personalized-app');
  // 개인 진행 문서(progress.md)는 2026-11-15부터 git 무시 폴더 progress/docs/에만 있다(사이트에 넣지 않음).
  for (const name of ['개인화 사용법.md']) add(`content/${name}`, name);
  const references = JSON.parse(readFileSync('content/source/reference-documents.json', 'utf8'));
  const team = JSON.parse(readFileSync('content/canon/team.json', 'utf8')), characters = JSON.parse(readFileSync('content/canon/characters.json', 'utf8')).characters;
  const ko = id => { const c = characters.find(x => x.id === id); if (!c) throw new Error(`팀 정본 인물이 인물 사전에 없다: ${id}`); return c.ko; };
  return {
    'content/derived/documents.json': JSON.stringify(documents),
    'content/derived/reference-documents.json': JSON.stringify(Object.fromEntries(Object.entries(references).map(([path, doc]) => [path, { ...doc, tree: readableTree(doc.tree) }]))),
    'content/derived/final25.json': JSON.stringify({ names: team.units.map(u => ko(u.character)) }),
  };
}
/** 커밋된 파일과 다른 경로 목록. */
export const staleDocuments = () => Object.entries(derivedDocuments()).filter(([path, text]) => readFileSync(path, 'utf8') !== text).map(([path]) => path);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--check')) {
    const stale = staleDocuments();
    if (stale.length) { console.error(`다시 만든 것과 다르다(node scripts/derive-documents.mjs로 다시 쓴다): ${stale.join(', ')}`); process.exit(1); }
    console.log('통과: 문서 서랍 생성물 3개가 원본에서 다시 만든 것과 같다');
  } else {
    mkdirSync('content/derived', { recursive: true });
    for (const [path, text] of Object.entries(derivedDocuments())) writeFileSync(path, text);
    console.log('문서 서랍 생성물 3개를 다시 썼다(documents·reference-documents·final25)');
  }
}
