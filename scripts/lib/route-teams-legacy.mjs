// 옛 팀 루트 편성 읽기(3단계 전 lib/team.ts routeUnit·routePart·routeIntro를 그대로 옮김, 2026-12-04). 검사 전용.
// 화면은 이제 lib/canon/views.ts routeRosterView(루트판 + content/canon/team.json)로 그린다. scripts/canon-team-check.mjs가 이 옛 결과와 새 결과를 깊이 비교한다
// (다른 곳은 migration-allow.json regen 항목과 정확히 같아야 한다). 옛 display-parity.json routeTeams HTML을 지우는 7단계에 이 파일도 지운다.
import { readFileSync } from 'node:fs';
import { classManifestFile } from '../../lib/canon/legacy.ts';
import { caiCharioteerFile } from '../../lib/canon/legacy-builds.ts';
import { examFor } from '../../lib/canon/views.ts';
import { charioteerGoal, charioteerPart2Goal } from '../../lib/canon/templates/person.ts';

const skillIcon = { '검술': 'sword', '창술': 'lance', '도끼술': 'axe', '궁술': 'bow', '격투술': 'brawl', '흑마술': 'black-magic', '백마술': 'white-magic' };
const text = n => typeof n === 'string' ? n : n.children.map(text).join('');
const els = n => typeof n === 'string' ? [] : n.children.filter(c => typeof c !== 'string');
const find = (n, test) => { for (const c of els(n)) { if (test(c)) return c; const f = find(c, test); if (f) return f; } return undefined; };
const findAll = (n, test, out = []) => { for (const c of els(n)) { if (test(c)) out.push(c); findAll(c, test, out); } return out; };
const clean = s => s.replace(/\s+/g, ' ').replace(/^[\s·]+|[\s·]+$/g, '').trim();

function routeUnit(canon, li, route, part, cai, classes) {
  const body = els(li).find(e => e.tag === 'div'), img = els(li).find(e => e.tag === 'img');
  const name = clean(text(find(body, e => e.tag === 'b')));
  const reason = clean(text(els(body).find(e => e.tag === 'p') || ''));
  const classButton = find(body, e => e.tag === 'button' && !!e.attrs['data-class-name']);
  let className = classButton?.attrs['data-class-name'] || '', classTier = clean(text(find(body, e => e.tag === 'small') || '')), classSlug = classButton?.attrs['data-class-slug'];
  let weapons = findAll(find(body, e => e.attrs['aria-label'] === '병과 사용 가능 무기') || '', e => e.tag === 'span' && els(e).some(i => i.tag === 'img')).map(s => ({ skill: clean(text(s)).replace('백마법', '백마술'), icon: els(s).find(i => i.tag === 'img').attrs.src }));
  const override = route === 'cai' ? cai[name]?.[part]?.classes.at(-1) : undefined;
  if (override && classes[override]) { className = override; classTier = classes[override].tier; classSlug = classes[override].slug; weapons = (classes[override].weapons || []).map(skill => ({ skill, icon: `assets/skills/${skillIcon[skill] || 'sword'}.webp` })); }
  const whiteNode = find(body, e => !!e.attrs['data-white-person']);
  const white = whiteNode ? { allowed: whiteNode.attrs['data-white-allowed'] === 'true', title: clean(text(find(whiteNode, e => e.tag === 'strong') || '')).replace('백마법', '백마술'), spells: findAll(whiteNode, e => e.tag === 'button' && !!e.attrs['data-spell-jump']).map(b => ({ id: b.attrs['data-spell-jump'], name: clean(b.children.filter(c => typeof c === 'string').join('')), rank: clean(text(els(b).find(e => e.tag === 'b') || '')), title: b.attrs.title || '' })), notes: findAll(whiteNode, e => e.tag === 'p' || e.tag === 'small' || e.tag === 'li').map(e => clean(text(e)).replace('백마법', '백마술')).filter(Boolean) } : undefined;
  const after = whiteNode ? els(body).slice(els(body).indexOf(whiteNode) + 1) : els(body).slice(-1);
  let goal = after.flatMap(e => e.tag === 'ul' ? els(e).map(li => clean(text(li))) : [clean(text(e))]).filter(Boolean).map(g => g.replace('백마법', '백마술'));
  if (override && part === '1') goal = [charioteerGoal(examFor(canon, '전차병'))];
  else if (override) goal = goal.map(g => charioteerPart2Goal(g) || g);
  const teamReason = override ? cai[name].reason?.team : undefined;
  return { name, portrait: img?.attrs.src || '', reason: (teamReason || reason).replace('백마법', '백마술'), className, classTier, classSlug, weapons, white, goal };
}
function routePart(canon, tree, route, part, cai, classes) {
  const section = tree.find(n => typeof n !== 'string' && n.tag === 'section'); if (!section) return undefined;
  const head = els(section).find(e => e.tag === 'div');
  return { title: clean(text(find(head || '', e => e.tag === 'h3') || '')), count: clean(text(find(head || '', e => e.tag === 'span') || '')), note: clean(text(els(section).find(e => e.tag === 'p') || '')), units: els(els(section).find(e => e.tag === 'ul') || '').filter(e => e.tag === 'li').map(li => routeUnit(canon, li, route, part, cai, classes)) };
}
function routeIntro(tree) {
  const h2 = tree.find(n => typeof n !== 'string' && n.tag === 'h2'), ul = tree.find(n => typeof n !== 'string' && n.tag === 'ul');
  const notes = []; let current = ''; for (const c of ul?.children || []) { if (typeof c === 'string') current += c; else if (c.tag === 'br') { notes.push(current); current = ''; } } notes.push(current);
  return { title: clean(text(h2 || '')), priority: findAll(ul || '', e => e.tag === 'b').map(b => clean(text(b))), notes: notes.map(clean).filter(n => n && n !== '우선') };
}
/** 옛 lib/team.ts teamData().routeParts(표시 자료 content/derived/presentation.json parity.routeTeams에서). */
export function legacyRouteParts(canon, presentationPath = 'content/derived/presentation.json') {
  const routeTeams = JSON.parse(readFileSync(presentationPath, 'utf8')).parity.routeTeams;
  const cai = caiCharioteerFile(canon).people, classes = classManifestFile(canon).classes;
  return Object.fromEntries(Object.entries(routeTeams).map(([route, t]) => [route, { intro: routeIntro(t.intro.tree), parts: Object.fromEntries(['1', '2'].map(p => [p, routePart(canon, t.parts[p]?.tree || [], route, p, cai, classes)])) }]));
}
