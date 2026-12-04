# 정본 자료 한 곳으로 모으기 — 재구성 계획

- 작성: 2026-12-03, Fable 5.2 자문을 Opus가 정리.
- 상태: 2026-12-04 사용자 승인. 0단계부터 시작한다.
- 사용자 결정(2026-12-03):
  - 공략 내용은 저장소 안 정본 한 벌에서 나온다. 화면 글은 틀로 자동으로 만들고, 범용 부품이 그린다.
  - 그림은 빌드에 두고, 자료에는 그림 경로만 적는다.
  - MongoDB는 개인 진행 기록 전용으로 남긴다. 화면이 요청마다 데이터베이스를 읽지 않는다.
- 목표: 미래 대비, 그리고 튼튼하고 빠른 갱신.

## 0. 지금 구조에서 확인한 사실

- **같은 사실이 글로 여러 번 적혀 있다.** "에스메랄다"는 `playbook.json`에 140번, `react-content.json`에 337번, `display-parity.json`에 71번, `starter-handoffs.json`에 57번, `weekly-training.json`에 39번 나온다. 병종 경로 하나가 `phase-goals`·`unit-readiness`·`roster-plan`·`roster-selection`에 각각 다른 문장으로 들어 있다.
- **할 일 글은 세 벌이다.** `playbook.json`의 `actions[].text`(맨글)와 `react-content.json`의 HTML이 같은 문장을 따로 갖고, `display-overrides.json`이 그 위를 다시 덮는다.
- **HTML 표식은 대부분 쓰이지 않는다.** `checklist-source.mjs`의 `safeTree`가 class를 버리고, 그림은 `components/game-text.tsx`가 정규식으로 이름을 찾아 붙인다. `nameStops`는 그 추측이 틀리지 않게 막는 땜질이다.
- **팀 루트 편성도 HTML을 다시 뜯어 쓴다**(`lib/team.ts`의 `routeUnit`).
- **진행 기록의 열쇠는 네 가지다.**
  - 할 일 ID와 묶음 ID 2,969개. 이름 꼴 1,491개, 글 해시 꼴 377개, 번호 꼴 98개이며, 부모 묶음과 `inheritLegacy`도 체크 계산에 쓰인다.
  - 육성 기록의 루트 + yuphas 인물 slug + `classId`.
  - 내 상태의 축복 ID와 신의 한국어 이름.
  - 루트 ID `cai`.
- **자료에서 표를 계산하는 본보기가 이미 있다.** `scripts/weekly-training-model.mjs`다(4단계에서 `lib/canon/templates/training.ts`로 옮기고 지움). 다만 결과를 `weekly-training.json`에 다시 써넣어 중복이 된다.
- **관문은 전부 한 줄로 돈다.** 자료 검사 5개 → 빌드 → 브라우저 검사 12개 순서다. `verify.mjs`가 이미 부르는 검사 2개를 `DATA` 목록이 한 번 더 돌린다.

## 1. 정본 자료 모델

원칙:
1. 사실은 한 곳에만 적는다.
2. 글 속 이름은 맨글자가 아니라 참조로 적는다. 참조는 "이 인물·이 병종"을 가리키는 표시다.
3. ID는 자료에 적힌 값 그대로 쓰고, 글에서 계산하지 않는다.

도구:
- zod(자료 모양을 검사하고 타입도 만들어 주는 도구)를 개발 의존성으로 쓴다. 스키마 한 벌을 빌드와 검사가 함께 쓴다.
- `lib/canon/`에서는 `@/` 경로 별칭과 `server-only`를 쓰지 않는다. node 검사가 그 파일을 바로 읽어야 하기 때문이다.

폴더 `content/canon/`:

| 파일 | 내용 | 지금 흩어진 곳 |
|---|---|---|
| `skills.json` | 기능 12개(id, ko, en, 그림 경로. 훈련 종류는 4단계에서 `training.json`으로 옮김) | `game-text.tsx`·`team.ts`의 표, `weekly-training.types` |
| `classes.json` | 병종(id=yuphas `classId`, ko, en, 등급, 시험 조건, 무기, 이동, 그림 경로, 기술·마스터 보상) | `class-details.json`, `assets/classes/manifest.json`, `yuphas-classes.json` |
| `characters.json` | 인물(id=yuphas slug, ko, en, koStatus, 초상화 경로, 성별, 탈것, 고유 병종, 선물) | `people-display.json`, `yuphas-names.json`, `affordable-gifts.json`, `character-copy.json` |
| `items.json` | 물품·무기·마법·음식 | `assets/items/manifest.json`, `yuphas-links.json`, `checklist-display-names.json` |
| `builds/<route>.json` | 루트판(한 인물의 그 루트 사본) | `phase-goals`, `training-priorities`, `unit-readiness`, `roster-selection`, `roster-plan`, `cai-charioteer`, `class-path-reasons`, `starter-handoffs`, 팀 `routeTeams` HTML |
| `team.json` | 최종 25인, 교체 후보, 시나리오, 융합 기준판 | `final-roster.json`, `display-parity.team` |
| `recruits.json` | 영입 배정, 영입만 카드, 관문 | `recruit-all-plan`, `recruit-only-cards`, `recruitment-gates` |
| `supports.json` | 지원 쌍 190개와 루트 배정 | `support-pairs-source.json`, `weekly-support.json` |
| `chapters/<stage>.json` (9개) | 장 → 묶음 → 할 일 | `playbook.json`, `react-content.json` stages, `display-overrides.json` |
| `gold.json` | 장별 준비액 | `chapter-gold.json`, `purchase-plan.json`, 예산 HTML |
| `training.json` | 주간 훈련 규칙과 손으로 정한 예외만(표는 계산) | `weekly-training.json` |
| `phrases.json` | 여러 곳에서 되풀이되는 고정 문장 | 각 파일의 복사본 |
| `ids-baseline.json` | 오늘의 ID 2,969개와 각각의 부모·`inheritLegacy`·은퇴 여부. 더하기만 가능 | `check-ids.json`, `action-migration.json`, `playbook.retired*` |

루트판 한 건의 칸:
- `character`, `kind`(기준 육성·영입만·융합용), `final25`
- `join`: 장, 방식, 조건
- `parts.{1,2,3}`:
  - `role`
  - `path`: 병종 id 목록
  - `next`
  - `goals[]`: `skill`, `target`, `kind`, `deadline`(`exam:<class>` 또는 `chapter:<n>`), `priority`, `why`
  - `use`·`invest`
- `fusion`
- `reason`: 카드·팀·명단이 함께 쓰는 한 벌

`middleClass`·`middleExam`·`part1Skills`·`growthClass` 같은 칸은 저장하지 않는다. `path`와 `classes.json`의 시험 조건에서 계산한다. 그래서 병종 하나를 바꿀 때 `path` 한 줄만 고치면 된다.

검사(`scripts/canon-check.mjs`, verify 맨 앞):
- zod 모양 검사
- 참조가 가리키는 id가 실제로 있는지
- 그림 경로의 파일이 대소문자까지 그대로 있는지(U84)
- **맨이름 금지**: 인물·병종·기능·물품 이름이 참조 없이 나오면 실패
- **낡은 참조**: 어떤 인물의 글이 그 인물 경로에 없는 병종을 가리키면 실패. 일부러 그런 곳은 `other:true` 표시
- **ID 대조**: 기준 ID 전부가 활성 또는 은퇴로 남아 있고, 부모와 `inheritLegacy`가 그대로인지

## 2. 글 만들기

| 종류 | 저장 모양 | 대상 |
|---|---|---|
| 완전 생성 | `{"id":"…","gen":"exam-ready","args":{…}}` | 루트×장으로 되풀이되는 묶음(service·xp-review·holiday·calendar·watch·army 등), 주간 훈련, 시험 조건, 육성 시작, 합류 확인, 인물 카드 목표, 준비도 줄, 팀 루트 목록, 골드 줄, 훈련 표 |
| 참조 글 | `"text":"{c:esmeralda} 합류 상태를 확인한다"` | 손으로 쓴 줄 중 이름이 든 것 |
| 맨글 | `"text":"…"` | 나머지 |

참조 문법(`lib/canon/refs.ts`):
- 이름: `{c:id}`, `{class:id}`, `{skill:id:B}`, `{item:id:3}`
- 값: `{gold:1000}`, `{renown:6}`, `{lv:20}`, `{support:id:3}`(지원 단계 1~3)
- 계산 참조: `{build:dietrich/esmeralda:1.final}`(그 루트판 1부 마지막 병종), `{exam:class-id}`(시험 조건)

계산 참조로 적은 줄은 병종을 바꾸면 저절로 바뀐다.

틀(`lib/canon/templates/*.ts`):
- 순수 함수가 "틀 이름 + 인자 + 정본"을 받아 토큰 배열을 낸다.
- 화면과 검사가 같은 함수를 쓴다.
- 결과를 큰 파생 JSON으로 저장하지 않고 빌드 때 계산한다.
- 개발 서버는 JSON을 고치면 바로 반영한다(P05).

`react-content.json` HTML 바꾸기:
- 할 일 줄은 `chapters/*.json`의 글이나 틀을 쓴다.
- 주의 글은 정해진 블록(list·table·caution·image·map, 그리고 정본을 가리키는 gold·training·exam)으로 옮긴다.
- 인물·준비·재료·시험·예산 HTML은 지금 화면이 실제로 그리는 부분만 옮기고, 옮기지 않은 목록을 남긴다.

ID 지키기(가장 중요):
- `chapters/*.json`의 id는 지금 문자열을 그대로 복사한다. 글을 고쳐도 ID는 그대로다.
- 새 줄의 ID는 사람이 정한 이름으로 짓고 기준 목록에 더한다. 지운 줄은 은퇴 목록으로 옮긴다. 삭제는 금지다.
- 육성 기록 열쇠는 yuphas slug·`classId`와 맞춘다.
- 축복·신 이름 열쇠는 `boon-catalog.json` 그대로 둔다.
- `scripts/ids-check.mjs --live`(관문 밖, 읽기만): 실제 진행 기록의 열쇠가 모두 정본에 있는지 본다. 5단계의 배포마다 먼저 돌린다.
- `action-links.json`은 생성하고, 이전 전 파일과 같은지 비교한다.

이름 한·영: `ko`·`en`·`koStatus`를 사전 한 곳에 둔다. 미확인 이름은 영어 단추만 낸다(U65). 그릴 때 하던 낱말 바꾸기는 사전 값으로 대신한다.

## 3. 범용 부품

새 시각 결정은 없다. 지금 CSS class와 `docs/design-spec.md` 값을 그대로 쓴다.

| 부품 | 대신하는 것 |
|---|---|
| `RichText`(tokens) | `GameText`의 정규식 추측, `SourceMarkup`의 글 부분 |
| `PersonBadge`·`ClassBadge`·`SkillBadge`·`ItemBadge`·`ValueBadge` | 얼굴 칩, 병종·기능·물품·값 배지 |
| `ActionLine`, `NoteBlocks` | 할 일 줄, 주의 글 |
| `ClassPathLine`, `GoalList`, `PersonCard`, `ReadinessLine` | 병종 경로, 기능 목표, 인물 카드, 준비도 |
| `TrainingTable`, `GoldLine`·`GoldTable`, `RouteRoster` | 훈련 표, 골드, 팀 루트 편성 |

화면 자료를 만드는 함수는 `lib/canon/views.ts`에 둔다: `personView`, `routeRosterView`, `chapterView`, `goldView`, `trainingView`.

## 4. 이전 순서

공통 안전장치 — 글 스냅숏(`scripts/render-text.mjs`):
- 화면마다 글자·그림 경로·단추 목록을 줄 단위 글 파일로 낸다.
- 단계마다 옛 경로로 만든 결과와 새 경로로 만든 결과가 같아야 한다.
- 일부러 바꾼 줄만 `content/canon/migration-allow.json`(id, 전, 후, 이유)에 적고, Fable이 그 목록을 본다.
- 이전이 끝나면 `content/snapshot/*.txt`를 커밋한다. 그 뒤로 자료 한 줄을 고치면 바뀐 화면 문장이 git diff로 모두 보인다.

| 단계 | 할 일 | 전후 대조 | 어림(작성 세션) |
|---|---|---|---|
| 0. 안전망 | 스냅숏 도구, ID 기준 목록, 빠른 관문·병렬(5절), 단계별 시간 기록 | 빌드 결과 해시가 전과 같음 | 1 |
| 1. 사전 | 시작 전에 스냅숏에 병종 문서 서랍(`notes/classes/*`), 인물 서랍에서 여는 문서, 병종 고르기 창을 더함 → 기능·병종·인물·물품 + zod + 참조 풀이 + `canon-check` | 옛 파일 재생성 결과가 같음, 스냅숏 같음 | 1~2 |
| 2. 루트판 | `builds/*.json`, 인물 카드·서랍·준비도를 틀로 | 인물 스냅숏 같음 + 허용 목록 | 3~4 |
| 3. 팀 | 시작 전에 편성안을 바꾼 뒤의 팀 격자를 스냅숏에 더함 → `team.json`, 팀 루트 편성의 HTML 뜯기 삭제 | 팀 스냅숏 같음 | 1~2 |
| 4. 훈련·골드·인계 | 훈련 표는 저장하지 않고 계산, 골드·인계는 정본·틀로 | 장별 표 스냅숏 같음 | 2 |
| 5. 할 일 | 스테이지 하나씩(9번): 묶음 줄은 틀로, 이름 든 줄은 참조 글로, 주의 글은 블록으로, 표시 대체 글은 본문에 합침 | 스테이지 스냅숏·ID·부모·바로가기 같음, `--live` 확인 | 4~6 |
| 6. 준비·재료·시험·예산 | 블록과 정본 참조로 | 탭 스냅숏 같음 | 2 |
| 7. 정리 | 옛 파일·스크립트 삭제, 검사가 정본을 읽게, HANDOFF·AGENTS 갱신 | 전체 관문 | 1~2 |

- 단계마다 따로 배포할 수 있다. 중간 상태에서도 사이트는 온전하다.
- 화면 디자인은 바꾸지 않는다.

마지막에 지울 것(읽는 코드가 0이 된 뒤에만):
- 자료: `display-overrides.json`, `display-parity.json`, `content/derived/*`, 옛 `content/data/` 파일(phase-goals, training-priorities, unit-readiness, roster-selection, roster-plan, starter-handoffs, weekly-training, chapter-gold, playbook, class-details, people-display, recruit-only-cards, action-migration), `cai-charioteer.json`, `character-copy.json`, `check-ids.json`
- 스크립트: `derive-checklist.mjs`, `checklist-source.mjs`, 대조용 verify 스크립트들
- 코드: `GameText`의 이름 추측과 `nameStops`
- `react-content.json`은 질문 1에서 정한다.

## 5. 빠른 관문

P01~P03의 뜻은 그대로다. 배포에는 여전히 전체 검사 통과, 같은 해시의 Fable 검토, 남은 지적 0건이 필요하다.

- **`node scripts/release.mjs fast`**(새로 만듦, 목표 1분 안)
  - 순서: `canon-check` → `ids-check` → 스냅숏 비교 → `rules-check`의 자료 부분 → `tsc`
  - 관문 기록을 쓰지 않으므로 배포할 수 없다. 고치는 동안 되풀이해 돌리는 용도다.
- **`check`**(전체): fast → 빌드 → 브라우저 검사 → `release-gate.json`
  - 브라우저 검사 12개를 동시에 4개씩 돌린다.
  - 중복 실행을 뺀다.
  - 단계별 걸린 시간을 기록한다.
- **자료 검사로 내릴 규칙**: 글 내용 규칙(금지어, U16·U20~U23·U31·U39·U41·U45·U49·U52·U57·U59·U60·U78·U85~U90), 그림 파일 존재(U84).
- **브라우저에 남길 규칙**: 크기·겹침·고정·스크롤·움직임·로그인처럼 실제로 그려야 아는 것.
- **건너뛰기는 하지 않는다.** 줄이는 방법은 병렬화와 중복 제거뿐이다.

## 6. 위험과 대비

| 위험 | 대비 |
|---|---|
| ID가 바뀌어 체크가 사라짐 | ID를 글에서 계산하지 않음, 기준 목록은 더하기만, 부모·`inheritLegacy` 비교, `--live` 읽기 확인, 스테이지 하나씩 배포 |
| 글이 몰래 달라짐 | 스냅숏 완전 일치 + 허용 목록을 Fable이 검토 |
| 참조 글이 다시 낡음 | 맨이름 금지 검사, 낡은 참조 검사, 되도록 계산 참조 |
| `rules-check.mjs`가 옛 파일을 직접 읽음 | `scripts/lib/canon-read.mjs`로 옮기되, assert는 지우거나 약하게 하지 않고 `[Uxx]` 표식을 유지 |
| 틀이 지나치게 복잡해짐 | 묶음 하나에 함수 하나, 조건문이 3개를 넘으면 참조 글로 둠 |
| Windows 파일 잠금 | 지우기·복사에 재시도를 넣고, 병렬은 4개로 시작 |
| 다른 작업과 충돌 | 0단계 전에 지금 작업(최종 25인 검토)을 배포로 끝냄 |

Fable 검토(P12: Fable은 검토, 코드는 Opus 5.5 중간 강도): 단계마다 스냅숏 범위, 스키마, 허용 목록, 옮긴 U 검사, 삭제 목록을 본다. 이전이 끝난 뒤 평소 배포에서는 자료 diff와 스냅숏 diff만 본다.

## 사용자 결정 (2026-12-04)

1. `react-content.json`: 7단계에서 지운다(git 기록에 남음, 대조는 화면 글 스냅숏이 맡음).
2. 일회용 `scripts/fix-*`·`apply-*`: `scripts/archive/`로 옮기고 관문 해시에서 뺀다.
3. 틀로 만드는 글: 표현이 조금 달라지는 것을 받아들인다(뜻·숫자는 그대로, 허용 목록으로 확인).
   - 생성 문장은 **두괄식 단답형, 명사형 종결**로 쓴다. 예: "울턴드 창술 A 확인", "기마술 D 준비(8장 종료 전)".
   - "~한다"(평서형)와 "~함"(음슴체)은 쓰지 않는다.

## 1단계 결과 (2026-12-04)

- 스냅숏을 먼저 넓혔다(1단계 바꾸기 전 코드로 만든 기준): `class-docs.txt`(병종 문서 58개를 루트×부 9개 화면과 팀 화면에서 열고 같은 글은 한 번만), `team.sheet-docs.txt`(팀 인물 창의 최종 병종 단추로 여는 문서), `class-pickers.txt`(인물 서랍의 병종 고르기 창, 인물 50명). 루트 화면 인물 서랍에는 문서를 여는 단추가 없다.
- 새로 만든 것:
  - `content/canon/skills.json`(12개, id = yuphastemple 숙련 id), `classes.json`(61개, id = yuphastemple `classId`), `characters.json`(62명, id = yuphas slug), `items.json`(281개, id = 지금 열쇠 그대로: 한국어 이름, 한국어가 없으면 영어 이름).
  - `lib/canon/schema.ts`(zod), `refs.ts`(참조 문법, 계산 참조는 2단계 전까지 "아직 없음" 오류), `load.ts`(읽기), `legacy.ts`(정본 → 옛 파일 모양).
  - `scripts/canon-check.mjs`: 관문 첫 단계. 모양·참조 id·그림 경로 대소문자(U84)·참조 문법 시험, 그리고 옛 파일 재생성 비교.
- 재생성 비교(깊이 같음): 전부 = `class-details.json`, `people-display.json`, `assets/classes/manifest.json`, `yuphas-classes.json`, `assets/items/manifest.json`, `affordable-gifts.json`. 일부 = `yuphas-links.json`(물품·인물·병종), `yuphas-names.json`(인물·병종·물품·enOnly, usedIn 제외), `weekly-training.json`(훈련 종류, 4단계부터 파일 전부), `character-copy.json`(인물 이름), `yuphas-images.json`(기능 그림 `skills`, 물품 종류 그림 `yuphasTypeIcon`). 기능 id 목록은 `lib/check-state.ts`의 `SKILL_IDS`와 같다.
- 정본을 읽게 바꾼 곳(서버 코드, 화면 글 스냅숏 같음): `lib/character-data.ts`(시험 조건·무기), `lib/content.ts`(초상화·비싼 선물·싼 선물), `lib/team.ts`·`lib/yuphas-profile.ts`(병종 그림), `lib/prep.ts`(얼굴), 두 화면 `page.tsx`(병종 표), `scripts/ids-check.mjs --live`(육성 기록 열쇠, 기능 열쇠 검사 더함).
- 아직 옛 파일을 읽는 곳(옛 파일은 정본과 같게 유지):
  - 브라우저 코드: `game-text.tsx`·`documents.tsx`·`source-markup.tsx`(그림 목록·인물 표), `class-picker.tsx`·`yuphas.tsx`·`build-editor.tsx`(`lib/yuphas-classes.ts`), `lib/portraits.ts`, `lib/yuphas.ts`(`yuphas-links.json`). 정본 파일을 통째로 가져오면 브라우저가 받는 양이 늘어서, 화면 자료를 만드는 `views.ts`가 생기는 2단계 뒤로 미룬다.
  - 기능 표: `people.tsx`·`game-text.tsx`(브라우저), `lib/team.ts`의 무기 그림 표(없는 기능을 검 그림으로 대신하는 동작이 있어 그대로 바꾸면 같은 결과가 아님).
  - 검사·생성 스크립트: `rules-check`·`verify-character-data`·`yuphas-links-check`·`builds-check`·`weekly-training-model`(4단계에서 `lib/canon/templates/training.ts`로 옮김)·`scripts/yuphas/*`.
  - `checklist-display-names.json`은 정본에 넣지 않았다. 675개 중 yuphas 이름과 겹치는 것이 36개뿐이고 퀘스트·용어("Main Quest" 등)가 섞여 있으며 일회용 `scripts/yuphas/match.mjs`만 읽는다. 5단계(할 일)에서 쓰임을 보고 정한다.
- 정한 것: 우리 자료의 오리할디아(`orichalda`)와 yuphastemple Orichaldia(`orichaldia`)는 같은 병종인지 미확인이라(P09) 정본에 따로 둔다. 기능은 12개다(계획의 13은 `중장술`을 따로 센 수로 보고 `armor`의 별칭으로 넣었다).

## 2단계 작업 계획 (2026-12-04, 작성 세션 Opus)

- 루트판 `content/canon/builds/{theodora,leda,dietrich,cai}.json`: 인물 사본 하나에 한 건. 3부는 각 건의 `parts.3`에 있다(3부 화면은 네 루트판의 3부를 모아 보인다). 옛 파일 7개의 인물 칸을 빠짐없이 옮기되, 여러 파일에 같은 글이 있으면 한 번만 적고 다른 글일 때만 그 부의 따로 칸에 적는다.
- 계산 칸(`middleClass`·`middleExam`·`floorLabel`·`growthClass`·`part1Skills`·전투 병종·일정·투자 묶음·역할 이유 등)은 저장하지 않고 틀이 만든다. 계산과 다른 손 글(예: "보유 자격의 실전 예비 · …")만 손 글 칸으로 남긴다. 계산과 다른 병종 이름이 경로에 없는 병종이면(낡은 사본) 남기지 않고 허용 목록에 적는다.
- 글 속 인물·병종·기능·물품 이름은 참조로 바꾼다. 경로에 없는 병종을 일부러 말하는 곳은 `{class:id:other}`로 표시한다.
- 화면: 인물 카드·서랍·준비도는 `lib/canon/views.ts`가 서버에서 만든 화면 자료만 받는다. 고정 문장(합류·출격·목표·멈출 때·주의·영입만 카드 이유)은 틀로 옮기고 명사형으로 바꾼다(U91). 손 글은 그대로 둔다.
- 검사: 루트판 모양·참조·낡은 참조·맨이름·틀 끝맺음(U91)·옛 파일 재생성 비교(다른 곳은 `migration-allow.json`과 정확히 같아야 함).
- 옛 파일은 그대로 두고(7단계에 지움) 지금 읽는 다른 코드(팀 화면·할 일 표시 자료·검사)는 3단계 이후에 옮긴다.

## 2단계 결과 (2026-12-04)

- 새로 만든 것:
  - `content/canon/builds/{theodora,leda,dietrich,cai}.json`: 인물 사본 62건(육성 칸이 있는 59건 + 명단에만 있는 3건). 옛 파일 7개(1.36MB) 대신 470KB. 3부는 각 건의 `parts.3`이라 `part3.json`은 만들지 않았다.
  - `lib/canon/templates/path.ts`(경로에서 계산: 중급 병종·중급 시험·바닥 목표·레벨업/전투 병종·1부 주력 기능·투자 묶음·기한 글), `templates/person.ts`(인물 카드 요약·서랍 쌍·시험 조건 줄·카이 전차병 바꾸기·영입만 카드 이유), `lib/canon/views.ts`(`peopleView`·`personView`·`personData`·`examFor`), `legacy-builds.ts`(루트판 → 옛 파일 모양), `readable.ts`·`names.ts`·`diff.ts`·`hand-text.ts`, `scripts/canon-builds-check.mjs`, `scripts/lib/canon-read.mjs`, `content/canon/migration-allow.json`.
  - 참조 문법: `{class:id:other}`(경로 밖 병종을 일부러 가리킴), 계산 참조 `{build:루트/인물:부.first|final|next}`·`{exam:병종}`이 이제 풀린다.
  - 한 번 쓴 이전 스크립트 `scripts/archive/make-builds-20261204.mjs`. 루트판을 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).
- 저장 규칙: 여러 옛 파일에 같은 글이면 한 번만, 다를 때만 그 부의 손 글 칸. 손 글 칸 162개(부별 편성 이유 17·투자 묶음 16·훈련 관문 14·일정 12·편성 투자 13·바닥 목표 15·1부 기능 30·레벨업 병종 11·기능 기한 8·영입 결정 4·명단 역할 4·명단 이유 12·중급 병종 4·중급 시험 1·전투 병종 1). 글 속 이름은 참조 2,147개, 경로 밖 병종 표시 177개.
- 읽는 곳을 바꾼 것: 인물 카드·인물 서랍·준비도(`lib/content.ts` peopleFor → `views.ts`), `lib/character-data.ts`(시험 조건·전차병 목표만 남김), `lib/team.ts`의 본 루트·전차병 경로, `scripts/weekly-training-model.mjs`(목표·경로·준비도·역할·전차병·병종표), 검사 `rules-check`·`verify-character-data`·`verify`·`verify-character-copy`(`canon-read.mjs`로, assert는 그대로). 브라우저 부품은 서버가 만든 글만 받는다: 인물 화면 HTML이 8~29% 작아졌고(세오도라 1부 5.19MB → 4.76MB, 3부 4.33MB → 3.08MB), 정적 묶음(`out/_next/static`)에 루트판 글이 없음을 확인했다.
- 허용 목록 regen 69줄(모두 화면에 안 보이던 칸, 쉼표 4줄만 보임): 카이 전차병 경로가 옛 경로를 대신함 8 · 전차병 전 경로를 말하던 문장 삭제(화면은 전부터 지우던 문장) 23 · 전차병 경로에서 다시 계산한 준비도 11 · 시험 기능 구분 " · " 통일 4 · 명단(roster-plan)의 낡은 경로 사본 14 · 전차병 경로에 없는 병종의 경로 이유 9.
- 스냅숏: 인물 서랍 9개 파일만 바뀜. 허용 목록 snapshot은 `snapshotBase`(1단계 배포 커밋 `f6c8598`)와 지금을 비교한 390쌍(같은 바뀜은 count, 합 1,502): [U91] 고정 문장 명사형 1,386 · 쉼표 통일 4 · 글 조각 수 머리 92 · Fable 검토 M1(영입만 카드 "<루트> 루트") 8 · L1(알렉산드라 보존 주의 "세오도라 루트에서 보존하는") 12. 다른 화면(할 일·팀·준비·재료·병종 문서·고르기 창)은 그대로.
- 허용 목록 관리(Fable 검토 L4): canon-check는 바뀐 줄이 목록에 없을 때뿐 아니라 목록에 남는 항목이 있을 때도 실패한다. 2단계를 배포하면 `snapshot`을 비우고 `snapshotBase`를 그 배포 커밋으로 옮긴다(3단계 시작 전). `regen`은 옛 파일을 지우는 7단계까지 남는다.
- [U91] 추가: 틀 글은 두괄식 단답형·명사형. `canon-builds-check`가 틀 파일의 글 조각과 틀 결과 7,941개(모든 갈래를 자리표시 값으로, 2026-12-04 검토 반영 뒤 실제 수)를 본다. 끝맺음 뒤 닫는 괄호·낫표가 붙어도 잡는다. "~없음"·"~있음"은 허용, 손 글과 `hand-text.ts`는 5단계까지 예외.
- `weekly-training.json`은 루트판에서 만든 계획과 같다(rules-check [U86] 통과, 옛 파일로 만든 계획과도 같음을 따로 확인).
- 관문: `fast` 124.5초(빌드 22.7 · 스냅숏 100.3 · verify 10.1 · canon-check 1.3). `check` 통과 1,130.9초(브라우저 12개 동시 4개 996.3, 가장 긴 것 button-gap 996.3), 원본 해시 `fc966a4a682af3f5`. 첫 `check`에서 rules-browser-check [U42]가 옛 문장 "투자하지 않습니다"를 찾아 실패해서, 새 틀 문장 "출격·훈련·시험 투자 없음"으로 assert를 바꿨다(같은 뜻, 약하게 하지 않음).
- 계획 문서와 다른 점(P07): `kind`는 계획의 세 값(기준 육성·영입만·융합용)이 아니라 옛 육성 묶음 값 그대로다. 기한 `deadline`은 "<병종> 시험 전" 10개만 `exam:`으로 바꾸고 나머지는 손 글이다. `invest`는 시작·끝에서 계산한다. tsconfig에 `allowImportingTsExtensions`를 더했다(node 검사와 빌드가 같은 `lib/canon/*.ts`를 `.ts` 확장자로 가져오게).
- 미룬 것:
  - 팀 화면 루트 편성 HTML 뜯기, 영입 조건·영입 배정·영입만 카드·지양 명단·인물 설명·인물 목록 순서(`presentation.parity.people`): 3단계(team.json·recruits.json). 부별 편성 이유처럼 사본마다 다른 글을 한 벌로 합치는 것도 팀 화면이 그 글을 읽는 3단계에서 정한다.
  - `starter-handoffs`의 인계 글·지원 순서·장별 칸(시작 동료·자동 합류만 옮김), 훈련 표: 4단계.
  - `class-path-reasons`의 병종 공통 칸(성장·이동·마스터 보상·출처·다음 시험)과 `profiles`: 병종 사전으로 옮길 때. 지금은 단계 이유 284개 중 공통 이유와 같은 194개도 사본으로 남아 있다.
  - 옛 파일 머리(규칙·출처·비교), `roster-plan` collectOnly: 3단계·7단계.
  - `derive-checklist`가 옛 파일로 만드는 표시 자료의 phase-goals·unit-readiness 칸(이제 화면이 읽지 않음): 7단계에서 지운다.
  - 손 글과 손 글 낱말 바꾸기(`hand-text.ts`의 "~합니다" 문장), 토큰을 그리는 `RichText` 부품: 5단계 이후. 지금은 틀 결과를 글로 바꿔 `GameText`가 그린다.

## 3단계 결과 (2026-12-04)

- 시작 전 정리: `migration-allow.json`의 `snapshot`을 비우고 `snapshotBase`를 2단계 배포 커밋 `5abcec1`로 옮겼다(`regen` 69줄은 7단계까지 둠). 스냅숏을 바꾸기 전 코드로 넓혔다: `team.scenarios.txt`(편성안 3개·체험 교체 하나씩·모두·시간 경과 초상화를 바꾼 뒤의 최종 25인 격자), `team.route-parts.txt`(루트 편성 탭 루트 4개 × 1·2부 전부, 전에는 세오도라 1부만). 새 파일은 `snapshotBase`에 없으므로 비교 기준 사본을 `content/canon/snapshot-added/`에 두고 `snapshotAdded`에 이유와 함께 적었다(배포 뒤 사본과 함께 비운다).
- 새로 만든 것:
  - `content/canon/team.json`: 최종 25인(`final`)·팀 화면 단위 34명(25명 + 교체 후보 9명, 후보 표는 단위의 `candidate` 칸에서 만듦)·편성안·체험 교체·교체 손익·정렬(`group`·`groupRank`·`priority`)·최종 병종 덮어쓰기·경유 목표·백마술 강조 21명·지양 명단·최종 명단 근거(옛 final-roster)·인물 설명(옛 character-copy reasons). 병종 등급·그림·사용 가능 무기, 무기 라벨·그림, 특기 그림, 백마술 HTML·트리는 저장하지 않고 만든다.
  - `content/canon/recruits.json`: 영입 배정 63건·루트별 영입 명단(옛 final-roster recruitByRoute)·영입만 카드 36장(대화 쌍은 인물 id 쌍)·영입 조건 63명 전부(첫 병종은 병종 id). 인물 사전에 없는 클라프카는 `name`.
  - 루트판에 더한 칸: `cards`(인물 탭 카드 순서), 사본의 `order`(정렬 열쇠)·`cardSlug`(리네 카드 id `person-<루트>-rine` 보존 3건)·`description`(옛 character-copy routeReasons 18건).
  - `lib/canon/templates/team.ts`(루트 편성 카드·머리·백마술 강조 틀), `lib/canon/legacy-team.ts`(정본 → 옛 파일 모양), `views.ts` `routeRosterView(route, part)`·`teamView()`·`fusionBase()`, `scripts/canon-team-check.mjs`, `scripts/lib/migration-allow.mjs`(허용 목록 대조를 한 곳으로), `scripts/lib/route-teams-legacy.mjs`(옛 HTML 뜯기, 비교 전용), 한 번 쓴 이전 스크립트 `scripts/archive/make-team-20261204.mjs`.
- 화면: `lib/team.ts`의 HTML 뜯기(`routeUnit`·`routePart`·`routeIntro`)를 지웠다. 팀 화면은 `teamView`(정본) 결과만 받고 `lib/team.ts`는 시험 조건·yuphastemple 정보만 붙인다. 브라우저에 넘기던 `routeTeams` HTML 트리와 `whiteHighlightHtml`을 빼서 팀 화면 HTML이 3.57MB → 3.04MB. `lib/character-summary.ts`(character-copy.json을 브라우저 묶음에 넣던 것)를 지우고 설명은 서버가 단위에 넣는다(`description`). 정적 묶음에 정본 글이 없음을 확인했다.
- 인물 카드: 카드 목록·순서(옛 `presentation.json` parity.people), 영입 조건·배정·영입만 카드, 지양 명단, 인물 설명을 모두 정본에서 읽는다(인물 스냅숏 같음).
- 정한 것:
  - 부별 편성 이유(손 글 칸 17개)는 한 벌로 합치지 않는다. 부마다 뜻이 다르다(예: 릴리안 1·2부 "초기 활·보병 전력" ↔ 사본 이유 "최종 기마 궁수 역할 계승"). 팀 카드는 그 부의 편성 이유 → 사본 이유 → 명단 이유 순으로 읽는다(카이 전차병은 전차병 팀 글 먼저).
  - 융합 기준판은 team.json에 다시 적지 않는다. 루트판 사본의 `base`가 한 곳이고, canon-check가 같은 인물의 사본이 모두 같은 기준판을 가리키고 그 루트에 사본이 있는지 본다(계획 표와 다른 점, P07).
  - 백마술 강조: 처음에는 화면 값(옛 표시 자료 트리)을 옮겼으나, Fable 검토 42 M1에 따라 11-25 사실 검사(`docs/fact-audit-2026-11-25.md` 45~46줄, 한국어 도감·yuphastemple 두 곳 확인)를 반영해 세오도라 백마술 A를 배리어로, 오르헬을 엔젤 D·스타라이트 E로 고쳤다(커밋 2699ff3이 `team-white-highlights.json`만 고치고 화면 자료는 남아 있던 것, P09 충족). 팀 단위가 아닌 보나파르트는 그 파일에서 옮겼다.
  - 루트 편성 카드의 손 글은 옛 카드처럼 띄어쓰기를 맞춘다(한글 바로 뒤 숫자·쉼표 뒤 한글 앞 한 칸, `spaced`). 문장이 셋 이상이면 문장마다 한 줄.
- 검사: `canon-team-check` — zod(TeamFile·RecruitsFile·루트판 카드 칸)·id·편성안/체험/손익 인물·백마술 물품·참조 글 1,284칸(참조 686·경로 밖 표시 9)·맨이름·낡은 참조(인물 글은 그 인물 경로 + 팀 최종 병종·덮어쓰기·경유, 영입 글은 그 루트 사본 경로)·융합 기준판·[U91] 팀 틀 80개·재생성 비교(display-parity team·teamWhite, react-content team, presentation teamWhite·parity.people·records['recruitment-gates'], final-roster, character-copy, recruit-all-plan assignments, recruit-only-cards, recruitment-gates, final25.json, 루트 편성 카드 8화면 = 옛 HTML 뜯기). 그림 경로 검사(U84)가 팀 초상화까지 본다.
- 읽는 곳을 바꾼 검사(`scripts/lib/canon-read.mjs`에 옛 파일 8개를 더함, assert는 그대로): `rules-check`(이미 canonRead, [U90] 팀 루트 편성은 옛 HTML 대신 `routeRosterView`를 보고 역할 글은 포함 대신 같음으로), `verify`·`verify-redesign`·`verify-character-copy`·`verify-character-data`·`verify-feature-parity`(팀 단위 검사는 정본, 옛 원본끼리 대조는 그대로), `team-fit-check`·`feature-browser-check`·`rules-browser-check`, `weekly-training-model`(지양 명단).
- 허용 목록 regen 3단계 12줄: 인물 목록 옛 표시 자료의 부별 역할(누조 수집, 화면이 읽지 않던 칸) 5 · final-roster 이스마르 백마술 보조 무기 1 · 디트리히 울턴드 카드 백마술 칸 2 · 카이 누조 카드 이유·목표 4. 스냅숏은 `team.route-parts.txt` 59줄(38항목)만 바뀜(같은 두 카드). 다른 화면 스냅숏(인물·서랍·팀 격자·인물 창·문서)은 같다.
- 관문: `fast` 127.4초(빌드 24.3 · 스냅숏 101.5 · verify 9.0 · canon-check 1.6). `check` 통과 1,226.9초(브라우저 12개 동시 4 1,072.5, 가장 긴 것 button-gap 1,072.5), 원본 해시 `786bae5a012bf453`.
- 미룬 것:
  - 팀 '백마술' 탭의 백마술 책(`teamSections.spells` 문서 트리)과 그 원자료 `team-white-spells.json`·`team-white-highlights.json`: 6단계(블록).
  - `recruit-all-plan.json`의 지원 규칙·중복 영입·추가 결정·수정 기록·비표준 합류·미확인·pairCoverage: 지원 쌍(`supports.json`) 단계. `roster-plan` collectOnly: 화면이 읽지 않음, 7단계에서 옛 파일과 함께 정리.
  - 옛 파일(`final-roster`·`recruit-*`·`recruitment-gates`·`character-copy`·display-parity team·teamWhite·routeTeams)과 `route-teams-legacy.mjs`: 7단계에서 지운다(그 전까지 canon-check가 정본과 비교).
  - `lib/final25.ts`는 브라우저 부품이 쓰므로 정본 대신 생성 파일 `content/derived/final25.json`을 그대로 읽는다(canon-check가 팀 단위 이름과 같은지 본다).

## 4단계 결과 (2026-12-04)

- 시작 전 정리: `migration-allow.json`의 `snapshot`·`snapshotAdded`를 비우고 `snapshotBase`를 3단계 배포 커밋 `4d55e9e`로 옮겼다. `content/canon/snapshot-added/`를 지웠다(`regen`은 7단계까지 둠).
- 사용자 결정(12-04): 카이 루트 1·2부 우선 전력(루트판 `part1Core`·`part2Core`)에서 누조를 뺐다. 카드는 "영입만 · 육성 없음" 그대로다. U42 줄에 적고 [U42] 검사를 더했다(우선 전력·인계 명단·인계 글·구매 계획 사용자에 누조 없음). 같은 결정으로 카이 인계 추가 칸·인계 글·롱 보우 사용자(재료 탭)에서도 누조를 뺐고, 카이 누조 사본의 숨은 칸(`usage`·`use`·`invest`)을 영입만 상태로 맞췄다. 롱 보우 목표(1자루)와 금액은 그대로다. 네 루트 누조 사본의 1부 `invest`도 "12장 영입 뒤"로 맞췄다(U22·U45, 화면에 안 나옴).
- 새로 만든 것:
  - `content/canon/training.json`: 주간 훈련 규칙과 손으로 정한 예외만(종류·기능 순서, 표를 내는 장 5~12, 피할 조, 규칙 문장 한 벌, 목적·주의 글, 세오도라 7~12장 마법병 목적 예외, 표 문구, 얼굴을 보이는 종류 `faces`, 계산 결과 잠금 `lock`). 짝·스승·대기 명단은 저장하지 않는다. 기능 사전의 `training` 칸은 지웠다(종류별 기능은 여기 한 곳).
  - `lib/canon/templates/training.ts`: 짝 고르기 계산(옛 `scripts/weekly-training-model.mjs`를 옮기고 그 파일은 지움)과 할 일 화면 훈련 표 틀. `lib/canon/legacy-training.ts`(정본 → 옛 `weekly-training.json`).
  - `content/canon/gold.json`: 옛 `chapter-gold.json`·`purchase-plan.json`을 한 벌로(글 속 이름은 참조, 사용 인물은 id). 장 목표(항목 합)·지출 뒤(목표 − 정해진 지출)·단가 × 수량·축복 묶음 합계는 `lib/canon/legacy-gold.ts`가 계산한다. `starts`는 계산과 다른 묶음이 있어 그대로 둔다.
  - 루트판 `roster.handoff`: 옛 `starter-handoffs.json`의 루트·장 칸(교대·추가 칸·던전/2부 명단, 인계 글, 막타 배분 글 `finish`·레다 2부 `warFinish`, 2부 인계 글, 장 출격 예산 체크 id 12개). 인계 주력(`core` = 명단 요약 앞머리 인물)·루트 이름·`after`(= `summaries['1']`)·장 정원·교대 글·장 첫 묶음은 계산한다.
  - `views.ts` `trainingPlan`·`trainingView`·`withTraining`·`goldView`, `readable.ts` `readableRecord`(`scripts/readability.mjs`가 가져다 씀), 검사 `scripts/canon-training-check.mjs`·`scripts/canon-gold-check.mjs`, 한 번 쓴 이전 스크립트 `scripts/archive/make-gold-20261204.mjs`·`make-handoff-20261204.mjs`.
- 화면: 할 일 1부 '이번 장 · 매주 훈련 조' 표 81곳과 그 묶음 얼굴 목록은 정본 계산으로 그린다(`lib/content.ts` `chaptersForRoute` → `withTraining`). 준비·재료 탭의 구매 계획·장별 골드와 옆 칸 '골드 목표'는 `goldView`를 읽는다. 3부 3구간 할 일 골드 블록에 빠져 있던 U78 줄(활 인물 보우 나이트 2단계 시험 8,000G)을 넣어 재료 탭과 맞췄다.
- 검사:
  - `canon-check`에 훈련·골드 단계를 더했다. 재생성 비교 = `weekly-training.json` 전부, 할 일 표시 자료의 훈련 표 81곳과 얼굴 목록, `chapter-gold.json`·`purchase-plan.json`(칸 순서까지), `presentation.json` records 두 개, `starter-handoffs.json` 루트·장 칸 전부.
  - 할 일 화면에 아직 저장 HTML로 남은 것도 정본과 대조한다: 골드 블록 55곳의 금액 = `gold.json` 계산, '막타 배분' 메모 = 인계 `finish`, playbook '교대·투자' = 명단 요약.
  - 훈련 계산 결과 전체의 sha256을 `training.json` `lock`에 두어, 옛 파일을 지운 뒤에도 짝이 조용히 바뀌지 않게 했다.
  - 골드 모양(금액 하나 또는 단가+수량, 0 이상 정수)·할 일 id(ID 기준 목록)·장 값·무기 열쇠·글 속 단가·수량 숫자, 인계 체크 id가 그 장 묶음에 있는지를 본다. assert는 약하게 하지 않았다.
- 관문: `fast` 124~152초(빌드 약 24 · 스냅숏 약 105 · verify 약 11 · canon-check 약 2). `check` 통과 1,135초(빌드 20.5 · 스냅숏 101.4 · verify 8.0 · canon-check 2.0 · 브라우저 12개 동시 4 1,001.2, 가장 긴 것 button-gap 1,001.2), 원본 해시 `6c0586171dfc72d6`. `ids-check` 통과(2,969개). Fable 검토 43(`docs/fable-review-43.md`).
- 허용 목록: regen 158줄(3단계까지 97 − 누조 카드 4 + 누조 우선 전력·루트 편성 카드 당김 53 + 누조 구매 사용자·인계·사본 12). snapshot 64항목(바뀐 줄 100): 팀 루트 편성 누조 카드 36 · 카이 1부 재료 탭 롱 보우 사용자 6 · 3부 3구간 할 일 골드 U78 줄 22. 4단계 계산(훈련·골드·인계) 자체로 바뀐 화면 글은 0줄.
- 계획 문서와 다른 점(P07): 훈련 표의 얼굴 그림 줄(`faces`)을 정본에 적었다(옛 표의 기록, 스냅숏 유지). 훈련 표가 나오는 자리는 아직 옛 표시 자료가 정한다. 할 일 화면의 골드 블록·인계 메모는 정본으로 그리지 않고 대조 검사만 한다.
- 남은 빚(7단계 전에 갚음):
  - 훈련 계산이 아직 글을 읽어 판단한다: 기한 "N장"(없으면 12장), 목표 충족('충족' 낱말), 중급·전차병 시험 조건 글 쪼개기, 역할('수집'·'선택')·등급('중급직')·병종('전차병') 이름 비교. 루트판에 기한·시험 기능을 구조화된 칸으로 두면 없앤다. 그 전까지 `lock`이 바뀜을 잡는다.
  - 시험 증서 값 300·500·3,000G가 검사 코드 상수다(물품 사전에 가격 칸이 생기면 옮긴다).
  - 1부 출격 주력(`handoffCore`, 옛 `starter-handoffs` core)은 저장하지 않고 명단 요약 `roster.summaries['1']` 글 맨 앞 인물 참조를 읽어 계산한다. 요약 글 모양이 바뀌면 계산이 달라질 수 있어 `canon-builds-check`가 "3명 이상·`part1Core` 안·교대/추가 칸과 겹치지 않음"으로 막는다. 근본 해결은 명단 요약을 틀로 만들거나 주력을 구조화된 칸으로 두는 것이다.
- 미룬 것:
  - 할 일 화면의 저장 HTML 골드 블록 55곳(`.chapter-gold`)과 인계 메모 109곳(`dl.chapter-memo`): 5단계에서 그 스테이지를 옮길 때 `gold`·`handoff` 블록으로 바꾼다. 그때 `faces`를 없애고 모든 줄에 얼굴을 보일지 사용자에게 묻는다(추천 표시, P04).
  - `starter-handoffs`의 지원 순서(`supportQueues`)는 `supports.json` 단계, 루트 전체 규칙(`rules`)·근거(`evidence`)는 7단계.
  - 옛 파일(`weekly-training`·`chapter-gold`·`purchase-plan`·`starter-handoffs`)은 7단계에서 지운다.

## 확인 못 한 것

- 관문 단계별 실제 시간
- `docs/design-spec.md` 본문 전체
- 인물 HTML 중 지금 화면이 실제로 그리는 범위

이 세 가지는 0단계와 2단계를 시작할 때 먼저 잰다.
