# Fable 검토 44 · 재구성 5단계 공통 기반과 스테이지 1 레다 2부 (2026-12-04)

검토 대상 해시: 39f2b234f978ec4e

## 이 배포에 든 변경

- 계획: `docs/canon-restructure-plan.md` "5단계 작업 계획"(Fable 계획 검토 14건 반영), "5단계 공통 기반 결과", "5단계 스테이지 1(leda-war) 결과".
- **시작 전 정리:** 허용 목록 `snapshot`·`snapshotAdded`를 비우고 `snapshotBase`를 `810f88a`로 옮겼다.
- **공통 기반(b33ccaa):** 장 파일 스키마·읽기, 장 파일 → 옛 HTML → 옛 변환(`lib/canon/derive.mjs`) 경로, `chapterView`, `tasks.tsx`가 표시 대체 파일 대신 `plain` 표시를 읽음, 화면 쪽 검사 10개를 `canonRead`로(assert·[Uxx] 그대로), 새 검사 `canon-chapters-check`. 기반만으로 `check` 통과(1,232.6초, 해시 2a2b6c666a4d5ffc).
- **스테이지 1:** `leda-war-plan`을 `content/canon/chapters/leda-war-plan.json`으로 옮겼다. 묶음 18·할 일 43줄(`army` 틀 10줄). 2부 공통 골드 글은 `gold.json` `warScreen` 한 벌, 상급 시험 순서는 루트판 `roster.armyExamQueue`.
- **바뀐 화면 글:** 레다 2부 하르빈 줄 1줄([U60], c67a3ca 고친 글을 따름: "…최상급 시험 중단 · 실제 궁수 결원 때만 재개 · 융합하지 않음(최종 25명 밖)"). 새 스냅숏 `content/snapshot/task-labels.txt`(체크 칸 글 = '다음 할 일' 글)에서 빈칸만 다른 17줄.
- **regen:** playbook 글 33개(빈칸 32, 하르빈 1).

## 검토 경과

| 회차 | 지적(높음·중간·낮음) | 처리 |
|---|---|---|
| 계획 검토 | 3·7·4 | 모두 계획에 반영(계획 문서 "Fable 계획 검토 반영") |
| 44(13ee23a) | 0·5·8 | 모두 고침(커밋 75b15ba): 하르빈 U60(M1), 체크 칸 글 스냅숏(M2), 맨이름 검사 구멍(M3), 옮긴 스테이지 대조(M4), 2부 공통 글 한 벌(M5), 낮음 8건 |
| 44-2(75b15ba) | 0·0·3 | 모두 고침(커밋 16efa20): 골드 표 아래 글 검사, 그림 출처 정본 읽기, 시험 순서 인물 id 검사 |
| 44-3(16efa20) | 0·0·1 | 고침(커밋 dd43548, 관문 밖 이전 스크립트 칸 이름) |

## 한 확인 (Windows 11, 이 PC)

- `node scripts/release.mjs check` 통과(원본 해시 39f2b234f978ec4e, 1,266.3초)
- `node scripts/ids-check.mjs --live` 통과(읽기만, revision 242, 체크 열쇠 200개·육성 기록 5명·축복 13·신 2 모두 자료에 있음)
- 일부러 깨 보기 3개(id 바꿈·줄 뺌·맨이름 넣음) 모두 실패 확인

남은 지적(낮음 포함): 0
