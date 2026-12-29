/* RIVALS ARENA — 3D Online · i18n (ko / en / ja / zh)
   Language pill in the header + settings row + instant DOM text/attribute mapper.
   Korean source strings are the dictionary keys; when lang === 'ko' nothing is rewritten. */
window.RA = window.RA || {};
(function (RA) {
  'use strict';
  var STORE_KEY = 'ra_lang_v1';
  var LANGS = [
    { code: 'ko', flag: '🇰🇷', name: '한국어' },
    { code: 'en', flag: '🇺🇸', name: 'English' },
    { code: 'ja', flag: '🇯🇵', name: '日本語' },
    { code: 'zh', flag: '🇨🇳', name: '中文' }
  ];
  var LANG_LABEL = { ko: '언어', en: 'Language', ja: '言語', zh: '语言' };
  var FLAGS = {
    ko: '<svg class="lang-flag" viewBox="0 0 24 16" aria-hidden="true"><rect x=".5" y=".5" width="23" height="15" rx="2.5" fill="#fff" stroke="#c7d0dd"/><circle cx="12" cy="8" r="4" fill="#cd2e3a"/><path d="M12 4a4 4 0 0 0 0 8 4 4 0 0 1 0-8z" fill="#0047a0"/><g stroke="#1b2b45" stroke-width="1.1" stroke-linecap="round"><path d="M4.4 4.2l2.2 1.3M3.4 5.9l2.2 1.3M17.4 8.8l2.2 1.3M16.4 10.5l2.2 1.3"/></g></svg>',
    en: '<svg class="lang-flag" viewBox="0 0 24 16" aria-hidden="true"><rect x=".5" y=".5" width="23" height="15" rx="2.5" fill="#fff" stroke="#c7d0dd"/><g fill="#d62828"><rect y="1.5" width="24" height="1.7"/><rect y="4.9" width="24" height="1.7"/><rect y="8.3" width="24" height="1.7"/><rect y="11.7" width="24" height="1.7"/></g><rect x=".5" y=".5" width="10" height="8" fill="#2a3e8f"/><g fill="#fff"><circle cx="2.4" cy="2.2" r=".55"/><circle cx="4.6" cy="2.2" r=".55"/><circle cx="6.8" cy="2.2" r=".55"/><circle cx="9" cy="2.2" r=".55"/><circle cx="3.5" cy="4.2" r=".55"/><circle cx="5.7" cy="4.2" r=".55"/><circle cx="7.9" cy="4.2" r=".55"/><circle cx="2.4" cy="6.2" r=".55"/><circle cx="4.6" cy="6.2" r=".55"/><circle cx="6.8" cy="6.2" r=".55"/><circle cx="9" cy="6.2" r=".55"/></g></svg>',
    ja: '<svg class="lang-flag" viewBox="0 0 24 16" aria-hidden="true"><rect x=".5" y=".5" width="23" height="15" rx="2.5" fill="#fff" stroke="#c7d0dd"/><circle cx="12" cy="8" r="4.3" fill="#bc002d"/></svg>',
    zh: '<svg class="lang-flag" viewBox="0 0 24 16" aria-hidden="true"><rect x=".5" y=".5" width="23" height="15" rx="2.5" fill="#de2910" stroke="#a51d0c"/><path d="M4.8 2.1l1.2 2.4 2.6.3-2 1.8.6 2.6-2.4-1.4-2.4 1.4.6-2.6-2-1.8 2.6-.3z" fill="#ffde00"/><circle cx="8.8" cy="2.4" r=".8" fill="#ffde00"/><circle cx="10.2" cy="4.4" r=".8" fill="#ffde00"/><circle cx="10.2" cy="6.8" r=".8" fill="#ffde00"/><circle cx="8.8" cy="8.8" r=".8" fill="#ffde00"/></svg>'
  };
  var KR_RE = /[\uac00-\ud7a3\u3130-\u318f]/;
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];

  var DICT = {"en":{"게스트":"Guest","로그아웃":"Log Out","계정":"Account","설정":"Settings","닉네임":"Nickname","닉네임 미설정":"No nickname","닉네임 설정":"Set Nickname","닉네임을 입력하세요":"Enter a nickname","닉네임 저장 · 랭킹 참여":"Save Nickname · Join Ranking","1~16자 · 전 세계 랭킹에 표시":"1–16 chars · shown on global ranking","계속 플레이":"Continue Playing","로그인 · 회원가입":"Log In · Sign Up","관리자 로그인":"Admin Login","최고관리자 비밀번호":"Owner admin password","관리자 비밀번호":"Admin password","👑 로그인 · 이 기기에 자동 저장":"👑 Log In · Auto-save on this device","로그인하면 이 기기에 30일 동안 유지되며, 새로고침해도":"Stays signed in on this device for 30 days, and even after refreshing","로그아웃 버튼을 누르기 전까지 자동 로그인":"auto-login until you press Log Out","됩니다.":".","전투 치트 · 배율은 항상":"Combat cheats & multipliers always start","기본 OFF":"OFF by default","로 시작합니다.":".","← 돌아가기":"← Back","👑 관리자 설정":"👑 Admin Settings","온라인 프로필":"Online Profile","🟢 Supabase 온라인 서버 연결됨":"🟢 Supabase online server connected","전 세계 랭킹 · 자동 동기화":"Global ranking · Auto sync","💾 이 기기에 자동 저장됨 · 아이디 · 닉네임이 이 브라우저에 계속 유지됩니다":"💾 Auto-saved on this device · Your ID & nickname stay in this browser","순위 집계 전 · RP 0":"Not ranked yet · RP 0","순위 집계 전":"Not ranked yet","💠 리바":"💠 Riva","리바(💠)":"Riva (💠)","리바":"Riva","열쇠":"Keys","열쇠(🔑)":"Keys (🔑)","열쇠(🔑)만":"Keys (🔑) only","열쇠(🔑)만 지급":"Keys (🔑) only rewards","보유 리바 💠 · 열쇠 🔑":"Riva 💠 · Keys 🔑","플레이":"Play","무기고":"Armory","퀘스트":"Quests","온라인":"Online","무기":"Weapon","스킨":"Skin","아바타":"Avatar","랭크":"Rank","완료":"Done","확인":"OK","취소":"Cancel","닫기":"Close","열기":"Open","열쇠 +2":"Keys +2","열쇠 +3":"Keys +3","열쇠 +4":"Keys +4","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 48종 무기로 20개 아레나를 지배하라!":"From 1v1 Duels to 3v3 Team Battles, Free-For-All and Mega Boss Raids — dominate 20 arenas with 48 weapons!","클래식 차콜":"Classic Charcoal","장착 무기":"Weapon","브론즈":"Bronze","실버":"Silver","골드":"Gold","플래티넘":"Platinum","다이아":"Diamond","마스터":"Master","챔피언":"Champion","만렙":"MAX","만렙 MAX":"MAX Level","다음 티어":"Next tier","RP 남음":"RP to go","최고 티어 달성 · CHAMPION":"Top tier reached · CHAMPION","관리자 모드 · 최고 티어 달성 · ∞":"Admin mode · Top tier reached · ∞","모드 선택":"Mode Select","팀 인원":"Team Size","맵 선택":"Select Map","AI 난이도":"AI Difficulty","AI":"AI","쉬움":"Easy","보통":"Normal","어려움":"Hard","프로":"Pro","전투 시작":"Start Battle","훈련 시작":"Start Training","무기 로드아웃":"Weapon Loadout","4-SLOT · 무기고에서 교체":"4-SLOT · Change in Armory","커리어":"Career","총 처치":"Total Kills","헤드샷":"Headshots","최다 연승":"Best Streak","훈련장 전용 맵":"Training-only map","60초 · 무한 탄약 · 정지/이동 표적":"60s · Infinite ammo · Still & moving targets","사격 훈련장":"Shooting Range","60초 에임 트레이닝":"60-second aim training","사격 훈련장 · 60초 에임 트레이닝":"Shooting Range · 60-second aim training","1대1 듀얼":"1v1 Duel","AI 라이벌과 5선승 승부":"First to 5 wins vs an AI rival","팀전":"Team Battle","3대3 팀전":"3v3 Team Battle","아군":"Ally","개인전 FFA":"Free For All","나 vs AI 5명 각자전":"You vs 5 AI · everyone for themselves","마지막 생존자 승리":"Last survivor wins","5선승":"First to 5","메가 보스전":"Mega Boss Raid","거대 보스 1기와 1대1":"1v1 vs a giant boss","연사·돌진 패턴":"Rapid-fire & charge patterns","격파 시 열쇠":"Keys on defeat","탑뷰 아레나":"Top-Down Arena","조감 시점 아레나 슈터":"Bird's-eye arena shooter","훈련장":"Training","👑 1대10 무쌍":"👑 1v10 Rampage","1대1 또는 3대3 1승":"Win a 1v1 or 3v3","1대1":"1v1","2대2":"2v2","3대3":"3v3","4대4":"4v4","5대5":"5v5","1대1 · 3대3":"1v1 · 3v3","저격":"Sniper","아레나":"Arena","우주선":"Starship","창고":"Warehouse","도심 옥상":"Rooftop","사막 유적":"Desert Ruins","설원 기지":"Snow Base","용암 캐니언":"Lava Canyon","놀이터":"Playground","중세 성곽":"Medieval Castle","지하철역":"Subway Station","항구":"Harbor","스타디움":"Stadium","도서관":"Library","공장":"Factory","고대 신전":"Ancient Temple","오락실":"Arcade","협곡":"Canyon","쇼핑몰":"Mall","도장":"Dojo","궤도 정거장":"Orbital Station","옥상":"Rooftop","사막":"Desert","설원":"Snowfield","용암":"Lava","성곽":"Castle","지하철":"Subway","구장":"Stadium","신전":"Temple","궤도":"Orbit","대칭형 · 중앙 고지":"Symmetric · Center high ground","근접전 · 에너지 코어":"Close quarters · Energy core","장거리 · 엄폐물":"Long range · Cover","황금빛 노을 · 스카이라인":"Golden sunset · Skyline","사막 · 중앙 아치":"Desert · Center arch","설원 · 레이더 고지":"Snowfield · Radar ridge","용암 · 중앙 다리":"Lava · Center bridge","미끄럼틀 · 개방형":"Slides · Open layout","성채 · 중앙 다리":"Fortress · Center bridge","대합실 · 중앙 승강장":"Concourse · Center platform","컨테이너 · 크레인":"Containers · Cranes","잔디 구장 · 골대":"Grass field · Goals","서가 · 중앙 아트리움":"Bookshelves · Center atrium","컨베이어 · 캣워크":"Conveyors · Catwalks","계단 피라미드 · 연못":"Stepped pyramid · Pond","네온 홀 · 상품 무대":"Neon hall · Prize stage","메사 고지 · 장거리 사선":"Mesa high ground · Long sightlines","2층 발코니 · 에스컬레이터":"2F balconies · Escalators","다다미 · 낮은 엄폐물":"Tatami · Low cover","반응로 · 관측 데크":"Reactor · Observation deck","돌격소총":"Assault Rifle","스나이퍼":"Sniper","샷건":"Shotgun","카타나":"Katana","나이프":"Knife","수류탄":"Grenade","기관단총":"SMG","리볼버":"Revolver","미니건":"Minigun","활":"Bow","로켓 런처":"Rocket Launcher","레일건":"Railgun","권총":"Pistol","3점사 소총":"Burst Rifle","데저트 이글":"Desert Eagle","석궁":"Crossbow","신호탄":"Flare","빙결총":"Freeze Gun","해머":"Hammer","플라즈마 라이플":"Plasma Rifle","쌍권총":"Dual Pistols","더블배럴 샷건":"Double Barrel","자동 샷건":"Auto Shotgun","기관총":"LMG","반자동 스나이퍼":"Auto Sniper","도끼":"Axe","화염방사기":"Flamethrower","레이저빔":"Laser","소음기 권총":"Silenced Pistol","전술 소총":"Tactical AR","AK 라이플":"AK Rifle","펌프 샷건":"Pump Shotgun","소드오프":"Sawed-Off","레일 피스톨":"Rail Pistol","아이스 스태프":"Ice Staff","플라즈마 캐논":"Plasma Cannon","수리검":"Shuriken","야구 방망이":"Baseball Bat","카빈":"Carbine","스카우트 라이플":"Scout Rifle","벡터 SMG":"Vector SMG","스트라이커 샷건":"Striker Shotgun","헌팅 라이플":"Hunting Rifle","마체테":"Machete","테슬라 코일":"Tesla Coil","유탄 발사기":"Grenade Launcher","번개 레일건":"Thunder Railgun","메가 폭발 런처":"Mega Burst Launcher","골든 미니건":"Golden Minigun","광선검":"Lightsaber","블랙홀 수류탄":"Black Hole Grenade","플라즈마 권총":"Plasma Pistol","초토화":"Annihilator","궤도 레이저":"Orbital Laser","별빛 블래스터":"Star Blaster","전체":"All","돌격":"Assault","기관":"MG","근접":"Melee","특수":"Special","👑 전용":"👑 Admin-only","주무기":"Primary","보조무기":"Secondary","근접무기":"Melee","유틸리티":"Utility","일반":"Common","희귀":"Rare","영웅":"Epic","전설":"Legendary","클래식":"Classic","네온 시안":"Neon Cyan","크림슨 퓨리":"Crimson Fury","골드 크라운":"Gold Crown","사이버 퍼플":"Cyber Purple","아이스 크리스탈":"Ice Crystal","선셋 오렌지":"Sunset Orange","에메랄드 베놈":"Emerald Venom","미드나잇 스텔스":"Midnight Stealth","레인보우 프리즘":"Rainbow Prism","제식 기본 도색":"Standard issue paint","일렉트릭 시안 발광":"Electric cyan glow","핏빛 크림슨 에디션":"Blood crimson edition","챔피언 전용 골드":"Champion's gold","네온 퍼플 홀로그램":"Neon purple hologram","빙결 결정 코팅":"Frozen crystal coating","노을빛 오렌지 그라데이션":"Sunset orange gradient","독성 에메랄드 발광":"Toxic emerald glow","심야 전술 블랙아웃":"Midnight tactical blackout","무지갯빛 프리즘 코팅":"Iridescent prism coating","원샷 헤드샷":"One-shot headshot","4.4배 스코프":"4.4× scope","헤어 / 모자":"Hair / Hats","복장":"Outfits","표정 / 바이저":"Face / Visor","기본":"Default","캡 모자":"Cap","비니":"Beanie","헤드셋":"Headset","고글":"Goggles","시안 테크":"Cyan Tech","크림슨 스트리트":"Crimson Street","화이트 클린":"White Clean","골드 엘리트":"Gold Elite","미드나잇 퍼플":"Midnight Purple","미소":"Smile","진지":"Serious","쿨 선글라스":"Cool Shades","사이버 바이저":"Cyber Visor","네온 글로우":"Neon Glow","스킨 상자":"Skin Crate","열쇠 상자":"Key Crate","확률":"Odds","희귀 스킨":"Rare Skin","영웅 스킨":"Epic Skin","전설 스킨":"Legendary Skin","무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급이 들어 있습니다.":"Guaranteed weapon skin! Includes Rare, Epic, and Legendary tiers.","무기 스킨 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)":"Weapon skins or bonus Keys in one go! (No Riva inside)","열쇠(🔑)로 새로운 무기를 해금하고, 리바(💠 · 관리자 지급 전용)로 무기 스킨과 아바타를 바꿔 보세요. 스킨은 3D 무기 모델과 탄환·칼날 이펙트에 적용됩니다.":"Unlock new weapons with Keys (🔑), and customize weapon skins and avatars with Riva (💠 · admin-granted only). Skins apply to 3D weapon models and bullet/blade effects.","스킨과 아바타 아이템은 리바(💠 · 관리자 지급 전용)로 해금됩니다 · 무기는 퀘스트(+1🔑)와 승리(+1🔑)로 모은 열쇠로 해금 · 상자에서 희귀~전설 스킨을 언박싱!":"Skins and avatars unlock with Riva (💠 · admin-granted only) · Weapons unlock with Keys from quests (+1🔑) and wins (+1🔑) · Unbox Rare–Legendary skins from crates!","무기 · 스킨":"Weapons · Skins","상자":"Crates","내 4칸 로드아웃":"My 4-Slot Loadout","4칸 로드아웃":"4-Slot Loadout","4-SLOT LOADOUT · 슬롯을 탭하면 필터":"4-SLOT LOADOUT · Tap a slot to filter","슬롯을 탭하면 필터":"Tap a slot to filter","필터":"Filter","필터 중":"Filtering","다시 탭하면 해제":"tap again to clear","장착 중":"Equipped","장착":"Equip","장착됨":"Equipped","해금":"Unlock","공격력":"Attack","탄창":"Magazine","연사":"Fire Rate","데미지":"Damage","사거리":"Range","범위":"Radius","줌":"Zoom","초고속":"Ultra fast","빠름":"Fast","강한 한 방":"Heavy hitter","보유 열쇠 5개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요":"Keys held: 5 · Earn keys from wins, quests, and 15 pts in training","일일 퀘스트":"Daily Quests","도전 퀘스트":"Challenge Quests","1회 한정":"One-time","오늘 완료":"Done Today","받을 수 있는 보상":"Rewards Ready","적 5명 처치":"Eliminate 5 enemies","헤드샷 3회":"3 Headshots","칼찌(뒤치기) 1회":"1 Backstab","점프패드 5회 사용":"Use jump pads 5 times","무기 3종 이상 사용하기":"Use 3+ different weapons","사격 훈련장 15점 달성":"Score 15 in the shooting range","서로 다른 맵 4곳 플레이":"Play 4 different maps","적 25명 처치":"Eliminate 25 enemies","스킨 또는 아바타 1개 구매":"Buy 1 skin or avatar","보상 받기":"Claim Reward","완료!":"Done!","일일 퀘스트는 매일 자정에 새로 열리고, 도전 퀘스트는 한 번만 달성하는 큰 목표입니다. 보상은":"Daily quests reset at midnight; challenge quests are one-time big goals. Rewards are","만 지급됩니다 — 일일":" only — daily","· 도전":"· challenge","로 무기를 해금하세요!":" to unlock weapons!","일일 퀘스트는 매일 자정(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!":"Daily quests reset at midnight (KST) · Earn Keys from quests, wins, and 15 pts in training!","조준 감도":"Aim Sensitivity","마우스 · 터치 드래그 민감도":"Mouse & touch drag sensitivity","사운드":"Sound","효과음 켜기 / 끄기":"Sound effects on / off","PC 수동 조준":"PC Manual Aim","키보드 · 마우스에서는 오토 조준과 자동 사격이 꺼집니다":"Auto-aim and auto-fire are disabled on keyboard & mouse","PC 수동 조준 · 오토 OFF":"PC Manual Aim · Auto OFF","자동 사격":"Auto Fire","조준선에 적이 들어오면 자동으로 사격":"Fires automatically when an enemy enters the crosshair","내 계정":"My Account","현재 상태 ·":"Status ·","이동 ·":"Move ·","마우스":"Mouse","조준(오토 OFF) ·":"Aim (Auto OFF) ·","좌클릭":"Left click","사격 ·":"Fire ·","우클릭":"Right click","점프 ·":"Jump ·","대시 ·":"Dash ·","슬라이드 ·":"Slide ·","재장전 ·":"Reload ·","Q/E · 휠":"Q/E · Wheel","4칸 순환 ·":"cycle 4 slots ·","로드아웃 무기":"Loadout Weapons","WASD 이동 · 마우스 조준 · 좌클릭 사격 · 우클릭 ADS · Space 점프 · Shift 대시 · C 슬라이드 · R 재장전 · Tab 전적표 · T 댄스 · 1~4 또는 Q/E · 휠로 로드아웃 무기 교체":"WASD move · Mouse aim · Left click fire · Right click ADS · Space jump · Shift dash · C slide · R reload · Tab scoreboard · T dance · 1–4 or Q/E · wheel to switch loadout weapons","일시정지":"Paused","계속하기":"Resume","기권 · 로비로":"Forfeit · To Lobby","기권 · 포기":"Forfeit · Give Up","훈련 종료":"End Training","온라인 방 대결":"Online Room Match","온라인 도전장":"Online Challenge","판마다 고르기":"Pick every match","출격 전 4칸 무기 선택":"Choose 4 weapons before deploy","출격하기!":"Deploy!","출격 로드아웃 선택":"Select deploy loadout","무기 슬롯":"Weapon slots","매치 로드아웃":"Match Loadout","함께 겨루는 실시간 랭킹":"Real-time global ranking","전체 랭킹 · 1대1 도전장 · 방 코드 실시간 점수 대결. 주소만 공유하면 친구도 같은 서버에서 함께 겨룹니다. 보상은":"Global ranking · 1v1 challenges · room code score matches. Share the link and friends join the same server. Rewards are","지급됩니다 —":" awarded —","는 관리자 지급 전용입니다.":" is admin-granted only.","내 순위":"My Rank","온라인 승리":"Online Wins","🏆 닉네임만 정하면 전 세계 랭킹에 바로 올라가요":"🏆 Just set a nickname to join the global ranking","가입·로그인 없이 바로 플레이! 닉네임을 정하면 매 경기 기록(RP · 승리 · 킬)이 온라인 랭킹에 자동 저장됩니다.":"Play right away with no sign-up! Set a nickname and every match (RP · wins · kills) is saved to the online ranking.","🏆 랭킹":"🏆 Ranking","⚔️ 1대1 도전장":"⚔️ 1v1 Challenge","🎮 방 코드 대결":"🎮 Room Code Match","1대1 도전장":"1v1 Challenge","방 코드 대결":"Room Code Match","온라인 랭킹판":"Online Leaderboard","RP 랭킹":"RP Ranking","승리":"Wins","킬":"Kills","도전 승리":"Duel Wins","로그인하면 내 순위가 여기에 표시됩니다":"Log in to see your rank here","아직 랭킹에 없어요":"Not on the ranking yet","한 판만 플레이하면 기록이 올라갑니다":"Play one match to post a score","아직 참가한 플레이어가 없습니다.":"No players yet.","첫 번째 주인공이 되어 보세요!":"Be the first champion!","불러오는 중...":"Loading...","🔄 새로고침":"🔄 Refresh","온라인 랭킹":"Online ranking","온라인 연결됨":"Online connected","실시간 전 세계 랭킹":"Real-time global ranking","닉네임만 정하면 자동 동기화":"Auto-sync with just a nickname","— 같은 맵·규칙으로 기록 대결":"— Score duel on the same map & rules","비동기 도전장은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"Async challenges open in the next update. For now, 🌐 the global ranking runs live.","지금은 🏆 랭킹 탭에서 전 세계 순위를 확인하고, 닉네임을 정하면 매 경기 기록이 자동으로 올라갑니다.":"Check the 🏆 Ranking tab for global standings — set a nickname and each match posts automatically.","— 친구와 실시간 점수 경쟁":"— Real-time score race with friends","방 코드 실시간 대결은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"Real-time room matches open in the next update. For now, 🌐 the global ranking runs live.","나":"Me","계정 로그인":"Account login","🟢 서버 연결됨":"🟢 Server connected","🌐 Supabase 온라인 연결됨":"🌐 Supabase online connected","나 vs AI 5명":"You vs 5 AI","선착 5킬/5선승":"First to 5 kills / 5 rounds","1대1 레이드":"1v1 Raid","보상은 열쇠(🔑)만 지급":"Keys (🔑) only rewards","가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.":"No sign-up or login needed. Just set a nickname and each match (RP · wins · kills) saves automatically to the global ranking under this browser's player ID.","플레이어":"Player","선수":"Player","불러오는 중":"Loading","댄스":"Dance","댄스 (T)":"Dance (T)","관전 중":"Spectating","다음 아군":"Next ally","다음 아군 보기":"View next ally","재장전":"Reload","🕺 티배깅!":"🕺 T-Bagging!","∞ 무한 탄약":"∞ Infinite Ammo","👑 관리자 치트":"👑 Admin Cheats","모두 OFF":"All OFF","🛡️ 무적":"🛡️ God Mode","💥 원샷 원킬":"💥 One-Shot","♾️ 무한탄약":"♾️ Infinite Ammo","⚡ 이동속도":"⚡ Move Speed","🦘 점프력":"🦘 Jump Power","적 전원 처치":"Kill All Enemies","HP 150 회복":"Heal HP 150","관리자가 직접 켤 때만 작동 · 로그아웃·매치 시작 시 모두 OFF":"Only works when the admin turns it on · All OFF on logout or match start","아군을 지원 중...":"Supporting allies...","전적표":"Scoreboard","보스 체력":"Boss HP","사격":"Fire","조준":"Aim","점프":"Jump","대시":"Dash","슬라이드":"Slide","훈련장 · 점수":"Training · Score","Tab 길게 누르거나 버튼으로 열고 닫습니다":"Hold Tab or use the button to open / close","무한 탄약":"Infinite Ammo","훈련 결과":"Training Results","로비로":"To Lobby","재대결":"Rematch","다시 도전":"Try Again","최고 기록":"Best Record","명중률":"Accuracy","명중":"Hits","발사":"Shots","점수":"Score","획득 열쇠":"Keys Earned","처치":"Kills","사망":"Deaths","피해량":"Damage","라운드 승리":"Round Won","라운드 패배":"Round Lost","메가 보스 격파! · 열쇠 보상 획득":"Mega Boss defeated! · Key reward earned","메가 보스에게 패배...":"Defeated by the Mega Boss...","승리!":"Victory!","패배":"Defeat","더블 킬":"Double Kill","트리플 킬":"Triple Kill","쿼드라 킬":"Quadra Kill","언스토퍼블!":"Unstoppable!","☢️ 초토화":"☢️ Annihilator","퀘스트 보상 수령! +":"Quest reward claimed! +","👑 최고관리자":"👑 Owner Admin","🛡️ 부관리자":"🛡️ Sub-Admin","📊 통계·공지":"📊 Stats · Notice","👥 유저 관리":"👥 Players","🛡️ 치트·무기":"🛡️ Cheats · Weapons","🙂 내 프로필":"🙂 My Profile","🚪 관리자 로그아웃":"🚪 Admin Logout","통계 불러오는 중...":"Loading stats...","총 유저":"Total Users","24시간 활성":"Active 24h","차단":"Banned","최고 RP":"Top RP","총 판수":"Total Matches","총 킬":"Total Kills","평균 RP":"Avg RP","👑 최고 RP 플레이어":"👑 Top RP Player","💠 총 리바":"💠 Total Riva","🔑 총 열쇠":"🔑 Total Keys","총 승리":"Total Wins","전체 공지 문구":"Global Notice Text","로비 상단에 공지 배너 표시":"Show notice banner at top of lobby","공지 스타일":"Notice Style","일반 파랑":"Normal Blue","이벤트 노랑":"Event Yellow","주의 주황":"Caution Orange","긴급 빨강":"Urgent Red","🚨 긴급 팝업 배너 (새 공지 1회 크게 표시)":"🚨 Urgent popup banner (show a new notice big once)","공지 미리보기":"Notice Preview","상점 가격 배율":"Shop Price Multiplier","1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)":"1.00 = normal · 0.80 = 20% off (0.10 ~ 5.00)","🛡️ 부관리자는":"🛡️ Sub-admins can only change","공지 문구 · 배너 표시":"notice text · banner toggle","상점 배율 · 공지 스타일 · 팝업 · 열쇠/리바 지급 · RP 수정 · 초기화/삭제 · 부관리자 임명은 최고관리자 전용입니다.":"Shop multiplier · notice style · popup · key/riva grants · RP edit · reset/delete · sub-admin appointment are owner-admin only.","💾 설정 저장":"💾 Save Settings","🔄 통계 · 유저 새로고침":"🔄 Refresh Stats & Players","닉네임 검색":"Search nickname","검색 결과가 없습니다.":"No search results.","아직 등록된 플레이어가 없습니다.":"No players registered yet.","검색 결과":"search results","🔄 플레이어 새로고침":"🔄 Refresh Players","🚫 차단됨":"🚫 Banned","승":"W","패":"L","💾 저장":"💾 Save","✏️ 수정":"✏️ Edit","↺ 초기화":"↺ Reset","✅ 차단해제":"✅ Unban","🚫 차단":"🚫 Ban","🗑️ 삭제":"🗑️ Delete","🛡️ 부관리자 해제":"🛡️ Remove Sub-Admin","🛡️ 부관리자 임명":"🛡️ Appoint Sub-Admin","✏️ 닉네임 수정":"✏️ Edit Nickname","⚡ 전투 치트는":"⚡ Combat cheats are","기본 전부 OFF":"all OFF by default","· 새로고침하거나 로그아웃하면 자동으로 모두 꺼집니다. (내가 원할 때만 ON)":" · all turn off on refresh or logout. (ON only when I choose)","무적 (God Mode)":"God Mode","적의 공격에 피해 0":"Take 0 damage from enemy attacks","한방킬 (One-Shot)":"One-Shot","내가 쏜 공격은 한 방에 처치":"Your shots kill in one hit","무한탄창 (Infinite Ammo)":"Infinite Ammo","재장전 없이 무한 탄약":"Unlimited ammo with no reload","노쿨 (No Cooldown)":"No Cooldown","사격 · 재장전 · 대시 쿨다운 0":"Shoot · reload · dash cooldown 0","🏃 이동속도 배율":"🏃 Move Speed Multiplier","🦘 점프력 배율":"🦘 Jump Power Multiplier","🔓 내 전체 무기 즉시 해금 (48종)":"🔓 Unlock All My Weapons Now (48)","🔑 나에게 열쇠 +100":"🔑 Give Me +100 Keys","💠 나에게 리바 +1000":"💠 Give Me +1000 Riva","내가 플레이어로 등록되어 있으면 서버 기록에도 반영되고, 아니면 이 기기 잔액에만 적용됩니다.":"If you are registered as a player, it also updates the server record; otherwise it applies only to this device's balance.","최고관리자 콘솔":"Owner Admin Console","부관리자 콘솔":"Sub-Admin Console","관리자 세션 만료 · 자동 로그아웃":"Admin session expired · Auto logout","관리자 비밀번호를 입력해 주세요":"Please enter the admin password","관리자 비밀번호가 올바르지 않습니다":"Incorrect admin password","설정이 저장되었습니다 · 공지/배율이 즉시 반영되었습니다":"Settings saved · Notice/multiplier applied immediately","설정이 저장되었습니다":"Settings saved","설정 저장에 실패했습니다":"Failed to save settings","관리자 세션이 만료되었습니다 · 다시 로그인해 주세요":"Admin session expired · Please log in again","관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다":"Admin logged out · Auto-login removed from this device","플레이어 목록을 불러오지 못했습니다":"Failed to load player list","플레이어 로그인":"Player Login","새 계정 가입":"Sign Up","관리자":"Admin","아이디":"Username","비밀번호":"Password","로그인":"Log In","가입하고 바로 로그인":"Sign Up & Log In","비밀번호 확인":"Confirm Password","닉네임 (선택)":"Nickname (optional)","아이디와 비밀번호를 입력해 주세요":"Please enter username and password","아이디 또는 비밀번호가 올바르지 않습니다.":"Incorrect username or password.","비밀번호는 4~64자로 입력해 주세요":"Password must be 4–64 characters","비밀번호가 서로 일치하지 않습니다":"Passwords do not match","아이디는 한글·영문·숫자·밑줄 2~20자로 입력해 주세요":"Username must be 2–20 letters, digits, or underscores","로그인 중...":"Logging in...","가입 중...":"Signing up...","처리 중...":"Processing...","확인 중...":"Checking...","로그인에 실패했습니다":"Login failed","회원가입에 실패했습니다":"Sign-up failed","관리자 로그인에 실패했습니다":"Admin login failed","다른 계정으로 전환":"Switch Account","비밀번호 보기":"Show password","비밀번호 숨기기":"Hide password","👑 관리자 콘솔 열기":"👑 Open Admin Console","🎁 열쇠 5 · 기본 무기 6종 (리바는 관리자 지급 전용)":"🎁 5 Keys · 6 starter weapons (Riva is admin-granted only)","세션":"Session","⚡ 빠른 매칭":"⚡ Quick Match","⚡ 빠른 매칭 시작":"⚡ Start Quick Match","상대를 찾는 중...":"Searching for an opponent...","아직 대기 중인 플레이어가 없어요. 잠시만 기다려 주세요 — 상대가 들어오면 자동으로 매칭됩니다.":"No one is waiting yet. Hold on — you will be matched automatically as soon as someone joins.","✕ 매칭 취소":"✕ Cancel Matchmaking","매칭 취소":"Cancel Matchmaking","기다리는 동안 AI 라이벌과 먼저 1대1 연습해 볼까요?":"Want to warm up with a 1v1 practice vs an AI rival while you wait?","🤖 AI와 먼저 연습하기":"🤖 Practice vs AI First","대기 중에도 다른 탭에서 방 코드 대결로 친구를 직접 초대할 수 있어요.":"While waiting, you can also invite a friend directly with a Room Code in the other tab.","지금 접속해 있는 다른 플레이어와 실시간 1대1로 바로 겨뤄요! 두 명이 모이면 방 코드 없이 자동으로 3D 아레나가 열립니다.":"Play a live 1v1 against another player who is online right now! When two players are ready, a 3D arena opens automatically — no room code needed.","🎮 방 만들기":"🎮 Create Room","방 만들기":"Create Room","맵":"Map","2명":"2 players","4명":"4 players","6명":"6 players","명":" players","친구와 같은 방에 들어가 실시간 3D 배틀! BLUE vs RED · 5선승 · 승리 시 +1 🔑":"Join a friend in the same room for a live 3D battle! BLUE vs RED · First to 5 · +1 🔑 on a win","방을 만들면 6자리 코드가 생깁니다. 친구가 그 코드를 입력하면 같은 방으로 들어와 BLUE / RED 팀 자리를 고릅니다.":"Creating a room gives you a 6-character code. A friend who enters it joins the same room and picks a BLUE / RED team slot.","🔑 코드로 입장":"🔑 Join by Code","6자리 방 코드":"6-digit room code","입장":"Join","방 코드를 입력하면 바로 입장해서 실시간 3D 대전이 열립니다.":"Enter the room code to join right away and start a live 3D battle.","📋 코드 복사":"📋 Copy Code","빈 자리":"Empty slot","빠른 매칭 성공! 곧 경기가 자동으로 시작됩니다...":"Quick match found! The match starts automatically in a moment...","▶ 경기 시작":"▶ Start Match","🤖 빈 자리 AI 채워서 시작":"🤖 Fill Empty Slots with AI and Start","호스트가 경기를 시작하면 자동으로 입장됩니다":"The match starts automatically when the host begins","같은 팀은 협동, 상대 팀은 적!":"Teammates cooperate, the other team is the enemy!","🔄 팀 바꾸기":"🔄 Switch Team","나가기":"Leave","내 이름을 탭하거나 팀 바꾸기 버튼으로 BLUE/RED 자리를 옮길 수 있어요. 두 팀에 각각 최소 1명이 있어야 경기를 시작할 수 있습니다.":"Tap your name or the Switch Team button to move between BLUE/RED slots. Each team needs at least 1 player to start.","그 팀 자리가 꽉 찼습니다":"That team is full","🔵 BLUE 팀으로 이동!":"🔵 Moved to BLUE team!","🔴 RED 팀으로 이동!":"🔴 Moved to RED team!","방 코드는 6자리입니다":"Room code is 6 characters","방을 찾을 수 없습니다":"Room not found","방을 찾을 수 없습니다 · 코드를 확인해 주세요":"Room not found · Please check the code","방이 꽉 찼습니다":"Room is full","양 팀에 각각 최소 1명의 플레이어가 필요합니다":"Each team needs at least 1 player","빈 자리가 있습니다 · 빈 자리를 AI로 채우거나 인원을 맞춰 주세요":"There are empty slots · Fill them with AI or wait for players","상대방이 나갔습니다":"Opponent left","실시간 PvP를 하려면 닉네임이 필요합니다. 닉네임을 정하면 전 세계 랭킹에도 기록이 올라가요!":"Set a nickname to play live PvP. Your record will also be posted to the global ranking!","실시간 온라인 PvP":"Live Online PvP","1대1 실시간 PvP":"1v1 Live PvP","2대2 실시간 PvP":"2v2 Live PvP","3대3 실시간 PvP":"3v3 Live PvP","크로스로드":"Crossroads","대형 · 사통팔달 교차로":"Large · Four-Way Crossroads","교차로":"Crossroads","아레나보다 약 1.7배 넓은 80m 교차로. 중앙 4기둥 아치 타워와 네 모퉁이 고지대가 사선 거리를 만든다.":"An 80 m crossroads about 1.7× wider than Arena. A central four-pillar arch tower and four corner high grounds create long sightlines.","실시간 3D 1대1 · 2대2 · 3대3":"Live 3D 1v1 · 2v2 · 3v3","실시간 채팅":"Live Chat","채팅":"Chat","전체 채팅":"Global Chat","방 채팅":"Room Chat","연결 중...":"Connecting...","🟢 연결됨":"🟢 Connected","🟡 연결 중...":"🟡 Connecting...","연결됨":"Connected","전송":"Send","메시지 입력":"Type a message","메시지 입력 (욕설은 xxxxx 처리)":"Type a message (profanity → xxxxx)","전체 채팅 메시지 입력 (욕설은 xxxxx 처리)":"Global chat message (profanity → xxxxx)","방 채팅 메시지 입력 (욕설은 xxxxx 처리)":"Room chat message (profanity → xxxxx)","최대 120자 · 욕설은 자동으로 xxxxx 처리됩니다":"Max 120 chars · Profanity is automatically replaced with xxxxx","아직 전체 채팅이 없습니다 · 첫 메시지를 남겨 보세요!":"No global chat yet · Be the first to say hi!","아직 방 채팅이 없습니다 · 인사해 보세요!":"No room chat yet · Say hello!","지금은 참가 중인 방이 없습니다":"You are not in a room right now","너무 빨리 보내고 있어요 · 잠시 후 다시":"Sending too fast · Try again in a moment","🗑️ 메시지 삭제됨":"🗑️ Message deleted","탭하여 이 메시지 삭제":"Tap to delete this message","🗳️ 맵 투표":"🗳️ Map Vote","다음 판 맵을 고르세요":"Pick the next map","맵을 눌러 투표하세요 · 표 수만큼 % 확률로 추첨!":"Tap a map to vote · Drawn by % chance!","투표 완료":"Voted","다른 맵을 누르면 변경":"Tap another map to change","당첨":"Winner","확률로 뽑힘!":"% chance drawn!","표":"votes","개 맵":"maps","방 맵 선택":"Select room map","맵 선택 · 21 ARENAS":"Select Map · 21 ARENAS","팀 인원에 맞는 맵만 고를 수 있어요":"Only maps for your party size are shown","전용":"only","곳 중 선택":" to pick from","변경 ▸":"Change ▸","이 인원에게는 열린 맵이 아닙니다":"This map is not open for this party size","🔫 무기 바꾸기":"🔫 Change Weapons","🔫 무기 바꾸기 · 다음 라운드":"🔫 Change Weapons · Next Round","🔫 무기 바꾸기 (다음 라운드)":"🔫 Change Weapons (Next Round)","무기 적용!":"Apply Weapons!","🔫 무기 교체 완료 · 다음 라운드 적용!":"🔫 Loadout updated · Applied next round!","맵 밖으로 나가서 사망!":"Died outside the map!","🗺️ 맵 선택":"🗺️ Select Map","🔓 내 전체 무기 즉시 해금 (57종: 기본 48 + OP 9)":"🔓 Unlock All My Weapons Now (57: 48 + OP 9)","👑 OP 무기 9종은 최고관리자 세션에서 항상 자동 해금 · 일반 48종은 이 기기에 즉시 저장됩니다.":"👑 The 9 OP weapons are always unlocked in an owner session · 48 standard weapons are saved on this device immediately.","🔓 전체 무기 해금":"🔓 Unlock All Weapons","🔓 전체 무기 해금 — 내 계정은 이 기기에서 57종(일반 48 + 👑 OP 9) 즉시 해금, 다른 플레이어는 무기 해금이 기기 저장이라 전체 무기 값만큼 열쇠(🔑)로 대신 지급됩니다.":"🔓 Unlock All Weapons — your own account unlocks 57 weapons instantly on this device (48 + 👑 OP 9); other players get the full catalog key value in Keys (🔑) since unlocks are stored per device.","최고관리자만 전체 무기를 해금해 줄 수 있습니다":"Only the owner can unlock all weapons for players","🔥 실시간 PvP · 맵 투표 · 57종 무기":"🔥 Live PvP · Map Vote · 57 Weapons","아레나 선택":"Arena Select","💬 실시간 채팅":"💬 Live Chat","🌐 전체 채팅":"🌐 Global Chat","🏠 방 채팅":"🏠 Room Chat","최대 120자":"Max 120 chars","욕설은 자동으로 xxxxx 처리됩니다":"Profanity is auto-masked as xxxxx","맵을 눌러 투표하세요":"Tap a map to vote","표 수만큼 % 확률로 추첨!":"Drawn by % chance equal to votes!","표 수만큼":"votes"},"ja":{"게스트":"ゲスト","로그아웃":"ログアウト","계정":"アカウント","설정":"設定","닉네임":"ニックネーム","닉네임 미설정":"ニックネーム未設定","닉네임 설정":"ニックネーム設定","닉네임을 입력하세요":"ニックネームを入力","닉네임 저장 · 랭킹 참여":"ニックネーム保存 · ランキング参加","1~16자 · 전 세계 랭킹에 표시":"1〜16文字 · 世界ランキングに表示","계속 플레이":"プレイを続ける","로그인 · 회원가입":"ログイン · 新規登録","관리자 로그인":"管理者ログイン","최고관리자 비밀번호":"最高管理者パスワード","관리자 비밀번호":"管理者パスワード","👑 로그인 · 이 기기에 자동 저장":"👑 ログイン · この端末に自動保存","로그인하면 이 기기에 30일 동안 유지되며, 새로고침해도":"この端末に30日間保持され、更新しても","로그아웃 버튼을 누르기 전까지 자동 로그인":"ログアウトボタンを押すまで自動ログイン","됩니다.":"されます。","전투 치트 · 배율은 항상":"戦闘チート・倍率は常に","기본 OFF":"既定OFF","로 시작합니다.":"で開始します。","← 돌아가기":"← 戻る","👑 관리자 설정":"👑 管理者設定","온라인 프로필":"オンラインプロフィール","🟢 Supabase 온라인 서버 연결됨":"🟢 Supabaseオンラインサーバー接続済み","전 세계 랭킹 · 자동 동기화":"世界ランキング · 自動同期","💾 이 기기에 자동 저장됨 · 아이디 · 닉네임이 이 브라우저에 계속 유지됩니다":"💾 この端末に自動保存 · ID・ニックネームはこのブラウザに保存されます","순위 집계 전 · RP 0":"順位集計前 · RP 0","순위 집계 전":"順位集計前","💠 리바":"💠 リヴァ","리바(💠)":"リヴァ(💠)","리바":"リヴァ","열쇠":"キー","열쇠(🔑)":"キー(🔑)","열쇠(🔑)만":"キー(🔑)のみ","열쇠(🔑)만 지급":"キー(🔑)のみ付与","보유 리바 💠 · 열쇠 🔑":"所持リヴァ 💠 · キー 🔑","플레이":"プレイ","무기고":"武器庫","퀘스트":"クエスト","온라인":"オンライン","무기":"武器","스킨":"スキン","아바타":"アバター","랭크":"ランク","완료":"完了","확인":"確認","취소":"キャンセル","닫기":"閉じる","열기":"開ける","열쇠 +2":"キー +2","열쇠 +3":"キー +3","열쇠 +4":"キー +4","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 48종 무기로 20개 아레나를 지배하라!":"1対1デュエルから3対3チーム戦、個人戦FFA、メガボス戦まで — 48種の武器で20のアリーナを制覇せよ！","클래식 차콜":"クラシックチャコール","장착 무기":"装備武器","브론즈":"ブロンズ","실버":"シルバー","골드":"ゴールド","플래티넘":"プラチナ","다이아":"ダイヤ","마스터":"マスター","챔피언":"チャンピオン","만렙":"カンスト","만렙 MAX":"カンスト MAX","다음 티어":"次のティア","RP 남음":"RP 残り","최고 티어 달성 · CHAMPION":"最高ティア達成 · CHAMPION","관리자 모드 · 최고 티어 달성 · ∞":"管理者モード · 最高ティア達成 · ∞","모드 선택":"モード選択","팀 인원":"チーム人数","맵 선택":"マップ選択","AI 난이도":"AI難易度","AI":"AI","쉬움":"かんたん","보통":"ふつう","어려움":"むずかしい","프로":"プロ","전투 시작":"バトル開始","훈련 시작":"トレーニング開始","무기 로드아웃":"武器ロードアウト","4-SLOT · 무기고에서 교체":"4-SLOT · 武器庫で変更","커리어":"キャリア","총 처치":"総キル","헤드샷":"ヘッドショット","최다 연승":"最多連勝","훈련장 전용 맵":"トレーニング専用マップ","60초 · 무한 탄약 · 정지/이동 표적":"60秒 · 無限弾薬 · 静止/移動標的","사격 훈련장":"射撃訓練場","60초 에임 트레이닝":"60秒エイムトレーニング","사격 훈련장 · 60초 에임 트레이닝":"射撃訓練場 · 60秒エイムトレーニング","1대1 듀얼":"1対1 デュエル","AI 라이벌과 5선승 승부":"AIライバルと5本先取の勝負","팀전":"チーム戦","3대3 팀전":"3対3 チーム戦","아군":"味方","개인전 FFA":"個人戦 FFA","나 vs AI 5명 각자전":"自分 vs AI 5人 · 各々の戦い","마지막 생존자 승리":"最後の生存者が勝利","5선승":"5本先取","메가 보스전":"メガボス戦","거대 보스 1기와 1대1":"巨大ボス1体と1対1","연사·돌진 패턴":"連射・突進パターン","격파 시 열쇠":"撃破でキー","탑뷰 아레나":"トップビューアリーナ","조감 시점 아레나 슈터":"俯瞰視点アリーナシューター","훈련장":"トレーニング","👑 1대10 무쌍":"👑 1対10 無双","1대1 또는 3대3 1승":"1対1または3対3で1勝","1대1":"1対1","2대2":"2対2","3대3":"3対3","4대4":"4対4","5대5":"5対5","1대1 · 3대3":"1対1 · 3対3","저격":"狙撃","아레나":"アリーナ","우주선":"宇宙船","창고":"倉庫","도심 옥상":"都会の屋上","사막 유적":"砂漠の遺跡","설원 기지":"雪原基地","용암 캐니언":"溶岩キャニオン","놀이터":"遊び場","중세 성곽":"中世の城塞","지하철역":"地下鉄駅","항구":"港","스타디움":"スタジアム","도서관":"図書館","공장":"工場","고대 신전":"古代神殿","오락실":"ゲームセンター","협곡":"峡谷","쇼핑몰":"ショッピングモール","도장":"道場","궤도 정거장":"軌道ステーション","옥상":"屋上","사막":"砂漠","설원":"雪原","용암":"溶岩","성곽":"城塞","지하철":"地下鉄","구장":"球場","신전":"神殿","궤도":"軌道","대칭형 · 중앙 고지":"対称型 · 中央高台","근접전 · 에너지 코어":"近接戦 · エネルギーコア","장거리 · 엄폐물":"遠距離 · 遮蔽物","황금빛 노을 · 스카이라인":"黄金の夕焼け · スカイライン","사막 · 중앙 아치":"砂漠 · 中央アーチ","설원 · 레이더 고지":"雪原 · レーダー高地","용암 · 중앙 다리":"溶岩 · 中央の橋","미끄럼틀 · 개방형":"すべり台 · 開放型","성채 · 중앙 다리":"城塞 · 中央の橋","대합실 · 중앙 승강장":"コンコース · 中央ホーム","컨테이너 · 크레인":"コンテナ · クレーン","잔디 구장 · 골대":"芝生スタジアム · ゴール","서가 · 중앙 아트리움":"書架 · 中央アトリウム","컨베이어 · 캣워크":"コンベア · キャットウォーク","계단 피라미드 · 연못":"階段ピラミッド · 池","네온 홀 · 상품 무대":"ネオンホール · 景品ステージ","메사 고지 · 장거리 사선":"メサ高地 · 長距離射線","2층 발코니 · 에스컬레이터":"2階バルコニー · エスカレーター","다다미 · 낮은 엄폐물":"畳 · 低い遮蔽物","반응로 · 관측 데크":"リアクター · 展望デッキ","돌격소총":"アサルトライフル","스나이퍼":"スナイパー","샷건":"ショットガン","카타나":"カタナ","나이프":"ナイフ","수류탄":"手榴弾","기관단총":"サブマシンガン","리볼버":"リボルバー","미니건":"ミニガン","활":"弓","로켓 런처":"ロケットランチャー","레일건":"レールガン","권총":"ピストル","3점사 소총":"3点バースト銃","데저트 이글":"デザートイーグル","석궁":"クロスボウ","신호탄":"フレア","빙결총":"冷凍銃","해머":"ハンマー","플라즈마 라이플":"プラズマライフル","쌍권총":"二丁拳銃","더블배럴 샷건":"二連ショットガン","자동 샷건":"自動ショットガン","기관총":"軽機関銃","반자동 스나이퍼":"セミオートスナイパー","도끼":"斧","화염방사기":"火炎放射器","레이저빔":"レーザービーム","소음기 권총":"消音ピストル","전술 소총":"タクティカル銃","AK 라이플":"AKライフル","펌프 샷건":"ポンプショットガン","소드오프":"ソードオフ","레일 피스톨":"レールピストル","아이스 스태프":"アイススタッフ","플라즈마 캐논":"プラズマキャノン","수리검":"手裏剣","야구 방망이":"野球バット","카빈":"カービン","스카우트 라이플":"スカウトライフル","벡터 SMG":"ベクターSMG","스트라이커 샷건":"ストライカーショットガン","헌팅 라이플":"ハンティングライフル","마체테":"マチェーテ","테슬라 코일":"テスラコイル","유탄 발사기":"グレネードランチャー","번개 레일건":"雷電レールガン","메가 폭발 런처":"メガバーストランチャー","골든 미니건":"ゴールデンミニガン","광선검":"光線剣","블랙홀 수류탄":"ブラックホール手榴弾","플라즈마 권총":"プラズマピストル","초토화":"殲滅者","궤도 레이저":"軌道レーザー","별빛 블래스터":"スターインブラスター","전체":"全て","돌격":"アサルト","기관":"機関","근접":"近接","특수":"特殊","👑 전용":"👑 専用","주무기":"メイン武器","보조무기":"サブ武器","근접무기":"近接武器","유틸리티":"ユーティリティ","일반":"ノーマル","희귀":"レア","영웅":"エピック","전설":"レジェンド","클래식":"クラシック","네온 시안":"ネオンシアン","크림슨 퓨리":"クリムゾンフューリー","골드 크라운":"ゴールドクラウン","사이버 퍼플":"サイバーパープル","아이스 크리스탈":"アイスクリスタル","선셋 오렌지":"サンセットオレンジ","에메랄드 베놈":"エメラルドヴェノム","미드나잇 스텔스":"ミッドナイトステルス","레인보우 프리즘":"レインボープリズム","제식 기본 도색":"制式基本塗装","일렉트릭 시안 발광":"エレクトリックシアン発光","핏빛 크림슨 에디션":"血のクリムゾンエディション","챔피언 전용 골드":"チャンピオン専用ゴールド","네온 퍼플 홀로그램":"ネオンパープルホログラム","빙결 결정 코팅":"氷結結晶コート","노을빛 오렌지 그라데이션":"夕焼けオレンジグラデーション","독성 에메랄드 발광":"毒性エメラルド発光","심야 전술 블랙아웃":"深夜戦術ブラックアウト","무지갯빛 프리즘 코팅":"虹色プリズムコート","원샷 헤드샷":"ワンショットヘッドショット","4.4배 스코프":"4.4倍スコープ","헤어 / 모자":"髪・帽子","복장":"衣装","표정 / 바이저":"表情・バイザー","기본":"基本","캡 모자":"キャップ","비니":"ニット帽","헤드셋":"ヘッドセット","고글":"ゴーグル","시안 테크":"シアンテック","크림슨 스트리트":"クリムゾンストリート","화이트 클린":"ホワイトクリーン","골드 엘리트":"ゴールドエリート","미드나잇 퍼플":"ミッドナイトパープル","미소":"笑顔","진지":"真剣","쿨 선글라스":"クールサングラス","사이버 바이저":"サイバーバイザー","네온 글로우":"ネオングロー","스킨 상자":"スキン箱","열쇠 상자":"キー箱","확률":"確率","희귀 스킨":"レアスキン","영웅 스킨":"エピックスキン","전설 스킨":"レジェンドスキン","무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급이 들어 있습니다.":"武器スキン1種確定！レア・エピック・レジェンド級が入っています。","무기 스킨 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)":"武器スキンまたはボーナスキーが一度に！(リヴァは出ません)","열쇠(🔑)로 새로운 무기를 해금하고, 리바(💠 · 관리자 지급 전용)로 무기 스킨과 아바타를 바꿔 보세요. 스킨은 3D 무기 모델과 탄환·칼날 이펙트에 적용됩니다.":"キー(🔑)で新しい武器を解放し、リヴァ(💠 · 管理者付与専用)で武器スキンとアバターを変更しましょう。スキンは3D武器モデルと弾丸・刃のエフェクトに適用されます。","스킨과 아바타 아이템은 리바(💠 · 관리자 지급 전용)로 해금됩니다 · 무기는 퀘스트(+1🔑)와 승리(+1🔑)로 모은 열쇠로 해금 · 상자에서 희귀~전설 스킨을 언박싱!":"スキンとアバターはリヴァ(💠 · 管理者付与専用)で解放 · 武器はクエスト(+1🔑)と勝利(+1🔑)で集めたキーで解放 · 箱からレア〜レジェンドのスキンを開封！","무기 · 스킨":"武器・スキン","상자":"箱","내 4칸 로드아웃":"自分の4枠ロードアウト","4칸 로드아웃":"4枠ロードアウト","4-SLOT LOADOUT · 슬롯을 탭하면 필터":"4-SLOT LOADOUT · スロットをタップで絞り込み","슬롯을 탭하면 필터":"スロットをタップで絞り込み","필터":"フィルター","필터 중":"絞り込み中","다시 탭하면 해제":"もう一度タップで解除","장착 중":"装備中","장착":"装備","장착됨":"装備中","해금":"解放","공격력":"攻撃力","탄창":"弾倉","연사":"連射","데미지":"ダメージ","사거리":"射程","범위":"範囲","줌":"ズーム","초고속":"超高速","빠름":"速い","강한 한 방":"強力な一撃","보유 열쇠 5개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요":"所持キー 5個 · 勝利・クエスト・訓練場15点でキーを集めよう","일일 퀘스트":"デイリークエスト","도전 퀘스트":"チャレンジクエスト","1회 한정":"1回限定","오늘 완료":"今日の達成","받을 수 있는 보상":"受取可能な報酬","적 5명 처치":"敵を5体撃破","헤드샷 3회":"ヘッドショット3回","칼찌(뒤치기) 1회":"背後からの一撃1回","점프패드 5회 사용":"ジャンプパッド5回使用","무기 3종 이상 사용하기":"武器を3種類以上使用","사격 훈련장 15점 달성":"射撃訓練場で15点達成","서로 다른 맵 4곳 플레이":"異なるマップ4か所でプレイ","적 25명 처치":"敵を25体撃破","스킨 또는 아바타 1개 구매":"スキンまたはアバターを1個購入","보상 받기":"報酬を受け取る","완료!":"完了！","일일 퀘스트는 매일 자정에 새로 열리고, 도전 퀘스트는 한 번만 달성하는 큰 목표입니다. 보상은":"デイリークエストは毎日0時に更新、チャレンジクエストは一度きりの大きな目標です。報酬は","만 지급됩니다 — 일일":"のみ付与 — デイリー","· 도전":"· チャレンジ","로 무기를 해금하세요!":"で武器を解放しよう！","일일 퀘스트는 매일 자정(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!":"デイリークエストは毎日0時(韓国時間)にリセット · キーはクエスト・勝利・訓練場15点で獲得！","조준 감도":"エイム感度","마우스 · 터치 드래그 민감도":"マウス・タッチドラッグの感度","사운드":"サウンド","효과음 켜기 / 끄기":"効果音オン / オフ","PC 수동 조준":"PC手動エイム","키보드 · 마우스에서는 오토 조준과 자동 사격이 꺼집니다":"キーボード・マウスではオートエイムと自動射撃がオフになります","PC 수동 조준 · 오토 OFF":"PC手動エイム · オートOFF","자동 사격":"自動射撃","조준선에 적이 들어오면 자동으로 사격":"照準線に敵が入ると自動で射撃","내 계정":"マイアカウント","현재 상태 ·":"現在の状態 ·","이동 ·":"移動 ·","마우스":"マウス","조준(오토 OFF) ·":"エイム(オートOFF) ·","좌클릭":"左クリック","사격 ·":"射撃 ·","우클릭":"右クリック","점프 ·":"ジャンプ ·","대시 ·":"ダッシュ ·","슬라이드 ·":"スライド ·","재장전 ·":"リロード ·","Q/E · 휠":"Q/E · ホイール","4칸 순환 ·":"4枠切替 ·","로드아웃 무기":"ロードアウト武器","WASD 이동 · 마우스 조준 · 좌클릭 사격 · 우클릭 ADS · Space 점프 · Shift 대시 · C 슬라이드 · R 재장전 · Tab 전적표 · T 댄스 · 1~4 또는 Q/E · 휠로 로드아웃 무기 교체":"WASD 移動 · マウス エイム · 左クリック 射撃 · 右クリック ADS · Space ジャンプ · Shift ダッシュ · C スライド · R リロード · Tab 戦績表 · T ダンス · 1〜4 または Q/E · ホイールでロードアウト武器切替","일시정지":"一時停止","계속하기":"続ける","기권 · 로비로":"降参 · ロビーへ","기권 · 포기":"降参 · 放棄","훈련 종료":"トレーニング終了","온라인 방 대결":"オンライン部屋対戦","온라인 도전장":"オンライン挑戦状","판마다 고르기":"毎試合ごとに選択","출격 전 4칸 무기 선택":"出撃前に4枠の武器を選択","출격하기!":"出撃！","출격 로드아웃 선택":"出撃ロードアウト選択","무기 슬롯":"武器スロット","매치 로드아웃":"マッチロードアウト","함께 겨루는 실시간 랭킹":"一緒に競うリアルタイムランキング","전체 랭킹 · 1대1 도전장 · 방 코드 실시간 점수 대결. 주소만 공유하면 친구도 같은 서버에서 함께 겨룹니다. 보상은":"全体ランキング · 1対1挑戦状 · ルームコードでリアルタイム対戦。URLを共有すれば友達も同じサーバーで一緒に競えます。報酬は","지급됩니다 —":"付与 —","는 관리자 지급 전용입니다.":"は管理者付与専用です。","내 순위":"マイ順位","온라인 승리":"オンライン勝利","🏆 닉네임만 정하면 전 세계 랭킹에 바로 올라가요":"🏆 ニックネームを決めればすぐ世界ランキングに","가입·로그인 없이 바로 플레이! 닉네임을 정하면 매 경기 기록(RP · 승리 · 킬)이 온라인 랭킹에 자동 저장됩니다.":"登録・ログインなしですぐプレイ！ニックネームを決めると毎試合の記録(RP・勝利・キル)がオンラインランキングに自動保存されます。","🏆 랭킹":"🏆 ランキング","⚔️ 1대1 도전장":"⚔️ 1対1 挑戦状","🎮 방 코드 대결":"🎮 ルームコード対戦","1대1 도전장":"1対1 挑戦状","방 코드 대결":"ルームコード対戦","온라인 랭킹판":"オンラインランキング","RP 랭킹":"RPランキング","승리":"勝利","킬":"キル","도전 승리":"挑戦勝利","로그인하면 내 순위가 여기에 표시됩니다":"ログインするとここに順位が表示されます","아직 랭킹에 없어요":"まだランキングにいません","한 판만 플레이하면 기록이 올라갑니다":"1試合プレイすると記録が載ります","아직 참가한 플레이어가 없습니다.":"まだ参加しているプレイヤーがいません。","첫 번째 주인공이 되어 보세요!":"最初の主役になってみましょう！","불러오는 중...":"読み込み中...","🔄 새로고침":"🔄 更新","온라인 랭킹":"オンラインランキング","온라인 연결됨":"オンライン接続済み","실시간 전 세계 랭킹":"リアルタイム世界ランキング","닉네임만 정하면 자동 동기화":"ニックネームだけで自動同期","— 같은 맵·규칙으로 기록 대결":"— 同じマップ・ルールで記録対決","비동기 도전장은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"非同期の挑戦状は次のアップデートで解放されます。今は🌐世界ランキングがリアルタイムで動作中です。","지금은 🏆 랭킹 탭에서 전 세계 순위를 확인하고, 닉네임을 정하면 매 경기 기록이 자동으로 올라갑니다.":"今は🏆ランキングタブで世界の順位を確認でき、ニックネームを決めると毎試合の記録が自動で載ります。","— 친구와 실시간 점수 경쟁":"— 友達とリアルタイム得点勝負","방 코드 실시간 대결은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"ルームコードのリアルタイム対戦は次のアップデートで解放されます。今は🌐世界ランキングがリアルタイムで動作中です。","나":"自分","계정 로그인":"アカウントログイン","🟢 서버 연결됨":"🟢 サーバー接続済み","🌐 Supabase 온라인 연결됨":"🌐 Supabaseオンライン接続済み","나 vs AI 5명":"自分 vs AI 5人","선착 5킬/5선승":"先取5キル/5本先取","1대1 레이드":"1対1 レイド","보상은 열쇠(🔑)만 지급":"報酬はキー(🔑)のみ付与","가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.":"登録・ログインなしですぐプレイできます。ニックネームを決めると毎試合の記録(RP・勝利・キル)がこのブラウザのプレイヤーIDで世界ランキングに自動保存されます。","플레이어":"プレイヤー","선수":"プレイヤー","불러오는 중":"読み込み中","댄스":"ダンス","댄스 (T)":"ダンス (T)","관전 중":"観戦中","다음 아군":"次の味方","다음 아군 보기":"次の味方を表示","재장전":"リロード","🕺 티배깅!":"🕺 ティーバッグ！","∞ 무한 탄약":"∞ 無限弾薬","👑 관리자 치트":"👑 管理者チート","모두 OFF":"すべてOFF","🛡️ 무적":"🛡️ 無敵","💥 원샷 원킬":"💥 一撃必殺","♾️ 무한탄약":"♾️ 無限弾薬","⚡ 이동속도":"⚡ 移動速度","🦘 점프력":"🦘 ジャンプ力","적 전원 처치":"敵全員撃破","HP 150 회복":"HP 150回復","관리자가 직접 켤 때만 작동 · 로그아웃·매치 시작 시 모두 OFF":"管理者が自らONにした時のみ作動 · ログアウト・試合開始時にすべてOFF","아군을 지원 중...":"味方を支援中...","전적표":"戦績表","보스 체력":"ボスの体力","사격":"射撃","조준":"エイム","점프":"ジャンプ","대시":"ダッシュ","슬라이드":"スライド","훈련장 · 점수":"トレーニング · スコア","Tab 길게 누르거나 버튼으로 열고 닫습니다":"Tabを長押しするかボタンで開閉します","무한 탄약":"無限弾薬","훈련 결과":"トレーニング結果","로비로":"ロビーへ","재대결":"再戦","다시 도전":"もう一度挑戦","최고 기록":"最高記録","명중률":"命中率","명중":"命中","발사":"発射","점수":"スコア","획득 열쇠":"獲得キー","처치":"撃破","사망":"死亡","피해량":"ダメージ量","라운드 승리":"ラウンド勝利","라운드 패배":"ラウンド敗北","메가 보스 격파! · 열쇠 보상 획득":"メガボス撃破！ · キー報酬獲得","메가 보스에게 패배...":"メガボスに敗北...","승리!":"勝利！","패배":"敗北","더블 킬":"ダブルキル","트리플 킬":"トリプルキル","쿼드라 킬":"クアドラキル","언스토퍼블!":"アンストッパブル！","☢️ 초토화":"☢️ 殲滅","퀘스트 보상 수령! +":"クエスト報酬受取！ +","👑 최고관리자":"👑 最高管理者","🛡️ 부관리자":"🛡️ 副管理者","📊 통계·공지":"📊 統計・お知らせ","👥 유저 관리":"👥 ユーザー管理","🛡️ 치트·무기":"🛡️ チート・武器","🙂 내 프로필":"🙂 マイプロフィール","🚪 관리자 로그아웃":"🚪 管理者ログアウト","통계 불러오는 중...":"統計を読み込み中...","총 유저":"総ユーザー","24시간 활성":"24時間アクティブ","차단":"ブロック","최고 RP":"最高RP","총 판수":"総試合数","총 킬":"総キル","평균 RP":"平均RP","👑 최고 RP 플레이어":"👑 最高RPプレイヤー","💠 총 리바":"💠 総リヴァ","🔑 총 열쇠":"🔑 総キー","총 승리":"総勝利","전체 공지 문구":"全体お知らせ文","로비 상단에 공지 배너 표시":"ロビー上部にお知らせバナーを表示","공지 스타일":"お知らせスタイル","일반 파랑":"通常 青","이벤트 노랑":"イベント 黄","주의 주황":"注意 オレンジ","긴급 빨강":"緊急 赤","🚨 긴급 팝업 배너 (새 공지 1회 크게 표시)":"🚨 緊急ポップアップバナー (新着お知らせを1回大きく表示)","공지 미리보기":"お知らせプレビュー","상점 가격 배율":"ショップ価格倍率","1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)":"1.00 = 定価 · 0.80 = 20%割引 (0.10〜5.00)","🛡️ 부관리자는":"🛡️ 副管理者は","공지 문구 · 배너 표시":"お知らせ文・バナー表示","상점 배율 · 공지 스타일 · 팝업 · 열쇠/리바 지급 · RP 수정 · 초기화/삭제 · 부관리자 임명은 최고관리자 전용입니다.":"ショップ倍率・お知らせスタイル・ポップアップ・キー/リヴァ付与・RP修正・リセット/削除・副管理者任命は最高管理者専用です。","💾 설정 저장":"💾 設定を保存","🔄 통계 · 유저 새로고침":"🔄 統計・ユーザー更新","닉네임 검색":"ニックネーム検索","검색 결과가 없습니다.":"検索結果がありません。","아직 등록된 플레이어가 없습니다.":"まだ登録されたプレイヤーがいません。","검색 결과":"検索結果","🔄 플레이어 새로고침":"🔄 プレイヤー更新","🚫 차단됨":"🚫 ブロック中","승":"勝","패":"敗","💾 저장":"💾 保存","✏️ 수정":"✏️ 編集","↺ 초기화":"↺ リセット","✅ 차단해제":"✅ ブロック解除","🚫 차단":"🚫 ブロック","🗑️ 삭제":"🗑️ 削除","🛡️ 부관리자 해제":"🛡️ 副管理者解任","🛡️ 부관리자 임명":"🛡️ 副管理者任命","✏️ 닉네임 수정":"✏️ ニックネーム編集","⚡ 전투 치트는":"⚡ 戦闘チートは","기본 전부 OFF":"既定ですべてOFF","· 새로고침하거나 로그아웃하면 자동으로 모두 꺼집니다. (내가 원할 때만 ON)":" · 更新やログアウトで自動的にすべてOFFになります。(自分がONにした時のみ)","무적 (God Mode)":"無敵 (God Mode)","적의 공격에 피해 0":"敵の攻撃によるダメージ0","한방킬 (One-Shot)":"一撃必殺 (One-Shot)","내가 쏜 공격은 한 방에 처치":"自分の攻撃は一撃で撃破","무한탄창 (Infinite Ammo)":"無限弾倉 (Infinite Ammo)","재장전 없이 무한 탄약":"リロードなしの無限弾薬","노쿨 (No Cooldown)":"ノークール (No Cooldown)","사격 · 재장전 · 대시 쿨다운 0":"射撃・リロード・ダッシュのクールダウン0","🏃 이동속도 배율":"🏃 移動速度倍率","🦘 점프력 배율":"🦘 ジャンプ力倍率","🔓 내 전체 무기 즉시 해금 (48종)":"🔓 自分の全武器を即解放 (48種)","🔑 나에게 열쇠 +100":"🔑 自分にキー +100","💠 나에게 리바 +1000":"💠 自分にリヴァ +1000","내가 플레이어로 등록되어 있으면 서버 기록에도 반영되고, 아니면 이 기기 잔액에만 적용됩니다.":"プレイヤーとして登録済みならサーバー記録にも反映され、未登録ならこの端末の残高にのみ適用されます。","최고관리자 콘솔":"最高管理者コンソール","부관리자 콘솔":"副管理者コンソール","관리자 세션 만료 · 자동 로그아웃":"管理者セッション失効 · 自動ログアウト","관리자 비밀번호를 입력해 주세요":"管理者パスワードを入力してください","관리자 비밀번호가 올바르지 않습니다":"管理者パスワードが正しくありません","설정이 저장되었습니다 · 공지/배율이 즉시 반영되었습니다":"設定を保存しました · お知らせ/倍率が即時反映","설정이 저장되었습니다":"設定を保存しました","설정 저장에 실패했습니다":"設定の保存に失敗しました","관리자 세션이 만료되었습니다 · 다시 로그인해 주세요":"管理者セッションが失効しました · 再度ログインしてください","관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다":"管理者ログアウト · この端末の自動ログインを解除しました","플레이어 목록을 불러오지 못했습니다":"プレイヤー一覧を読み込めませんでした","플레이어 로그인":"プレイヤーログイン","새 계정 가입":"新規登録","관리자":"管理者","아이디":"ID","비밀번호":"パスワード","로그인":"ログイン","가입하고 바로 로그인":"登録してすぐログイン","비밀번호 확인":"パスワード確認","닉네임 (선택)":"ニックネーム (任意)","아이디와 비밀번호를 입력해 주세요":"IDとパスワードを入力してください","아이디 또는 비밀번호가 올바르지 않습니다.":"IDまたはパスワードが正しくありません。","비밀번호는 4~64자로 입력해 주세요":"パスワードは4〜64文字で入力してください","비밀번호가 서로 일치하지 않습니다":"パスワードが一致しません","아이디는 한글·영문·숫자·밑줄 2~20자로 입력해 주세요":"IDは韓国語・英字・数字・アンダースコア2〜20文字で入力してください","로그인 중...":"ログイン中...","가입 중...":"登録中...","처리 중...":"処理中...","확인 중...":"確認中...","로그인에 실패했습니다":"ログインに失敗しました","회원가입에 실패했습니다":"新規登録に失敗しました","관리자 로그인에 실패했습니다":"管理者ログインに失敗しました","다른 계정으로 전환":"別のアカウントに切替","비밀번호 보기":"パスワードを表示","비밀번호 숨기기":"パスワードを隠す","👑 관리자 콘솔 열기":"👑 管理者コンソールを開く","🎁 열쇠 5 · 기본 무기 6종 (리바는 관리자 지급 전용)":"🎁 キー5 · 基本武器6種 (リヴァは管理者付与専用)","세션":"セッション","⚡ 빠른 매칭":"⚡ クイックマッチ","⚡ 빠른 매칭 시작":"⚡ クイックマッチ開始","상대를 찾는 중...":"対戦相手を探しています...","아직 대기 중인 플레이어가 없어요. 잠시만 기다려 주세요 — 상대가 들어오면 자동으로 매칭됩니다.":"まだ待機中のプレイヤーがいません。少しお待ちください — 相手が入ると自動でマッチングされます。","✕ 매칭 취소":"✕ マッチング中止","매칭 취소":"マッチング中止","기다리는 동안 AI 라이벌과 먼저 1대1 연습해 볼까요?":"待っている間にAIライバルと1対1の練習をしてみますか？","🤖 AI와 먼저 연습하기":"🤖 先にAIと練習","대기 중에도 다른 탭에서 방 코드 대결로 친구를 직접 초대할 수 있어요.":"待機中も別タブでルームコード対戦から友達を直接招待できます。","지금 접속해 있는 다른 플레이어와 실시간 1대1로 바로 겨뤄요! 두 명이 모이면 방 코드 없이 자동으로 3D 아레나가 열립니다.":"今オンラインの他のプレイヤーとリアルタイム1対1で勝負！2人が揃うとルームコードなしで自動的に3Dアリーナが開きます。","🎮 방 만들기":"🎮 ルーム作成","방 만들기":"ルーム作成","맵":"マップ","2명":"2人","4명":"4人","6명":"6人","명":"人","친구와 같은 방에 들어가 실시간 3D 배틀! BLUE vs RED · 5선승 · 승리 시 +1 🔑":"友達と同じルームに入ってリアルタイム3Dバトル！BLUE vs RED · 5本先取 · 勝利で+1 🔑","방을 만들면 6자리 코드가 생깁니다. 친구가 그 코드를 입력하면 같은 방으로 들어와 BLUE / RED 팀 자리를 고릅니다.":"ルームを作ると6桁のコードが発行されます。友達がそのコードを入力すると同じルームに入り、BLUE / RED のチーム枠を選びます。","🔑 코드로 입장":"🔑 コードで入室","6자리 방 코드":"6桁ルームコード","입장":"入室","방 코드를 입력하면 바로 입장해서 실시간 3D 대전이 열립니다.":"ルームコードを入力するとすぐに入室してリアルタイム3D対戦が始まります。","📋 코드 복사":"📋 コードをコピー","빈 자리":"空き枠","빠른 매칭 성공! 곧 경기가 자동으로 시작됩니다...":"クイックマッチ成立！まもなく自動で試合が始まります...","▶ 경기 시작":"▶ 試合開始","🤖 빈 자리 AI 채워서 시작":"🤖 空き枠をAIで埋めて開始","호스트가 경기를 시작하면 자동으로 입장됩니다":"ホストが試合を開始すると自動で入場します","같은 팀은 협동, 상대 팀은 적!":"同じチームは協力、相手チームは敵！","🔄 팀 바꾸기":"🔄 チーム変更","나가기":"退出","내 이름을 탭하거나 팀 바꾸기 버튼으로 BLUE/RED 자리를 옮길 수 있어요. 두 팀에 각각 최소 1명이 있어야 경기를 시작할 수 있습니다.":"自分の名前をタップするかチーム変更ボタンでBLUE/REDの枠を移動できます。両チームにそれぞれ1人以上いると試合を開始できます。","그 팀 자리가 꽉 찼습니다":"そのチームは満員です","🔵 BLUE 팀으로 이동!":"🔵 BLUEチームに移動！","🔴 RED 팀으로 이동!":"🔴 REDチームに移動！","방 코드는 6자리입니다":"ルームコードは6桁です","방을 찾을 수 없습니다":"ルームが見つかりません","방을 찾을 수 없습니다 · 코드를 확인해 주세요":"ルームが見つかりません · コードを確認してください","방이 꽉 찼습니다":"ルームは満員です","양 팀에 각각 최소 1명의 플레이어가 필요합니다":"両チームにそれぞれ1人以上のプレイヤーが必要です","빈 자리가 있습니다 · 빈 자리를 AI로 채우거나 인원을 맞춰 주세요":"空き枠があります · AIで埋めるか人数を揃えてください","상대방이 나갔습니다":"相手が退出しました","실시간 PvP를 하려면 닉네임이 필요합니다. 닉네임을 정하면 전 세계 랭킹에도 기록이 올라가요!":"リアルタイムPvPにはニックネームが必要です。設定すると世界ランキングにも記録が載ります！","실시간 온라인 PvP":"リアルタイムオンラインPvP","1대1 실시간 PvP":"1対1 リアルタイムPvP","2대2 실시간 PvP":"2対2 リアルタイムPvP","3대3 실시간 PvP":"3対3 リアルタイムPvP","크로스로드":"クロスロード","대형 · 사통팔달 교차로":"大型 · 四通八達の交差点","교차로":"交差点","아레나보다 약 1.7배 넓은 80m 교차로. 중앙 4기둥 아치 타워와 네 모퉁이 고지대가 사선 거리를 만든다.":"アリーナより約1.7倍広い80mの交差点。中央の4本柱アーチタワーと四隅の高台が長い射線を作ります。","실시간 3D 1대1 · 2대2 · 3대3":"リアルタイム3D 1対1・2対2・3対3","실시간 채팅":"ライブチャット","채팅":"チャット","전체 채팅":"全体チャット","방 채팅":"ルームチャット","연결 중...":"接続中...","🟢 연결됨":"🟢 接続済み","🟡 연결 중...":"🟡 接続中...","연결됨":"接続済み","전송":"送信","메시지 입력":"メッセージを入力","메시지 입력 (욕설은 xxxxx 처리)":"メッセージ入力（暴言は xxxxx に変換）","전체 채팅 메시지 입력 (욕설은 xxxxx 처리)":"全体チャット入力（暴言は xxxxx に変換）","방 채팅 메시지 입력 (욕설은 xxxxx 처리)":"ルームチャット入力（暴言は xxxxx に変換）","최대 120자 · 욕설은 자동으로 xxxxx 처리됩니다":"最大120文字 · 暴言は自動的に xxxxx に変換されます","아직 전체 채팅이 없습니다 · 첫 메시지를 남겨 보세요!":"全体チャットはまだありません · 最初のメッセージを送ってみよう！","아직 방 채팅이 없습니다 · 인사해 보세요!":"ルームチャットはまだありません · あいさつしてみよう！","지금은 참가 중인 방이 없습니다":"現在参加中のルームはありません","너무 빨리 보내고 있어요 · 잠시 후 다시":"送信が速すぎます · 少し後で","🗑️ 메시지 삭제됨":"🗑️ メッセージを削除しました","탭하여 이 메시지 삭제":"タップでこのメッセージを削除","🗳️ 맵 투표":"🗳️ マップ投票","다음 판 맵을 고르세요":"次の試合のマップを選ぼう","맵을 눌러 투표하세요 · 표 수만큼 % 확률로 추첨!":"マップをタップして投票 · 票数に応じた%確率で抽選！","투표 완료":"投票完了","다른 맵을 누르면 변경":"別のマップを押すと変更","당첨":"当選","확률로 뽑힘!":"%の確率で当選！","표":"票","개 맵":"マップ","방 맵 선택":"ルームマップ選択","맵 선택 · 21 ARENAS":"マップ選択 · 21 ARENAS","팀 인원에 맞는 맵만 고를 수 있어요":"チーム人数に合うマップ만選べます","전용":"専用","곳 중 선택":" から選択","변경 ▸":"変更 ▸","이 인원에게는 열린 맵이 아닙니다":"この人数では選べないマップです","🔫 무기 바꾸기":"🔫 武器変更","🔫 무기 바꾸기 · 다음 라운드":"🔫 武器変更 · 次のラウンド","🔫 무기 바꾸기 (다음 라운드)":"🔫 武器変更（次のラウンド）","무기 적용!":"武器を適用！","🔫 무기 교체 완료 · 다음 라운드 적용!":"🔫 武器変更完了 · 次のラウンドに適用！","맵 밖으로 나가서 사망!":"マップの外に出て死亡！","🗺️ 맵 선택":"🗺️ マップ選択","🔓 내 전체 무기 즉시 해금 (57종: 기본 48 + OP 9)":"🔓 全武器を即時解除 (57種: 基本48 + OP 9)","👑 OP 무기 9종은 최고관리자 세션에서 항상 자동 해금 · 일반 48종은 이 기기에 즉시 저장됩니다.":"👑 OP武器9種は最高管理者セッションで常に自動解除 · 一般48種はこの端末に即時保存されます。","🔓 전체 무기 해금":"🔓 全武器解除","🔓 전체 무기 해금 — 내 계정은 이 기기에서 57종(일반 48 + 👑 OP 9) 즉시 해금, 다른 플레이어는 무기 해금이 기기 저장이라 전체 무기 값만큼 열쇠(🔑)로 대신 지급됩니다.":"🔓 全武器解除 — 自分のアカウントはこの端末で57種(一般48 + 👑 OP 9)即時解除、他のプレイヤーには解除が端末保存のため全武器分のキー(🔑)を代わりに付与します。","최고관리자만 전체 무기를 해금해 줄 수 있습니다":"最高管理者のみ全武器を解除できます","🔥 실시간 PvP · 맵 투표 · 57종 무기":"🔥 リアルタイムPvP · マップ投票 · 57武器","아레나 선택":"アリーナ選択","💬 실시간 채팅":"💬 ライブチャット","🌐 전체 채팅":"🌐 全体チャット","🏠 방 채팅":"🏠 ルームチャット","최대 120자":"最大120文字","욕설은 자동으로 xxxxx 처리됩니다":"暴言は自動で xxxxx に変換されます","맵을 눌러 투표하세요":"マップをタップして投票","표 수만큼 % 확률로 추첨!":"票数に応じた%確率で抽選！","표 수만큼":"票数"},"zh":{"게스트":"游客","로그아웃":"退出登录","계정":"账号","설정":"设置","닉네임":"昵称","닉네임 미설정":"未设置昵称","닉네임 설정":"设置昵称","닉네임을 입력하세요":"请输入昵称","닉네임 저장 · 랭킹 참여":"保存昵称 · 参与排行","1~16자 · 전 세계 랭킹에 표시":"1~16字符 · 显示在全球排行榜","계속 플레이":"继续游戏","로그인 · 회원가입":"登录 · 注册","관리자 로그인":"管理员登录","최고관리자 비밀번호":"最高管理员密码","관리자 비밀번호":"管理员密码","👑 로그인 · 이 기기에 자동 저장":"👑 登录 · 自动保存在此设备","로그인하면 이 기기에 30일 동안 유지되며, 새로고침해도":"在此设备保持30天，刷新后也","로그아웃 버튼을 누르기 전까지 자동 로그인":"在按退出登录前自动登录","됩니다.":"。","전투 치트 · 배율은 항상":"战斗作弊与倍率始终","기본 OFF":"默认关闭","로 시작합니다.":"开始。","← 돌아가기":"← 返回","👑 관리자 설정":"👑 管理员设置","온라인 프로필":"在线资料","🟢 Supabase 온라인 서버 연결됨":"🟢 已连接 Supabase 在线服务器","전 세계 랭킹 · 자동 동기화":"全球排行榜 · 自动同步","💾 이 기기에 자동 저장됨 · 아이디 · 닉네임이 이 브라우저에 계속 유지됩니다":"💾 已自动保存在此设备 · 账号与昵称会保留在此浏览器","순위 집계 전 · RP 0":"暂未上榜 · RP 0","순위 집계 전":"暂未上榜","💠 리바":"💠 丽瓦","리바(💠)":"丽瓦(💠)","리바":"丽瓦","열쇠":"钥匙","열쇠(🔑)":"钥匙(🔑)","열쇠(🔑)만":"仅钥匙(🔑)","열쇠(🔑)만 지급":"仅发放钥匙(🔑)","보유 리바 💠 · 열쇠 🔑":"持有丽瓦 💠 · 钥匙 🔑","플레이":"开始游戏","무기고":"军械库","퀘스트":"任务","온라인":"在线","무기":"武器","스킨":"皮肤","아바타":"头像","랭크":"段位","완료":"完成","확인":"确认","취소":"取消","닫기":"关闭","열기":"打开","열쇠 +2":"钥匙 +2","열쇠 +3":"钥匙 +3","열쇠 +4":"钥匙 +4","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 48종 무기로 20개 아레나를 지배하라!":"从1v1决斗到3v3团队战、个人战FFA和巨型首领战 — 用48种武器统治20个竞技场！","클래식 차콜":"经典炭灰","장착 무기":"装备武器","브론즈":"青铜","실버":"白银","골드":"黄金","플래티넘":"铂金","다이아":"钻石","마스터":"大师","챔피언":"冠军","만렙":"满级","만렙 MAX":"满级 MAX","다음 티어":"下一段位","RP 남음":"RP 还差","최고 티어 달성 · CHAMPION":"达到最高段位 · CHAMPION","관리자 모드 · 최고 티어 달성 · ∞":"管理员模式 · 已达最高段位 · ∞","모드 선택":"选择模式","팀 인원":"队伍人数","맵 선택":"选择地图","AI 난이도":"AI难度","AI":"AI","쉬움":"简单","보통":"普通","어려움":"困难","프로":"职业","전투 시작":"开始战斗","훈련 시작":"开始训练","무기 로드아웃":"武器配置","4-SLOT · 무기고에서 교체":"4-SLOT · 在军械库更换","커리어":"生涯","총 처치":"总击杀","헤드샷":"爆头","최다 연승":"最高连胜","훈련장 전용 맵":"训练专用地图","60초 · 무한 탄약 · 정지/이동 표적":"60秒 · 无限弹药 · 静止/移动靶","사격 훈련장":"射击训练场","60초 에임 트레이닝":"60秒瞄准训练","사격 훈련장 · 60초 에임 트레이닝":"射击训练场 · 60秒瞄准训练","1대1 듀얼":"1v1 决斗","AI 라이벌과 5선승 승부":"与AI对手先胜5局","팀전":"团队战","3대3 팀전":"3v3 团队战","아군":"友军","개인전 FFA":"个人战 FFA","나 vs AI 5명 각자전":"你 vs 5个AI · 各自为战","마지막 생존자 승리":"最后的幸存者获胜","5선승":"先胜5局","메가 보스전":"巨型首领战","거대 보스 1기와 1대1":"与巨大首领1对1","연사·돌진 패턴":"连射·冲锋模式","격파 시 열쇠":"击破得钥匙","탑뷰 아레나":"俯视竞技场","조감 시점 아레나 슈터":"俯瞰视角竞技场射击","훈련장":"训练场","👑 1대10 무쌍":"👑 1v10 无双","1대1 또는 3대3 1승":"1v1或3v3取得1胜","1대1":"1v1","2대2":"2v2","3대3":"3v3","4대4":"4v4","5대5":"5v5","1대1 · 3대3":"1v1 · 3v3","저격":"狙击","아레나":"竞技场","우주선":"太空船","창고":"仓库","도심 옥상":"都市屋顶","사막 유적":"沙漠遗迹","설원 기지":"雪原基地","용암 캐니언":"熔岩峡谷","놀이터":"游乐场","중세 성곽":"中世纪城堡","지하철역":"地铁站","항구":"港口","스타디움":"体育场","도서관":"图书馆","공장":"工厂","고대 신전":"古代神庙","오락실":"游戏厅","협곡":"峡谷","쇼핑몰":"购物中心","도장":"道场","궤도 정거장":"轨道空间站","옥상":"屋顶","사막":"沙漠","설원":"雪原","용암":"熔岩","성곽":"城堡","지하철":"地铁","구장":"球场","신전":"神庙","궤도":"轨道","대칭형 · 중앙 고지":"对称 · 中央高地","근접전 · 에너지 코어":"近战 · 能量核心","장거리 · 엄폐물":"远距离 · 掩体","황금빛 노을 · 스카이라인":"金色晚霞 · 天际线","사막 · 중앙 아치":"沙漠 · 中央拱门","설원 · 레이더 고지":"雪原 · 雷达高地","용암 · 중앙 다리":"熔岩 · 中央桥","미끄럼틀 · 개방형":"滑梯 · 开放式","성채 · 중앙 다리":"城堡 · 中央桥","대합실 · 중앙 승강장":"候车大厅 · 中央站台","컨테이너 · 크레인":"集装箱 · 起重机","잔디 구장 · 골대":"草坪球场 · 球门","서가 · 중앙 아트리움":"书架 · 中央中庭","컨베이어 · 캣워크":"传送带 · 天桥","계단 피라미드 · 연못":"阶梯金字塔 · 池塘","네온 홀 · 상품 무대":"霓虹大厅 · 奖品舞台","메사 고지 · 장거리 사선":"台地高台 · 远距离射击线","2층 발코니 · 에스컬레이터":"二层露台 · 自动扶梯","다다미 · 낮은 엄폐물":"榻榻米 · 低矮掩体","반응로 · 관측 데크":"反应堆 · 观测甲板","돌격소총":"突击步枪","스나이퍼":"狙击枪","샷건":"霰弹枪","카타나":"武士刀","나이프":"匕首","수류탄":"手雷","기관단총":"冲锋枪","리볼버":"左轮手枪","미니건":"加特林","활":"弓","로켓 런처":"火箭筒","레일건":"电磁炮","권총":"手枪","3점사 소총":"三连发步枪","데저트 이글":"沙漠之鹰","석궁":"弩","신호탄":"信号弹","빙결총":"冰冻枪","해머":"战锤","플라즈마 라이플":"等离子步枪","쌍권총":"双持手枪","더블배럴 샷건":"双管霰弹枪","자동 샷건":"自动霰弹枪","기관총":"轻机枪","반자동 스나이퍼":"半自动狙击枪","도끼":"战斧","화염방사기":"火焰喷射器","레이저빔":"激光束","소음기 권총":"消音手枪","전술 소총":"战术步枪","AK 라이플":"AK步枪","펌프 샷건":"泵动霰弹枪","소드오프":"短管霰弹枪","레일 피스톨":"电磁手枪","아이스 스태프":"冰霜法杖","플라즈마 캐논":"等离子炮","수리검":"手里剑","야구 방망이":"棒球棍","카빈":"卡宾枪","스카우트 라이플":"侦察步枪","벡터 SMG":"矢量冲锋枪","스트라이커 샷건":"打击者霰弹枪","헌팅 라이플":"狩猎步枪","마체테":"砍刀","테슬라 코일":"特斯拉线圈","유탄 발사기":"榴弹发射器","번개 레일건":"雷电电磁炮","메가 폭발 런처":"巨型爆破发射器","골든 미니건":"黄金加特林","광선검":"光剑","블랙홀 수류탄":"黑洞手雷","플라즈마 권총":"等离子手枪","초토화":"毁灭者","궤도 레이저":"轨道激光","별빛 블래스터":"星光爆破枪","전체":"全部","돌격":"突击","기관":"机枪","근접":"近战","특수":"特殊","👑 전용":"👑 专属","주무기":"主武器","보조무기":"副武器","근접무기":"近战武器","유틸리티":"战术道具","일반":"普通","희귀":"稀有","영웅":"史诗","전설":"传说","클래식":"经典","네온 시안":"霓虹青","크림슨 퓨리":"猩红之怒","골드 크라운":"黄金皇冠","사이버 퍼플":"赛博紫","아이스 크리스탈":"冰晶","선셋 오렌지":"日落橙","에메랄드 베놈":"翡翠毒液","미드나잇 스텔스":"午夜潜行","레인보우 프리즘":"彩虹棱镜","제식 기본 도색":"制式基础涂装","일렉트릭 시안 발광":"电光青色发光","핏빛 크림슨 에디션":"血红版","챔피언 전용 골드":"冠军专属金","네온 퍼플 홀로그램":"霓虹紫全息","빙결 결정 코팅":"冰晶涂层","노을빛 오렌지 그라데이션":"晚霞橙渐变","독성 에메랄드 발광":"剧毒翡翠发光","심야 전술 블랙아웃":"深夜战术屏蔽","무지갯빛 프리즘 코팅":"虹彩棱镜涂层","원샷 헤드샷":"一枪爆头","4.4배 스코프":"4.4倍镜","헤어 / 모자":"发型 / 帽子","복장":"服装","표정 / 바이저":"表情 / 护目镜","기본":"默认","캡 모자":"棒球帽","비니":"针织帽","헤드셋":"耳机","고글":"护目镜","시안 테크":"青色科技","크림슨 스트리트":"猩红街头","화이트 클린":"纯白洁净","골드 엘리트":"黄金精英","미드나잇 퍼플":"午夜紫","미소":"微笑","진지":"严肃","쿨 선글라스":"酷炫墨镜","사이버 바이저":"赛博护目镜","네온 글로우":"霓虹之光","스킨 상자":"皮肤箱","열쇠 상자":"钥匙箱","확률":"概率","희귀 스킨":"稀有皮肤","영웅 스킨":"史诗皮肤","전설 스킨":"传说皮肤","무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급이 들어 있습니다.":"必得1款武器皮肤！内含稀有、史诗、传说级皮肤。","무기 스킨 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)":"武器皮肤或奖励钥匙一次拿！(不含丽瓦)","열쇠(🔑)로 새로운 무기를 해금하고, 리바(💠 · 관리자 지급 전용)로 무기 스킨과 아바타를 바꿔 보세요. 스킨은 3D 무기 모델과 탄환·칼날 이펙트에 적용됩니다.":"用钥匙(🔑)解锁新武器，用丽瓦(💠 · 仅管理员发放)更换武器皮肤和头像。皮肤会应用到3D武器模型及子弹、刀刃特效。","스킨과 아바타 아이템은 리바(💠 · 관리자 지급 전용)로 해금됩니다 · 무기는 퀘스트(+1🔑)와 승리(+1🔑)로 모은 열쇠로 해금 · 상자에서 희귀~전설 스킨을 언박싱!":"皮肤和头像用丽瓦(💠 · 仅管理员发放)解锁 · 武器用任务(+1🔑)和胜利(+1🔑)积攒的钥匙解锁 · 从箱子中开出稀有~传说皮肤！","무기 · 스킨":"武器 · 皮肤","상자":"箱子","내 4칸 로드아웃":"我的4格配置","4칸 로드아웃":"4格配置","4-SLOT LOADOUT · 슬롯을 탭하면 필터":"4-SLOT LOADOUT · 点击槽位筛选","슬롯을 탭하면 필터":"点击槽位筛选","필터":"筛选","필터 중":"筛选中","다시 탭하면 해제":"再次点击取消","장착 중":"已装备","장착":"装备","장착됨":"已装备","해금":"解锁","공격력":"攻击力","탄창":"弹匣","연사":"射速","데미지":"伤害","사거리":"射程","범위":"范围","줌":"倍镜","초고속":"极速","빠름":"快速","강한 한 방":"强力一击","보유 열쇠 5개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요":"持有钥匙 5 把 · 通过胜利、任务、训练场15分积攒钥匙","일일 퀘스트":"每日任务","도전 퀘스트":"挑战任务","1회 한정":"限一次","오늘 완료":"今日完成","받을 수 있는 보상":"可领取奖励","적 5명 처치":"消灭5名敌人","헤드샷 3회":"爆头3次","칼찌(뒤치기) 1회":"背刺1次","점프패드 5회 사용":"使用弹跳台5次","무기 3종 이상 사용하기":"使用3种以上武器","사격 훈련장 15점 달성":"射击训练场得15分","서로 다른 맵 4곳 플레이":"游玩4张不同地图","적 25명 처치":"消灭25名敌人","스킨 또는 아바타 1개 구매":"购买1个皮肤或头像","보상 받기":"领取奖励","완료!":"完成！","일일 퀘스트는 매일 자정에 새로 열리고, 도전 퀘스트는 한 번만 달성하는 큰 목표입니다. 보상은":"每日任务每天午夜重置，挑战任务是一次性的宏大目标。奖励为","만 지급됩니다 — 일일":" — 每日","· 도전":"· 挑战","로 무기를 해금하세요!":"来解锁武器吧！","일일 퀘스트는 매일 자정(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!":"每日任务每天午夜(韩国时间)重置 · 通过任务、胜利、训练场15分获得钥匙！","조준 감도":"瞄准灵敏度","마우스 · 터치 드래그 민감도":"鼠标与触摸拖动灵敏度","사운드":"音效","효과음 켜기 / 끄기":"音效开 / 关","PC 수동 조준":"PC手动瞄准","키보드 · 마우스에서는 오토 조준과 자동 사격이 꺼집니다":"键盘鼠标模式下关闭自动瞄准与自动射击","PC 수동 조준 · 오토 OFF":"PC手动瞄准 · 自动关闭","자동 사격":"自动射击","조준선에 적이 들어오면 자동으로 사격":"敌人进入准星时自动开火","내 계정":"我的账号","현재 상태 ·":"当前状态 ·","이동 ·":"移动 ·","마우스":"鼠标","조준(오토 OFF) ·":"瞄准(自动关闭) ·","좌클릭":"左键","사격 ·":"射击 ·","우클릭":"右键","점프 ·":"跳跃 ·","대시 ·":"冲刺 ·","슬라이드 ·":"滑铲 ·","재장전 ·":"装弹 ·","Q/E · 휠":"Q/E · 滚轮","4칸 순환 ·":"4格轮换 ·","로드아웃 무기":"配置武器","WASD 이동 · 마우스 조준 · 좌클릭 사격 · 우클릭 ADS · Space 점프 · Shift 대시 · C 슬라이드 · R 재장전 · Tab 전적표 · T 댄스 · 1~4 또는 Q/E · 휠로 로드아웃 무기 교체":"WASD 移动 · 鼠标 瞄准 · 左键 射击 · 右键 ADS · Space 跳跃 · Shift 冲刺 · C 滑铲 · R 装弹 · Tab 战绩表 · T 跳舞 · 1~4 或 Q/E · 滚轮切换配置武器","일시정지":"暂停","계속하기":"继续","기권 · 로비로":"认输 · 回大厅","기권 · 포기":"认输 · 放弃","훈련 종료":"结束训练","온라인 방 대결":"在线房间对战","온라인 도전장":"在线挑战","판마다 고르기":"每局自选","출격 전 4칸 무기 선택":"出击前选择4格武器","출격하기!":"出击！","출격 로드아웃 선택":"选择出击配置","무기 슬롯":"武器槽位","매치 로드아웃":"对局配置","함께 겨루는 실시간 랭킹":"一起竞技的实时排行榜","전체 랭킹 · 1대1 도전장 · 방 코드 실시간 점수 대결. 주소만 공유하면 친구도 같은 서버에서 함께 겨룹니다. 보상은":"总排行 · 1v1挑战 · 房间码实时比分对战。分享地址，朋友也能在同一服务器并肩竞技。奖励为","지급됩니다 —":"发放 —","는 관리자 지급 전용입니다.":"仅由管理员发放。","내 순위":"我的排名","온라인 승리":"在线胜场","🏆 닉네임만 정하면 전 세계 랭킹에 바로 올라가요":"🏆 设置昵称即可进入全球排行","가입·로그인 없이 바로 플레이! 닉네임을 정하면 매 경기 기록(RP · 승리 · 킬)이 온라인 랭킹에 자동 저장됩니다.":"无需注册登录即刻开玩！设置昵称后，每局记录(RP·胜场·击杀)会自动保存在在线排行榜。","🏆 랭킹":"🏆 排行","⚔️ 1대1 도전장":"⚔️ 1v1 挑战","🎮 방 코드 대결":"🎮 房间码对战","1대1 도전장":"1v1 挑战","방 코드 대결":"房间码对战","온라인 랭킹판":"在线排行榜","RP 랭킹":"RP排行","승리":"胜场","킬":"击杀","도전 승리":"挑战胜场","로그인하면 내 순위가 여기에 표시됩니다":"登录后在此显示你的排名","아직 랭킹에 없어요":"尚未进入排行榜","한 판만 플레이하면 기록이 올라갑니다":"玩一局即可上榜","아직 참가한 플레이어가 없습니다.":"还没有玩家参加。","첫 번째 주인공이 되어 보세요!":"来当第一个主角吧！","불러오는 중...":"加载中...","🔄 새로고침":"🔄 刷新","온라인 랭킹":"在线排行","온라인 연결됨":"在线已连接","실시간 전 세계 랭킹":"实时全球排行榜","닉네임만 정하면 자동 동기화":"设置昵称即可自动同步","— 같은 맵·규칙으로 기록 대결":"— 同地图同规则比拼成绩","비동기 도전장은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"异步挑战将在下次更新开放。目前 🌐 全球排行榜实时运行中。","지금은 🏆 랭킹 탭에서 전 세계 순위를 확인하고, 닉네임을 정하면 매 경기 기록이 자동으로 올라갑니다.":"现在可在 🏆 排行标签查看全球排名，设置昵称后每局记录会自动上传。","— 친구와 실시간 점수 경쟁":"— 与好友实时比分竞速","방 코드 실시간 대결은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"房间码实时对战将在下次更新开放。目前 🌐 全球排行榜实时运行中。","나":"我","계정 로그인":"账号登录","🟢 서버 연결됨":"🟢 服务器已连接","🌐 Supabase 온라인 연결됨":"🌐 已连接 Supabase 在线","나 vs AI 5명":"你 vs 5个AI","선착 5킬/5선승":"先达5杀/先胜5局","1대1 레이드":"1v1 首领战","보상은 열쇠(🔑)만 지급":"仅发放钥匙(🔑)奖励","가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.":"无需注册登录即可开玩。设置昵称后，每局记录(RP·胜场·击杀)会以本浏览器的玩家ID自动保存到全球排行榜。","플레이어":"玩家","선수":"玩家","불러오는 중":"加载中","댄스":"跳舞","댄스 (T)":"跳舞 (T)","관전 중":"观战中","다음 아군":"下一个队友","다음 아군 보기":"查看下一个队友","재장전":"装弹","🕺 티배깅!":"🕺 嘲讽蹲！","∞ 무한 탄약":"∞ 无限弹药","👑 관리자 치트":"👑 管理员作弊","모두 OFF":"全部关闭","🛡️ 무적":"🛡️ 无敌","💥 원샷 원킬":"💥 一击必杀","♾️ 무한탄약":"♾️ 无限弹药","⚡ 이동속도":"⚡ 移动速度","🦘 점프력":"🦘 跳跃力","적 전원 처치":"击败全部敌人","HP 150 회복":"恢复 HP 150","관리자가 직접 켤 때만 작동 · 로그아웃·매치 시작 시 모두 OFF":"仅管理员手动开启时生效 · 退出登录或开局时全部关闭","아군을 지원 중...":"正在支援队友...","전적표":"战绩表","보스 체력":"首领血量","사격":"射击","조준":"瞄准","점프":"跳跃","대시":"冲刺","슬라이드":"滑铲","훈련장 · 점수":"训练场 · 分数","Tab 길게 누르거나 버튼으로 열고 닫습니다":"长按 Tab 或点击按钮开关","무한 탄약":"无限弹药","훈련 결과":"训练结果","로비로":"回大厅","재대결":"再战","다시 도전":"再次挑战","최고 기록":"最高记录","명중률":"命中率","명중":"命中","발사":"发射","점수":"分数","획득 열쇠":"获得钥匙","처치":"击杀","사망":"死亡","피해량":"伤害量","라운드 승리":"回合胜利","라운드 패배":"回合失败","메가 보스 격파! · 열쇠 보상 획득":"巨型首领击破！ · 获得钥匙奖励","메가 보스에게 패배...":"被巨型首领击败...","승리!":"胜利！","패배":"失败","더블 킬":"双杀","트리플 킬":"三杀","쿼드라 킬":"四杀","언스토퍼블!":"势不可挡！","☢️ 초토화":"☢️ 毁灭","퀘스트 보상 수령! +":"已领取任务奖励！ +","👑 최고관리자":"👑 最高管理员","🛡️ 부관리자":"🛡️ 副管理员","📊 통계·공지":"📊 统计·公告","👥 유저 관리":"👥 玩家管理","🛡️ 치트·무기":"🛡️ 作弊·武器","🙂 내 프로필":"🙂 我的资料","🚪 관리자 로그아웃":"🚪 管理员退出","통계 불러오는 중...":"正在加载统计...","총 유저":"总用户","24시간 활성":"24小时活跃","차단":"封禁","최고 RP":"最高RP","총 판수":"总场次","총 킬":"总击杀","평균 RP":"平均RP","👑 최고 RP 플레이어":"👑 最高RP玩家","💠 총 리바":"💠 总丽瓦","🔑 총 열쇠":"🔑 总钥匙","총 승리":"总胜场","전체 공지 문구":"全服公告文字","로비 상단에 공지 배너 표시":"在大厅顶部显示公告横幅","공지 스타일":"公告样式","일반 파랑":"普通 蓝","이벤트 노랑":"活动 黄","주의 주황":"注意 橙","긴급 빨강":"紧急 红","🚨 긴급 팝업 배너 (새 공지 1회 크게 표시)":"🚨 紧急弹窗横幅 (新公告大图显示一次)","공지 미리보기":"公告预览","상점 가격 배율":"商店价格倍率","1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)":"1.00 = 原价 · 0.80 = 8折 (0.10 ~ 5.00)","🛡️ 부관리자는":"🛡️ 副管理员只能修改","공지 문구 · 배너 표시":"公告文字 · 横幅开关","상점 배율 · 공지 스타일 · 팝업 · 열쇠/리바 지급 · RP 수정 · 초기화/삭제 · 부관리자 임명은 최고관리자 전용입니다.":"商店倍率 · 公告样式 · 弹窗 · 钥匙/丽瓦发放 · RP修改 · 重置/删除 · 副管理员任命仅限最高管理员。","💾 설정 저장":"💾 保存设置","🔄 통계 · 유저 새로고침":"🔄 刷新统计与玩家","닉네임 검색":"搜索昵称","검색 결과가 없습니다.":"没有搜索结果。","아직 등록된 플레이어가 없습니다.":"还没有注册的玩家。","검색 결과":"搜索结果","🔄 플레이어 새로고침":"🔄 刷新玩家","🚫 차단됨":"🚫 已封禁","승":"胜","패":"负","💾 저장":"💾 保存","✏️ 수정":"✏️ 编辑","↺ 초기화":"↺ 重置","✅ 차단해제":"✅ 解除封禁","🚫 차단":"🚫 封禁","🗑️ 삭제":"🗑️ 删除","🛡️ 부관리자 해제":"🛡️ 解除副管理员","🛡️ 부관리자 임명":"🛡️ 任命副管理员","✏️ 닉네임 수정":"✏️ 修改昵称","⚡ 전투 치트는":"⚡ 战斗作弊","기본 전부 OFF":"默认全部关闭","· 새로고침하거나 로그아웃하면 자동으로 모두 꺼집니다. (내가 원할 때만 ON)":" · 刷新或退出登录时自动全部关闭。(只在需要时开启)","무적 (God Mode)":"无敌 (God Mode)","적의 공격에 피해 0":"受到敌人攻击伤害为0","한방킬 (One-Shot)":"一击必杀 (One-Shot)","내가 쏜 공격은 한 방에 처치":"你的攻击一击击败对手","무한탄창 (Infinite Ammo)":"无限弹药 (Infinite Ammo)","재장전 없이 무한 탄약":"无需装弹的无限弹药","노쿨 (No Cooldown)":"无冷却 (No Cooldown)","사격 · 재장전 · 대시 쿨다운 0":"射击·装弹·冲刺冷却为0","🏃 이동속도 배율":"🏃 移动速度倍率","🦘 점프력 배율":"🦘 跳跃力倍率","🔓 내 전체 무기 즉시 해금 (48종)":"🔓 立即解锁我的全部武器 (48种)","🔑 나에게 열쇠 +100":"🔑 给自己钥匙 +100","💠 나에게 리바 +1000":"💠 给自己丽瓦 +1000","내가 플레이어로 등록되어 있으면 서버 기록에도 반영되고, 아니면 이 기기 잔액에만 적용됩니다.":"如果已注册为玩家，也会同步到服务器记录；否则仅作用于本设备余额。","최고관리자 콘솔":"最高管理员控制台","부관리자 콘솔":"副管理员控制台","관리자 세션 만료 · 자동 로그아웃":"管理员会话过期 · 自动退出","관리자 비밀번호를 입력해 주세요":"请输入管理员密码","관리자 비밀번호가 올바르지 않습니다":"管理员密码错误","설정이 저장되었습니다 · 공지/배율이 즉시 반영되었습니다":"设置已保存 · 公告/倍率立即生效","설정이 저장되었습니다":"设置已保存","설정 저장에 실패했습니다":"保存设置失败","관리자 세션이 만료되었습니다 · 다시 로그인해 주세요":"管理员会话已过期 · 请重新登录","관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다":"管理员已退出 · 已取消此设备的自动登录","플레이어 목록을 불러오지 못했습니다":"无法加载玩家列表","플레이어 로그인":"玩家登录","새 계정 가입":"注册新账号","관리자":"管理员","아이디":"账号","비밀번호":"密码","로그인":"登录","가입하고 바로 로그인":"注册并登录","비밀번호 확인":"确认密码","닉네임 (선택)":"昵称 (可选)","아이디와 비밀번호를 입력해 주세요":"请输入账号和密码","아이디 또는 비밀번호가 올바르지 않습니다.":"账号或密码错误。","비밀번호는 4~64자로 입력해 주세요":"密码请设置为4~64个字符","비밀번호가 서로 일치하지 않습니다":"两次输入的密码不一致","아이디는 한글·영문·숫자·밑줄 2~20자로 입력해 주세요":"账号需为2~20位字母、数字或下划线","로그인 중...":"登录中...","가입 중...":"注册中...","처리 중...":"处理中...","확인 중...":"确认中...","로그인에 실패했습니다":"登录失败","회원가입에 실패했습니다":"注册失败","관리자 로그인에 실패했습니다":"管理员登录失败","다른 계정으로 전환":"切换账号","비밀번호 보기":"显示密码","비밀번호 숨기기":"隐藏密码","👑 관리자 콘솔 열기":"👑 打开管理员控制台","🎁 열쇠 5 · 기본 무기 6종 (리바는 관리자 지급 전용)":"🎁 5把钥匙 · 6种基础武器 (丽瓦仅管理员发放)","세션":"会话","⚡ 빠른 매칭":"⚡ 快速匹配","⚡ 빠른 매칭 시작":"⚡ 开始快速匹配","상대를 찾는 중...":"正在寻找对手...","아직 대기 중인 플레이어가 없어요. 잠시만 기다려 주세요 — 상대가 들어오면 자동으로 매칭됩니다.":"还没有等待中的玩家。请稍等 — 有对手加入后会自动匹配。","✕ 매칭 취소":"✕ 取消匹配","매칭 취소":"取消匹配","기다리는 동안 AI 라이벌과 먼저 1대1 연습해 볼까요?":"等待期间要不要先和AI对手练一局1v1？","🤖 AI와 먼저 연습하기":"🤖 先和AI练习","대기 중에도 다른 탭에서 방 코드 대결로 친구를 직접 초대할 수 있어요.":"等待时也可以在其他标签用房间码对战直接邀请好友。","지금 접속해 있는 다른 플레이어와 실시간 1대1로 바로 겨뤄요! 두 명이 모이면 방 코드 없이 자동으로 3D 아레나가 열립니다.":"马上和当前在线的其他玩家实时1v1对战！两人凑齐后无需房间码，自动开启3D竞技场。","🎮 방 만들기":"🎮 创建房间","방 만들기":"创建房间","맵":"地图","2명":"2人","4명":"4人","6명":"6人","명":"人","친구와 같은 방에 들어가 실시간 3D 배틀! BLUE vs RED · 5선승 · 승리 시 +1 🔑":"和好友进入同一房间实时3D对战！BLUE vs RED · 先胜5局 · 获胜+1 🔑","방을 만들면 6자리 코드가 생깁니다. 친구가 그 코드를 입력하면 같은 방으로 들어와 BLUE / RED 팀 자리를 고릅니다.":"创建房间后会生成6位房间码。好友输入后即可进入同一房间并选择BLUE / RED队伍位置。","🔑 코드로 입장":"🔑 输入代码加入","6자리 방 코드":"6位房间码","입장":"加入","방 코드를 입력하면 바로 입장해서 실시간 3D 대전이 열립니다.":"输入房间码立即进入，开启实时3D对战。","📋 코드 복사":"📋 复制代码","빈 자리":"空位","빠른 매칭 성공! 곧 경기가 자동으로 시작됩니다...":"快速匹配成功！比赛即将自动开始...","▶ 경기 시작":"▶ 开始比赛","🤖 빈 자리 AI 채워서 시작":"🤖 用AI补满空位并开始","호스트가 경기를 시작하면 자동으로 입장됩니다":"房主开始比赛后会自动进入","같은 팀은 협동, 상대 팀은 적!":"同队合作，对方是敌人！","🔄 팀 바꾸기":"🔄 切换队伍","나가기":"离开","내 이름을 탭하거나 팀 바꾸기 버튼으로 BLUE/RED 자리를 옮길 수 있어요. 두 팀에 각각 최소 1명이 있어야 경기를 시작할 수 있습니다.":"点击自己的名字或切换队伍按钮可在BLUE/RED位置间移动。两队各至少需要1人才能开始比赛。","그 팀 자리가 꽉 찼습니다":"那个队伍已满","🔵 BLUE 팀으로 이동!":"🔵 已移动到BLUE队！","🔴 RED 팀으로 이동!":"🔴 已移动到RED队！","방 코드는 6자리입니다":"房间码为6位","방을 찾을 수 없습니다":"找不到房间","방을 찾을 수 없습니다 · 코드를 확인해 주세요":"找不到房间 · 请检查房间码","방이 꽉 찼습니다":"房间已满","양 팀에 각각 최소 1명의 플레이어가 필요합니다":"两队各至少需要1名玩家","빈 자리가 있습니다 · 빈 자리를 AI로 채우거나 인원을 맞춰 주세요":"有空位 · 请用AI补满或凑齐人数","상대방이 나갔습니다":"对手已离开","실시간 PvP를 하려면 닉네임이 필요합니다. 닉네임을 정하면 전 세계 랭킹에도 기록이 올라가요!":"实时PvP需要昵称。设置后记录也会上传到世界排行榜！","실시간 온라인 PvP":"实时在线PvP","1대1 실시간 PvP":"1v1 实时PvP","2대2 실시간 PvP":"2v2 实时PvP","3대3 실시간 PvP":"3v3 实时PvP","크로스로드":"十字路口","대형 · 사통팔달 교차로":"大型 · 四通八达十字路口","교차로":"十字路口","아레나보다 약 1.7배 넓은 80m 교차로. 중앙 4기둥 아치 타워와 네 모퉁이 고지대가 사선 거리를 만든다.":"比竞技场宽约1.7倍的80m十字路口。中央四柱拱门塔与四角高地构成远距离射线。","실시간 3D 1대1 · 2대2 · 3대3":"实时3D 1v1 · 2v2 · 3v3","실시간 채팅":"实时聊天","채팅":"聊天","전체 채팅":"全局聊天","방 채팅":"房间聊天","연결 중...":"连接中...","🟢 연결됨":"🟢 已连接","🟡 연결 중...":"🟡 连接中...","연결됨":"已连接","전송":"发送","메시지 입력":"输入消息","메시지 입력 (욕설은 xxxxx 처리)":"输入消息（脏话自动替换为 xxxxx）","전체 채팅 메시지 입력 (욕설은 xxxxx 처리)":"输入全局聊天消息（脏话替换为 xxxxx）","방 채팅 메시지 입력 (욕설은 xxxxx 처리)":"输入房间聊天消息（脏话替换为 xxxxx）","최대 120자 · 욕설은 자동으로 xxxxx 처리됩니다":"最多120字 · 脏话自动替换为 xxxxx","아직 전체 채팅이 없습니다 · 첫 메시지를 남겨 보세요!":"暂无全局聊天 · 来发第一条消息吧！","아직 방 채팅이 없습니다 · 인사해 보세요!":"暂无房间聊天 · 打个招呼吧！","지금은 참가 중인 방이 없습니다":"当前没有加入的房间","너무 빨리 보내고 있어요 · 잠시 후 다시":"发送太快了 · 请稍后再试","🗑️ 메시지 삭제됨":"🗑️ 已删除消息","탭하여 이 메시지 삭제":"点击删除此消息","🗳️ 맵 투표":"🗳️ 地图投票","다음 판 맵을 고르세요":"选择下一局地图","맵을 눌러 투표하세요 · 표 수만큼 % 확률로 추첨!":"点击地图投票 · 按票数%概率抽选！","투표 완료":"已投票","다른 맵을 누르면 변경":"点击其他地图可更改","당첨":"中选","확률로 뽑힘!":"%概率抽中！","표":"票","개 맵":"张地图","방 맵 선택":"选择房间地图","맵 선택 · 21 ARENAS":"选择地图 · 21 ARENAS","팀 인원에 맞는 맵만 고를 수 있어요":"只显示适合当前人数的地图","전용":"专用","곳 중 선택":" 张可选","변경 ▸":"更改 ▸","이 인원에게는 열린 맵이 아닙니다":"该人数不可选择此地图","🔫 무기 바꾸기":"🔫 更换武器","🔫 무기 바꾸기 · 다음 라운드":"🔫 更换武器 · 下一回合","🔫 무기 바꾸기 (다음 라운드)":"🔫 更换武器（下一回合）","무기 적용!":"应用武器！","🔫 무기 교체 완료 · 다음 라운드 적용!":"🔫 武器已更换 · 下一回合生效！","맵 밖으로 나가서 사망!":"离开地图范围而死亡！","🗺️ 맵 선택":"🗺️ 选择地图","🔓 내 전체 무기 즉시 해금 (57종: 기본 48 + OP 9)":"🔓 立即解锁全部武器 (57种: 基础48 + OP 9)","👑 OP 무기 9종은 최고관리자 세션에서 항상 자동 해금 · 일반 48종은 이 기기에 즉시 저장됩니다.":"👑 9把OP武器在最高管理员会话中始终自动解锁 · 48把普通武器立即保存到本设备。","🔓 전체 무기 해금":"🔓 解锁全部武器","🔓 전체 무기 해금 — 내 계정은 이 기기에서 57종(일반 48 + 👑 OP 9) 즉시 해금, 다른 플레이어는 무기 해금이 기기 저장이라 전체 무기 값만큼 열쇠(🔑)로 대신 지급됩니다.":"🔓 解锁全部武器 — 自己的账号在本设备立即解锁57种(普通48 + 👑 OP 9)，其他玩家的解锁保存在各自设备，因此改为发放等值的钥匙(🔑)。","최고관리자만 전체 무기를 해금해 줄 수 있습니다":"只有最高管理员可以解锁全部武器","🔥 실시간 PvP · 맵 투표 · 57종 무기":"🔥 实时PvP · 地图投票 · 57种武器","아레나 선택":"选择竞技场","💬 실시간 채팅":"💬 实时聊天","🌐 전체 채팅":"🌐 全局聊天","🏠 방 채팅":"🏠 房间聊天","최대 120자":"最多120字","욕설은 자동으로 xxxxx 처리됩니다":"脏话自动替换为 xxxxx","맵을 눌러 투표하세요":"点击地图投票","표 수만큼 % 확률로 추첨!":"按票数%概率抽选！","표 수만큼":"票数"}};

  var PATTERNS = [
    { re: /^(\d+)초$/, tr: [], out: {"en": "$1s", "ja": "$1秒", "zh": "$1秒"} },
    { re: /^(\d+) RP 남음$/, tr: [], out: {"en": "$1 RP to go", "ja": "残り $1 RP", "zh": "还差 $1 RP"} },
    { re: /^다음 티어 (.+)$/, tr: [1], out: {"en": "Next tier $1", "ja": "次のティア $1", "zh": "下一段位 $1"} },
    { re: /^승리 (\d+)$/, tr: [], out: {"en": "Wins $1", "ja": "勝利 $1", "zh": "胜场 $1"} },
    { re: /^(\d+)킬$/, tr: [], out: {"en": "$1 kills", "ja": "$1キル", "zh": "$1击杀"} },
    { re: /^#(\d+)위$/, tr: [], out: {"en": "#$1", "ja": "#$1位", "zh": "#$1"} },
    { re: /^(\d+)위$/, tr: [], out: {"en": "#$1", "ja": "$1位", "zh": "#$1"} },
    { re: /^(\d+)대(\d+)$/, tr: [], out: {"en": "$1v$2", "ja": "$1対$2", "zh": "$1v$2"} },
    { re: /^(\d+)대(\d+) 팀전$/, tr: [], out: {"en": "$1v$2 Team Battle", "ja": "$1対$2 チーム戦", "zh": "$1v$2 团队战"} },
    { re: /^탑뷰 (\d+)대(\d+)$/, tr: [], out: {"en": "Top-Down $1v$2", "ja": "トップビュー $1対$2", "zh": "俯视 $1v$2"} },
    { re: /^아군 (\d+)봇 \+ 나 vs 적 (\d+)봇$/, tr: [], out: {"en": "Ally bots $1 + You vs Enemy bots $2", "ja": "味方ボット$1 + 自分 vs 敵ボット$2", "zh": "友军$1个机器人 + 你 vs 敌军$2个机器人"} },
    { re: /^AI (.+)$/, tr: [1], out: {"en": "AI $1", "ja": "AI $1", "zh": "AI $1"} },
    { re: /^(\d) (.+)$/, tr: [2], out: {"en": "$1 $2", "ja": "$1 $2", "zh": "$1 $2"} },
    { re: /^(\d+)종$/, tr: [], out: {"en": "$1 types", "ja": "$1種", "zh": "$1种"} },
    { re: /^해금 (\d+)종$/, tr: [], out: {"en": "Unlocked $1", "ja": "解放 $1種", "zh": "已解锁 $1"} },
    { re: /^잠긴 무기 (\d+)종은 열쇠로 해금$/, tr: [], out: {"en": "$1 locked weapons unlock with Keys", "ja": "未解放の武器$1種はキーで解放", "zh": "$1种未解锁武器可用钥匙解锁"} },
    { re: /^관리자 모드 · 일반 (\d+)종 \+ 👑 전용 (\d+)종 선택 가능 \(∞\)$/, tr: [], out: {"en": "Admin mode · $1 standard + $2 👑 admin-only selectable (∞)", "ja": "管理者モード · 通常$1種 + 👑専用$2種 選択可能 (∞)", "zh": "管理员模式 · 普通$1种 + 👑专属$2种 可选 (∞)"} },
    { re: /^보유 무기 (\d+)종 모두 선택 가능$/, tr: [], out: {"en": "All $1 owned weapons selectable", "ja": "所持武器$1種すべて選択可能", "zh": "已拥有的$1种武器全部可选"} },
    { re: /^잠김 · 열쇠 (\d+)개$/, tr: [], out: {"en": "Locked · $1 Keys", "ja": "ロック · キー$1個", "zh": "未解锁 · $1把钥匙"} },
    { re: /^총 (\d+)명 참가$/, tr: [], out: {"en": "Players: $1", "ja": "合計$1人参加", "zh": "共$1人参加"} },
    { re: /^보유 열쇠 (\d+)개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요$/, tr: [], out: {"en": "Keys held: $1 · Earn keys from wins, quests, and 15 pts in training", "ja": "所持キー $1個 · 勝利・クエスト・訓練場15点でキーを集めよう", "zh": "持有钥匙 $1 把 · 通过胜利、任务、训练场15分积攒钥匙"} },
    { re: /^보유 열쇠 (\d+)개$/, tr: [], out: {"en": "Keys held: $1", "ja": "所持キー $1個", "zh": "持有钥匙 $1把"} }
  ];

  var lang = 'ko';
  var origText = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  var origAttr = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  var mo = null;
  var applying = false;
  var initialized = false;

  function isSupported(c) { return c === 'ko' || c === 'en' || c === 'ja' || c === 'zh'; }
  function has(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }

  function applyPattern(pat, s, depth) {
    var m = pat.re.exec(s);
    if (!m) return null;
    var out = pat.out[lang];
    if (out == null) return null;
    return out.replace(/\$(\d)/g, function (_, d) {
      var i = parseInt(d, 10);
      var v = m[i] == null ? '' : m[i];
      if (pat.tr && pat.tr.indexOf(i) >= 0) {
        var tv = translateCore(v, depth + 1);
        if (tv != null) v = tv;
      }
      return v;
    });
  }

  function translateCore(s, depth) {
    var d = DICT[lang];
    if (!d) return null;
    if (has(d, s)) return d[s];
    if (depth < 3) {
      for (var i = 0; i < PATTERNS.length; i++) {
        var r = applyPattern(PATTERNS[i], s, depth);
        if (r != null) return r;
      }
    }
    if (depth < 3 && s.indexOf(' · ') >= 0) {
      var tail = '';
      var s2 = s;
      if (/ ·$/.test(s2)) { tail = ' ·'; s2 = s2.slice(0, -2); }
      var parts = s2.split(' · ');
      var changed = false;
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        if (!p || !KR_RE.test(p)) continue;
        var pr = translateCore(p, depth + 1);
        if (pr != null && pr !== p) { parts[j] = pr; changed = true; }
      }
      if (changed) return parts.join(' · ') + tail;
    }
    return null;
  }

  // Public translator: t('한국어 원문') → current language string (falls back to input).
  function t(s) {
    if (lang === 'ko' || s == null) return s;
    var core = String(s).replace(/\s+/g, ' ').trim();
    if (!core || !KR_RE.test(core)) return s;
    var r = translateCore(core, 0);
    return r == null ? s : r;
  }

  function translateText(node) {
    var cur = node.nodeValue || '';
    if (lang === 'ko') {
      var o = origText ? origText.get(node) : undefined;
      if (o !== undefined) { if (cur !== o) node.nodeValue = o; origText['delete'](node); }
      return;
    }
    var orig = (origText && origText.has(node)) ? origText.get(node) : cur;
    if (!orig) return;
    var m = orig.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var lead = m[1], tail = m[3];
    var core = m[2].replace(/\s+/g, ' ');
    if (!core || !KR_RE.test(core)) {
      if (origText && origText.has(node) && cur !== orig) node.nodeValue = orig;
      return;
    }
    var res = translateCore(core, 0);
    if (res == null) {
      if (origText && origText.has(node) && cur !== orig) { node.nodeValue = orig; origText['delete'](node); }
      return;
    }
    if (origText && !origText.has(node)) origText.set(node, orig);
    var out = lead + res + tail;
    if (cur !== out) node.nodeValue = out;
  }

  function translateAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    var store = origAttr ? origAttr.get(el) : null;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      var cur = el.getAttribute(a);
      if (cur == null) continue;
      var orig = (store && has(store, a)) ? store[a] : cur;
      if (lang === 'ko') {
        if (store && has(store, a)) { if (cur !== orig) el.setAttribute(a, orig); delete store[a]; }
        continue;
      }
      var core = orig.replace(/\s+/g, ' ').trim();
      if (!core || !KR_RE.test(core)) continue;
      var res = translateCore(core, 0);
      if (res == null) continue;
      if (!store) { store = {}; if (origAttr) origAttr.set(el, store); }
      if (!has(store, a)) store[a] = orig;
      if (cur !== res) el.setAttribute(a, res);
    }
  }

  var SKIP_SEL = 'script,style,noscript,textarea,svg,[data-no-i18n]';

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var el = root.nodeType === 1 ? root : null;
    if (el && el.closest && el.closest(SKIP_SEL)) return;
    if (el) translateAttrs(el);
    if (el && el.querySelectorAll) {
      var els = el.querySelectorAll('[aria-label],[title],[placeholder],[alt]');
      for (var i = 0; i < els.length; i++) {
        if (els[i].closest && els[i].closest(SKIP_SEL)) continue;
        translateAttrs(els[i]);
      }
    }
    if (typeof document === 'undefined' || !document.createTreeWalker) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || (p.closest && p.closest(SKIP_SEL))) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }, false);
    var n, buf = [];
    while ((n = w.nextNode())) buf.push(n);
    for (var j = 0; j < buf.length; j++) translateText(buf[j]);
  }

  function applyAll() {
    if (!document.body) return;
    applying = true;
    try { walk(document.body); } catch (e) {}
    if (mo) { try { mo.takeRecords(); } catch (e2) {} }
    applying = false;
  }

  /* ---------- settings modal language row (injected when the modal opens) ---------- */
  function langButtonsHtml(cls) {
    var h = '';
    for (var i = 0; i < LANGS.length; i++) {
      var L = LANGS[i];
      h += '<button type="button" class="' + cls + (L.code === lang ? ' on' : '') + '" data-lang="' + L.code + '" aria-pressed="' + (L.code === lang ? 'true' : 'false') + '">' + FLAGS[L.code] + '<span>' + L.name + '</span></button>';
    }
    return h;
  }

  function bindLangButtons(scope) {
    if (!scope || !scope.querySelectorAll) return;
    var bs = scope.querySelectorAll('[data-lang]');
    for (var i = 0; i < bs.length; i++) {
      if (bs[i].__raLangBound) continue;
      bs[i].__raLangBound = true;
      bs[i].addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        setLang(this.getAttribute('data-lang'));
        closePicker();
      });
    }
  }

  function enhance() {
    // Settings modal — add the 4-language row right after the aim sensitivity row.
    var mc = document.getElementById('modalCard');
    if (mc && mc.children.length && !document.getElementById('setLangRow')) {
      var anchor = mc.querySelector('#setSens');
      if (anchor) {
        var row = document.createElement('div');
        row.className = 'set-row';
        row.id = 'setLangRow';
        row.setAttribute('data-no-i18n', '');
        row.innerHTML = '<div class="sl"><b>🌐 ' + LANG_LABEL[lang] + '</b><span>한국어 · English · 日本語 · 中文</span></div>' +
          '<div class="lang-seg">' + langButtonsHtml('lang-seg-btn') + '</div>';
        var host = anchor.closest ? (anchor.closest('.set-row') || anchor.parentNode) : anchor.parentNode;
        if (host && host.parentNode) host.parentNode.insertBefore(row, host.nextSibling);
        bindLangButtons(row);
      }
    }
    // Language picker sheet
    var card = document.getElementById('langCard');
    if (card && !card.__filled) {
      card.__filled = true;
      card.innerHTML = '<div class="lang-head"><b>🌐 ' + LANG_LABEL[lang] + '</b><button type="button" class="lang-x" id="langClose" aria-label="Close">✕</button></div>' +
        '<div class="lang-list">' + langButtonsHtml('lang-opt') + '</div>';
      bindLangButtons(card);
      var x = document.getElementById('langClose');
      if (x) x.addEventListener('click', closePicker);
    } else if (card) {
      // refresh active state + title
      var head = card.querySelector('.lang-head b');
      if (head) head.textContent = '🌐 ' + LANG_LABEL[lang];
      bindLangButtons(card);
      var bs = card.querySelectorAll('.lang-opt');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-lang') === lang);
    }
    // Header globe buttons active-state hint
    var gb = document.querySelectorAll('.lang-btn');
    for (var g = 0; g < gb.length; g++) gb[g].setAttribute('data-lang-cur', lang);
  }

  function openPicker() {
    var m = document.getElementById('langModal');
    if (!m) return;
    enhance();
    m.classList.remove('hidden');
  }
  function closePicker() {
    var m = document.getElementById('langModal');
    if (m) m.classList.add('hidden');
  }

  function onMutations(muts) {
    if (applying) return;
    applying = true;
    try {
      if (lang !== 'ko' && muts && muts.length) {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === 'childList') {
            for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
          } else if (m.type === 'characterData') {
            if (origText) origText['delete'](m.target);
            translateText(m.target);
          } else if (m.type === 'attributes') {
            translateAttrs(m.target);
          }
        }
      }
      enhance();
    } catch (e) {}
    if (mo) { try { mo.takeRecords(); } catch (e2) {} }
    applying = false;
  }

  function startObserver() {
    if (mo || typeof MutationObserver === 'undefined' || !document.body) return;
    mo = new MutationObserver(onMutations);
    mo.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS
    });
  }

  function updateHtmlLang() {
    var el = document.documentElement;
    if (!el) return;
    el.setAttribute('lang', lang === 'zh' ? 'zh-CN' : lang);
    el.setAttribute('data-lang', lang);
  }

  function setLang(code, silent) {
    if (!isSupported(code)) code = 'ko';
    lang = code;
    try { localStorage.setItem(STORE_KEY, code); } catch (e) {}
    try { sessionStorage.setItem(STORE_KEY, code); } catch (e2) {}
    updateHtmlLang();
    applyAll();
    enhance();
    if (!silent) { try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('ui'); } catch (e3) {} }
    try { window.dispatchEvent(new CustomEvent('ra:langchange', { detail: { lang: lang } })); } catch (e4) {}
    return lang;
  }

  function readSaved() {
    try { var v = localStorage.getItem(STORE_KEY); if (v) return v; } catch (e) {}
    try { var s = sessionStorage.getItem(STORE_KEY); if (s) return s; } catch (e2) {}
    return null;
  }

  function detect() {
    var saved = readSaved();
    if (saved && isSupported(saved)) return saved;
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'ko'];
    for (var i = 0; i < list.length; i++) {
      var nl = String(list[i] || '').toLowerCase();
      if (nl.indexOf('ko') === 0) return 'ko';
      if (nl.indexOf('ja') === 0) return 'ja';
      if (nl.indexOf('zh') === 0) return 'zh';
      if (nl.indexOf('en') === 0) return 'en';
    }
    return 'ko';
  }

  function injectCSS() {
    if (document.getElementById('raI18nStyle')) return;
    var st = document.createElement('style');
    st.id = 'raI18nStyle';
    st.textContent = [
      '.lang-btn{font-size:15px;line-height:1;padding:0;min-width:0}',
      '.lang-btn::after{content:attr(data-lang-cur);position:absolute;transform:translate(11px,9px);font-size:7px;font-weight:800;letter-spacing:.3px;color:var(--blue-d);opacity:.9}',
      '.lang-btn{position:relative}',
      '.lang-seg{display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end;max-width:230px}',
      '.lang-flag{width:20px;height:13.5px;flex:none;display:block;border-radius:3px;overflow:hidden}',
      '.lang-seg-btn{display:inline-flex;align-items:center;gap:4px;font-family:inherit;font-size:11.5px;font-weight:700;padding:5px 8px;border-radius:10px;border:2px solid var(--ink);background:#fff;color:var(--ink);cursor:pointer;line-height:1.15;white-space:nowrap}',
      '.lang-seg-btn.on{background:linear-gradient(180deg,#fff3b0,#ffd84d)}',
      '#langModal{position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,22,40,.55);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}',
      '#langModal.hidden{display:none}',
      '.lang-card{width:100%;max-width:340px;background:linear-gradient(180deg,#ffffff,#eef7ff);border:3px solid var(--ink);border-radius:22px;box-shadow:0 10px 0 rgba(27,43,69,.35),0 24px 50px rgba(0,0,0,.4);padding:16px 14px 14px}',
      '.lang-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}',
      '.lang-head b{font-family:"Do Hyeon","Pretendard",sans-serif;font-weight:400;font-size:22px;color:var(--ink)}',
      '.lang-x{width:36px;height:36px;border-radius:12px;border:2.5px solid var(--ink);background:#fff;font-size:16px;font-weight:800;color:var(--ink);cursor:pointer}',
      '.lang-list{display:flex;flex-direction:column;gap:8px}',
      '.lang-opt{display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px;border-radius:14px;border:2.5px solid var(--ink);background:#fff;font-family:inherit;font-size:16px;font-weight:800;color:var(--ink);cursor:pointer;text-align:left}',
      '.lang-opt .lang-flag{width:26px;height:17.5px}',
      '.lang-opt.on{background:linear-gradient(180deg,#fff3b0,#ffd84d)}',
      '.lang-opt.on::after{content:"✓";margin-left:auto;font-size:16px}',
      'html[data-lang="en"] .mlp-w.selected::after{content:"Equip"}',
      'html[data-lang="ja"] .mlp-w.selected::after{content:"装備"}',
      'html[data-lang="zh"] .mlp-w.selected::after{content:"装备"}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  function bindHeaderButtons() {
    var bs = document.querySelectorAll('.lang-btn');
    for (var i = 0; i < bs.length; i++) {
      if (bs[i].__raLangBound) continue;
      bs[i].__raLangBound = true;
      bs[i].addEventListener('click', function (ev) {
        ev.preventDefault();
        try { if (RA.Sfx && RA.Sfx.play) RA.Sfx.play('ui'); } catch (e) {}
        openPicker();
      });
    }
    var m = document.getElementById('langModal');
    if (m && !m.__raBound) {
      m.__raBound = true;
      m.addEventListener('click', function (ev) { if (ev.target === m) closePicker(); });
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;
    lang = detect();
    updateHtmlLang();
    injectCSS();
    bindHeaderButtons();
    if (document.body) {
      applying = true;
      try { if (lang !== 'ko') walk(document.body); } catch (e) {}
      applying = false;
    }
    startObserver();
    enhance();
  }

  RA.I18n = {
    LANGS: LANGS,
    getLang: function () { return lang; },
    setLang: setLang,
    t: t,
    detect: detect,
    apply: applyAll,
    openPicker: openPicker,
    closePicker: closePicker,
    init: init,
    translateTree: function (root) { var a = applying; applying = true; try { walk(root); } catch (e) {} applying = a; }
  };

  init();
})(window.RA);
