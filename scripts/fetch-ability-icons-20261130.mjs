// 병과 스킬·마스터 보상 그림을 Game8 기능 문서에서 받는다(2026-11-30).
// 그림 주소는 Game8 병종 목록(archives/620256)의 기능 링크 문서·기능 목록(623691)·전투 기술 목록(620961)에서 이름(alt)으로 모았다.
// 한글 이름은 content/data/class-details.json의 originalName으로 잇는다. 결과: assets/abilities/*.webp(64px) + manifest.json.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
const urls = {
  'Attack Basics': '4614919/92abcad4e267d89672af3c52eab3c217.png', 'Hunting Basics': '4623411/7b0194b2029dcd06e5bc25c59ab3504f.png',
  'Defense Basics': '4630565/c0598b6be2b9b67621270d1b35785c84.png', 'Offense Basics': '4614911/171d2a254fb554ec37ed7c3cfb54a866.png',
  'Magic Basics': '4614902/9c261afb0da3b4ec6cfa50b7eb6fba37.png', 'Regroup': '4633739/0aec2543996cdc7cc9a4f7752156fa3c.png',
  'Attack, Get Back': '4614904/054580ec9941a18f4d157a866edfea1a.png', 'Crescendo': '4614913/109c46d9155942e3d735c9d7a8571543.png',
  'In Shadow': '4630846/5d9884d61ff08827251cd61306b1797e.png', 'Great Counter': '4630570/370e139d2cf77fa6cbeb6123529e4773.png',
  'Bolster Health': '4633731/4cf896f95a361cdbcb1f9b72dfa52a02.png', 'Sense Threat': '4630546/d6ee0597199221093cd86f8259a92c43.png',
  'Protecting Wings': '4631228/0730c6284a227833764b9bef978cf313.png', 'Piety': '4630795/57aa3fe11aea0f31c7cd99cf3312b072.png',
  'Bind Dexterity': '4630718/7d579104126bac710a767e6d4afb930d.png', 'Practiced Art': '4633946/826853c18211f273a4330c1616c2b521.png',
  'Special Dance': '4635681/ffb73ae0b7273ab5c0d31e17929006d2.png', 'Marksmanship': '4643471/04774279cbe51bd07caf87a2df4553ff.png',
  'Brace': '4632799/0bebae1dfa0e84f12e4defbefdf569f5.png', 'Elephant Vanguard': '4633733/fa7183247983beaa4efbcf8c98181ed7.png',
  'Focused Counter': '4613704/f4793fff16d49fc34ab87aa8663e2d34.png', 'Aegis': '4613696/79a663f275d0daa982397ee28713f298.png',
  'Bind Speed': '4613695/eba7047f10925f7bc82038867285ce8e.png', 'Barrier': '4633369/02923667796b6314e73932e19fb643f3.png',
  'Resolute Stance': '4632802/f86e2bdc09f6f41e19efceca23fcc64f.png', 'Intercept': '4631229/efe17eda00b7ecf378aa7edaa62d6600.png',
  'Dominate Magic': '4633378/755933a67fe30d5f2c69bcb00eda4d98.png', 'Divine Dance': '4635678/6143400df1b02de8826be84c788cd448.png',
  'Divine Wall': '4635370/333798dc54bce12c02cac5f02b1b1ddd.png', 'Divine Law': '4635747/1ca49cee9663a989345e77c9a570575a.png',
  'Mount/Dismount': '4613693/71629b24c2f241f62aa44c5370441402.png', 'Combat Arts +1': '4614908/61ef7af3a18df945323bb61b82eab0a7.png',
  'Combat Arts +2': '4613703/32ced889d0505ae77b87e2458a4118e8.png', 'Combat Arts +3': '4632798/29a6f73863273eb9672a3e8887ba7846.png',
  'Axe Hit +3': '4633728/237f4f46d5d7ba23f3cac117c6b3df1b.png', 'Axe Hit +5': '4633943/0f676650ea6f7de0995aea726811bcd7.png',
  'Axe Hit +7': '4633049/5bb686c3df243dba6e407851b32e93ff.png', 'Bow Hit +5': '4614914/5279917825d4c8308f6a0a64c564f7dd.png',
  'Bow Hit +10': '4631892/ccf6109de8ec1adb2c5e950b8382c9c5.png', 'Bow Hit +15': '4633379/b4f962558130bfe3ec2dd1dcc63ae8e1.png',
  'Brawl Hit +5': '4633945/6aa9647d247573373d39534ea4a8cbd3.png', 'Brawl Hit +7': '4633050/6dc1f80e246141a3b5c86fb5c3f0fed0.png',
  'Magic Hit +3': '4630701/d85d8fda7e5b36e87949eadce17cb6d1.png', 'Magic Hit +5': '4613702/79c5635b84b61a69fdd23e0088c1316d.png',
  'Magic Hit +7': '4633374/7837152fc536ea969dab191ff15f6f03.png', 'Magic Hit +10': '4633375/18afa2f26a4aa3a81a88e756d186e77f.png',
  'Magic Heal +5': '4630766/5aaa2ffe859b5e9b199c8f9cd337202d.png', 'Magic Heal +10': '4632796/4e4a19b139b4e99dddf988a6853e7b51.png',
  'Magic Heal +15': '4633735/faa43dc482c6e8e7c02ccbfc6dd597da.png', 'Magic Heal +20': '4633363/b1a267f48427d295ea408b25d6908f89.png',
  'Brawl Avo +3': '4614915/d644ecfafcd8182535f9266178ffdeba.png', 'Brawl Avo +10': '4633043/e54d234e1f2ced160288a2ab78a55504.png',
  'Strike-Last Def +3': '4613700/aba9b811aa4bdee5ed3de3ca9dea31cb.png', 'Strike-Last Def +5': '4613692/3f6410213912659880328c079a87d7cc.png',
  'Strike-Last Def +7': '4631561/10491d66a7b7406a127b2330946714e6.png', 'Locktouch': '4630859/81dc2be096850bbfeb7e122a8ea3d0f4.png',
  'Search': '4630858/aec98a56091ce77cf9b85de7f9017ccf.png', 'Ultimate Search': '4633373/f27b714bfbb7ecaa5143de60e0425715.png',
  'White-Magic Seeker': '4630765/2c0f06f87c912ede939c2940590ed2be.png', 'White-Magic Zenith': '4632797/ac43204c93fbe2d353d11bc8bae2530b.png',
  'Black-Magic Seeker': '4613699/8f6e79f12f186a9696545222eeecb7cb.png', 'All-Magic Zenith': '4633367/94e402bc871729654ed2153a2d36e867.png',
  'Dance': '4635654/565c84394ac71c78593d2cc33c4b8d54.png', 'Elephant Tactics': '4633742/57dcf3e4906d1228e6d8a97546f79cbd.png',
  'War-Elephant Boots': '4633727/a797cb1259edee348d860728497b4386.png', 'Flying Avo +7': '4633362/11d85cef0db0be8c77d1e37fa1609f4f.png',
  'Golden Ride': '4633040/1e67d6a527bf191112a60c12c0bb328d.png', 'Brawl Avo +7': '4655856/2e10b73993405d6816b5497ffa3caa76.png',
  'Sword Crit +5': '4655780/638d8dcb499e33ef5c941a7fab53a360.png', 'Sword Crit +7': '4655748/397ed03a2b4834fdfb37361f6c947ea4.png',
  'Bind Resistance': '4655839/a995760efb6c11c7cf1aa5cf6906cb78.png', 'Ever Vigilant': '4655706/94364b16a1bf3632f0bbf6690ce51d34.png',
  'Ravaging Arts': '4655756/1cf8c2c89ba6f238dd70d4c33f5c4738.png', 'Strike and Heal': '4613844/ddb1f34cf46cd4025f13ff065894adb8.png',
  'Fierce Spear': '4613389/1f8e121003379ba3745f80660d9063a6.png', 'Astra': '4613842/7924e49ef6e81e41cc9a78b8f2f46cc1.png',
  'Dropshadow Blade': '4613842/7924e49ef6e81e41cc9a78b8f2f46cc1.png', 'Song of Calm': '4614941/f689965810eaaae824a204058a2ce012.png',
  'Song of Courage': '4614941/f689965810eaaae824a204058a2ce012.png',
  'Advanced Search': 'e46w7942s1cxhxnt62oy8b0ikg6n', 'Axe Hit +10': 'jqf7su1bhjx2r0x7mp74o00tqlgz', 'Brawl Hit +10': 'uh7ffabbhr1elou66zddme3zzbb1',
  'Chariot Armor': 'a51tquvas3snn19b1xjozlf5mveu', 'Charioteer Tactics': '2xdhhflrh6h2ezhm5yrcjut95tv4', 'Master Search': 'rr1d6kdo3jofwtmzc45s4ys15dp6',
  'Sword Crit +10': 'h5706vveif204c06gus93xgak7t2', 'Sword Crit +3': 'zogsuvneqxsnh1qxtsoe92re91cw', 'Besieger': 'haq4x8m30icbx0nsqph380msrrms',
  'Charger': '2mie6e8ytllrn5ttehfzedod28f1', 'Countershot': 'rbnmsa7pup1h4mtuomqcqegergk9', 'Dark Moon': '06n6xh3hibqniirj803jc24yrdfk',
  'Divine Adornment': '6temojn0rjdkh3hhbyxp4e3ha5ra', 'Divine Dexterity': 'envqtnt0hflg0kddwk70kivw9jlt', 'Divine Insight': 'u37trxrgrlr8tih7fpnapxit9je2',
  'Divine Might': 'izfixiisphklhjmsaxcfd63m3p7v', 'Divine Will': 'kerns6pwp701ooaz68xm22eysz52', 'Pavise': 'iivffn2bzl61do6ubvycgtgm59j6',
  // 2026-12-01 보충: 기능 목록(623691) 행의 그림(Charioteer's Path·Elephant Rider's Path·Hunter's Eye).
  "Charioteer's Path": '2l1lh0zmzj228dc5e1q7dgbiy04r', "Elephant Rider's Path": '4633732/d19a52395a5096251fb0fc5404e960a4.png', "Hunter's Eye": '4633380/6955021a267b758673d59b955c308766.png',
  // 전투 기술은 게임처럼 무기 종류 그림을 쓴다(전투 기술 목록 620961: 202개가 무기 그림 6종). Hunter's Cross·War Master's Strike는 목록 행 그림,
  // Sky Hunter는 목록에 없어 마스터 아치(활) 전투 기술(Game8 일본어 818786: 威力+7 등 전투 기술 수치)로 활 그림을 쓴다.
  "Hunter's Cross": '4613409/bfb81c2f2a0aa971ee3fbeb7a6972a55.png', 'Sky Hunter': '4613409/bfb81c2f2a0aa971ee3fbeb7a6972a55.png', "War Master's Strike": '4613388/dfe4b66d30fc2daa31f995a33aecea8e.png',
};
// Game8에 같은 기능의 다른 영어 이름.
const alias = { 'Defense +5 (defending)': 'Strike-Last Def +5' };
const details = JSON.parse(readFileSync('content/data/class-details.json', 'utf8')).classes;
const slug = (en) => en.toLowerCase().replace(/\+/g, 'plus-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
mkdirSync('assets/abilities', { recursive: true });
const abilities = {}, missing = new Set(), saved = new Map();
for (const c of Object.values(details)) for (const s of [...c.skills, ...c.master]) {
  const en = alias[s.originalName] || s.originalName, path = urls[en];
  // 그림이 없는 기능도 이름은 남긴다: 화면이 이름 속 인물·병종(전차병의 길 → 전차병)을 배지로 바꾸지 않게.
  if (!path) { missing.add(s.originalName); abilities[s.name] = { en: s.originalName, file: null }; continue; }
  if (!saved.has(en)) {
    const r = await fetch('https://img.game8.co/' + path + (path.includes('/') ? '/show' : ''), { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw new Error(`${en}: ${r.status} ${r.headers.get('content-type')}`);
    const file = `assets/abilities/${slug(en)}.webp`;
    writeFileSync(file, await sharp(Buffer.from(await r.arrayBuffer())).resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90 }).toBuffer()); saved.set(en, file);
    await new Promise((ok) => setTimeout(ok, 150));
  }
  abilities[s.name] = { en: s.originalName, file: saved.get(en), source: 'https://img.game8.co/' + path };
}
writeFileSync('assets/abilities/manifest.json', JSON.stringify({ reviewed: '2026-11-30', source: 'https://game8.co/games/Fire-Emblem-Fortunes-Weave/archives/620256', missing: [...missing].sort(), abilities }, null, 2) + '\n');
console.log('그림', saved.size, '한글 이름', Object.keys(abilities).length, '그림 없음', [...missing].join(', '));
