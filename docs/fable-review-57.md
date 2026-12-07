# Fable 검토 57 · 흰 까마귀 묶음 삭제·이스마르 지원 1·2부 (2026-12-08)

검토 대상 해시: b85ab4bc1a325ff8

(Fable 검토는 원본 해시 97d306b031df4dd1에서 받았고, 지적 고침 뒤 마지막 check 해시가 위 값이다.)

## 이 배포에 든 변경

- 계획: `docs/canon-restructure-plan.md` "사용자 결정 (2026-12-08, 흰 까마귀 먹이 할 일 삭제)"·"Fable 검토 57 반영 계획과 결과 (2026-12-08)".
- **사용자 결정 12-08:** 네 루트 1부 5장의 '1부 · 흰 까마귀 먹이로 이스마르 지원' 묶음 4개(할 일 8개) 삭제. 1·2부는 새가 횃대에 있으면 바로 먹이를 줄 수 있고, 인물별 이스마르 지원은 인물 서랍 지원 표와 겹침. ID 12개는 은퇴 목록으로, 실제 기록의 세오도라 체크 2개 보존.
- **사실 메모 1·2부(사용자 확인 12-08):** 이스마르 지원은 1·2부에서 흰 까마귀 먹이 주기로 오름, 3부는 미확인(`recruit-all-plan.json` rule, `recruit-all-review.md`, `support-pairs-by-route.md`, 커밋 10ec5e8). 3부 할 일의 "1부에 올린 지원"도 "1·2부"로.

## 검토 경과

| 회차 | 지적(높음·중간·낮음) | 처리 |
|---|---|---|
| 57(97d306b031df4dd1) | 0·2·4 | M1 3부 할 일 `p3-support-talks-20261112--eshmel` "1부에 올린 지원" → "1·2부에 올린 지원"(ID 그대로, 스냅숏 2줄·허용 목록 한 쌍). M2 계획 문서 "계획과 다른 점"과 HANDOFF 흰 까마귀 줄을 10ec5e8(사실 메모 3곳·documents.json·transfer-manifest 해시·sentence-preservation.json)에 맞춤. L1 옛 사본 `chapter-route-plan.md`의 흰 까마귀 네 절 삭제, derive-documents·refresh-manifest. L2 근거 표시를 "확인(두 출처) · 1·2부·횃대는 사용자 확인 12-08"로 나눔(recruit-all-plan.json confidence, recruit-all-review.md). L3 2부 "지원은 1부에서 올린 단계 그대로 사용" 4곳은 연회 맥락의 일반 지원 이야기라 그대로(계획 문서에 이유). L4 해금 시점(카이 3장·나머지 4장)은 사용자 결정대로 자료에 다시 넣지 않음(계획 문서에 한 줄). |

## 한 확인 (Windows 11, 이 PC)

- `node scripts/release.mjs check`: 통과(배포 관문 검사 19개, 브라우저 검사 12개, 전체 1404초), 해시 b85ab4bc1a325ff8.
- `node scripts/ids-check.mjs --live`: 통과(읽기만), 실제 사이트 revision 242 · 체크 열쇠 200개(켜짐 194, 그중 은퇴 ID 11) · 육성 기록 5명 · 축복 13 · 신 2 모두 자료에 있음. 사용자의 테오도라 흰 까마귀 체크 2개는 은퇴 ID로 보존.

남은 지적(낮음 포함): 0
