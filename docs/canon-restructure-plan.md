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
| 7. 정리 | 들어가기 전: [U94] 화면 검사의 단추 수 기준을 react-content.json 대신 장 파일 support[].targets 합으로 바꿈(Fable 검토 52-2 L1). 그림 수 기준(expected)을 정본 기준 고정 값으로 바꿈(옛 파일을 지우면 canon-read.mjs shifted의 비교 대상이 사라짐, Fable 검토 49-4 L2). 스냅숏 순서 비교와 장마다 옆 칸 '이 장의 인물' 스냅숏 추가(옆 칸은 첫 장만 담김, Fable 검토 49-3 L2. 허용 목록 snapshot은 줄 개수만 비교해 같은 줄의 순서 바뀜을 못 봄, Fable 검토 49 L5). 옛 파일·스크립트 삭제, 검사가 정본을 읽게, HANDOFF·AGENTS 갱신 | 전체 관문 | 1~2 |

- 단계마다 따로 배포할 수 있다. 중간 상태에서도 사이트는 온전하다.
- 화면 디자인은 바꾸지 않는다.

마지막에 지울 것(읽는 코드가 0이 된 뒤에만):
- 자료: `display-overrides.json`, `display-parity.json`, `content/derived/*`, 옛 `content/data/` 파일(phase-goals, training-priorities, unit-readiness, roster-selection, roster-plan, starter-handoffs, weekly-training, chapter-gold, playbook, class-details, people-display, recruit-only-cards, action-migration, army-actions — 5단계 스테이지 1에서 상급 증서 순서를 루트판 roster.armyExamQueue로 옮겨 이전 스크립트만 대조로 읽음, chapter-progression — 2부 점검 글은 장 파일), `cai-charioteer.json`, `character-copy.json`, `check-ids.json`
- 스크립트: `derive-checklist.mjs`, `checklist-source.mjs`, 대조용 verify 스크립트들
- 코드: `GameText`의 이름 추측과 `nameStops`
- `react-content.json`은 질문 1에서 정한다.
- 표시 대체를 없앨 때(장 파일 `displayTitle`·`plain`·`plainNotes`를 본문에 합칠 때) 대체 밑에 숨은 옛 제목·글이 다시 보이지 않게 한다. 예: `dietrich-war-plan` 6장 `sequential-dietrich-war06-preserve-20261108`의 숨은 제목 "…첫 보관 뒤 장착 자료 확인"은 [U74]와 어긋난다(Fable 검토 46 L5).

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

## 사용자 결정 (2026-12-05)

"5단계 작업 계획 · 사용자에게 물을 것"의 네 질문에 답을 받았다.

1. **할 일 손 글도 명사형**(질문 1, 추천과 다름): 1부 스테이지(6~9번)를 옮길 때 손 글도 U91 명사형으로 바꾼다(뜻·숫자 그대로, 바뀐 줄은 허용 목록에 [U91]로). 이미 옮긴 2부·3부 장 파일의 손 글도 같은 뜻으로 5단계 안에서 따로 한 번 바꾼다(진행 담당 결정: 화면끼리 섞이지 않게). 루트판 손 글·`hand-text.ts`는 6단계까지 예외로 둔다(진행 담당 결정: 질문 범위가 할 일 화면). U91 줄을 고쳤다.
2. **로레타 2부**(질문 3, 추천): 2부에서는 스나이퍼 자격만 따고 출격은 전차병. 할 일 두 줄(`loretta-war-cai--20261106-sniper`·`-marksman`)과 루트판 카드 글을 그 뜻으로 고친다. U13 줄에 더했다.
   - 반영(12-05, Opus): `chapters/cai-war-plan.json` 할 일 2줄, `builds/cai.json` 로레타 카드 7줄(교체 이유·1부 경로 메모·1부/2부 스나이퍼 단계 글·`battle` sniper→charioteer, `optionalClasses`·`qualificationsOnly`의 sniper는 자격이라 유지), 옛 파일 사본 차이 regen 24건, 스냅숏 5개 파일 29+/25-줄 snapshot 21건. 문서 `content/notes/loretta-archer-build.md` 6번 줄을 같은 뜻으로 고치고 `content/derived/documents.json`의 그 문서 항목(sourceSha256·body)만 `deriveMarkdown`으로 다시 만들었다(verify-readability 통과, 화면 글 스냅숏 바뀜 없음). 검사: `verify-character-data.mjs` [U13] 로레타 단언(1·2부 실전 병종 전차병, 카드·2부 묶음 글에 전차병 아닌 병종 출격·실전·선택 글 금지). 같은 검사를 모두에게 넓히면 피터르·그자람·미카엘라(포레스트 나이트 "실전용 자격")·이오(바딩거 "선택")가 걸려 따로 묻는다.
3. **로레타 3부 묶음**(질문 4, 추천): `loretta-p3-archer`를 2구간 장의 융합 묶음·릴리안 보우 나이트 묶음 뒤로 옮긴다(ID 그대로). U40 줄에 더했다.
   - 반영(12-05, Opus): 장 파일만 옮기면 화면이 묶음 제목("3부 1구간 …")으로 장을 정해 1구간에 남았다(검사도 통과). 그래서 장 파일이 장을 정하게 바꿨다: `stageSource`가 블록마다 장 파일의 장(`chapter`)을 넘기고 `deriveChecklist`는 `block.chapter ?? chapterTitle(...)`(제목은 옛 스테이지만). `canon-chapters-check`에 화면 장·블록 순서 = 장 파일 검사와, 장 사이 옮김을 블록마다 `#chapterOf`(옛 장 → 새 장) 한 항목으로 적고 트리는 새 장 배치에 맞춘 옛 블록과 비교하는 규칙을 더했다. 코드만 바꾼 상태에서 fast 화면 바뀜 0을 확인한 뒤 `part3-plan.json`에서 `loretta-p3-archer`를 2구간 `team-p3-lilian-bow-knight-20261107` 뒤로 옮겼다(ID·글 그대로). 뒤이어 `verify.mjs` [U16] 제목 검사("3부 1구간 …" 묶음은 1구간)가 걸려(앞의 [U92] 실패에 가려 있었음) 제목을 "3부 2구간 융합 뒤 · {c:loretta} 명중 보강 궁수"로 고쳤다(허용 목록 [U40][U16]). 카드·팀·문서의 "3부 1구간 뒤 {class:bow-adept}"(시험이 열리는 때)와 묶음 제목 "3부 2구간 융합 뒤"(융합·응시를 실제로 하는 때, [U40])는 다른 일을 말해 둘 다 맞다(Fable 검토 49 L8, 고치지 않음). regen: `#groupOrder` 새 순서·`#chapterOf` 1·playbook 띄어쓰기 항목 14개 자리 번호만 바꿈. [U40] 단언은 `verify.mjs`(2구간, 융합·릴리안 묶음 뒤).
4. **훈련 표 얼굴**(질문 2): 모든 줄에 얼굴을 보인다. `training.json` `faces`를 없앤다. U92를 더했다.
   - 반영(12-05, Opus): `training.json` `faces`·zod 칸·`canon-training-check`의 faces 검사를 없애고 `templates/training.ts`가 모든 줄의 짝·대기 인물을 묶음 얼굴 목록(portraits)에 넣는다(기존 얼굴 줄 그대로, 새 모양 없음). 짝 계산은 그대로라 `lock`은 바뀌지 않았다. 훈련 묶음에 `people`을 적지 않는 zod 줄은 그대로(얼굴은 계산). 검사: `canon-training-check` [U92] 줄마다 짝·대기 인물 모두가 얼굴 목록에 있고 짝이 비지 않음(옛 코드로 돌리면 실패). regen 197(옛 checklist.json 얼굴 목록, 자리 번호 비교).

5. **피터르·그자람·미카엘라**(Fable 검토 47·49 M3, 12-05 답): 로레타와 같이 포레스트 나이트 등은 자격만, 2부 끝까지 출격은 전차병. U13 줄에 더했다.
   - 반영(12-05, Opus): `builds/cai.json` 세 사람 카드 15줄(교체 이유·1부 경로 메모·포레스트 나이트 단계 목적 ['자격']·이유, 2부 글 "실전은 보유 상급 활용" → "한혈마 성장·출격(보유 상급은 자격만)"), `content/notes/class-path-reasons-review.md` 1줄(documents.json 그 항목·`refresh-manifest.mjs`). 할 일 줄·골드 글은 이미 같은 뜻이라 그대로. 검사: `verify-character-data` [U13] 단계 구조 검사를 카이 루트 마법·회복 담당(charioteer.excluded: 티아라·울턴드·니나에)·알렉산드라·누조 밖 전원으로 넓힘(전차병 앞 경유 병종은 밖), 2부 글 "실전은 보유 상급", 세 사람 글의 전차병 아닌 출격 글 금지(8e0fa65 자료로 실패 확인). 이오의 바딩거 "선택"은 U13 밖.

순서: 결정 2~4를 한 배포로 먼저 낸다(할 일 하나마다 커밋) → 2부·3부 손 글 명사형 → 1부 스테이지 6~9.

## Fable 검토 49 반영 (2026-12-05, 커밋 전)

- M1: `canon-chapters-check` 장 사이 옮김 비교가 다른 바뀜을 숨기지 않게 두 검사를 더했다: 옛 화면 블록은 모두 새 화면에 있음, 장마다 옮긴 블록을 뺀 블록 순서 = 옛 순서(골드 블록 자리 바꿈·끝 빈 블록 지움으로 시험해 실패 확인).
- M2: `verify-character-data` [U13] 로레타 단계 구조 검사: 1·2부에서 전차병·합류 병종이 아닌 단계는 목적 ['자격']만, 이름에 실전·출격 없음(bb9b689 전 자료로 실패 확인).
- M4: 로레타 3부 {class:bow-knight} 단계 이유·카드 목표(카이판·세오도라판)의 사격의 달인을 조건부로("습득했으면 장착해 +15").
- L6: `loretta-archer-build.md` 6번 줄 "스나이퍼로 실제 출격해 마스터해야 사격의 달인 습득(2부 미습득)" · documents.json 그 항목·`refresh-manifest.mjs`.
- L7: `-marksman` 줄을 확인 행동으로("사격의 달인 미습득 확인(장착 칸에 넣지 않음) · …").
- L9: schema.ts의 지운 `faces` 설명 줄 삭제. L10: U91 날짜·검사 칸 보완. L5: 7단계 표에 스냅숏 순서 비교. L8: 결정 3 메모.
- L11(조사, 12-05 정정): 표 줄 이름은 화면에서 이미 얼굴 칩이다(SourceMarkup td → GameText `named-person`, 실제 사이트 theodora/1에서 보병 줄 4~5개·전투병 줄 2~3개 확인, 진행 담당). 처음 적은 "줄 안 얼굴 없음"은 틀렸다(옛 HTML 그림은 묶음 머리로 옮겨졌지만 이름 칩이 따로 얼굴을 그린다). [U92] 뒤 바뀐 것은 묶음 머리 얼굴 줄(design-spec 184)이 모든 줄의 짝·대기 인물을 보이는 것뿐. [U92] 검사에 줄마다 짝·대기 이름이 인물 사전에 있음(얼굴 칩이 됨)을 더했다. 오른쪽 '이 장의 인물'(context-rail, 묶음 얼굴에서 뽑음)은 세오도라 1부 5·6장에 라이선더가 더해지고(U92), 3부 1구간에서 로레타·우술라·그자람이 빠졌다(U40 옮김). 스냅숏은 첫 장(시작 전)의 오른쪽 칸만 담아 이 바뀜은 스냅숏에 없다.

## 사용자 결정 (2026-12-07)

"사용자에게 물을 것" 5·6과 후보 7에 답을 받았다.

5. **1~3장 골드**(추천과 다름): 네 루트 1부 1~3장 골드 칸을 3부와 같은 표 꼴로 그린다("지출 전 권장 최소 0G"·빈 표·안내, gold.json에서. 증서 안내는 준비 화면에 한 번(3부와 같음)). 카이 1부는 바로 고치고, 레다·세오도라·디트리히 1부는 그 스테이지를 옮길 때 적용한다. 안내 글은 gold.json 글을 쓰며 명사형은 6단계(gold.json 손 글)에서 맞춘다.
6. **5장 예시 줄**(추천과 다름): 레다·카이 1부 5장 골드 칸의 예시 줄("…지급했다면 …부터 유지")을 지운다. 카이는 바로, 레다는 스테이지 7에서.
7. **지원 집중 얼굴**(추천): 지원 집중 줄 대상 인물을 모두 얼굴 단추로 그린다(장 파일 `bare` 없앰). 카이는 바로, 세오도라·레다는 그 스테이지에서.

반영(12-07, Opus, 커밋 전). 시작 전 허용 목록 `snapshot`은 비어 있었다(`snapshotBase` b10a813). 규칙 U93·U94를 더했다.
- 5 [U93] 1~3장 골드: `cai-plan.json` `gold-cai-01~03`을 `{type:'gold', chapter}`만 남기고 임시 손 글 `hand`를 지웠다. 그리는 쪽은 3부와 같은 `chapterGoldHtml` 한 갈래(새 갈래 없음, `gold.json` 자료·표식 바꿈 없음). `hand` 갈래(그리기·zod·canon-chapters-check의 hand 대조)를 지웠다. 화면: "지출 전 권장 최소 0G"·빈 표 머리(용도·금액·조건)·gold.json 안내 두 문단("~한다" 꼴, 명사형은 6단계). 증서 안내는 준비 화면에 한 번(3부와 같음, `screen.notice`는 할 일 화면이 그리지 않는 공유 안내). 목표 0G 장은 유지 줄("이 금액은 적립금·여유금으로 유지합니다.")을 그리지 않는다(Fable 검토 52 M4 진행 담당 결정, `chapterGoldHtml` `target === 0`; 3부 6장 목표는 모두 0G가 아니라 3부 화면 그대로). gold.json 글은 장 파일 손 글이 아니라 [U91] 손 글 검사(`handTexts`) 밖이다(따로 범위 고칠 것 없음).
- 6 [U93] 5장 예시 줄: `gold-cai-05`의 `example`과 그 갈래(그리기·zod)를 지웠다. 레다 1부 5장 예시 줄은 스테이지 7에서 지운다(옮길 때 이전 스크립트가 `example`을 더는 내지 않음). 화면: 표 아래 예시 표(미카엘라 영입용 3,000G · "만 지급했다면 9,000G부터 유지")와 미카엘라 칩 그림 1개가 없어짐.
- 7 [U94] 지원 집중 얼굴: `cai-05` 지원 집중 줄의 `bare`와 그 칸(그리기·zod `SupportRow`)을 지웠다(`막타 배분`의 `bare` 목록은 다른 칸이라 그대로). 할 일 트리는 인물 그림을 묶음 얼굴 줄로 모으고, 대상 단추 이름은 이름 칩(`GameText` named-person)이 얼굴을 그리는데 같은 묶음에 이미 얼굴이 있으면 "같은 얼굴은 한 번" 규칙으로 얼굴을 뺐다. 그래서 `bare`만 지워서는 이름만 보였다(Fable 검토 52 H1, 처음 적은 P07 메모 "지금 화면 트리에는 지원 대상 칸 안 그림이 없다·화면 바뀜 없음"은 틀렸다). 공유 부품 `components/source-markup.tsx`가 지원 대상 칸(자식이 모두 `a[href=#person-] > span`인 div, 옛 `div.support-targets`)의 단추는 이 규칙에서 빼고 늘 얼굴 칩을 그린다(기존 모양, design-spec "이름에는 초상화"). 단추에 `data-support-target`을 단다. 이 부품은 옮기지 않은 스테이지도 그려 결정 7의 범위(모든 루트)대로 세오도라 1부 알렉산드라·레다 1부 알렉산드라·하르빈·디트리히 1부 이오·카이 1부 알렉산드라·이오 6단추에 얼굴이 새로 보인다(화면 글 같음, 그림 줄만 +). 뒤 글의 같은 이름은 전처럼 얼굴 없이.
- 이전 스크립트 `scripts/archive/make-chapters-20261204.mjs`: 1부 골드는 장 번호만, 지원 대상 `bare`를 내지 않게 고쳤다. 다음 1부 스테이지 `--dry-run`에서 그 블록은 옛 트리와 달라 `--allow`로 쓴다.
- 검사: `canon-chapters-check` [U93] 옮긴 1부 스테이지의 골드 블록 칸은 `type`·`chapter`만, 1~3장 골드 블록이 있음 · [U94] 옮긴 스테이지 지원 집중 줄에 `bare` 없음(zod보다 먼저 봐 규칙 번호로 실패). 화면 검사 `scripts/render-text.mjs` [U94](fast·check가 부름): 루트×부 9개 정적 할 일 화면의 대상 단추(`data-support-target`)마다 얼굴 그림이 정확히 하나, 단추 수 = 옛 HTML 지원 대상 링크 수(50). 고치기 전 부품(얼굴 빼기 규칙 그대로)으로 빌드하면 위 6단추 "얼굴 0개"로 실패함을 확인했다. HEAD `cai-plan.json`으로 돌려 [U93](gold-cai-01)·bare만 남기면 [U94](cai-05)·example만 남기면 [U93](gold-cai-05)·2장 골드 블록을 빼면 [U93] 실패, 둘 다 지운 파일은 통과를 확인했다.
- 허용 목록(검토 52 반영 뒤): `regen` [U93] 1~3장 36·5장 예시 12, 옛 hand·example 손 글 [U91] 항목 −10, 합 2,513. `snapshot` 32항목(53줄): `cai-1.tasks.txt` 1~3장 표 꼴·5장 예시 줄·머리 수 [U93], 얼굴 그림 줄·그림 수 [U94](카이·세오도라·레다·디트리히 1부 할 일 화면). `task-labels.txt` 바뀜 없음. ID 바뀜 없음. 도구: `scripts/archive/u93-u94-allow-20261207.mjs regen|snapshot`.
- 6단계 gold.json 손 글 할 일(검토 52 L8): 1부 1~3장 안내 "4장 자유행동부터 다음 표의 적립을 준비한다."는 빈 표 바로 아래에서 '다음 표'가 이 장 표로 읽혀 헷갈린다. 명사형으로 바꿀 때 "4장 골드 표부터 적립 준비" 꼴로 고친다(뜻 그대로, 네 루트 1~3장 공통 글).

## 사용자 결정 (2026-12-07 늦게)

- **진행 방식:** 묶음·단계마다 Fable 검토·배포를 하지 않는다. 할 일마다 fast·커밋, 남은 일(5단계 `dietrich-plan`, 6·7단계, 1.2 업데이트)을 모두 끝낸 뒤 check → Fable 검토 1회 → 한 번에 고침 → 직접 확인 기록 → 배포. 재검토는 높음 지적이 있을 때만(AGENTS.md P11·P12 대체).
- **1.2 업데이트·안나·신 영입(맨 뒤):** 1.2 업데이트 내용을 원본 공략으로 확인되는 것만 반영(P09). 안나와 신들은 모든 루트에서 반드시 영입(최종 25인 아님 가능). U95 규칙 줄과 검사는 그 작업에서 더한다. 실행 전 이 문서에 세부 계획을 적는다.

## 사용자 결정 (2026-12-07, 질문 8·9)

"사용자에게 물을 것" 8·9에 답을 받았다(둘 다 추천과 다름).

8. **세오도라 1부 중급 마감**: 할 일 화면이 맞다. 로레타·시로코는 8장 종료 전, 단테·리네는 9장 종료 전. 할 일 화면은 그대로 두고, 인물 카드의 마감 글을 고친다.
9. **대상 없는 지원 집중 줄**: 지운다. 세오도라 1부 9장(theo-08)·11장(theo-10) 묶음의 '지원 집중' 칸이 사라진다.

반영(12-07, Opus):
- 8: 루트판 `content/canon/builds/theodora.json` 1부 `middleBy`를 로레타·시로코 "8장 종료 전", 단테·리네 "9장 종료 전"으로 고쳤다(전: "1부 종료 전·2부 평준화 전"). 인물 카드 '준비 마감' 줄이 바뀐다. 다른 루트·인물, 같은 카드의 기능 목표 `when`("1부 종료 전", 검 B 시점)과 `pathNotes`는 그대로. 주간 훈련 계산이 `middleBy`의 장 번호를 기한으로 읽어(`templates/training.ts` `midBy`) 세오도라 10~12장 마법병 줄이 "리네+세오도라 / 대기 보나파르트·단테·소피아" → "세오도라+소피아(스승 소피아) / 대기 보나파르트·단테·리네"로 바뀌었다(리네가 9장 뒤 중급 병종으로 셈). `training.json` `lock`을 새 값으로 고쳤다. 할 일 네 줄(손 글)은 그대로이며, 이제 루트판 마감 장과 같아 `ready` 틀로 바꿀 수 있지만 이번에는 바꾸지 않았다.
- 9: `content/canon/chapters/theodora-plan.json` 두 인계 메모의 `support`(대상 `[]`, 글 "이미 영입한 단테·리네·시로코·로레타는 제외")를 지웠다(`finish`는 남음). [U94] 지원 대상 합 50은 그대로(빈 대상). 체크 ID 바뀜 없음. 그 예외만 위해 있던 `canon-chapters-check` `EXCLUDED_ONLY`를 지웠다(빈 대상 줄에 인물 참조 금지 검사가 예외 없이 봄). 할 일 그림 기준 `scripts/lib/image-counts.mjs` 세오도라 1부 초상화 522 → 514(지운 두 줄의 얼굴 4개씩). `canon-chapters-check` 화면 자료 최소 수 '지원 집중' 24 → 22.
- 허용 목록(`snapshotBase` ab874f9 그대로): `snapshot` 3,000 → 3,019, 새 이유 항목 21(이유 "사용자 결정 12-07 질문 8·9: …", `theodora-1.sheets.txt` 마감 글 2·`theodora-1.tasks.txt` 지원 집중 줄·얼굴 그림·인물 단추·머리 수). 그중 머리 수 두 항목(`## 글`·`## 그림`)은 같은 줄의 기존 항목을 대신해 기존 이유 뒤에 "함께: …"를 붙였다. 훈련 줄의 리네↔소피아 자리 바꿈은 줄 수가 같아 `snapshot`이 아니라 `snapshotOrder`(`theodora-1.tasks.txt`)에 적었다. 도구 `scripts/archive/stage6-allow-20261207.mjs snapshot`이 만든 자리 바꿈 짝 7개는 실제 수 바뀜이 없어 지웠다.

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

## 5단계 작업 계획 (2026-12-04, 작성 세션 Opus)

### 잰 것 (지금 코드, 2026-12-04 95019fb)

- 할 일 화면이 그리는 글은 `react-content.json` HTML을 `checklist-source.mjs`(`safeTree`)와 `readability.mjs`(`readableTree`)로 바꾼 트리다(`content/derived/checklist.json`, 게이트 밖에서 만든 커밋 파일). `components/tasks.tsx`가 그 트리를 `SourceMarkup` → `GameText`로 그린다.
- `playbook.json` 글(`actions[].text`)은 체크 칸 `aria-label`, '다음 할 일', 첫 화면 수에만 쓴다. 트리 글과 다른 줄은 197개: 병종 등급 작은 글(`small` "중급직" 등)만 다름 182 · 표시 대체 9 · 실제로 다름 6.
- 묶음 748개·할 일 1,966개(은퇴 묶음 26·은퇴 할 일 124 별도). 스테이지별:

| 스테이지 | 묶음 | 할 일 | HTML 블록(묶음 밖) | 골드 | 인계 메모 dl | 표 | 대체(할 일·제목·주의) |
|---|---|---|---|---|---|---|---|
| theodora-plan | 153 | 443 | 180(27) | 12 | 25 | 40 | 18·4·1 |
| leda-plan | 152 | 364 | 179(27) | 12 | 27 | 48 | 15·2·0 |
| dietrich-plan | 175 | 440 | 202(27) | 12 | 27 | 44 | 17·2·0 |
| cai-plan | 141 | 336 | 168(27) | 12 | 25 | 48 | 13·1·0 |
| theodora-war-plan | 14 | 32 | 17(3) | 0 | 0 | 0 | 8·0·0 |
| leda-war-plan | 18 | 43 | 24(6) | 1 | 6 | 2 | 7·0·0 |
| dietrich-war-plan | 13 | 32 | 16(3) | 0 | 0 | 0 | 7·3·0 |
| cai-war-plan | 14 | 36 | 17(3) | 0 | 0 | 0 | 6·0·0 |
| part3-plan | 68 | 240 | 82(14) | 6 | 0 | 36 | 9·2·1 |

- 묶음 안 주의 글 종류(전체): 주의 목록 `ul.chapter-cautions` 474 · 인물 얼굴 줄 `div.task-people` 336 · 그림 `div.group-figures` 190(+`figure.step-visual` 16) · 문서 단추 `button.training-source` 184 · 인계 메모 `dl.chapter-memo` 110 · 훈련 표 81 · 무기 입수 표 `table.buying-table` 39 · 구매 링크 5 · 스포일러 단추 1. 지도 단추는 묶음 머리 `group-tools` 안에 있다.
- 묶음 밖 블록: 장별 골드 55 · '전직 준비 점검' 55(HTML 28가지, 옛 `chapter-progression.json`에서 만든 것) · 시작 요약(`carry-summary`) 8 · 골드 규칙 문장 2가지 · 빈 블록. 장 사건 그림 29.
- 인계 메모 110개 = '막타 배분' 줄 109(`roster.handoff.finish`·`warFinish`와 같음, canon-builds-check가 대조) + '지원 집중' 줄 24. '지원 집중'은 `starter-handoffs.json` `supportQueues`에서 왔고 아직 정본이 없다(supports.json 단계로 미룸).
- 글 속 표식 꼴(트리 기준): 인물은 맨글 약 5,000 · 인물 링크(얼굴+이름 단추) 1,122(인계 메모 800, 묶음 얼굴 줄 `task-people` 318, 할 일 4). 병종은 칩(그림+문서 단추+등급) 298 · 맨글 41. 기능은 칩(그림+이름+등급) 1,759 · 맨글 8, 칩 중 줄인 이름("검 A") 30. 물품 굵은 글 325. 값 span: 날짜 847 · Lv 477 · 금액 562 · 명성 449 · 지원 165 · 신 봉사 수("크레르 3" 등) 750.
- 되풀이 묶음(같은 꼴 줄이 루트×장으로 반복): 주간 봉사·훈련 `service-*` 84묶음 295줄(줄 꼴 8) · 레벨 설정 `xp-review-*` 48묶음 48줄(꼴 4, 39줄이 한 꼴) · 시험 직전 던전 `sequential-dungeon-*` 36묶음 72줄(꼴 2) · 공휴일 `holiday-*` 30묶음 60줄(꼴 2) · 달력 `calendar-*` 29묶음(28줄이 한 꼴) · 관전 `watch-*` 25묶음 50줄(꼴 24, 23줄이 두 꼴) · 군행동 `army-*` 24묶음 48줄(꼴 10, 24줄이 세 꼴, 2부 네 스테이지) · 준비도 `ready-*` 145묶음 146줄(꼴 52, 61줄이 두 꼴). 장 본 묶음(`theo-01` 등) 59묶음 329줄은 꼴 300으로 손 글이다.
- 표시 대체 `display-overrides.json`: 할 일 100 · 묶음 제목 14 · 주의 2. 대체 줄은 트리를 버리고 글 전체를 `GameText`로 그린다(`tasks.tsx`가 이 파일을 브라우저에서 직접 읽음).
- `playbook.json` 묶음 칸 19개(`curated`·`boonGuide`·`xpReview`·`schedule`·`prerequisites` 등)와 할 일 칸 `legacyParent` 57·`scheduledDate` 101·`explanations` 1은 화면·검사 어디에서도 읽지 않는다. 묶음 메모(`notes`) 904개 중 876개는 트리에도 보이고 28개만 안 보인다.
- 할 일 트리·playbook·표시 대체를 직접 읽는 검사 14개: `rules-check`·`verify`·`verify-readability`·`verify-redesign`·`verify-feature-parity`·`verify-image-parity`·`verify-design-assets`·`yuphas-links-check`·`browser-check`·`header-browser-check`·`design-lead-browser-check`·`ids-check`·`canon-builds-check`·`canon-training-check`(+`canon-gold-check`는 react-content HTML).
- `content/action-links.json`(2,779개)은 한 번 쓴 `transfer.mjs`가 HTML의 id로 만든 파일이다.
- `checklist-display-names.json`은 일회용 `scripts/yuphas/match.mjs`만 읽는다(1단계에서 5단계로 미룬 결정: 정본에 넣지 않고 7단계에 지움).

### 방향 — 같은 트리를 만든다

- 화면 부품은 바꾸지 않는다. 새 경로가 지금과 **같은 모양의 자료**(`Chapter[]`·`Group[]`, 트리 포함)를 만들고 `Tasks`가 그대로 그린다. 4단계 훈련 표(`withTraining`이 트리를 갈아 끼움)와 같은 방식이다.
- 그래서 디자인이 바뀌지 않고, "옛 트리 = 새 트리"를 노드 단위로 바로 비교할 수 있다(스냅숏보다 빠르고 정확).
- 계획 3절의 `RichText`·`ActionLine`·`NoteBlocks`는 5단계에서 만들지 않는다. `GameText`의 이름 추측을 걷어 내면 그림이 붙는 자리가 바뀌므로, 옛 파일을 지우는 7단계에서 따로 정한다(P07 다른 점).

### 정본 모양 `content/canon/chapters/<stage>.json`

```json
{
  "stage": "leda-war-plan",
  "chapters": [
    { "title": "1장", "event": { "src": "assets/events/…", "alt": "…" },
      "blocks": [
        { "kind": "group", "id": "army-leda-1", "title": "{c:leda} 2부 1장 · …", "people": ["leda", "mu"],
          "actions": [ { "id": "army-leda-1--1", "cat": "준비", "text": "…", "inheritLegacy": false } ],
          "notes": [ { "type": "caution", "items": ["…"] } ] },
        { "kind": "group", "id": "xp-review-cai-3", "gen": "xp-review", "args": { "chapter": 3, "level": 20 },
          "actions": [ { "id": "xp-review-cai-3--abc", "line": "off", "inheritLegacy": true },
                       { "id": "xp-review-cai-3--def", "cat": "확인", "text": "틀에 안 맞는 손 글 줄", "inheritLegacy": false } ] },
        { "kind": "block", "id": "gold-war", "title": "2부 · 네 루트 공통 골드", "notes": [ { "type": "gold", "war": true } ] }
      ] }
  ]
}
```

- 장·블록·할 일 순서는 파일 순서 그대로다. 장 제목을 글에서 찾는 정규식(`chapterTitle`)은 새 경로에서 쓰지 않는다.
- 할 일 `id`·`inheritLegacy`는 지금 값을 그대로 복사한다. 틀 묶음은 줄마다 `{"id", "line"}`을 적는다. `line`은 틀이 줄마다 내는 고정 이름표(예: `enter`·`off`)다. 검사는 틀이 낸 이름표 집합과 적힌 이름표 집합이 같은지 본다(줄 순서에 id를 묶지 않음, Fable 계획 검토 1).
- 섞인 묶음을 허용한다: 틀에 맞지 않는 줄은 같은 묶음 안에 `{"id", "cat", "text"}`로 적는다. 그리는 순서는 `actions[]` 순서다.
- 표시 대체는 본문에 합친다: 대체 글이 그 줄의 `text`가 되고 `"plain": true`(묶음 제목은 `"plainTitle": true`, 주의는 `"plainNotes": true`)로 지금처럼 글 전체를 `GameText`로 그린다.
- 옮기는 칸은 **실제로 읽는 칸만**이다(Fable 계획 검토 13): 묶음 `id`·`stage`(context-rail이 읽음)·`title`·할 일 `id`·`category`·`text`·`inheritLegacy`·묶음 메모 `notes`(`category`·`text`, 검사가 읽음). 묶음 `people`(모두 빈 배열)·`figures`·`spoiler`·`referenceLinks`는 타입에만 있고 아무도 읽지 않는다. 이것과 playbook 칸 19개·`legacyParent`·`scheduledDate`·`explanations`는 옮기지 않는다(7단계에 옛 파일과 함께 사라짐). 은퇴 묶음·할 일은 7단계까지 `playbook.json`에 둔다.
- 묶음 메모(playbook `notes`, `category`+`text`)는 보이는 블록에서 만든다. 블록 종류 ↔ `category` 표를 `lib/canon/legacy-chapters.ts`에 한 벌 두고, 장 파일 블록에 `category`를 적는다(옛 메모와 다른 블록만). 화면에 안 보이던 메모 28개는 블록으로 만들지 않고 `regen`에 하나씩 이유("화면에 안 보이던 메모")와 적는다(Fable 계획 검토 8).
- 옮긴 스테이지는 장 파일만 고친다. 옛 세 파일(`playbook.json`·`content/derived/checklist.json`·`display-overrides.json`)의 그 스테이지 사본은 7단계까지 남지만 고치지 않는다(Fable 계획 검토 10, HANDOFF에도 적음).
- 스테이지 등록: `lib/canon/load.ts`의 `CHAPTER_STAGES`(옮긴 스테이지 목록)와 `schema.ts` 목록이 같아야 한다(canon-check 비교). 목록에 없는 스테이지는 옛 경로 그대로.

### 참조 글 더하기 (`lib/canon/refs.ts`)

- 값 `{date:4/6}`(트리의 날짜 span). 신 봉사 수는 봉사 틀이 만들고, 손 글에 나오면 맨글로 둔다(스냅숏이 같으면).
- 꼴 표식 `|`: 트리 안 기본 꼴은 인물=맨글, 병종=칩(등급 작은 글은 `classes.json` 등급), 기능=칩, 물품=굵은 글, 값=span이다. 옛 트리가 기본과 다를 때만 `{c:mu|link}`(얼굴+이름 단추), `{class:rogue|plain}`, `{skill:sword:A|short}`("검 A"), `{item:x|plain}`를 적는다. 바꾸는 사람(이전 스크립트)이 가장 적은 표식을 고른다. 꼴을 하나로 맞출지는 7단계에서 묻는다.
- `plain`인 줄의 참조는 모두 맨글로 푼다(지금 대체 줄과 같음).
- 맨글(`plainText`)은 지금 playbook 글과 같다: 병종 등급 작은 글은 넣지 않는다.

### 블록 종류

| 블록 | 모양 | 그리는 것(지금 HTML 꼴) |
|---|---|---|
| `caution` | `items[]` 참조 글 | `ul.chapter-cautions` |
| `list`·`para` | `items[]`·`text`, `ordered` | 일반 목록·문단 |
| `table` | `head[]`, `rows[][]` 참조 글 | 일반 표(골드·훈련 밖) |
| `image` | `src`·`alt`·`caption`·`source`(출처 주소) | `figure.step-visual`(여러 장이면 `group-figures`로 묶음) |
| `map` | `href` | 묶음 머리의 '지도 열기'(화면은 U65 규칙으로 yuphastemple 주소를 고름, 그대로) |
| `doc` | `url`·`label` | 문서 단추 `button.training-source` |
| `gold` | `route`+`chapter` 또는 `war:true` | `gold.json` 계산(`templates/gold.ts`) |
| `training` | (없음) | 1부 훈련 표(`trainingView`, 얼굴 줄도 지금처럼 `training.json` `faces`) |
| `handoff` | `route`, `war`, `support[]` | 인계 메모 dl: '막타 배분' = `roster.handoff.finish`/`warFinish`(인물은 링크 꼴), '지원 집중' = `support[]` 참조 글(정본 자리가 생기는 지원 단계에서 옮김) |
| `progression` | `chapter`(+틀 인자) | '전직 준비 점검'. 틀 조건문이 3개를 넘으면 `para`·`table`로 두되, 병종·시험 글은 `{exam:}`·`{build:}` 계산 참조로 적어 낡은 참조 검사가 닿게 한다(Fable 계획 검토 14) |
| `carry` | `route`, `part` | 시작 요약. `roster.handoff`에서 만든 트리가 옛 트리와 같을 때만, 아니면 `list`·`para` |
| `tree` | `kind`(정해진 값만: `acquisition`·`purchase-links`·`spoiler`), `nodes`(글 조각은 참조 글) | 드문 모양만: 무기 입수 표 39·구매 링크 5·스포일러 1. 수를 세어 결과에 적고 6단계(재료)에서 줄인다 |

- 맞는 블록이 없으면 멈추고 묻는다. `tree`의 `kind`를 넓히거나 다른 블록에 억지로 넣지 않는다(Fable 계획 검토 12).

- 계획의 `exam` 블록은 할 일 화면에 쓸 곳이 없다(시험 조건 글은 할 일 줄 안의 병종 칩뿐). 6단계로 넘긴다.
- 묶음 얼굴(`portraits`)과 얼굴 줄(`task-people`, 이름은 링크 꼴)은 묶음의 `people`에서 만든다. 훈련 묶음은 지금처럼 `trainingView`가 얼굴을 정한다.
- `faces` 질문(보류): 훈련 얼굴은 `lib/canon/templates/training.ts`의 `faces` 조건 한 곳에서만 정하므로, 사용자가 정하면 그 한 줄만 바꾼다. 장 파일에는 훈련 얼굴을 적지 않는다(zod가 `training` 블록의 다른 칸과 훈련 묶음의 `people`을 막음).
- 공유 안내('증서 수량은 준비 슬롯', 할 일 화면에서는 그리지 않음)는 장 파일에 적지 않는다. 트리 비교에서 `data-shared-notice` 노드는 뺀다.

### 틀 (`lib/canon/templates/tasks.ts`, 묶음 하나에 함수 하나)

| 틀 | 덮는 묶음 | 줄(이름표) | 주의 글 |
|---|---|---|---|
| `service` | 주간 봉사·훈련 84묶음 | 295줄 중 꼴 8개(조건문 3개 안이면 전부, 아니면 많은 꼴만), 이름표 `training`·`temple` | 안 냄(손 글 블록) |
| `xp-review` | 레벨 설정 48묶음 | 45줄(꼴 2) `off`, 나머지 3줄은 같은 묶음의 손 글 줄 | 안 냄 |
| `exam-dungeon` | 시험 직전 던전 36묶음 | 72줄 `check`·`dungeon` | 안 냄 |
| `holiday` | 공휴일 30묶음 | 60줄 `return`·`attend` | 안 냄 |
| `calendar` | 달력 28묶음 | 28줄 `open`(이야기 점프 1묶음은 손 글) | 안 냄 |
| `watch` | 관전 23묶음 | 많은 두 꼴만 `return`·`watch`, 나머지 손 글 줄 | 안 냄 |
| `army` | 군행동 24묶음(2부) | 많은 세 꼴 24줄 `plan`, 나머지 손 글 줄 | 안 냄 |
| `ready` | 준비도 61묶음 | 많은 두 꼴 `deadline`·`start`. 인자는 적어 두고, 루트판 계산 참조(`{build:…}`·`{exam:…}`)는 값이 같을 때만 | 안 냄 |

- 틀은 할 일 줄과 묶음 제목만 만든다. 주의 글은 틀 묶음에서도 손 글 블록(`notes`)으로 두고 바꾸지 않는다(질문 1이 열려 있는 동안 손 글은 그대로, Fable 계획 검토 4). 그래서 바뀜 어림에서 주의 223줄을 뺐다.
- 틀은 "틀 이름 + 인자 + 정본" → 트리 조각과 줄마다 이름표를 낸다(이름·값은 위 참조 꼴로). 화면·검사·이전 스크립트가 같은 함수를 쓴다.
- 틀 함수는 그 틀을 처음 쓰는 스테이지에서 만든다(군행동은 1번, 1부 틀은 6번). 결과는 옛 트리 대조로만 확인되기 때문이다. 기반에는 틀 등록부(이름 → 함수, 이름표 목록)만 둔다.
- 이전 스크립트는 묶음 하나를 틀로 만든 결과의 **뜻·숫자**가 옛 줄과 같을 때만 `gen`으로 적는다. 다르면 참조 글로 둔다.
- [U91]: 틀 문장은 두괄식 명사형으로 끝낸다. 그래서 틀로 옮긴 줄 중 "~한다"로 끝나던 줄은 표현이 바뀐다(결정 3, 허용 목록). 틀 결과는 `canon-builds-check`와 같은 방식(모든 갈래를 자리표시 값으로)으로 본다.
- 뜻·숫자 지키기(Fable 계획 검토 3): `canon-chapters-check`가 이유가 [U91]인 허용 목록 항목마다 전·후 줄의 참조 묶음(인물·병종·기능+등급·물품)과 숫자 묶음이 같은지 본다(순서 무관, 개수까지). 이전 스크립트는 "옛 꼴 → 새 꼴 · 줄 수" 표를 내고, Fable은 그 꼴 약 20개와 표본 줄을 본다.

### 공통 기반 (첫 스테이지 커밋 전에 따로 커밋)

1. `lib/canon/readable.ts`로 `readableTree`·`treeText`를 옮긴다(`scripts/readability.mjs`는 다시 내보내기만). 서버의 새 경로가 derive와 같은 변환을 쓰게 한다.
2. `lib/canon/schema.ts` `ChapterFile`(zod)·`CHAPTER_STAGES`, `load.ts`가 장 파일을 읽음.
3. `lib/canon/tree.ts`: 참조 글 → 트리(꼴 표식 포함), 블록 → 트리(`safeTree` 단계 모양). 그 뒤 `readableTree(disclose)`를 derive와 똑같이 건다.
4. `lib/canon/templates/tasks.ts`(틀 등록부와 이름표, 틀 함수는 그 틀을 처음 쓰는 스테이지에서), `templates/gold.ts`(할 일 골드 블록 트리), 인계 메모 트리(`tasks.ts`). 골드·인계 트리는 지금 저장 HTML 55곳·110곳과 같은지 기반 단계에서 바로 검사한다.
5. `lib/canon/views.ts` `chapterView(stage)` → `{ chapters, groups }`(지금 `chaptersForRoute`·`groupsFor`와 같은 모양, 1부는 `withTraining`까지).
6. `lib/content.ts`: `CHAPTER_STAGES`에 있으면 `chapterView`, 없으면 옛 경로.
7. `components/tasks.tsx`: `display-overrides.json` 직접 읽기를 빼고 `a.plain`·`g.plainTitle`·`b.plainNotes` 칸을 읽는다(옛 경로는 `groupsFor`가 대체 파일에서 그 칸을 채움). 화면 변화 0, 브라우저 묶음에서 대체 파일이 빠진다.
8. `lib/canon/legacy-chapters.ts`: 장 파일 → 옛 모양(playbook 묶음, 할 일 트리, 표시 대체, action-links). `scripts/lib/canon-read.mjs` OWNED에 `content/data/playbook.json`·`content/derived/checklist.json`(옮긴 스테이지만, 그림 수 `raw`·`expected`는 옛 파일 값 유지)·`content/display-overrides.json`(옮긴 스테이지 열쇠 뺌)을 더한다.
9. 위 검사 14개를 `canonRead`로 옮긴다. assert는 지우거나 약하게 하지 않고 `[Uxx]` 표식을 그대로 둔다(rules-check [U16]·[U22]·[U39]·[U65]·[U86]·[U90] 등, verify [U16]·[U21]·[U23]·[U31]·[U41], header-browser-check [U24]·[U43], yuphas-links-check [U65], verify-redesign [U78]). `ids-check`의 `currentIds`도 옮긴 스테이지는 장 파일에서 id·부모·`inheritLegacy`를 읽는다.
10. 한 번 쓰는 이전 스크립트 `scripts/archive/make-chapters-20261204.mjs <stage>`: react-content 블록·playbook·표시 대체 → 장 파일. 이름 찾기, 틀 맞추기, 꼴 표식 고르기, 결과 보고(틀 줄 수·`tree` 블록 수·표식 수·트리 같음). 장 파일을 손으로 고친 뒤에는 다시 돌리지 않는다(덮어씀).

- 기반만으로는 옮긴 스테이지가 0이라 새 경로가 화면에서 한 번도 돌지 않는다. 그래서 따로 배포하지 않고 첫 스테이지와 **한 배포·커밋 둘**(기반 / 스테이지)로 낸다. 다만 기반 커밋만으로 전체 `check`를 한 번 통과시키고 시간·해시를 결과에 적은 뒤 스테이지 커밋을 얹는다(Fable 계획 검토 9). 기반 커밋의 스냅숏은 바뀐 줄 0이다.
- 이전 스크립트는 `scripts/archive/`에 두므로 관문 해시 밖이다(한 번 쓰는 도구). 장 파일(`content/canon/chapters/`)과 새 검사(`scripts/canon-chapters-check.mjs`)는 관문 해시 안이다(`release.mjs` HASHED의 `content`·`scripts`, 기반 단계에서 확인).

### 새 검사 `scripts/canon-chapters-check.mjs` (canon-check가 부름)

- **자기 비교 금지**(Fable 계획 검토 2): 아래 2·3·4·6의 옛 쪽은 `readFileSync`로 옛 파일을 직접 읽는다. `canonRead`는 옮긴 스테이지를 장 파일에서 만들어 돌려주므로, 그것끼리 비교하면 늘 통과하기 때문이다.

1. 모양(zod)·참조 id·맨이름 금지(`checkRefText` 재사용)·꼴 표식은 정해진 값만. 장 파일에 훈련 얼굴 칸이 없다.
2. ID: 옮긴 스테이지의 묶음·할 일 id 집합과 순서가 옛 playbook과 같고, 부모 = 묶음, `inheritLegacy`가 같다. 틀 묶음은 틀 이름표 집합 = 적힌 이름표 집합. 모두 ID 기준 목록에 있고, 5단계 동안은 **새 ID가 하나라도 있으면 실패**한다(Fable 계획 검토 11).
3. **트리 대조**: `chapterView(stage)`와 옛 `content/derived/checklist.json`(훈련 표는 `withTraining` 뒤)을 장 제목·사건 그림·블록 순서·id·머리·얼굴·할 일 트리·주의 트리까지 노드 단위로 비교한다. 글 조각 나눔과 빈칸까지 정확히 같아야 하고, 빼는 노드는 `data-shared-notice` 하나뿐이다. 블록마다 지도 대상(`blockMapTarget`, 공유 안내 글까지 읽음)도 옛·새가 같아야 한다(Fable 계획 검토 7). 다른 곳은 `migration-allow.json` `regen`과 정확히 같아야 한다.
4. playbook 재생성: 읽는 칸만 비교, 다른 곳은 `regen`. 대체 줄은 playbook 글이 원래 화면에 안 보이던 것이라 이유 "표시 대체 합침"으로 적는다.
5. 대체 줄(Fable 계획 검토 6): `plain` 줄은 `displayText(text)` = 옛 대체 글의 `displayText`. `plain`·`plainTitle`·`plainNotes`의 id 집합 = 옛 대체 파일의 그 스테이지 열쇠 집합(정확히).
6. 골드 블록 금액 = `gold.json` 계산(지금 canon-gold-check 4번을 새 경로 트리로도 돈다, 블록 55곳·값 190개 이상 유지). 인계 메모 '막타 배분' = `finish`/`warFinish`(canon-builds-check 비교를 새 경로 트리로, 109곳 유지).
7. `action-links.json` = 장 파일(+옛 스테이지 HTML id)로 만든 표, 정확히 같음.
8. [U91] 할 일 틀 결과 전부(자리표시 값)와 [U91] 허용 항목의 참조·숫자 묶음 같음(위 틀 절). `tree` 블록 수와 꼴 표식 수를 결과 줄에 찍는다(줄어드는지 보려고).
9. 훈련 `lock`(4단계)은 그대로 통과해야 한다.
10. 옮기지 않은 스테이지는 `canonRead` 결과 = 옛 파일 그대로(정확히). 옮긴 검사 14개에는 최소 수(묶음 748·할 일 1,966·골드 55·인계 109 등)를 둔다(Fable 계획 검토 2).
11. 옛 세 경로 직접 읽기 금지(Fable 계획 검토 10): `scripts`·`lib`·`components`·`app`에서 `playbook.json`·`derived/checklist.json`·`display-overrides.json` 경로 글은 허용 파일(`lib/content.ts` 옛 경로, `lib/canon/legacy-chapters.ts`, `scripts/lib/canon-read.mjs`, `scripts/canon-chapters-check.mjs`, `scripts/derive-checklist.mjs`, `scripts/ids-check.mjs`, `scripts/archive/`)에만 있어야 한다.
12. 망가뜨리기 시험(Fable 계획 검토 2): 첫 스테이지에서 id 하나 바꾸기·줄 하나 빼기·맨이름 하나 넣기가 각각 실패하는지 한 번 돌려 결과에 적는다.
- `ids-check`는 옮긴 스테이지의 옛 playbook 묶음을 건너뛰고 장 파일에서 읽되, `check-ids.json`·`allTaskIds` 대조는 그대로 둔다.

### 스테이지 순서 (배포 하나에 스테이지 하나)

1. `leda-war-plan`(시범): 18묶음·43줄로 작은데 2부 골드 표(유일)·인계 메모 6(지원 집중 포함)·군행동 틀·그림·지도 4·표 2·대체 7·묶음 밖 블록 6을 다 가진다. 기반 + 이 스테이지.
2. `theodora-war-plan` 3. `dietrich-war-plan`(묶음 제목 대체 3) 4. `cai-war-plan`.
5. `part3-plan`: 틀 묶음이 없고 골드 6(U78 줄 포함)·표 36·점검 6. 참조 글·`tree` 블록 확인.
6. `cai-plan`: 1부 중 가장 작다(141묶음·336줄). 1부 틀(봉사·레벨·던전·공휴일·달력·관전·준비도)·훈련 블록·1부 골드 12·인계 25가 처음 나온다.
7. `leda-plan` 8. `theodora-plan` 9. `dietrich-plan`(가장 큼).

- 하나씩 배포를 지킨다. 2~4번 2부 스테이지는 작고 모양이 같아 묶을 수는 있지만, 배포마다 `--live` 확인과 되돌리기 범위가 작아지는 이점이 더 크다.

### 스테이지마다 할 일

1. 시작 전 정리: 앞 배포 커밋으로 `snapshotBase`를 옮기고 `snapshot`을 비운다(`regen`은 7단계까지).
2. `node scripts/archive/make-chapters-20261204.mjs <stage>` → 보고 확인 → `CHAPTER_STAGES`에 더함.
3. `node scripts/release.mjs fast`(트리 대조·ID·참조·스냅숏·tsc). 트리 대조가 다르면 장 파일·꼴 표식을 고쳐 같게 하거나, 일부러 바꾼 것만 `regen`에 이유와 적는다.
4. 화면 글이 바뀌면 `node scripts/render-text.mjs --out .tmp/fast-preview/out`로 `content/snapshot/`을 새로 쓰고 diff를 `migration-allow.json` `snapshot`에 이유와 함께 적는다.
5. `node scripts/ids-check.mjs`(기준 목록은 더하기만, 새 ID는 `canon-chapters-check`가 막음).
6. Fable 검토(P12): 장 파일 모양, 틀, 허용 목록, 옮긴 U 검사, `tree` 블록 목록.
7. `node scripts/release.mjs check` → `node scripts/ids-check.mjs --live`(실제 진행 기록 열쇠가 모두 있음) → 커밋(사용자 작성자, 공동 작성자 줄 없음) → `node scripts/release.mjs deploy`.
8. 이 문서에 "5단계 <stage> 결과"를 짧게 적고 HANDOFF §6을 갱신한다.

### 화면에 보일 바뀜 어림

- 2부 네 스테이지·3부: 0줄 목표. 군행동 줄은 이미 명사형이고 3부에는 틀 묶음이 없다. 실제로 다른 playbook 글 6줄은 트리 글이 이기므로 '다음 할 일'에 걸릴 때만 보인다.
- 1부 네 스테이지: 틀로 옮긴 줄 중 "~한다"로 끝나는 할 일 424줄(세오도라 89·레다 108·디트리히 111·카이 116)이 [U91]로 표현이 바뀐다. 뜻·숫자는 그대로다(검사함). 틀 묶음의 주의 글은 손 글이라 바꾸지 않는다.
- 손 글(틀 밖 할 일 약 950줄이 "~한다"로 끝남)은 바꾸지 않는다. 아래 질문 1이 정해질 때까지.

### 위험과 대비

| 위험 | 대비 |
|---|---|
| ID가 바뀜 | id를 복사만 함, 틀도 id를 줄마다 적음, 검사 2·`ids-check`·`--live`, 스테이지 하나씩 |
| 트리가 몰래 달라짐(그림·단추 하나) | 노드 단위 트리 대조 + 스냅숏, 꼴 표식으로 옛 꼴 보존 |
| `GameText`가 글 조각 경계에 따라 다르게 추측(값 span을 맨글로 바꿀 때) | 값은 span 꼴을 기본으로, 맨글로 바꾸는 것은 스냅숏이 같을 때만 |
| 검사 14개가 옛 파일을 읽어 새 화면과 어긋남 | 기반 단계에서 모두 `canonRead`로, assert·[Uxx] 그대로 |
| 틀이 복잡해짐 | 묶음 하나에 함수 하나, 조건문 3개 넘으면 참조 글 |
| '지원 집중' 정본이 없음 | `handoff.support[]`에 참조 글로 두고 지원 단계에서 옮김(그 전까지 `starter-handoffs` `supportQueues`와 대조) |
| `tree` 블록이 쌓임 | 종류 3개(입수 표·구매 링크·스포일러)만 허용, 수를 결과에 찍음 |
| 대체 파일을 두 곳이 읽음 | 옮긴 스테이지 열쇠는 `canonRead`에서 빼고, 파일 자체는 7단계에 지움 |

### 사용자에게 물을 것 (추천 표시, P04) — 1~4는 12-05, 5~9는 12-07 답함("사용자 결정" 절)

1. **U91 손 글 예외**: U91 줄은 "손 글은 5단계까지 예외"라고 적혀 있다. 5단계에서 손 글을 모두 명사형으로 바꾸면 할 일 약 950줄과 주의 글 대부분이 바뀐다.
   - 1~5번 스테이지(2부·3부, 바뀐 줄 0 목표)는 이 답과 상관없이 안전하다. 6번(`cai-plan`)부터는 한 화면에 명사형 틀 줄과 "~한다" 손 글 줄이 섞이므로 **6번 전에 답을 받아야 한다**(Fable 계획 검토 5).
   - (추천) 손 글은 그대로 두고 U91 줄의 "5단계까지"를 "사용자가 정할 때까지"로 고친다. 1부 화면에서 틀 줄(명사형)과 손 글 줄("~한다")이 섞여 보인다.
   - 손 글도 5단계에서 명사형으로 바꾼다. 섞임은 없지만 스테이지마다 수백 줄 허용 목록이 생긴다.
   - 사용자 답 전에는 U91 줄을 고치지 않는다(P08).
2. (보류 중, 결정하지 않음) 훈련 표 `faces`를 없애고 모든 줄에 얼굴을 보일지. 지금 동작을 유지하고, 정해지면 `templates/training.ts` 한 줄만 바꾼다.
3. **카이 2부 로레타 스나이퍼**(스테이지 4에서 찾음, Fable 검토 47 M2): [U13]은 카이 루트에서 마법·회복 담당이 아니면 2부 끝까지 전차병이고, 로레타는 루트판 `charioteer.excluded` 밖이다. 그런데 할 일 두 줄 `loretta-war-cai--20261106-sniper`("실전 명중이 부족하면 스나이퍼 선택")·`-marksman`("실제 출격 스나이퍼에서 마스터")과 루트판 `cai.json` 로레타 카드 글(`swap` "{class:sniper}는 명중·전투 자격 선택", 2부 메모 "{class:sniper}는 실전 명중이 부족할 때만 선택 자격", `optionalClasses`의 `sniper`)이 2부 스나이퍼 출격을 허용한다. `verify-character-data.mjs` [U13]은 경로에 전차병이 있으면 통과해서 이 어긋남을 잡지 못한다.
   - (추천) 2부에서는 스나이퍼 자격만 따고 출격은 전차병으로 한다. 두 줄과 카드 글을 그 뜻으로 고친다.
   - 명중이 부족하면 스나이퍼 출격을 허용한다. [U13] 줄에 로레타 예외를 더한다(글은 그대로).
   - 두 줄을 지운다(ID는 은퇴 처리, 카드 글은 따로 정함).
   - 답 전에는 글을 고치지 않는다.
4. **3부 로레타 궁수 묶음의 장**(스테이지 5에서 찾음, Fable 검토 48 L4): 묶음 `loretta-p3-archer`("3부 1구간 완료 뒤 · 로레타 명중 보강 궁수")는 화면에서 1구간 끝에 보인다(옛 변환이 제목의 '1구간'으로 모음, 전부터 그랬다). 그런데 줄 글 "세오도라 검·속도판은 필요할 때만 카이판에 합친다"(융합)와 마스터 아치 응시가 2구간 묶음 `p3-merge`("연회 반복을 끝낸 뒤 융합", [U40]: 지원 반복 뒤 융합, 최상급 시험 전)와 `team-p3-lilian-bow-knight-20261107`("2구간 융합 뒤 응시")보다 앞에 온다. 옛 HTML에서는 2구간 묶음 뒤에 있었다.
   - (추천) 2구간 장으로 옮긴다(`p3-merge`·릴리안 보우 나이트 묶음 뒤). 제목의 '1구간 완료 뒤'는 그대로 맞는 말이고, 화면 장이 바뀌어 스냅숏·'다음 할 일'이 바뀐다(허용 목록에 적음).
   - 1구간 끝에 둔다(지금 화면 그대로). 줄 글에 "융합·시험은 2구간 연회 반복 뒤"를 더할지는 따로 정한다.
   - 답 전에는 옮기지 않는다(ID·글 그대로).
5. **1~3장 골드 안내**: 네 루트 1부 1~3장 골드 칸은 지금 표 없이 "추가 돈벌이 목표 0G"와 안내 한 문단만 보인다. 1~3장 골드 안내를 지금 화면 그대로 둘까, 3부와 같은 표 꼴로 맞출까?
   - (추천) 지금 화면 그대로 둔다. 보이는 모양은 바뀌지 않는다.
   - 3부와 같은 표 꼴로 맞춘다. "지출 전 권장 최소 0G", 빈 표, 안내 한 문단("실제 출격할 인물의 미보유 자격만 산다…"), 증서 안내가 새로 보인다.
   - 참고: 어느 쪽이든 골드 자료 한곳에서 그리게 바꾸면, 안내 문장 끝이 지금의 명사형("…보관", "…준비")에서 골드 자료 글의 "~한다" 꼴로 돌아갈 수 있다(골드 자료 글의 명사형은 6단계).
6. **5장 골드 예시 줄**: 레다·카이 1부 5장 골드 칸에는 표 바로 아래 "미카엘라 영입용 3,000G만 지급했다면 9,000G부터 유지" 같은 예시 줄이 하나 있다. 이 줄을 그대로 둘까, 지울까?
   - (추천) 그대로 둔다. 보이는 모양은 바뀌지 않는다.
   - 지운다(3부 골드 칸과 같은 꼴). 같은 금액은 표의 목표·지출 뒤 금액으로 알 수 있다.
   - 참고: 그대로 두면서 골드 자료 한곳에서 그리게 바꾸면 문장 끝이 "~유지하면 됩니다" 꼴로 돌아갈 수 있다.
   - 답 전에는 5·6 모두 지금 화면 그대로 둔다(장 파일 임시 칸 `gold.hand`·`gold.example`, 글만 명사형).
7. (후보, 1부 네 스테이지를 다 옮긴 뒤 물음) **지원 집중 줄의 얼굴**: 지원 집중 줄의 대상 인물 단추는 얼굴이 보이는 곳(19곳)과 이름만 보이는 곳(3곳: 세오도라 7장·레다 5장 알렉산드라, 카이 5장 알렉산드라·이오)이 섞여 있다. 모두 얼굴을 보일까, 지금대로 둘까?
   - (추천) 모두 얼굴을 보인다(장 파일 `bare` 칸을 지움, 화면 바뀜).
   - 지금대로 둔다.
8. (답함 12-07: 할 일 화면이 맞음, 추천과 다름) (스테이지 8에서 찾음, 답 전에는 글을 고치지 않음) **세오도라 1부에서 로레타·시로코·단테·리네를 중급으로 올리는 마감**: 할 일 화면은 "8장이 끝나기 전까지 로레타·시로코를 Lv20·중급으로", "9장이 끝나기 전까지 단테·리네를"이라고 말한다. 같은 사이트의 인물 카드는 네 사람 모두 "1부가 끝나기 전(2부에서 레벨을 맞추기 전)"이라고 말한다. 두 화면이 다른 때를 말해 헷갈릴 수 있다. 원래 공략(`archive/`)에서 네 사람의 마감을 정한 글은 찾지 못했다(원래 공략은 7~9장에 로레타·단테에게 막타를 몰아주라고만 함). 그래서 어느 쪽이 맞는지 확인되지 않았다(P09).
   - (추천) 지금대로 둔다(미확인). 원래 공략으로 확인되지 않아 어느 쪽도 고칠 근거가 없다. 두 화면 글은 그대로다.
   - 할 일 화면이 맞다고 정한다(8장·9장). 장 번호를 처음 적은 계획 노트(`content/notes/chapter-route-plan.md`)에도 그 까닭은 적혀 있지 않다. 인물 카드의 마감 글이 "8장 종료 전"·"9장 종료 전"으로 바뀐다.
   - 인물 카드가 맞다고 정한다(1부 종료 전). 할 일 네 줄의 "8장·9장 종료 전까지"와 묶음 제목("8장 종료 전 · 로레타 중급 자격" 등 넷)이 "1부 종료 전"으로 바뀐다(묶음이 놓인 장은 그대로).
9. (답함 12-07: 지움, 추천과 다름) (스테이지 8에서 찾음, 후보) **대상이 없는 '지원 집중' 줄**: 세오도라 1부 9장·11장 묶음의 '지원 집중' 칸에는 얼굴 단추 없이 "이미 영입한 단테·리네·시로코·로레타는 제외" 한 줄만 있다(누구에게 지원을 모으라는 말은 없음). 이 줄을 지울까, 둘까?
   - (추천) 둔다. 지금 화면 그대로이고, 같은 묶음에 다른 할 일이 있어 뜻이 헷갈리지 않는다.
   - 지운다. '지원 집중' 칸이 그 두 묶음에서 사라진다(옛 화면과 다른 바뀜, 허용 목록에 적음).

### 계획 문서와 다른 점 (P07)

- "할 일 글은 세 벌" 중 화면 글은 HTML 트리 한 벌이다. playbook 글은 `aria-label`·'다음 할 일'·첫 화면 수에만 쓰인다.
- 인계 메모는 '막타 배분' 109 + '지원 집중' 24(dl 110개)다. '지원 집중'은 정본이 아직 없다.
- 할 일 화면 묶음 밖에 '전직 준비 점검' 55와 시작 요약 8이 있다(계획에 없음).
- 3절 범용 부품은 5단계에서 만들지 않는다(같은 트리를 만들어 지금 부품이 그림). `exam` 블록은 6단계로.
- 참조 문법에 `{date:}`와 꼴 표식 `|link`·`|plain`·`|short`가 필요하다.

### Fable 계획 검토 반영 (2026-12-04)

1. 높음 · 틀 id가 줄 순서에만 묶임 → 줄 이름표 `line`과 이름표 집합 비교, 섞인 묶음 허용(정본 모양 절).
2. 높음 · 자기 비교 → 옛 쪽은 `readFileSync`만, 안 옮긴 스테이지 `canonRead` = 옛 파일, 최소 수, 망가뜨리기 시험(검사 절 머리·10·12).
3. 높음 · [U91] 바뀜의 뜻·숫자 → 참조·숫자 묶음 비교, 꼴 표와 표본을 Fable이 봄(틀 절, 검사 8).
4. 중간 · 틀 묶음 주의 글 → 틀은 주의 글을 내지 않음, 어림에서 223줄 뺌(틀 표, 바뀜 어림).
5. 중간 · 질문 1과 섞여 보임 → 6번 전에 답 필요, 선택지에 섞임 적음, 답 전 U91 줄 고치지 않음(질문 절).
6. 중간 · 대체 줄 비교 → `displayText` 비교와 id 집합 정확히 같음(검사 5).
7. 중간 · 트리 비교 정규화 → 조각·빈칸까지 같음, 빼는 노드는 공유 안내 하나, 블록 지도 대상 비교(검사 3).
8. 중간 · 안 보이던 메모 28개와 `category` → `regen`에 하나씩, 블록 ↔ `category` 표(정본 모양 절).
9. 중간 · 기반만 검증 약함 → 기반 커밋만으로 전체 `check` 한 번, 시간·해시 기록(공통 기반 절).
10. 중간 · 옛 파일 사본 → 직접 읽기 금지 검사, "옮긴 스테이지는 장 파일만 고침"(정본 모양 절, 검사 11).
11. 낮음 · 새 ID 0이 목표뿐 → 새 ID면 실패, `ids-check`는 옮긴 스테이지 옛 묶음을 건너뛰고 `check-ids`·`allTaskIds` 대조 유지(검사 2).
12. 낮음 · 맞는 블록이 없을 때 → 멈추고 묻기, `tree`에 `kind` 열거(블록 절).
13. 낮음 · 칸 고르는 기준 둘 → 실제로 읽는 칸만(정본 모양 절).
14. 낮음 · 점검 `para`의 낡은 참조, 관문 해시 → 계산 참조 사용, 해시 포함 확인(블록 표, 공통 기반 절).
- 보류(b) `faces`: zod가 장 파일의 훈련 얼굴 칸을 막는다.

## 5단계 공통 기반 결과 (2026-12-04, 커밋 전)

- 옮긴 스테이지는 아직 0개다(`CHAPTER_STAGES`·`CHAPTER_FILES` 빈 목록). 화면 글 스냅숏은 바뀐 줄 0, `migration-allow.json` snapshot은 빈 채로 둔다.
- 새로 만든 것:
  - `lib/canon/derive.mjs`: 옛 할 일 변환(`safeTree`·`deriveChecklist`·`readableTree`·공유 안내 모으기)을 옮겼다. 알고리즘은 그대로다. `scripts/checklist-source.mjs`·`readability.mjs`는 다시 내보내기만 하고, `derive-checklist.mjs`는 `deriveStages`를 쓴다. react-content + playbook을 넣은 결과가 커밋된 `content/derived/checklist.json`과 같다(0.85초, canon-chapters-check 1번).
  - `lib/canon/chapter-html.ts`: 장 정본 → 옛 꼴 HTML. 새 경로는 이 HTML을 같은 변환에 넣는다(트리를 직접 만들지 않음). 그래서 얼굴 줄 뽑기·사건 그림·장 나누기·그림 수가 옛 변환 그대로다. cheerio는 빌드(정적 내보내기) 때만 쓴다.
  - `lib/canon/legacy-chapters.ts`(옛 react-content·playbook·표시 대체·action-links 모양, 블록 ↔ category 표), `lib/canon/templates/tasks.ts`(틀 등록부·이름표, 틀 함수는 아직 0개), `views.ts` `chapterView`, `schema.ts` `ChapterFile`·`CHAPTER_FILES`, `load.ts` `CHAPTER_STAGES`, `scripts/canon-chapters-check.mjs`, 한 번 쓰는 `scripts/archive/make-chapters-20261204.mjs`(지금은 `--dry-run`만).
  - 참조 문법: `{date:}`·`{n:}`·`{god:}`·`{a:주소|글}`·`{mat:slug:물품|뒤 글}`, 꼴 표식 `|link`·`|link0`·`|chip`·`|chip0`·`|read`·`|read0`(인물)·`|plain`·`|short`·`|+뒤 글`(물품)·`|bare`(신), 줄바꿈 글자 = 옛 줄 나눔. canon-check 자체 시험에 더했다.
- 화면: `lib/content.ts`가 옮긴 스테이지면 `chapterView`, 아니면 옛 경로. `components/tasks.tsx`는 `display-overrides.json`을 읽지 않고 `a.plain`·`g.plainTitle`·`g.plainNotes`를 읽는다(옛 경로는 `groupsFor`가 채움). 대체 주의 2곳은 `displayText`를 거쳐도 글이 같음을 확인했다.
- 검사 14개: 화면 쪽 10개(`rules-check`·`verify`·`verify-redesign`·`verify-feature-parity`·`verify-design-assets`·`yuphas-links-check`·`browser-check`·`header-browser-check`·`design-lead-browser-check`·`ids-check`)는 `canonRead`(ids-check는 장 정본)로 옮겼고 assert·[Uxx]는 그대로다. 옛 쪽 대조 4개(`canon-builds-check` 저장 인계 메모, `canon-training-check` 저장 훈련 표, `verify-readability`, `verify-image-parity`)는 Fable 계획 검토 2에 따라 옛 파일을 그대로 읽는다(직접 읽기 허용 목록에 이유와 함께).
- `rules-check` [U01]은 옛 표시 자료 파일 글 대신 화면이 읽는 `canonText`를 본다(옮기지 않은 스테이지는 같은 글).
- 이전 스크립트 시험(`--dry-run`, 묶음 블록만): 748묶음 중 734개가 옛 트리·그림 수까지 같다. 2부 네 스테이지와 3부는 127묶음 전부 같다. 1부 남은 14개: 모르는 표식 6(이미지 없는 기능 칩 2·선물 표식 1·겹친 물품 굵은 글 1·용어 단추 1·이름 없는 물품 1)과 인계 메모 얼굴 그림 수 8(같은 인물이 한 메모에서 얼굴 있게·없게 섞임, `bare`를 자리마다로 바꿔야 함). 그 스테이지에서 고친다.
- 계획과 다른 점(P07): 지도는 블록이 아니라 묶음 칸 `map`이다(머리 안 자리가 정해져 있음). 장 사건 그림은 따로 적지 않는다(옛 변환이 블록의 첫 events 그림을 씀). 장 제목은 옛 변환이 블록 제목에서 정한 것과 같아야 한다(`chapterView`가 확인). 인계 '막타 배분'은 루트판 글에 옛 메모처럼 "한글 바로 뒤 숫자 앞 한 칸"을 넣어 그린다(루트판 글은 붙여 씀, 2부 레다 메모로 확인).
- 첫 스테이지에서 할 것: 묶음 밖 블록 종류(`gold`·`progression`·`carry`, 2부 공통 골드 표 글은 `gold.json` 글과 달라 따로 정해야 함), 군행동 틀, 이전 스크립트 쓰기 열기, 망가뜨리기 시험 기록.
- 관문 해시: 장 파일(`content/canon/chapters/`)과 `scripts/canon-chapters-check.mjs`는 `release.mjs` HASHED(`content`·`scripts`) 안이다. 이전 스크립트는 `scripts/archive`라 IGNORED(해시 밖)다.

## 5단계 스테이지 1(leda-war) 결과 (2026-12-04, 13ee23a + Fable 검토 44 반영 커밋 전)

- 옮긴 것: `content/canon/chapters/leda-war-plan.json`(이전 스크립트가 씀, 장 7개). 묶음 18·할 일 43줄(틀 줄 10·손 글 33, 그중 표시 대체 `plain` 7)·묶음 밖 블록 6·`tree` 블록 0. `CHAPTER_STAGES`·`CHAPTER_FILES` = `['leda-war-plan']`.
- 틀: `army`(`lib/canon/templates/tasks.ts`) 6묶음에 붙음(1~4장 줄 있음, 5·6장은 줄 없음). 이름표 `growth`(1·4장)·`action`·`exams`, 인자 `chapter`·`queue`(상급 증서 순서, 옛 `army-actions.json` `examQueue`에서 옮김). 틀 줄 글은 옛 줄과 글자까지 같을 때만 적었다. 객원·영입 전투 줄과 묶음 제목은 손 글.
- 묶음 밖 블록 종류(`schema.ts` `OuterNote`, 감싸는 section·h3·id는 블록 title·id): `gold`(2부: 장·금액은 `gold.json` war 계산, 줄 작은 글·표 아래 글은 `gold.json` war 글과 달라 화면 글 그대로 둠 — 검토 44 뒤 `gold.json` `warScreen`), `progression`(정본 자리가 없어 손 줄), `carry`(이야기 주력은 적은 인물, 추가 칸·준비 합류는 루트판 `roster.handoff` `extraSlots`·`dungeonAndPart2`). 골드 규칙 문장은 `para`. 빈 자리표시 `war-plan`은 notes 빈 블록 + id(span id), 끝 빈 블록은 그대로.
- 화면에 보일 바뀜(13ee23a): 스냅숏 바뀐 줄 0. 트리 대조·지도 대상·표시 대체·action-links 모두 옛 것과 같다.
- `regen`(13ee23a +33): 32줄은 옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(글자는 같음). 이 글은 체크 칸 aria-label과 '다음 할 일' 글이라 띄어쓰기가 바뀐다(검토 44 뒤 스냅숏 `task-labels.txt`로 보임).
- 망가뜨리기 시험(Fable 계획 검토 2 iii, 장 파일을 바꿔 `canon-check` 한 번씩, 끝나고 되돌림 확인): id 하나 바꾸기 → 실패(ID 순서·부모 비교), 줄 하나 빼기 → 실패(최소 수 할 일 1,965), 맨이름 하나 넣기 → 실패(맨이름 `무우`). 최소 수(검토 2 ii)와 직접 읽기 금지(검토 10)는 공통 기반에 이미 있었다.
- 기반에서 고친 것: 할 일 없는 묶음 허용(2부 5·6장 군행동), playbook `people`을 묶음 얼굴 줄에서 만듦, 재생성 비교에 `people` 더함, playbook 글은 줄 나눔(`\n`)을 뺀 글, 표시 대체 글은 맨글로, 주의 블록 `category`는 줄마다 다르면 배열, 참조 글 검사에서 그림 `alt`·문서 `aria`·틀 `args` 칸을 뺌(속성 글).
- 이전 스크립트: 쓰기를 열었다(모든 블록이 같을 때만). 묶음 메모 분류·인계 메모 자리를 옛 playbook에 맞추고, 틀 맞추기는 글자까지 같을 때만.
- 계획과 다른 점(P07): playbook 묶음 `people`은 빈 배열이 아니다(336묶음, rules-check [U90]이 읽음). `route`도 verify-redesign [U81]이 1부 `recruit-all-*` 묶음에서 읽으므로 1부 스테이지에서 옮겨야 한다. 계획의 `carry`는 `roster.handoff`만으로 만들 수 없다(이야기 주력 순서가 맞는 칸이 없음, 디트리히 `summaries.1`은 울턴드가 더 있음).
- 다음 스테이지로 미룬 것: 1부 골드(`route`+`chapter`), 1부 틀, 카이 1부 시작 요약의 두 칸 빈칸(`[세테스]  [알렉산드라]`), 카이 2부 `exams` 줄(표시 대체라 손 글로 둠).
- Fable 검토 44 반영(중간 5·낮음 8):
  - M1 하르빈 줄: 화면 트리 글 "…최상급 시험·300파편 융합 중단 · …"이 낡은 글이었다. playbook 글은 c67a3ca(11-26, 검토 20)에서 고쳐졌으므로 장 파일 글을 "…최상급 시험 중단 · 실제 궁수 결원 때만 재개 · 융합하지 않음(최종 25명 밖)"([U60])로 고쳤다. **스냅숏 바뀐 줄 1개**(leda-2.tasks.txt, 허용 목록 이유 [U60]). 다른 '실제로 다름' 5줄은 다른 스테이지다(`git log -S`): 세오도라 1부 `ready-theodora-{loretta,sirocco,dante,ninae}--readiness-start`는 트리 글 "투사·검술C 확인…"이 da50383(11-27)로 playbook(8831283, 11-15)보다 새것, 레다 1부 `team-leda-halvin-material--2`는 트리 글(영어 이름 뺌, b4e6a86 11-15)이 playbook(fdd622c 11-13)보다 새것. 그 스테이지에서 새 쪽을 쓴다.
  - M2 스냅숏에 체크 칸 글(aria-label = '다음 할 일' 원문)을 더함: `content/snapshot/task-labels.txt`(render-text). 기준 사본은 810f88a 코드를 따로 빌드해 같은 규칙으로 뽑아 `content/canon/snapshot-added/`에 두고 `snapshotAdded`에 이유를 적었다. 레다 2부 체크 칸 글 **17줄이 띄어쓰기만 바뀜**(허용 목록 `snapshot`, regen의 같은 줄).
  - M3 맨이름 구멍: `{n:}`은 숫자가 있어야 하고 숫자 없는 강조는 새 `{em:}`(장 파일 `{n:명성}`·`{n:지원 대화}` → `{em:}`). `{n:}`·`{em:}` 글·링크 글·재료 단추 뒤 글도 맨이름 검사, `{god:}`은 신 그림 목록에 있어야 함. canon-check 자체 시험에 더함.
  - M4 canon-builds-check(인계 메모)·canon-training-check(훈련 표)는 옮긴 스테이지에서 장 정본 쪽(chapterView·playbookGroups)을 본다(최소 수 그대로). 옮긴 스테이지 글을 고치면 옛 사본과 다른 줄을 `regen`에 이유와 적는다(HANDOFF에도 적음). 레다 warFinish를 바꾸면 이제 regen 항목만 요구한다(확인함).
  - M5 공통 블록 한 벌: 2부 골드 규칙 문장·골드 표 줄 글·표 아래 글은 `gold.json` `warScreen`(블록 `gold-rule`·`gold`는 칸 없음), 점검 표는 같은 글의 장을 `heads`로 묶어 한 번만 적음. 시작 요약 글은 세오도라 2부만 달라 레다·디트리히·카이 2부 파일끼리 같아야 한다는 검사를 더함(시작 요약 이야기 주력 인물은 디트리히가 `handoffCore`와 달라 파일에 둠).
  - L6 zod: 틀 줄은 이름표만(cat·text·plain 금지), 손 글은 cat·text 둘 다, `gen`은 틀 등록부 이름만, 훈련 묶음에 `people` 금지(자체 시험 5개).
  - L7 트리 대조에서 빼는 것 4가지를 검사 머리에 적고, 표시 대체 줄은 새 트리 글 = 대체 글을 따로 본다.
  - L8 직접 읽기 검사: 따옴표·백틱 안 어디든, path.join('derived', 'checklist…')도 잡는다(canonRead·canonText 호출 글만 뺌, 자체 시험). `scripts/yuphas/reference-docs.mjs`는 canonText로 읽는다.
  - L9 [U91]: 틀마다 `branches`(군행동 1~6장) × 루트판 4개를 모두 돈다. 이유가 [U91]인 허용 항목은 전·후가 둘 다 있어야 한다.
  - L10 상급 증서 순서는 루트판 `roster.armyExamQueue`(네 루트, 옛 `army-actions.json` examQueue와 같음을 이전 스크립트가 봄). 군행동 묶음 인자는 `chapter`만. `army-actions.json`은 7단계 지울 목록에 더함.
  - L11 문서 단추 `label`도 참조 글 검사(지도 `map`만 뺌). L12 `chapterView`는 정본 한 벌·스테이지마다 한 번만 만든다(perCanon). L13 HANDOFF §6 첫 항목 갱신.
  - 이전 스크립트도 새 모양(`gold-rule`·`gold`·`heads`·`{em:}`·루트판 순서)에 맞췄다. 장 파일은 손으로 고쳤으므로 다시 돌리지 않는다(`--dry-run`은 18+6 블록 같음).

## 5단계 스테이지 2(theodora-war) 결과 (2026-12-04, 커밋 32d99b3)

- 시작 전 정리는 44e8ca8(허용 목록 `snapshot` 비움, `snapshotBase` 662f031).
- 옮긴 것: `content/canon/chapters/theodora-war-plan.json`(이전 스크립트가 씀, 장 7개). 묶음 14·할 일 32줄(틀 줄 10·손 글 22, 그중 표시 대체 `plain` 8)·묶음 밖 블록 3(빈 자리표시·시작 요약 `carry`·골드 규칙 `gold-rule`)·`tree` 블록 0. 이전 스크립트 `--dry-run`에서 17블록 모두 같음. `CHAPTER_STAGES`·`CHAPTER_FILES` = `['leda-war-plan', 'theodora-war-plan']`.
- 스테이지 1 기계를 그대로 썼다: `army` 틀 4묶음(1~4장, 상급 증서 순서는 루트판 `roster.armyExamQueue` = 옛 `examQueue`), `gold-rule`은 `gold.json` `warScreen.rule`. 이 스테이지에는 2부 골드 표·점검(`progression`)·인계 메모가 없다. 시작 요약 글은 세오도라 2부만 다른 글(6장 첫 완료 전 보관)이라 파일에 그대로 두고, 레다·디트리히·카이 공통 글 검사는 건드리지 않았다.
- 고친 것: 참조 맨글(`plainText`)이 기능 `|short`를 무시해 "검 A" 칩을 "검술 A"로 냈다(`lib/canon/refs.ts`). 화면 칩 글(`chapter-html.ts`)과 같게 줄인 이름을 낸다. canon-check 자체 시험의 기대 글도 "검 A"로 고쳤다. 이 스테이지 로레타 줄(`loretta-war-theodora--20261106-sword`)이 처음 쓴 곳이다.
- 화면에 보일 바뀜: 할 일 화면 스냅숏 바뀐 줄 0. 체크 칸 글 `task-labels.txt` 16줄이 띄어쓰기만 바뀜(허용 목록 `snapshot`).
- `regen` +31: 모두 옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(글자는 같음). 할 일 글 17개(16개는 체크 칸 aria-label·'다음 할 일'이 띄어쓰기만 바뀜, `sequential-theodora-register-20261108--3`은 체크 칸 글이 이미 띄어 써 있어 안 바뀜), 묶음 제목 12개·묶음 메모 2개(화면에 그리지 않음).
- '실제로 다름' 줄: 이 스테이지에는 없다(계획의 6줄 중 남은 5줄은 세오도라·레다 1부). 사용자 규칙과 어긋나는 글도 찾지 못했다(융합·파편 글 확인).
- `node scripts/release.mjs fast` 통과(129.8초).

## 5단계 스테이지 3(dietrich-war) 결과 (2026-12-04)

- 시작 전 정리는 641bfd5(허용 목록 `snapshot` 비움, `snapshotBase` 391443d).
- 옮긴 것: `content/canon/chapters/dietrich-war-plan.json`(이전 스크립트가 씀, 장 7개). 묶음 13·할 일 32줄(틀 줄 10·손 글 22, 그중 표시 대체 `plain` 7)·묶음 제목 대체 `displayTitle` 3·묶음 밖 블록 3(시작 요약 `carry`·골드 규칙 `gold-rule`·끝 빈 블록)·`tree` 블록 0. 이전 스크립트 `--dry-run`에서 16블록 모두 같음. `CHAPTER_STAGES`·`CHAPTER_FILES` = `['leda-war-plan', 'theodora-war-plan', 'dietrich-war-plan']`.
- 스테이지 1·2 기계를 그대로 썼다: `army` 틀 4묶음(1~4장, 상급 증서 순서는 루트판 `roster.armyExamQueue`), `gold-rule`은 `gold.json` `warScreen.rule`. 이 스테이지에는 2부 골드 표·점검(`progression`)·인계 메모가 없다. 시작 요약 글(intro·문서 단추)은 레다 2부와 같아 공통 글 검사를 통과하고, 이야기 주력 인물은 루트판 요약과 달라(스테이지 1에서 확인) 파일에 적었다.
- 고친 검사 2곳:
  - `canon-chapters-check` 블록 지도 대상 비교는 옛·새 어느 쪽이든 주의 글 안 지도 단추(`data-map-link`)가 있는 블록만 본다. 지도 대상은 그 단추에만 쓰인다(`components/tasks.tsx`, `yuphas-links-check`도 같은 기준). `war-di-new`는 지도 단추가 없는데, 표시 대체 줄(`war-dietrich-first-transfer--inventory`) 글이 새 트리에 들어가 물품이 하나(강화 앤서러)만 남으면서 계산 대상만 루트 지도 → 물품 검색으로 달라졌다(화면에 닿지 않음).
  - `rules-check` [U74] 새 2부 제목: 옮긴 스테이지의 표시 대체 제목은 `canonRead` 대체 파일에서 빠지므로 playbook 묶음 `title`(`plainTitle`)에서 읽는다(assert 글은 그대로).
- 화면에 보일 바뀜: 할 일 화면 스냅숏 바뀐 줄 1(검토 46 M1, 아래). 체크 칸 글 `task-labels.txt` 14줄이 띄어쓰기만 바뀜(허용 목록 `snapshot`).
- `regen` +26(검토 46 M1 1줄 포함): 모두 옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(글자는 같음). 할 일 글 14개(체크 칸 aria-label·'다음 할 일'이 띄어쓰기만 바뀜), 묶음 제목 9개·묶음 메모 2개(표시 대체 없는 묶음이라 화면에 그리지 않음).
- '실제로 다름' 줄: 이 스테이지에는 없다(남은 5줄은 세오도라·레다 1부). 처음에는 사용자 규칙과 어긋나는 글이 없다고 적었으나 틀렸다: 시작 요약 글 "1장 첫 보관 스킵 → 재장착 후 직접 진행"이 [U74](새 디트리히 2부는 첫 보관 스킵 없음)와 같은 화면 `war-di-new--c61f2d01d5`에 어긋났다(Fable 검토 46 M1, 아래에서 고침). 울턴드 '카이판 융합'은 최종 25명 안이라 [U60]에 맞다.
- Fable 검토 46 반영(중간 1·낮음 4):
  - M1 디트리히 2부 시작 요약 글을 "첫 보관 스킵 없이 1장부터 직접 진행 → 6장 장착 자료 확인"으로 고침(진행 담당이 화면 할 일 글과 [U74] 검사로 정함, 사용자가 뒤집을 수 있음). 스냅숏 바뀐 줄 1개(`dietrich-2.tasks.txt`, 허용 목록 이유 [U74]), 체크 칸 글은 묶음 밖 블록이라 그대로. 공통 시작 요약 글 검사는 레다·카이 2부만 본다(엄격 그대로). `rules-check` [U74]가 디트리히 2부 묶음 밖 블록 글도 읽는다(새 글 있음·옛 첫 보관 절차 글 없음).
  - L2 지도 대상 비교의 전제(지도 단추는 주의 글에만 있음)를 assert로: 제목·할 일 줄에 `data-map-link`가 있으면 실패.
  - L3 `hasMapLink`·`blockMapText`를 `lib/map-target.ts` 한 곳에 두고 `canon-chapters-check`·`yuphas-links-check`·`components/tasks.tsx`가 쓴다(화면 동작 같음, 스냅숏 바뀐 줄 없음). `canon-chapters-check`는 전에 `data-editorial` 글을 빼는 `treeText`로 지도 글을 만들었는데 이제 화면과 같은 글을 쓴다.
  - L4 `rules-check` [U74] 화면 묶음 제목 읽기를 `shownTitle(id)` 하나로 합침(assert 그대로).
  - L5 7단계 지울 것에 '숨은 옛 제목이 다시 보이지 않게'(`sequential-dietrich-war06-preserve-20261108`)를 더함(4절).
- `node scripts/release.mjs fast` 통과(142.0초, 검토 46 반영 뒤 145.2초).

## 5단계 스테이지 4(cai-war) 결과 (2026-12-04)

- 시작 전 정리는 343f27b(허용 목록 `snapshot` 비움, `snapshotBase` acd0663).
- 옮긴 것: `content/canon/chapters/cai-war-plan.json`(이전 스크립트가 씀, 장 7개). 묶음 14·할 일 36줄(틀 줄 10·손 글 26, 그중 표시 대체 `plain` 2)·묶음 밖 블록 3(시작 요약 `carry`·골드 규칙 `gold-rule`·끝 빈 블록)·`tree` 블록 0. 이전 스크립트 `--dry-run`에서 17블록 모두 같음. `CHAPTER_STAGES`·`CHAPTER_FILES` = `['leda-war-plan', 'theodora-war-plan', 'dietrich-war-plan', 'cai-war-plan']`.
- `army` 틀: 군행동 6묶음 모두 `gen: army`(1~4장 줄 10개 = 1·4장 growth, 1~4장 action·exams, 5·6장은 줄 0). 3장 `army-cai-3--readiness-guests`(객원 생존)만 같은 묶음의 손 글 줄이다(섞인 묶음, 이름표 집합 검사는 엄격 그대로). 처음에는 1~4장 `exams` 줄이 표시 대체(누조를 뺀 순서)라 네 묶음을 손 글로 두었는데, 루트판 순서에서 누조를 빼자 틀 글의 이름 순서가 화면 대체 글과 같아져 틀로 바꿨다(Fable 검토 47 M1). 이전 스크립트는 다시 돌리지 않고 장 파일을 손으로 고쳤다. `gold-rule`은 `gold.json` `warScreen.rule`. 2부 골드 표·점검(`progression`)·인계 메모는 이 스테이지에 없다. 시작 요약 글(intro·문서 단추)은 레다 2부와 같아 레다·카이 공통 글 검사가 이제 두 파일을 비교하고 통과한다.
- 화면에 보일 바뀜: `cai-2.tasks.txt`의 상급 증서 줄 4개가 다른 세 루트와 같은 틀 글이 됨("시험100%"·"최대5장" → "시험 100%"·"최대 5장", 틀의 줄 나눔으로 한 줄이 네 줄, 글 줄 수 168 → 180, 뜻·순서 같음). 체크 칸 글 `task-labels.txt` 19줄이 띄어쓰기만 바뀜(손 글 15 + 증서 줄 4). 모두 허용 목록 `snapshot`.
- `regen` +42: 30줄은 옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(글자는 같음). 할 일 글 15개(체크 칸 aria-label·'다음 할 일'이 띄어쓰기만 바뀜), 묶음 제목 13개·묶음 메모 2개(표시 대체 없는 묶음이라 화면에 그리지 않음). 증서 줄 12줄(검토 47 M1): 표시 대체 4개 없앰(`content/display-overrides.json(cai-war-plan)#actions.<id>`, 옛 대체 글 → 없음), playbook 글 4개("시험 100%"·"최대 5장" 띄어쓰기, 체크 칸 글), 옛 트리 사본의 누조가 든 순서 4개(화면에는 대체 글이 보여 안 보이던 것).
- 검사 바꿈(검토 47 M1): `canon-chapters-check` 표시 대체 id 집합 비교는 옛 대체 파일에 없는 새 대체 id면 그대로 실패하고, 옛 대체를 틀 줄로 바꿔 없앤 id는 `regen`에 옛 대체 글과 함께 정확히 적어야 통과한다(전에는 집합이 다르면 무조건 실패). 남은 대체 줄의 글 비교는 그대로.
- 블록 `title` 칸(검토 47 L3): 옛 react-content 블록 title은 화면 제목 글(병종 칩은 "이름 등급")이라 `lib/canon/legacy-chapters.ts` `stageSource`가 이 칸을 `titleOf`(병종 칩 뒤에 등급)로 만든다. playbook 제목은 등급 없이 그대로. `loretta-war-cai` 제목 "…전차병 중급직 성장…"이 옛 값과 같아져 그 `regen` 항목을 지웠다. 다른 스테이지의 regen·스냅숏은 바뀌지 않았다. 1부에서 제목에 병종 칩이 든 블록은 레다·디트리히·3부까지 5개뿐이고 그중 3개는 옛 title이 h3 글과 이미 달라(낡은 title) 그 스테이지에서 regen으로 남는다.
- '실제로 다름' 줄: 이 스테이지에는 없다(남은 5줄은 세오도라·레다 1부).
- 사용자 규칙과 어긋나는 것(카이 2부 묶음·묶음 밖 블록 글 전부 확인):
  - 고침: 루트판 `cai.json` `roster.armyExamQueue`에 누조가 있었다([U13]·[U42] 누조 투자 없음). 같은 화면의 카이 2부 증서 줄(표시 대체, 08edc6d 11-14)은 이미 누조를 뺐고 누조가 든 글(fdd622c 11-13)보다 새것이다. 이 칸은 `army` 틀만 읽는다. 고친 순서는 화면 대체 글의 순서와 같아서 카이 증서 줄을 틀로 바꿀 수 있었다(위 `army` 틀, 이름 순서 화면 글은 그대로). `rules-check` [U42]에 네 루트 `armyExamQueue`에 누조가 없다는 assert를 더했다. 이전 스크립트를 카이 2부에 다시 돌리면 옛 `army-actions.json` 순서와 달라 멈춘다(다시 돌리지 않음).
  - 고치지 않고 질문으로 남김("사용자에게 물을 것" 3, HANDOFF §6): 로레타 2부 줄 `loretta-war-cai--20261106-sniper`("실전 명중이 부족하면 스나이퍼 선택")·`-marksman`("실제 출격 스나이퍼에서 마스터")이 [U13](카이 루트는 마법·회복 담당이 아니면 2부 끝까지 전차병, 로레타는 루트판 `charioteer.excluded` 밖)과 어긋나 보인다. 바른 글이 규칙에서 하나로 정해지지 않아(줄을 지울지, 전차병 안에서 명중을 채우는 글로 바꿀지) 그대로 두었다. 루트판 로레타 카드 글(`swap`·2부 메모·`optionalClasses` `sniper`)도 같은 질문에 든다.
  - 어긋나지 않음: 미카엘라 '합쳐 받고'(최종 25명 안, [U60]), 아스완·타호니아 객원 생존 줄(육성 아님 명시, [U42]), 티아라 비숍 → 3부 무희([U78]), 시작 요약 이야기 주력(누조 없음). 첫 반입 줄의 '선더 소드'는 누조 지참을 말하지 않아 [U46] '미확인' 대상이 아니라고 보았다.
- `node scripts/release.mjs fast` 통과(159.1초, Fable 검토 47 반영 뒤 157.6초).

## 5단계 스테이지 5(part3) 결과 (2026-12-04)

- 시작 전 정리는 771b9e9(허용 목록 `snapshot` 비움, `snapshotBase` 0a78987).
- 옮긴 것: `content/canon/chapters/part3-plan.json`(이전 스크립트가 씀, 장 7개). 묶음 68·할 일 240줄(틀 줄 0·손 글 240, 그중 표시 대체 `plain` 9)·묶음 제목 대체 `displayTitle` 2·주의 대체 `plainNotes` 1·묶음 밖 블록 14(골드 규칙 `gold-rule` 1·장 골드 `gold` 6·점검 `progression` 6·끝 빈 블록 1)·`tree` 블록 24(모두 무기 입수 표 `acquisition`). 이전 스크립트 `--dry-run`에서 68+14블록 모두 같음. `CHAPTER_STAGES`·`CHAPTER_FILES`에 `part3-plan`을 더했다.
- 새 블록 모양(새 블록 종류·`tree` 종류는 없음, 기존 `gold`·`gold-rule`을 넓힘):
  - `gold`에 `chapter` 갈래(`war`와 둘 중 하나, zod). 그 스테이지 루트(3부는 `part3`)의 `gold.json` 장 하나를 그린다: 목표 = 항목 합, 지출 뒤 = 목표 − 이번 장(due) 합, 항목·추가 비용 금액, 종류 글(carry 지급 전까지 보관·due 이번 장·buffer 추천 여유금), "해당할 때만 추가", 장 메모. 글은 모두 `gold.json`(장 파일에 골드 글을 적지 않음). [U78] 3구간 보우 나이트 2단계 시험 8,000G 줄도 `gold.json` 그대로 나온다.
  - `gold.json` 글은 숫자 앞을 붙여 쓰므로(준비 화면 글과 같음) 할 일 화면 꼴은 그리는 쪽(`lib/canon/chapter-html.ts` `goldText`·`goldNote`)이 만든다: 한글 바로 뒤 숫자 앞 한 칸(인계 '막타 배분'과 같은 `spaceNum` 한 벌), 글 속 금액은 금액 표식, 장 메모는 셋째 문장부터 줄 나눔. 옛 꼴을 지키려고 `gold.json` 3부 글에 꼴 표식 9곳을 더했다(`{item:재건자재|plain}` 7·`{item:선더 소드|+1자루}` 1·보우 나이트 줄의 `{c:peter|chip}`·`loretta`·`lilian` 1줄). 맨글은 그대로라 준비 화면·옛 파일 재생성은 바뀌지 않는다.
  - `gold-rule`의 `war` 없는 갈래 = 1부·3부 규칙 문장(굵은 머리 + 나머지), 글은 새 `gold.json` `screen.lead`·`screen.rule`. 장 골드 끝 공유 안내('증서 수량은 준비 슬롯', 할 일 화면은 그리지 않고 준비 화면이 모음)는 `screen.notice`.
- 1부에 쓸 때: 같은 그리기를 1부 골드 49곳에 `--dry-run`으로 돌리면 아직 다르다(꼴 표식·문장 나눔이 3부만 맞춤). `goldText`·`goldNote`는 옛 HTML의 버릇("앞 두 문장은 한 줄", 물품 뒤 글 앞 한 칸)을 3부 6곳에 맞춘 규칙이다. 스테이지 6에서는 그리는 쪽에 갈래를 더 쌓지 않는다: 1부가 맞지 않는 곳은 `gold.json` 글·꼴 표식을 고치거나(맨글이 바뀌면 준비 화면도 바뀌므로 허용 목록), 화면 글이 바뀌어도 되는지 사용자에게 묻는다(P04, Fable 검토 48 L1).
- 장 순서(검사 바꿈): 옛 HTML 블록 순서에서 1구간 묶음 둘(`loretta-p3-archer`·`buy-part3-swords`)이 2구간 묶음 뒤에 있었고 옛 변환이 장 제목으로 1구간에 모아 화면에는 이미 1구간 끝에 보였다. 장 파일은 화면 순서라 다시 만든 playbook 묶음 순서가 달라진다. `canon-chapters-check` ID 비교는 집합·부모·묶음 안 할 일 순서·`inheritLegacy`를 그대로 엄격히 보고, 장 안 묶음 순서(옛 playbook 순서를 그 장 묶음만 남긴 것 = 장 파일 순서)는 무조건 같아야 한다(`chapterOrderMismatch`, Fable 검토 48 M1). 장 사이 옮김만 옛·새 순서 전부를 `regen`(`#groupOrder`) 한 항목과 정확히 맞춰 허락한다(칸 비교는 새 순서에 맞춘 옛 묶음과 함). 장 사이 옮김은 세오도라·디트리히·카이 1부에도 있어 같은 함수를 쓴다. 화면은 장마다 묶음을 나눠 보이므로('다음 할 일'·장 진행 수는 장 안 순서, 1구간 안 순서는 같음) 바뀐 화면 글은 없다.
- 고친 검사: `rules-check` [U59] 기준판 고르기 글은 옮긴 스테이지에서 `canonRead` 대체 파일에 없으므로 playbook 글(plain 줄은 대체 글)에서 읽는다(assert 글은 그대로).
- 손으로 고친 것(이전 스크립트를 다시 돌리지 않음): 할 일 분류 11줄(`대공1`·`원격 회복1`·`정화1~4`·`두 번째8명`·`첫17인 문` 등)을 옛 playbook 값으로 되돌렸다. 화면 분류 글은 playbook 칸에서 그리고 옛 HTML 분류 글(띄어 씀)은 트리에 들어가지 않으므로, 이전 스크립트가 HTML에서 읽은 값을 그대로 두면 화면 글이 11줄 바뀐다. 띄어 쓸지는 화면 바뀜이라 이 스테이지에서 하지 않았다.
- 화면에 보일 바뀜: 할 일 화면 스냅숏 바뀐 줄 1(`part3-3.tasks.txt` '다음 할 일' 글 "직접2부" → "직접 2부", 첫 미완료 줄이 playbook 글을 씀). 체크 칸 글 `task-labels.txt` 53줄이 띄어쓰기만 바뀜. 모두 허용 목록 `snapshot`(54항목).
- `regen` +85: 할 일 글 53(체크 칸 aria-label·'다음 할 일'이 띄어쓰기만 바뀜), 묶음 제목 5·묶음 메모 24(화면에 그리지 않음) — 모두 옛 playbook 사본이 숫자·이름 앞 띄어쓰기를 붙여 쓴 것(글자는 같음). 묶음 순서 1(위). 옛 react-content 블록 `title` 2: `team-p3-lilian-bow-knight-20261107`(낡은 title, 스테이지 4 결과에서 예고)·`p3-support-talks-20261112`("지원 대화 와" 빈칸) — 날짜 뽑기·장 나누기만 읽고 둘 다 날짜가 없어 화면에 닿지 않는다.
- '실제로 다름' 줄: 이 스테이지에는 없다(남은 5줄은 세오도라·레다 1부).
- 사용자 규칙과 어긋나는 것: 찾지 못했다. 3부 묶음·묶음 밖 블록(골드·점검) 글 전부를 [U13]·[U40]·[U42]·[U46]·[U59]·[U60]·[U78]·[U88]로 봤다. 활 인물 마스터 아치(2구간 융합 뒤) → 3구간 칼라 신전 부탁 뒤 보우 나이트·기마술 D·증서 한 장 더 8,000G([U78]), 융합은 최종 25명만·이오 합치지 않음·연회 반복 뒤([U60]·[U40]), 카이판 기준([U59]), 누조·하르빈은 4조 예비로만 나온다(육성 글 없음, [U42]). 3부에는 틀이 없어 [U91] 질문과 상관없다.
- `node scripts/release.mjs fast` 통과(188.0초).
- Fable 검토 48 반영(중간 1·낮음 5):
  - M1 장 안 묶음 순서 assert(위 장 순서). 장 안 두 묶음을 바꾸면 실패함을 확인했다(3부 1구간).
  - L1 스테이지 6 주의를 위 '1부에 쓸 때'에 적었다. 물품 뒤 글 앞 한 칸(`|+` 앞 빈칸을 그리는 쪽이 넣음)은 `gold.json` 표식 `{item:선더 소드|+ 1자루}`로 바꾸면 맨글이 "선더 소드 1자루"가 되어 준비 화면 골드 표 글과 옛 chapter-gold.json 재생성이 바뀌므로 그대로 두었다.
  - L2 골드 금액·목표·지출 뒤 계산을 `lib/canon/gold-calc.ts` 한 벌로 합쳤다(`legacy-gold.ts`·`chapter-html.ts`가 씀).
  - L3 `canon-chapters-check`: 골드 블록 `war` 갈래는 2부 스테이지에만, `chapter`·`war` 없는 규칙은 1부·3부 스테이지에만.
  - L4 로레타 궁수 묶음의 장을 "사용자에게 물을 것" 4로 남겼다(HANDOFF §6에도). 옮기지 않았다.
  - L5 `screen.rule`의 줄 나눔 앞 빈칸은 옛 트리 글 조각과 같게 하려면 필요하다(빼면 트리 대조가 다름을 확인). `schema.ts`에 이유 한 줄.
  - 스냅숏·regen 바뀜 없음. `node scripts/release.mjs fast` 통과(227.2초).

## 5단계 손 글 명사형 결과 (2026-12-07)

- 사용자 결정 12-05 1번: 이미 옮긴 2부·3부 장 파일의 손 글을 [U91] 명사형(두괄식 단답형, "~한다"·"~함"·"~합니다" 없음, "~없음"·"~있음" 허용)으로 바꿨다. 시작 전 허용 목록 `snapshot`은 비어 있었다(`snapshotBase` c306577).
- 범위: 할 일 줄·묶음 제목·주의·문단·목록·표·시작 요약·점검 줄·`tree` 글 조각·표시 대체 글(`plain` 줄·`displayTitle`·`plainNotes`) 전부. 범위 밖(6단계까지 예외): 루트판 손 글·`lib/canon/hand-text.ts`·`gold.json`·`training.json` 글·틀(이미 명사형).
- 방법: 한 번 쓰는 `scripts/archive/u91-hand-list-20261207.mjs`가 명사형이 아닌 칸을 찾고(274가지 글, 칸 306개), 손으로 쓴 표 `u91-hand-rewrite-20261207.tsv`(되풀이 꼴 3가지 — 상점 방문·보유 수량·자격 확인 — 만 규칙)를 `u91-hand-apply-20261207.mjs`가 참조 묶음(토큰)·숫자 묶음 같음과 명사형을 확인한 뒤 썼다. 전·후 쌍 전부: `scripts/archive/u91-hand-pairs-20261207.json`. 허용 목록은 `u91-hand-allow-20261207.mjs`(regen = canon-check와 같은 diffs, snapshot = 파일마다 줄 비교로 짝지은 전·후 한 쌍).
- 파일마다 바뀐 칸(줄): 레다 2부 29 · 세오도라 2부 6 · 디트리히 2부 18 · 카이 2부 15 · 3부 238(합 306). 화면 글 스냅숏 바뀐 줄: `leda-2.tasks` 46 · `theodora-2.tasks` 7 · `dietrich-2.tasks` 19 · `cai-2.tasks` 16 · `part3-3.tasks` 268 · `task-labels` 234(줄 수는 파일마다 그대로, 짝 없는 줄 0).
- 허용 목록: `snapshot` 521항목(590쌍, 모두 이유 "[U91] 사용자 결정 12-05 손 글 명사형", canon-chapters-check 6번이 항목마다 전·후 참조·숫자 묶음 같음을 확인). `regen` 1,213(이전 623 + 새 [U91] 590, 이전 항목 중 띄어쓰기 항목 60개는 after가 새 글로 바뀌어 이유 뒤에 [U91]를 덧붙임).
- 새 검사: `canon-chapters-check`가 옮긴 스테이지마다 손 글 전부(`handTexts`, 1,100칸)를 틀 글과 같은 끝맺음 검사(`canon-builds-check` `notNoun`/`nounOnly`, 줄 나눔마다)로 본다. 바꾸기 전 파일로 돌리면 실패함을 확인했다(첫 실패: 레다 2부 `war-inventory-final--b136488b3a` "…마지막 확인 지점입니다."). `docs/user-rules.md` U91 검사 칸을 고쳤다.
- 검사 바꿈: 표시 대체 글이 옛 대체 글과 다르면(이번 바꾸기) 실패 대신 `regen`에 옛·새 글을 정확히 적어야 통과한다(새 대체 id 금지·`displayText` 비교는 그대로). `rules-check` [U60] 이오 기준판 글 단언은 글이 "합치지 않음"으로 바뀌어 "최종 25명 밖이라 디트리히판을 합치지 않음"으로 고쳤다(더 긴 글, 표식 그대로). [U59] "카이판을 기준판"·[U74] "첫 보관 스킵 없이"·[U60] "최종 25명"은 새 글에도 있어 그대로 통과.
- 지킨 것: 참조 토큰·숫자는 칸마다 그대로(도구 검사), 그림 수 기준 감소 없음(canon-read `shifted`), 트리 모양 바뀜 없음(글 조각만 바뀜, `regen`에서 확인). 화면 꼬리말 바꾸기(`lib/display.ts` `verificationTail`)가 걸리던 글은 바꾼 뒤에도 화면 글이 같은 꼬리말을 내게 맞췄다("(1곳)"·"(Game8)"·"초안, 미검증" 그대로, "상점의 고정 해금 날짜: 미확인").
- 끝맺음 검사의 "~요"가 명사 "필요"·"소요"도 잡아, 끝이 "필요"인 글은 "~가 조건"·"필수"·괄호 꼴로 썼다(뜻 같음). 검토 50 L1 뒤 이 명사는 통과하지만 쓴 글은 그대로 둔다.
- 바꾸지 못한 글: 없음. 다만 아래 두 칸은 데이터 글에서 근거 말을 줄였다(화면은 전부터 이 꼴이라 화면 바뀜 없음). 옛 playbook이 7단계에 지워져도 남도록 원래 글과 이유를 적어 둔다(검토 50 L4):
  - 3부 1구간 `p3-stables--02b0fc0a1a`: 원래 글 "원문은 원본+최대 네 복사본을 설명하지만, 버전 1.1.0에서 실제 개수 확인이 필요하다." — 원문(공략) 주장은 원본+최대 네 복사본이고, 게임 버전 1.1.0에서 실제 개수는 직접 확인하지 못했다(확인 필요). 지금 글 "원본+최대 네 복사본(미확인)" — 화면은 `verificationTail`이 이미 이 꼴로 그렸고, 명사형 꼴에는 그 바꾸기가 걸리지 않아 화면 글 그대로 적었다.
  - 레다 2부 `war-no-new-items--903c1a8380`: 원래 글 "직접 완료의 별도 보상 무기 세 종은 예외로 영구 추가된다는 원문 설명입니다." — 원문(공략)의 설명일 뿐 직접 확인하지 않았다. 지금 글 "…예외로 영구 추가(미확인)" — 화면은 전에 "…영구 추가된다(미확인)."였다.
- Fable 검토 50 반영(중간 1·낮음 5, 커밋 51dcb58 뒤):
  - M1 끝맺음 검사(`canon-builds-check` `notNoun`)가 끝의 괄호 묶음 "(…)"·마침표·닫는 괄호를 되풀이해 벗긴 뒤 본다("남지 않는다(altema)"·"~한다(1곳)"·"~열린다(Game8)"을 잡음). 새로 잡힌 3부 손 글 6칸을 고쳤다(전용 최상급 "개방"·선택 장면 "등장(GameWith)"·지도 행동 "사용 가능(1곳)"·2조 "차단(…방위전 발생)…격파(1곳)"·놓친 대화 "자료 있음(단일 출처)"·오로라 길 "사용(1곳)"). 틀 쪽은 `lib/canon/templates/tasks.ts`의 오류 글 조각 하나("…을 내지 않는다(X)" → "…의 이름표 X 없음(X)", 화면에 안 나옴)만 걸렸고 틀 결과 7,941개는 그대로 통과.
  - L1 끝이 다·함·요인 명사(레다·에스메랄다·보관함·필요·소요·중요·개요)는 통과. 자체 시험(`canon-chapters-check` 0-2): 괄호 꼬리·낫표·"~요" 끝맺음은 잡고, 명사형·괄호 꼬리 명사는 통과, 사전 이름 중 끝이 다·함·요인 것은 모두 통과.
  - L2 그림 `alt`도 [U91] 손 글 범위(화면 읽기 글 = 캡션): 남은 두 칸을 캡션과 같게("…상자 내용은 서로 다름"·"제목 화면의 재강림. 하드·캐주얼 유지"), `handTexts`에서 `alt`를 뺌 목록에서 지웠다(참조 글 검사는 그대로 alt를 뺌 — 맨이름 그대로 쓰는 속성 글).
  - L3 어색한 다섯 칸: "일반 아이템은 무료로 다시 합쳐지지 않음"·"진행 중이던 2부를 이어 하는 것이 아님"·"정화·방위에 배치"·"새 저장 파일은 만들지 않음"·"일반 동료 갱신에 드는 추가 파편이 줄어듦".
  - L4 위 두 칸 원래 글·이유. L5 끝 마침표 넷 지움(복사본 줄·궁수 1자루 줄·3부 한정 대화 줄·재강림 설명 끝 줄).
  - 허용 목록: regen +16(새 항목)·15(after 갱신), snapshot은 다시 만듦(기준 c306577, 540항목·609쌍, 이번 바뀐 줄 `part3-3.tasks` 17·`task-labels` 11·레다·디트리히 2부 각 1). 손 글 검사 1,135칸(alt 포함). `node scripts/release.mjs fast` 통과(141.4초). pairs 파일에 새 쌍 8개를 더하고 고친 칸의 새 글을 맞췄다.
- 표본 "전 → 후"(Fable 검토용, 전부는 pairs 파일):
  1. 해당 루트의 첫 2부 완료·스킵 직전이 마지막 확인 지점입니다. → …마지막 확인 지점
  2. {c:leda} 부대의 …수송대를 확인한다. 다른 루트의 물품을 현재 {c:leda} 재고로 세지 않는다. → …수송대 확인. 다른 루트의 물품은 현재 {c:leda} 재고에서 제외
  3. 첫 물품 반입을 고정한 뒤 새 검을 추가해도 일반 아이템은 무료로 다시 합쳐지지 않습니다. → 첫 물품 반입 고정 뒤에는 새 검을 추가해도 일반 아이템 무료 재합치기 없음
  4. (점검) …기존 합격 자격을 확인하고 성장 병종으로 계속 레벨업한다. 새로운 {em:명성}-레벨 목표를 만들지 않는다. … → …기존 합격 자격 확인 후 성장 병종으로 계속 레벨업. 새로운 {em:명성}-레벨 목표 없음. …
  5. 실제 13칸 중 … 본대 11명만 육성한다. {c:fianna}·{c:halvin}은 실제 출격할 때 재개하며, 추가 예비의 유료 훈련·시험은 하지 않는다. → …본대 11명만 육성. …재개, 추가 예비의 유료 훈련·시험 없음
  6. 2부 3장 {c:nathan}의 막타는 {c:creek|chip0}이 친다. 다른 동료의 선공·반격으로 먼저 처치하지 않는다. → …막타는 {c:creek|chip0} 담당. …먼저 처치 금지
  7. 2부에는 연회가 없다. 지원은 1부에서 올린 단계를 그대로 쓴다. … 확인한다. → 2부에는 연회 없음. 지원은 1부에서 올린 단계 그대로 사용. … 확인
  8. 같은 루트 갱신은 3부 영입 전에 끝내 불필요한 유료 융합을 피합니다. → 3부 영입 전 같은 루트 갱신 완료(불필요한 유료 융합 방지)
  9. …마구간 기록을 확인한다. 첫 보관 스킵 없이 2부 1장부터 직접 진행한다. → …마구간 기록 확인. 첫 보관 스킵 없이 2부 1장부터 직접 진행
  10. {c:dietrich} 루트는 보관용 준비가 필요 없다. {c:alexandra}는 {class:wing-soldier} 등 전투 병종으로 키운다. → …보관용 준비 필요 없음. …전투 병종으로 육성
  11. {c:tialla}는 …{skill:bow:B}를 준비한다. {class:dancer} 전환은 3부 자격 이전 뒤이며 현재 {item:리브로|plain}를 먼저 잃지 않는다. → …{skill:bow:B} 준비. {class:dancer} 전환은 3부 자격 이전 뒤, 현재 {item:리브로|plain}는 먼저 잃지 않게 유지
  12. …{item:요창 벤데타}가 들어왔는지 확인하고 보관한다. 스킵 메뉴에서 같은 보상을 무조건 준다고 가정하지 않는다. → …확인 후 보관. …무조건 준다는 가정 금지
  13. {c:cai} 루트에서도 영입한 동료는 {c:cai}판을 기준판으로 고른다(…있다). …재영입 때 융합하지 않는다. → …기준판으로 선택(…있음). …재영입 때 융합 없음
  14. {c:cai}판({class:charioteer|plain})을 기준판으로 고른다. {c:io}는 최종 25명 밖이라 {c:dietrich}판을 합치지 않는다. → …기준판으로 선택. …합치지 않음
  15. 복구는 역참 → 신전 → 마을 순서로 한다. 재건 자재는 … 탐색 파견·재배로도 모은다. → 복구는 역참 → 신전 → 마을 순서. …탐색 파견·재배로도 수집
  16. 인과의 파편은 …정해져 있다. 최종 25명 가운데 …동료만 합친다(altema·GameWith). 25명 밖 동료는 …융합하지 않는다. → …정해져 있음. …동료만 합치기(altema·GameWith). …융합하지 않음
  17. {c:lilian}·{c:peter}·{c:loretta}: …합격률을 확인하고 {class:bow-knight}에 응시한다. {class:forest-knight} 중간 시험·마스터는 생략한다. → …합격률 확인 후 {class:bow-knight}에 응시. …생략
  18. (상점 방문 15줄) 3부 자유탐색에서 …에 처음 들를 때 판매 목록을 연다. 아직 길·상점이 닫혀 있으면 실제로 열린 뒤 방문한다. → …판매 목록 열기. …실제로 열린 뒤 방문
  19. (보유 수량 24줄) {item:그레이트 소드}의 보유 수량을 확인한다. 미보유면 …확보 여부를 결정한다. 이미 보유했으면 추가 구매를 생략한다. → …보유 수량 확인. …확보 여부 결정. …추가 구매 생략
  20. 상점의 고정 해금 날짜는 확인되지 않았다. …반드시 판매된다는 뜻은 아니다. → 상점의 고정 해금 날짜: 미확인. …뜻은 아님
  21. 첫 문을 치는 동안 3조는 둘째 문 주의 장기를 정화하고 4조는 다그시온 길목을 지킨다. → …장기 정화, 4조는 다그시온 길목 방어
  22. (자격 확인 14줄) {c:dietrich}: {class:the-blade}에서 검 사용을 확인한다. 이미 자격을 갖췄으면 반복 시험하지 않는다. → …검 사용 확인. 이미 자격을 갖췄으면 반복 시험 없음
- `node scripts/release.mjs fast` 통과(171.6초). 브라우저 검사(`check`)는 돌리지 않았다(배포 전 한 번).
- Fable 검토 50-2 반영(e610384 뒤): M1-2 괄호 묶음을 벗길 때 그 안 글의 끝맺음도 본다(겹친 괄호는 짝 맞춤·되풀이, L1-2). L1-3 "주요"를 명사 끝 목록에 더함. 자체 시험에 "선택(…있다)"·"확인(…확인한다)."·"준비한다(A(B))"·"확인(A(B 확인한다))"·"주요"를 더했다. 틀 결과 7,941개·손 글 1,135칸 그대로 통과(새로 잡힌 글 없음, 허용 목록 바뀜 없음).

## 5단계 스테이지 6(cai-plan) 결과 (2026-12-07)

- 시작 전 정리는 7988d24(허용 목록 `snapshot` 비움, `snapshotBase` 8ddb1d6). 커밋·Fable 검토 전.
- 옮긴 것: `content/canon/chapters/cai-plan.json`(이전 스크립트가 씀, 장 13개). 묶음 141·할 일 336줄(틀 줄 163·손 글 173, 그중 표시 대체 `plain` 13)·묶음 제목 대체 `displayTitle` 1·묶음 밖 블록 27(시작 요약 `carry` 1·골드 규칙 `gold-rule` 1·장 골드 `gold` 12·점검 `progression` 12·끝 빈 블록 1)·`tree` 블록 4(입수 표 3·구매 링크 1). 이전 스크립트 `--dry-run`에서 141+27블록 모두 같음(시작 요약 1블록은 알고 씀, 아래). `CHAPTER_STAGES`·`CHAPTER_FILES`에 `cai-plan`을 더했다.
- 1부 틀 7개(`lib/canon/templates/tasks.ts`, 틀마다 함수 하나·갈래 조건 3개 이하(셈: 줄 꼴을 고르는 if·삼항만, 인자 값 검사로 던지는 것은 세지 않음 — `service`는 주 꼴을 한 번 고르는 조건 2개 + 훈련 줄 유무 1, Fable 검토 51 L2), 글은 [U91] 명사형, 묶음 제목·주의 글은 손 글): `xp-review`(12묶음 12줄, 인자 level·renown — 같은 장 점검 '다음 시험' 권장 값과 같아야 함을 canon-chapters-check가 봄. 권장 Lv 뒤 조사는 끝자리로 '을/를', Fable 검토 51 L7) · `ready`(17묶음 17줄, 인자 who(+heal·deadline)만: `start` 역할 글 = 루트판 `parts.1.lane`, `deadline` 장 = `parts.1.middleBy`·병종 = 1부 경로 첫 중급직·Lv20. 처음에는 role·cls·chapter를 인자로 적어 루트판과 겹쳤다, Fable 검토 51 M2. 기능 준비·다른 꼴 13줄은 손 글) · `calendar`(10묶음 10줄, 7/10 이야기 점프 1묶음은 손 글) · `exam-dungeon`(9묶음 18줄) · `holiday`(10묶음 20줄, 인자 date) · `watch`(7묶음 7줄 `return`, 인자 date·time. 관전 참가 줄은 관련 기능 글이 묶음마다 달라 손 글) · `service`(24묶음 79줄, 인자 weeks [{date?, reset}]·first·rest = 봉사 신 순서, 이름표 `temple-K`·`training-K`). 이전 스크립트는 옛 줄을 줄 전체 꼴(정규식)로 알아보고 같은 분류·같은 참조·숫자 묶음일 때만 틀 줄로 바꾼다. 옛 트리 대조는 틀을 붙이기 전 손 글로 한다(틀 글은 명사형이라 옛 글과 다름).
- 손 글 [U91] 명사형(사용자 결정 12-05 1번): 210가지 글(칸 321개). 표 `scripts/archive/u91-cai-plan-rewrite-20261207.tsv`를 `u91-hand-apply-20261207.mjs`(쌍 파일 인자 `--pairs=` 더함)로 참조·숫자 묶음 같음·명사형 확인 뒤 썼다. 전·후 쌍: `scripts/archive/u91-cai-plan-pairs-20261207.json`. 끝 마침표는 지웠다. "포함"은 끝맺음 검사가 "~함"으로 잡아 "넣기"로 썼다.
- 바꾸며 근거 말이 바뀐 칸(원래 글 기록, 검토 50 L4와 같은 방식): `recruit-all-cai-nujo-20261114--scout` 원래 "선더 소드 지참은 원래 공략 한 곳에서만 확인됐다." → "선더 소드 지참(원래 공략 한 곳에서만 확인)." 화면은 `verificationTail`로 "지참: 미확인." → "지참(미확인)."([U46] 꼬리말 단언 그대로 통과, 스냅숏 [U91]).
- 1부 골드(그리는 쪽에 갈래를 쌓지 않음, 스테이지 5 L1): 4~12장 9곳은 `gold.json` 카이 글에 꼴 표식만 더해 옛 트리와 같다(인물 칩 `|chip` 27·재료 단추 `{mat:iron-bow|iron-sword:…}` 13·물품 뒤 글 `|+1자루`·`|+2` 20·`{item:차축 부품|plain}` 1·기능 등급 칩 `{skill:bow:C}` 9·`{class:charioteer|plain}` 5·"제외. 2부" 6). 재료 단추 뒤 숫자 앞 한 칸은 물품 뒤 글 규칙(`goldText`)을 재료 단추에도 건 한 줄이다(새 갈래 아님). 맨글이 바뀐 곳은 "궁술C"→"궁술 C"(9)·"제외.2부"→"제외. 2부"(6, 준비 화면은 전부터 띄어 보임)로, 옛 chapter-gold.json·표시 자료 재생성 다른 줄 33개를 regen에 적었다. 준비 화면 골드 표의 "궁술 C" 띄어쓰기는 화면 글 스냅숏 밖이다. 빈 `<small>`(메모 없는 항목)은 옛 HTML에 없지만 골드 표 변환이 작은 글 내용으로 표를 다시 만들어 트리가 같다.
  - gold.json으로 맞출 수 없는 곳은 장 파일 임시 손 글로 지금 화면 꼴을 지켰다: 1~3장(`gold.hand`, 문단 둘) · 5장 예시 문단(`gold.example`). zod는 둘 다 `chapter` 갈래에만·함께 쓰지 않음. 글은 손 글이라 [U91] 명사형으로 바뀜(스냅숏). '사용자에게 물을 것' 5·6.
  - 검사(Fable 검토 51 M3·L3): `hand` 첫 문단 = gold.json 그 장 목표 금액, 둘째 문단 = gold.json 그 장 `notes[0]`(문장 수·문장마다 앞 두 낱말·참조·숫자 묶음 같음, 끝맺음만 다름, canon-chapters-check). 그리는 쪽은 그 장 gold.json 항목·추가 비용이 비어 있지 않으면 `hand`를 거부한다.
- 넓힌 기존 모양(새 블록 종류·`tree` 종류 없음): `progression.text`(표 뒤 문단, 1부 12곳 같은 글) · 지원 집중 줄 `bare`(대상 단추 얼굴 없음, 카이 5장 알렉산드라·이오. 1부 전체로는 이름만 보이는 줄 3곳) · 참조 `{term:문서 주소|글}`(용어 설명 단추 1곳 '메가이라의 장인들', aria-label '글 설명').
- 인계 메모 자리: 옛 playbook 7묶음은 '막타 배분'·'지원 집중'이 주의 줄 사이에 있었다. HTML은 늘 할 일 목록 앞에 그리므로 장 파일은 주의 줄 뒤에 둔다(화면 같음). 다시 만든 playbook 메모 순서가 달라 regen 52(분류·글 자리).
- 영입 묶음 `route`(verify-redesign [U81]이 playbook에서 읽음): `playbookGroups`가 `recruit-all-*` 묶음에 스테이지 루트를 낸다. `canon-chapters-check`가 옛 playbook route와 같은지 본다(카이 6묶음).
- 고친 검사: `canon-builds-check` '교대·투자' 메모 = 루트판 `summaries['1']` 비교를 옮긴 스테이지에서만 빈칸 빼고(옮긴 1부는 장 파일 주의 글이 화면 글이라 숫자 앞을 띄어 씀, 같은 검사의 표시 메모 비교와 같은 방식. 옮기지 않은 스테이지는 정확히 같음, Fable 검토 51 L4). 6단계 할 일: '교대·투자' 주의 줄도 '막타 배분'처럼 루트판 `summaries['1']`에서 그리고 이 예외를 지운다. 표시 대체 줄 3개("지원2"·"명성2·지원1"·"명성10·지원3")는 새 트리 글이 숫자 앞을 띄어 써서(옛 변환) 대체 글을 "지원 2" 꼴로 적었다(화면은 전부터 `displayText`로 띄어 보임).
- 묶음 밖 블록 제목: `stageSource`가 블록 title을 `titleOf`로 푼다(1부 골드 제목 `{c:cai} N장 · 골드` → "카이 N장 · 골드", 옛 값과 같음). 옛 react-content 묶음 title이 h3와 띄어쓰기만 달랐던 곳은 regen 9("( 지원 대화 )"·"명성 3 · 지원 2"·"11/27 까지" 등, 장은 장 파일이 정함). 처음에 "화면에 닿지 않는다"고 적은 30곳 중 날짜 범위 21곳은 틀렸다: 할 일 화면 장 머리 날짜(`components/tasks.tsx` `chapterDates`)가 이 칸을 그대로 보여 5~12장 머리 8줄이 "3/15 ~ 3/15" → "3/15~3/15"로 바뀌었고 [U91]로 잘못 적었다(Fable 검토 51 M1). `titleOf`가 날짜 범위를 옛 title처럼 " ~ "로 내게 고쳐(옛 title 84곳 모두 이 꼴) 그 8줄과 regen 21이 없어졌다. 남은 9곳의 날짜 아닌 띄어쓰기는 `chapterDates`가 읽지 않는다.
- 시작 요약: 옛 HTML 추가 칸의 두 칸 빈칸("세테스  알렉산드라", 스테이지 1에서 미룸)은 루트판 인계 그리기가 한 칸이라 regen 1(인라인 빈칸, 화면 글 같음). 이전 스크립트에 `--allow=<블록>`을 더해 알고 썼다.
- 사용자 규칙과 어긋나는 것(카이 1부 할 일·주의·골드·점검 글 전부를 [U13]·[U42]·[U46]·[U60]으로 봄):
  - 고침 [U13] `ready-cai-noctula--readiness-middle`: "Lv20·브리건드 확인" → "Lv20·전차병 확인". 카이 루트 비마법·비회복은 1·2부 전차병이고 루트판 `cai.json` 녹투라 1부 경로는 투사→전차병이며 같은 8장 다른 중급 줄도 전차병이라 바른 글이 하나로 정해졌다(스냅숏 [U13] 3·체크 칸 글 2). 같은 인물의 12장 기능 줄 "도끼술 B"는 3부 경로 글이라 그대로 두었다.
  - 고침 [U13] `ready-cai-mikaela--readiness-skills`: "상급 자격을 취득해도 물리 성장은 전차병·친밀도 5 탈것을 유지 가능" → "…탈것 유지"(12-05 사용자 결정: 포레스트 나이트 등은 자격만, 2부 끝까지 출격은 전차병. '가능'은 선택으로 읽혀 결정과 어긋남).
  - 어긋나지 않음: 카이·세테스 중급 경기병(루트판 경로의 전차병 앞 경유 병종), 알렉산드라 천익병([U13] 전차병 아님), 리네·티아라·울턴드 프리스트(회복 담당), 누조는 영입·지원 집중 대상(영입 조건 지원 2)·"영입만. 출격·시험·훈련에 쓰지 않음"([U42]), 선더 소드 지참 미확인 꼬리말([U46]), 3부 융합용 파편 보관만([U60], 25명 밖 융합 글 없음), 골드 "포레스트 나이트 자격을 따도 피터르·그자람·미카엘라는 전차병으로 성장"([U13]).
- 허용 목록(Fable 검토 51 반영 뒤): `regen` +1,274·−28(옛 경로 카이 1부 훈련 표 얼굴 [U92] 항목은 옮긴 쪽 비교로 바뀌어 더는 안 나옴), 합 2,475. 새 항목 이유: [U91] 손 글 638·[U91] 1부 틀 439(그중 xp-review 18은 조사 고침 함께)·옛 사본 띄어쓰기 94·인계 메모 자리 52·gold.json 꼴 표식 33·옛 블록 title 9·[U13] 7·장 사이 묶음 옮김 1(`#groupOrder`)·시작 요약 빈칸 1. `snapshot` 634항목(1,040쌍, 짝 없는 줄 0): `cai-1.tasks.txt` [U91] 723·[U91]+조사 고침 9·[U13] 3, `task-labels.txt` [U91] 231·[U91]+조사 고침 9·옛 사본 띄어쓰기 63(처음에 [U91]로 잘못 적음, Fable 검토 51 L1)·[U13] 2(줄 수는 파일마다 그대로). canon-chapters-check 6번이 [U91] 항목의 참조·숫자 묶음 같음을 확인한다.
- 그 밖의 Fable 검토 51 반영: 손 글 "새 장거리 채집이 남지 않게 정리" → "새 장거리 채집 남기지 않기"(L7). 지원 집중 얼굴 섞임은 '사용자에게 물을 것' 7(후보, L6). 도구: `scripts/archive/cai-plan-allow-20261207.mjs regen|snapshot`.
- `node scripts/release.mjs fast` 통과(152.7초, Fable 검토 51 반영 뒤 164.3초). 브라우저 검사(`check`)는 돌리지 않았다(배포 전 한 번).
- 다음 1부 스테이지에서 쓸 것: 틀 7개는 카이 꼴만 맞췄다(다른 루트 꼴이 다르면 그 스테이지에서 이전 스크립트 정규식·틀 인자를 넓히고 [U91] 갈래를 더함). 골드 1~3장·5장 예시는 질문 5·6 답에 따라 같은 방식. 점검 블록 8곳(문단이 표 앞에도 있는 꼴)은 이전 스크립트가 '점검 문단'으로 멈춘다.

## 5단계 스테이지 7(leda-plan) 결과 (2026-12-07)

- 시작 전 정리는 e9c440c(허용 목록 `snapshot` 비움, `snapshotBase` f643c5b). 커밋·Fable 검토 전.
- 옮긴 것: `content/canon/chapters/leda-plan.json`(이전 스크립트가 씀, 장 13개). 묶음 152·할 일 364줄(틀 줄 155·손 글 209, 그중 표시 대체 `plain` 15)·묶음 제목 대체 `displayTitle` 2·묶음 밖 블록 27(시작 요약 1·골드 규칙 1·장 골드 12·점검 12·끝 빈 블록 1)·`tree` 블록 8(입수 표 5·구매 링크 2·스포일러 1). `CHAPTER_STAGES`·`CHAPTER_FILES`에 `leda-plan`을 더했다. 새 ID 0, ID 바뀜 0(`ids-check` 통과).
- 이전 스크립트 `--dry-run`: 152+27블록 중 알고 쓰는 다른 블록 9개만 `--allow`(아래 화면 바뀜), 나머지는 옛 트리와 같음. 스크립트에 더한 것(스테이지 7 줄): 준비도 틀 인자를 who(+heal·deadline)만 내게 고침(스테이지 6은 role·cls·chapter를 낸 뒤 손으로 고쳤다. 시작 줄은 옛 역할 글 = 루트판 `parts.1.lane`일 때만, 마감 줄은 Lv20일 때만), 주간 봉사 일요일 갱신 꼴, 이름 없는 기능 칩 합치기, `HTML_FIX`(leda-04), 지원 대상 얼굴 섞임도 모두 얼굴([U94]), `--allow`를 묶음에도, `--samples=all`.
- 틀(`lib/canon/templates/tasks.ts`): 있던 틀 6개를 그대로 썼다 — `xp-review` 12묶음 12줄 · `ready` 21묶음 21줄(시작 10·마감 11, 기능 준비 11묶음과 하르빈 시작 줄은 꼴이 달라 손 글) · `exam-dungeon` 9묶음 18줄 · `calendar` 9묶음 9줄 · `holiday` 10묶음 20줄 · `watch` 4묶음 4줄(관전 참가 줄은 손 글). 카이 꼴 `service`는 레다 봉사 줄과 꼴이 달라(일요일 갱신 뒤 신전 접수·별표 인물 2명 확인·장 첫날 확인 줄) **새 틀 `service-sunday`** 하나를 더했다: 23묶음 71줄, 인자 opening(장 첫날 확인 줄)·temples(일요일 날짜)·trainings(훈련 줄 날짜, temples 안·같은 순서)·gods(봉사 신 순서, 봉사 줄이 없으면 적지 않음). 갈래 조건은 opening 하나(셈은 스테이지 6과 같음, 인자 검사로 던지는 것은 세지 않음). 훈련 줄 글은 `service`와 한 함수(`trainingLine`). 봉사 신 순서는 정본 자리가 아직 없어(6단계 준비) 인자로 적는다. 틀 갈래 검사(`branches`)에 두 갈래를 더했다.
  - 봉사 신 순서 검사(Fable 검토 53 M1): 레다 21묶음의 `gods`는 모두 크레르 3→주라 3→마스 3, 카이 `service` 24묶음의 `first`·`rest`도 각각 하나뿐인데 대조가 없었다. `canon-chapters-check`가 한 스테이지 안 같은 틀 묶음의 순서 인자(`service` first·rest, `service-sunday` gods)는 모두 같아야 함을 본다(셋째 묶음 마스 2로 바꾸면 실패 확인).
  - 6단계 할 일: 루트판 `builds/<루트>.json`에 봉사 순서 칸(첫 주 목록·남은 목록)을 두고 `service`·`service-sunday`가 그 칸을 읽게 해 장 파일 인자 `first`·`rest`·`gods`를 지운다. 세오도라 1부(스테이지 8)는 셋째 봉사 틀을 만들지 않는다 — 두 틀 인자를 넓히거나 손 글로 둔다.
- 손 글 [U91] 명사형(사용자 결정 12-05 1번): 258가지 글(칸 370개). 그중 45가지는 카이 1부·2부·3부 쌍 파일에 같은 옛 글이 있어 그 새 글을 그대로 썼다. 표 `scripts/archive/u91-leda-plan-rewrite-20261207.tsv` → `u91-hand-apply-20261207.mjs`(참조·숫자 묶음 같음·명사형 확인), 전·후 쌍 `scripts/archive/u91-leda-plan-pairs-20261207.json`. 참조 토큰 안 글이라 도구가 막는 한 칸(`dated-leda-dietrich-finish` 강조 `{em:수락을 마지막 주까지 미루지 않는다.}` → `{em:…미루지 않음}`)은 먼저 장 파일에서 고쳤다. 표시 대체 줄 2개("지원2"·"지원3·명성10")는 새 트리 글처럼 숫자 앞을 띄어 적었다(스테이지 6과 같음, 화면은 전부터 `displayText`로 띄어 보임).
  - 근거 꼬리말: 제스터–레다 명성 10 줄(`recruit-all-leda-jester-20261112--renown10-20261114`)은 원래 "…본 기록은 아직 확인되지 않았다." → "…본 기록: 미확인"(화면은 전부터 `verificationTail`이 같은 꼴로 그림, 3부 '상점의 고정 해금 날짜: 미확인'과 같음). 그래서 `rules-check` [U46]의 자료 단언을 `/기록: 미확인$/`로 바꿨다(옛 꼴 갈래는 장 파일에 없어 지움, Fable 검토 53 L1. 화면 글 '미확인' 단언은 그대로). 누조 선더 소드 줄은 카이와 같은 "(원래 공략 한 곳에서만 확인)"(화면 "(미확인)"), 제스터 합류 줄은 "(출처 한 곳)" 그대로(화면 "(미확인)").
  - `rules-check` [U74] 단언 글('진행 중인 디트리히 2부 저장을 먼저 완료')이 남게 레다 뒤 이동 줄을 "…2부 저장을 먼저 완료"로 썼다.
- 1부 골드: 4~12장 9곳은 `gold.json` 레다 글에 꼴 표식만 더해 옛 트리와 같다(인물 칩 `|chip` 피아나·이니오니·알렉산드라·12장 누조, 물품 뒤 글 `|+1자루`·`|+2자루`·`|+2`·`|+1개`, 기능 등급 칩 `{skill:bow:C}`, 12장 누조 줄 `{item:철의 활|plain}`, "제외. 2부"). gold.json 48줄. 맨글이 바뀐 곳은 '궁술C'→'궁술 C'·'제외.2부'→'제외. 2부'(옛 chapter-gold.json·표시 자료 regen 33).
  - [U93] 1~3장: `gold-leda-01~03`은 `{type:'gold', chapter}`만(이전 스크립트가 장 번호만 냄). 화면은 카이 1부와 같은 표 꼴("지출 전 권장 최소 0G"·빈 표 머리·gold.json 안내 두 문단, 목표 0G라 유지 줄 없음).
  - [U93] 5장 예시 줄: 옛 예시 표(피아나 영입용 3,000G · "만 지급했다면 10,400G부터 유지하면 됩니다.", 피아나 칩 그림 1개)를 지웠다(장 파일에 `example` 없음).
  - 12장 '해당할 때만 추가' 누조 줄 메모 "기본 1,500G×3개"의 금액이 옛 HTML에서는 맨글, 새 그림은 금액 표식(같은 글의 11장 표 메모와 같은 꼴, 화면 글 같음, regen 3).
- [U94] 지원 대상: 장 파일 지원 집중 줄에 `bare`가 없다(레다 5장 알렉산드라·7장 하르빈 단추). 대상 얼굴은 화면 부품이 12-07 배포(Fable 검토 52)부터 이미 그려 이번 스테이지 스냅숏 바뀜은 없다. 레다 1부 5장 `leda-03`의 지원 집중 줄은 대상 칸이 비어 있어(옛 HTML 그대로 "필요한 전열·회복 인물의 요구 지원부터 만들기") zod `targets`의 최소 1개를 풀었다(넓힌 기존 모양, 새 블록 아님). 대신 `canon-chapters-check`가 빈 대상 칸은 줄 글에 인물 참조(`{c:}`)가 없을 때만 허용한다(Fable 검토 53 L2, 그 줄에 `{c:mu}`를 넣으면 실패 확인).
- 옛 HTML 고침(이전 스크립트가 표식을 알 수 없어 멈춘 두 곳, 화면 글 같음, `--allow`·regen 34):
  - `entry-leda-boons` 주의 줄: 이름 없는 기능 칩(검 그림만) 뒤 맨글 '검술' → 칩 하나 `{skill:sword}`(그림 수 같음). 기능 이름이 칩 안에 들어가 다른 기능 칩과 같은 모양이 된다 — 조금 보이는 바뀜(기존 칩 모양, 새 꼴 표식을 만들지 않음, Fable 검토 53 L3).
  - `leda-04`: '선더 소드 교환은…' 할 일의 물품 굵은 글이 닫히지 않아 뒤 할 일·주의 줄·그림까지 굵은 물품 글로 감쌌다. 물품 이름 뒤에서 닫는다(이전 스크립트 `HTML_FIX`). 옛 화면에서 굵게 보이던 그 할 일 글·재료 주의 줄("태양 열매 10·유나메이 1·뇌석 4…")·탐색 그림 설명의 굵기가 풀린다 — 보이는 바뀜(글은 같음, Fable 검토 53 L4).
  - regen 이유는 바뀐 칸에만 붙인다(Fable 검토 53 L7): 기능 칩 이유는 '검술'이 든 칸 2개, 굵은 글 이유는 그 할 일과 감싸였던 주의 줄·그림 칸 33개. 같은 블록의 다른 줄(예: '크레르 할인… 진행', 교환소·공연 할 일)은 [U91]만.
- 계획 메모 확인: ① playbook 글이 화면 글과 실제로 달랐던 줄은 레다 1부에서 `team-leda-halvin-material--2` 하나('탈보스 남도(Talbos South Road)', 화면 트리 글은 b4e6a86 11-15 같은 말 괄호 [U31]로 이미 뺌, git log -S로 화면 글이 새것 확인. 장 파일은 화면 글로 옮김, regen·스냅숏에 이유). 제스터 합류·12장 영입·누조 스카우트 줄은 표시 대체(`plain`)라 화면은 전부터 대체 글이었다. ② 병종 칩이 든 블록 제목 regen: 레다 1부는 띄어쓰기 말고는 없음(세오도라 1부 몫). ③ `recruit-all-*` 7묶음 `route`는 `canon-chapters-check`가 옛 playbook과 같음을 확인([U81] verify-redesign). ④ 장 사이 묶음 옮김(`#groupOrder`·`#chapterOf`) 0. ⑤ 훈련 표 22묶음은 `templates/training.ts` 그대로(훈련 `lock` 통과, 옛 경로 [U92] 얼굴 regen 46항목은 옮긴 쪽 비교로 바뀌어 지움).
- 사용자 규칙 대조(레다 1부 할 일·주의·골드·점검 글 전부, 최종 25명 밖 인물이 나오는 줄 58개를 따로 봄): 어긋남 없음, 고친 글 없음. [U13]은 카이 루트만이라 밖. [U42]: 하르빈은 이야기 주력 8명(육성 유지)이라 9~12장 실제 출격·중급·기능 준비 맞음, 사란은 "회복·기능 예비로 보관, 추가 전직 요구 없음", 누조는 영입 재료(철의 활)만. [U60]: 레다 1부에 융합 글 없음. [U46]·[U52]: 제스터–레다 명성 10·누조 선더 소드·제스터 C 열림 모두 화면 '미확인'. [U74]: 레다 뒤 디트리히 1부 시작 전 진행 중인 디트리히 2부 저장 먼저 완료. [U81]: 지원 대화용 영입 7묶음 route 그대로. [U21]: 12장 연회 반복·2부 연회 없음 그대로.
- 이름 잘못 읽음(Fable 검토 53 L5): 옛 변환의 이름 맞추기가 "나타난"·"나타나면"의 '나타'를 인물 나타(`{c:nezha}`)로 읽은 두 칸(`leda-02` 지원 준비 줄, `team-leda-inyoni`)을 맨글로 고쳤다. 맨이름 찾기(`lib/canon/names.ts` `bareNames`)가 '나타' 바로 뒤 나·난·낸·났·내·날이면 이름으로 보지 않게 했다(동사 "나타나다"). 트리·playbook 재생성·화면 글 스냅숏 모두 같아 허용 목록 바뀜 없음(참조 수만 −2). 쌍 파일의 옛 쪽 글은 기록이라 `{c:nezha}` 그대로.
- 허용 목록: `regen` +1,431·−46(옛 경로 레다 1부 훈련 표 얼굴 [U92] 항목), 합 3,898. 새 항목 이유: [U91] 손 글 741·[U91] 1부 틀 393(service-sunday 210·holiday 70·exam-dungeon 36·calendar 36·xp-review 33(그중 18은 Lv5·Lv35 조사 고침 함께)·watch 8)·옛 사본 띄어쓰기 107·인계 메모 자리 65·[U93] 48·옛 HTML 고침 35(기능 칩 2·굵은 글 33)·gold.json 꼴 표식 33·옛 블록 title 6(장 머리 날짜는 날짜만 뽑아 같음)·12장 골드 금액 표식 3. `snapshot` 704항목(1,084줄): `leda-1.tasks.txt` [U91] 732·[U93] 18(1~3장 표 꼴 줄·5장 예시 표 줄·글 줄 수·그림 수), `task-labels.txt` [U91] 278·옛 사본 띄어쓰기 56(줄 수 그대로). canon-chapters-check 6번이 [U91] 항목의 참조·숫자 묶음 같음을 확인한다. 도구: `scripts/archive/leda-plan-allow-20261207.mjs regen|snapshot`.
- `node scripts/release.mjs fast` 통과(151.7초). 브라우저 검사(`check`)는 돌리지 않았다(배포 전 한 번).
- Fable 검토 53 반영(f2a732b 뒤, 중간 1·낮음 7): 위 M1·L1~L5·L7 칸, HANDOFF 글(L6: "장 파일 bare 없음" → "지원 집중 줄 bare 없음", 막타 배분 `bare` 목록은 있음). 반영 뒤 `node scripts/release.mjs fast` 통과(179.0초).
- 다음 1부 스테이지(`theodora-plan`)에서 쓸 것: 봉사 줄 꼴이 카이(`service`)·레다(`service-sunday`)와 또 다르면 셋째 틀을 만들지 않고 두 틀 인자를 넓히거나 손 글로 둔다. 1~3장·5장 골드는 장 번호만. 점검 블록 문단이 표 앞에도 있는 꼴은 이전 스크립트가 '점검 문단'으로 멈춘다(레다 1부에는 없었음).

## 5단계 스테이지 8(theodora-plan) 결과 (2026-12-07)

- 시작 전 정리는 48869cd(허용 목록 `snapshot` 비움, `snapshotBase` ab874f9). 커밋·Fable 검토 전.
- 옮긴 것: `content/canon/chapters/theodora-plan.json`(이전 스크립트가 씀, 장 13개). 묶음 153·할 일 443줄(틀 줄 108·손 글 335, 그중 표시 대체 `plain` 18)·묶음 제목 대체 `displayTitle` 4·주의 대체 `plainNotes` 1·묶음 밖 블록 27(시작 요약 1·골드 규칙 1·장 골드 12·점검 12·끝 빈 블록 1)·`tree` 블록 4(입수 표 3·구매 링크 1). `CHAPTER_STAGES`·`CHAPTER_FILES`에 `theodora-plan`을 더했다. 새 ID 0, ID 바뀜 0(`ids-check` 통과).
- 이전 스크립트 `--dry-run`: 153+27블록 중 알고 쓰는 다른 블록 7개만 `--allow`(prep-boons·theo-03·theo-07·theo-08·gold-theodora-01~03, 아래), 나머지는 옛 트리와 같음. 스크립트에 더한 것(스테이지 8 줄): service-sunday 넘김 문장 없는 꼴, 점검 표 앞 문단, 그림 없는 기능 칩·선물 표식·다른 이름 물품 고침(세오도라 1부만 켬), `--gold-markup`.
- 틀: 있던 틀 4개 — `xp-review` 3묶음 3줄(세오도라 4~12장 중 9묶음은 꼴이 달라 손 글) · `ready` 11묶음 11줄 · `exam-dungeon` 9묶음 18줄 · `service-sunday` 17묶음 76줄. 세오도라 봉사 줄은 레다 꼴에서 끝 문장('자유행동 없으면 넘김')만 없어 **셋째 봉사 틀을 만들지 않고** `service-sunday`에 인자 `pass`(없음 = 그 문장 냄, 거짓 = 안 냄)를 더했다. 갈래 조건 opening·pass 둘, 값 검사(참·봉사 줄 없는 pass)는 던짐, 갈래 인자(`branches`)에 세오도라 꼴을 더함. 봉사 신 순서(크레르 1→칼라 3→크레르 3, 셋째 크레르 3만 그림 없는 `bare`)는 17묶음 모두 같다(스테이지 7 검사). 관전 귀환 줄은 카이·레다 꼴과 문장이 달라 손 글(watch 인자 넓히지 않음). 로레타·시로코·단테·리네 중급 마감 4줄은 루트판 마감('1부 종료 전')과 장 번호가 달라 틀이 던져 손 글로 남았다('사용자에게 물을 것' 8).
- 손 글 [U91] 명사형: 383가지 글(칸 506개). 그중 41가지는 앞 스테이지 쌍 파일의 새 글을 그대로 썼다. 표 `scripts/archive/u91-theodora-plan-rewrite-20261207.tsv` → `u91-hand-apply-20261207.mjs`(참조·숫자 묶음 같음·명사형 확인), 전·후 쌍 `scripts/archive/u91-theodora-plan-pairs-20261207.json`. 근거 꼬리말: 누조 선더 소드 줄은 카이·레다와 같은 "(원래 공략 한 곳에서만 확인)"(화면 "(미확인)", `rules-check` [U46] 통과), 시로코 의뢰 줄 "명성 5 도달 장: 미확인". 표시 대체 줄 2개는 숫자 앞을 띄어 적었다(스테이지 6·7과 같음). 화면 글 단언 둘을 새 글로 고쳤다: `rules-check` [U46] 여관 식사 "…서로 지원 상승", `verify` 연회 반복 "…외전도 영입도 하지 않음".
- 넓힌 기존 모양(새 블록 종류 없음): 점검 `progression.lead`(표 앞 문단, 세오도라 1부 5~12장 8곳, 손 글이라 명사형) · 물품 꼴 표식 `|gift`(선물 그림+이름 span, theo-03 한 곳, 옛 모양 그대로).
- 1부 골드: 4~12장 9곳은 `--gold-markup`이 옛 HTML 꼴 표식을 `gold.json` 세오도라 글에 옮겼다(글자·띄어쓰기는 gold.json 그대로, 95칸: 인물 칩·`{renown:N}`·`{n:지원 N}`·`{em:명성}`·물품 뒤 글·기능 등급 칩·재료 단추). 12장 '뒤10/24'는 옛 화면처럼 한 칸 띄웠다. 옛 HTML의 줄 나눔: 메모는 gold.json 글 속 줄바꿈 글자(세오도라 20칸, 옛 할 일 화면 자리 그대로)로, 이름은 그리는 쪽 규칙(`goldLabelBreaks`: ' 뒤 · ' 뒤, 옛 1부·3부 이름 칸 모두 이 자리)으로 낸다. 처음에는 메모도 '…다.' 문장 뒤 규칙으로 냈으나 끝맺음에 기대는 규칙이라 6단계 gold.json 명사형 바꾸기에서 깨지고, 옛 줄 나눔 없는 3칸에 줄 나눔이 생겨 바꿨다(Fable 검토 54 M2, 아래). 끝맺음 없이 문장 경계만으로 내는 규칙은 옛 자리와 맞지 않음을 확인했다(옛 1부·3부 골드 메모의 문장 경계 238곳 중 줄 나눔 25곳이 모두 '…다.' 뒤이고 '…때만.'·'…G.' 등 뒤는 0곳, '…다.' 뒤인데 줄 나눔 없는 곳 3곳 — 앞 문장 길이 기준도 가장 나은 값에서 16곳 어긋남). 맨글이 바뀐 곳: '궁술C'→'궁술 C'·'명성6'→'명성 6'·'지원3'→'지원 3'·메모 줄바꿈 글자(옛 chapter-gold.json·표시 자료 regen 98, 재료와 구매 탭 조건 칩 26줄이 띄어 보임).
  - [U93] 1~3장: `gold-theodora-01~03`은 장 번호만. 화면은 카이·레다 1부와 같은 표 꼴(0G 유지 줄 없음). 세오도라 5장에는 예시 줄이 없었다.
- [U94]: 지원 집중 줄에 `bare` 없음. theo-07 알렉산드라 대상 얼굴은 화면 부품이 12-07부터 그려 스냅숏 바뀜 없음(그림 수 기준만 +1). theo-08(9장)·theo-10(11장) 지원 집중 줄은 대상 칸이 비고 글이 "이미 영입한 단테·리네·시로코·로레타는 제외"(뺄 인물)라('사용자에게 물을 것' 9), 스테이지 7 빈 대상 검사에 이 절만 빼는 예외(`EXCLUDED_ONLY`)를 더했다.
- 옛 HTML 고침(이전 스크립트가 멈춘 곳, `--allow`·regen 8·스냅숏 9): ① prep-boons 그림 없는 기능 칩 '백마술'(사이트에 하나뿐) → 그림 있는 칩(기능 그림 +1, 보이는 바뀜) ② theo-03 선물 '두 자루 생선칼' → 사전 이름 '한 쌍의 회칼'([U49] 한 이름, 다른 화면과 같음, 선물 그림·모양 그대로) ③ theo-08 '코샤루가' → 사전 이름 '코샬루 가아'(도감 확정 표기, 같은 화면 다다오 줄과 같음. 굵은 글 1곳·같은 장 맨글 2곳).
- 장 안 묶음 자리: 장 파일 순서(= 옛 화면 순서)가 옛 HTML 블록 순서와 다른 곳이 셋이다 — `ready-theodora-dante`(옛 HTML 8장 묶음 사이 → 7장 끝), 11장 영입 묶음 다섯(부카·세테스·피아나·자스민·마지데, 옛 순서에서는 theo-12·연회 반복 묶음 뒤), `recruit-all-theodora-tialla-plan-20261112`(옛 HTML 167번째, 12장 뒤 → 11장 끝). 장 사이 옮김 `#chapterOf` 0, playbook `#groupOrder` 1. 첫째 때문에 8장 점검 블록 자리 id가 79→80, 셋째 때문에 12장 점검이 148→149로 밀려, `canon-chapters-check`가 같은 장·같은 제목의 이름 없는 블록 하나로 짝짓고 regen `#sourceId`에 옛·새 id를 적게 했다(화면 글 같음).
- 계획 메모 확인: ① playbook 글이 화면 글과 달랐던 4줄(`ready-theodora-{loretta,sirocco,dante,ninae}--readiness-start`)은 장 파일이 화면 글(스테이지 1 메모: 화면 글이 새것) — regen·체크 칸 글 스냅숏 4줄에 이유. ② 병종 칩이 든 블록 제목: 띄어쓰기 말고 다른 것 없음(옛 블록 title regen 32). ③ `recruit-all-*` 14묶음 route는 옛 playbook과 같음([U81]). ④ 훈련 표는 `templates/training.ts` 그대로(옛 경로 [U92] 얼굴 regen 8항목은 옮긴 쪽 비교로 바뀌어 지움). ⑤ 인계 메모 자리: '지원 집중'이 맨 앞이던 묶음도 있어 도구가 옛·새 메모 순서가 다른 묶음을 셈(regen 105).
- 사용자 규칙 대조(세오도라 1부 할 일·주의·골드·점검 글 전부, 최종 25명·이야기 주력 8명 밖 인물이 육성 낱말과 함께 나오는 줄을 따로 봄): 고친 글 없음. [U42]: 지원 대화용 영입은 "투자 없음", 이오는 표시 제목에서 이미 빠짐(`prep-mount-recruits` 표시 대체 "알렉산드라 보관용"). [U60]: 융합 글 없음. [U46]: 선더 소드·명성 5 도달 장 화면 '미확인'. [U21]: 12장 연회 반복·외전은 마지막 회차만. [U81]: 영입 명단 27명. 어긋남 의심 1건(규칙이 아닌 자료끼리)은 '사용자에게 물을 것' 8.
- 허용 목록(Fable 검토 54 반영 뒤): `regen` +1,755·−8, 합 5,645. 새 항목 이유: [U91] 손 글 1,116·[U91] 1부 틀 233(service-sunday 188·exam-dungeon 36·xp-review 9)·옛 사본 띄어쓰기 122·인계 메모 자리 105·gold.json 꼴 표식 98·[U93] 36·옛 블록 title 32·옛 HTML 고침 8·장소 이름 2·자리 id 2·묶음 자리 1. `snapshot` 991항목(1,379쌍+짝 없는 줄 5): `theodora-1.tasks.txt`·`task-labels.txt` [U91] 1,251·옛 사본 띄어쓰기 71·[U93] 16(1~3장 표 꼴)·옛 HTML 고침 9·화면 글이 새것 4·장소 이름 2, `theodora-1.materials.txt` 조건 칩 띄어쓰기 26. 도구: `scripts/archive/theodora-plan-allow-20261207.mjs regen|snapshot`.
- `node scripts/release.mjs fast` 통과(169.4초). 브라우저 검사(`check`)는 돌리지 않았다(배포 전 한 번).
- Fable 검토 54 반영(48e25d8 뒤, 중간 3·낮음 5):
  - M1 같은 옛 문장이 묶음마다 다른 새 글로 바뀐 곳 4가지(27쌍)를 한 글로 맞췄다: 달력 "…그 표시를 우선", 관전 "…이며 정확한 보너스 수치는 실제 화면 기준", 관전 귀환 "…남은 이동 턴을 확인한 뒤 원정", 군비증강 "…부족분만 수집"(장 파일 18칸·표·쌍 파일). `u91-hand-apply-20261207.mjs`에 검사를 더했다: 문장(줄 나눔·' · '·마침표·', '·'이며 ' 뒤)마다 짝지어 참조·숫자를 자리표로 바꾼 옛 꼴 하나에 새 꼴이 둘 이상이면 문제(고치기 전 쌍 파일로 4가지 모두 잡음, 고친 뒤 0).
  - M2 골드 메모 줄 나눔을 끝맺음 규칙('…다.' 뒤)에서 gold.json 글 속 줄바꿈 글자로 바꿨다(위 1부 골드 칸). 그래서 처음 판에서 줄 나눔이 새로 생기던 배포된 세 칸 — 레다 1부 11장 골드 '누조 영입용 철의 활 3개' 줄 메모("…11장에 산다. 이미 보유하면 제외."), 3부 1구간 골드 '초기 재건자재 10개 준비용' 줄 메모("…총액이 아니다. 가진 자재는 제외."), 3부 3구간 골드 '활 인물 보우 나이트 2단계 시험(1명당)' 줄 메모("…따로 센다. 마스터 아치를 건너뛰면 필요 없다.") — 은 이제 바뀌지 않는다(regen 11 지움). `canon-gold-check` 자체 시험: 세오도라 5장 로레타 영입 메모(세 문장) 줄 나눔 2, 롱 보우 메모('…때만.' 뒤) 0, 이름 칸 '… 뒤 · ' 뒤 1, ' · ' 없는 '뒤'는 나누지 않음.
  - M3 질문 8을 쉬운 말로 다시 썼다. 원래 공략(`archive/`)에 네 사람 마감이 없어(P09) 추천은 "지금대로(미확인)", 셋째 선택지에 묶음 제목 넷이 바뀜을 적었다.
  - L1 자리 id·묶음 자리 이유(위 '장 안 묶음 자리', regen 이유, `canon-chapters-check` 주석). L2 빈 대상 줄은 9장 theo-08·11장 theo-10 둘(주석·문서), 후보 질문 9. L3 봉사 신 `bare`는 셋째만. L4 장소 이름 '코샤루 호수' → '코샬루 호수'(영입 정본 `recruits.json`·옛 자료 다수와 같은 표기, 5장 할 일 한 칸, regen 2·스냅숏 2). L5 티아라 영입 주의 "…{gold:3000} 모두 필요".
  - `node scripts/release.mjs fast` 통과(230.6초).
- 다음 1부 스테이지(`dietrich-plan`)에서 쓸 것: 1부 골드는 `--gold-markup`으로 꼴 표식을 gold.json에 옮긴다(줄 나눔은 그리는 쪽 규칙). 봉사 줄 꼴이 또 다르면 `service`·`service-sunday` 인자를 넓히거나 손 글. 점검 표 앞 문단은 `lead`.

## 5단계 스테이지 9(dietrich-plan) 결과 (2026-12-07)

- 시작 전 정리 없음(새 방식: 스테이지 8과 함께 마지막에 한 번 배포, `snapshotBase` ab874f9 그대로, 허용 목록에 스테이지 8 항목이 남아 있음). 커밋·Fable 검토 전.
- 옮긴 것: `content/canon/chapters/dietrich-plan.json`(이전 스크립트가 씀, 장 13개). 묶음 175·할 일 440줄(틀 줄 155·손 글 285, 그중 표시 대체 `plain` 17)·묶음 제목 대체 2·묶음 밖 블록 27·`tree` 블록 5. `CHAPTER_STAGES`·`CHAPTER_FILES`에 더함. 새 ID 0, ID 바뀜 0.
- 이전 스크립트 `--dry-run`: 알고 쓰는 다른 블록 7개만 `--allow` — `gold-dietrich-01~03`([U93] 1~3장 표 꼴), `di-02`([U94] 이오 얼굴, 화면은 12-07부터 이미 얼굴), `miss-di05-fabio-chain`·`miss-di10-fabio-chain`·`miss-di12-answerer`(막타 배분: 옛 HTML은 파비오 첫 링크만 그림이 없고 같은 줄 다른 링크는 그림 — 그림 있는 링크로도 나오는 인물은 `bare`에 넣지 않아 둘 다 얼굴, 인물 그림 +1). `--gold-markup`의 메모 칸 고르기를 `small.gold-item-note`로 고침(디트리히 6장 재료 단추 안 '위치' small을 메모로 잘못 집음).
- 틀: 있던 틀 7개 — `xp-review` 12묶음 12줄 · `ready` 21묶음 21줄 · `exam-dungeon` 9묶음 18줄 · `calendar` 9묶음 9줄 · `service-sunday` 20묶음 69줄 · `holiday` 10묶음 20줄 · `watch` 6묶음 6줄. 디트리히 봉사 줄은 봉사 신 순서 앞에 '남은 '이 붙어 **넷째 봉사 틀 대신** `service-sunday` 인자 `left`(참 = '남은 ')를 더함. 갈래 조건 opening·pass·left 셋(조건 3개 한도 안).
- 손 글 [U91] 명사형: 335가지 글(칸 482개). 그중 60가지는 앞 스테이지 쌍 파일의 새 글을 그대로 썼다. 표 `scripts/archive/u91-dietrich-plan-rewrite-20261207.tsv`, 쌍 `u91-dietrich-plan-pairs-20261207.json`. 앞 스테이지와 같은 옛 문장 꼴은 같은 새 꼴(어긋남 0 확인). 표시 대체 줄 '지원3'·'끝냈으면11/27'·'{c:dietrich}1부'·'보상5,000'은 숫자 앞을 띄어 적음.
- 고친 검사: `canon-chapters-check` 표시 대체 줄 대조가 금액 뒤 조사 앞 빈칸('8,000G 로' ⇄ '8,000G로')을 빼고 비교(옛 변환이 금액 span 뒤에 넣는 빈칸, 화면은 대체 글 그대로).
- 1부 골드: 4~12장 9곳은 `--gold-markup`이 꼴 표식을 `gold.json` 디트리히 글에 옮김(옛 HTML에 메모 줄 나눔 없음). 맨글 바뀜은 '궁술C'→'궁술 C'·'지원3'→'지원 3'(regen 31).
- 허용 목록: `regen` 합 7,116(스테이지 9 이유: [U91] 손 글 908·1부 틀 391·옛 사본 띄어쓰기 109·인계 메모 자리 89·[U93] 36·gold.json 꼴 표식 31·옛 블록 title 20·묶음 자리 1·자리 id 1). `snapshot` 1,835항목(스테이지 9: [U91] 1,198·옛 사본 띄어쓰기 52·[U93] 16). 도구 `scripts/archive/dietrich-plan-allow-20261207.mjs regen|snapshot`(스테이지 8 항목은 이유를 그대로 둠).
- 사용자 규칙 대조는 Fable 마지막 검토 때 함께 본다(바뀐 뜻 없음: 명사형·띄어쓰기·꼴 표식만).
- `node scripts/release.mjs fast` 통과(148.9초).

## 6단계 작업 계획 (2026-12-07, 작성 세션 Opus)

조사(읽기만, 작업 트리 2198ce6): 앱은 `react-content.json`을 직접 읽지 않고 `react-content.json` → `display-parity.json` → `derived/presentation.json`(`parity.{prep,exam,budgets,teamSections,notices,materials}`) 사슬을 읽는다(`scripts/derive-checklist.mjs`가 만듦). 6단계는 앱이 이 사슬 대신 `content/canon/`을 읽게 하는 일이다. 화면 디자인은 바꾸지 않는다. 대조는 탭 스냅숏(`*-{1,2}.prep.txt`·`part3-3.prep.txt`·`*.materials.txt`·`team.spells.txt`·`team.sheets.txt`·`*-1.tasks.txt`·`task-labels.txt`).

| # | 대상 | 지금 읽는 것 | 바꿀 것 |
|---|---|---|---|
| 6-1 | 봉사 순서(할 일 틀·준비 탭) | 장 파일 틀 인자 `service.first`·`service-sunday.gods/left`, 준비 탭 `content/data/god-service-plan.json` `priority`·`routes[r].queue`(같은 순서를 글로 한 번 더) | 루트판 `builds/<루트>.json`에 `service`(`gods`·`left`, 카이는 `first`)를 두고 틀·준비 탭이 그 칸을 읽는다. 장 파일 인자 `first`·`gods`·`left`를 지운다. `god-service-plan.json`의 `queue` 글은 그 칸에서 그린다(그 밖의 칸은 그대로 — 7단계 삭제 목록에 없음). 검사: 루트판 칸 = 옛 queue 글, 스테이지 7 같은 순서 검사는 칸이 하나라 지움 |
| 6-2 | '교대·투자' 주의 줄(1부 장 파일) | 장 파일 손 글 + `canon-builds-check` 빈칸 빼기 예외(`squash`) | '막타 배분'처럼 루트판 `roster.summaries['1']`에서 그린다(장 파일엔 블록 표시만). 예외를 지운다 |
| 6-3 | 준비 탭 '장을 넘기기 전' 3줄·2·3부 식사 글 | `presentation.parity.prep` 트리를 h3로 찾음(`lib/prep.ts:46-60`) | `content/canon/prep.json`(루트×부 글, 참조 글)로 옮기고 `lib/prep.ts`가 읽는다 |
| 6-4 | 시험 안내 서랍(`notes/exam.md`) | `presentation.parity.exam` 트리(`lib/documents.ts:19-22`) | `content/canon/docs/exam.json`(정해진 블록: 제목·문단·목록·표, 참조 글)로 옮기고 그리는 쪽은 블록 → 같은 트리 |
| 6-5 | 재료와 구매 탭 골드 표 아래 공유 안내 | `presentation.parity.notices` | `gold.json`(또는 `content/canon/prep.json`)의 안내 글 칸 |
| 6-6 | 팀 '백마술' 탭 백마술 책 | `presentation.parity.teamSections.spells` 트리(`views.ts:177`) | `team.json` `spells`(블록)로 옮김. `team-white-spells.json`·`team-white-highlights.json`은 yuphas 검사 2곳만 읽음 → 그 검사가 정본을 읽게 |
| 6-7 | [U91] 명사형 | 6단계까지 예외였던 루트판 손 글(걸린 칸 597·서로 다른 글 약 266), `gold.json` 글(166칸·약 60가지, 1~3장 안내는 "4장 골드 표부터 적립 준비" 꼴 — 검토 52 L8), `training.json` 2칸, `lib/canon/hand-text.ts`(대부분 필요 없어짐) | 스테이지 6~9와 같은 표·적용 도구 방식(같은 옛 문장 꼴 = 같은 새 꼴), 끝나면 `canon-builds-check`의 예외를 지우고 루트판·gold.json·training.json 글 전부를 끝맺음 검사. 옮긴 글(6-3~6-6)도 같은 검사 |
| 6-8 | `materialsTree`(`parity.materials`) | 만들기만 하고 아무도 안 씀 | 지움 |
| 6-9 | 예산 문서(`notes/<루트>-budget.md`, `parity.budgets`) | 여는 단추 없음·스냅숏 밖 | 7단계에 지움(화면에 닿지 않음, 지우기 전 링크 0 확인) |

- 순서: 6-8 → 6-1 → 6-2 → 6-3 → 6-5 → 6-4 → 6-6 → 6-7(글 바꾸기는 자리를 옮긴 뒤 한 번에). 할 일 하나마다 `fast`·커밋.
- 스냅숏: 6-1~6-6·6-8은 0줄 목표(같은 트리). 6-7은 [U91] 바뀜만(허용 목록 `snapshot`에 이유).
- 범위 밖(그대로 둠): `recruit-materials.json`·`boon-catalog.json`·`weekly-support.json`·`yuphas-classes.json`(정본 사전 밖 공용 자료, 7단계 삭제 목록에 없음).
- 7단계로 넘김: `derived/documents`·`reference-documents`·`final25`·`people-display`(앱 부품이 읽음, 대체 필요 여부는 7단계 시작 때 확인).

## 6단계 결과 (2026-12-07, 진행 중)

- 6-8: `lib/secondary.ts`의 쓰지 않는 `materialsTree` 제거(b47bbbb).
- 6-1: 루트판 `builds/<루트>.json`에 `service`(세오도라·레다·디트리히 `gods`(디트리히 `left`), 카이 `first`·`rest`) — zod `GodStep`·gods 또는 first·rest 하나. 틀 `service`·`service-sunday`가 루트판 칸을 읽고 장 파일 인자 108개를 지움. 틀 갈래 인자에 `route`를 적음(루트판이 정함). 스테이지 7 '같은 순서' 검사는 '장 파일에 순서 인자가 남으면 실패'로 바꿈. 준비 탭 이번 루트 순서 글은 세 루트를 루트판에서 그림('크레르1 → 칼라3' 꼴), 카이는 순서가 둘이라 `god-service-plan.json` queue 글('미달 목표부터 → 스미르노스3') 그대로(세 루트 queue 줄 지움, `transfer-manifest.json` 해시 갱신). 스냅숏 바뀜 0.
- 6-2: 1부 '교대·투자' 주의 줄(네 루트 49곳)은 장 파일에 빈 글만 두고 `loadCanon`이 루트판 `roster.summaries['1']`에서 채움(' · ' 뒤 줄 나눔). 요약 글의 숫자 앞 띄어쓰기를 화면 글처럼 고침(옛 roster-selection·roster-plan·playbook 사본 regen 60). `canon-builds-check` 빈칸 빼기 예외를 지우고 줄 나눔만 빼고 비교, `canon-chapters-check`가 장 파일 원본의 그 줄이 빈 글인지 봄. 스냅숏 바뀜 0.
- 6-3: 준비 탭 '장을 넘기기 전' 세 줄(모든 루트·부 같음)과 2·3부 식사 칸을 `content/canon/prep.json`(zod `PrepFile`, `canon-gold-check`가 모양 검사)으로 옮기고 `lib/prep.ts`가 읽음(트리 h3 찾기·`parity.prep` 읽기 제거). 스냅숏 바뀜 0.
- 6-5: 재료와 구매 탭 장별 골드 표 아래 공유 안내(문단 하나)를 `prep.json` `goldNotice`로 옮기고 `lib/secondary.ts`가 `parity.notices` 대신 읽음. 스냅숏 바뀜 0.
- 6-4·6-6: 시험 안내 서랍(`notes/exam.md`)과 팀 '백마술' 탭 백마술 책을 `content/canon/docs.json`(`exam`·`spells.tree`, zod `DocsFile` — 화면 트리 모양을 재귀로 검사)으로 옮기고 `lib/documents.ts`·`lib/canon/views.ts` `teamView`가 읽음. **계획과 다른 점(P07):** 계획은 정해진 블록·참조 글로 나누기였으나, 두 트리는 그림 43·표 6·단추·figure가 섞인 드문 모양(32KB·16KB)이라 블록으로 나눠도 화면은 같고 바꿀 위험만 커서 화면 트리를 그대로 정본에 두었다(`tree` 블록과 같은 생각). 그래서 이 두 트리의 글은 [U91] 대상 밖으로 둔다(6-7 범위 = 루트판·gold.json·training.json·prep.json·hand-text.ts). `team-white-spells.json`·`team-white-highlights.json`은 yuphas 검사 두 곳만 읽고 7단계 삭제 목록에 없어 그대로 둔다. 스냅숏 바뀜 0.
- 6-7: [U91] 명사형 — 루트판 4개(597칸)·`gold.json`(164칸)·`training.json`(1)·`prep.json`(5)의 229가지 글(옛 `scripts/archive/u91-stage6-old-20261207.tsv` → 새 `u91-stage6-rewrite-20261207.tsv`, 쌍 `u91-stage6-pairs-20261207.json`, 앞 스테이지와 같은 옛 문장 꼴 = 같은 새 꼴 확인). `lib/canon/hand-text.ts`의 "~합니다" 바꾸기 16개를 명사형으로(뜻 그대로). 골드 1~3장 안내는 "4장 자유행동부터 그 장 표의 적립 준비"(검토 52 L8: '다음 표'가 빈 표로 읽힘. 처음 쓴 "4장 골드 표부터"는 재료 탭에서 '골드'가 따로 그려져 줄이 셋으로 나뉘어 바꿈). 새 검사 `checkCanonNoun`(canon-check 9-1): 네 정본의 한글 글 칸 전부(파일 머리 note·출처 칸 뺌) 끝맺음. 허용 목록 regen +1,527·snapshot +617(인물 카드·준비·재료와 구매·할 일 골드 칸). 문서 트리(`docs.json`)는 범위 밖(6-4).
- 6-9(예산 문서)는 7단계로 넘김.

## 7단계 작업 계획 (2026-12-07, 작성 세션 Opus)

목표: 앱과 검사가 옛 파일(`content/source/react-content.json`·`display-overrides.json`·`display-parity.json`·`content/derived/{checklist,presentation}.json`·옛 `content/data/*` 사본) 대신 `content/canon/`만 읽게 하고 옛 파일·스크립트를 지운다. 화면 글 스냅숏 바뀜 0이 목표(바뀌면 허용 목록에 이유). 읽는 곳 표는 세션 메모 `stage6-7-map-20261207.md`·계획 4절 "마지막에 지울 것".

| # | 할 일 |
|---|---|
| 7-0 | 들어가기 전(4절 7단계 줄): ① `render-text.mjs` [U94] 단추 수 기준을 react-content 대신 장 파일 `support[].targets` 합으로 ② 그림 수 기준(`expected`)을 정본 기준 고정 값으로(`canon-read.mjs` shifted 비교 대상이 사라짐) ③ 스냅숏 순서 비교(허용 목록 snapshot이 줄 개수만 봄)와 장마다 옆 칸 '이 장의 인물' 스냅숏 |
| 7-1 | 앱: `lib/content.ts`의 옮기지 않은 스테이지 갈래(playbook·display-overrides·derived/checklist) 지움(모든 스테이지가 장 파일) · `lib/secondary.ts` 재료 정보는 `presentation.records['recruit-materials']` 대신 `recruit-materials.json`을 `readableRecord`로 직접 · `lib/documents.ts` 예산 문서(6-9, 여는 단추·링크 0 확인 뒤) 지움 · `lib/final25.ts`는 `derived/final25` 대신 정본 팀(`team.json`)에서 · `people-display.json`(앱 3곳)은 `lib/canon/legacy.ts` 재생성 함수와 같은 값을 정본에서 만드는 모듈로(브라우저 묶음 크기 확인) |
| 7-2 | 문서 서랍 본문 `derived/documents.json`·`reference-documents.json`은 마크다운·`content/source/reference-documents.json`에서 만드는 생성물이라 남기고, `derive-checklist.mjs`를 그 둘(과 필요하면 final25)만 만드는 `derive-documents.mjs`로 줄인다 |
| 7-3 | 검사: 옛 파일 재생성 대조(`migration-allow.json` regen·`canon-read.mjs`·legacy-* 재생성 비교)와 옛 트리 대조(`canon-chapters-check` 옛 checklist 비교)를 지우고, 남는 검사(rules-check·verify·*-browser-check 등)가 정본·화면 자료를 읽게. 스냅숏·ID 기준 목록·[Uxx] 단언은 그대로 |
| 7-4 | 지우기(읽는 코드 0 확인 뒤): 4절 "마지막에 지울 것" 자료·스크립트, `react-content.json`, `GameText` 이름 추측·`nameStops`(화면 글이 모두 참조 글이 된 뒤에도 남는 맨글 이름이 있는지 스냅숏으로 확인, 바뀌면 남김·질문). `migration-allow.json`은 snapshot만 남기고 regen 지움 |
| 7-5 | HANDOFF·AGENTS·계획 문서 갱신 |

- 할 일 하나마다 `node scripts/release.mjs fast`·커밋. 스크립트를 지울 때 `release.mjs` 관문 목록·`package.json` scripts도 함께.

## 7단계 결과 (2026-12-07)

- 7-0(7dbea16, 세 갈래를 커밋 하나로): [U94] 지원 단추 수는 장 파일 `support[].targets` 합(50), 그림·위치 수 기준은 `scripts/lib/image-counts.mjs` 고정 값(옛 `expected`는 새 블록 3개에 없어 NaN이 나던 것도 함께 해결), 스냅숏은 줄 개수에 더해 같은 줄의 순서도 비교(일부러 바꾼 순서는 허용 목록 `snapshotOrder`). 장마다 옆 칸 스냅숏 `*.rail.txt` 9개를 새로 더함(`snapshotAdded`).
- 7-1(0290df1): `lib/content.ts`는 `chapterView`만, `lib/secondary.ts` 재료 정보는 `recruit-materials.json`을 `readableRecord`로, 예산 문서 삭제(여는 곳 0). `people-display.json`은 `lib/people-display.ts`(정본 `characters.json`에서 초상화 표)로 바꿈 — 브라우저 묶음 +32.6KB. 계획과 다른 점: `lib/final25.ts`를 `team.json`에서 만들면 +58KB(기준 50KB 넘음)라 `derived/final25.json`을 남기고 7-2 생성물로 돌림.
- 7-2(684afc1): `derive-checklist.mjs`를 지우고 `scripts/derive-documents.mjs`(documents·reference-documents·final25, `--check`)로 줄임. 결과 바이트 같음. verify가 `staleDocuments()` 0을 확인.
- 7-3: 옛 파일 재생성 대조(`migration-allow.json` regen 8,597줄, canon-* 검사의 regen·deepDiff·옛 트리·옛 ID 비교)를 지움. `canon-read.mjs`는 옛 파일을 읽지 않고 같은 경로 이름으로 정본에서 옛 모양을 만듦(남은 검사가 그대로 씀). 은퇴 ID 255개는 새 파일 `content/canon/retired-ids.json`(옛 playbook retiredGroups·retiredActions). rules-check·verify·verify-readability·verify-feature-parity·verify-design-assets·yuphas-links-check를 정본·화면 자료·스냅숏으로 바꿈. 계획과 다른 점: 골드 순서 비교는 지움(스냅숏 순서 비교가 맡음), 옛 원본 HTML(react-content) 대조 단언(인물 카드 data-role·팀 편성 HTML·같은 말 되풀이 대상)은 화면 자료·스냅숏 대조로 바꿈, `sentence-preservation.json` 수치가 바뀜(대상이 정본 화면 자료). 옛 파일을 치운 상태에서 fast 통과를 먼저 확인함.
- 7-4: 옛 파일 27개(`content/source/react-content.json`·`display-overrides`·`display-parity`·`derived/checklist`·`derived/presentation`·`check-ids`·`cai-charioteer`·`character-copy`, `content/data`의 phase-goals·training-priorities·unit-readiness·roster-selection·roster-plan·starter-handoffs·weekly-training·chapter-gold·playbook·class-details·people-display·recruit-only-cards·action-migration·army-actions·chapter-progression·checklist-display-names·final-roster·recruitment-gates·purchase-plan)와 스크립트 3개(`verify-image-parity`·`checklist-source`·`lib/route-teams-legacy`)를 지움. `transfer-manifest.json`에서 19개 항목과 `generatedSourceSha256`을 뺌. 한 번 쓴 스크립트 3개(`regen-parity-20261115`·`add-recruit-only-cards-20261115`·`fetch-ability-icons-20261130`)는 `scripts/archive/`로 옮김(7-3 커밋).
- 남긴 것: `GameText` 이름 추측·`nameStops` — 이름 추측을 빼 보니 스냅숏이 20,000줄 넘게 바뀜(맨글 인물 이름의 얼굴 칩이 사라짐). 화면 글이 모두 참조 글이 되기 전에는 지울 수 없어 그대로 둠. `content/derived/documents`·`reference-documents`·`final25`(문서 서랍·최종 25 생성물), `recruit-all-plan.json`(pairCoverage·duplicates는 정본에 없음), `class-path-reasons.json`, `lib/canon/legacy-*.ts`(canon-read가 옛 모양을 만드는 데 씀).
- 남은 것(일회용, 실행하지 않음): `scripts/yuphas/match.mjs`·`images-map.mjs`·`reference-docs.mjs`와 `scripts/transfer.mjs`는 지운 파일을 읽는 코드가 남아 있어 다시 돌리면 실패한다. 검사·빌드는 읽지 않는다.
- 스냅숏 바뀜: 0(7-0의 새 옆 칸 스냅숏 9개 더함만).
- 7-5: 이 결과와 HANDOFF 6절(7단계 끝 줄·옛 파일 글)을 고침. AGENTS.md에는 옛 파일 글이 없어 그대로.
- 약해진 검사(Fable 검토 54 L6, 스냅숏이 대신 잡음): 옛 파일 대조를 지우며 문단 2문장 검사 범위(옛 표시 자료 글 → 지금 남은 자료만), 그림 수 합계(옛 HTML 셈 → 고정 기준 `image-counts.mjs`), [U42] 표시 자료 단언(옛 display 사본 → 남은 화면 자료)이 좁아졌다. 화면 글·그림 바뀜은 스냅숏과 고정 기준이 잡아 고치지 않음. 되살린 것: `safeTree` 위험 태그·속성 거르기 단언(`verify.mjs`), [U94] 장 파일 지원 대상 합 = 50 단언(`render-text.mjs`), `docs.json` 트리 태그 허용 목록(zod `DocTag`).
- `docs/feature-parity.json`의 `buttons: 0`은 뜻이 바뀌었다(Fable 검토 54 L8): 옛 원본 HTML 조각 대조(버튼 1,830개)를 7단계에 지워 지금은 남은 참고 문서 33조각(`content/reference-source` 원본 ⇄ 트리) 대조의 버튼 수다(0 = 그 조각에 버튼이 없음, 검사 실패 아님). 생성기가 지워져 낡은 `docs/image-parity.json`은 읽는 곳이 없어 지움.

## 1.2 업데이트 반영 계획 (2026-12-07, 작성 세션 Opus)

사용자 지시(2026-12-07): 1.2 업데이트를 반영하고, 안나와 신들은 모든 루트에서 반드시 영입 명단에 넣는다(최종 25인일 필요 없음). 규칙 U95와 [U95] 검사를 이때 넣는다. 원본 공략으로 확인 안 되는 내용은 "미확인"(P09).

확인된 사실(출처):
- [루리웹 2367770](https://m.ruliweb.com/news/board/1001/read/2367770)(닌텐도 재팬 인용): Ver1.2.0 무료 업데이트, 익스팬션 패스 2탄은 12-16 배포.
- 안나(소렐 신전 신관, 병종 코끼리병, 무료): 1부 외전 '황금색의 비밀' 달성 → 다그자 신전 앞에 '안나의 비밀 상점' → 구세편(3부)에서 상품을 모두 사면 합류. [NWR](http://www.nintendoworldreport.com/news/78626/fire-emblem-fortunes-weave-update-due-on-december-16-adds-part-ii-of-dlc)·[Archynewsy](https://www.archynewsy.com/fire-emblem-fortunes-weave-adds-three-gods-anna-on-december-16/): 외전은 레다 말고 모든 주인공 1부에서 가능, 상품은 능력치 아이템 6개 × 14,000G. 외전 장 번호·아이템 이름·상점 시간은 미확인.
- 신위 셋(익스팬션 패스 2탄 유료, 3부 합류, 레벨·병종 고정, 거점 시설 사용 불가):
  - 아우로라: 퀘스트 '어머니의 머리 장식'. 수주 조건: 카이편 클리어 뒤 '센트리온으로부터의 구원 요청', 아우로라 신전(본전) 부흥 뒤 다그시온의 '아우로라의 의뢰'.
  - 주라: '누구에게도 말할 수 없는 진심'. 주라 신전(본전) 부흥 뒤 '주라의 의뢰'.
  - 스미르노스: '마도 실험의 뒷정리'. 스미르노스 신전(본전) 부흥 뒤 '스미르노스의 의뢰'.

할 일:
1. U95 줄(docs/user-rules.md): 1.2 새 동료 안나·아우로라·주라·스미르노스는 네 루트(세오도라·레다·디트리히·카이)와 3부 인물 화면(영입 명단)에 넣는다. 최종 25인 밖이어도 된다. 원본 공략으로 확인 안 되는 내용은 미확인.
2. 자료: 기존 '영입만 카드'(recruits.json cards) 꼴을 그대로 써서 네 루트마다 네 명. 사전에 없는 인물은 클라프카처럼 name. 영입 조건 글(gates.characters의 name 항목 join)에 위 사실·출처·미확인. 레다 안나는 "레다 1부는 외전 불가 → 다른 루트 1부에서 달성(미확인)". 새 시각 결정 없음(기존 카드 꼴).
3. 1부 할 일 줄: 외전 장 번호가 미확인이라 넣지 않는다.
4. [U95] 검사: recruits에 네 루트마다 네 명, 네 루트(1·2부)와 3부 인물 화면 스냅숏에 네 이름.
5. fast → 커밋 → HANDOFF 갱신.

## 1.2 업데이트 반영 결과 (2026-12-07)

- fe7344b: `recruits.json` 영입만 카드(`cards.list`)에 안나·아우로라·주라·스미르노스를 네 루트마다(16장, 사전 밖이라 `name`, `chapter` '3부'). 영입 조건(`gates.characters` name 항목 4개)은 루트마다 계획 절 사실·출처·미확인. 레다 안나는 "{c:leda} 1부는 외전 불가 → 다른 루트 1부에서 외전 '황금색의 비밀' 달성 필요(미확인)". 안나 직업 글은 참조 `{class:elephant-rider}`, 아우로라 수주 조건의 카이·센트리온도 참조(맨이름 검사).
- 코드(가장 작은 변경): zod 카드 칸이 `character`·`name` 중 하나를 받고, 사전 밖 카드는 `note`(영입 이유)·`badge`(목적 배지 '1.2 새 동료 영입') 필수. `peopleView`는 사전 밖 카드의 영입 이유를 note로, 합류를 '3부 합류'로, 정렬 열쇠를 맨 뒤(9-99)로. 인물 카드 머리(`CharacterHeader`)는 초상화가 없으면 얼굴 그림을 그리지 않음(새 부품·색 없음).
- U95 줄과 [U95] 검사(`scripts/rules-check.mjs`, verify가 불러 fast·check에서 돎): recruits에 네 루트마다 넷, 네 루트 1·2부와 3부 인물 스냅숏에 네 이름, 최종 25인 밖. 새 체크 ID 없음(할 일 줄 없음).
- 스냅숏: 18개 파일(인물 카드 9·인물 서랍 9), 더한 줄 1,985·지운 줄 36(인원 수·머리 줄), 허용 목록 snapshot 항목은 줄 묶음 2,021줄분.
- 계획과 다른 점: ① [U26](모든 영입 동료에 싼 선물)과 부딪침 — 새 동료는 선물 자료가 없어 `verify.mjs` [U26] 36장 검사와 `rules-browser-check.mjs` [U26] 서랍 선물 검사에서 뺌(U95 줄에 'U26 예외'로 적음). ② 3부 인물 화면은 기존 꼴대로 네 루트 사본을 모두 보여서 네 이름이 루트마다 한 번씩(16장) 나옴. ③ 카드 배지의 지원·명성은 자료가 없어 '미확인', 요약의 목표 줄은 영입만 카드 공통 틀 '영입·지원 대화 · 전투 육성 목표 없음' 그대로.

## 미확인 재조사와 반영 계획 (2026-12-07, 작성 세션 Opus)

사용자 지시(12-07): 안나 외전은 1.2 전부터 있던 '소렐' 게스트 외전이니 정확히 조사하고, 이번에 미확인 정보를 다시 조사해 정확한 정보를 쓴다. 또 세오도라 10~12장 마법병 칸의 지난 내용("단테 흑C·리네 백C 확인")은 지운다(중복·헷갈리는 글 금지). 출처끼리 다르면 둘 다 적고, 끝내 못 찾은 것만 미확인(P09).

확인된 사실(출처는 조사 보고, 세션 메모 `unconfirmed-20261207.txt`·이 절):
1. **외전 '황금색의 비밀'(안나 외전, Golden Secret):** 1.2 전부터 있는 1부 외전, 게스트 소렐(태양신)·안나(소렐 신전 신관, 코끼리병). 카이 10장·디트리히 10~11장·세오도라 11장, 1449/9/24(디트리히 9/29)~10/5. 레다편은 없음. 다그시온 다그다 신전 앞(정상) 안나에게 수주. 보상 오리할콘 1·20,000G·명성 150. 거인을 쓰러뜨리면 승리(gamewith 577829, rpgsite, turam paralogue-anna). 레다편은 10장 시작 때 다그시온 최상층에 기존 안나 상점이 저절로 열림(Fable 검토 56 L1에서 원문 확인: [appmedia](https://appmedia.jp/fe_banshisenkou/80419939)·[gamecap](https://gamecap.jp/fe_fw/anna.html)·[elpisoul](https://elpisoul.site/fireem/fe-anna-shop/), game8·altema는 403). 1.2 비밀 상점이 레다편에서 같은 길로 열리는지는 미확인.
2. **안나 비밀 상점(1.2):** 3부에서 능력치 아이템 6개(천사의 옷·힘의 물방울·정령의 가루·비전서·질풍의 깃털·여신상) 각 14,000G를 모두 사면 합류(닌텐도 공식·NWR·allthings·turam). 기존 안나 상점은 밤 18:00~5:59(1.2 전 상점 기준, 출처는 gamecap·appmedia·elpisoul — annasnotebook에는 시간이 없음. 1.2 비밀 상점 시간은 미확인). 합류한 안나는 시설 중 자격 시험·투기장 훈련·마구간·스미르노스 신전 전투 기술만 쓸 수 있고 다른 시설은 못 씀([serenesforest 1.2 기사](https://serenesforest.net/2026/12/07/fortunes-weave-free-update-1-2-0-and-dlc-wave-2-arriving-on-16th-december/), 신 셋의 '거점 시설 사용 불가'와 다른 이야기). 3부 몇 구간인지·합류 레벨은 미확인.
3. **신위 셋:** 앞 단계 "○○의 의뢰"는 3부 2구간(gamewith 577934). 레벨·병종 숫자는 미확인.
4. 흰 까마귀 먹이 주기: 카이 3장(그자람 스카우트 뒤)·디트리히 4장(전투 기술 강화 해금 뒤)·세오도라 4장(군단병 훈련 뒤)·레다 4장(지방 흥행 뒤), 주 1회([gamewith 577090](https://gamewith.jp/fefw/577090)).
5. 데스Γ·루나Λ = 데스·루나(같은 마법), 오리할디어 = orichalda(같은 병종) — 내부 메모 고침.
6. 레다 2부 5~6장은 시설 못 씀(시험 불가) — "미확인"을 사실로.
7. 보우나이트는 검술이 있어 아지랑이·질풍의 검(검술 C) 사용 가능.
8. 티아라(세오도라): 1부 5장 3월부터 나타남, 조건 지원3·명성10·카이 외전 클리어.
9. 3부 상점 무기: 날짜 해금 없음, 마을 복구·이야기 진행에 따라 입고(allthings·gamewith) — 16줄 글을 그 사실로.
10. 출처끼리 다름(둘 다 적음): 아스완·타호니아(turam: 카이·레다편 2부 완료 필요, 3부 4구간 / RPG Site·gamewith: 루트 조건 없음, 3부 5구간), 클라프카(turam: 크라프카, 세오도라편 클리어 필요 / RPG Site: 조건 없음), 큰 곰의 오른 발톱(gamewith: 8장 이후 스카우트 / turam: Lv20 이상), 아우람 로즈(수주 중 판매 기록만, 지금 서술 유지).
11. 끝내 못 찾음(미확인 유지): 라이아 추가 회복 발동률, 카이·무우 대회 시점, 명성 5 도달 장, 3부 마구간 복사본 수, 2부 보상 무기 재획득. 플레이 기록 필요한 줄은 그대로.

할 일: 위 사실로 정본 글(recruits·items·classes·docs·builds·chapters·training)을 고친다. [U91] 명사형, 참조 규칙, 지운 글의 허용 목록. fast → 커밋 → check → Fable 검토 1회 → 배포.

## 미확인 재조사 반영 결과 (2026-12-07)

- 5d85e18: 사용자 결정 — 세오도라 마법병 훈련 목적을 7~9장/10~12장 줄로 나누고 10~12장에서 "단테 흑C·리네 백C 확인 · C 반복 없음"을 지움(`training.json`).
- 501979b: 안나·1.2 — `recruits.json` 안나 영입 조건 4줄을 루트별 외전 장·날짜(카이 10장·디트리히 10~11장·세오도라 11장, 9/24(디트리히 9/29)~10/5)·수주 장소(다그시온 다그다 신전 앞)·비밀 상점 물품 6개(각 14,000G)·상점 시간(밤 18:00~5:59)으로, 레다는 "외전 없음 · 10장 이후 밤 다그시온 최상층 안나 상점 · 1.2 비밀 상점 열림 미확인". 안나 영입만 카드 4장의 영입 이유에 그 루트 외전 장(레다는 외전 없음). 신 셋 앞 단계 의뢰에 "(3부 2구간)". 기존 1부 할 일 줄 3개(카이·디트리히·세오도라)의 '안나 외전'에 외전 이름. 출처는 sources에만(gamewith 577829·577934).
- 5c470fc: 나머지 미확인(계획 4~10) — 흰 까마귀 먹이 주기 해금 시점 4루트(12-08 사용자 결정으로 그 할 일 묶음째 지움), 데스·루나·오리할디어 같은 이름(확인, `content/data/yuphas-names.json` 같은 메모도), 레다 2부 5~6장 시설 사용 불가, 보우나이트 아지랑이·질풍의 검 사용 가능, 티아라 등장 시점, 3부 상점 입고 16줄, 아스완·타호니아·클라프카 두 공략 조건('한 공략은 …, 다른 공략은 …', 클라프카 도감 이름 '크라프카'), 큰 곰의 오른 발톱(8장 이후 스카우트, 한 공략은 Lv20 이상). 아스완·타호니아 sources에 한국어 도감 줄.
- 원래 "미확인" 56줄 중 38줄을 사실 글로 고침. 스냅숏 바뀐 줄: 더한 211·지운 145(16개 파일). 허용 목록은 HEAD 판에서 이번 변경 줄만 고쳤고, 이번 변경으로 값이 바뀐 기존 항목은 이유 뒤에 새 이유를 붙임(티아라 줄은 [U91] 항목이라 뜻·숫자 비교 대상에서 빼고 새 이유로). snapshotBase는 ab874f9 그대로.

계획과 다른 점:
1. 보우나이트 줄의 '검술'은 맨이름 검사 때문에 참조 `{skill:sword}`로 적어 그림 하나가 늘어남 → `scripts/lib/image-counts.mjs` part3-plan 기능 그림 87→88.
2. 흰 까마귀 메모의 묶음 종류 이름표(category '근거')는 화면에 안 나와 그대로 둠(12-08 사용자 결정으로 흰 까마귀 묶음째 지움). 3부 지원 묶음의 "Game8·Anna’s Notebook · 실제 화면 확인" 메모와 다른 영입 조건 글 속 사이트 이름(GameWith 등)은 목록 밖이라 손대지 않음(그릴 때 빠짐).
3. 아스완 `prerequisite`("3부 5구간 자동 합류")는 그대로, 두 공략 차이(4구간·5구간)는 기한·이유 글에만.
4. 안나 상점 시간은 1.2 전 상점 기준(조사 보고)이지만 지시 꼴대로 "상점은 밤 18:00~5:59"로만 적음.
5. U95 줄(docs/user-rules.md)의 미확인 예와 "1부 할 일 줄은 외전 장 번호가 미확인이라 넣지 않는다"를 지금 사실로 고침.
6. 이전 단계 허용 도구(`stage6-allow-20261207.mjs snapshot`)는 LCS로 그림 줄 자리 바뀜까지 새 항목으로 만들어 canon-check(줄 개수 비교)가 "실제 0번"으로 막음 → 쓰지 않고, HEAD 허용 목록에서 출발해 이번 변경 줄만 고치는 일회용 스크립트(저장소 밖)로 고침.

남은 미확인(그대로. '18줄'은 틀린 수였고 화면 줄 수는 아래 'Fable 검토 56 반영 결과'에서 바로잡음): 아우람 로즈 수주 전 판매(`recruits.json` gates.uncertainties), 물품 45~52 game8 아이콘 8줄, 물품 등급 정의 글(koGrade, 사실 아님), 시험 안내 '근거·미확인' 이름표(docs.json exam), 라이아 추가 회복 발동률, 카이·무우 대회 시점, 레다 4~10장 명성 10 C 기록, 명성 5 도달 장(세오도라), 3부 마구간 복사본 수, 2부 보상 무기 재획득(디트리히·레다 2부). 새로 생긴 미확인: 안나 비밀 상점 3부 구간, 레다편 비밀 상점 열림.

## Fable 검토 56 반영 결과 (2026-12-08)

Fable 검토 56(원본 해시 722db1f94f4ab20a, 높음 0·중간 3·낮음 6)을 한 번에 고침. 재검토 없음.

- **M1 안나 상점 시간:** `recruits.json` 안나 조건 4줄에서 "상점은 밤 18:00~5:59"를 "기존 안나 상점은 밤 18:00~5:59 · 1.2 비밀 상점 시간 미확인"으로 나눔(1.2 공식 소식에 영업 시간 없음). 카이·디트리히·세오도라 줄은 "클리어 뒤 다그다 신전 앞 '안나의 비밀 상점'"으로 이름을 되살림. 레다 줄은 "기존 안나 상점은 10장 시작 때 다그시온 최상층에 저절로 열림(밤 18:00~5:59). 1.2 '안나의 비밀 상점'(다그다 신전 앞)이 레다편에서 열리는지는 미확인 → …"처럼 문장으로 나눔. U95 줄의 "상점 시간 확인"은 "상점 시간은 1.2 전 기존 안나 상점만 확인·1.2 비밀 상점 시간은 미확인"으로, 미확인 목록에 '영업 시간'을 더함.
- **L1:** 레다편 기존 안나 상점은 10장 시작 때 다그시온 최상층에 저절로 열림 — appmedia·gamecap·elpisoul 세 곳 원문 확인("10章開始時に自動的に開店する" 등). 위 계획 절 1의 출처를 고침.
- **L2:** serenesforest 1.2 기사의 시설 이야기는 안나 것(자격 시험·투기장 훈련·마구간·스미르노스 신전 전투 기술만, 다른 시설 불가)이라 계획 절 2에 대상을 밝히고 안나 조건 4줄에 "3부 시설은 자격 시험·투기장 훈련·마구간·스미르노스 신전 전투 기술만 사용"을 더함. 신 셋 '거점 시설 사용 불가'는 그대로.
- **M2 티아라:** 세오도라 1부 11~12장 티아라 일정 묶음. 주의 줄을 "등장: 1부 5장 3월부터 다그시온(먼저 선물 하나를 주면 스카우트 열림) · 스카우트 조건: 지원 3·명성 10·카이 외전 클리어 · 카이 외전 마감 10/22를 넘기면 영입 불가"로 나눔. 지원 줄은 "…보이면(1부 5장 3월부터) 선물 뒤 식사(세오도라 함께)로 세오도라와 지원 3 미리 만들기. 스카우트 전에도 선물·식사로 지원 상승. 11장이 끝나기 전에 지원 3 확인"으로("남은 날이 적어 하루도 미루지 않음" 삭제). 근거: [gamewith 574929](https://gamewith.jp/fefw/574929)(스카우트 전 선물·식사·관람 가능, 스카우트 전 인물은 주인공과 함께 식사), [gamewith 577321](https://gamewith.jp/fefw/577321)(첫 등장 1부 5장 3월, 10/22 지나면 외전 불가로 영입 안 됨), [gamewith 577331](https://gamewith.jp/fefw/577331)·[turam tialla](https://fire-emblem-fortunes-weave.turam.dev/ko/entry/tialla)(지원 3·명성 10·카이 외전·3,000G), [annasnotebook recruit](https://annasnotebook.net/recruit/)(5장부터, 다그시온에서 선물 하나로 스카우트 열림). "대화 가능 명단"은 어느 출처에도 없어 뺌. 말 걸기·연회로 지원이 오르는지는 못 찾음(줄에 쓰지 않음).
- **L4:** `migration-allow.json` snapshotOrder 세오도라 1부 항목 이유 뒤에 "· 12-07 훈련 목적 지난 글 삭제".
- **L5:** HANDOFF 배포 끝 줄을 지금 사실로(snapshotBase ab874f9 그대로 쌓는 중, 다음 배포 뒤 옮김), 질문 8·9 배포(기록 커밋 00014b9, Fable 검토 55) 줄 추가.
- **L6:** 안나 sources에 닌텐도 공식·allthings·annasnotebook·turam 외전·gamecap·appmedia·elpisoul·serenesforest URL. 흰 까마귀 메모 출처(gamewith 577090)는 계획 절 4에 링크.
- **L3(사용자 질문 후보):** 흰 까마귀 먹이 주기 할 일은 지금 1부 5장 칸에 있지만, 해금은 카이 3장(그자람 스카우트 뒤)·디트리히·세오도라·레다 4장이다. ID 영향 때문에 할 일을 옮기지 않았다. 질문: "흰 까마귀 먹이 주기 할 일을 해금 장(카이 3장·나머지 4장)으로 옮길까요, 5장 칸에 그대로 둘까요?" 계획 절 4의 '구자란' 오타는 사전 표기 '그자람'으로. → 해결: 사용자 결정 12-08로 묶음을 통째로 지움(아래 "사용자 결정 (2026-12-08, 흰 까마귀 먹이 할 일 삭제)").

### M3 꼬리말 미확인 줄 재조사

화면 미확인 줄 목록: `content/snapshot/*.txt`에서 '미확인'이 든 줄을 모두 셈(정본 '미확인' 글자 줄 + `lib/display.ts` verificationTail이 "(1곳)"·"(원래 공략 한 곳에서만 확인)"·"(단일 출처)"·"Anna's Notebook 초안, 미검증"·"원문에 구체 수치는 없습니다" 꼬리말을 바꾼 줄).

- 고치기 전(HEAD fb09587): 271줄. 그중 208줄은 게임 사실이 아님 — 1.2 새 동료 카드의 지원·명성 '미확인' 배지 192줄(사용자 결정 12-07 지금대로), 할 일 옆 칸 '골드 목표' 빈 값 표시 16줄(화면 기본값). 게임 사실 줄 63줄.
- 고친 뒤: 243줄(배지·빈 값 208줄 그대로), 게임 사실 줄 35줄. 화면 줄 28줄에서 '미확인'이 빠짐(안나 조건 12줄은 시간·구간 미확인이 남아 여전히 '미확인'을 담음).

새로 조사한 줄(지난 계획 절 4~11에 없던 것) 15개 — 확인 10·두 출처 2·일부 확인 1·못 찾음 2:

| 줄 | 결과 | 고친 글 | 출처 |
|---|---|---|---|
| 레다편 안나 상점(L1) | 확인 | 10장 시작 때 다그시온 최상층에 저절로 열림 | appmedia·gamecap·elpisoul(위) |
| 티아라 지원 미리 올리기(M2) | 확인 | 5장부터 선물·식사로 미리 | gamewith 574929·577321, annasnotebook recruit |
| 누조 선더 소드 지참(네 루트 7줄) | 확인 | "12장 무렵 영입이면 선더 소드 지참"·"…들고 옴" | [game8.jp 819521](https://game8.jp/fe-banshisenko/819521)(12장 소지 확인), [천마기사단 누조](https://www.pegasusknight.com/wiki/fe18/ユニット/ヌッツォ)(10장 무렵 레벨 기준, 일찍이면 킬 소드) |
| 티아라·보나파르트 C는 세오도라·보나파르트 B 뒤 | 확인 | 꼬리말 삭제 | [annasnotebook 지원](https://annasnotebook.net/ja/bonds/supports/) |
| 라이선더·릴리안 C·B 막힘 | 두 출처 | 세오도라·릴리안 B는 C·B를 막음, 세오도라·라이선더 B는 한 공략은 C·B, 다른 공략은 B만 | annasnotebook 지원(둘 다 C·B), [천마기사단 지원 대화](https://www.pegasusknight.com/wiki/fe18/会話集/支援会話)(라이선더 쪽 B는 B만) |
| 보우나이트 마스터 보상 Hunter's Cross 수치 | 확인 | 활 전투 기술, 위력 +8·명중 +20·필살 +10·사거리 2 | [allthings 병종](https://allthings.how/fire-emblem-fortune-s-weave-class-guide-all-tiers-and-masteries/), [gamewith 577912](https://gamewith.jp/fefw/577912) |
| 3부 주인공 지도 행동 | 일부 확인 | 카이·세오도라 확인, 레다 공연은 미확인 | [allthings 3부 부대](https://allthings.how/fire-emblem-fortune-s-weave-part-3-guide-rebuilding-and-squads/) |
| 장기 칸 효과·블레이즈 아츠 | 두 출처 | 한 공략은 방어 0·다음 턴 HP 절반, 다른 공략은 종류마다 다름(분노 장기 필살 2배·수비 절반). 블레이즈 아츠 제거는 확인 | 원래 공략, [gamewith 578269](https://gamewith.jp/fefw/578269)·[578374](https://gamewith.jp/fefw/578374)·[577936](https://gamewith.jp/fefw/577936) |
| 방위 파병 | 확인 | 꼬리말 삭제 | [gamewith 578066](https://gamewith.jp/fefw/578066) |
| 상자 든 적 북서쪽 도주 | 확인 | 꼬리말 삭제 | [rpgsite 3부](https://www.rpgsite.net/guide/21433-fire-emblem-fortunes-weave-part-iii-salvation-walkthrough) |
| 투기장 재건 자재 20개 | 확인 | 꼬리말 삭제 | rpgsite 3부("Deliver 20x Building Material") |
| 오로라 신전 지름길 | 확인 | "약 6턴" → "최단 6턴" | gamewith 578374 |
| 마지막 신전 복귀 불가 | 확인 | 꼬리말 삭제 | gamewith 578374·[577934](https://gamewith.jp/fefw/577934) |
| 오벨리스크로 놓친 1·2부 대화 다시 보기 | 못 찾음 | 그대로(미확인) | 포럼 글뿐 |
| 레다 2부 직접 완료 보상 무기 세 종 영구 추가 | 못 찾음 | 그대로(미확인) | 성궤·스킵 규칙 자료만 있고 '영구 추가'는 없음 |

남은 화면 미확인(게임 사실 35줄, 13종): 안나 1.2 비밀 상점 시간·3부 구간(조건 12줄), 레다편 1.2 비밀 상점 열림(조건 3줄·카드 3줄), 제스터–레다 명성 10 C 기록(4줄, 플레이 기록), 라이아 추가 회복 발동률(1), 오벨리스크 다시 보기(2), 카이·무우 대회 시점(1), 명성 5 도달 장(1), 3부 마구간 복사본 수(2), 2부 보상 무기 영구 추가(2), 레다 공연 지도 행동(2), 2부 보상 무기 재획득(2). 화면 밖 미확인(아우람 로즈 수주 전 판매, 물품 아이콘 메모 8줄, koGrade 정의, 시험 안내 이름표)은 그대로.

계획과 다른 점:
1. [U46] 줄과 검사: 누조 선더 소드 지참이 U46의 '한 곳에서만 나온 내용' 예였으나 재조사로 두 공략에서 확인돼 사실로 씀(12-07 사용자 지시 '찾은 것은 사실로', P08). `docs/user-rules.md` U46 줄 예를 제스터–레다 명성 10만 남기고 대체를 적음, `scripts/rules-check.mjs` [U46]은 누조 줄 셋이 "12장 무렵 영입이면"을 담고 꼬리말·미확인이 없는지로 바꿈.
2. Hunter's Cross 화면 글은 정본 `classes.json`이 아니라 병종 문서 `content/notes/classes/bow-knight.md`에서 나와 둘 다 고치고 `derive-documents.mjs`·`refresh-manifest.mjs`를 돌림. `content/data/class-path-reasons.json`·`content/notes/roster-build-review.md`의 같은 글은 화면에 안 나와 그대로.
3. 허용 목록: HEAD 판에서 출발해 이번 바뀐 줄만 고치는 저장소 밖 일회용 스크립트. 바뀐 줄 57쌍(18개 파일) — 기존 항목 값이 바뀐 것은 이유 뒤에 "· 12-08 Fable 검토 56 …"을 붙이고, 기준에 있던 줄은 새 항목. [U91] 표시를 뗀 항목 6개(실제로 숫자·인물이 바뀐 줄만): `task-labels.txt` 티아라 지원 줄(1부 5장·11장 숫자 더함), 누조 `theo-recruit-nujo--join`(12장 더함), 세오도라 1부 지원 순서(인물 언급이 바뀜), `theodora-1.tasks.txt` 티아라 지원 줄·누조 지참 줄·지원 순서 줄(같은 이유). 그림 수 기준(`scripts/lib/image-counts.mjs`) 바뀜 없음. snapshotBase ab874f9 그대로.
4. 같은 이름 '오로라 신전'(할 일)과 '아우로라 신전'(안나·신 조건) 표기 차이는 손대지 않음.

## 사용자 결정 (2026-12-08, 흰 까마귀 먹이 할 일 삭제)

사용자 말: 1·2부에서는 새가 횃대에 있기만 하면 바로 먹이를 줄 수 있고, 인물별 이스마르 지원 올리기는 인물 서랍(지원 표)에 이미 있어 할 일로 쓸 필요가 없다(중복·헷갈리는 글 금지). 3부는 사용자도 모름 — 3부 글은 건드리지 않음.

- 네 루트 1부 5장 칸의 '1부 · 흰 까마귀 먹이로 이스마르 지원' 묶음 4개(`eshmel-bird-{cai,dietrich,leda,theodora}-20261112`, 할 일 `--feed`·`--check` 8개)를 장 파일에서 지움. ID 12개는 `content/canon/retired-ids.json` groups로 옮김(기준 목록 `ids-baseline.json`은 그대로, `content/action-links.json`에서 12개 뺌). 실제 진행 기록(`ids-check --live`, revision 242)에 세오도라 `--feed`·`--check` 체크 2개가 있고 은퇴 ID로 남아 보존.
- 검사 기준을 실제 값에 맞춤: `scripts/canon-chapters-check.mjs` 최소 수 묶음 748→744·할 일 1,966→1,958(머리 주석도), `scripts/verify.mjs` 활성 할 일 1,966→1,958, `content/transfer-manifest.json` oldBlockCounts 1부 네 루트 각 -1(세오도라 179·레다 178·디트리히 201·카이 167). 그림 수 기준(`scripts/lib/image-counts.mjs`)은 바뀌지 않음(fast의 정적 셈 통과). rules-check에 흰 까마귀 기준 없음.
- 허용 목록: HEAD 판에서 이번 바뀐 줄만 고치는 저장소 밖 일회용 스크립트. 값이 바뀐 기존 항목은 이유 뒤에 "· 12-08 흰 까마귀 먹이 할 일 묶음 삭제", 새 항목은 "사용자 결정 12-08: …". 한쪽이 비게 된 [U91] 항목 8개는 [U91] 비교(전·후 둘 다 필요) 때문에 새 이유 항목으로 바꿈, 바뀐 줄이 기준과 같아져 쓸모없어진 항목 2개(세오도라 '## 글' 줄 수, 카이 그자람 얼굴)는 지움. snapshotBase ab874f9 그대로.

계획과 다른 점: 참고 문서 `content/notes/chapter-route-plan.md`(옛 할 일 목록 사본, 스냅숏 범위 밖)의 같은 묶음 4절은 이 커밋에서 손대지 않음(Fable 검토 57 L1에서 지움). 사실 메모 3곳(`content/data/recruit-all-plan.json` rule, `content/notes/recruit-all-review.md`, `content/notes/support-pairs-by-route.md`의 "이스마르 지원은 1부 흰 까마귀 먹이 주기로만")은 뒤 커밋 10ec5e8에서 "1·2부에서 흰 까마귀 먹이 주기(새가 횃대에 있으면 바로)로, 3부는 미확인"으로 고침. 함께 바뀐 생성물: `content/derived/documents.json`, `content/transfer-manifest.json` 해시, `docs/sentence-preservation.json`.

## Fable 검토 57 반영 계획과 결과 (2026-12-08)

검토(원본 해시 97d306b031df4dd1) 지적 높음 0·중간 2·낮음 4를 한 번에 고치고 재검토 없이 fast로 확인.

- **M1:** 3부 할 일 `p3-support-talks-20261112--eshmel`(`content/canon/chapters/part3-plan.json`) "이스마르 A는 1부에 올린 지원으로 3부에서 보기" → "1·2부에 올린 지원으로". ID 그대로. 1·2부에서 오르는 것은 사용자 확인(12-08)이고, 3부에서 먹이로 오르는지는 여전히 미확인이라 그 말은 더하지 않음. 스냅숏 `part3-3.tasks.txt`·`task-labels.txt` 한 줄씩, 허용 목록 한 쌍(이유 "Fable 검토 57 M1: 이스마르 지원 1·2부(사용자 확인 12-08)").
- **M2:** 위 "계획과 다른 점"과 HANDOFF.md 흰 까마귀 해결 줄을 10ec5e8 내용에 맞춤.
- **L1:** `content/notes/chapter-route-plan.md`의 흰 까마귀 묶음 네 절을 지움(화면 단추는 없지만 문서 서랍 자료 `content/derived/documents.json`에 실려 나가고 옛 사실 '1부에서만'을 담음). `node scripts/derive-documents.mjs`·`node scripts/refresh-manifest.mjs`.
- **L2:** 근거 표시를 나눠 적음(P09): `content/data/recruit-all-plan.json` 그 줄 confidence와 `content/notes/recruit-all-review.md` 표 칸을 "확인(두 출처) · 1·2부·횃대는 사용자 확인 12-08"로. 다시 derive-documents·refresh-manifest.
- **L3 고치지 않음:** 2부 할 일 "지원은 1부에서 올린 단계 그대로 사용"(`cai-war-plan` 501줄, `dietrich-war-plan` 535줄, `leda-war-plan` 694줄, `theodora-war-plan` 476줄)은 연회 맥락의 일반 지원 이야기이고 이스마르 먹이와 무관해서 그대로 둠.
- **L4 고치지 않음:** 흰 까마귀 먹이 해금 시점(카이 3장·나머지 4장)은 사용자 결정(12-08, 묶음 삭제)대로 자료에 다시 넣지 않음(위 계획 절 4의 메모만 남음).
- 커밋 안 된 `docs/browser-results.json`도 함께 커밋.

## 2부 전투 요령 블로그 반영 계획 (2026-12-10)

사용자 요청: 네이버 블로그 「[파이어 엠블렘 만자천홍 공략 10편] 지옥의 2부 진입 전 필독!」(Lv1 INFP) 내용을 2부 공략에 적기. 사용자 선택(12-10): 체크 칸 없이 주의 상자만.

- 네 루트 2부 장 파일(`content/canon/chapters/{cai,dietrich,leda,theodora}-war-plan.json`) '시작 전' 첫 묶음에 `caution` 하나(분류 줄마다): 반입 무기·장신구, 내구·철 무기, 증서 최저 능력치, 횃대 예언, 지형 유인.
- 원본 공략(`archive/part2.html`)으로 확인되는 것과 겹치는 것은 넣지 않음: 증서 5장씩(상급은 장마다 다시 참)·군행동 장마다 1회·13인+게스트·장비 중 물품만 사용. (군행동 4장까지는 원본이 아니라 content/notes/army-readiness-review.md 관찰과 블로그 근거 — Fable 검토 58 L12)
- 원본에 없는 것은 "미확인(블로그 단일 출처)"로 표시(P09): 매 전투 뒤 내구 회복·철 무기 무한 지급, 준비 화면 진입 뒤 예언 재확인 불가.
- 넣지 않음: 블로그의 군행동 순서(1~3장 기술 훈련·4장 평준화) — 지금 공략 순서(1·4장 평준화, 2·3장 기술 훈련)와 다르고 사용자 계획이 정본.
- 화면 글이 바뀌므로 `fast` 뒤 스냅숏 새로 쓰기·`migration-allow.json` `snapshot` 이유 기록. 배포는 다음 묶음 배포에 함께.
- 군행동 마감 경고 추가(12-10 사용자 지적 "2부 4장까지만 가능이 제일 중요"): 시작 전 주의 상자 첫 줄과 네 루트 4장 군행동 묶음에 `caution`(군행동). 기존 5~6장 줄은 기회가 지난 뒤라 앞에 둠.

### 블로그 다시 훑기 · 그림 반영 (2026-12-10, 사용자 지적)

사용자 지적: 블로그의 의미 있는 내용은 모두 알맞은 자리에 넣어야 했고, 군행동 마감처럼 '사실은 있지만 필요한 때에 경고가 없는 것'도 스스로 찾았어야 함. 그림도 쓰기.

- 그림 20장 중 14장을 `assets/guide/part2-*.jpg`로 옮기고 `assets/guide/SOURCES.md`·`content/media-manifest.json`에 출처·해시. 뺀 6장: 표지·관련 글 썸네일 2장·전투 결과/레벨업 화면 2장·전투 장면 1장(내용 없음).
- 시작 전(네 루트): 주의 상자 아래 그림 묶음(장비 예·장마다 지급·수리 안내·철 무기 지급·출격 13+게스트·길잡이 예언·수풀 지형).
- 1장 군행동 묶음(네 루트): 군행동 안내·평준화·기술 훈련·메인 퀘스트 메뉴 그림, 증서 최저 능력치 전후 그림 4장.
- 고친 글: 내구 줄은 게임 안내 화면("상점은 이용할 수 없지만 각 장마다 아이템이 지급되고 무기가 수리됩니다")으로 확인 → '미확인' 지우고 '매 전투'를 '장마다'로. 예언 줄은 화면으로 있음 확인(준비 화면 뒤 재확인 불가만 미확인). 군행동 줄·4장 줄에 "행군 관리관에서 메인 퀘스트를 고르면 자유행동 끝 → 군행동 먼저"(그림 확인).
- 넣지 않음: 2군 긴급 평준화(지금 1장 기본이 평준화라 같음), 군행동 순서(사용자 계획이 정본).

### 1부 12장 반입 경고 (2026-12-10, 사용자 결정 "넣어 줘", Fable 검토 58 L8)

- 네 루트 1부 마지막 완료 묶음(`cai-06`·`finish-dietrich-part1`·`finish-leda-part1`·`finish-theodora-part1`)에 `caution`(2부 반입) 한 줄: 2부는 12장 종료 시점 부대 그대로·장비 중인 물품만 반입(원본 `archive/part2.html` "부대"·"아이템" 줄로 확인), 완료 전에 유효·장거리 무기와 장신구 장착, 기본 철 무기에 칸 낭비 금지.
- 카이는 `team-cai-recruit-audit`("1부 종료 전 · 2부 육성·3부 확보 명단") notes에 둠(Fable 검토 59 M2: cai-06에 넣으면 묶음 물품 수가 1→6이 되어 지도 단추 ?q=Levin Sword와 그림 설명 물품 링크가 빠짐. 새 블록은 표시 블록 수 고정 검사(verify oldBlockCounts)에 걸리고, |plain도 링크를 없애지 못함). 나머지는 완료 묶음 notes에 더함(할 일 아래에 그려짐, 검토 59 L3 그대로). 체크 칸 없음.

## 1.2·DLC 2탄 배포 뒤 영입 빈칸 채우기 (2026-12-16, 작성 세션 Opus)

사용자 지시(12-16): 1.2와 DLC 2탄이 나왔으니 영입 정보를 찾아 전에 못 찾은 칸을 채운다. 찾은 것만 사실로, 못 찾은 것은 미확인 그대로(P09).

찾은 것:
- 신위 셋 Lv60 고정, 병종 고정: 아우로라 ザ・トライデント, 주라·스미르노스 ジ・アヴァタール(일본판 이름, 한국어판 이름 미확인). 퀘스트 첫 등장 3부 2구간([gamewith 595772](https://gamewith.jp/fefw/595772)·[595770](https://gamewith.jp/fefw/595770)·[595771](https://gamewith.jp/fefw/595771)).
- 안나 첫 등장 3부 2구간(한 공략, [gamewith 577617](https://gamewith.jp/fefw/577617)).
- 배포됨: "12-16 배포 예정" → "12-16 배포".

못 찾음(미확인 그대로): 안나 합류 레벨, 1.2 비밀 상점 영업 시간, 레다편 비밀 상점 열림(외전이 레다편에 없다는 것만 확인), 새 동료 넷의 지원·명성.

할 일: `recruits.json` 안나·신 셋 조건 16줄 고침 → U95 줄 미확인 목록 고침 → fast → 스냅숏·허용 목록 → 커밋.

결과(2026-12-16): `recruits.json` 조건 16줄(안나 4·신 셋 12)과 출처 4개, U95 줄 미확인 목록을 고침. 스냅숏 9개 파일 60줄 바뀜(허용 목록 `snapshot` 92항목, 기준 24a9e28). fast 통과. 배포 안 함(다음 배포에 함께).

사용자 결정(12-16): 신 셋 병종은 일본판 이름과 발음이 같은 한국어 이름으로 — 사전에 이미 있는 `{class:the-trident}`(더 트라이던트, 아우로라)·`{class:the-avatar}`(디 아바타르, 주라·스미르노스) 참조로 바꿈. 미확인에서 뺌. 허용 목록 다시 만듦(209항목).

## 새 동료 넷 남은 미확인 채우기 (2026-12-23, 작성 세션 Opus)

사용자 지시(12-20·12-23): 남은 미확인 4개를 다시 찾고, 새 동료 넷을 실제로 쓴 사람들의 평가도 찾는다.

찾은 것(출처끼리 다르면 어느 쪽을 왜 썼는지 적음):
- 안나 합류 레벨은 합류 시점에 따라 다름: 3부 2구간 42·4구간 50·5구간 55·6구간 60([annasnotebook 안나](https://annasnotebook.net/en/characters/anna/), 2구간 42는 [yuphastemple](https://yuphastemple.com/recruiting/)과 영상 댓글의 실제 플레이어도 같음). [outputlag](https://outputlag.com/guides/fire-emblem-fortunes-weave-recruit-aurora-smyrnos-jurah-anna/)의 "Lv60"은 늦게 영입한 값과 같음. 3구간 값은 못 찾음.
- 3부 비밀 상점은 하루 종일 영업, 밤 18:00~5:59는 1부 안나([annasnotebook DLC 2탄](https://annasnotebook.net/en/guides/dlc-wave2/)·[The Click](https://www.theclick.gg/how-to-recruit-anna-in-fire-emblem-fortunes-weave/)). outputlag의 "밤 노점"은 1부 글과 섞인 것으로 보고 쓰지 않음.
- 가격: 정가 20,000G×6 = 120,000G. 지금까지 적은 14,000G는 축복 '도구 가격 할인' 30% 값(84,000G)이었음 → 고침(annasnotebook 표).
- 레다편: 레다 1부에는 외전이 없고 10장 안나 상점은 외전 클리어로 치지 않음. 카이·디트리히·세오도라 가운데 한 루트에서 외전 클리어 뒤 그 루트 12장까지 완료하면 기록이 공유되어 3부에서 합류(annasnotebook·The Click). yuphastemple의 레다 "Not recruitable"은 레다 1부에서 조건을 못 채운다는 뜻으로 봄.
- 지원: 넷 모두 지원 대화 없음(annasnotebook, 신 셋은 Eurogamer 인용 기사도 같음). 영입에 필요한 지원·명성 조건은 yuphastemple·annasnotebook·outputlag 어디에도 없음 → 배지 '지원·명성 미확인'을 뺌(자동 합류 인물과 같은 값 0). 12-07 "배지는 지금대로" 결정은 자료가 없을 때의 것이라 대체.

할 일: `recruits.json` 안나·신 셋 조건·카드 이유·routes·출처 → U95 줄 → fast → 스냅숏·허용 목록 → 커밋. 사용자 평가는 화면에 넣지 않고 아래 결과에 적음.

결과(2026-12-23): 조건 16줄·카드 이유 1줄·routes·출처, U95 줄. 스냅숏 18개 파일(새 동료 넷 카드만), 허용 목록 기준 ee3e49f. fast의 여섯 검사 모두 통과(`canon-check`는 허용 목록 `snapshotOrder` 9개를 적은 뒤 따로 통과). 배포 안 함.

사용자 평가(화면에 넣지 않음, 이야기 결말을 말하는 댓글은 뺌):
- 직접 읽은 것: 영상 댓글 71개([신 소개](https://www.youtube.com/watch?v=WTkfjyyN5rE) 37, [1.2 소개](https://www.youtube.com/watch?v=rGf_kdvQ52M) 11, [결말 모음](https://www.youtube.com/watch?v=9YPQKmbtsME) 23), 직접 해 본 [블로그](https://lushgreengame.com/fe-bnssnk-kamisama/) 1. 영상은 배포일(12-16)에 올라와 첫인상이 많음. Reddit·game8·fire-emblem-matome는 접속이 막혀 못 읽음.
- 불만(가장 많음): 지원 대화 없음(추천 58로 1위), 레벨업·병종 변경 불가, 후반에 들어와 쓸 시간이 짧음. "능력을 융합한 내 동료보다 훨씬 약함" 1명, "스미르노스가 끝판의 내 카이만큼 강함" 1명.
- 호평: 가호 백사 소비 절반("그것만으로도 아주 좋음"), 아우로라가 가장 많이 언급됨. 블로그는 스미르노스 추천.
- 공략 사이트 평가(사용자 의견 아님): GameWith 스미르노스 SS·아우로라 S·주라 A·안나 B. annasnotebook은 한 자리면 아우로라, 둘이면 스미르노스, 셋이면 주라. 안나는 키운 코끼리병이 있으면 뺌.
