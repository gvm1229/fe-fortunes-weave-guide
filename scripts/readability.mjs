// 원본 자료는 수정하지 않고 표시용 문장·표·접기 구조만 만든다.
// 금액 띄어쓰기·문장 나누기·표시 자료 records 규칙은 lib/canon/readable.ts 한 벌을 쓴다(2026-12-04 4단계 Fable 검토 43 L14).
// 트리 변환(readableTree 등)은 5단계 공통 기반에서 lib/canon/derive.mjs로 옮겼다(새 경로 chapterView가 같은 함수를 쓰게). 여기서는 다시 내보내기만 한다.
import { spaceAmounts, sentences, readableRecord } from '../lib/canon/readable.ts';
export { spaceAmounts, sentences, readableRecord };
export { treeText, preservedText, readableTree } from '../lib/canon/derive.mjs';
