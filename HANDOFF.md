# 인수인계 문서 (2026-11-13)

다른 에이전트가 이 프로젝트를 이어받을 때 먼저 읽는 문서다. **사용자 규칙의 정본은 [docs/user-rules.md](docs/user-rules.md)다(검사로 강제, 2026-11-15). 이 문서와 다르면 그쪽이 우선한다.** 사용자 선호, 현재 게임 진행, 사이트 상태, 작업 규칙을 모았다. 자세한 원문은 링크한 문서가 정본이다.

## 1. 프로젝트 개요

《파이어 엠블렘 만자천홍》(Fire Emblem Fortune's Weave)을 즐기기 위한 개인 공략 사이트다. 코딩 결과물보다 **게임을 숙제처럼 느끼지 않고 즐기는 것**이 목적이다.

| 폴더 | 역할 |
|---|---|
| `C:\Users\hojin\Documents\fe-fortunes-weave-guide-megi` (이 저장소) | **현재 사이트.** Next.js 정적 사이트. 원본 공략 저장소(bubae/fe-fortunes-weave-guide)의 포크 `gvm1229/fe-fortunes-weave-guide`, 브랜치 `main` |
| `archive/` | 원본 공략. 참고용이며 수정하지 않고 앱에서 가져오지 않는다 |
| `C:\Users\hojin\Documents\fe-fortunes-weave-guide-main` | **이전 개인화 프로젝트. 2026-11-14부터 읽기 전용 참고.** 고치지 않고 가져오지도 않는다(`scripts/transfer.mjs`는 막아 두었다). 이 저장소의 `content/`가 데이터·문서·선호 기록의 정본이다. 루트 ID는 여기서 `cai`로 바꿨으므로 이전 프로젝트의 `kai`와 다르다 |

- 배포: Netlify 사이트 `fe-fortunes-weave-guide-megi` → https://fe-fortunes-weave-guide-megi.netlify.app (사이트 ID `ca844312-b942-4708-a9a2-7bcf0c812fe5`, 사용자 Netlify 계정에 로그인되어 있음)
- 로컬 개발: `npm run dev` → http://localhost:3000. 빌드: `npm run build`(정적 `out/`). 검사: `npm run lint`, 타입 검사, `npm run verify`.

## 2. 사용자 선호 — 게임

정본: 이 저장소의 `content/notes/knowledge/preferences.md`, `interface.md`, `final25-targets.md`, `training-advice-guardrails.md`. 새 선호는 여기에 날짜·출처와 함께 적고 `node scripts/refresh-manifest.mjs`로 해시를 갱신한다.

- **목표(2026-11-12 최신):**
  - 3부를 완성된 동료로 즐기고 **3부에서 모든 지원 대화를 본다.** 이를 위해 1·2부의 반복 육성을 받아들인다.
  - 네 루트를 합쳐 **영입 가능한 동료 전원을 영입**한다(**필수**, 2026-11-14). 한 인물은 조건이 가장 쉬운 한 루트에서 영입하고(지원 대화용 영입은 대화 상대가 모이는 루트 한 곳, U81 · 2026-12-01 대체), 스탯 융합용 중복과 그 루트에서만 볼 수 있는 대화용 중복만 둔다. 울턴드는 던전 반복을 쓰는 네 루트 모두. 지원 대화용 영입은 투자하지 않는다(1·2부 이야기 주력의 육성은 유지). 명단: 세오도라 27·레다 21·디트리히 29·카이 18(`recruit-all-plan.json` routeRoster, 2026-12-01 자코네 디트리히·마지데 세오도라로 이동, U81).
  - 인물은 조건이 쉬운 루트에 배정하되, 1·2부에만 C를 시작할 수 있는 지원 쌍은 같은 루트에 함께 둔다(대화 상대 우선).
  - 중복 영입은 다음 경우에만 둔다: 융합 능력 보완, 특별 탈것·지참품 보존, 그 루트 실전 필요, 같은 루트 지원 쌍.
  - 근거: `content/notes/recruit-all-review.md`, `content/notes/support-pairs-by-route.md`, `content/data/recruit-all-plan.json`
- **지원 올리기: 1부 12장 연회 반복 필수**(2026-11-14). 전투에서 마법 1회 → 지도 위 연회 장소에서 고기만 써서 연회 반복 → 고기·시간이 떨어지면 장 다시 하기(지원만 남는다). 회차마다 12장 영입을 다시 하고 주 1회 선물을 준다. 2부에는 연회가 없다. 대화는 마지막 회차 뒤 여관에서 본다. 3부는 다그시온 재영입 뒤 같은 방법, 인과 융합은 반복을 모두 끝낸 뒤(구간 다시 하기로 파편이 돌아오지 않는다). 영상: https://youtu.be/8iqNiN00y-Q · https://youtu.be/lzG_wX8Al8I
  - 그래서 영입만 하면 지원 수치는 문제가 아니다.
- **난이도:** 전 루트·전 부 **하드·캐주얼** 고정. 클래식 영구 사망 규칙을 적용하지 않는다.
- **진행 순서:**
  - 1부를 세오도라 → 레다 → 디트리히(재육성, 1장부터) → 카이 순으로 모두 끝낸다.
  - 단, 디트리히 1부를 1장부터 다시 하기 전에 남은 옛 디트리히 2부 저장을 먼저 완료한다(능력치 보존, U74, 2026-11-28). 새 디트리히 2부는 다시 완료로 자료를 쌓는다. [근거](content/notes/dietrich-old-war-clear.md)
  - 그다음 같은 순서로 2부를 직접 완료하고 3부로 간다.
  - 처음 보는 1부 이야기·컷신은 건너뛰지 않는다.
- **편성 선호:**
  - 리네·우술라·알렉산드라·단테를 쓰고 싶다. 여성 위주이지만 강제는 아니다.
  - 지양 10명은 영입만 하고 출격·훈련·시험을 하지 않는다: 양계·키로이카·밴디츠·마지데·골라이어스·자코네·대도·자스민·센트리온·타호니아.
  - 최종 25명 목표는 `content/data/final-roster.json`을 따른다. 궁수는 하르빈 대신 릴리안이고, 하르빈은 레다 1·2부에서 실전 체험한다.
- **보존:**
  - 이오·알렉산드라의 특별 탈것을 보존한다. 첫 반입은 비탑승으로 한다.
  - 알렉산드라 보관판은 상급 시험 합격 자체를 보류한다(3부 기준판은 카이판, U59).
  - 세오도라는 첫 2부 완료 전에 군단을 해제한다.
  - 3부 기준판은 카이판이 먼저다. 다른 루트판은 카이판에 합친다(탈것 유대 레벨, U59, 2026-11-25). 알렉산드라·이오 탈것 보존보다 우선한다.
  - 융합은 최종 25명만 한다. 25명 밖 동료는 쓰더라도 융합하지 않는다(U60, 2026-11-25).
- **조언 방식:**
  - 확인된 사실, 공략 정보, 추정, 미확인을 구별한다.
  - 이야기 반전은 먼저 밝히지 않는다.
  - 모르는 값은 묻고 추측해 채우지 않는다. 사용자는 질문을 많이 받기를 원한다.
  - 근거 없는 반복 육성 추천을 금지한다(`training-advice-guardrails.md`).
- **명칭:** 태양 열매(Thry Fruit), 라돈 꼬치고기, 라돈 잉어 등은 게임 한국어 이름을 쓴다(`content/notes/thry-fruit-name-review.md`).

## 3. 사용자 선호 — 작업 방식

- **역할 분담:**
  - **2026-11-15 최신(P12):** Fable 5.2는 자문(계획·디자인 값·검토)만 하고 코드를 쓰지 않는다. 코드 작성은 Opus 5.5 중간 강도가 맡는다. 아래 줄은 기록으로만 남긴다.
  - **2026-11-14:** Codex는 더 이상 쓰지 않는다. Claude(Opus 5.5)가 코드 작성자이고, Fable 5.2가 자문(계획·코드 검토·시각 검토)이다. 자문의 값 단위 계획은 `docs/fable-plan.md`다. 아래 Codex 관련 규칙은 기록으로만 남긴다.
  - **2026-11-13 이번 작업의 명시 예외:** 사용자가 원본 기능 이전의 남은 시각 검토·수정·커밋·푸시를 Codex가 끝내도록 역할 제한을 해제했다. 필요한 변경은 검증 뒤 Netlify 재배포까지 승인했다. 아래 기본 분담은 다른 작업에 대한 규칙으로 유지한다.
  - Claude는 **계획·디자인 결정·검토·커밋**을 맡는다. 토큰이 많이 드는 구현은 **Codex**에 맡긴다.
  - Codex 설정: 모델 `gpt-6.1-sol`, `service_tier="priority"`, `model_reasoning_effort="xhigh"`.
  - **Codex에 디자인 판단을 맡기지 않는다.** 디자인은 Claude가 `docs/design-spec.md`에 값까지 정하고, Codex는 그대로 구현한다. 사양에 없는 부분은 질문으로 남긴다.
  - 시각 검토는 Claude가 브라우저로 직접 한다.
- **커밋:**
  - 할 일 항목 하나마다 커밋하고 `origin main`에 푸시한다.
  - 작성자는 `gvm1229 <hojini1229@gmail.com>`(저장소 로컬 설정)다.
  - **공동 작성자(Co-Authored-By)·세션 링크·도구 이름 금지.**
  - 형식은 `<type>: <간결한 한국어 설명>`이며 끝에 문장부호를 쓰지 않는다. type은 feat, fix, docs, style, refactor, perf, test, build, delete, revert다.
- **검사 명령(2026-12-04, 정본 재구성 0·1단계):**
  - 수정 중에는 `node scripts/release.mjs fast`, 배포 전 한 번만 `check`. fast는 정본 사전(`scripts/canon-check.mjs`) → ID 기준 목록 → 화면 글 스냅숏 비교(`.tmp/fast-preview`에 따로 빌드) → 자료 검사(`verify.mjs`) → `tsc --noEmit`이고 관문 기록(`.tmp/release-gate.json`)을 쓰지 않아 배포할 수 없다.
  - 화면 글 스냅숏 `content/snapshot/*.txt`(`scripts/render-text.mjs`): 화면마다 보이는 글·그림 경로·단추·링크. 정적 HTML(할 일 탭·첫 화면·팀 최종 25인)과 브라우저(인물·준비·재료 탭, 인물 서랍, 시험 안내 서랍, 팀 백마술·루트 편성 탭, 팀 인물 창, 1단계부터 병종 문서 서랍 전부·팀 인물 창에서 여는 문서·병종 고르기 창). 일부러 바꾼 화면 글은 `fast` 뒤 `node scripts/render-text.mjs --out .tmp/fast-preview/out`(check 뒤면 `--out` 없이 `.tmp/complete-preview/out`)으로 새로 쓰고 diff를 함께 커밋한다. 루트 예산 문서·병종 문서 밖의 참고 문서 서랍은 범위 밖.
  - 체크 ID 기준 목록 `content/canon/ids-baseline.json`(`scripts/ids-check.mjs`): 더하기만. 새 ID는 `--add`. `--live`는 관문 밖에서 실제 진행 기록을 읽기만 해 열쇠가 자료에 모두 있는지 본다.
  - `check`는 브라우저 검사 12개를 4개씩 동시에 돌리고 단계별 시간을 `release-gate.json`의 `timings`에 남긴다. 한 번 쓰고 끝난 고치기 스크립트는 `scripts/archive/`(관문 해시 제외).
  - 루트판(2026-12-04, 2단계): 인물 육성 자료(경로·기능 목표·준비도·편성 역할·전차병)의 정본은 `content/canon/builds/<루트>.json`이다. 옛 phase-goals·training-priorities·unit-readiness·roster-selection·roster-plan·cai-charioteer 파일은 7단계에 지웠다(검사는 `scripts/lib/canon-read.mjs`가 같은 이름으로 정본에서 만든 옛 모양을 읽는다). class-path-reasons는 남지만 고치지 않는다(루트판을 고친다). 글 속 이름은 참조(`{c:id}`·`{class:id}`, 경로 밖 병종은 `{class:id:other}`)로만 쓴다. 화면 글이 바뀌면 `content/canon/migration-allow.json` `snapshot`에 이유를 적어야 canon-check가 통과한다(옛 파일 재생성 대조 `regen`은 7단계에 지움). 틀이 만드는 문장은 명사형([U91]).
  - 팀·영입(2026-12-04, 3단계): 팀 화면(최종 25인·후보·편성안·체험·손익·백마술 강조·지양·인물 설명)의 정본은 `content/canon/team.json`, 영입 배정·영입만 카드·영입 조건은 `content/canon/recruits.json`, 인물 탭 카드 순서·정렬 열쇠·루트 사본 설명은 루트판(`cards`·`order`·`description`)이다. 옛 final-roster·recruit-only-cards·recruitment-gates·character-copy·display-parity는 7단계에 지웠다. recruit-all-plan.json은 pairCoverage·duplicates 때문에 남고 assignments는 정본에서 만든다. 팀 루트 편성은 `lib/canon/views.ts` routeRosterView가 루트판에서 만든다. 새 스냅숏 파일은 배포 전까지 `migration-allow.json` snapshotAdded 사본(`content/canon/snapshot-added/`)과 비교한다.
- **진행 기록 데이터베이스(2026-11-28, U75):**
  - 체크·내 상태·인물 육성 기록은 MongoDB Atlas(데이터베이스 `fefw`, 문서 `progress/main`)에 있다. 누구나 보고, 고치기는 로그인(아이디 gvm1229) 뒤에만.
  - API: `netlify/functions/api.ts`(`/api/progress`·`/api/session`·`/api/login`·`/api/logout`·`/api/history`). 비밀 값은 Netlify 환경 변수 `MONGODB_URI`·`AUTH_USER`·`AUTH_PASS_HASH`·`SESSION_SECRET`에만 있다. 비밀번호를 바꾸려면 `scripts/hash-password.mjs`로 해시를 만들어 `AUTH_PASS_HASH`를 바꾼다.
  - 시험: `scripts/api-check.mjs`(시험용 DB `fefw_check`, 비밀 값이 필요해 배포 관문 밖에서 손으로 돌린다: `CHECK_PASSWORD` 환경 변수). 배포(`release.mjs deploy`)는 초안 배포에서 API를 확인한 뒤 본 배포하고 실제 주소도 확인한다.
  - 변경 기록(U76): 저장할 때마다 `history` 모음에 바뀐 칸만 남긴다(한 건 200~600바이트, 512MB에 백만 건쯤). 육성 기록은 추가·삭제·수정만(메모 글은 남기지 않음). 같은 칸을 15초 안에 이어 고치면(숫자 입력·메모) 한 건으로 합친다. 기록 관리 → 변경 기록에서 본다(`/api/history`).
  - 모든 기기 로그아웃(쿠키를 잃어버렸을 때): `SESSION_SECRET`을 새 무작위 값으로 바꾼다. 로그인 실패 제한은 IP별 15분 10번·전체 100번이다. 비밀번호가 길고 무작위면 추측 위험이 낮다.
  - Atlas Network Access는 Netlify 함수 IP가 바뀌므로 0.0.0.0/0 허용이 필요하다(접속은 사용자 이름·비밀번호로 막힌다). 개발 서버·검사용 정적 서버에는 API가 없어 예전처럼 브라우저 저장소에만 쓴다.
- **기록:**
  - 사용자의 새 선호·결정은 같은 응답 안에서 `notes/knowledge/`(이전 프로젝트)에 날짜와 출처를 붙여 기록한다.
  - 진행 수치는 git 무시 폴더 `progress/docs/progress.md`·`progress/docs/routes/*/progress.md`에 기록한다(2026-11-15부터 사이트에 넣지 않음). 실제 한 일·계획·미확인을 구분한다. 할 일·인물·준비 글의 개인 진행 문장 금지는 2026-11-28 사용자 결정으로 없앴다(개인화 공략이라 개인 사정을 써도 된다). 개인 값(잔액·체크)은 여전히 progress/에 둔다.
- **금지:**
  - `hive` 명령과 전역 지식 저장소 기록. 이 프로젝트 내용을 전역·외부로 보내지 않는다.
  - 사용자 체크 기록을 테스트 값으로 덮어쓰기.
  - `archive/` 수정.
- **답변:** 짧고 쉬운 한국어로 한다.

## 4. 디자인 규칙 요약

**2026-11-13 최신 사용자 선택:** 새 디자인의 기반은 B(Checklist Design)의 미감과 반응형 구성이다. A(PackItEasy)에서는 접히는 체크리스트 묶음과 맨 위 중앙 체크리스트·배경 이미지(루트 주제색과 군주 오벨리스크 일러스트 활용 가능)를 가져온다. C에서는 완료에 가까워질수록 진행 막대 색이 바뀌는 것만 가져온다(→ 2026-11-14 대체: 모든 진행 막대는 흰 바탕·초록, U34). C의 배치·학습 기능은 채택하지 않는다.

현재 첫 화면의 네 군주 일러스트·공식 문장·주제색·나란한 오벨리스크 구성은 보존한다. 3부는 더 크게 보이게 하고 작은 버튼 대신 영역 전체로 진입한다. 첫 화면 외 기존 디자인은 보존 대상이 아니다. 최소 글자 18px·그림·기능·실제 체크 보존은 유지한다. 선택 기준을 구현했으며 2026-11-14 검토 결과는 §6과 docs/redesign-review.md를 따른다.

정본: `docs/design-spec.md`의 **현재 승인된 디자인 방향**. 아래는 이전 구현 요약이며 새 방향과 충돌할 때 정본의 최신 절이 우선한다.

- **색:** 루트 primary 색이 배경과 큰 면을 차지한다. secondary는 두 번째 면, accent(금색)는 진행·체크·현재 표시에 쓴다.
  - 카이: 파랑·갈색·금
  - 세오도라: 노랑·갈색·금
  - 디트리히: 검정·흰색·금
  - 레다: 장미·진한 장미·금
  - 3부: 보라·진한 보라·금
  - 밝게·어둡게 값은 사양 표에 있다.
- **버튼:** 모두 채운 버튼이다. 테두리만 있는 버튼은 금지한다.
- **문구:** AI 상투 문구·장식 문구를 금지한다. 이름·수치·조건·행동만 쓴다.
- **첫 화면:**
  - 스크롤 없이 한 화면에 들어간다(가로 화면. 세로 화면은 카드를 위아래로 쌓고 스크롤 허용, U38).
  - 군주를 게임 오벨리스크 순서 **카이 → 디트리히 → 세오도라 → 레다**로 둔다.
  - 각 초상화 위에 진행 순서 배지를 단다("루트 진행 순서: 1st": 세오도라 1, 레다 2, 디트리히 3, 카이 4).
  - 공식 문장을 쓴다(한국닌텐도 공식 캐릭터 페이지 출처). 사용자가 준 견본 그림은 색 참고용이다.
- **초상화 시기:** 1·2부와 대시보드 루트 칸에는 **타임스킵 전**, 3부에만 타임스킵 후 초상화를 쓴다.
- **루트 분리:** 한 루트 화면에 다른 루트 정보를 보이지 않는다.
- **배치:**
  - 데스크톱에서는 옆 메뉴, 할 일 머리, 오른쪽 보조 칸을 고정한다.
  - 휴대폰에서는 위 띠와 아래 탭을 고정한다.
  - 열면 현재 장으로 이동하고, 완료한 장은 48px 한 줄로 접는다.
- **글:**
  - 글 덩어리를 금지한다. 한 문단은 최대 2문장이다. "자세히" 접기는 쓰지 않는다(2026-11-13 대체, U11).
  - 금액·조건은 표로 만든다.
  - 인물 정보는 2열 표로 보여 준다.
  - 최소 글자는 18px이다.
- **그림:**
  - 원래 공략의 모든 초상·아이콘·지도·이벤트 그림을 보여 준다.
  - 원본 비율을 지키고 자르지 않으며, 누르면 확대한다.
  - 같은 구역의 얼굴 크기는 같게 한다(28/48/96). 같은 묶음에서 같은 얼굴을 반복하지 않는다.

## 5. 게임 진행 기록

개인 게임 진행(장·레벨·자원·영입 현황)은 공개 저장소에 두지 않는다(2026-11-15 사용자 결정). git 무시 폴더 `progress/docs/`(`handoff-game-state.md`, `progress.md`, `routes/*/progress.md`)에만 있다. 사이트·저장소의 어떤 글에도 옮겨 적지 않는다.

- 체크 기록: 저장소의 사이트 자료에는 넣지 않는다. 2026-11-28부터 진행 기록 데이터베이스에 있고(U75, 위 「진행 기록 데이터베이스」), 개발·검사 서버(localhost, API 없음)에서만 예전처럼 브라우저 저장소에 쓴다. `기록 관리 → 내보내기` JSON은 백업용이다.
- 내 상태(2026-11-15 사용자 요청): 머리 막대 `내 상태`(600px 미만은 기록 관리 메뉴 안) 서랍에서 축복 단계·가호 레벨·인과의 파편·골드를 고친다. 같은 저장 키의 `status` 필드로 체크와 함께 내보내기·가져오기한다(`lib/check-state.ts` `validateStatus`). 축복 목록은 `content/data/boon-catalog.json`(hyperwiki 31종·신 6명, `steps`가 시작 전 13개와 레다·디트리히·카이 축복 구매 체크까지 35개와 연결). 저장소 값은 느슨하게 읽고(모르는 축복은 버림) 가져오기 파일만 엄격하게 검사한다. 내 상태가 없는 예전 파일을 가져오면 지금의 내 상태를 유지한다. 브라우저 검사: `npm run test:status`. 가진 단계의 구매 체크는 자동 완료로 보이고 체크 기록에는 쓰지 않는다. 공개 자료에 개인 구매 여부·잔액을 넣지 않는다(verify가 검사).
  - 개인 사본: git 무시 폴더 `progress/checklist.json`(이전 `content/checklist-seed.json`·`content/data/checklist.json`·`content/theodora-progress-import.json`을 옮김, revision 237). 2026-11-28에 `my-progress-with-builds.json`(revision 240)을 데이터베이스에 넣었다. 이제 정본은 데이터베이스다. `verify.mjs`는 이 파일이 있을 때만 읽는다.

## 6. 사이트 상태와 남은 일

### 2026-12-04 정본 재구성 진행 중 (다음 세션은 여기서 시작)

- 계획과 단계별 결과: [docs/canon-restructure-plan.md](docs/canon-restructure-plan.md). 사용자 승인을 받았다.
- 배포 완료:
  - 최종 25인 검토 반영(docs/fable-review-31.md)
  - 0단계 안전망(37): 화면 글 스냅숏, ID 기준 목록, `release.mjs fast`, 브라우저 검사 동시 실행
  - 1단계 사전(40): `content/canon`의 기능·병종·인물·물품
  - 2단계 루트판(41): `content/canon/builds`, 인물 화면 틀, U91 명사형 규칙
  - 3단계 팀·영입(42): `team.json`·`recruits.json`, 팀 루트 편성의 HTML 뜯기 제거
  - 4단계 훈련·골드·인계(43): `training.json`(짝은 계산, `lock` 해시), `gold.json`, 루트판 `roster.handoff`. 결과·남은 빚은 계획 문서 "4단계 결과"
- 사용자 결정(12-04) 반영 완료: 카이 1·2부 우선 전력(part1Core·part2Core)·인계 명단·롱 보우 사용자에서 누조를 뺐다. 카드는 "영입만 · 육성 없음" 그대로(U42 줄·[U42] 검사).
- 5단계(할 일) 진행 중:
  - 배포한 스테이지: 공통 기반과 스테이지 1 `leda-war-plan`(44), 스테이지 2 `theodora-war-plan`(45), 스테이지 3 `dietrich-war-plan`(46), 스테이지 4 `cai-war-plan`(47), 스테이지 5 `part3-plan`(48), 사용자 결정 반영(49), 손 글 명사형(50), 스테이지 6 `cai-plan`(51), 사용자 결정 12-07(52), 스테이지 7 `leda-plan`(53). 각 docs/fable-review-NN.md. 다음 스테이지 시작 전: `migration-allow.json`의 `snapshot`·`snapshotAdded`를 비우고 `content/canon/snapshot-added/`를 지우고 `snapshotBase`를 이 배포 커밋으로 옮긴다.
  - 할 일은 `content/canon/chapters/<stage>.json`만 고친다(옛 `playbook.json`·`content/derived/checklist.json`·`display-overrides.json`은 7단계에 지움). 화면 글이 바뀌면 `migration-allow.json` `snapshot`에 이유를 적는다. 할 일·묶음을 지울 때는 ID를 `content/canon/retired-ids.json`에 옮긴다.
  - 스냅숏 `task-labels.txt`(체크 칸 글 = '다음 할 일' 원문)를 더했다(스테이지 1 배포부터 커밋된 스냅숏).
  - 사용자 결정 12-05 반영 배포(49, docs/fable-review-49.md): 카이 2부 로레타·피터르·그자람·미카엘라는 자격만·출격은 전차병([U13]), 3부 로레타 궁수 묶음은 2구간 융합 뒤([U40]), 훈련 표 묶음 머리에 모든 줄 얼굴([U92]). 화면의 장은 장 파일이 정한다(`block.chapter`).
  - 2부·3부 장 파일 손 글 명사형 배포(50, docs/fable-review-50.md). 장 파일 손 글은 canon-chapters-check가 [U91] 끝맺음을 검사한다.
  - 스테이지 6 `cai-plan` 배포(51): 1부 틀 7개, 손 글 명사형. 사용자 결정 12-07 배포(52): 1부 1~3장 골드는 3부 표 꼴·5장 예시 줄 없음([U93]), 지원 대상 단추는 늘 얼굴([U94], 화면 검사). 레다·세오도라·디트리히 1부는 옮길 때 [U93] 적용(장 파일에 hand·example·bare 없음).
  - 스테이지 7 `leda-plan` 배포(53): 틀 6개 + 새 틀 `service-sunday`(일요일 갱신 봉사 꼴), 손 글 명사형, [U93] 1~3장 표 꼴·5장 예시 줄 삭제, 지원 집중 줄 `bare` 없음([U94], 막타 배분 `bare` 목록은 있음). 결과는 계획 문서 "5단계 스테이지 7(leda-plan) 결과".
  - 스테이지 8 `theodora-plan`(커밋 48e25d8·04a4475, Fable 검토 54 지적 반영, 배포 안 함 — 아래 새 방식대로 마지막에 한 번 배포): 틀 4개(`service-sunday` 인자 `pass`로 세오도라 봉사 꼴), 손 글 명사형, [U93] 1~3장 표 꼴, 1부 골드 꼴 표식은 `gold.json`에(줄 나눔은 그리는 쪽 규칙 한 벌), 점검 표 앞 문단 `lead`, 선물 꼴 표식 `|gift`. 결과·질문 8은 계획 문서 "5단계 스테이지 8(theodora-plan) 결과".
  - 스테이지 9 `dietrich-plan` 옮김(계획 문서 "5단계 스테이지 9 결과", 배포 안 함). 5단계 끝. 다음: 6단계. 루트판 손 글·hand-text.ts는 6단계까지 예외. 순서·스테이지마다 할 일은 계획 문서 "5단계 작업 계획", 1부 골드·틀·메모 자리 처리는 "5단계 스테이지 6(cai-plan) 결과"·"스테이지 7(leda-plan) 결과"·"스테이지 8(theodora-plan) 결과".
- **배포 끝(2026-12-07, Fable 검토 54, 원본 해시 0d3d8bdf0d9a6d46, push fe249ea):** 스테이지 8·9, 6·7단계, 1.2 반영(U95)을 한 번에 배포하고 실제 사이트 네 루트·3부 화면에 안나·신 카드를 확인했다. 재구성 계획 끝. 허용 목록 `snapshotBase`는 질문 8·9 배포(Fable 검토 55)까지 ab874f9 그대로 두고 항목을 쌓았다. 그 배포 뒤 다음 작업 시작 전에 `snapshotBase`를 마지막 배포 커밋으로 옮기고 `snapshot`·`snapshotAdded`·`snapshotOrder`를 비운다. 남은 일: 아래 열린 일·열린 질문뿐.
- 남은 단계: 없음(5~7단계·1.2 반영 끝).
- **6단계 끝(2026-12-07, 배포 안 함):** 계획 문서 "6단계 작업 계획"·"6단계 결과". 봉사 순서는 루트판 `service`, '교대·투자' 줄은 루트판 `summaries['1']`, 준비·재료 글은 `content/canon/prep.json`, 시험 안내·백마술 책 트리는 `content/canon/docs.json`, 루트판·gold·training·prep 글은 [U91] 명사형(`checkCanonNoun`). 다음: 7단계(계획 문서 4절 7단계 줄과 '마지막에 지울 것', 6-9 예산 문서 포함). 옛 파일을 읽는 곳 표는 세션 메모 폴더 `stage6-7-map-20261207.md`(저장소 밖)·계획 문서 4절.
- **7단계 끝(2026-12-07, 배포 안 함):** 계획 문서 "7단계 작업 계획"·"7단계 결과". 앱·검사는 `content/canon/`만 읽고 옛 파일 27개(react-content·display-overrides·display-parity·derived/checklist·presentation·옛 content/data 사본 등)와 대조 스크립트를 지웠다. 검사가 옛 모양이 필요하면 `scripts/lib/canon-read.mjs`가 정본에서 만든다. 은퇴 ID는 `content/canon/retired-ids.json`, 문서 서랍 생성물(documents·reference-documents·final25)은 `node scripts/derive-documents.mjs`. 다음: 아래 '맨 뒤 할 일'(1.2 업데이트·안나·신 영입).
- **1.2 반영 끝(2026-12-07, 배포 안 함):** 안나·아우로라·주라·스미르노스를 네 루트 1·2부와 3부 인물 화면 영입만 카드로([U95], `recruits.json` 사전 밖 `name` 카드, 초상화·선물 없음). 결과·계획과 다른 점은 계획 문서 "1.2 업데이트 반영 결과". 남은 일 없음 — 다음은 마지막 한 번 `node scripts/release.mjs check` → Fable 검토 1회 → 지적 고침 → 커밋 → `deploy`.
  - 해결(12-07 미확인 재조사): 안나 1부 외전 '황금색의 비밀' 장 번호 확인 — 카이 10장·디트리히 10~11장·세오도라 11장(레다편 없음). 기존 1부 할 일 줄(카이 10장·디트리히·세오도라 '안나 외전')에 외전 이름을 맞췄고 영입 조건 글도 고침. 결과·남은 미확인은 계획 문서 "미확인 재조사 반영 결과 (2026-12-07)".
  - 사용자 결정 12-07: 세오도라 10~12장 마법병 훈련 목적의 지난 글("단테 흑C·리네 백C 확인 · C 반복 없음") 삭제(training.json 7~9장/10~12장 줄 나눔, 커밋 5d85e18). 배포 안 함(다음 배포에 함께).
- 배포 전 마지막 묶음(새 방식): 스테이지 8·9와 6·7단계·1.2 반영을 모두 끝낸 뒤 한 번 `check` → Fable 검토 → 배포. 허용 목록 `snapshotBase`는 ab874f9(검토 54·55 배포까지의 기준, 위 배포 끝 줄 참고) 그대로 두고 항목을 쌓는다.
- **진행 방식 바뀜(2026-12-07 사용자 결정, AGENTS.md P11·P12, docs/user-rules.md P11·P12):** 묶음·단계마다 Fable 검토도 배포도 하지 않는다. 할 일마다 `node scripts/release.mjs fast`와 커밋만 한다. 남은 일을 모두 끝낸 뒤 한 번 `check` → Fable 검토 1회 → 지적을 한 번에 모두 고침 → 재검토 없이 직접 확인(fast·check)한 내용을 docs/fable-review-NN.md에 적고 "남은 지적(낮음 포함): 0" → 커밋 → `deploy`(fable-review-40~42 형식). Fable 재검토는 높음 지적이 있을 때만. 지금 배포된 것은 ab874f9(스테이지 7)까지이며, 스테이지 8부터는 마지막 배포에 함께 나간다. 하위 에이전트·Fable 지시문과 읽는 파일은 꼭 필요한 범위로 줄인다. 차례는 배포 완료·사용자 결정이 필요한 막힘·단계 완료 때만 끝낸다.
- **맨 뒤 할 일(재구성 5~7단계 뒤, 사용자 선택 "재구성 끝난 뒤"):** 1.2 업데이트 내용(https://m.ruliweb.com/news/board/1001/read/2367770)을 공략 정본에 반영한다. 원본 공략으로 확인되는 것만 반영하고 확인 안 되면 "미확인"(P09). 사용자 결정(12-07): 안나와 신들은 모든 루트에서 반드시 영입 명단에 넣는다(최종 25인일 필요는 없음) — 그 작업에서 docs/user-rules.md에 U95 줄과 [U95] 검사를 함께 더한다(검사 없는 줄은 verify가 막음). 계획은 실행 전에 계획 문서에 적는다.
- 열린 질문 8·9 답함(사용자 결정 12-07, 계획 문서 "사용자 결정 (2026-12-07, 질문 8·9)"): 8 할 일 화면이 맞음 — 세오도라 인물 카드 마감을 로레타·시로코 "8장 종료 전", 단테·리네 "9장 종료 전"으로(훈련 표 10~12장 마법병 줄도 바뀜). 9 지움 — 세오도라 1부 9장·11장 대상 없는 '지원 집중' 줄 삭제. 배포 안 함(다음 배포에 함께).
- 1.2 배지(지원·명성 미확인)는 지금대로(사용자 결정 12-07).
- 작업 방식:
  - 고치는 동안은 `node scripts/release.mjs fast`를 쓴다.
  - 배포 전 한 번 `check`를 돌린다.
  - Fable 검토(P01·P03)를 거친 뒤 `deploy`한다.
  - 코드는 Opus 5.5 중간 강도가 쓰고, Fable은 검토만 한다(P12).

### 2026-11-27 고침 5건(작업 폴더 claude/yuphas-design-sample, 배포 전·Fable 검토 대기)

- 계획 docs/fixes-impl-plan.md(끝에 Fable 검토), 자문 docs/fixes-round-plan.md, 디자인 값 docs/design-spec.md "고침 5건" 절. 규칙 U68~U72(U02·U25·U26·U65·U66 대체 표시).
- 인물 탭 = 서랍 머리 카드 격자(components/people.tsx), 준비 탭 = 그림 다섯 묶음(lib/prep.ts, 뺀 글 docs/reference/prep-common.md), 지원 표 얼굴 줄 높이, 루트 머리 '팀 25인' 단추, 휴대폰 팀·루트 탭 빈 칸 없앰.
- 할 일 지도 단추: 장소 주소 → 물품 검색 → 루트 지도(lib/map-target.ts, 장소 표 scripts/yuphas/places.mjs → content/data/yuphas-place-routes.json). 개수는 scripts/yuphas-links-check.mjs가 출력.
- 인물 육성 기록: 체크 기록 파일의 선택 필드 `builds`(lib/check-state.ts validateBuilds·sanitizeBuilds·nextBuilds, components/checks.tsx setBuild). 서랍 '내 기록'(components/build-editor.tsx), 병종 고르기 창(components/class-picker.tsx, 자료 content/data/yuphas-classes.json ← scripts/yuphas/classes.mjs), AI용 복사(lib/build-text.ts). 검사 scripts/builds-check.mjs(배포 관문 DATA), status-browser-check.mjs [U72](3000번 서버에서는 멈춤).
- 비교 사진 docs/screens/fixes-compare.html(git 무시 폴더).

### 2026-11-27 yuphastemple 통합(작업 폴더 claude/yuphas-design-sample, 커밋 전·사용자 검토 대기)

- 계획 docs/yuphas-integration-plan.md, 디자인 정본 docs/design-spec.md 맨 위 절, 규칙 U64~U67(U28 폐지, U02·U05·U07·U14·U24·U26·U36·U43·U46·U48·U55 대체).
- 어두운 화면만. 이름 규칙: 누를 수 없는 배지 = 한국어, yuphastemple 새 탭 단추 = 영어(lib/yuphas.ts, components/yuphas.tsx, 이름표 content/data/yuphas-links.json은 scripts/yuphas/build-links.mjs가 만든다).
- 인물 서랍·팀 인물 서랍은 yuphastemple 인물 카드 + 선호 선물·음식 + 지원 표(lib/yuphas-profile.ts가 서버에서 줄임). 재료 서랍·지도 사진·참고 문서 화면·비교 근거 탭·원문 기록 삭제. 옮긴 글은 docs/reference/(scripts/yuphas/reference-docs.mjs).
- 비교 사진 docs/screens/yuphas-compare.html.

### 2026-11-15 화면 일관성 정리 · 아나톨리아·그자람 병종 확정

- 아나톨리아 최종 병종 드루이드 유지. 서랍 `주요 무기·마법`과 비교 근거에 샐러맨더(격투술 E 건틀릿 · 마법 피해 · 사거리 1-2, 공략 자료 기준·게임 확인 전). 그자람 소드 마스터 유지(드래군 검토 뒤). 기록: `content/notes/knowledge/final25-targets.md`.
- 일관성 정리 값은 `docs/design-spec.md`의 "일관성 정리 · 2026-11-15" 절: 배지 일반 아이콘 채움, 단추·입력 모서리 10px, 칩 한 모양(28px), 표 머리 칸 왼쪽·위(120px, 휴대폰 100px), 인물 표 기능 등급을 배지 안으로, 장 선택·완료 숨기기 채움, 접기 표시 하나, 제목 크기 30/28/22/20, 배지는 이름과 값 사이에서만 줄바꿈.
- 검사: `scripts/consistency-browser-check.mjs`(배포 관문에 포함). 규칙 U53~U57, P12.
- 역할: Fable 5.2는 자문만, 코드는 Opus 5.5 중간 강도(P12).
- 배포는 `node scripts/release.mjs check` → Fable 검토 기록 → `node scripts/release.mjs deploy`.
- 남은 미확인: 샐러맨더 개수와 무우와의 배분, Shield of Zephyrus의 한국어판 이름·효과 문구, 드래군 이동 6/7.

### 2026-11-15 사용자 규칙 강제 · 지원 대화 190쌍 대조 · 배포 관문

- 사용자 지시 전부를 [docs/user-rules.md](docs/user-rules.md)(U01~U51, P01~P11)로 모았다. 검사: `scripts/rules-check.mjs`(verify가 부름)·`scripts/rules-browser-check.mjs`(`npm run test:rules`)·기존 검사의 `[Uxx]` 표시.
- 배포는 `npm run release:check` → Fable 검토(`docs/fable-review-N.md`에 `검토 대상 해시`·`남은 지적(낮음 포함): 0`) → 커밋 → `npm run release:deploy`. 직접 netlify 명령 금지.
- 루트별 지원 대화: Anna's Notebook 전체 190쌍(`content/data/support-pairs-source.json`)과 한 쌍씩·단계까지 맞췄다. 보나파르트–릴리안·레다–세오도라·보나파르트–토비아스·릴리안–토비아스 추가, 출처에 없는 세오도라–피아나·세오도라–카타냐 제거(할 일 글 포함), 세오도라–릴리안은 세 단계 모두 어느 부라 3부 시작 목록으로. 1·2부 한정 110쌍(해결 108·불가 2).
- 카이 주간 훈련 후보에서 누조를 뺐다(투자 없음·12장 영입). 팀 루트 편성 칩에서 아래 카드와 겹치는 얼굴을 뺐다.

### 2026-11-15 개인 진행 전수 제거 · Fable 검토 12 반영(docs/fable-review-12.md)
- **원본 자료·작업 기록은 공개하지 않는다**: `scripts/run.mjs`가 `content/data`(→/reference-data)와 `content/attachments`(검증 JSON·작업 화면 사진, →/reference-files)를 더는 복사하지 않고 지운다. 문서의 해당 링크는 글자만(`components/documents.tsx`). header-browser-check가 404를 확인.
- **화면 자료의 주인 상태 칸 삭제**: unit-readiness `reported`(실측 레벨), god-service-plan `lastReported`, purchase-plan 보고 칸. 할 일·인물·준비·시험 글의 옛 저장 전제("옛 디트리히", "현재 디트리히는 1부 12장 완료", "이월 가호 레벨 값", "이번/새 재육성")는 일회성 스크립트(실행 뒤 삭제)(태그를 건너뛰며 맞추고 태그 짝을 보존).
- **문서**: `routes/dietrich/roster.md`·`notes/questions.md`는 일반 안내 몇 줄만 남김. combat-review·restart-review·plan 등 약 60개 문서에서 주인 상태 문장 삭제(사용자 결정: 문서는 두고 문장만).
- **verify**: 표시 글·문서 본문 전체에 개인 진행 꼴 검사(옛 2부·첫 전투 전이다·17→20·7장 후반·50시간·이번 재육성 등 추가), Markdown 표 머리줄·칸 수 검사, 바닥 날짜 단위 시험(순서가 어긋나도 뒤로 가지 않음).
- 바닥 날짜는 첫 미완료 묶음까지의 가장 늦은 날짜(디트리히 11·12장에서 되돌아가지 않음). 그림 없는 선물은 일반 선물 아이콘. 쓰지 않게 된 진행 막대 단계 코드(`lib/progress.ts`) 삭제.

### 2026-11-15 Fable 검토 11 반영(docs/fable-review-11.md)
- **개인 진행 글 2차 제거**: 태그가 끼어 못 바꾼 할 일 글(현재 Lv(실측)·마지막 실제 가호)·인물 원문(사용자 확인 Lv(실측) 줄)·팀(파비오 마력(실측)·옛 디트리히판)·준비(마지막 보고 가호)·참고 문서 약 55줄. 일회성 스크립트(실행 뒤 삭제)(문서는 해당 문장만 빼는 방식, 사용자 결정). `verify.mjs`는 이제 나무의 글자를 이어 붙여 할 일·표시·덮어쓰기·참고 문서·문서 본문을 모두 본다.
- **영입만 카드 36장**: 다른 루트에 주 카드가 있어도 그 루트에서 영입하면 카드를 단다(울턴드는 "던전 회복용 영입", 로레타·에스메랄다 사본은 융합 후보 한 줄). 3부 화면은 3부 대화를 보인다. 인물 서랍에도 역할·지원/명성·영입 목적 배지(`PersonTags`), 영입만 동료의 접힌 칸 이름은 「영입 조건」.
- **선물 이름**: 고슈·소슈 → 홍소·창소(turam.dev 도감, `fix-gift-names-20261115.mjs`). 「비싼 선물」은 500G 이하 물품을 뺀다(`affordable-gifts.json` otherCosts).
- 누조 "선더 소드를 들고 온다" 메모 4곳도 "한 곳에서만 확인"으로, 옮긴 진행 문서 링크 9개는 글자만. 진행 막대 테두리 #767676, 제목 초상화 단추 44px(간격 8px).

### 2026-11-15 영입만 동료 카드 13명 · 개인 진행 글 제거 · 휴대폰 머리 · 지원 대화 단추
- **카드 없던 13명**(자코네 누디누 대도 나타 디에고 자스민 키로이카 골라이어스 양계 밴디츠 시몬 마지데 페페): `content/data/recruit-only-cards.json`(루트 카드 18개, `scripts/add-recruit-only-cards-20261115.mjs`가 할 일 목록·「루트별 지원 대화」 표에서 만든다)로 `peopleFor()`가 '지원 대화용 영입' 카드·서랍을 만든다. 육성 자료 없이 영입 이유(그 루트의 1·2부 대화, 없으면 3부 대화)·합류 장·지원/명성·선물만.
- **싼 선물 12명 추가**(`affordable-gifts.json`): yuphastemple 인물 페이지의 매우 좋아함·좋아함 중 500G 이하, 가격·id 순 6개(이전 `collect_affordable_gifts.py` 규칙). 같은 물품도 인물마다 반응이 달라 `reactions`를 둔다. 새 물품 4개(채소 병절임·화분 채소·살라미스 과자·짐승고기와 모래벌레 진미)는 그림 없음(내려받기 막힘).
- **개인 진행 글 제거**: 일회성 스크립트(실행 뒤 삭제)(축복 (구매 기록)·파편 N·7장·현재 Lv(실측)·현재 명성2 등 → 중립 안내). progress 문서 12개는 `progress/docs/`로 옮김(`move-progress-docs-20261115.mjs`), `derive-checklist`가 progress.md를 건너뛴다.
- **여관 짝 식사**: 아직 영입하지 않은 두 사람도 식사로 서로 지원이 오른다(사용자 게임 확인) → 확인·대안 문구 제거.
- **확인 안 됨 표시**: 누조 12장 선더 소드(세오도라·레다·카이 영입 줄), 제스터–레다 C(레다 합류 줄). `mark-unverified-20261115.mjs`.
- **화면**: 휴대폰(600px 미만) 머리 128→104px·바닥 날짜 56→40px, 묶음 제목 초상화를 누르면 인물 서랍(접기는 그대로), 「이 장의 인물」 아래 「루트별 지원 대화」 단추.

### 2026-11-15 이름 되풀이 오류 · Fable 검토 10 반영

- 영어판 그림의 영어 이름까지 한국어로 바꿔 생긴 "반짝반짝어가 반짝반짝어 위치입니다"류: 그림 설명을 "목록의 Paradise Fish가 반짝반짝어입니다"(Yuna Mei=유나메이, Thry Fruit=태양 열매)로 되살렸다. "탐색 파견(탐색 파견)" 등 같은 말 괄호 11종·"페잔 관문 페잔 관문"도 고쳤다(`scripts/fix-caption-tautology-20261115.mjs`, `fix-dup-names-and-loop-20261115.mjs`). `verify.mjs`가 "X(X)"·"X가 X다"를 막는다.
- 연회 반복(검토 10): 마지막 회차에서 외전·영입 뒤 다시 하기 없이 연회를 한 번 더 해 오르헬·티아라·디에고(세오도라), 제스터(디트리히, 전투 의뢰 3개)의 쌍을 올린다. 여관 짝 식사는 첫 회차에 실제로 오르는지 확인하고 안 오르면 마지막 회차 연회로.
- 바닥 날짜: "11/3 전에"도 기한으로 건너뛴다. 낭독기는 숨긴 글로 날짜를 읽는다. 초점이 바닥 밑으로 숨지 않게 scroll-padding-bottom.

### 2026-11-14 바닥 게임 날짜 · 공유 미리보기 그림

- 바닥 날짜(`components/date-odometer.tsx`, `lib/game-date.ts`): 처음으로 체크가 남은 묶음의 날짜(스크롤과 무관, 사용자 선택 2안). 묶음 제목의 첫 날짜, 범위는 시작일, 기한 날짜("~4/10", "4/1까지", "11/6 전")는 건너뛰고 위의 날짜를 이어 쓴다. 1부만(연도 1449, 사용자 예). 2부·3부와 날짜가 아직 없는 1~3장은 숨긴다. 숫자 칸이 0~9 띠를 굴린다(움직임 줄이기면 안 굴림).
- 공유 미리보기: `public/og.png`(시간 경과 전 네 주인공, `scripts/make-og-image.mjs`). `app/layout.tsx` metadata에 openGraph·twitter·metadataBase. 없으면 첫 화면의 3부(시간 경과 뒤) 카이 초상화가 미리보기에 잡혔다.
- 작업 방식: Opus가 작성·검토, 배포 직전 Fable 1회, 배포와 함께 `git push`.

### 2026-11-14 12장 연회 반복의 외전 처리 · 영입 루트 재검토 (사용자 지시, Fable 일시 금지 — Opus가 작성·검토)

- 연회 반복 회차마다 외전을 다시 하지 않는다. 물품·골드·전투 1번 영입은 회차마다 다시 해도 된다.
- 세오도라 12장은 카이 외전(10/16~10/22)·오르헬 외전(10/18~10/24)이 장 안에 있다. 반복 회차에는 두 외전과 티아라·디에고 영입을 하지 않고, 여관에서 티아라·디에고를 상대 두 명과 짝지어 식사(`feast-loop-theodora-part1-20261114--inn-pair`), 주는 자동 활동으로 넘김(`--skip-week`), 마지막 회차에서만 외전 → 영입(`--final-pass`). `scripts/apply-feast-inn-pairing-20261114.mjs`.
- 레다 오르헬 외전은 11장이라 다시 하기 뒤에도 남는다 → 레다 재영입 목록에 디에고(스카우트만). 디트리히 대도의 코샬루 가아(랜덤 낚시)는 11장까지(`fix-dadao-fish-20261114.mjs`).
- 영입 루트 재검토: 옮길 인물 없음. 디에고는 세오도라(디에고–세테스)·레다(디에고–사란, 사란은 세오도라 불가) 두 루트 모두 필요. 배정 사유 글이 틀렸던 자스민·밴디츠·디에고·하르빈을 고쳤다(`recruit-all-plan.json`).
- 현역 행동 1899 · 체크 ID 2881.

### 2026-11-14 누조 네 루트 · 이오 축소 · 최종 25인 표시

- 누조: 네 루트 모두 12장 영입(12장 무렵 영입하면 선더 소드 지참, 원본 공략 근거). 투자 없음. 카이 전차병에서 빠져 전차병은 4명(카이·녹투라·세테스·이오). 적용: `scripts/apply-recruit-feast-v45-20261114.mjs`(계획 4·5판). 현역 행동 1896·체크 ID 2878.
- 이오: 디트리히(탈것 보존)·카이(전차병)만. 세오도라·레다 이오 단계·지원 집중·골드 줄을 뺐다.
- 레다: 10장 안에 명성10(앞 루트에서 끝낸 공통 의뢰가 자동 완료돼 명성이 들어온다)으로 제스터·골라이어스 10장 영입, 제스터·레다 C는 10장 안에.
- 디트리히: 7장 합류(카타냐·리네·단테·알렉산드라) 육성 묶음을 7장으로.
- 3부: 2구간 융합은 뒤 구간을 다시 시작해도 남는다(사용자 확인).
- 용어: 고기, 연회(만찬 아님).
- 최종 25인 범위(팀 화면 34명): 인물 시트에 금색 `최종 25인` 배지, 할 일 초상화에 4px 테두리(금색 → 2026-11-14 밝은 빨강으로 대체, U24)(`lib/final25.ts`, `content/derived/final25.json`).
- Fable 검토 7 반영(`docs/fable-review-7.md`): 누조 인물 카드를 12장 영입만으로(`lib/character-data.ts`·`lib/character-summary.ts`에서 영입만 동료로 처리, 자료는 `scripts/fix-nujo-cards-20261114.mjs`). 카이 주간 훈련 표·카이 1·2부 머리글의 누조 제거. 세오도라·레다 주의 글·묶음 머리 얼굴·주간 준비 화면의 이오 제거. 레다 12장 보관 자격 1,000G→500G(목표 5,500G), 세오도라 12장 추가 줄 +500G. 레다 누조 철의 활은 11장 구입(목표 13,500G). `scripts/fix-review7-20261114.mjs`·`fix-review7-prep-20261114.mjs`.
- 덮어쓰기 주의: 원본 줄에 위치 버튼·병종 그림이 있으면 글자만 덮어쓰지 말고 원본 HTML 안 문구를 바꾼다(`scripts/fix-override-markup-20261114.mjs`). 덮어쓰면 그림·위치 버튼 수 검사가 깨진다.
- 새 검사(`scripts/verify.mjs`): 세오도라·레다 화면 글의 이오, 카이 훈련 후보 누조, 골드 합계(항목 합 = 목표, 목표 − 이번 장 지출 = 지출 뒤).
- 인물 화면(Fable 검토 8): 세오도라·레다 이오 카드와 레다 자스민 카드를 뺐다(자스민은 세오도라 영입). 레다 누조 카드 추가. 인물 수 세오도라 15·레다 15·디트리히 16·카이 13·3부 59. 카드 머리에도 최종 25인 배지·테두리(테두리 색은 금색 → 2026-11-14 밝은 빨강으로 대체, U24). `scripts/fix-people-cards-20261114.mjs`·`fix-review8-20261114.mjs`.
- 남은 일: 할 일 묶음 머리 얼굴은 어디서도 누를 수 없다(인물 링크 아님). 바꾸려면 모든 묶음에 적용되는 기능 변경.

### 2026-11-14 전원 영입 필수 · 연회 반복 필수

- 계획: `docs/fable-plan-recruit-feast.md` 3판. 적용: `scripts/apply-recruit-feast-20261114.mjs`(한 번만). 현역 행동 1858→1892, 체크 ID 2817→2867. 사용자 체크는 그대로(은퇴 ID도 체크 기록 보존).
- 은퇴: 세오도라 누조·밴디츠, 레다 자스민, 디트리히 누조 단계. 새로: 레다 울턴드(10장), 디트리히 밴디츠(9장)·카타냐(7장), 카이 누조(5장), 네 1부 12장 연회 반복 묶음, 3부 2구간 재영입→연회 묶음(융합 묶음은 그 뒤로 이동). 카이 1부 지원 대화 묶음은 12장으로 옮겼다.
- 남은 일: 골드 표(`chapter-gold.json`·골드 블록)에 누조 철의 활(세오도라·디트리히)·자스민(레다) 적립 줄이 남아 있다. 숫자·목표액은 이번에 바꾸지 않았다. 레다 지원 대기열 표의 자스민 줄도 남아 있다.
- 사용자에게 알린 것: 울턴드–센트리온, 토비아스–아나톨리아 2쌍은 원래부터 볼 수 없다. 이오의 세오도라·레다 영입은 탈것 보존 절차 때문에만 남겼다.

### 2026-11-14 루트 머리 고정 · 넓은 화면 (사용자 지시)

- "루트 배너는 스크롤해도 고정 → 도구 줄 진행 막대는 필요 없다": 큰 그림 카드는 위에서 스크롤로 지나가고, 바로 아래 **루트 머리 막대**(`.route-head`: 완료 n/m·진행 막대·% + 장 선택·이동·저장·기록 관리)가 맨 위에 붙는다. 붙어 있는 동안 작은 군주 얼굴과 "세오도라 1부"가 막대 왼쪽에 나온다(scroll-state 쿼리, 지원 안 하면 IntersectionObserver로 `.is-stuck`). 막대 높이는 붙든 안 붙든 같다(넓은 화면 73px, 휴대폰 110px). 1100px 이하에서는 붙은 동안 "완료 n/m" 글 대신 이름이 들어간다. 도구 줄의 진행 막대는 뺐다.
  - 그림 카드 전체를 줄이며 붙이는 방식은 버렸다: 붙는 요소의 높이가 바뀌면 아래 글이 튀고, 그대로 붙이면 화면의 1/3(약 300px)을 가린다.
  - 장 이동은 머리 막대 아래 16px(`html{scroll-padding-top}` + 장 `scroll-margin-top:16px`). 정보 칸은 막대 아래 16px에 붙는다.
- "데스크톱 최대 폭을 넓게": 작업 영역·위 띠·팀 화면 최대 폭 1184px → 1600px. 1001px 이상에서 할 일 칸 `minmax(0,1fr)`, 정보 칸 280~340px. 준비 화면 900px 제한 해제, 쪽 제목은 내용 왼쪽 선에 맞춤. 이어서 할 일·준비 안의 42em 줄 길이 제한도 없앴고, 할 일 안 표는 폭 100%다(사용자 지시: 할 일 안 모든 요소는 칸을 꽉 채운다). 검토 5(`docs/fable-review-5.md`) 반영: 1001~1199px 정보 칸 300px, 600~767px 머리 막대 한 줄, IntersectionObserver 붙음 판정 보정.

### 2026-11-14 배포 전 정리 (사용자 지시: "배포 전에 작은 문제까지 모두 고친다")

- 카이 루트 전차병 4명(카이·녹투라·세테스·이오)의 옛 상급 병종 준비를 뺐다(사용자 답 "Yes, drop it"). 1부 기능은 전차병 시험 조건(기마술 D·궁술 C), 그 밖의 주력은 "3부 최종 병종 시험 전". 옛 경로에만 있던 병종(바딩거 등)을 말하는 기능 설명 문장은 모든 부에서 뺀다(`lib/character-data.ts`). 마스터 기술용 잠깐 바꾸기(카이의 바딩거 등)는 그대로다.
- 인물 카드 쌍을 줄였다(최대 13): 최종 병종 시험은 3부 카드에만, 전차병 안내 4쌍 → `전차병 육성` 1쌍, `영입 조건·가입 병종·합류 순서` → `영입·합류`, `육성 시작·육성판` → `육성`.
- 도구 줄 1440px 71px 한 줄, 미리 읽기 404는 빌드 뒤 `scripts/flatten-prefetch.mjs`가 점 이름으로 복사(`npm run build`에 포함), `/favicon.ico` 404는 빈 아이콘으로 막음(아이콘 그림은 사양에 없어 넣지 않았다), 팀 시트의 `백마술`/`핵심 백마술` 겹친 제목 정리, 초상화 받는 동안 옅은 바탕(`data-loaded`).
- `verify-character-data.mjs`: 빈 값 목록 일치, 최종 25인 병종 = 본 루트 3부 최종 병종 검사 추가.
- 장 묶음에는 그 장의 할 일만(사용자 지적: 6장에 "(옛 개인 진행 제목)"). `scripts/checklist-source.mjs`의 장 판별이 "7장", "레다 2부 3장", "3부 2구간", "11~12장"(시작 장)도 읽는다. 그 결과 2부 할 일도 1~6장으로 나뉘었고, 3부 구간 골드 묶음이 제 구간으로 옮겨졌다. "축복 준비 뒤 · 레다 1장 시작"처럼 다음 장 준비 문구는 앞 장에 남는다. `verify.mjs`가 검사한다.
- 배지 배경 겹침 제거(사용자 지적): 명성·지원 조건 칩 껍데기를 빼고, 인물 이름 버튼은 배지만 보이게, 참고·위치 버튼과 표 머리 안의 글은 배지 없이 쓴다. `corrections-browser-check.mjs`가 겹침 0을 검사한다.
- 금액은 휴대폰에서도 한 줄(`[data-gold-table] [data-amount]`가 B 재설계에서 줄바꿈으로 남아 있었다). 3부 구간처럼 목표 금액이 없는 골드는 "0G"가 아니라 "미확인". 휴대폰 장 이동 위치는 측정한 도구 줄 높이 + 16px(고정 90px였다).
- 문서·코드 불일치(코드를 따름): 사양의 완료 장 높이 48px ↔ 코드 최소 56px. 사양의 루트별 body 배경 표 ↔ v3 공통 배경 #F4F3F0/#191918. 휴대폰 표 글자 사양 20px ↔ 코드 18px(인물 요약·골드 표). 옛 브라우저 검사 스크립트를 이 기준으로 고쳤다.
- Fable 검토 4(`docs/fable-review-4.md`) 반영: 전차병 1부 기능은 경로 시험 조건을 먼저(예: `창술 B · 주력 = 경기병 시험 전 C · B는 3부 최종 병종 시험 전`), 주력이 시험 조건보다 높으면 `시험 전 C · 그 뒤 B`. 2부 목표는 `전차병으로 레벨업 · …`(카드·팀 화면 모두). 카이·세테스 영입 이유는 활 공격으로(`content/cai-charioteer.json`의 `reason`). 마스터 기술용 병종 줄에 그 시험 조건. 기능 쌍은 설명이 같아도 남긴다. 할 일 0개 장은 n/m를 숨긴다.
  - 그대로 둔 것(L5): 2부 `출격 전 · …`, `2부 · 네 루트 공통 골드` 같은 묶음은 원문에서 1장 묶음 사이에 있어 1장에 둔다. 규칙으로 옮기면 `1부 완료 뒤` 같은 제때 항목까지 움직인다.
- 알려진 것: 브라우저 창이 숨겨진(백그라운드) 상태에서는 React의 화면 전환이 "Document hidden" 오류를 콘솔에 남긴다. 보이는 창에서는 오류 0.

### 2026-11-14 후속 (배지·자세히 제거·cai)

- 카이의 영어 표기는 **Cai**. 루트 ID·URL·파일명을 `kai`→`cai`로 바꿨다(`/cai/1/`). 예전 저장·내보내기의 `kai…` 체크 ID는 `lib/check-state.ts`의 `migrateRouteIds`가 읽을 때 `cai…`로 옮긴다. 원본 공략 파일명 `kai.html`(archive) 참조는 그대로 둔다.
- "자세히" 접기를 없앴다(`components/read-more.tsx`는 묶음만 남김). 다음 할 일 "이동" 버튼은 고정 도구 줄에 있다.
- 그림이 붙는 말은 배지(`.game-badge[data-kind]`, 사양 `docs/fable-badge-spec.md`). 공식 물품 그림은 `assets/items/manifest.json`.
- 카이 루트: 알렉산드라는 천익병 유지. 전차병 5명의 3부 시점은 `docs/cai-charioteer-research.md`와 `content/cai-charioteer.json`.
- 설치한 기술: `~/.claude/skills/impeccable`, `web-artifacts-builder`, `modern-web-guidance`.

### 2026-11-14 재설계 v3 (Claude 구현, Fable 자문)

- 계획·값 정본: [docs/fable-plan.md](docs/fable-plan.md) §A~§F. 사양 요약은 `docs/design-spec.md` 맨 위 "재설계 v3" 절.
- 색 완화(중립 바탕, 루트 색은 머리 면과 "현재" 칩만), 투명 초상화에 `#16272D` 배경, shadcn(tabs·toggle·toggle-group·card·badge·accordion·tooltip·popover). `:root` 글자 18px라 shadcn 크기는 px로 적었다.
- 같은 묶음 중복 초상화 제거(`GameText`의 `skip`, 묶음별 이름 모음). 화면 표기 백마법 → 백마술.
- 인물 카드: 요약 표 하나(최종 병종·병종 경로·필요 기능 추가) + 접는 제목–설명 쌍(시험 조건·시기별 계획) + 원문 기록. 자료는 `lib/character-data.ts`가 `content/data`에서 읽는다. 지양 10명은 육성 정보를 내지 않는다.
- **카이 루트 전차병:** 마법·회복(티아라·울턴드·리네) 외 전원 전차병. `content/cai-charioteer.json`이 표시를 덮어쓴다(원천 data는 그대로). 근거 영상 요약은 계획 §F. 할 일 체크 원문은 바꾸지 않았다.
- 팀 화면: 4탭(최종 25인·백마술·루트 편성·비교 근거). 최종 25인은 스크롤 없는 격자, 교체 카드는 6px `--swap` 테두리 + 같은 색 "누구 대신" 배지. 휴대폰은 칸 안 글자 14px 허용. 루트 편성은 카드당 얼굴 하나로 재작성, 3부 선택·변경 인물만 필터 삭제.
- 화면 전환(React `<ViewTransition>`, 첫 화면 ↔ 루트 군주 그림 이어지기), 탭·편성안 전환, 버튼·체크·카드 작은 움직임, 1000px 이하 장 정보 가로 스냅 띠, 열린 장 제목 고정, 장 완료 순간 색종이(canvas-confetti). 모두 동작 줄이기에서 꺼진다.
- 검사: `npm run verify`(인물 자료 검사 추가), `scripts/team-fit-check.mjs`(72조합 통과), `scripts/feature-browser-check.mjs`(32검사 통과). 정적 빌드는 `.tmp/complete-preview/out`, 미리보기 http://localhost:18763/ .
- 남은 질문: 알렉산드라(천익병·부케팔라스)를 카이 루트에서 전차병으로 바꿀지, 로시난을 누구에게 줄지.

### 2026-11-14 전체 설명·화면 검수 완료

- 루트별 61개 인물 × 3부 = 183개 설명과 팀 후보 34명 설명을 정리했다. 이유·합류 계획·출격 조건·목표·종료를 구분하며 원문은 접힌 상세로 보존한다.
- 인물·병종·마법 패널, 표 경계·간격, 이름 옆 초상화, 모바일 표 폭을 수정했다. 3부에서는 준비한 루트를 표시한다.
- 47개 주 화면을 데스크톱·휴대폰 크기에서 검토했다. 전체 검사·정적 빌드 통과. 정확한 실행 범위와 한계는 `docs/final-redesign-verification.md`를 따른다.
- http://localhost:18763/ 는 `.tmp/complete-preview/out`의 최종 빌드다. 운영 배포·커밋·푸시는 이번 요청에 포함하지 않았다.

### 2026-11-14 B 기반 재설계

- 사용자 요청으로 Codex가 B(Checklist Design) 기반 구현과 데스크톱·휴대폰 직접 시각 검토를 수행했다. 이번 요청의 구현·시각 검토는 기본 역할 분담의 예외다.
- 내부 화면을 중립 배경·흰 목록·상단 탐색으로 변경했다. A의 군주 배경 머리·묶음 접기, C의 진행률별 색 변화만 적용했다. 네 오벨리스크 첫 화면은 유지하고 3부는 144px 전체 링크로 키웠다.
- 지원·명성·골드·물고기·광석의 색상 기호, 원본 무기 기능 아이콘과 초상화를 표시한다. 기호와 게임 원본 그림을 구분한다.
- 새 상세값은 `docs/design-spec.md`, 검토 근거와 실행 범위는 `docs/redesign-review.md`. 실제 체크 데이터는 보존하며 조작 검사는 별도 로컬 주소에서 수행했다.
- 사용자가 사용 중인 개발 서버를 종료하지 않고 `.tmp/redesign-build` 복사본으로 정적 빌드를 검사했다. 운영 배포·커밋·푸시는 이번 요청에서 수행하지 않았다. 이전 배포 기록은 이전 디자인 상태다.

### 2026-11-13 원본 기능·자료 대조 후 운영 배포

- 사용자 후속 결정: **참고 보관은 복원하지 않는다. 개인화 기능·자료만 모두 보존한다.** `archive/` 제외 규칙 유지.
- 원본 파일 446개·미디어 501개 해시 대조, Markdown 328개·생성 인물 문서 33개 보존. 행동 1,858개·역사 체크 ID 2,817개·영입 배정 63명 유지. 실제 체크 seed는 세오도라 185/439로 그대로다.
- 인물 설명에서 사라졌던 병종 버튼·글자, 진행 문서, 팀 체험·특기·백마법 이동·루트별 편성, 완료 숨기기·육성판 필터·설정 기억, 문서 안 이동을 복원했다.
- **루트 진행 순서 오류 수정:** `display-overrides.json`의 같은 루트 1→2부 지시를 제거했다. 원본의 네 루트 1부를 먼저 마치고 네 2부를 진행하는 순서를 따른다. `docs/transfer-review.md`의 초기 반대 해석은 철회됐다.
- `npm run verify`에 `scripts/verify-feature-parity.mjs`를 추가했다. 원본 전체 설명·버튼·그림과 생성 인물 문서까지 검사한다. 복원 동작은 `node scripts/feature-browser-check.mjs`로 검사한다.
- Codex / Windows / Chrome의 정적 빌드 검사: 기본 240장면·45동작, 추가 148장면, 복원 기능·4K 등 32검사 통과. 마지막 수정 뒤 추가 148장면과 복원 32검사를 재실행했다. 실제 사용자 브라우저 체크는 시험하지 않았다.
- 최종 Netlify 운영 배포 ID `6af6b4739c55c6b580a2c36c`(시각 검토 후 재배포). 운영 주소의 6파일 빌드 일치와 첫 체크 값·시험 안내·인물 문서·팀 체험·설정 저장·태블릿 그림·휴대폰 마법표를 확인했다.
- 현재 상세 정본: [기능 대조 완료 기록](docs/feature-completion.md), [원본 대조 수치](docs/feature-parity.json), [운영 확인](docs/deployment-verification.json).
- **후속 승인으로 마무리:** 사용자가 이번 작업의 역할 제한을 해제하여 Codex가 직접 시각 검토와 수정까지 수행했다. 원본 이전·파일 바이트 보존·기능 복원·태블릿 그림·검증을 나눠 사용자 작성자로 커밋하고 `origin main`에 푸시했다. 상세 결과는 [최종 시각 검토](docs/final-visual-review.md)를 따른다. 강조 사라짐 시간은 기존 0.15초를 유지했다.

### 이전 인계 이력

- 완료(커밋·배포됨):
  - 내용 이전: 행동 1,858, 체크 ID 2,817, 영입 63명, 문서, 그림 1,160 이상
  - 루트 색, 대시보드, 고정 영역, 인물 표, 글 정리, 그림 비율, §8 검토 수정
  - 기록: `docs/design-review.md`, `docs/corrections-report.md`, `docs/design-lead-review.md`, `docs/transfer-review.md`
- Claude가 직접 본 것: 대시보드, 세오도라 1부 할 일·인물(1440×900, 어둡게).
  - **레다·디트리히·카이·3부 화면과 휴대폰·밝게 화면은 Codex 측정만 있고 직접 시각 검토하지 않았다.** 다음 작업 1순위다.
- 열린 질문: "이동" 강조 테두리가 사라지는 시간. 현재 0.15초 전환이며 사용자 답을 기다린다.
- 알려진 동작: 그림은 지연 로딩이라 스크롤 직후 잠깐 빈 칸으로 보일 수 있다. 개발 서버에서 특히 느리다.
- 이전 공략 화면(`http://127.0.0.1:8766/guide`, 이전 프로젝트의 `tools/guide_server.py`)은 사용자의 실제 체크 서버로 여전히 실행 중일 수 있다. 끄지 않는다.

## 7. 환경 메모 (함정)

- **git:** 이전 샌드박스에서는 소유자 불일치로 거부됐으나, 2026-11-13 이번 Windows 환경에서는 사용자 작성자로 커밋·푸시를 실제 완료했다. 이번 작업의 역할 제한 해제 승인은 §3을 따른다.
- **Codex 실행:**
  - 예: `TEMP=<repo>\.tmp TMP=<repo>\.tmp codex exec -m gpt-6.1-sol -c service_tier="priority" -c model_reasoning_effort="xhigh" -c sandbox_workspace_write.network_access=true -s workspace-write -`
  - 이전 프로젝트(비 git) 폴더에서 돌릴 때는 `--skip-git-repo-check`가 필요하다.
  - Codex의 Windows 연결이 가끔 끊긴다. 짧은 시험 명령으로 응답을 확인한 뒤 다시 실행한다.
- **빌드와 개발 서버:**
  - 개발 서버가 떠 있는 동안 `npm run build`나 `.next` 삭제를 하지 않는다.
  - `out/`를 붙잡은 프로세스(예: `python -m http.server`)가 있으면 빌드가 EBUSY로 실패한다. 실패한 채로 배포하면 이전 `out/`가 올라가므로, 빌드 성공을 확인한 뒤 배포한다.
- **배포 명령:** `node scripts/release.mjs check` → Fable 5.2 검토(기록에 `검토 대상 해시`·`남은 지적: 0`) → 커밋 → `node scripts/release.mjs deploy`(Netlify 배포 + git push). 직접 netlify 명령을 쓰지 않는다(P01~P03).
- **GitHub:** 계정 `gvm1229`(gh 로그인됨).
