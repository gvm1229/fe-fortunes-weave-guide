// [U95] 사전 밖 1.2 새 동료 이름 한 벌: recruits.json 영입만 카드(cards.list) 중 인물 사전 밖 `name` 카드(Fable 검토 54 L9).
// 초상화·선물 자료가 없는 예외 이름으로 브라우저 검사와 규칙 검사가 함께 쓴다.
import { readFileSync } from 'node:fs';

export const U95_NAMES = [...new Set(JSON.parse(readFileSync('content/canon/recruits.json', 'utf8')).cards.list.filter((c) => c.name).map((c) => c.name))];
