// 할 일 화면 그림·위치 단추 수 기준(7단계 7-0, 2026-12-07). 스테이지마다 [data-checklist-source] 안의 [data-source-image] 종류별 수와 [data-source-location] 수.
// 전에는 옛 HTML(react-content.json) 값에 정본이 바꾼 만큼을 더해 계산했다(scripts/lib/canon-read.mjs shifted). 옛 파일을 지우므로 그때 값(= 정적 빌드에서 센 값)을 고정한다.
// 정본을 고쳐 그림·위치 단추 수가 일부러 바뀌면 이 값을 함께 고친다(바뀐 이유를 커밋에 적는다). 검사: render-text.mjs(정적 HTML, fast)·browser-check.mjs·design-lead-browser-check.mjs.
export const IMAGE_COUNTS = {
  'theodora-plan': {portraits: 514, skills: 361, gods: 178, classes: 55, guides: 45, locations: 70},
  'leda-plan': {portraits: 567, skills: 468, gods: 235, classes: 25, guides: 42, locations: 55},
  'dietrich-plan': {portraits: 536, skills: 413, gods: 184, classes: 50, guides: 57, locations: 83},
  'cai-plan': {portraits: 485, skills: 481, gods: 109, classes: 69, guides: 36, locations: 58},
  'theodora-war-plan': {portraits: 35, skills: 1, gods: 0, classes: 3, guides: 14, locations: 0},
  'leda-war-plan': {portraits: 34, skills: 0, gods: 0, classes: 3, guides: 18, locations: 3},
  'dietrich-war-plan': {portraits: 31, skills: 1, gods: 0, classes: 5, guides: 16, locations: 2},
  'cai-war-plan': {portraits: 26, skills: 3, gods: 0, classes: 14, guides: 14, locations: 0},
  'part3-plan': {portraits: 120, skills: 88, gods: 0, classes: 75, guides: 29, locations: 45},
};
