# Fable 검토 45 · 재구성 5단계 스테이지 2 세오도라 2부 (2026-12-04)

검토 대상 해시: 2384b7c5e3927b7d

## 이 배포에 든 변경

- 계획: `docs/canon-restructure-plan.md` "5단계 스테이지 2(theodora-war) 결과".
- **시작 전 정리:** 허용 목록 `snapshot`·`snapshotAdded`를 비우고 `content/canon/snapshot-added/`를 지우고 `snapshotBase`를 `662f031`로 옮겼다.
- **스테이지 2:** `theodora-war-plan`을 `content/canon/chapters/theodora-war-plan.json`으로 옮겼다. 장 7·묶음 14·할 일 32줄(`army` 틀 4묶음 10줄). 스테이지 1 기계(`army` 틀, `warScreen.rule`, `roster.armyExamQueue`)를 그대로 썼다. 새 ID 0.
- **코드:** 맨글이 줄인 기능 이름 꼴(`|short`)을 무시해 "검 A"가 "검술 A"로 나오던 것을 고쳤다. 칩과 맨글이 같은 함수 `skillName`을 쓴다.
- **바뀐 화면 글:** 할 일 화면 0줄. 체크 칸 글(`task-labels.txt`, '다음 할 일' 글) 빈칸만 다른 16줄.
- **regen:** playbook 글 31개(모두 빈칸만, 제목 12·할 일 17·메모 2).

## 검토 경과

| 회차 | 지적(높음·중간·낮음) | 처리 |
|---|---|---|
| 45(32d99b3) | 0·0·2 | 모두 고침(커밋 efe2200): 기능 이름 고르기 한 함수, 결과 절 제목 |
| 45-2(efe2200) | 0·0·1 | 고침(커밋 5ee6bab): 맨글 설명 주석 자리 |
| 45-3(5ee6bab) | 0·0·0 | 통과 |

## 한 확인 (Windows 11, 이 PC)

- `node scripts/release.mjs check` 통과(원본 해시 2384b7c5e3927b7d, 1,144.2초)
- `node scripts/ids-check.mjs --live` 통과(읽기만, revision 242)

남은 지적(낮음 포함): 0
