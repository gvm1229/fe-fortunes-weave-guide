# Fable 검토 37~39 · 재구성 0단계 안전망 (2026-12-04)

검토 대상 해시: a80597613fb45852

## 이 배포에 든 변경

- 계획: `docs/canon-restructure-plan.md` 0단계. 화면은 바꾸지 않는다.
- **화면 글 스냅숏:** `scripts/render-text.mjs`가 `content/snapshot/*.txt` 50개를 만든다. 고칠 때마다 이전 스냅숏과 비교하고, 다르면 실패한다.
- **ID 기준 목록:** `content/canon/ids-baseline.json`(2,969개).
  - `scripts/ids-check.mjs`가 마지막 배포본(`origin/main`)과 지금 커밋(`HEAD`) 두 판 모두와 비교해 더하기만 했는지 본다.
  - `--live`는 실제 진행 기록을 읽기만 한다.
- **`node scripts/release.mjs fast`:** 고치는 동안 쓰는 빠른 검사(약 98초). 관문 기록을 쓰지 않으므로 배포할 수 없다.
- **`check`:**
  - 중복 실행을 뺐다.
  - 브라우저 검사를 4개씩 함께 돌린다. 단, `docs/screens`를 함께 쓰는 두 검사는 차례로 돈다.
  - ID 검사, tsc, 스냅숏 비교가 더해졌다.
  - 단계별 시간을 `timings`에 남긴다.
  - 전체 시간은 39분에서 약 18분으로 줄었다.
- **일회용 스크립트 44개:** `scripts/archive/`로 옮기고 관문 해시에서 뺐다.
- 배포 관문(P01~P03)의 뜻과 `deploy()`는 바꾸지 않았다.

## 검토 경과

| 회차 | 지적(높음·중간·낮음) | 처리 |
|---|---|---|
| 37(2eff26d) | 0·2·2 | 모두 고침(67c572f): 스냅숏 안내 빌드 폴더, ID 비교 기준, fast 동시 실행, 계획 문서 스냅숏 범위 |
| 38(67c572f) | 0·0·2 | 모두 고침(450e625): ID 비교를 origin/main·HEAD 둘 다로, fast 안내 경로를 `/` 표기로 |
| 39 | — | 38의 낮음 2건은 Opus가 직접 고쳤고 Fable은 다시 보지 않았다. 대신 아래를 직접 확인했다 |

## 한 확인 (Windows 11, 이 PC)

- `node scripts/release.mjs check` 통과(18개, 원본 해시 a80597613fb45852)
- `node scripts/ids-check.mjs` 통과(HEAD 판과 비교, 2,969개)
- 빌드 결과(out/): 빌드 ID만 빼면 0단계 전과 같다(파일 1,635개, 다른 파일 0개)

남은 지적(낮음 포함): 0
