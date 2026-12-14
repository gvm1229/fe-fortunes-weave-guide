# 에이전트 작업 규칙

이 저장소에서 일하는 모든 에이전트는 먼저 [HANDOFF.md](HANDOFF.md)를 읽는다. 사용자 선호, 현재 게임 진행, 사이트 상태, 작업·커밋 규칙, 환경 함정이 모두 거기 있다.

- 디자인 정본: [docs/design-spec.md](docs/design-spec.md). 사양에 없는 시각 결정은 새로 만들지 않고 질문으로 남긴다.
- 계획: [PLAN.md](PLAN.md).
- 사용자 선호 원문: `content/notes/knowledge/` (이 저장소가 정본. 이전 프로젝트 `C:\Users\hojin\Documents\fe-fortunes-weave-guide-main`은 2026-11-14부터 읽기 전용 참고).
- 답변은 짧고 쉬운 한국어. 커밋 작성자는 사용자 본인, 공동 작성자 줄 금지, 한국어 Conventional Commit 제목.
- `hive` 명령·전역 지식 기록 금지. `archive/` 수정 금지.

## 사용자 규칙(강제)

[docs/user-rules.md](docs/user-rules.md)의 규칙을 모두 지킨다. 화면·자료 규칙은 검사가 막고, 아래 P04~P12는 사람이 지키는 절차다(자동 검사 아님). 배포는 `node scripts/release.mjs check` → 검토 기록 → 커밋 → `node scripts/release.mjs deploy`로만 한다. **Fable 검토·자문은 2026-12-14부터 다시 말할 때까지 하지 않는다(사용자 지시, 비용)**: 검토 기록은 진행 담당이 직접 확인(fast·check)한 내용으로 쓴다.

- 수정 중에는 `node scripts/release.mjs fast`(ID 기준 목록·화면 글 스냅숏·자료 검사·tsc, 관문 기록 안 씀), 배포 전 한 번만 `check`. 화면 글이 일부러 바뀌면 `fast` 뒤 `node scripts/render-text.mjs --out .tmp/fast-preview/out`(check 뒤면 `--out` 없이)으로 `content/snapshot/`을 새로 쓰고 diff를 함께 커밋한다. 새 체크 ID는 `node scripts/ids-check.mjs --add`(기준 목록 `content/canon/ids-baseline.json`은 더하기만).

- [P04] 불분명한 결정은 추천이 보이는 질문(선택지 + 추천 표시)으로 묻는다.
- [P05] 사용자에게 보여 줄 미리보기는 실시간 개발 서버(`npm run dev`, localhost:3000)로 한다. 정적 빌드는 검사용이다. localhost:3000의 체크 칸은 누르지 않는다(사용자 실제 기록).
- [P06] 작업 전에 필요한 기술(skill)을 설치·사용한다. 화면 작업은 modern-web-guidance·impeccable, 부품은 shadcn을 우선한다.
- [P07] 문서와 기존 코드가 다르면 코드 규칙을 따르고, 다른 점을 최종 답변에 모두 적는다.
- [P08] 사용자의 나중 말이 앞 말보다 우선한다. 규칙이 바뀌면 docs/user-rules.md의 줄을 고치고 대체를 적는다.
- [P09] 자료가 서로 다르면 원본 공략으로 확인되는 것만 고치고, 확인 안 되면 "미확인"으로 둔다.
- [P10] 이전 프로젝트(fe-fortunes-weave-guide-main)는 읽기 전용이다. `archive/` 수정 금지, `hive` 명령·전역 지식 기록 금지.
- [P11] 커밋은 할 일 하나마다, 작성자는 사용자 본인, 공동 작성자(Co-Authored-By) 줄 금지, 한국어 Conventional Commit 제목. 묶음·단계마다 배포하지 않는다: 할 일마다 `fast`·커밋만 하고, 남은 일을 모두 끝낸 뒤 한 번 `check` → Fable 검토 → 커밋 → 배포(2026-12-07, "검토 통과 뒤 묶음마다 배포"를 대체).
- [P12] Fable 5.2는 자문(계획·디자인 값·검토)만 하고 코드를 쓰지 않는다. 코드 작성은 Opus 5.5 중간 강도에 맡긴다(2026-11-15). Fable 검토는 남은 일을 모두 끝낸 뒤 1회만 부르고, 받은 지적은 한 번에 모두 고친 뒤 재검토 없이 직접 확인(fast·check)한 내용을 검토 기록에 적는다. 재검토는 높음 지적이 있을 때만(2026-12-07, 단계마다 검토·재검토를 대체).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
