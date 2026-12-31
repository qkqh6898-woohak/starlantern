/* data.js (A) — SL.data: static game content. No logic, no DOM, loads in node.
 *   label{el,role,rarity,cur,curDesc,buff,skillKind}  elements{id:{beats}}  roles{id:{row}}  rarities[]
 *   heroes[] / hero[id]      enemies[] / enemy[id]      chapters[] (.stages[])   stages[] / stage[id]
 *   advantage  gacha  missions{daily[],feat[]}  exp  star  ap  captain  battle  start
 * Effects are lists of ops, run by battle.js:
 *   {op:'dmg',    target:'front'|'back'|'row'|'backrow'|'lowest'|'random'|'all', mult, hits?, execute?}
 *   {op:'heal',   target:'lowest'|'allies'|'self', mult}               mult = share of caster atk
 *   {op:'shield', target:'lowest'|'allies'|'front'|'self', mult?, hp?, dur}   hp = share of the caster's max hp
 *   {op:'buff',   target:'self'|'allies'|'front'|'back'|'lowest', k, v, dur}
 *   {op:'debuff', target:'hit'|'all', k, v, dur}   {op:'stun', target:'hit', dur}   {op:'energy', target, v}
 */
(function (root) {
  root.window = root.window || root;
  var SL = window.SL = window.SL || {};

  var label = {
    el: { fire: '불꽃', water: '물결', wind: '바람', light: '빛', dark: '어둠' },
    role: { guard: '수호', striker: '돌격', ranger: '사격', mage: '마도', healer: '치유' },
    roleDesc: {
      guard: '앞줄에서 동료 대신 공격을 받아요', striker: '앞줄에서 적을 몰아쳐요', ranger: '뒷줄에서 한 명씩 정확히 노려요',
      mage: '뒷줄에서 여러 적을 한꺼번에 공격해요', healer: '뒷줄에서 동료의 체력을 채워요'
    },
    rarity: { R: '레어', SR: '슈퍼 레어', SSR: '스페셜 레어' },
    cur: {
      gold: '금화', gem: '별조각', ap: '행동력', ticket: '모집권', shard: '인연 조각', hero: '별잡이',
      exp_s: '항해 일지 (소)', exp_m: '항해 일지 (중)', exp_l: '항해 일지 (대)'
    },
    curDesc: {
      gold: '별잡이를 성장시킬 때 써요', gem: '밤하늘에서 떨어진 조각. 새 별잡이를 부를 때 써요', ap: '출항할 때 필요해요. 5분마다 1씩 차올라요',
      ticket: '별등에 불을 밝혀 별잡이 한 명을 불러요', shard: '함께한 시간이 굳어 생긴 조각. 별을 올릴 때 써요',
      exp_s: '읽으면 경험치 100을 얻어요', exp_m: '읽으면 경험치 500을 얻어요', exp_l: '읽으면 경험치 2,000을 얻어요'
    },
    stat: { hp: '체력', atk: '공격', def: '방어', spd: '속도', crit: '치명', power: '전투력' },
    row: { front: '앞줄', back: '뒷줄' },
    buff: { atk: '공격', def: '방어', spd: '속도', crit: '치명', dr: '피해 감소', regen: '회복', burn: '화상', taunt: '도발', stun: '기절' },
    skillKind: { nuke: '단일', area: '광역', multi: '연타', heal: '회복', shield: '보호막', buff: '강화', debuff: '약화', stun: '기절' }
  };

  var elements = { fire: { beats: 'wind' }, wind: { beats: 'water' }, water: { beats: 'fire' }, light: { beats: 'dark' }, dark: { beats: 'light' } };
  var roles = { guard: { row: 'front' }, striker: { row: 'front' }, ranger: { row: 'back' }, mage: { row: 'back' }, healer: { row: 'back' } };

  function H(no, id, name, title, rarity, el, role, s, basic, skill, passive, profile, line) {
    return {
      no: no, id: id, name: name, title: title, en: id.toUpperCase(), rarity: rarity, el: el, role: role,
      base: { hp: s[0], atk: s[1], def: s[2], spd: s[3], crit: s[4] }, growth: { R: 0.055, SR: 0.0575, SSR: 0.06 }[rarity],
      basic: { name: basic, target: 'front', mult: 1 }, skill: skill, passive: passive, profile: profile, line: line
    };
  }

  var heroes = [
    H(1, 'aria', '아리아', '새벽의 조타수', 'SSR', 'light', 'striker', [1080, 144, 66, 106, 0.15], '여명 베기',
      { name: '첫 햇살 항로', kind: 'nuke', desc: '적 하나에게 공격력의 340% 피해를 주고, 6초 동안 모든 동료의 공격을 15% 올려요.',
        effects: [{ op: 'dmg', target: 'front', mult: 3.4 }, { op: 'buff', target: 'allies', k: 'atk', v: 0.15, dur: 6 }] },
      { name: '흔들리지 않는 키', desc: '적을 쓰러뜨리면 기력을 25 얻어요.', type: 'onKill', effects: [{ op: 'energy', target: 'self', v: 25 }] },
      '루미나호의 키를 잡은 조타수예요. 안개 속에서도 해 뜨는 쪽을 단번에 짚어내요. 늘 씩씩하지만, 아침잠을 이기는 법만은 아직 배우지 못했어요.',
      '선장님, 오늘 바람 냄새가 좋아요. 이런 날은 멀리 가야 해요!'),
    H(2, 'noct', '녹티아', '밤안개의 마녀', 'SSR', 'dark', 'mage', [790, 162, 44, 96, 0.1], '안개 바늘',
      { name: '천 개의 밤', kind: 'area', desc: '모든 적에게 공격력의 175% 피해를 주고, 6초 동안 방어를 20% 낮춰요.',
        effects: [{ op: 'dmg', target: 'all', mult: 1.75 }, { op: 'debuff', target: 'hit', k: 'def', v: -0.2, dur: 6 }] },
      { name: '안개의 기억', desc: '기력 40을 가지고 전투를 시작해요.', type: 'start', effects: [{ op: 'energy', target: 'self', v: 40 }] },
      '한때 밤안개와 말을 나누던 마녀예요. 안개가 등대를 삼킨 날, 처음으로 안개의 부탁을 거절했어요. 차가운 척하지만 선실 화분에는 매일 물을 줘요.',
      '어둠이 무섭니? 괜찮아. 이 배의 어둠은 전부 내 편이거든.'),
    H(3, 'marin', '마린', '산호 물결의 무녀', 'SSR', 'water', 'healer', [900, 120, 56, 100, 0.06], '물방울 방울',
      { name: '산호의 자장가', kind: 'heal', desc: '모든 동료의 체력을 공격력의 190%만큼 채우고, 6초 동안 매초 조금씩 더 회복시켜요.',
        effects: [{ op: 'heal', target: 'allies', mult: 1.9 }, { op: 'buff', target: 'allies', k: 'regen', v: 0.18, dur: 6 }] },
      { name: '잔물결', desc: '기본 공격을 할 때마다 가장 다친 동료를 공격력의 55%만큼 회복시켜요.', type: 'basicHeal', mult: 0.55 },
      '구름 아래 산호섬에서 온 무녀예요. 노래로 물결을 재우고 상처를 씻어 줘요. 하늘 배를 처음 탄 날, 물고기가 없다고 반나절을 울었대요.',
      '선장님, 귀를 대 보세요. 구름에서도 파도 소리가 나요.'),
    H(4, 'flare', '플레아', '불꽃 포수', 'SR', 'fire', 'ranger', [710, 139, 40, 106, 0.18], '한 발 장전',
      { name: '축포 다섯 발', kind: 'multi', desc: '무작위 적에게 공격력의 85% 피해를 다섯 번 주고, 4초 동안 화상을 입혀요.',
        effects: [{ op: 'dmg', target: 'random', mult: 0.85, hits: 5 }, { op: 'debuff', target: 'hit', k: 'burn', v: 0.2, dur: 4 }] },
      { name: '화약 냄새', desc: '치명 확률이 8% 올라요.', type: 'aura', target: 'self', k: 'crit', v: 0.08 },
      '축제 불꽃을 쏘던 포수예요. 이제는 안개를 향해 쏘지만, 화약은 여전히 예쁜 색으로 골라요. 조용한 날이면 제일 먼저 수상해져요.',
      '쾅 소리 나도 놀라지 마! 방금 건… 음, 아마 연습이야!'),
    H(5, 'sylph', '실피', '바람길 정찰병', 'SR', 'wind', 'ranger', [700, 132, 40, 120, 0.16], '깃털 화살',
      { name: '순풍 신호', kind: 'buff', desc: '적 하나에게 공격력의 200% 피해를 주고, 7초 동안 모든 동료의 속도를 25% 올려요.',
        effects: [{ op: 'dmg', target: 'lowest', mult: 2 }, { op: 'buff', target: 'allies', k: 'spd', v: 0.25, dur: 7 }] },
      { name: '바람 읽기', desc: '모든 동료의 속도가 5% 올라요.', type: 'aura', target: 'allies', k: 'spd', v: 0.05 },
      '돛대보다 높은 곳에서 길을 찾는 정찰병이에요. 바람의 이름을 서른두 개나 알고, 매일 하나씩 새로 지어요. 가만히 앉아 있는 임무가 가장 어렵대요.',
      '저기 봐, 선장! 저 구름 뒤에 아무도 모르는 길이 있어.'),
    H(6, 'brina', '브리나', '빙하 방패', 'SR', 'water', 'guard', [1390, 84, 92, 90, 0.05], '얼음 밀치기',
      { name: '만년빙 성벽', kind: 'shield', desc: '8초 동안 모든 동료에게 자기 최대 체력의 17%만큼 보호막을 주고, 5초 동안 적의 공격을 끌어와요.',
        effects: [{ op: 'shield', target: 'allies', hp: 0.17, dur: 8 }, { op: 'buff', target: 'self', k: 'taunt', v: 1, dur: 5 }] },
      { name: '단단한 마음', desc: '체력이 절반 아래로 내려가면 한 번, 10초 동안 받는 피해가 30% 줄어요.', type: 'lowHp', hp: 0.5,
        effects: [{ op: 'buff', target: 'self', k: 'dr', v: 0.3, dur: 10 }] },
      '북쪽 빙하에서 방패 하나만 들고 내려온 수호자예요. 말수는 적어도 동료 앞을 비운 적은 한 번도 없어요. 따뜻한 코코아 앞에서는 방패를 내려놓아요.',
      '제 뒤에 계세요. 여기는 안 녹아요.'),
    H(7, 'luce', '루체', '등대지기', 'SR', 'light', 'healer', [800, 106, 50, 98, 0.05], '등불 비추기',
      { name: '돌아오는 불빛', kind: 'heal', desc: '가장 다친 동료를 공격력의 380%만큼 회복시키고, 8초 동안 공격력의 180%만큼 보호막을 줘요.',
        effects: [{ op: 'heal', target: 'lowest', mult: 3.8 }, { op: 'shield', target: 'lowest', mult: 1.8, dur: 8 }] },
      { name: '꺼지지 않는 심지', desc: '기본 공격을 할 때마다 가장 다친 동료를 공격력의 50%만큼 회복시켜요.', type: 'basicHeal', mult: 0.5 },
      '마지막까지 등대에 남아 있던 등대지기예요. 불이 꺼진 뒤에도 매일 밤 유리를 닦았대요. 다시 켜질 거라고 믿었으니까요.',
      '어서 오세요, 선장님. 돌아올 자리는 제가 밝혀 둘게요.'),
    H(8, 'ember', '엠버', '잿불 검사', 'SR', 'fire', 'striker', [960, 128, 57, 104, 0.12], '불씨 가르기',
      { name: '되살아나는 잿불', kind: 'area', desc: '앞줄의 모든 적에게 공격력의 210% 피해를 주고, 5초 동안 화상을 입혀요.',
        effects: [{ op: 'dmg', target: 'row', mult: 2.1 }, { op: 'debuff', target: 'hit', k: 'burn', v: 0.22, dur: 5 }] },
      { name: '식지 않는 재', desc: '체력이 절반 아래로 내려가면 한 번, 12초 동안 공격이 30% 올라요.', type: 'lowHp', hp: 0.5,
        effects: [{ op: 'buff', target: 'self', k: 'atk', v: 0.3, dur: 12 }] },
      '꺼진 화로에서 검을 주웠다는 검사예요. 무뚝뚝하게 굴지만 추운 밤이면 말없이 담요를 나눠 줘요. 검보다 군고구마를 더 잘 굽는다는 소문이 있어요.',
      '불 쬐러 왔어? …옆자리 비었으니까, 앉든가.'),
    H(9, 'mimi', '미미', '갑판 요리사', 'R', 'fire', 'healer', [710, 92, 43, 98, 0.05], '국자 휘두르기',
      { name: '특제 해돋이 수프', kind: 'heal', desc: '모든 동료의 체력을 공격력의 135%만큼 채워요.', effects: [{ op: 'heal', target: 'allies', mult: 1.35 }] },
      { name: '간식 주머니', desc: '기본 공격을 할 때마다 가장 다친 동료를 공격력의 45%만큼 회복시켜요.', type: 'basicHeal', mult: 0.45 },
      '루미나호의 부엌을 책임지는 요리사예요. 어떤 재료든 수프로 만들 수 있다고 믿어요. 구름 수프만은 아직 연구 중이에요.',
      '선장님, 밥은요? 모험은 밥 먹고 하는 거예요!'),
    H(10, 'tori', '토리', '돛대 파수꾼', 'R', 'wind', 'striker', [930, 116, 56, 104, 0.12], '돛대 차기',
      { name: '낙하 주의보', kind: 'stun', desc: '적 하나에게 공격력의 230% 피해를 주고, 2초 동안 기절시켜요.',
        effects: [{ op: 'dmg', target: 'front', mult: 2.3 }, { op: 'stun', target: 'hit', dur: 2 }] },
      { name: '높은 곳 체질', desc: '속도가 8% 올라요.', type: 'aura', target: 'self', k: 'spd', v: 0.08 },
      '하루의 절반을 돛대 꼭대기에서 보내는 파수꾼이에요. 이상한 게 보이면 소리치기 전에 먼저 뛰어내려요. 착지는 열 번 중 아홉 번 성공해요.',
      '선장! 위에서 다 봤어. 방금 몰래 하품했지?'),
    H(11, 'nemo', '네모', '잠수 정비사', 'R', 'water', 'mage', [640, 122, 36, 95, 0.08], '물대포 점검',
      { name: '기압 밸브 개방', kind: 'debuff', desc: '모든 적에게 공격력의 110% 피해를 주고, 5초 동안 속도를 25% 늦춰요.',
        effects: [{ op: 'dmg', target: 'all', mult: 1.1 }, { op: 'debuff', target: 'hit', k: 'spd', v: -0.25, dur: 5 }] },
      { name: '예비 부품', desc: '스킬을 쓰면 기력을 15 돌려받아요.', type: 'onCast', effects: [{ op: 'energy', target: 'self', v: 15 }] },
      '구름바다 밑까지 내려가 배를 고치는 정비사예요. 말보다 공구 소리로 기분을 알 수 있어요. 고장 난 물건을 보면 눈이 반짝여요.',
      '엔진은 멀쩡해. 선장도 정비가 필요하면 말해.'),
    H(12, 'pico', '피코', '별지도 서기', 'R', 'light', 'mage', [620, 130, 35, 97, 0.08], '별점 찍기',
      { name: '별자리 잇기', kind: 'area', desc: '뒷줄의 모든 적에게 공격력의 240% 피해를 줘요.', effects: [{ op: 'dmg', target: 'backrow', mult: 2.4 }] },
      { name: '꼼꼼한 주석', desc: '모든 동료의 치명 확률이 4% 올라요.', type: 'aura', target: 'allies', k: 'crit', v: 0.04 },
      '사라진 별의 자리를 지도에 다시 그리는 서기예요. 잉크 얼룩의 모양까지 전부 기록해 둬요. 별 이름을 틀리면 하루 종일 정정해 줘요.',
      '오늘의 별은 어제보다 두 칸 왼쪽이에요. 기록해 둘게요!'),
    H(13, 'kuro', '쿠로', '그림자 선원', 'R', 'dark', 'striker', [830, 118, 47, 108, 0.15], '그림자 찌르기',
      { name: '발밑의 그림자', kind: 'nuke', desc: '가장 약해진 적에게 공격력의 280% 피해를 줘요. 체력이 40% 아래인 적에게는 피해가 50% 늘어나요.',
        effects: [{ op: 'dmg', target: 'lowest', mult: 2.8, execute: { hp: 0.4, bonus: 0.5 } }] },
      { name: '조용한 발걸음', desc: '적을 쓰러뜨리면 6초 동안 공격이 20% 올라요.', type: 'onKill', effects: [{ op: 'buff', target: 'self', k: 'atk', v: 0.2, dur: 6 }] },
      '언제 배에 탔는지 아무도 모르는 선원이에요. 명부 맨 끝줄에 직접 이름을 써 두었어요. 고양이와는 눈빛만으로 이야기해요.',
      '…계속 옆에 있었는데. 이제 봤구나, 선장.'),
    H(14, 'dona', '도나', '화물 수호자', 'R', 'wind', 'guard', [1210, 74, 80, 90, 0.05], '상자 던지기',
      { name: '짐칸 출입 금지', kind: 'buff', desc: '6초 동안 적의 공격을 끌어오고 방어를 45% 올려요. 자기 최대 체력의 16%만큼 보호막도 얻어요.',
        effects: [{ op: 'buff', target: 'self', k: 'taunt', v: 1, dur: 6 }, { op: 'buff', target: 'self', k: 'def', v: 0.45, dur: 6 }, { op: 'shield', target: 'self', hp: 0.16, dur: 8 }] },
      { name: '묵직한 밧줄', desc: '앞줄 동료가 받는 피해가 6% 줄어요.', type: 'aura', target: 'front', k: 'dr', v: 0.06 },
      '짐칸의 상자를 하나도 잃어버린 적 없는 수호자예요. 자기 몸보다 큰 화물도 한 손으로 들어요. 깨지기 쉬운 건 동료 마음이라며 늘 살살 다뤄요.',
      '무거운 건 이리 줘, 선장. 걱정거리도 받아 줄게.'),
    H(15, 'yoru', '요루', '밤배 등불지기', 'R', 'dark', 'ranger', [640, 122, 36, 107, 0.16], '등불 화살',
      { name: '표식의 등불', kind: 'debuff', desc: '적 하나에게 공격력의 220% 피해를 주고, 7초 동안 방어를 30% 낮춰요.',
        effects: [{ op: 'dmg', target: 'front', mult: 2.2 }, { op: 'debuff', target: 'hit', k: 'def', v: -0.3, dur: 7 }] },
      { name: '밤눈', desc: '공격이 6% 올라요.', type: 'aura', target: 'self', k: 'atk', v: 0.06 },
      '밤에만 다니는 배에서 등불을 켜던 아이예요. 낮에는 반쯤 졸고 있지만, 해가 지면 누구보다 멀리 봐요. 등불마다 이름을 붙여 줘요.',
      '하암… 선장님. 이 등불 이름은 콩떡이에요. 인사하세요.')
  ];

  function E(id, name, el, role, s, basic, skill, extra) {
    var e = { id: id, name: name, el: el, role: role, boss: false, row: roles[role].row, base: { hp: s[0], atk: s[1], def: s[2], spd: s[3], crit: s[4] }, basic: basic, skill: skill, passive: null, desc: '' };
    for (var k in extra) e[k] = extra[k];
    return e;
  }
  var front = function (name) { return { name: name, target: 'front', mult: 1 }; };
  var enemies = [
    E('fogling', '안개 방울', 'dark', 'striker', [620, 74, 34, 96, 0.05], front('몸통 부딪기'), null, { desc: '안개가 뭉쳐 생긴 방울. 반짝이는 것을 보면 통통 튀어와요.' }),
    E('fogbat', '안개 박쥐', 'wind', 'ranger', [500, 84, 28, 116, 0.12], { name: '날개 스치기', target: 'back', mult: 0.8 },
      { name: '귀 따가운 울음', kind: 'debuff', effects: [{ op: 'dmg', target: 'back', mult: 1.4 }, { op: 'debuff', target: 'hit', k: 'atk', v: -0.2, dur: 5 }] }, { desc: '등불 뒤에 숨어 있다가 뒷줄을 노려요.' }),
    E('foghound', '안개 늑대', 'dark', 'striker', [780, 98, 40, 110, 0.15], front('물어뜯기'),
      { name: '그림자 도약', kind: 'nuke', effects: [{ op: 'dmg', target: 'lowest', mult: 1.9 }] }, { desc: '무리를 지어 다니며 가장 지친 상대를 쫓아요.' }),
    E('fogknight', '녹슨 갑옷', 'fire', 'guard', [1180, 86, 78, 86, 0.05], front('녹슨 검'),
      { name: '삐걱대는 방패', kind: 'shield', effects: [{ op: 'shield', target: 'allies', hp: 0.1, dur: 8 }] }, { desc: '주인을 잃은 갑옷. 아직도 지킬 것을 찾고 있어요.' }),
    E('fogmage', '등불 도둑', 'light', 'mage', [560, 104, 32, 92, 0.08], front('훔친 불빛'),
      { name: '깜빡이는 등불', kind: 'area', effects: [{ op: 'dmg', target: 'all', mult: 1.05 }] }, { desc: '등대의 불빛을 훔쳐 자루에 담아 다녀요.' }),
    E('fogcrab', '암초 게', 'water', 'guard', [1320, 76, 92, 82, 0.05], front('집게질'),
      { name: '거품 뿜기', kind: 'debuff', effects: [{ op: 'dmg', target: 'row', mult: 1.2 }, { op: 'debuff', target: 'hit', k: 'spd', v: -0.2, dur: 5 }] }, { desc: '떠다니는 암초를 등에 진 게. 아주 단단해요.' }),
    E('boss_kraken', '안개 크라켄', 'water', 'guard', [6200, 122, 66, 92, 0.05], front('다리 휘두르기'),
      { name: '항구 집어삼키기', kind: 'area', charge: 2.4, effects: [{ op: 'dmg', target: 'all', mult: 1.7 }, { op: 'debuff', target: 'hit', k: 'spd', v: -0.2, dur: 5 }] },
      { boss: true, title: '새벽 항구의 주인', desc: '항구를 통째로 감싼 거대한 안개 문어. 큰 기술을 준비할 때 기절시키면 끊을 수 있어요.',
        passive: { name: '끈적한 안개', desc: '체력이 절반 아래로 내려가면 속도가 올라요.', type: 'lowHp', hp: 0.5, effects: [{ op: 'buff', target: 'self', k: 'spd', v: 0.25, dur: 999 }] } }),
    E('boss_wraith', '밤안개 선장', 'dark', 'striker', [6400, 136, 60, 100, 0.12], { name: '유령 칼날', target: 'front', mult: 1 },
      { name: '돌아오지 않는 항해', kind: 'multi', charge: 2.2, effects: [{ op: 'dmg', target: 'random', mult: 1.25, hits: 6 }, { op: 'debuff', target: 'hit', k: 'def', v: -0.25, dur: 6 }] },
      { boss: true, title: '가라앉은 배의 선장', desc: '길을 잃은 배들을 모아 끝없는 항해를 하는 선장. 연달아 베는 칼을 조심하세요.',
        passive: { name: '선원의 원망', desc: '적을 쓰러뜨리면 공격이 올라요.', type: 'onKill', effects: [{ op: 'buff', target: 'self', k: 'atk', v: 0.2, dur: 15 }] } }),
    E('boss_dragon', '폭풍 비룡', 'wind', 'mage', [7600, 146, 70, 100, 0.1], { name: '번개 발톱', target: 'front', mult: 1 },
      { name: '하늘을 찢는 폭풍', kind: 'area', charge: 2.6, effects: [{ op: 'dmg', target: 'all', mult: 1.9 }, { op: 'debuff', target: 'hit', k: 'burn', v: 0.15, dur: 4 }] },
      { boss: true, row: 'front', title: '성채를 두른 폭풍', desc: '밤안개를 불러온 폭풍의 심장. 날개를 활짝 펴면 곧 폭풍이 몰아쳐요.',
        passive: { name: '폭풍의 눈', desc: '체력이 절반 아래로 내려가면 공격과 속도가 올라요.', type: 'lowHp', hp: 0.5, effects: [{ op: 'buff', target: 'self', k: 'atk', v: 0.2, dur: 999 }, { op: 'buff', target: 'self', k: 'spd', v: 0.2, dur: 999 }] } })
  ];

  // [name, desc, enemy stat scale, waves, shard hero]
  var L = 'fogling', B = 'fogbat', W = 'foghound', K = 'fogknight', M = 'fogmage', C = 'fogcrab';
  var chapterSrc = [
    { id: 1, name: '새벽 항구섬', bg: 'battle1', en: 'DAWN HARBOR', boss: 'boss_kraken', desc: '루미나호가 태어난 항구. 가장 먼저 꺼진 등대를 가장 먼저 밝히러 가요.', clear: '새벽 등대에 불이 켜졌어요. 항구가 다시 아침을 맞아요.', stages: [
      ['안개 낀 부두', '부두에 안개 방울이 모여 있어요. 가볍게 몸을 풀어요.', 0.8, [[L, L], [L, L, L]], 'tori'],
      ['빈 어시장', '생선 대신 안개만 가득해요. 박쥐 소리가 들려요.', 0.86, [[L, L, B], [L, L, B, B]], 'mimi'],
      ['흔들다리 건너기', '다리 아래는 구름뿐이에요. 뒤를 조심하세요.', 0.92, [[L, B, B], [W, L, B, B]], 'yoru'],
      ['등불 골목', '골목의 등불이 하나씩 사라지고 있어요.', 0.97, [[L, W], [L, L, M], [W, L, B]], 'pico'],
      ['버려진 조선소', '만들다 만 배 안에서 늑대 울음이 들려요.', 1.02, [[W, W], [W, L, B, M]], 'nemo'],
      ['녹슨 수문', '낡은 갑옷이 수문을 지키고 있어요.', 1.05, [[L, L, B], [K, L, M]], 'dona'],
      ['등대로 가는 계단', '계단 끝에 불 꺼진 등대가 보여요.', 1.09, [[W, L, B], [K, W, M]], 'kuro'],
      ['항구를 삼킨 그림자', '거대한 다리가 등대를 감고 있어요. 등대를 되찾아요!', 1.08, [[L, L, B], ['boss_kraken', B]], 'brina']] },
    { id: 2, name: '산호 폐허섬', bg: 'battle2', en: 'CORAL RUINS', boss: 'boss_wraith', desc: '하늘로 떠오른 옛 산호 도시. 무너진 기둥 사이로 유령선이 떠다녀요.', clear: '산호 등대가 물빛으로 빛나요. 잃어버린 배들이 길을 찾았어요.', stages: [
      ['떠오른 산호길', '발을 디딜 때마다 산호가 맑은 소리를 내요.', 1.3, [[C, L], [C, L, B]], 'nemo'],
      ['물 없는 분수', '분수에서 물 대신 안개가 솟아요.', 1.42, [[L, L, B, B], [C, W, M]], 'mimi'],
      ['조개 도서관', '책장을 넘기면 파도 소리가 나요. 도둑도 있네요.', 1.52, [[C, M], [K, L, M, B]], 'pico'],
      ['기울어진 기둥숲', '기둥 사이로 늑대 그림자가 스쳐요.', 1.7, [[W, W, B], [W, W, M, B]], 'kuro'],
      ['가라앉은 정원', '단단한 것들이 정원을 막고 있어요. 준비를 단단히 하세요.', 2.0, [[C, W, B], [C, L, M], [K, W, M, B]], 'dona'],
      ['유령선 선착장', '아무도 없는 배에서 종이 울려요.', 2.15, [[W, L, B, B], [K, W, M, M]], 'yoru'],
      ['산호 종탑', '종탑 위에서 누군가 우리를 내려다봐요.', 2.3, [[C, L, M], [W, W, B, B], [K, W, M, B]], 'tori'],
      ['돌아오지 않는 선장', '밤안개 선장이 뱃머리에 서 있어요. 이제 쉬게 해 줘요.', 2.4, [[W, W, B], [C, L, M], ['boss_wraith', M, B]], 'luce']] },
    { id: 3, name: '폭풍 성채섬', bg: 'battle3', en: 'STORM CITADEL', boss: 'boss_dragon', desc: '번개가 멎지 않는 마지막 섬. 밤안개는 이곳에서 시작됐어요.', clear: '마지막 등대가 켜졌어요. 하늘바다 끝까지 별빛이 이어져요.', stages: [
      ['번개 닿는 절벽', '번개가 칠 때마다 길이 잠깐 보여요.', 2.95, [[W, W, B], [K, W, B, M]], 'kuro'],
      ['무너진 성문', '성문은 열려 있어요. 마치 기다렸다는 듯이요.', 3.2, [[K, L], [K, C, M, M]], 'dona'],
      ['천둥 회랑', '발소리와 천둥소리를 구분하기 어려워요.', 3.5, [[W, W, M], [K, W, M, B, B]], 'yoru'],
      ['기사들의 연회장', '빈 갑옷들이 식탁에 앉아 있어요.', 3.85, [[K, L, B], [K, K, M]], 'pico'],
      ['폭풍 온실', '유리 지붕 너머로 비룡의 날개가 지나가요.', 4.1, [[C, W, B, B], [W, W, M, M]], 'nemo'],
      ['거꾸로 흐르는 폭포', '물도 안개도 모두 위로 올라가요.', 4.4, [[C, L, M], [K, W, B, M], [C, W, M, M]], 'flare'],
      ['성채 꼭대기', '구름이 발아래에 있어요. 등대까지 한 걸음 남았어요.', 4.6, [[W, W, B, B], [K, W, M, M], [K, W, M, B, B]], 'sylph'],
      ['폭풍의 심장', '비룡이 마지막 등대를 품고 있어요. 모두의 별등을 높이 들어요!', 4.65, [[W, W, B], [K, W, M], ['boss_dragon', M, B]], 'ember']] }
  ];
  var REC = [2600, 3000, 3300, 3700, 4200, 4500, 4800, 5200, 5600, 5800, 6000, 6300, 7200, 7500, 8000, 9700, 10200, 10800, 11300, 11900, 12600, 13700, 15100, 18000];   // from the simulator: about where a balanced crew wins 4 of 5

  var heroMap = {}, enemyMap = {}, stageMap = {}, stages = [], chapters = [];
  heroes.forEach(function (h) { heroMap[h.id] = h; });
  enemies.forEach(function (e) { enemyMap[e.id] = e; });

  function placeWave(ids) {           // front-row creatures to slots 0,1; the rest to 2,3,4
    var used = {}, out = [];
    function put(id, order) { for (var i = 0; i < order.length; i++) if (!used[order[i]]) { used[order[i]] = 1; out.push({ id: id, slot: order[i] }); return; } }
    ids.forEach(function (id) { if (enemyMap[id].row === 'front') put(id, [0, 1, 2, 3, 4]); });
    ids.forEach(function (id) { if (enemyMap[id].row === 'back') put(id, [2, 3, 4, 1, 0]); });
    return out;
  }
  chapterSrc.forEach(function (c, ci) {
    var ch = { id: c.id, name: c.name, en: c.en, bg: c.bg, desc: c.desc, clear: c.clear, boss: c.boss, stages: [] };
    c.stages.forEach(function (s, si) {
      var id = c.id + '-' + (si + 1), idx = ci * 8 + si, boss = si === 7, mid = si === 3;
      var first = [{ k: 'gem', n: boss ? 300 : mid ? 100 : 50 }, { k: 'gold', n: (ci + 1) * 1000 + si * 200 }];
      first.push(ci === 0 ? { k: 'exp_s', n: 3 + (si >> 1) } : ci === 1 ? { k: 'exp_m', n: 2 + (si >> 2) } : { k: 'exp_l', n: 1 + (si >> 2) });
      if (boss) first.push({ k: 'ticket', n: 5 }); else if (mid) first.push({ k: 'ticket', n: 2 });
      if (boss) first.push({ k: 'shard', id: s[4], n: 15 });
      var drops = [{ k: 'gold', n: 260 + idx * 55 + (boss ? 200 : 0) }];
      if (ci === 0) drops.push({ k: 'exp_s', n: 3 + (si >> 2) }, { k: 'exp_m', n: 1, chance: 0.2 + si * 0.03 });
      if (ci === 1) drops.push({ k: 'exp_s', n: 2 }, { k: 'exp_m', n: 1 + (si >> 2) }, { k: 'exp_l', n: 1, chance: 0.08 + si * 0.02 });
      if (ci === 2) drops.push({ k: 'exp_m', n: 2 + (si >> 2) }, { k: 'exp_l', n: 1, chance: 0.35 + si * 0.05 });
      drops.push({ k: 'shard', id: s[4], n: 1, chance: boss ? 0.6 : 0.4 });
      if (boss) drops.push({ k: 'ticket', n: 1, chance: 0.08 });
      var st = {
        id: id, chapter: c.id, no: si + 1, idx: idx, name: s[0], desc: s[1], bg: c.bg, boss: boss, bossId: boss ? c.boss : null,
        ap: 6 + ci * 2 + (boss ? 2 : 0), lv: 1 + Math.round((s[2] / 0.8 - 1) / 0.1), scale: s[2], power: REC[idx],
        waves: s[3].map(placeWave), first: first, drops: drops, heroExp: 30 + idx * 14, enemies: []
      };
      s[3].forEach(function (w) { w.forEach(function (e) { if (st.enemies.indexOf(e) < 0) st.enemies.push(e); }); });
      ch.stages.push(st); stages.push(st); stageMap[id] = st;
    });
    chapters.push(ch);
  });

  SL.data = {
    label: label, elements: elements, roles: roles, rarities: ['R', 'SR', 'SSR'],
    heroes: heroes, hero: heroMap, enemies: enemies, enemy: enemyMap, chapters: chapters, stages: stages, stage: stageMap,
    advantage: { good: 1.25, bad: 0.85 },
    gacha: { name: '별등 모집', desc: '별등을 하늘로 띄우면 별잡이가 빛을 보고 찾아와요.', rates: { SSR: 0.03, SR: 0.17, R: 0.8 }, pityMax: 60, gem1: 150, gem10: 1500, ticket1: 1, ticket10: 10, dup: { SSR: 40, SR: 15, R: 5 } },
    exp: { maxLv: 50, items: { exp_s: 100, exp_m: 500, exp_l: 2000 }, goldPerExp: 0.5, need: function (lv) { return 60 + 24 * lv + 2 * lv * lv; } },
    star: { max: 5, cost: { 1: 20, 2: 40, 3: 80, 4: 120 }, bonus: 0.12 },
    ap: { max: 120, regenSec: 300 },
    captain: { maxLv: 60, expPerAp: 10, need: function (lv) { return 400 + 120 * lv; }, rewards: [{ k: 'gem', n: 50 }, { k: 'ap', n: 30 }] },
    stars3: [{ k: 'gem', n: 20 }],            // once per stage, the first time 3 stars are earned
    battle: { step: 0.05, actionSec: 2.4, energyAct: 25, energyHit: 10, enemyEnergyHit: 5, bossEnergyHit: 1.5, critMult: 1.5, waveGap: 1.2, castGap: 0.6, enrageAt: 100, limit: 180, star3Sec: 90, foe: { hp: 4.6, hpPow: 0.42, atk: 0.72, bossHp: 3, bossAtk: 0.85 } },
    start: { heroes: ['tori', 'mimi', 'yoru'], party: ['tori', null, 'mimi', 'yoru', null], lobby: 'tori', gold: 5000, gem: 3000, ticket: 10, exp_s: 10, exp_m: 2, exp_l: 0 },
    missions: {
      daily: [
        { id: 'd_login', text: '루미나호에 승선하기', ev: 'login', goal: 1, rewards: [{ k: 'ap', n: 30 }] },
        { id: 'd_clear', text: '스테이지 5번 완료하기', ev: 'clear', goal: 5, rewards: [{ k: 'gem', n: 40 }] },
        { id: 'd_level', text: '별잡이 레벨 3번 올리기', ev: 'levelup', goal: 3, rewards: [{ k: 'exp_m', n: 3 }] },
        { id: 'd_ap', text: '행동력 60 쓰기', ev: 'ap', goal: 60, rewards: [{ k: 'gold', n: 3000 }] },
        { id: 'd_sweep', text: '소탕 3번 하기', ev: 'sweep', goal: 3, rewards: [{ k: 'gem', n: 30 }] }
      ],
      feat: [
        { id: 'f_ch1', text: '새벽 항구섬 등대 밝히기', stat: 'stage', arg: '1-8', goal: 1, rewards: [{ k: 'ticket', n: 5 }] },
        { id: 'f_ch2', text: '산호 폐허섬 등대 밝히기', stat: 'stage', arg: '2-8', goal: 1, rewards: [{ k: 'ticket', n: 10 }] },
        { id: 'f_ch3', text: '폭풍 성채섬 등대 밝히기', stat: 'stage', arg: '3-8', goal: 1, rewards: [{ k: 'gem', n: 1500 }] },
        { id: 'f_star24', text: '스테이지 별 24개 모으기', stat: 'stars', goal: 24, rewards: [{ k: 'gem', n: 200 }] },
        { id: 'f_star72', text: '스테이지 별 72개 모으기', stat: 'stars', goal: 72, rewards: [{ k: 'gem', n: 800 }] },
        { id: 'f_crew8', text: '별잡이 8명 모으기', stat: 'owned', goal: 8, rewards: [{ k: 'ticket', n: 3 }] },
        { id: 'f_crew15', text: '별잡이 15명 모두 모으기', stat: 'owned', goal: 15, rewards: [{ k: 'gem', n: 1500 }] },
        { id: 'f_lv20', text: '별잡이 한 명을 20레벨로 키우기', stat: 'maxLv', goal: 20, rewards: [{ k: 'exp_l', n: 3 }] },
        { id: 'f_lv50', text: '별잡이 한 명을 50레벨로 키우기', stat: 'maxLv', goal: 50, rewards: [{ k: 'gem', n: 500 }] },
        { id: 'f_star3', text: '별잡이 한 명을 3성으로 올리기', stat: 'maxStar', goal: 3, rewards: [{ k: 'gem', n: 200 }] },
        { id: 'f_pull50', text: '별잡이 모집 50번 하기', stat: 'pull', goal: 50, rewards: [{ k: 'ticket', n: 5 }] },
        { id: 'f_cap10', text: '선장 레벨 10 달성하기', stat: 'captain', goal: 10, rewards: [{ k: 'gem', n: 300 }] }
      ]
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
