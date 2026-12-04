# Fable 검토 46 · 재구성 5단계 스테이지 3 디트리히 2부 (2026-12-04)

검토 대상 해시: af12dd82c001ddc9

## 이 배포에 든 변경

- 계획: `docs/canon-restructure-plan.md` "5단계 스테이지 3(dietrich-war) 결과".
- **시작 전 정리:** 허용 목록 `snapshot`·`snapshotAdded`를 비우고 `snapshotBase`를 `391443d`로 옮겼다.
- **스테이지 3:** `dietrich-war-plan`을 `content/canon/chapters/dietrich-war-plan.json`으로 옮겼다. 장 7·묶음 13·할 일 32줄(틀 10줄). 새 ID 0.
- **바뀐 화면 글:**
  - 디트리히 2부 시작 요약 1줄([U74]): "1장 첫 보관 스킵 → 재장착 후 직접 진행 → 6장 장착 자료 확인" → "첫 보관 스킵 없이 1장부터 직접 진행 → 6장 장착 자료 확인". 같은 화면 할 일 줄(`war-di-new`)과 [U74] 검사가 "첫 보관 스킵 없음"이라 진행 담당이 맞춰 고쳤다(사용자에게 되돌릴 수 있는 결정으로 알림). [U74] 검사가 이 블록도 읽는다.
  - 체크 칸 글(`task-labels.txt`) 빈칸만 다른 14줄.
- **검사:** 지도 대상 비교는 지도 단추가 있는 블록만(제목·할 일 줄에는 지도 단추가 없다는 assert 추가). 지도 글 함수 `hasMapLink`·`blockMapText`를 `lib/map-target.ts` 한 곳에 두었다. `rules-check` [U74] 화면 제목 읽기를 `shownTitle` 하나로.
- **regen:** playbook 글 25개(빈칸만) + 시작 요약 1개([U74]).

## 검토 경과

| 회차 | 지적(높음·중간·낮음) | 처리 |
|---|---|---|
| 46(257be74) | 0·1·4 | 모두 고침(커밋 68bf416): 시작 요약 [U74](M1), 지도 단추 전제 assert, 지도 글 함수 한 곳, 화면 제목 읽기 합침, 7단계 숨은 옛 제목 메모 |
| 46-2(68bf416) | 0·0·0 | 통과 |

## 한 확인 (Windows 11, 이 PC)

- `node scripts/release.mjs check` 통과(원본 해시 af12dd82c001ddc9, 1,206초)
- `node scripts/ids-check.mjs --live` 통과(읽기만, revision 242)

남은 지적(낮음 포함): 0
