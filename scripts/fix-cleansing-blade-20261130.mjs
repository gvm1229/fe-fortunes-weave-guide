// 세오도라 6장의 정화의 검(2026-11-30 사용자 질문: 오른쪽 칸 "정화의 검 · 보여줄1개 · 미확인"이 무슨 뜻인지 모르겠다).
// 1) 세오도라 6장 이동 순서의 "정화의 검"은 교환소에서 라돈 꼬치고기 3마리로 바꾸는 검인데, 파비오 영입 물품(fabio-proof) 단추로 잘못 이어져
//    오른쪽 '이 장의 재료'에 파비오용 "보여줄1개"가 떴다. 단추를 빼고 일반 물품 글로 둔다.
// 2) 같은 검의 한국어 이름을 재계의 검(한국어 도감 표기·사용자 표기, content/data/yuphas-names.json)으로 맞춘다. 정화의 검은 게임에서 확인하지 않은 표기였다.
// 3) 파비오 물품 수량 "보여줄1개" → "1개 보여주기", 장소 띄어쓰기.
import { readFileSync, writeFileSync } from 'node:fs';
const edit = (file, pairs) => { let s = readFileSync(file, 'utf8'); for (const [a, b, n = 1] of pairs) { const c = s.split(a).length - 1; if (c === 0 && s.includes(b)) continue; /* 이미 고침 */ if (c !== n) throw new Error(`${file}: "${a.slice(0, 60)}" ${c}번(기대 ${n})`); s = s.split(a).join(b); } writeFileSync(file, s); };
const btn = '<button aria-haspopup=\\"dialog\\" class=\\"recruit-material-button\\" data-recruit-material=\\"fabio-proof\\" data-reference-doc=\\"true\\" data-reference-url=\\"notes/recruitment/fabio-proof.html\\" type=\\"button\\"><svg aria-hidden=\\"true\\" fill=\\"none\\" stroke=\\"currentColor\\" stroke-width=\\"1.7\\" viewbox=\\"0 0 24 24\\"><path d=\\"M7 6V4h10v2M5 8h14l1 13H4L5 8zM9 8v4h6V8\\"></path></svg><span>정화의 검</span><small class=\\"recruit-material-hint\\">위치</small></button>';
edit('content/source/react-content.json', [[btn, '<strong class=\\"item-token\\">재계의 검</strong>']]);
edit('content/source/react-content.json', [['정화의 검', '재계의 검', 3]]);
edit('content/data/playbook.json', [['정화의 검', '재계의 검', 2]]);
edit('content/notes/chapter-route-plan.md', [['정화의 검', '재계의 검', 2]]);
edit('content/display-parity.json', [['정화의 검', '재계의 검']]);
edit('content/data/theodora-timing.json', [['정화의 검', '재계의 검']]);
edit('content/notes/recruitment/fabio-proof.md', [['# 정화의 검 · 영입 물품', '# 재계의 검 · 영입 물품'], ['파비오 영입용 — 보여줄1개', '파비오 영입용 — 1개 보여주기'], ['| 레다8장 예선전 바닥의 재계의 검 |', '| 레다 8장 예선전 바닥 |'], ['1. 레다8장 전투 중', '1. 레다 8장 전투 중'], ['![정화의 검 위치 참고]', '![재계의 검 위치 참고]']]);
edit('content/data/recruitment-gates.json', [['「정화의 검」', '「재계의 검」']]);
// 파비오 물품: 이름은 재계의 검, 예전 표기는 별칭으로 남긴다.
const f = 'content/data/recruit-materials.json', d = JSON.parse(readFileSync(f, 'utf8')), m = d['fabio-proof'];
m.name = '재계의 검'; m.aliases = ['정화의 검'];
for (const o of [m, ...Object.values(m.routeDetails)]) {
  if (o.quantity === '보여줄1개') o.quantity = '1개 보여주기';
  if (o.place) o.place = o.place.replace('레다8장 예선전 바닥의 재계의 검', '레다 8장 예선전 바닥');
  if (o.steps) o.steps = o.steps.map(t => t.replace('레다8장 전투 중', '레다 8장 전투 중'));
}
writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
console.log('고침 완료');
// 4) 이름표: 정화의 검은 재계의 검(清めの剣, Cleansing Blade)의 별칭. Game8 清めの剣 문서(https://game8.jp/fe-banshisenko/819533)에
//    "帝都ダグシオン ヴァンダル商会 交換素材 ラドンパイク×3"이 있어 세오도라 6장 교환 글과 같다. 따로 있던 정화의 검 칸(출처가 サンダーソード 문서)은 지운다.
{
  const yf = 'content/data/yuphas-names.json', y = JSON.parse(readFileSync(yf, 'utf8'));
  if (y.items['정화의 검']) { delete y.items['정화의 검']; y.items['재계의 검'].aliases = [...new Set([...(y.items['재계의 검'].aliases || []), '정화의 검'])]; }
  writeFileSync(yf, JSON.stringify(y, null, 2) + '\n');
  const mf = 'assets/items/manifest.json', mm = JSON.parse(readFileSync(mf, 'utf8'));
  if (mm.items['정화의 검']) { delete mm.items['정화의 검']; mm.items['재계의 검'].aliases = [...new Set([...(mm.items['재계의 검'].aliases || []), '정화의 검'])]; }
  writeFileSync(mf, JSON.stringify(mm, null, 2) + '\n');
}
