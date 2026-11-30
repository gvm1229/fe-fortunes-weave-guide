# 사용자 규칙 (강제)

2026-11-13~15 대화(질문 답변 포함)에서 사용자가 지적·지시한 것을 모두 규칙으로 만들었다. 말이 겹치거나 부딪치면 **나중에 한 말**을 따른다(P08). 대체된 옛 말은 '날짜·대체' 칸에 적었다.

- **화면·자료 규칙(U)** 은 '검사' 칸의 파일이 자동으로 막는다. 그 파일에는 규칙 번호(`[U01]` 꼴)가 검사 바로 앞이나 파일 머리에 있다. `scripts/rules-check.mjs`(verify가 부름)가 이 문서를 읽어 번호가 빠지면 실패한다.
- **작업 방식 규칙(P)** 중 P01~P03은 배포 관문 `scripts/release.mjs`가 막는다. P04~P12는 사람이 지키는 절차이며 `AGENTS.md`에 적혀 있다(자동 검사 아님).
- 배포는 `node scripts/release.mjs check` → Fable 5.2 검토(기록에 `검토 대상 해시`·`남은 지적(낮음 포함): 0`) → 커밋 → `node scripts/release.mjs deploy` 순서로만 한다.
- 새 지시가 오면 같은 응답 안에서 이 표에 줄을 더하고, 검사를 붙이고, 부딪치는 옛 줄을 대체로 표시한다.

## 화면·자료 규칙

| 번호 | 규칙(최신) | 날짜·대체 | 검사 |
|---|---|---|---|
| U01 | 주인공 이름은 Cai(카이). 'Kai' 이름과 `kai` 루트 ID를 쓰지 않는다(옛 기록 옮기기만 예외) | 11-13 | `scripts/rules-check.mjs` |
| U02 | 인물 주요 정보는 표, 시험 조건·시기별 계획은 세로 제목–설명 쌍. 중복 없음. 원문 기록은 화면에 두지 않는다(docs/reference/people-original.md) | 11-13, 11-27 '원문 기록' 쌍 → docs로 옮김(사용자 결정: 근거·기록용 글은 화면에서 뺀다), 11-27 인물 탭은 머리 카드만이고 표·쌍은 인물 서랍(U68) | `scripts/corrections-browser-check.mjs` |
| U03 | 인물 자료가 정확하고 빠짐없다. 예: 세오도라 가디언 → 홀리 랜서, 둘 다 백마술. 시험 조건과 병종 무기·기능 목표를 구분해 둘 다 보인다 | 11-13 | `scripts/rules-check.mjs` |
| U04 | 팀 화면 최종 25인은 16:9·9:16에서 스크롤 없이 모두 보이고 스크롤이 안 된다 | 11-13 | `scripts/team-fit-check.mjs` |
| U05 | 팀 화면 교체 카드: 6px 테두리, 같은 색 오른쪽 위 배지에 누구 대신인지. 색은 밝은 빨강 | 11-13, 색은 11-14, 11-27 '밝게·어둡게 모두' → 어두운 화면만(U64) | `scripts/team-fit-check.mjs` `scripts/rules-browser-check.mjs` |
| U06 | 팀 화면 정렬은 이전 공략 규칙(역할 묶음 → 우선순위) | 11-13 | `scripts/rules-browser-check.mjs` |
| U07 | 팀 화면 탭은 정확히 [최종 25인, 백마술, 루트 편성](백마법 → 백마술) | 11-13, 11-27 '비교 근거' 탭 삭제 → docs/reference/team-comparison.md(사용자 결정) | `scripts/rules-check.mjs` |
| U08 | 같은 묶음 안에서 같은 얼굴을 되풀이하지 않는다(팀 화면 포함) | 11-13 | `scripts/rules-browser-check.mjs` |
| U09 | 색은 은은하게. 배경 없는 초상화는 한 가지 바탕색 | 11-13 | `scripts/rules-browser-check.mjs` |
| U10 | 장을 모두 체크하면 색종이(움직임 줄이기 제외) | 11-13 | `scripts/rules-browser-check.mjs` |
| U11 | '자세히' 단추를 어디에도 두지 않는다 | 11-13 | `scripts/rules-browser-check.mjs` |
| U12 | '첫 미완료로 이동'은 고정 머리 안 | 11-13 | `scripts/header-browser-check.mjs` |
| U13 | 카이 루트: 마법·회복 담당이 아니면 1·2부 전차병(2부 끝까지 유지). 알렉산드라는 전차병이 아니다(고유 탈것은 비행 병종). 누조는 투자 없음 | 11-13 | `scripts/rules-check.mjs` `scripts/verify-character-data.mjs` |
| U14 | 물품·무기 이름에 그림. yuphastemple 물품 아이콘이 있으면 그것, 없으면 공식 게임 그림, 못 찾은 것만 일반 그림(목록 고정) | 11-13, 11-27 yuphastemple 아이콘 우선(사용자 결정: 그 사이트 그림이 더 나으면 바꾼다) | `scripts/rules-check.mjs` |
| U15 | 그림이 붙는 말은 묶음 색 바탕 배지: 지원 분홍·명성 파랑·재료 초록·골드 노랑 | 11-13 | `scripts/rules-browser-check.mjs` |
| U16 | 장 묶음에는 그 장 할 일만 둔다. 예외는 다음 장 준비뿐 | 11-14 | `scripts/verify.mjs` |
| U17 | 배지 안에 바탕 겹친 span 없음 | 11-14 | `scripts/corrections-browser-check.mjs` |
| U18 | 루트 머리는 스크롤해도 고정. 도구 줄 진행 막대는 없앤다 | 11-14 | `scripts/corrections-browser-check.mjs` |
| U19 | 데스크톱 최대 폭을 넓게, 할 일 안 모든 요소(표 등)는 칸을 꽉 채운다 | 11-14 | `scripts/corrections-browser-check.mjs` `scripts/rules-browser-check.mjs` |
| U20 | 영입 가능한 동료 전원 영입(필수). 한 인물은 조건이 가장 쉬운 루트에서. 더 쉬운 루트를 두고 다른 루트에 두면 이유를 적는다(디에고는 세오도라에도 영입) | 11-14 | `scripts/rules-check.mjs` |
| U21 | 1부 12장 연회 반복으로 지원을 올린다(필수, 2부엔 연회 없음). 회차마다 12장 영입을 다시 하고 선물을 준다(인물당 주 1개). 외전은 회차마다 다시 하지 않고 여관 짝 식사·자동 활동으로 올린 뒤 마지막에 한 번. 대화는 마지막 회차 뒤 여관에서 | 11-14 | `scripts/verify.mjs` |
| U22 | 누조는 네 루트 모두 영입(선더 소드). 게임 용어는 고기·연회 | 11-14 | `scripts/rules-check.mjs` |
| U23 | 이오는 탈것을 보존할 수 있는 루트만. 알렉산드라는 두 루트 이상 영입 | 11-14 | `scripts/verify.mjs` `scripts/rules-check.mjs` |
| U24 | 최종 25인(대체 포함): 서랍에 금색 '최종 25인' 배지, 얼굴에 4px 테두리. 테두리 색은 밝은 빨강 | 11-14, 금색 테두리 → 빨강(11-14), 11-27 '밝게·어둡게 모두' → 어두운 화면만(U64), 11-27 인물 탭 카드는 큰 초상화 + '최종 25인' 배지(U68), 테두리는 할 일·정보 칸 얼굴 | `scripts/header-browser-check.mjs` `scripts/rules-browser-check.mjs` |
| U25 | 진행 값(체크·골드·축복·인물 육성 기록)은 데이터베이스(MongoDB Atlas)에 두고 누구나 본다. 저장소의 사이트 자료에는 넣지 않는다. 기록 API가 없는 개발·검사 서버에서는 예전처럼 이 브라우저 저장소에만 쓴다(새 브라우저는 빈 기록). 개인 사정을 담은 공략 글은 써도 된다(2026-11-28 대체: progress/ JSON 옮기기 → 데이터베이스) | 11-14, 11-15, 11-27 인물 육성 기록(U72) | `scripts/header-browser-check.mjs` `scripts/status-browser-check.mjs` `scripts/verify.mjs` |
| U26 | 모든 영입 동료에 싼 선호 선물(지원 1 영입·영입만 카드 포함). 인물 서랍의 '선호 선물·음식' 목록 맨 앞에 '싸게 살 수 있는 선물'로 강조한다 | 11-14, 11-27 선물 줄 → yuphastemple 선호 선물 탭 모양 목록(U67), 11-27 인물 탭 카드 → 서랍(U68) | `scripts/verify.mjs` `scripts/rules-browser-check.mjs` |
| U27 | '완료 숨기기'는 고정 머리 안. 오른쪽 아래 둥근 '맨 위로' 단추(그림만, 풍선 도움말) | 11-14 | `scripts/header-browser-check.mjs` `scripts/rules-browser-check.mjs` |
| U28 | **폐지**: 테마 단추를 두지 않는다(옛 규칙: 테마 단추는 하나, 머리가 붙기 전 오른쪽 위·붙은 뒤 막대 오른쪽 끝) | 11-15(11-14 '머리에 고정'을 대체), 11-27 폐지 → U64 어두운 화면만(사용자 결정) | `scripts/rules-check.mjs` |
| U29 | 바닥 고정 게임 날짜(YYYY/MM/DD, 가운데, 주행계 움직임). 날짜는 첫 미완료 항목 기준 | 11-14(2안 선택) | `scripts/header-browser-check.mjs` `scripts/verify.mjs` |
| U30 | 공유 미리보기 그림에 시간 경과 뒤 초상화 금지. 초상화 순서는 첫 화면 오벨리스크 순서(카이·디트리히·세오도라·레다) | 11-14, 11-27(사용자 요청: 순서 맞춤) | `scripts/rules-check.mjs` |
| U31 | "X가 X 위치입니다"·"X(X)" 같은 말 되풀이 금지 | 11-14 | `scripts/verify.mjs` `scripts/rules-check.mjs` |
| U32 | 루트별 지원 대화: 짝 이름이 세로로 깨지지 않고 한 줄, 인물 거르기 | 11-14 | `scripts/verify.mjs` `scripts/rules-browser-check.mjs` |
| U33 | '이 장의 인물' 얼굴 아래에도 '루트별 지원 대화' 단추 | 11-14 | `scripts/rules-browser-check.mjs` |
| U34 | 모든 진행 막대는 흰 바탕·초록 막대 | 11-14(진행률별 색 변화를 대체) | `scripts/rules-browser-check.mjs` |
| U35 | 가져오는 동안 화면 전체를 막는 창과 돌아가는 표시 | 11-15 | `scripts/status-browser-check.mjs` |
| U36 | 지원 순서 잠금은 줄마다 근거와 확인 여부, 출처 주소를 문서 파일(content/notes)에 둔다. 화면은 근거 열·근거 절을 그리지 않는다(docs/reference/support-evidence.md) | 11-15, 11-27 근거·출처는 화면에서 뺌(사용자 결정) | `scripts/rules-check.mjs` |
| U37 | 단추끼리 붙지 않는다(4px 이상), 화면 가장자리에서 8px 이상 | 11-15 | `scripts/button-gap-check.mjs` |
| U38 | 세로 화면(9:16 등) 첫 화면 군주 카드는 위아래로 쌓는다. 가로 화면은 네 오벨리스크가 나란히(첫 화면 구성 보존) | 11-15, 11-13 | `scripts/layout-browser-check.mjs` `scripts/home-visual-check.mjs` |
| U39 | 루트별 지원 대화에 빠진 쌍이 하나도 없다. 전체 목록 190쌍과 한 쌍씩, 단계 값까지 같다. 자료·할 일 글의 쌍 이름도 190쌍 안 | 11-15 | `scripts/rules-check.mjs` |
| U40 | 3부 인과 융합은 지원 반복을 모두 끝낸 뒤(구간 다시 하기로 파편이 돌아오지 않는다) | 11-14("꼭 기억") | `scripts/verify.mjs` |
| U41 | 한 인물은 한 루트(겹치지 않게). 여러 루트 영입은 스탯 융합·그 루트에서만 보는 대화·울턴드(던전 반복 루트 전부)·누조(선더 소드)만. 지원 대화 손실은 하나도 없게 | 11-14 | `scripts/rules-check.mjs` `scripts/verify.mjs` |
| U42 | 최종 25인 밖(지양 10명 등)은 지원 대화용 영입만, 육성·투자 없음. 이야기 주력 8명(토비아스·보나파르트·라이선더·녹투라·루루디아·세테스·게이츠·하르빈)은 육성 유지. 누조는 투자 없음 | 11-13·11-14 | `scripts/rules-check.mjs` `scripts/rules-browser-check.mjs` |
| U43 | 글자 크기는 yuphastemple 값: 본문 16px, 작은 글 14px(점수·시기 13.8px), 이름 머리 32px(휴대폰 26px) | 11-13('휴대폰 14px·그 밖 18px'), 11-27 yuphastemple 통합(사용자 결정: 그 사이트 디자인이 우리 규칙보다 우선) | `scripts/team-fit-check.mjs` |
| U44 | 팀 루트 편성의 작동하지 않던 '3부' 선택·'변경 인물만'은 없앤다 | 11-13 | `scripts/rules-check.mjs` |
| U45 | 영입 단계는 명성 조건이 맞는 장에(디트리히 카타냐 7장, 카이 누조 12장) | 11-14 | `scripts/rules-check.mjs` |
| U46 | 사용자가 게임에서 확인한 사실은 사실로 쓴다(여관 식사는 영입 전 두 사람끼리도 지원이 오른다). 한 곳에서만 나온 내용은 자료에 꼬리말을 두고, 화면에는 한 낱말 '미확인'만 보인다(누조 선더 소드 지참, 제스터–레다 명성 10). 설명은 docs/reference/unverified.md | 11-14, 11-27 확인 꼬리말 → '미확인' 한 낱말(사용자 결정) | `scripts/rules-check.mjs` |
| U47 | 2026-11-13 요청 화면 기능: 반응형·카드·스크롤 맞춤·작은 움직임·공유 요소 전환·화면 전환·고정·스크롤 연동 움직임(있는지 검사. 모양은 디자인 사양) | 11-13 | `scripts/rules-check.mjs` |
| U48 | 팀 '루트 편성': 같은 단계 제목의 왼쪽 여백 통일, 같은 칸 안 얼굴 되풀이 없음 | 11-13, 11-27 '비교 근거' 탭 삭제(U07) | `scripts/rules-browser-check.mjs` |
| U49 | 선물 이름은 한 이름(홍소·창소)으로, 같은 물건을 두 번 적지 않는다 | 11-14 | `scripts/rules-check.mjs` |
| U50 | 할 일 묶음 제목의 얼굴을 누르면 인물 서랍이 열린다 | 11-14 | `scripts/rules-browser-check.mjs` |
| U51 | 휴대폰 고정 머리는 얇게 | 11-14 | `scripts/rules-browser-check.mjs` |
| U52 | 레다는 세오도라 다음에 하므로 장마다 추가 명성이 붙는다. 제스터 영입 명성 10은 10장까지 서둘러 채우는 단계를 둔다(미확인 표시와 함께). 1부 진행 순서는 세오도라 → 레다 → 디트리히 → 카이 | 11-14 | `scripts/rules-check.mjs` |
| U53 | 배지 안 일반 아이콘은 채운다(면은 배지 그림색, 속무늬는 배지 바탕색 선). 단추가 채움이므로 아이콘도 채움 | 11-15 | `scripts/consistency-browser-check.mjs` |
| U54 | 표 머리 칸은 왼쪽·위 정렬. 폭은 데스크톱 120px, 휴대폰 100px | 11-15 | `scripts/consistency-browser-check.mjs` `scripts/browser-check.mjs` |
| U55 | 같은 종류는 같은 모양: 단추·입력 모서리 0px(yuphastemple), 누를 곳 32px 이상(옛 44px), 장 선택·완료 숨기기도 채운 조작 요소, 접기 표시는 아래 화살표 하나 | 11-15('모서리 10px'), 11-27 yuphastemple 통합(사용자 결정: 그 사이트 디자인이 우리 규칙보다 우선) | `scripts/consistency-browser-check.mjs` |
| U56 | 배지는 이름 중간에서 줄이 바뀌지 않고 이름과 값 사이 간격이 보인다. 휴대폰에서 표는 칸 안에 들어간다 | 11-15 | `scripts/consistency-browser-check.mjs` |
| U57 | 아나톨리아 최종 병종은 드루이드(샐러맨더를 든다 · 공략 자료 기준, 게임 확인 전). 그자람 최종 병종은 소드 마스터(드래군 검토 뒤 유지) | 11-15 | `scripts/rules-check.mjs` |
| U58 | 사이트 아이콘은 네 오벨리스크(루트 색 기둥 4개, 진한 바탕) 하나. 탭·휴대폰 홈 화면 모두, /favicon.ico 404 없음 | 11-19 | `scripts/rules-check.mjs` `scripts/header-browser-check.mjs` |
| U59 | 3부에서 카이 루트에서도 영입한 동료는 언제나 카이판을 기준판으로 고르고, 다른 루트판은 카이판에 합친다(탈것 유대 레벨은 카이 루트에만 있고 카이판을 기준으로 둘 때만 남는다). 알렉산드라·이오의 전용 탈것 보존보다 우선한다 | 11-25 | `scripts/rules-check.mjs` |
| U60 | 융합은 최종 25명만 한다. 25명 밖 동료(예비 4·5조, 영입만 하는 동료, 이오 등)는 쓰더라도 융합하지 않는다(인과의 파편을 아낀다). U59의 '카이판에 합친다'는 최종 25명에만 해당한다 | 11-25 | `scripts/rules-check.mjs` |
| U61 | 첫 화면 루트 진행 순서는 부마다 따로 1~4로 센다(2부를 1부에서 이어 5~8로 세지 않는다). 세오도라 1부 1st · 2부 1st, 레다 2nd, 디트리히 3rd, 카이 4th | 11-26 | `scripts/rules-check.mjs` |
| U62 | 첫 화면 3부 띠의 네 군주 초상화는 모두 같은 크기로 보인다(같은 칸을 같은 방식으로 채운다) | 11-26 | `scripts/rules-check.mjs` |
| U63 | 표 칸이 "배지(얼굴 칩·그림 포함) + ·"보다 좁으면 "·"는 칸 안에서 다음 줄로 내려가도 된다. 표·배지가 칸 밖으로 넘치는 것은 안 된다. 표 칸 밖에서는 "·"가 줄 머리에 오지 않는다 | 11-26(사용자 결정. 화면 다듬기 11의 '줄 머리 "·" 없음'을 좁은 표 칸 안에서만 완화) | `scripts/rules-check.mjs` |
| U64 | 어두운 화면만. 운영체제가 밝게여도 `<html class="dark">`, 바탕은 어두운 색, 테마 단추 0개. 밝은 화면 토큰·`:not(.dark)` 규칙·next-themes 없음 | 11-27(사용자 결정, U28 폐지·U05·U24의 '밝게·어둡게 모두'를 대체) | `scripts/rules-check.mjs` `scripts/rules-browser-check.mjs` |
| U65 | yuphastemple 이름 규칙: 누를 수 없는 이름 배지는 한국어, yuphastemple 새 탭으로 가는 실제 단추는 영어 이름. 한 할 일 묶음에서 같은 물품의 영어 단추는 처음 한 번만. 한국어 이름이 없으면(미확인) 영어 단추만. 물품·재료·무기·마법·선물·음식·지원·지도는 yuphastemple 링크이고 재료 서랍·지도 사진은 없다. 본문 지도 링크는 yuphastemple 지도: 묶음 글에 그 루트 지도의 장소가 하나면 장소 주소(영어 장소 이름 단추), 아니고 물품이 하나면 지도 물품 검색, 아니면 루트 지도 | 11-27(사용자 결정), 11-27 장소 주소·물품 검색(사용자 결정 Q3) | `scripts/rules-check.mjs` `scripts/rules-browser-check.mjs` `scripts/yuphas-links-check.mjs` |
| U66 | 화면에 근거·기록용 글이 없다: 원문 기록, 팀 비교 근거 탭, 참고 문서 화면, 그림 출처·입수 원문 링크, 근거·검토 문서 단추, 특기 검토 문서, 조심 문구, 준비 탭 공통 기준·장별 운영 안내(U69), 출처 사이트 이름(Game8·GameWith·Anna's Notebook 등, 그릴 때 뺀다). 옮긴 곳 docs/reference/(목차 README.md) | 11-27(사용자 결정) | `scripts/rules-check.mjs` `scripts/rules-browser-check.mjs` |
| U67 | 인물 서랍·팀 인물 서랍 머리는 yuphastemple 인물 머리 카드: 큰 이름 + 빛, 병종 줄(그림·이름·이동 아이콘), 장점·약점 6×2 그림(▲·▼ 표식), 뒤 소속 문장, 오른쪽 큰 초상화. '특기' 글 대신 그림. 그 아래 선호 선물·음식 전체(리본·점수 색·음식 타일)와 지원 표(2열, 얼굴 배경, 등급과 시기) | 11-27(사용자 결정: 글보다 그림) | `scripts/rules-browser-check.mjs` |
| U68 | 인물 탭은 인물 서랍 머리 카드 모양의 카드 격자(이름 검색 + 역할 탭 전체·본대·보완·선택·수집, '육성판 목적'·'필터 지우기' 없음). 카드를 누르면 인물 서랍. 탭 안에 표·접기 없음 | 11-27(사용자 요청: 인물 탭을 서랍 디자인으로) | `scripts/rules-browser-check.mjs` |
| U69 | 준비 탭은 그림 다섯 묶음(가호 봉사 순서·신 타일, 이번 주 식사 얼굴, 시험 단계, 장을 넘기기 전 3줄, 바로가기 지도·팀 25인). 표 0개, 1440·390·320에서 가로 넘침 0. 봉사 순서 칩은 초상화 없이 글과 단계. 뺀 공통 기준·운영 안내 글은 docs/reference/prep-common.md | 11-27(사용자 결정 Q2: 다섯 묶음만, 나머지·중복은 docs/reference로) | `scripts/layout-browser-check.mjs` `scripts/rules-check.mjs` |
| U70 | 서랍 지원 표 얼굴은 모든 줄에서 잘리지 않는다: 줄 높이 ≥ 얼굴 높이(데스크톱 54px·휴대폰 40px), 얼굴은 칸 왼쪽 아래 | 11-27(사용자 요청: 얼굴이 들쭉날쭉 잘림) | `scripts/rules-browser-check.mjs` |
| U71 | 루트 머리 왼쪽 '첫 화면' 옆에 팀 화면(/team/) 단추 '팀 25인'(같은 모양). 휴대폰은 아이콘만(359px 이하 36px). 휴대폰 루트 탭·팀 탭 줄에 빈 칸이 없다(359px 이하 팀 탭은 한 줄 3칸) | 11-27(사용자 요청) | `scripts/rules-check.mjs` `scripts/header-browser-check.mjs` |
| U72 | 루트별 인물 육성 기록(레벨 1~99·병종·숙련 12개 등급 E~S+·메모 200자). 입력은 루트 화면 인물 서랍의 '내 기록', 병종은 yuphastemple 모양 고르기 창(그 인물이 고를 수 있는 병종만: 병종 60개 중 고유 병종 하나·성별 전용·못 타는 인물은 기마·비행 제외, DLC 전용 병종 없음). 1·2부는 한 기록, 3부는 따로. 내보내기 파일은 체크 기록과 같은 파일의 builds, 브라우저 저장소는 체크 기록과 다른 열쇠(fortunes-weave-builds-v1, 옛 탭이 체크 열쇠를 덮어써도 지워지지 않게). builds가 없거나 빈 파일을 가져오면 지금 육성 기록 유지, 있으면 파일 것으로 바꿈. 가져오기·저장소 읽기 모두 모르는 인물·병종 기록을 버리거나 거절하지 않는다(모양 오류만 거절). '기록 지우기'는 육성 기록을 지우지 않는다. 사이트에 개인 기록 없음(U25) | 11-27(사용자 요청: 루트별 병종·레벨·기능 레벨을 기록해 나중에 AI와 상의. 사용자 결정 Q4~Q7), 11-27 저장 열쇠 분리·모르는 이름 보관(Fable 검토 21) | `scripts/builds-check.mjs` `scripts/status-browser-check.mjs` `scripts/button-gap-check.mjs` |
| U73 | 문서 서랍의 바깥 링크는 yuphastemple과 YouTube(youtu.be·youtube.com, 방법 안내 영상, 예: 지원 루프 따라하기)만 새 탭 링크로 연다. 그 밖의 사이트는 글자만(U66) | 11-27(사용자 결정: 영상 링크 유지) | `lib/document-links.ts` `scripts/rules-browser-check.mjs` |
| U74 | 디트리히 1부를 1장부터 다시 하기 전에 남은 옛 디트리히 2부 저장을 먼저 완료해 그 능력치를 완료 자료로 남긴다. 디트리히 루트 3부 물품이 옛 저장의 1부 끝 소지품으로 고정되는 것을 받아들인다. 새 디트리히 2부는 다시 완료로 자료를 쌓는다. 능력치 아이템·두루마리는 고정 뒤 1부 12장에서 쓴다 | 11-28(사용자 결정: 능력치가 디트리히 물품보다 중요) | `scripts/rules-check.mjs` |
| U75 | 진행 기록 고치기는 로그인한 사람만 한다. 보기는 로그인 없이 누구나. 로그인 전에 고치려 하면 로그인 창이 뜨고, 로그인하면 그 변경을 이어서 한다. 비밀번호 해시·데이터베이스 주소·쿠키 열쇠는 저장소에 넣지 않고 Netlify 환경 변수에만 둔다. `api-check`는 비밀 값이 필요해 관문 밖에서 손으로 돌리고, 배포는 실제 API 응답을 확인한다 | 11-28(사용자 요청: 기기마다 JSON 옮기기 싫음, 무단 수정 막기) | `scripts/rules-check.mjs` `scripts/api-check.mjs` |
| U76 | 진행 기록을 저장할 때마다 데이터베이스에 변경 기록을 남긴다: 언제(시각)·revision·바뀐 칸만(체크 이름과 전후 값, 내 상태 전후 값, 육성 기록은 인물과 추가·삭제·수정만, 메모 글은 남기지 않음). 같은 칸을 15초 안에 이어 고치면 한 건으로 합친다. 전체 사본은 남기지 않는다(512MB 무료 한도). 기록 관리 → 변경 기록에서 새것부터 본다(누구나) | 11-28(사용자 요청: 언제 무엇을 고쳤는지 기록) | `scripts/rules-check.mjs` `scripts/api-check.mjs` |
| U77 | 단추는 마우스를 올리거나 초점이 가도 돌지 않는다. 시트의 닫기(X)는 바탕색만 바뀐다. 접힌 묶음의 ▾ 표시와 가져오기 중 도는 표시는 단추 반응이 아니라 상태 표시라 둔다 | 11-28(사용자 요청: 닫기 X가 도는 것이 보기 싫음) | `scripts/rules-check.mjs` |
| U78 | 활을 주력으로 쓰는 인물은 우술라(더 캘러미티)·이니오니(마스터 아치)·춤 병종(티아라 무희·레다 디 압사라스)을 빼고 최종 병종을 보우 나이트로 한다(피터르·로레타·교체 후보 아스완·릴리안). 티아라·레다·누조·하르빈은 지금 병종 그대로 둔다(12-01 사용자 확인). 3부 1구간 뒤 마스터 아치로 마스터해 스카이 헌터를 배우고, 3구간 「칼라 신전」 복원 서브 퀘스트 뒤 보우 나이트로 바꾼다(최상급 증서 1장 더, 8,000G). 돈·시간이 모자라면 마스터 아치를 건너뛴다. 기마술 D는 3부 보우 나이트 시험 전에 갖춘다. 이전 결정(피터르·이니오니·아스완 마스터 아치 유지, 로레타 마스터 아치)을 대체 | 12-01(사용자 요청: 성장률·병과 스킬은 조금 낮아도 말을 타서 이동이 늘고 탈것 친밀도 스킬을 쓴다) | `scripts/verify-redesign.mjs` |

## 작업 방식 규칙

| 번호 | 규칙(최신) | 날짜·대체 | 검사 |
|---|---|---|---|
| P01 | 배포 직전마다 Fable 5.2로 이상·빠진 점을 검토하고 지적을 고친다. 새 규칙도 Fable을 거친다(규칙 문서가 해시에 들어감) | 11-14 22:33·11-15(11-14의 '금지'·'배포 전 1회만'을 대체) | `scripts/release.mjs` |
| P02 | 배포와 함께 git push | 11-14 | `scripts/release.mjs` |
| P03 | 배포 전에 작은 문제(낮음 지적 포함)까지 모두 고친다. 문제가 하나도 없을 때까지 멈추지 않는다 | 11-14 | `scripts/release.mjs` |
| P04 | 불분명한 결정은 추천이 보이는 질문으로 묻는다 | 11-14 | `AGENTS.md` |
| P05 | 사용자 미리보기는 실시간 개발 서버로(정적 미리보기는 검사용). localhost:3000의 체크 칸은 누르지 않는다 | 11-14 | `AGENTS.md` |
| P06 | 작업 전에 필요한 기술(skill)을 설치·사용한다(modern-web-guidance·impeccable 등, shadcn 권장) | 11-13 | `AGENTS.md` |
| P07 | 문서와 코드가 다르면 코드 규칙을 따르고, 다른 점을 답변에 모두 적는다 | 11-13 | `AGENTS.md` |
| P08 | 사용자의 나중 말이 앞 말보다 우선한다. 규칙을 고칠 때 옛 줄을 대체로 표시한다 | 11-15 | `AGENTS.md` |
| P09 | 자료가 서로 다르면 원본 공략으로 확인되는 것만 고치고, 확인 안 되면 '미확인'으로 둔다 | 11-13 | `AGENTS.md` |
| P10 | 이전 프로젝트(fe-fortunes-weave-guide-main)는 읽기 전용, `archive/` 수정 금지, `hive` 명령·전역 지식 기록 금지 | 11-13 | `AGENTS.md` |
| P11 | 커밋은 할 일 하나마다, 작성자는 사용자, 공동 작성자 줄 금지, 한국어 Conventional Commit 제목. 검토 통과 뒤 배포 | 11-13 | `AGENTS.md` |
| P12 | Fable 5.2는 자문(계획·디자인 값·검토)만 하고 코드를 쓰지 않는다. 코드 작성은 Opus 5.5 중간 강도에 맡긴다 | 11-15 | `AGENTS.md` |
