// Fable 검토 27 반영(2026-11-30, 커밋 a30c293 검토). 한 번만 돌린다. 이미 고친 줄은 건너뛴다.
// 1) 파비오에게 보여줄 재계의 검의 입수 글을 레다 8장 본문(그림 출처 Game8 624713: 예선전 시작 위치 근처 금색 반짝임 직접 회수)과 맞춘다.
//    '8장 보스 이니오니전 이벤트에서 입수'·'예선전 바닥'은 다른 자료와 어긋났다. Game8 일본어 清めの剣 문서(819533)는 예선 시합 전투 중 タリムーン에게서 받는다고 적어
//    회수 방식 자체는 원본끼리도 갈린다 → 장·전투만 확정하고 "직접 회수"는 본문 그림을 따른다(docs/fable-review-27.md).
// 2) recruitment-gates materials의 이름, 3) yuphas-images의 지운 칸, 4) docs/reference 두 줄, 5) 레다 줄의 맞지 않는 reason, 7) 사실 점검 문서에 기록.
import { readFileSync, writeFileSync } from 'node:fs';
const edit = (file, pairs) => { let s = readFileSync(file, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) { if (b && s.includes(b)) continue; if (!b) continue; throw new Error(`${file}: 없음 "${a.slice(0, 50)}"`); } s = s.split(a).join(b); } writeFileSync(file, s); };
const pickup = '레다 8장 예선전 시작 위치 근처 금색 반짝임';
edit('content/data/recruitment-gates.json', [
  ['「재계의 검」 추천. 8장 보스 이니오니전 이벤트에서 입수.', `「재계의 검」 추천. ${pickup}을 직접 회수해 얻는다.`],
]);
{
  const f = 'content/data/recruitment-gates.json', d = JSON.parse(readFileSync(f, 'utf8'));
  d.materials['fabio-proof'].name = '재계의 검';
  writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
}
{
  const f = 'content/data/recruit-materials.json', d = JSON.parse(readFileSync(f, 'utf8')), m = d['fabio-proof'];
  for (const o of [m, ...Object.values(m.routeDetails)]) {
    if (o.place === '레다 8장 예선전 바닥') o.place = pickup;
    if (o.steps) o.steps = o.steps.map(t => t.replace('레다 8장 전투 중 회수한 재계의 검을', `${pickup}으로 직접 회수한 재계의 검을`));
  }
  m.routeDetails.leda.reason = '레다편에서 지원 3 · 명성 9를 채운 뒤 스카우트 교섭에서 보여준다.';
  writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
}
edit('content/notes/recruitment/fabio-proof.md', [
  ['| 장소 | 레다 8장 예선전 바닥 |', `| 장소 | ${pickup} |`],
  ['1. 레다 8장 전투 중 회수한 재계의 검을', `1. ${pickup}으로 직접 회수한 재계의 검을`],
]);
{
  const f = 'content/data/yuphas-images.json', d = JSON.parse(readFileSync(f, 'utf8'));
  delete d.items['정화의 검'];
  writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
}
edit('docs/reference/README.md', [['- [정화의 검 · 영입 물품]', '- [재계의 검 · 영입 물품]']]);
edit('docs/reference/name-review.md', [['| 정화의 검 | — | 무기 | 물품 목록(manifest) | 도감에서 같은 제목을 찾지 못함 · yuphastemple에서 같은 이름을 찾지 못해 링크 없음 |\n', '']]);
{
  const f = 'docs/fact-audit-2026-11-25.md', s = readFileSync(f, 'utf8'), line = '\n## 2026-11-30 추가\n\n- 정화의 검은 재계의 검으로 통일했다. 근거는 Game8 일본어 清めの剣 문서(https://game8.jp/fe-banshisenko/819533)의 반다르 상회 라돈 꼬치고기 3마리 교환과 세오도라 6장 글이 같다는 점이다. 게임 화면에서 직접 확인하지는 않았다(docs/fable-review-27.md).\n';
  if (!s.includes('## 2026-11-30 추가')) writeFileSync(f, s.replace(/\s*$/, '\n') + line);
}
console.log('검토 27 반영 완료');
