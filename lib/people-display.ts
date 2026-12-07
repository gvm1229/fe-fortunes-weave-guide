import characters from '@/content/canon/characters.json';
/** 인물 한국어 이름 → 초상화(정본 인물 사전 content/canon/characters.json). 옛 content/data/people-display.json(lib/canon/legacy.ts peopleDisplayFile)의 portrait 칸과 같다(7단계 7-1). 브라우저에서도 쓴다. */
export const people: Record<string, { portrait: string }> = Object.fromEntries(characters.characters.map((c) => [c.ko, { portrait: c.portrait }]));
