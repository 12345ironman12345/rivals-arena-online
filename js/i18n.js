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

  var DICT = {"en":{"게스트":"Guest","로그아웃":"Log Out","계정":"Account","설정":"Settings","닉네임":"Nickname","닉네임 미설정":"No nickname","닉네임 설정":"Set Nickname","닉네임을 입력하세요":"Enter a nickname","닉네임 저장 · 랭킹 참여":"Save Nickname · Join Ranking","1~16자 · 전 세계 랭킹에 표시":"1–16 chars · shown on global ranking","계속 플레이":"Continue Playing","로그인 · 회원가입":"Log In · Sign Up","관리자 로그인":"Admin Login","최고관리자 비밀번호":"Owner admin password","관리자 비밀번호":"Admin password","👑 로그인 · 이 기기에 자동 저장":"👑 Log In · Auto-save on this device","로그인하면 이 기기에 30일 동안 유지되며, 새로고침해도":"Stays signed in on this device for 30 days, and even after refreshing","로그아웃 버튼을 누르기 전까지 자동 로그인":"auto-login until you press Log Out","됩니다.":".","전투 치트 · 배율은 항상":"Combat cheats & multipliers always start","기본 OFF":"OFF by default","로 시작합니다.":".","← 돌아가기":"← Back","👑 관리자 설정":"👑 Admin Settings","온라인 프로필":"Online Profile","🟢 Supabase 온라인 서버 연결됨":"🟢 Supabase online server connected","전 세계 랭킹 · 자동 동기화":"Global ranking · Auto sync","💾 이 기기에 자동 저장됨 · 아이디 · 닉네임이 이 브라우저에 계속 유지됩니다":"💾 Auto-saved on this device · Your ID & nickname stay in this browser","순위 집계 전 · RP 0":"Not ranked yet · RP 0","순위 집계 전":"Not ranked yet","💠 리바":"💠 Riva","리바(💠)":"Riva (💠)","리바":"Riva","열쇠":"Keys","열쇠(🔑)":"Keys (🔑)","열쇠(🔑)만":"Keys (🔑) only","열쇠(🔑)만 지급":"Keys (🔑) only rewards","보유 리바 💠 · 열쇠 🔑":"Riva 💠 · Keys 🔑","플레이":"Play","무기고":"Armory","퀘스트":"Quests","온라인":"Online","무기":"Weapon","스킨":"Skin","아바타":"Avatar","랭크":"Rank","완료":"Done","확인":"OK","취소":"Cancel","닫기":"Close","열기":"Open","열쇠 +2":"Keys +2","열쇠 +3":"Keys +3","열쇠 +4":"Keys +4","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 48종 무기로 20개 아레나를 지배하라!":"From 1v1 Duels to 3v3 Team Battles, Free-For-All and Mega Boss Raids — dominate 20 arenas with 48 weapons!","클래식 차콜":"Classic Charcoal","장착 무기":"Weapon","브론즈":"Bronze","실버":"Silver","골드":"Gold","플래티넘":"Platinum","다이아":"Diamond","마스터":"Master","챔피언":"Champion","만렙":"MAX","만렙 MAX":"MAX Level","다음 티어":"Next tier","RP 남음":"RP to go","최고 티어 달성 · CHAMPION":"Top tier reached · CHAMPION","관리자 모드 · 최고 티어 달성 · ∞":"Admin mode · Top tier reached · ∞","모드 선택":"Mode Select","팀 인원":"Team Size","맵 선택":"Select Map","AI 난이도":"AI Difficulty","AI":"AI","쉬움":"Easy","보통":"Normal","어려움":"Hard","프로":"Pro","전투 시작":"Start Battle","훈련 시작":"Start Training","무기 로드아웃":"Weapon Loadout","4-SLOT · 무기고에서 교체":"4-SLOT · Change in Armory","커리어":"Career","총 처치":"Total Kills","헤드샷":"Headshots","최다 연승":"Best Streak","훈련장 전용 맵":"Training-only map","60초 · 무한 탄약 · 정지/이동 표적":"60s · Infinite ammo · Still & moving targets","사격 훈련장":"Shooting Range","60초 에임 트레이닝":"60-second aim training","사격 훈련장 · 60초 에임 트레이닝":"Shooting Range · 60-second aim training","1대1 듀얼":"1v1 Duel","AI 라이벌과 5선승 승부":"First to 5 wins vs an AI rival","팀전":"Team Battle","3대3 팀전":"3v3 Team Battle","아군":"Ally","개인전 FFA":"Free For All","나 vs AI 5명 각자전":"You vs 5 AI · everyone for themselves","마지막 생존자 승리":"Last survivor wins","5선승":"First to 5","메가 보스전":"Mega Boss Raid","거대 보스 1기와 1대1":"1v1 vs a giant boss","연사·돌진 패턴":"Rapid-fire & charge patterns","격파 시 열쇠":"Keys on defeat","탑뷰 아레나":"Top-Down Arena","조감 시점 아레나 슈터":"Bird's-eye arena shooter","훈련장":"Training","👑 1대10 무쌍":"👑 1v10 Rampage","1대1 또는 3대3 1승":"Win a 1v1 or 3v3","1대1":"1v1","2대2":"2v2","3대3":"3v3","4대4":"4v4","5대5":"5v5","1대1 · 3대3":"1v1 · 3v3","저격":"Sniper","아레나":"Arena","우주선":"Starship","창고":"Warehouse","도심 옥상":"Rooftop","사막 유적":"Desert Ruins","설원 기지":"Snow Base","용암 캐니언":"Lava Canyon","놀이터":"Playground","중세 성곽":"Medieval Castle","지하철역":"Subway Station","항구":"Harbor","스타디움":"Stadium","도서관":"Library","공장":"Factory","고대 신전":"Ancient Temple","오락실":"Arcade","협곡":"Canyon","쇼핑몰":"Mall","도장":"Dojo","궤도 정거장":"Orbital Station","옥상":"Rooftop","사막":"Desert","설원":"Snowfield","용암":"Lava","성곽":"Castle","지하철":"Subway","구장":"Stadium","신전":"Temple","궤도":"Orbit","대칭형 · 중앙 고지":"Symmetric · Center high ground","근접전 · 에너지 코어":"Close quarters · Energy core","장거리 · 엄폐물":"Long range · Cover","황금빛 노을 · 스카이라인":"Golden sunset · Skyline","사막 · 중앙 아치":"Desert · Center arch","설원 · 레이더 고지":"Snowfield · Radar ridge","용암 · 중앙 다리":"Lava · Center bridge","미끄럼틀 · 개방형":"Slides · Open layout","성채 · 중앙 다리":"Fortress · Center bridge","대합실 · 중앙 승강장":"Concourse · Center platform","컨테이너 · 크레인":"Containers · Cranes","잔디 구장 · 골대":"Grass field · Goals","서가 · 중앙 아트리움":"Bookshelves · Center atrium","컨베이어 · 캣워크":"Conveyors · Catwalks","계단 피라미드 · 연못":"Stepped pyramid · Pond","네온 홀 · 상품 무대":"Neon hall · Prize stage","메사 고지 · 장거리 사선":"Mesa high ground · Long sightlines","2층 발코니 · 에스컬레이터":"2F balconies · Escalators","다다미 · 낮은 엄폐물":"Tatami · Low cover","반응로 · 관측 데크":"Reactor · Observation deck","돌격소총":"Assault Rifle","스나이퍼":"Sniper","샷건":"Shotgun","카타나":"Katana","나이프":"Knife","수류탄":"Grenade","기관단총":"SMG","리볼버":"Revolver","미니건":"Minigun","활":"Bow","로켓 런처":"Rocket Launcher","레일건":"Railgun","권총":"Pistol","3점사 소총":"Burst Rifle","데저트 이글":"Desert Eagle","석궁":"Crossbow","신호탄":"Flare","빙결총":"Freeze Gun","해머":"Hammer","플라즈마 라이플":"Plasma Rifle","쌍권총":"Dual Pistols","더블배럴 샷건":"Double Barrel","자동 샷건":"Auto Shotgun","기관총":"LMG","반자동 스나이퍼":"Auto Sniper","도끼":"Axe","화염방사기":"Flamethrower","레이저빔":"Laser","소음기 권총":"Silenced Pistol","전술 소총":"Tactical AR","AK 라이플":"AK Rifle","펌프 샷건":"Pump Shotgun","소드오프":"Sawed-Off","레일 피스톨":"Rail Pistol","아이스 스태프":"Ice Staff","플라즈마 캐논":"Plasma Cannon","수리검":"Shuriken","야구 방망이":"Baseball Bat","카빈":"Carbine","스카우트 라이플":"Scout Rifle","벡터 SMG":"Vector SMG","스트라이커 샷건":"Striker Shotgun","헌팅 라이플":"Hunting Rifle","마체테":"Machete","테슬라 코일":"Tesla Coil","유탄 발사기":"Grenade Launcher","번개 레일건":"Thunder Railgun","메가 폭발 런처":"Mega Burst Launcher","골든 미니건":"Golden Minigun","광선검":"Lightsaber","블랙홀 수류탄":"Black Hole Grenade","플라즈마 권총":"Plasma Pistol","초토화":"Annihilator","궤도 레이저":"Orbital Laser","별빛 블래스터":"Star Blaster","전체":"All","돌격":"Assault","기관":"MG","근접":"Melee","특수":"Special","👑 전용":"👑 Admin-only","주무기":"Primary","보조무기":"Secondary","근접무기":"Melee","유틸리티":"Utility","일반":"Common","희귀":"Rare","영웅":"Epic","전설":"Legendary","클래식":"Classic","네온 시안":"Neon Cyan","크림슨 퓨리":"Crimson Fury","골드 크라운":"Gold Crown","사이버 퍼플":"Cyber Purple","아이스 크리스탈":"Ice Crystal","선셋 오렌지":"Sunset Orange","에메랄드 베놈":"Emerald Venom","미드나잇 스텔스":"Midnight Stealth","레인보우 프리즘":"Rainbow Prism","제식 기본 도색":"Standard issue paint","일렉트릭 시안 발광":"Electric cyan glow","핏빛 크림슨 에디션":"Blood crimson edition","챔피언 전용 골드":"Champion's gold","네온 퍼플 홀로그램":"Neon purple hologram","빙결 결정 코팅":"Frozen crystal coating","노을빛 오렌지 그라데이션":"Sunset orange gradient","독성 에메랄드 발광":"Toxic emerald glow","심야 전술 블랙아웃":"Midnight tactical blackout","무지갯빛 프리즘 코팅":"Iridescent prism coating","원샷 헤드샷":"One-shot headshot","4.4배 스코프":"4.4× scope","헤어 / 모자":"Hair / Hats","복장":"Outfits","표정 / 바이저":"Face / Visor","기본":"Default","캡 모자":"Cap","비니":"Beanie","헤드셋":"Headset","고글":"Goggles","시안 테크":"Cyan Tech","크림슨 스트리트":"Crimson Street","화이트 클린":"White Clean","골드 엘리트":"Gold Elite","미드나잇 퍼플":"Midnight Purple","미소":"Smile","진지":"Serious","쿨 선글라스":"Cool Shades","사이버 바이저":"Cyber Visor","네온 글로우":"Neon Glow","스킨 상자":"Skin Crate","열쇠 상자":"Key Crate","확률":"Odds","희귀 스킨":"Rare Skin","영웅 스킨":"Epic Skin","전설 스킨":"Legendary Skin","무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급이 들어 있습니다.":"Guaranteed weapon skin! Includes Rare, Epic, and Legendary tiers.","무기 스킨 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)":"Weapon skins or bonus Keys in one go! (No Riva inside)","열쇠(🔑)로 새로운 무기를 해금하고, 리바(💠 · 관리자 지급 전용)로 무기 스킨과 아바타를 바꿔 보세요. 스킨은 3D 무기 모델과 탄환·칼날 이펙트에 적용됩니다.":"Unlock new weapons with Keys (🔑), and customize weapon skins and avatars with Riva (💠 · admin-granted only). Skins apply to 3D weapon models and bullet/blade effects.","스킨과 아바타 아이템은 리바(💠 · 관리자 지급 전용)로 해금됩니다 · 무기는 퀘스트(+1🔑)와 승리(+1🔑)로 모은 열쇠로 해금 · 상자에서 희귀~전설 스킨을 언박싱!":"Skins and avatars unlock with Riva (💠 · admin-granted only) · Weapons unlock with Keys from quests (+1🔑) and wins (+1🔑) · Unbox Rare–Legendary skins from crates!","무기 · 스킨":"Weapons · Skins","상자":"Crates","내 4칸 로드아웃":"My 4-Slot Loadout","4칸 로드아웃":"4-Slot Loadout","4-SLOT LOADOUT · 슬롯을 탭하면 필터":"4-SLOT LOADOUT · Tap a slot to filter","슬롯을 탭하면 필터":"Tap a slot to filter","필터":"Filter","필터 중":"Filtering","다시 탭하면 해제":"tap again to clear","장착 중":"Equipped","장착":"Equip","장착됨":"Equipped","해금":"Unlock","공격력":"Attack","탄창":"Magazine","연사":"Fire Rate","데미지":"Damage","사거리":"Range","범위":"Radius","줌":"Zoom","초고속":"Ultra fast","빠름":"Fast","강한 한 방":"Heavy hitter","보유 열쇠 5개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요":"Keys held: 5 · Earn keys from wins, quests, and 15 pts in training","일일 퀘스트":"Daily Quests","도전 퀘스트":"Challenge Quests","1회 한정":"One-time","오늘 완료":"Done Today","받을 수 있는 보상":"Rewards Ready","적 5명 처치":"Eliminate 5 enemies","헤드샷 3회":"3 Headshots","칼찌(뒤치기) 1회":"1 Backstab","점프패드 5회 사용":"Use jump pads 5 times","무기 3종 이상 사용하기":"Use 3+ different weapons","사격 훈련장 15점 달성":"Score 15 in the shooting range","서로 다른 맵 4곳 플레이":"Play 4 different maps","적 25명 처치":"Eliminate 25 enemies","스킨 또는 아바타 1개 구매":"Buy 1 skin or avatar","보상 받기":"Claim Reward","완료!":"Done!","일일 퀘스트는 매일 자정에 새로 열리고, 도전 퀘스트는 한 번만 달성하는 큰 목표입니다. 보상은":"Daily quests reset at midnight; challenge quests are one-time big goals. Rewards are","만 지급됩니다 — 일일":" only — daily","· 도전":"· challenge","로 무기를 해금하세요!":" to unlock weapons!","일일 퀘스트는 매일 자정(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!":"Daily quests reset at midnight (KST) · Earn Keys from quests, wins, and 15 pts in training!","조준 감도":"Aim Sensitivity","마우스 · 터치 드래그 민감도":"Mouse & touch drag sensitivity","사운드":"Sound","효과음 켜기 / 끄기":"Sound effects on / off","PC 수동 조준":"PC Manual Aim","키보드 · 마우스에서는 오토 조준과 자동 사격이 꺼집니다":"Auto-aim and auto-fire are disabled on keyboard & mouse","PC 수동 조준 · 오토 OFF":"PC Manual Aim · Auto OFF","자동 사격":"Auto Fire","조준선에 적이 들어오면 자동으로 사격":"Fires automatically when an enemy enters the crosshair","내 계정":"My Account","현재 상태 ·":"Status ·","이동 ·":"Move ·","마우스":"Mouse","조준(오토 OFF) ·":"Aim (Auto OFF) ·","좌클릭":"Left click","사격 ·":"Fire ·","우클릭":"Right click","점프 ·":"Jump ·","대시 ·":"Dash ·","슬라이드 ·":"Slide ·","재장전 ·":"Reload ·","Q/E · 휠":"Q/E · Wheel","4칸 순환 ·":"cycle 4 slots ·","로드아웃 무기":"Loadout Weapons","WASD 이동 · 마우스 조준 · 좌클릭 사격 · 우클릭 ADS · Space 점프 · Shift 대시 · C 슬라이드 · R 재장전 · Tab 전적표 · T 댄스 · 1~4 또는 Q/E · 휠로 로드아웃 무기 교체":"WASD move · Mouse aim · Left click fire · Right click ADS · Space jump · Shift dash · C slide · R reload · Tab scoreboard · T dance · 1–4 or Q/E · wheel to switch loadout weapons","일시정지":"Paused","계속하기":"Resume","기권 · 로비로":"Forfeit · To Lobby","기권 · 포기":"Forfeit · Give Up","훈련 종료":"End Training","온라인 방 대결":"Online Room Match","온라인 도전장":"Online Challenge","판마다 고르기":"Pick every match","출격 전 4칸 무기 선택":"Choose 4 weapons before deploy","출격하기!":"Deploy!","출격 로드아웃 선택":"Select deploy loadout","무기 슬롯":"Weapon slots","매치 로드아웃":"Match Loadout","함께 겨루는 실시간 랭킹":"Real-time global ranking","전체 랭킹 · 1대1 도전장 · 방 코드 실시간 점수 대결. 주소만 공유하면 친구도 같은 서버에서 함께 겨룹니다. 보상은":"Global ranking · 1v1 challenges · room code score matches. Share the link and friends join the same server. Rewards are","지급됩니다 —":" awarded —","는 관리자 지급 전용입니다.":" is admin-granted only.","내 순위":"My Rank","온라인 승리":"Online Wins","🏆 닉네임만 정하면 전 세계 랭킹에 바로 올라가요":"🏆 Just set a nickname to join the global ranking","가입·로그인 없이 바로 플레이! 닉네임을 정하면 매 경기 기록(RP · 승리 · 킬)이 온라인 랭킹에 자동 저장됩니다.":"Play right away with no sign-up! Set a nickname and every match (RP · wins · kills) is saved to the online ranking.","🏆 랭킹":"🏆 Ranking","⚔️ 1대1 도전장":"⚔️ 1v1 Challenge","🎮 방 코드 대결":"🎮 Room Code Match","1대1 도전장":"1v1 Challenge","방 코드 대결":"Room Code Match","온라인 랭킹판":"Online Leaderboard","RP 랭킹":"RP Ranking","승리":"Wins","킬":"Kills","도전 승리":"Duel Wins","로그인하면 내 순위가 여기에 표시됩니다":"Log in to see your rank here","아직 랭킹에 없어요":"Not on the ranking yet","한 판만 플레이하면 기록이 올라갑니다":"Play one match to post a score","아직 참가한 플레이어가 없습니다.":"No players yet.","첫 번째 주인공이 되어 보세요!":"Be the first champion!","불러오는 중...":"Loading...","🔄 새로고침":"🔄 Refresh","온라인 랭킹":"Online ranking","온라인 연결됨":"Online connected","실시간 전 세계 랭킹":"Real-time global ranking","닉네임만 정하면 자동 동기화":"Auto-sync with just a nickname","— 같은 맵·규칙으로 기록 대결":"— Score duel on the same map & rules","비동기 도전장은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"Async challenges open in the next update. For now, 🌐 the global ranking runs live.","지금은 🏆 랭킹 탭에서 전 세계 순위를 확인하고, 닉네임을 정하면 매 경기 기록이 자동으로 올라갑니다.":"Check the 🏆 Ranking tab for global standings — set a nickname and each match posts automatically.","— 친구와 실시간 점수 경쟁":"— Real-time score race with friends","방 코드 실시간 대결은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"Real-time room matches open in the next update. For now, 🌐 the global ranking runs live.","나":"Me","계정 로그인":"Account login","🟢 서버 연결됨":"🟢 Server connected","🌐 Supabase 온라인 연결됨":"🌐 Supabase online connected","나 vs AI 5명":"You vs 5 AI","선착 5킬/5선승":"First to 5 kills / 5 rounds","1대1 레이드":"1v1 Raid","보상은 열쇠(🔑)만 지급":"Keys (🔑) only rewards","가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.":"No sign-up or login needed. Just set a nickname and each match (RP · wins · kills) saves automatically to the global ranking under this browser's player ID.","플레이어":"Player","선수":"Player","불러오는 중":"Loading","댄스":"Dance","댄스 (T)":"Dance (T)","관전 중":"Spectating","다음 아군":"Next ally","다음 아군 보기":"View next ally","재장전":"Reload","🕺 티배깅!":"🕺 T-Bagging!","∞ 무한 탄약":"∞ Infinite Ammo","👑 관리자 치트":"👑 Admin Cheats","모두 OFF":"All OFF","🛡️ 무적":"🛡️ God Mode","💥 원샷 원킬":"💥 One-Shot","♾️ 무한탄약":"♾️ Infinite Ammo","⚡ 이동속도":"⚡ Move Speed","🦘 점프력":"🦘 Jump Power","적 전원 처치":"Kill All Enemies","HP 150 회복":"Heal HP 150","관리자가 직접 켤 때만 작동 · 로그아웃·매치 시작 시 모두 OFF":"Only works when the admin turns it on · All OFF on logout or match start","아군을 지원 중...":"Supporting allies...","전적표":"Scoreboard","보스 체력":"Boss HP","사격":"Fire","조준":"Aim","점프":"Jump","대시":"Dash","슬라이드":"Slide","훈련장 · 점수":"Training · Score","Tab 길게 누르거나 버튼으로 열고 닫습니다":"Hold Tab or use the button to open / close","무한 탄약":"Infinite Ammo","훈련 결과":"Training Results","로비로":"To Lobby","재대결":"Rematch","다시 도전":"Try Again","최고 기록":"Best Record","명중률":"Accuracy","명중":"Hits","발사":"Shots","점수":"Score","획득 열쇠":"Keys Earned","처치":"Kills","사망":"Deaths","피해량":"Damage","라운드 승리":"Round Won","라운드 패배":"Round Lost","메가 보스 격파! · 열쇠 보상 획득":"Mega Boss defeated! · Key reward earned","메가 보스에게 패배...":"Defeated by the Mega Boss...","승리!":"Victory!","패배":"Defeat","더블 킬":"Double Kill","트리플 킬":"Triple Kill","쿼드라 킬":"Quadra Kill","언스토퍼블!":"Unstoppable!","☢️ 초토화":"☢️ Annihilator","퀘스트 보상 수령! +":"Quest reward claimed! +","👑 최고관리자":"👑 Owner Admin","🛡️ 부관리자":"🛡️ Sub-Admin","📊 통계·공지":"📊 Stats · Notice","👥 유저 관리":"👥 Players","🛡️ 치트·무기":"🛡️ Cheats · Weapons","🙂 내 프로필":"🙂 My Profile","🚪 관리자 로그아웃":"🚪 Admin Logout","통계 불러오는 중...":"Loading stats...","총 유저":"Total Users","24시간 활성":"Active 24h","차단":"Banned","최고 RP":"Top RP","총 판수":"Total Matches","총 킬":"Total Kills","평균 RP":"Avg RP","👑 최고 RP 플레이어":"👑 Top RP Player","💠 총 리바":"💠 Total Riva","🔑 총 열쇠":"🔑 Total Keys","총 승리":"Total Wins","전체 공지 문구":"Global Notice Text","로비 상단에 공지 배너 표시":"Show notice banner at top of lobby","공지 스타일":"Notice Style","일반 파랑":"Normal Blue","이벤트 노랑":"Event Yellow","주의 주황":"Caution Orange","긴급 빨강":"Urgent Red","🚨 긴급 팝업 배너 (새 공지 1회 크게 표시)":"🚨 Urgent popup banner (show a new notice big once)","공지 미리보기":"Notice Preview","상점 가격 배율":"Shop Price Multiplier","1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)":"1.00 = normal · 0.80 = 20% off (0.10 ~ 5.00)","🛡️ 부관리자는":"🛡️ Sub-admins can only change","공지 문구 · 배너 표시":"notice text · banner toggle","상점 배율 · 공지 스타일 · 팝업 · 열쇠/리바 지급 · RP 수정 · 초기화/삭제 · 부관리자 임명은 최고관리자 전용입니다.":"Shop multiplier · notice style · popup · key/riva grants · RP edit · reset/delete · sub-admin appointment are owner-admin only.","💾 설정 저장":"💾 Save Settings","🔄 통계 · 유저 새로고침":"🔄 Refresh Stats & Players","닉네임 검색":"Search nickname","검색 결과가 없습니다.":"No search results.","아직 등록된 플레이어가 없습니다.":"No players registered yet.","검색 결과":"search results","🔄 플레이어 새로고침":"🔄 Refresh Players","🚫 차단됨":"🚫 Banned","승":"W","패":"L","💾 저장":"💾 Save","✏️ 수정":"✏️ Edit","↺ 초기화":"↺ Reset","✅ 차단해제":"✅ Unban","🚫 차단":"🚫 Ban","🗑️ 삭제":"🗑️ Delete","🛡️ 부관리자 해제":"🛡️ Remove Sub-Admin","🛡️ 부관리자 임명":"🛡️ Appoint Sub-Admin","✏️ 닉네임 수정":"✏️ Edit Nickname","⚡ 전투 치트는":"⚡ Combat cheats are","기본 전부 OFF":"all OFF by default","· 새로고침하거나 로그아웃하면 자동으로 모두 꺼집니다. (내가 원할 때만 ON)":" · all turn off on refresh or logout. (ON only when I choose)","무적 (God Mode)":"God Mode","적의 공격에 피해 0":"Take 0 damage from enemy attacks","한방킬 (One-Shot)":"One-Shot","내가 쏜 공격은 한 방에 처치":"Your shots kill in one hit","무한탄창 (Infinite Ammo)":"Infinite Ammo","재장전 없이 무한 탄약":"Unlimited ammo with no reload","노쿨 (No Cooldown)":"No Cooldown","사격 · 재장전 · 대시 쿨다운 0":"Shoot · reload · dash cooldown 0","🏃 이동속도 배율":"🏃 Move Speed Multiplier","🦘 점프력 배율":"🦘 Jump Power Multiplier","🔓 내 전체 무기 즉시 해금 (48종)":"🔓 Unlock All My Weapons Now (48)","🔑 나에게 열쇠 +100":"🔑 Give Me +100 Keys","💠 나에게 리바 +1000":"💠 Give Me +1000 Riva","내가 플레이어로 등록되어 있으면 서버 기록에도 반영되고, 아니면 이 기기 잔액에만 적용됩니다.":"If you are registered as a player, it also updates the server record; otherwise it applies only to this device's balance.","최고관리자 콘솔":"Owner Admin Console","부관리자 콘솔":"Sub-Admin Console","관리자 세션 만료 · 자동 로그아웃":"Admin session expired · Auto logout","관리자 비밀번호를 입력해 주세요":"Please enter the admin password","관리자 비밀번호가 올바르지 않습니다":"Incorrect admin password","설정이 저장되었습니다 · 공지/배율이 즉시 반영되었습니다":"Settings saved · Notice/multiplier applied immediately","설정이 저장되었습니다":"Settings saved","설정 저장에 실패했습니다":"Failed to save settings","관리자 세션이 만료되었습니다 · 다시 로그인해 주세요":"Admin session expired · Please log in again","관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다":"Admin logged out · Auto-login removed from this device","플레이어 목록을 불러오지 못했습니다":"Failed to load player list","플레이어 로그인":"Player Login","새 계정 가입":"Sign Up","관리자":"Admin","아이디":"Username","비밀번호":"Password","로그인":"Log In","가입하고 바로 로그인":"Sign Up & Log In","비밀번호 확인":"Confirm Password","닉네임 (선택)":"Nickname (optional)","아이디와 비밀번호를 입력해 주세요":"Please enter username and password","아이디 또는 비밀번호가 올바르지 않습니다.":"Incorrect username or password.","비밀번호는 4~64자로 입력해 주세요":"Password must be 4–64 characters","비밀번호가 서로 일치하지 않습니다":"Passwords do not match","아이디는 한글·영문·숫자·밑줄 2~20자로 입력해 주세요":"Username must be 2–20 letters, digits, or underscores","로그인 중...":"Logging in...","가입 중...":"Signing up...","처리 중...":"Processing...","확인 중...":"Checking...","로그인에 실패했습니다":"Login failed","회원가입에 실패했습니다":"Sign-up failed","관리자 로그인에 실패했습니다":"Admin login failed","다른 계정으로 전환":"Switch Account","비밀번호 보기":"Show password","비밀번호 숨기기":"Hide password","👑 관리자 콘솔 열기":"👑 Open Admin Console","🎁 열쇠 5 · 기본 무기 6종 (리바는 관리자 지급 전용)":"🎁 5 Keys · 6 starter weapons (Riva is admin-granted only)","세션":"Session","⚡ 빠른 매칭":"⚡ Quick Match","⚡ 빠른 매칭 시작":"⚡ Start Quick Match","상대를 찾는 중...":"Searching for an opponent...","아직 대기 중인 플레이어가 없어요. 잠시만 기다려 주세요 — 상대가 들어오면 자동으로 매칭됩니다.":"No one is waiting yet. Hold on — you will be matched automatically as soon as someone joins.","✕ 매칭 취소":"✕ Cancel Matchmaking","매칭 취소":"Cancel Matchmaking","기다리는 동안 AI 라이벌과 먼저 1대1 연습해 볼까요?":"Want to warm up with a 1v1 practice vs an AI rival while you wait?","🤖 AI와 먼저 연습하기":"🤖 Practice vs AI First","대기 중에도 다른 탭에서 방 코드 대결로 친구를 직접 초대할 수 있어요.":"While waiting, you can also invite a friend directly with a Room Code in the other tab.","지금 접속해 있는 다른 플레이어와 실시간 1대1로 바로 겨뤄요! 두 명이 모이면 방 코드 없이 자동으로 3D 아레나가 열립니다.":"Play a live 1v1 against another player who is online right now! When two players are ready, a 3D arena opens automatically — no room code needed.","🎮 방 만들기":"🎮 Create Room","방 만들기":"Create Room","맵":"Map","2명":"2 players","4명":"4 players","6명":"6 players","명":" players","친구와 같은 방에 들어가 실시간 3D 배틀! BLUE vs RED · 5선승 · 승리 시 +1 🔑":"Join a friend in the same room for a live 3D battle! BLUE vs RED · First to 5 · +1 🔑 on a win","방을 만들면 6자리 코드가 생깁니다. 친구가 그 코드를 입력하면 같은 방으로 들어와 BLUE / RED 팀 자리를 고릅니다.":"Creating a room gives you a 6-character code. A friend who enters it joins the same room and picks a BLUE / RED team slot.","🔑 코드로 입장":"🔑 Join by Code","6자리 방 코드":"6-digit room code","입장":"Join","방 코드를 입력하면 바로 입장해서 실시간 3D 대전이 열립니다.":"Enter the room code to join right away and start a live 3D battle.","📋 코드 복사":"📋 Copy Code","빈 자리":"Empty slot","빠른 매칭 성공! 곧 경기가 자동으로 시작됩니다...":"Quick match found! The match starts automatically in a moment...","▶ 경기 시작":"▶ Start Match","🤖 빈 자리 AI 채워서 시작":"🤖 Fill Empty Slots with AI and Start","호스트가 경기를 시작하면 자동으로 입장됩니다":"The match starts automatically when the host begins","같은 팀은 협동, 상대 팀은 적!":"Teammates cooperate, the other team is the enemy!","🔄 팀 바꾸기":"🔄 Switch Team","나가기":"Leave","내 이름을 탭하거나 팀 바꾸기 버튼으로 BLUE/RED 자리를 옮길 수 있어요. 두 팀에 각각 최소 1명이 있어야 경기를 시작할 수 있습니다.":"Tap your name or the Switch Team button to move between BLUE/RED slots. Each team needs at least 1 player to start.","그 팀 자리가 꽉 찼습니다":"That team is full","🔵 BLUE 팀으로 이동!":"🔵 Moved to BLUE team!","🔴 RED 팀으로 이동!":"🔴 Moved to RED team!","방 코드는 6자리입니다":"Room code is 6 characters","방을 찾을 수 없습니다":"Room not found","방을 찾을 수 없습니다 · 코드를 확인해 주세요":"Room not found · Please check the code","방이 꽉 찼습니다":"Room is full","양 팀에 각각 최소 1명의 플레이어가 필요합니다":"Each team needs at least 1 player","빈 자리가 있습니다 · 빈 자리를 AI로 채우거나 인원을 맞춰 주세요":"There are empty slots · Fill them with AI or wait for players","상대방이 나갔습니다":"Opponent left","실시간 PvP를 하려면 닉네임이 필요합니다. 닉네임을 정하면 전 세계 랭킹에도 기록이 올라가요!":"Set a nickname to play live PvP. Your record will also be posted to the global ranking!","실시간 온라인 PvP":"Live Online PvP","1대1 실시간 PvP":"1v1 Live PvP","2대2 실시간 PvP":"2v2 Live PvP","3대3 실시간 PvP":"3v3 Live PvP","크로스로드":"Crossroads","대형 · 사통팔달 교차로":"Large · Four-Way Crossroads","교차로":"Crossroads","아레나보다 약 1.7배 넓은 80m 교차로. 중앙 4기둥 아치 타워와 네 모퉁이 고지대가 사선 거리를 만든다.":"An 80 m crossroads about 1.7× wider than Arena. A central four-pillar arch tower and four corner high grounds create long sightlines.","실시간 3D 1대1 · 2대2 · 3대3":"Live 3D 1v1 · 2v2 · 3v3","실시간 채팅":"Live Chat","채팅":"Chat","전체 채팅":"Global Chat","방 채팅":"Room Chat","연결 중...":"Connecting...","🟢 연결됨":"🟢 Connected","🟡 연결 중...":"🟡 Connecting...","연결됨":"Connected","전송":"Send","메시지 입력":"Type a message","메시지 입력 (욕설은 xxxxx 처리)":"Type a message (profanity → xxxxx)","전체 채팅 메시지 입력 (욕설은 xxxxx 처리)":"Global chat message (profanity → xxxxx)","방 채팅 메시지 입력 (욕설은 xxxxx 처리)":"Room chat message (profanity → xxxxx)","최대 120자 · 욕설은 자동으로 xxxxx 처리됩니다":"Max 120 chars · Profanity is automatically replaced with xxxxx","아직 전체 채팅이 없습니다 · 첫 메시지를 남겨 보세요!":"No global chat yet · Be the first to say hi!","아직 방 채팅이 없습니다 · 인사해 보세요!":"No room chat yet · Say hello!","지금은 참가 중인 방이 없습니다":"You are not in a room right now","너무 빨리 보내고 있어요 · 잠시 후 다시":"Sending too fast · Try again in a moment","🗑️ 메시지 삭제됨":"🗑️ Message deleted","탭하여 이 메시지 삭제":"Tap to delete this message","🗳️ 맵 투표":"🗳️ Map Vote","다음 판 맵을 고르세요":"Pick the next map","맵을 눌러 투표하세요 · 표 수만큼 % 확률로 추첨!":"Tap a map to vote · Drawn by % chance!","투표 완료":"Voted","다른 맵을 누르면 변경":"Tap another map to change","당첨":"Winner","확률로 뽑힘!":"% chance drawn!","표":"votes","개 맵":"maps","방 맵 선택":"Select room map","맵 선택 · 21 ARENAS":"Select Map · 21 ARENAS","팀 인원에 맞는 맵만 고를 수 있어요":"Only maps for your party size are shown","전용":"only","곳 중 선택":" to pick from","변경 ▸":"Change ▸","이 인원에게는 열린 맵이 아닙니다":"This map is not open for this party size","🔫 무기 바꾸기":"🔫 Change Weapons","🔫 무기 바꾸기 · 다음 라운드":"🔫 Change Weapons · Next Round","🔫 무기 바꾸기 (다음 라운드)":"🔫 Change Weapons (Next Round)","무기 적용!":"Apply Weapons!","🔫 무기 교체 완료 · 다음 라운드 적용!":"🔫 Loadout updated · Applied next round!","맵 밖으로 나가서 사망!":"Died outside the map!","🗺️ 맵 선택":"🗺️ Select Map","🔓 내 전체 무기 즉시 해금 (57종: 기본 48 + OP 9)":"🔓 Unlock All My Weapons Now (57: 48 + OP 9)","👑 OP 무기 9종은 최고관리자 세션에서 항상 자동 해금 · 일반 48종은 이 기기에 즉시 저장됩니다.":"👑 The 9 OP weapons are always unlocked in an owner session · 48 standard weapons are saved on this device immediately.","🔓 전체 무기 해금":"🔓 Unlock All Weapons","🔓 전체 무기 해금 — 내 계정은 이 기기에서 57종(일반 48 + 👑 OP 9) 즉시 해금, 다른 플레이어는 무기 해금이 기기 저장이라 전체 무기 값만큼 열쇠(🔑)로 대신 지급됩니다.":"🔓 Unlock All Weapons — your own account unlocks 57 weapons instantly on this device (48 + 👑 OP 9); other players get the full catalog key value in Keys (🔑) since unlocks are stored per device.","최고관리자만 전체 무기를 해금해 줄 수 있습니다":"Only the owner can unlock all weapons for players","🔥 실시간 PvP · 맵 투표 · 57종 무기":"🔥 Live PvP · Map Vote · 57 Weapons","아레나 선택":"Arena Select","💬 실시간 채팅":"💬 Live Chat","🌐 전체 채팅":"🌐 Global Chat","🏠 방 채팅":"🏠 Room Chat","최대 120자":"Max 120 chars","욕설은 자동으로 xxxxx 처리됩니다":"Profanity is auto-masked as xxxxx","맵을 눌러 투표하세요":"Tap a map to vote","표 수만큼 % 확률로 추첨!":"Drawn by % chance equal to votes!","표 수만큼":"votes","3D 로비 입장":"Enter 3D Lobby","LIVE 3D HUB · 다른 플레이어와 만나기":"LIVE 3D HUB · Meet other players","← 메뉴로 나가기":"← Back to Menu","3D 로비 · ":"3D Lobby · ","명 접속":" online","왼쪽 조이스틱 / WASD 이동 · 드래그로 시점 · 점프 · 아래 버튼으로 매치·무기고·아바타·랭킹 · 🎯 사격장!":"Left joystick / WASD to move · Drag to look · Jump · Dock buttons: Match · Armory · Avatar · Ranking · 🎯 Range!","🔄 화면을 가로로 돌려 주세요!":"🔄 Please rotate your screen to landscape!","RIVALS ARENA는 가로 화면 전용입니다 · 휴대폰을 옆으로 돌리면 바로 시작돼요":"RIVALS ARENA is landscape-only · Turn your phone sideways to start","가로 화면 안내":"Landscape notice","3D 로비 허브":"3D Lobby Hub","배틀 게이트":"Battle Gate","무기고 부스":"Armory Booth","사격 연습장":"Practice Range","랭킹보드":"Leaderboard","무기 · 스킨 · 아바타":"Weapons · Skins · Avatars","즉시 사격 훈련":"Instant target practice","실시간 글로벌 랭킹":"Live global ranking","오프라인 · 랭킹을 불러올 수 없어요":"Offline · Leaderboard unavailable","아직 랭킹이 비어 있어요":"No ranked players yet","헤드기어":"Headgear","아이웨어 / 페이스":"Eyewear / Face","백기어 / 윙":"Back Gear / Wings","오라 / 트레일":"Aura / Trail","전투 헬멧":"Combat Helmet","터프한 전투 헬멧":"Tough combat helmet","닌자 머리띠":"Ninja Headband","바람에 나부끼는 머리띠":"Headband fluttering in the wind","토끼 귀":"Bunny Ears","쫑긋 토끼 귀":"Perky bunny ears","고양이 귀":"Cat Ears","야옹 고양이 귀":"Meow cat ears","천사 링":"Angel Halo","머리 위 빛나는 링":"Glowing ring above your head","데빌 혼":"Devil Horns","뾰족한 악마 뿔":"Pointy devil horns","클래식 블록키":"Classic Blocky","옐로 헤드 · 블루 토르소 · 그린 레그":"Yellow head · blue torso · green legs","스카이 블루":"Sky Blue","맑은 하늘빛 후디":"Clear sky-blue hoodie","포레스트 캠퍼":"Forest Camper","숲속 캠퍼 룩":"Woodland camper look","네온 핑크":"Neon Pink","킥 받는 네온 핑크":"Kick-ass neon pink","섀도우 블랙":"Shadow Black","올블랙 스텔스":"All-black stealth","사이버 고글":"Cyber Goggles","듀얼 렌즈 사이버 고글":"Dual-lens cyber goggles","배틀 마스크":"Battle Mask","필터 달린 배틀 마스크":"Battle mask with filter","별 글래스":"Star Glasses","별모양 반짝 글래스":"Sparkly star-shaped glasses","없음":"None","등 장식 없음":"No back gear","택티컬 백팩":"Tactical Backpack","든든한 택티컬 백팩":"Sturdy tactical backpack","히어로 망토":"Hero Cape","바람을 가르는 망토":"Cape that cuts the wind","카타나 꽂이":"Katana Sheath","등에 멘 카타나":"Katana carried on the back","배틀 실드":"Battle Shield","등에 멘 라운드 실드":"Round shield carried on the back","네온 윙":"Neon Wings","빛나는 네온 날개":"Glowing neon wings","제트팩":"Jetpack","불꽃 뿜는 제트팩":"Flame-breathing jetpack","오라 없음":"No aura","글로우 링":"Glow Ring","발밑 글로우 링":"Glow ring under your feet","스파크":"Spark Trail","톡톡 튀는 스파크":"Crackling sparks","이모탈 파이어":"Inferno Aura","타오르는 불꽃 오라":"Blazing flame aura","프로스트 오라":"Frost Aura","서리 결정 오라":"Frost crystal aura","레인보우 오라":"Rainbow Aura","무지갯빛 오라":"Iridescent rainbow aura","승률":"Win Rate","헤드샷률":"HS Rate","최고 연승":"Best Streak","최근 주력 무기":"Top Weapon","그랜드마스터":"Grandmaster","최고 티어 달성 · GRANDMASTER":"Top tier reached · GRANDMASTER","🔥 7일 출석":"🔥 7-Day Login","일째":" day streak","오늘 출석 완료 ✓":"Checked in today ✓","오늘 출석 받기":"Check in today","오늘 출석 보상은 이미 받았어요!":"Today's check-in reward is already claimed!","무기 살펴보기":"Inspect Weapon","무기 살펴보기 (I)":"Inspect Weapon (I)","이모트":"Emotes","손 흔들기":"Wave","손 흔들기 (Z)":"Wave (Z)","댄스 (X)":"Dance (X)","브이":"Victory Sign","브이 (V)":"Victory Sign (V)","도발":"Taunt","도발 (B)":"Taunt (B)","가까이 있는 플레이어":"Player nearby","1v1 신청":"Challenge 1v1","잠시 후 다시 신청할 수 있어요":"You can try again in a moment","⚔️ 1v1 신청을 보냈어요! 수락을 기다리는 중...":"⚔️ 1v1 invite sent! Waiting for them to accept...","1v1 대결 신청":"1v1 Duel Invite","수락":"Accept","거절":"Decline","1v1 신청이 거절되었습니다":"The 1v1 invite was declined","⚔️ 1v1 대결 성사! 곧 경기가 시작됩니다":"⚔️ 1v1 match made! Starting soon","⚔️ 1v1 대결 수락! 곧 경기가 시작됩니다":"⚔️ 1v1 accepted! Starting soon","⚔️ 1v1 대결 성사! 곧 경기가 자동으로 시작됩니다...":"⚔️ 1v1 duel set! The match starts automatically...","57종 무기로 24개 아레나를 지배하라!":"Dominate 24 arenas with 57 weapons!","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 57종 무기로 24개 아레나를 지배하라!":"From 1v1 Duels to 3v3 Team Battles, Free-For-All and Mega Boss Raids — dominate 24 arenas with 57 weapons!","맵 선택 · 24 ARENAS":"Select Map · 24 ARENAS","구름 성채":"Sky Castle","하늘 섬 · 황금 다리 · 중앙 성채":"Sky Islands · Gold Bridges · Central Citadel","하늘 성채":"Sky Citadel","84m 하늘에 떠 있는 다섯 섬의 성채. 황금 다리와 중앙 구름 성채, 발밑이 구름 낭떠러지라 떨어지면 즉사한다!":"A citadel on five sky islands floating 84m up. Gold bridges, a central cloud keep — step off and the clouds take you!","벚꽃 정원":"Sakura Garden","도리이 · 연못 아치교 · 벚꽃 나무":"Torii · Koi Pond Bridge · Sakura Trees","80m 봄날의 벚꽃 정원. 진홍빛 도리이 문과 잉어 연못 위 아치교, 분홍 벚꽃 수관과 따뜻한 석등이 가득하다.":"An 80m spring sakura garden. Crimson torii gates, an arched bridge over the koi pond, pink cherry canopies and warm stone lanterns.","네온 시티":"Neon City","네온 빌딩 · 스카이브리지 · 점프패드":"Neon Towers · Skybridges · Jump Pads","80m 사이버펑크 황혼의 옥상 도시. 시안·마젠타 빌보드와 12개 타워, 하늘을 잇는 스카이브리지와 점프패드가 번쩍인다.":"An 80m cyberpunk twilight rooftop city. Cyan & magenta billboards, 12 towers, skybridges in the sky and pulsing jump pads.","매치":"Match","랭킹":"Ranking","클래식 로비":"Classic Lobby","매치 선택":"Choose Match","빠른 매칭":"Quick Match","AI 연습":"AI Practice","3D 아바타 미리보기":"3D Avatar Preview","언어":"Language","앱 표시 언어 설정":"App display language","클래식 메뉴 보기":"Classic Menu","2D 로비 · 무기고 · 퀘스트 · 랭킹을 한 화면에서":"Lobby · Armory · Quests · Ranking in one screen","로비 메뉴":"Lobby Menu","실시간 1대1 온라인":"Live 1v1 online","AI 라이벌 · 5선승":"AI rival · first to 5","팀워크 승부":"Teamwork battle","3인 팀 배틀":"3-player team battle","친구와 실시간 대전":"Live match with friends","사격 훈련장 · 60초":"Firing range · 60s","모드 · 맵 · 난이도 전체":"All modes · maps · difficulty","3D 로비":"3D Lobby","1v1 · 2v2 · 3v3":"1v1 · 2v2 · 3v3","아바타 꾸미기":"Customize Avatar"},"ja":{"게스트":"ゲスト","로그아웃":"ログアウト","계정":"アカウント","설정":"設定","닉네임":"ニックネーム","닉네임 미설정":"ニックネーム未設定","닉네임 설정":"ニックネーム設定","닉네임을 입력하세요":"ニックネームを入力","닉네임 저장 · 랭킹 참여":"ニックネーム保存 · ランキング参加","1~16자 · 전 세계 랭킹에 표시":"1〜16文字 · 世界ランキングに表示","계속 플레이":"プレイを続ける","로그인 · 회원가입":"ログイン · 新規登録","관리자 로그인":"管理者ログイン","최고관리자 비밀번호":"最高管理者パスワード","관리자 비밀번호":"管理者パスワード","👑 로그인 · 이 기기에 자동 저장":"👑 ログイン · この端末に自動保存","로그인하면 이 기기에 30일 동안 유지되며, 새로고침해도":"この端末に30日間保持され、更新しても","로그아웃 버튼을 누르기 전까지 자동 로그인":"ログアウトボタンを押すまで自動ログイン","됩니다.":"されます。","전투 치트 · 배율은 항상":"戦闘チート・倍率は常に","기본 OFF":"既定OFF","로 시작합니다.":"で開始します。","← 돌아가기":"← 戻る","👑 관리자 설정":"👑 管理者設定","온라인 프로필":"オンラインプロフィール","🟢 Supabase 온라인 서버 연결됨":"🟢 Supabaseオンラインサーバー接続済み","전 세계 랭킹 · 자동 동기화":"世界ランキング · 自動同期","💾 이 기기에 자동 저장됨 · 아이디 · 닉네임이 이 브라우저에 계속 유지됩니다":"💾 この端末に自動保存 · ID・ニックネームはこのブラウザに保存されます","순위 집계 전 · RP 0":"順位集計前 · RP 0","순위 집계 전":"順位集計前","💠 리바":"💠 リヴァ","리바(💠)":"リヴァ(💠)","리바":"リヴァ","열쇠":"キー","열쇠(🔑)":"キー(🔑)","열쇠(🔑)만":"キー(🔑)のみ","열쇠(🔑)만 지급":"キー(🔑)のみ付与","보유 리바 💠 · 열쇠 🔑":"所持リヴァ 💠 · キー 🔑","플레이":"プレイ","무기고":"武器庫","퀘스트":"クエスト","온라인":"オンライン","무기":"武器","스킨":"スキン","아바타":"アバター","랭크":"ランク","완료":"完了","확인":"確認","취소":"キャンセル","닫기":"閉じる","열기":"開ける","열쇠 +2":"キー +2","열쇠 +3":"キー +3","열쇠 +4":"キー +4","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 48종 무기로 20개 아레나를 지배하라!":"1対1デュエルから3対3チーム戦、個人戦FFA、メガボス戦まで — 48種の武器で20のアリーナを制覇せよ！","클래식 차콜":"クラシックチャコール","장착 무기":"装備武器","브론즈":"ブロンズ","실버":"シルバー","골드":"ゴールド","플래티넘":"プラチナ","다이아":"ダイヤ","마스터":"マスター","챔피언":"チャンピオン","만렙":"カンスト","만렙 MAX":"カンスト MAX","다음 티어":"次のティア","RP 남음":"RP 残り","최고 티어 달성 · CHAMPION":"最高ティア達成 · CHAMPION","관리자 모드 · 최고 티어 달성 · ∞":"管理者モード · 最高ティア達成 · ∞","모드 선택":"モード選択","팀 인원":"チーム人数","맵 선택":"マップ選択","AI 난이도":"AI難易度","AI":"AI","쉬움":"かんたん","보통":"ふつう","어려움":"むずかしい","프로":"プロ","전투 시작":"バトル開始","훈련 시작":"トレーニング開始","무기 로드아웃":"武器ロードアウト","4-SLOT · 무기고에서 교체":"4-SLOT · 武器庫で変更","커리어":"キャリア","총 처치":"総キル","헤드샷":"ヘッドショット","최다 연승":"最多連勝","훈련장 전용 맵":"トレーニング専用マップ","60초 · 무한 탄약 · 정지/이동 표적":"60秒 · 無限弾薬 · 静止/移動標的","사격 훈련장":"射撃訓練場","60초 에임 트레이닝":"60秒エイムトレーニング","사격 훈련장 · 60초 에임 트레이닝":"射撃訓練場 · 60秒エイムトレーニング","1대1 듀얼":"1対1 デュエル","AI 라이벌과 5선승 승부":"AIライバルと5本先取の勝負","팀전":"チーム戦","3대3 팀전":"3対3 チーム戦","아군":"味方","개인전 FFA":"個人戦 FFA","나 vs AI 5명 각자전":"自分 vs AI 5人 · 各々の戦い","마지막 생존자 승리":"最後の生存者が勝利","5선승":"5本先取","메가 보스전":"メガボス戦","거대 보스 1기와 1대1":"巨大ボス1体と1対1","연사·돌진 패턴":"連射・突進パターン","격파 시 열쇠":"撃破でキー","탑뷰 아레나":"トップビューアリーナ","조감 시점 아레나 슈터":"俯瞰視点アリーナシューター","훈련장":"トレーニング","👑 1대10 무쌍":"👑 1対10 無双","1대1 또는 3대3 1승":"1対1または3対3で1勝","1대1":"1対1","2대2":"2対2","3대3":"3対3","4대4":"4対4","5대5":"5対5","1대1 · 3대3":"1対1 · 3対3","저격":"狙撃","아레나":"アリーナ","우주선":"宇宙船","창고":"倉庫","도심 옥상":"都会の屋上","사막 유적":"砂漠の遺跡","설원 기지":"雪原基地","용암 캐니언":"溶岩キャニオン","놀이터":"遊び場","중세 성곽":"中世の城塞","지하철역":"地下鉄駅","항구":"港","스타디움":"スタジアム","도서관":"図書館","공장":"工場","고대 신전":"古代神殿","오락실":"ゲームセンター","협곡":"峡谷","쇼핑몰":"ショッピングモール","도장":"道場","궤도 정거장":"軌道ステーション","옥상":"屋上","사막":"砂漠","설원":"雪原","용암":"溶岩","성곽":"城塞","지하철":"地下鉄","구장":"球場","신전":"神殿","궤도":"軌道","대칭형 · 중앙 고지":"対称型 · 中央高台","근접전 · 에너지 코어":"近接戦 · エネルギーコア","장거리 · 엄폐물":"遠距離 · 遮蔽物","황금빛 노을 · 스카이라인":"黄金の夕焼け · スカイライン","사막 · 중앙 아치":"砂漠 · 中央アーチ","설원 · 레이더 고지":"雪原 · レーダー高地","용암 · 중앙 다리":"溶岩 · 中央の橋","미끄럼틀 · 개방형":"すべり台 · 開放型","성채 · 중앙 다리":"城塞 · 中央の橋","대합실 · 중앙 승강장":"コンコース · 中央ホーム","컨테이너 · 크레인":"コンテナ · クレーン","잔디 구장 · 골대":"芝生スタジアム · ゴール","서가 · 중앙 아트리움":"書架 · 中央アトリウム","컨베이어 · 캣워크":"コンベア · キャットウォーク","계단 피라미드 · 연못":"階段ピラミッド · 池","네온 홀 · 상품 무대":"ネオンホール · 景品ステージ","메사 고지 · 장거리 사선":"メサ高地 · 長距離射線","2층 발코니 · 에스컬레이터":"2階バルコニー · エスカレーター","다다미 · 낮은 엄폐물":"畳 · 低い遮蔽物","반응로 · 관측 데크":"リアクター · 展望デッキ","돌격소총":"アサルトライフル","스나이퍼":"スナイパー","샷건":"ショットガン","카타나":"カタナ","나이프":"ナイフ","수류탄":"手榴弾","기관단총":"サブマシンガン","리볼버":"リボルバー","미니건":"ミニガン","활":"弓","로켓 런처":"ロケットランチャー","레일건":"レールガン","권총":"ピストル","3점사 소총":"3点バースト銃","데저트 이글":"デザートイーグル","석궁":"クロスボウ","신호탄":"フレア","빙결총":"冷凍銃","해머":"ハンマー","플라즈마 라이플":"プラズマライフル","쌍권총":"二丁拳銃","더블배럴 샷건":"二連ショットガン","자동 샷건":"自動ショットガン","기관총":"軽機関銃","반자동 스나이퍼":"セミオートスナイパー","도끼":"斧","화염방사기":"火炎放射器","레이저빔":"レーザービーム","소음기 권총":"消音ピストル","전술 소총":"タクティカル銃","AK 라이플":"AKライフル","펌프 샷건":"ポンプショットガン","소드오프":"ソードオフ","레일 피스톨":"レールピストル","아이스 스태프":"アイススタッフ","플라즈마 캐논":"プラズマキャノン","수리검":"手裏剣","야구 방망이":"野球バット","카빈":"カービン","스카우트 라이플":"スカウトライフル","벡터 SMG":"ベクターSMG","스트라이커 샷건":"ストライカーショットガン","헌팅 라이플":"ハンティングライフル","마체테":"マチェーテ","테슬라 코일":"テスラコイル","유탄 발사기":"グレネードランチャー","번개 레일건":"雷電レールガン","메가 폭발 런처":"メガバーストランチャー","골든 미니건":"ゴールデンミニガン","광선검":"光線剣","블랙홀 수류탄":"ブラックホール手榴弾","플라즈마 권총":"プラズマピストル","초토화":"殲滅者","궤도 레이저":"軌道レーザー","별빛 블래스터":"スターインブラスター","전체":"全て","돌격":"アサルト","기관":"機関","근접":"近接","특수":"特殊","👑 전용":"👑 専用","주무기":"メイン武器","보조무기":"サブ武器","근접무기":"近接武器","유틸리티":"ユーティリティ","일반":"ノーマル","희귀":"レア","영웅":"エピック","전설":"レジェンド","클래식":"クラシック","네온 시안":"ネオンシアン","크림슨 퓨리":"クリムゾンフューリー","골드 크라운":"ゴールドクラウン","사이버 퍼플":"サイバーパープル","아이스 크리스탈":"アイスクリスタル","선셋 오렌지":"サンセットオレンジ","에메랄드 베놈":"エメラルドヴェノム","미드나잇 스텔스":"ミッドナイトステルス","레인보우 프리즘":"レインボープリズム","제식 기본 도색":"制式基本塗装","일렉트릭 시안 발광":"エレクトリックシアン発光","핏빛 크림슨 에디션":"血のクリムゾンエディション","챔피언 전용 골드":"チャンピオン専用ゴールド","네온 퍼플 홀로그램":"ネオンパープルホログラム","빙결 결정 코팅":"氷結結晶コート","노을빛 오렌지 그라데이션":"夕焼けオレンジグラデーション","독성 에메랄드 발광":"毒性エメラルド発光","심야 전술 블랙아웃":"深夜戦術ブラックアウト","무지갯빛 프리즘 코팅":"虹色プリズムコート","원샷 헤드샷":"ワンショットヘッドショット","4.4배 스코프":"4.4倍スコープ","헤어 / 모자":"髪・帽子","복장":"衣装","표정 / 바이저":"表情・バイザー","기본":"基本","캡 모자":"キャップ","비니":"ニット帽","헤드셋":"ヘッドセット","고글":"ゴーグル","시안 테크":"シアンテック","크림슨 스트리트":"クリムゾンストリート","화이트 클린":"ホワイトクリーン","골드 엘리트":"ゴールドエリート","미드나잇 퍼플":"ミッドナイトパープル","미소":"笑顔","진지":"真剣","쿨 선글라스":"クールサングラス","사이버 바이저":"サイバーバイザー","네온 글로우":"ネオングロー","스킨 상자":"スキン箱","열쇠 상자":"キー箱","확률":"確率","희귀 스킨":"レアスキン","영웅 스킨":"エピックスキン","전설 스킨":"レジェンドスキン","무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급이 들어 있습니다.":"武器スキン1種確定！レア・エピック・レジェンド級が入っています。","무기 스킨 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)":"武器スキンまたはボーナスキーが一度に！(リヴァは出ません)","열쇠(🔑)로 새로운 무기를 해금하고, 리바(💠 · 관리자 지급 전용)로 무기 스킨과 아바타를 바꿔 보세요. 스킨은 3D 무기 모델과 탄환·칼날 이펙트에 적용됩니다.":"キー(🔑)で新しい武器を解放し、リヴァ(💠 · 管理者付与専用)で武器スキンとアバターを変更しましょう。スキンは3D武器モデルと弾丸・刃のエフェクトに適用されます。","스킨과 아바타 아이템은 리바(💠 · 관리자 지급 전용)로 해금됩니다 · 무기는 퀘스트(+1🔑)와 승리(+1🔑)로 모은 열쇠로 해금 · 상자에서 희귀~전설 스킨을 언박싱!":"スキンとアバターはリヴァ(💠 · 管理者付与専用)で解放 · 武器はクエスト(+1🔑)と勝利(+1🔑)で集めたキーで解放 · 箱からレア〜レジェンドのスキンを開封！","무기 · 스킨":"武器・スキン","상자":"箱","내 4칸 로드아웃":"自分の4枠ロードアウト","4칸 로드아웃":"4枠ロードアウト","4-SLOT LOADOUT · 슬롯을 탭하면 필터":"4-SLOT LOADOUT · スロットをタップで絞り込み","슬롯을 탭하면 필터":"スロットをタップで絞り込み","필터":"フィルター","필터 중":"絞り込み中","다시 탭하면 해제":"もう一度タップで解除","장착 중":"装備中","장착":"装備","장착됨":"装備中","해금":"解放","공격력":"攻撃力","탄창":"弾倉","연사":"連射","데미지":"ダメージ","사거리":"射程","범위":"範囲","줌":"ズーム","초고속":"超高速","빠름":"速い","강한 한 방":"強力な一撃","보유 열쇠 5개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요":"所持キー 5個 · 勝利・クエスト・訓練場15点でキーを集めよう","일일 퀘스트":"デイリークエスト","도전 퀘스트":"チャレンジクエスト","1회 한정":"1回限定","오늘 완료":"今日の達成","받을 수 있는 보상":"受取可能な報酬","적 5명 처치":"敵を5体撃破","헤드샷 3회":"ヘッドショット3回","칼찌(뒤치기) 1회":"背後からの一撃1回","점프패드 5회 사용":"ジャンプパッド5回使用","무기 3종 이상 사용하기":"武器を3種類以上使用","사격 훈련장 15점 달성":"射撃訓練場で15点達成","서로 다른 맵 4곳 플레이":"異なるマップ4か所でプレイ","적 25명 처치":"敵を25体撃破","스킨 또는 아바타 1개 구매":"スキンまたはアバターを1個購入","보상 받기":"報酬を受け取る","완료!":"完了！","일일 퀘스트는 매일 자정에 새로 열리고, 도전 퀘스트는 한 번만 달성하는 큰 목표입니다. 보상은":"デイリークエストは毎日0時に更新、チャレンジクエストは一度きりの大きな目標です。報酬は","만 지급됩니다 — 일일":"のみ付与 — デイリー","· 도전":"· チャレンジ","로 무기를 해금하세요!":"で武器を解放しよう！","일일 퀘스트는 매일 자정(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!":"デイリークエストは毎日0時(韓国時間)にリセット · キーはクエスト・勝利・訓練場15点で獲得！","조준 감도":"エイム感度","마우스 · 터치 드래그 민감도":"マウス・タッチドラッグの感度","사운드":"サウンド","효과음 켜기 / 끄기":"効果音オン / オフ","PC 수동 조준":"PC手動エイム","키보드 · 마우스에서는 오토 조준과 자동 사격이 꺼집니다":"キーボード・マウスではオートエイムと自動射撃がオフになります","PC 수동 조준 · 오토 OFF":"PC手動エイム · オートOFF","자동 사격":"自動射撃","조준선에 적이 들어오면 자동으로 사격":"照準線に敵が入ると自動で射撃","내 계정":"マイアカウント","현재 상태 ·":"現在の状態 ·","이동 ·":"移動 ·","마우스":"マウス","조준(오토 OFF) ·":"エイム(オートOFF) ·","좌클릭":"左クリック","사격 ·":"射撃 ·","우클릭":"右クリック","점프 ·":"ジャンプ ·","대시 ·":"ダッシュ ·","슬라이드 ·":"スライド ·","재장전 ·":"リロード ·","Q/E · 휠":"Q/E · ホイール","4칸 순환 ·":"4枠切替 ·","로드아웃 무기":"ロードアウト武器","WASD 이동 · 마우스 조준 · 좌클릭 사격 · 우클릭 ADS · Space 점프 · Shift 대시 · C 슬라이드 · R 재장전 · Tab 전적표 · T 댄스 · 1~4 또는 Q/E · 휠로 로드아웃 무기 교체":"WASD 移動 · マウス エイム · 左クリック 射撃 · 右クリック ADS · Space ジャンプ · Shift ダッシュ · C スライド · R リロード · Tab 戦績表 · T ダンス · 1〜4 または Q/E · ホイールでロードアウト武器切替","일시정지":"一時停止","계속하기":"続ける","기권 · 로비로":"降参 · ロビーへ","기권 · 포기":"降参 · 放棄","훈련 종료":"トレーニング終了","온라인 방 대결":"オンライン部屋対戦","온라인 도전장":"オンライン挑戦状","판마다 고르기":"毎試合ごとに選択","출격 전 4칸 무기 선택":"出撃前に4枠の武器を選択","출격하기!":"出撃！","출격 로드아웃 선택":"出撃ロードアウト選択","무기 슬롯":"武器スロット","매치 로드아웃":"マッチロードアウト","함께 겨루는 실시간 랭킹":"一緒に競うリアルタイムランキング","전체 랭킹 · 1대1 도전장 · 방 코드 실시간 점수 대결. 주소만 공유하면 친구도 같은 서버에서 함께 겨룹니다. 보상은":"全体ランキング · 1対1挑戦状 · ルームコードでリアルタイム対戦。URLを共有すれば友達も同じサーバーで一緒に競えます。報酬は","지급됩니다 —":"付与 —","는 관리자 지급 전용입니다.":"は管理者付与専用です。","내 순위":"マイ順位","온라인 승리":"オンライン勝利","🏆 닉네임만 정하면 전 세계 랭킹에 바로 올라가요":"🏆 ニックネームを決めればすぐ世界ランキングに","가입·로그인 없이 바로 플레이! 닉네임을 정하면 매 경기 기록(RP · 승리 · 킬)이 온라인 랭킹에 자동 저장됩니다.":"登録・ログインなしですぐプレイ！ニックネームを決めると毎試合の記録(RP・勝利・キル)がオンラインランキングに自動保存されます。","🏆 랭킹":"🏆 ランキング","⚔️ 1대1 도전장":"⚔️ 1対1 挑戦状","🎮 방 코드 대결":"🎮 ルームコード対戦","1대1 도전장":"1対1 挑戦状","방 코드 대결":"ルームコード対戦","온라인 랭킹판":"オンラインランキング","RP 랭킹":"RPランキング","승리":"勝利","킬":"キル","도전 승리":"挑戦勝利","로그인하면 내 순위가 여기에 표시됩니다":"ログインするとここに順位が表示されます","아직 랭킹에 없어요":"まだランキングにいません","한 판만 플레이하면 기록이 올라갑니다":"1試合プレイすると記録が載ります","아직 참가한 플레이어가 없습니다.":"まだ参加しているプレイヤーがいません。","첫 번째 주인공이 되어 보세요!":"最初の主役になってみましょう！","불러오는 중...":"読み込み中...","🔄 새로고침":"🔄 更新","온라인 랭킹":"オンラインランキング","온라인 연결됨":"オンライン接続済み","실시간 전 세계 랭킹":"リアルタイム世界ランキング","닉네임만 정하면 자동 동기화":"ニックネームだけで自動同期","— 같은 맵·규칙으로 기록 대결":"— 同じマップ・ルールで記録対決","비동기 도전장은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"非同期の挑戦状は次のアップデートで解放されます。今は🌐世界ランキングがリアルタイムで動作中です。","지금은 🏆 랭킹 탭에서 전 세계 순위를 확인하고, 닉네임을 정하면 매 경기 기록이 자동으로 올라갑니다.":"今は🏆ランキングタブで世界の順位を確認でき、ニックネームを決めると毎試合の記録が自動で載ります。","— 친구와 실시간 점수 경쟁":"— 友達とリアルタイム得点勝負","방 코드 실시간 대결은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"ルームコードのリアルタイム対戦は次のアップデートで解放されます。今は🌐世界ランキングがリアルタイムで動作中です。","나":"自分","계정 로그인":"アカウントログイン","🟢 서버 연결됨":"🟢 サーバー接続済み","🌐 Supabase 온라인 연결됨":"🌐 Supabaseオンライン接続済み","나 vs AI 5명":"自分 vs AI 5人","선착 5킬/5선승":"先取5キル/5本先取","1대1 레이드":"1対1 レイド","보상은 열쇠(🔑)만 지급":"報酬はキー(🔑)のみ付与","가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.":"登録・ログインなしですぐプレイできます。ニックネームを決めると毎試合の記録(RP・勝利・キル)がこのブラウザのプレイヤーIDで世界ランキングに自動保存されます。","플레이어":"プレイヤー","선수":"プレイヤー","불러오는 중":"読み込み中","댄스":"ダンス","댄스 (T)":"ダンス (T)","관전 중":"観戦中","다음 아군":"次の味方","다음 아군 보기":"次の味方を表示","재장전":"リロード","🕺 티배깅!":"🕺 ティーバッグ！","∞ 무한 탄약":"∞ 無限弾薬","👑 관리자 치트":"👑 管理者チート","모두 OFF":"すべてOFF","🛡️ 무적":"🛡️ 無敵","💥 원샷 원킬":"💥 一撃必殺","♾️ 무한탄약":"♾️ 無限弾薬","⚡ 이동속도":"⚡ 移動速度","🦘 점프력":"🦘 ジャンプ力","적 전원 처치":"敵全員撃破","HP 150 회복":"HP 150回復","관리자가 직접 켤 때만 작동 · 로그아웃·매치 시작 시 모두 OFF":"管理者が自らONにした時のみ作動 · ログアウト・試合開始時にすべてOFF","아군을 지원 중...":"味方を支援中...","전적표":"戦績表","보스 체력":"ボスの体力","사격":"射撃","조준":"エイム","점프":"ジャンプ","대시":"ダッシュ","슬라이드":"スライド","훈련장 · 점수":"トレーニング · スコア","Tab 길게 누르거나 버튼으로 열고 닫습니다":"Tabを長押しするかボタンで開閉します","무한 탄약":"無限弾薬","훈련 결과":"トレーニング結果","로비로":"ロビーへ","재대결":"再戦","다시 도전":"もう一度挑戦","최고 기록":"最高記録","명중률":"命中率","명중":"命中","발사":"発射","점수":"スコア","획득 열쇠":"獲得キー","처치":"撃破","사망":"死亡","피해량":"ダメージ量","라운드 승리":"ラウンド勝利","라운드 패배":"ラウンド敗北","메가 보스 격파! · 열쇠 보상 획득":"メガボス撃破！ · キー報酬獲得","메가 보스에게 패배...":"メガボスに敗北...","승리!":"勝利！","패배":"敗北","더블 킬":"ダブルキル","트리플 킬":"トリプルキル","쿼드라 킬":"クアドラキル","언스토퍼블!":"アンストッパブル！","☢️ 초토화":"☢️ 殲滅","퀘스트 보상 수령! +":"クエスト報酬受取！ +","👑 최고관리자":"👑 最高管理者","🛡️ 부관리자":"🛡️ 副管理者","📊 통계·공지":"📊 統計・お知らせ","👥 유저 관리":"👥 ユーザー管理","🛡️ 치트·무기":"🛡️ チート・武器","🙂 내 프로필":"🙂 マイプロフィール","🚪 관리자 로그아웃":"🚪 管理者ログアウト","통계 불러오는 중...":"統計を読み込み中...","총 유저":"総ユーザー","24시간 활성":"24時間アクティブ","차단":"ブロック","최고 RP":"最高RP","총 판수":"総試合数","총 킬":"総キル","평균 RP":"平均RP","👑 최고 RP 플레이어":"👑 最高RPプレイヤー","💠 총 리바":"💠 総リヴァ","🔑 총 열쇠":"🔑 総キー","총 승리":"総勝利","전체 공지 문구":"全体お知らせ文","로비 상단에 공지 배너 표시":"ロビー上部にお知らせバナーを表示","공지 스타일":"お知らせスタイル","일반 파랑":"通常 青","이벤트 노랑":"イベント 黄","주의 주황":"注意 オレンジ","긴급 빨강":"緊急 赤","🚨 긴급 팝업 배너 (새 공지 1회 크게 표시)":"🚨 緊急ポップアップバナー (新着お知らせを1回大きく表示)","공지 미리보기":"お知らせプレビュー","상점 가격 배율":"ショップ価格倍率","1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)":"1.00 = 定価 · 0.80 = 20%割引 (0.10〜5.00)","🛡️ 부관리자는":"🛡️ 副管理者は","공지 문구 · 배너 표시":"お知らせ文・バナー表示","상점 배율 · 공지 스타일 · 팝업 · 열쇠/리바 지급 · RP 수정 · 초기화/삭제 · 부관리자 임명은 최고관리자 전용입니다.":"ショップ倍率・お知らせスタイル・ポップアップ・キー/リヴァ付与・RP修正・リセット/削除・副管理者任命は最高管理者専用です。","💾 설정 저장":"💾 設定を保存","🔄 통계 · 유저 새로고침":"🔄 統計・ユーザー更新","닉네임 검색":"ニックネーム検索","검색 결과가 없습니다.":"検索結果がありません。","아직 등록된 플레이어가 없습니다.":"まだ登録されたプレイヤーがいません。","검색 결과":"検索結果","🔄 플레이어 새로고침":"🔄 プレイヤー更新","🚫 차단됨":"🚫 ブロック中","승":"勝","패":"敗","💾 저장":"💾 保存","✏️ 수정":"✏️ 編集","↺ 초기화":"↺ リセット","✅ 차단해제":"✅ ブロック解除","🚫 차단":"🚫 ブロック","🗑️ 삭제":"🗑️ 削除","🛡️ 부관리자 해제":"🛡️ 副管理者解任","🛡️ 부관리자 임명":"🛡️ 副管理者任命","✏️ 닉네임 수정":"✏️ ニックネーム編集","⚡ 전투 치트는":"⚡ 戦闘チートは","기본 전부 OFF":"既定ですべてOFF","· 새로고침하거나 로그아웃하면 자동으로 모두 꺼집니다. (내가 원할 때만 ON)":" · 更新やログアウトで自動的にすべてOFFになります。(自分がONにした時のみ)","무적 (God Mode)":"無敵 (God Mode)","적의 공격에 피해 0":"敵の攻撃によるダメージ0","한방킬 (One-Shot)":"一撃必殺 (One-Shot)","내가 쏜 공격은 한 방에 처치":"自分の攻撃は一撃で撃破","무한탄창 (Infinite Ammo)":"無限弾倉 (Infinite Ammo)","재장전 없이 무한 탄약":"リロードなしの無限弾薬","노쿨 (No Cooldown)":"ノークール (No Cooldown)","사격 · 재장전 · 대시 쿨다운 0":"射撃・リロード・ダッシュのクールダウン0","🏃 이동속도 배율":"🏃 移動速度倍率","🦘 점프력 배율":"🦘 ジャンプ力倍率","🔓 내 전체 무기 즉시 해금 (48종)":"🔓 自分の全武器を即解放 (48種)","🔑 나에게 열쇠 +100":"🔑 自分にキー +100","💠 나에게 리바 +1000":"💠 自分にリヴァ +1000","내가 플레이어로 등록되어 있으면 서버 기록에도 반영되고, 아니면 이 기기 잔액에만 적용됩니다.":"プレイヤーとして登録済みならサーバー記録にも反映され、未登録ならこの端末の残高にのみ適用されます。","최고관리자 콘솔":"最高管理者コンソール","부관리자 콘솔":"副管理者コンソール","관리자 세션 만료 · 자동 로그아웃":"管理者セッション失効 · 自動ログアウト","관리자 비밀번호를 입력해 주세요":"管理者パスワードを入力してください","관리자 비밀번호가 올바르지 않습니다":"管理者パスワードが正しくありません","설정이 저장되었습니다 · 공지/배율이 즉시 반영되었습니다":"設定を保存しました · お知らせ/倍率が即時反映","설정이 저장되었습니다":"設定を保存しました","설정 저장에 실패했습니다":"設定の保存に失敗しました","관리자 세션이 만료되었습니다 · 다시 로그인해 주세요":"管理者セッションが失効しました · 再度ログインしてください","관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다":"管理者ログアウト · この端末の自動ログインを解除しました","플레이어 목록을 불러오지 못했습니다":"プレイヤー一覧を読み込めませんでした","플레이어 로그인":"プレイヤーログイン","새 계정 가입":"新規登録","관리자":"管理者","아이디":"ID","비밀번호":"パスワード","로그인":"ログイン","가입하고 바로 로그인":"登録してすぐログイン","비밀번호 확인":"パスワード確認","닉네임 (선택)":"ニックネーム (任意)","아이디와 비밀번호를 입력해 주세요":"IDとパスワードを入力してください","아이디 또는 비밀번호가 올바르지 않습니다.":"IDまたはパスワードが正しくありません。","비밀번호는 4~64자로 입력해 주세요":"パスワードは4〜64文字で入力してください","비밀번호가 서로 일치하지 않습니다":"パスワードが一致しません","아이디는 한글·영문·숫자·밑줄 2~20자로 입력해 주세요":"IDは韓国語・英字・数字・アンダースコア2〜20文字で入力してください","로그인 중...":"ログイン中...","가입 중...":"登録中...","처리 중...":"処理中...","확인 중...":"確認中...","로그인에 실패했습니다":"ログインに失敗しました","회원가입에 실패했습니다":"新規登録に失敗しました","관리자 로그인에 실패했습니다":"管理者ログインに失敗しました","다른 계정으로 전환":"別のアカウントに切替","비밀번호 보기":"パスワードを表示","비밀번호 숨기기":"パスワードを隠す","👑 관리자 콘솔 열기":"👑 管理者コンソールを開く","🎁 열쇠 5 · 기본 무기 6종 (리바는 관리자 지급 전용)":"🎁 キー5 · 基本武器6種 (リヴァは管理者付与専用)","세션":"セッション","⚡ 빠른 매칭":"⚡ クイックマッチ","⚡ 빠른 매칭 시작":"⚡ クイックマッチ開始","상대를 찾는 중...":"対戦相手を探しています...","아직 대기 중인 플레이어가 없어요. 잠시만 기다려 주세요 — 상대가 들어오면 자동으로 매칭됩니다.":"まだ待機中のプレイヤーがいません。少しお待ちください — 相手が入ると自動でマッチングされます。","✕ 매칭 취소":"✕ マッチング中止","매칭 취소":"マッチング中止","기다리는 동안 AI 라이벌과 먼저 1대1 연습해 볼까요?":"待っている間にAIライバルと1対1の練習をしてみますか？","🤖 AI와 먼저 연습하기":"🤖 先にAIと練習","대기 중에도 다른 탭에서 방 코드 대결로 친구를 직접 초대할 수 있어요.":"待機中も別タブでルームコード対戦から友達を直接招待できます。","지금 접속해 있는 다른 플레이어와 실시간 1대1로 바로 겨뤄요! 두 명이 모이면 방 코드 없이 자동으로 3D 아레나가 열립니다.":"今オンラインの他のプレイヤーとリアルタイム1対1で勝負！2人が揃うとルームコードなしで自動的に3Dアリーナが開きます。","🎮 방 만들기":"🎮 ルーム作成","방 만들기":"ルーム作成","맵":"マップ","2명":"2人","4명":"4人","6명":"6人","명":"人","친구와 같은 방에 들어가 실시간 3D 배틀! BLUE vs RED · 5선승 · 승리 시 +1 🔑":"友達と同じルームに入ってリアルタイム3Dバトル！BLUE vs RED · 5本先取 · 勝利で+1 🔑","방을 만들면 6자리 코드가 생깁니다. 친구가 그 코드를 입력하면 같은 방으로 들어와 BLUE / RED 팀 자리를 고릅니다.":"ルームを作ると6桁のコードが発行されます。友達がそのコードを入力すると同じルームに入り、BLUE / RED のチーム枠を選びます。","🔑 코드로 입장":"🔑 コードで入室","6자리 방 코드":"6桁ルームコード","입장":"入室","방 코드를 입력하면 바로 입장해서 실시간 3D 대전이 열립니다.":"ルームコードを入力するとすぐに入室してリアルタイム3D対戦が始まります。","📋 코드 복사":"📋 コードをコピー","빈 자리":"空き枠","빠른 매칭 성공! 곧 경기가 자동으로 시작됩니다...":"クイックマッチ成立！まもなく自動で試合が始まります...","▶ 경기 시작":"▶ 試合開始","🤖 빈 자리 AI 채워서 시작":"🤖 空き枠をAIで埋めて開始","호스트가 경기를 시작하면 자동으로 입장됩니다":"ホストが試合を開始すると自動で入場します","같은 팀은 협동, 상대 팀은 적!":"同じチームは協力、相手チームは敵！","🔄 팀 바꾸기":"🔄 チーム変更","나가기":"退出","내 이름을 탭하거나 팀 바꾸기 버튼으로 BLUE/RED 자리를 옮길 수 있어요. 두 팀에 각각 최소 1명이 있어야 경기를 시작할 수 있습니다.":"自分の名前をタップするかチーム変更ボタンでBLUE/REDの枠を移動できます。両チームにそれぞれ1人以上いると試合を開始できます。","그 팀 자리가 꽉 찼습니다":"そのチームは満員です","🔵 BLUE 팀으로 이동!":"🔵 BLUEチームに移動！","🔴 RED 팀으로 이동!":"🔴 REDチームに移動！","방 코드는 6자리입니다":"ルームコードは6桁です","방을 찾을 수 없습니다":"ルームが見つかりません","방을 찾을 수 없습니다 · 코드를 확인해 주세요":"ルームが見つかりません · コードを確認してください","방이 꽉 찼습니다":"ルームは満員です","양 팀에 각각 최소 1명의 플레이어가 필요합니다":"両チームにそれぞれ1人以上のプレイヤーが必要です","빈 자리가 있습니다 · 빈 자리를 AI로 채우거나 인원을 맞춰 주세요":"空き枠があります · AIで埋めるか人数を揃えてください","상대방이 나갔습니다":"相手が退出しました","실시간 PvP를 하려면 닉네임이 필요합니다. 닉네임을 정하면 전 세계 랭킹에도 기록이 올라가요!":"リアルタイムPvPにはニックネームが必要です。設定すると世界ランキングにも記録が載ります！","실시간 온라인 PvP":"リアルタイムオンラインPvP","1대1 실시간 PvP":"1対1 リアルタイムPvP","2대2 실시간 PvP":"2対2 リアルタイムPvP","3대3 실시간 PvP":"3対3 リアルタイムPvP","크로스로드":"クロスロード","대형 · 사통팔달 교차로":"大型 · 四通八達の交差点","교차로":"交差点","아레나보다 약 1.7배 넓은 80m 교차로. 중앙 4기둥 아치 타워와 네 모퉁이 고지대가 사선 거리를 만든다.":"アリーナより約1.7倍広い80mの交差点。中央の4本柱アーチタワーと四隅の高台が長い射線を作ります。","실시간 3D 1대1 · 2대2 · 3대3":"リアルタイム3D 1対1・2対2・3対3","실시간 채팅":"ライブチャット","채팅":"チャット","전체 채팅":"全体チャット","방 채팅":"ルームチャット","연결 중...":"接続中...","🟢 연결됨":"🟢 接続済み","🟡 연결 중...":"🟡 接続中...","연결됨":"接続済み","전송":"送信","메시지 입력":"メッセージを入力","메시지 입력 (욕설은 xxxxx 처리)":"メッセージ入力（暴言は xxxxx に変換）","전체 채팅 메시지 입력 (욕설은 xxxxx 처리)":"全体チャット入力（暴言は xxxxx に変換）","방 채팅 메시지 입력 (욕설은 xxxxx 처리)":"ルームチャット入力（暴言は xxxxx に変換）","최대 120자 · 욕설은 자동으로 xxxxx 처리됩니다":"最大120文字 · 暴言は自動的に xxxxx に変換されます","아직 전체 채팅이 없습니다 · 첫 메시지를 남겨 보세요!":"全体チャットはまだありません · 最初のメッセージを送ってみよう！","아직 방 채팅이 없습니다 · 인사해 보세요!":"ルームチャットはまだありません · あいさつしてみよう！","지금은 참가 중인 방이 없습니다":"現在参加中のルームはありません","너무 빨리 보내고 있어요 · 잠시 후 다시":"送信が速すぎます · 少し後で","🗑️ 메시지 삭제됨":"🗑️ メッセージを削除しました","탭하여 이 메시지 삭제":"タップでこのメッセージを削除","🗳️ 맵 투표":"🗳️ マップ投票","다음 판 맵을 고르세요":"次の試合のマップを選ぼう","맵을 눌러 투표하세요 · 표 수만큼 % 확률로 추첨!":"マップをタップして投票 · 票数に応じた%確率で抽選！","투표 완료":"投票完了","다른 맵을 누르면 변경":"別のマップを押すと変更","당첨":"当選","확률로 뽑힘!":"%の確率で当選！","표":"票","개 맵":"マップ","방 맵 선택":"ルームマップ選択","맵 선택 · 21 ARENAS":"マップ選択 · 21 ARENAS","팀 인원에 맞는 맵만 고를 수 있어요":"チーム人数に合うマップ만選べます","전용":"専用","곳 중 선택":" から選択","변경 ▸":"変更 ▸","이 인원에게는 열린 맵이 아닙니다":"この人数では選べないマップです","🔫 무기 바꾸기":"🔫 武器変更","🔫 무기 바꾸기 · 다음 라운드":"🔫 武器変更 · 次のラウンド","🔫 무기 바꾸기 (다음 라운드)":"🔫 武器変更（次のラウンド）","무기 적용!":"武器を適用！","🔫 무기 교체 완료 · 다음 라운드 적용!":"🔫 武器変更完了 · 次のラウンドに適用！","맵 밖으로 나가서 사망!":"マップの外に出て死亡！","🗺️ 맵 선택":"🗺️ マップ選択","🔓 내 전체 무기 즉시 해금 (57종: 기본 48 + OP 9)":"🔓 全武器を即時解除 (57種: 基本48 + OP 9)","👑 OP 무기 9종은 최고관리자 세션에서 항상 자동 해금 · 일반 48종은 이 기기에 즉시 저장됩니다.":"👑 OP武器9種は最高管理者セッションで常に自動解除 · 一般48種はこの端末に即時保存されます。","🔓 전체 무기 해금":"🔓 全武器解除","🔓 전체 무기 해금 — 내 계정은 이 기기에서 57종(일반 48 + 👑 OP 9) 즉시 해금, 다른 플레이어는 무기 해금이 기기 저장이라 전체 무기 값만큼 열쇠(🔑)로 대신 지급됩니다.":"🔓 全武器解除 — 自分のアカウントはこの端末で57種(一般48 + 👑 OP 9)即時解除、他のプレイヤーには解除が端末保存のため全武器分のキー(🔑)を代わりに付与します。","최고관리자만 전체 무기를 해금해 줄 수 있습니다":"最高管理者のみ全武器を解除できます","🔥 실시간 PvP · 맵 투표 · 57종 무기":"🔥 リアルタイムPvP · マップ投票 · 57武器","아레나 선택":"アリーナ選択","💬 실시간 채팅":"💬 ライブチャット","🌐 전체 채팅":"🌐 全体チャット","🏠 방 채팅":"🏠 ルームチャット","최대 120자":"最大120文字","욕설은 자동으로 xxxxx 처리됩니다":"暴言は自動で xxxxx に変換されます","맵을 눌러 투표하세요":"マップをタップして投票","표 수만큼 % 확률로 추첨!":"票数に応じた%確率で抽選！","표 수만큼":"票数","3D 로비 입장":"3Dロビーに入る","LIVE 3D HUB · 다른 플레이어와 만나기":"LIVE 3D HUB · 他のプレイヤーに会う","← 메뉴로 나가기":"← メニューに戻る","3D 로비 · ":"3Dロビー · ","명 접속":"人オンライン","왼쪽 조이스틱 / WASD 이동 · 드래그로 시점 · 점프 · 아래 버튼으로 매치·무기고·아바타·랭킹 · 🎯 사격장!":"左スティック / WASD 移動 · ドラッグで視点 · ジャンプ · 下のボタンで マッチ・武器庫・アバター・ランキング · 🎯 射撃場！","🔄 화면을 가로로 돌려 주세요!":"🔄 画面を横向きにしてください！","RIVALS ARENA는 가로 화면 전용입니다 · 휴대폰을 옆으로 돌리면 바로 시작돼요":"RIVALS ARENAは横向き専用です · スマホを横にするとすぐ始められます","가로 화면 안내":"横向き画面の案内","3D 로비 허브":"3Dロビーハブ","배틀 게이트":"バトルゲート","무기고 부스":"武器庫ブース","사격 연습장":"射撃練習場","랭킹보드":"ランキングボード","무기 · 스킨 · 아바타":"武器・スキン・アバター","즉시 사격 훈련":"すぐ射撃練習","실시간 글로벌 랭킹":"リアルタイム世界ランキング","오프라인 · 랭킹을 불러올 수 없어요":"オフライン · ランキングを読み込めません","아직 랭킹이 비어 있어요":"まだランキングがありません","헤드기어":"ヘッドギア","아이웨어 / 페이스":"アイウェア / フェイス","백기어 / 윙":"バックギア / ウィング","오라 / 트레일":"オーラ / トレイル","전투 헬멧":"戦闘ヘルメット","터프한 전투 헬멧":"タフな戦闘ヘルメット","닌자 머리띠":"忍者ハチマキ","바람에 나부끼는 머리띠":"風になびくハチマキ","토끼 귀":"うさぎの耳","쫑긋 토끼 귀":"ピンと立ったうさぎの耳","고양이 귀":"ねこの耳","야옹 고양이 귀":"ニャーのねこ耳","천사 링":"天使の輪","머리 위 빛나는 링":"頭上に光るリング","데빌 혼":"デビルホーン","뾰족한 악마 뿔":"とがった悪魔の角","클래식 블록키":"クラシックブロッキー","옐로 헤드 · 블루 토르소 · 그린 레그":"イエローヘッド・ブルートルソー・グリーンレッグ","스카이 블루":"スカイブルー","맑은 하늘빛 후디":"澄んだ空色のパーカー","포레스트 캠퍼":"フォレストキャンパー","숲속 캠퍼 룩":"森のキャンパースタイル","네온 핑크":"ネオンピンク","킥 받는 네온 핑크":"映えるネオンピンク","섀도우 블랙":"シャドウブラック","올블랙 스텔스":"オールブラックステルス","사이버 고글":"サイバーゴーグル","듀얼 렌즈 사이버 고글":"デュアルレンズのサイバーゴーグル","배틀 마스크":"バトルマスク","필터 달린 배틀 마스크":"フィルター付きバトルマスク","별 글래스":"スターメガネ","별모양 반짝 글래스":"星形のきらめくメガネ","없음":"なし","등 장식 없음":"背中装飾なし","택티컬 백팩":"タクティカルバックパック","든든한 택티컬 백팩":"頼もしいタクティカルバックパック","히어로 망토":"ヒーローマント","바람을 가르는 망토":"風を切るマント","카타나 꽂이":"カタナシース","등에 멘 카타나":"背負ったカタナ","배틀 실드":"バトルシールド","등에 멘 라운드 실드":"背負ったラウンドシールド","네온 윙":"ネオンウィング","빛나는 네온 날개":"光るネオンの翼","제트팩":"ジェットパック","불꽃 뿜는 제트팩":"炎を吹くジェットパック","오라 없음":"オーラなし","글로우 링":"グローリング","발밑 글로우 링":"足元のグローリング","스파크":"スパーク","톡톡 튀는 스파크":"はじけるスパーク","이모탈 파이어":"インフェルノオーラ","타오르는 불꽃 오라":"燃え上がる炎のオーラ","프로스트 오라":"フロストオーラ","서리 결정 오라":"霜の結晶オーラ","레인보우 오라":"レインボーオーラ","무지갯빛 오라":"虹色のオーラ","승률":"勝率","헤드샷률":"ヘッドショット率","최고 연승":"最高連勝","최근 주력 무기":"最近の主力武器","그랜드마스터":"グランドマスター","최고 티어 달성 · GRANDMASTER":"最高ティア達成 · GRANDMASTER","🔥 7일 출석":"🔥 7日ログイン","일째":"日目","오늘 출석 완료 ✓":"本日チェックイン済み ✓","오늘 출석 받기":"本日チェックイン","오늘 출석 보상은 이미 받았어요!":"本日のログイン報酬は受け取り済みです!","무기 살펴보기":"武器を眺める","무기 살펴보기 (I)":"武器を眺める (I)","이모트":"エモート","손 흔들기":"手を振る","손 흔들기 (Z)":"手を振る (Z)","댄스 (X)":"ダンス (X)","브이":"ピース","브이 (V)":"ピース (V)","도발":"挑発","도발 (B)":"挑発 (B)","가까이 있는 플레이어":"近くのプレイヤー","1v1 신청":"1v1 申し込み","잠시 후 다시 신청할 수 있어요":"少し待ってから再申請できます","⚔️ 1v1 신청을 보냈어요! 수락을 기다리는 중...":"⚔️ 1v1 申請を送信! 承諾待ち...","1v1 대결 신청":"1v1 対戦申請","수락":"承諾","거절":"拒否","1v1 신청이 거절되었습니다":"1v1 申請が拒否されました","⚔️ 1v1 대결 성사! 곧 경기가 시작됩니다":"⚔️ 1v1 対戦成立! まもなく開始","⚔️ 1v1 대결 수락! 곧 경기가 시작됩니다":"⚔️ 1v1 承諾! まもなく開始","⚔️ 1v1 대결 성사! 곧 경기가 자동으로 시작됩니다...":"⚔️ 1v1 対戦成立! まもなく自動で開始されます...","57종 무기로 24개 아레나를 지배하라!":"57種の武器で24のアリーナを制覇せよ!","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 57종 무기로 24개 아레나를 지배하라!":"1対1デュエルから3対3チーム戦、個人戦FFA、メガボス戦まで — 57種の武器で24のアリーナを制覇せよ!","맵 선택 · 24 ARENAS":"マップ選択 · 24 ARENAS","구름 성채":"雲の城塞","하늘 섬 · 황금 다리 · 중앙 성채":"空の島 · 黄金の橋 · 中央城塞","하늘 성채":"天空の城塞","84m 하늘에 떠 있는 다섯 섬의 성채. 황금 다리와 중앙 구름 성채, 발밑이 구름 낭떠러지라 떨어지면 즉사한다!":"84mの空に浮かぶ5つの島の城塞。黄金の橋と中央の雲の城塞、足元は雲の崖で落ちれば即死!","벚꽃 정원":"桜の庭園","도리이 · 연못 아치교 · 벚꽃 나무":"鳥居 · 池のアーチ橋 · 桜の木","80m 봄날의 벚꽃 정원. 진홍빛 도리이 문과 잉어 연못 위 아치교, 분홍 벚꽃 수관과 따뜻한 석등이 가득하다.":"80mの春の桜庭園。真紅の鳥居と鯉の池に架かるアーチ橋、ピンクの桜の樹冠と温かな石灯籠があふれる。","네온 시티":"ネオンシティ","네온 빌딩 · 스카이브리지 · 점프패드":"ネオンビル · スカイブリッジ · ジャンプパッド","80m 사이버펑크 황혼의 옥상 도시. 시안·마젠타 빌보드와 12개 타워, 하늘을 잇는 스카이브리지와 점프패드가 번쩍인다.":"80mサイバーパンク黄昏の屋上都市。シアン・マゼンタのビルボードと12基のタワー、空を結ぶスカイブリッジとジャンプパッドが輝く。","매치":"マッチ","랭킹":"ランキング","클래식 로비":"クラシックロビー","매치 선택":"マッチ選択","빠른 매칭":"クイックマッチ","AI 연습":"AI練習","3D 아바타 미리보기":"3Dアバタープレビュー","언어":"言語","앱 표시 언어 설정":"アプリの表示言語","클래식 메뉴 보기":"クラシックメニューを見る","2D 로비 · 무기고 · 퀘스트 · 랭킹을 한 화면에서":"ロビー・武器庫・クエスト・ランキングを1画面で","로비 메뉴":"ロビーメニュー","실시간 1대1 온라인":"リアルタイム1対1オンライン","AI 라이벌 · 5선승":"AIライバル・5本先取","팀워크 승부":"チームワーク勝負","3인 팀 배틀":"3人チームバトル","친구와 실시간 대전":"友達とリアルタイム対戦","사격 훈련장 · 60초":"射撃訓練場・60秒","모드 · 맵 · 난이도 전체":"モード・マップ・難易度すべて","3D 로비":"3Dロビー","1v1 · 2v2 · 3v3":"1v1 · 2v2 · 3v3","아바타 꾸미기":"アバターカスタマイズ"},"zh":{"게스트":"游客","로그아웃":"退出登录","계정":"账号","설정":"设置","닉네임":"昵称","닉네임 미설정":"未设置昵称","닉네임 설정":"设置昵称","닉네임을 입력하세요":"请输入昵称","닉네임 저장 · 랭킹 참여":"保存昵称 · 参与排行","1~16자 · 전 세계 랭킹에 표시":"1~16字符 · 显示在全球排行榜","계속 플레이":"继续游戏","로그인 · 회원가입":"登录 · 注册","관리자 로그인":"管理员登录","최고관리자 비밀번호":"最高管理员密码","관리자 비밀번호":"管理员密码","👑 로그인 · 이 기기에 자동 저장":"👑 登录 · 自动保存在此设备","로그인하면 이 기기에 30일 동안 유지되며, 새로고침해도":"在此设备保持30天，刷新后也","로그아웃 버튼을 누르기 전까지 자동 로그인":"在按退出登录前自动登录","됩니다.":"。","전투 치트 · 배율은 항상":"战斗作弊与倍率始终","기본 OFF":"默认关闭","로 시작합니다.":"开始。","← 돌아가기":"← 返回","👑 관리자 설정":"👑 管理员设置","온라인 프로필":"在线资料","🟢 Supabase 온라인 서버 연결됨":"🟢 已连接 Supabase 在线服务器","전 세계 랭킹 · 자동 동기화":"全球排行榜 · 自动同步","💾 이 기기에 자동 저장됨 · 아이디 · 닉네임이 이 브라우저에 계속 유지됩니다":"💾 已自动保存在此设备 · 账号与昵称会保留在此浏览器","순위 집계 전 · RP 0":"暂未上榜 · RP 0","순위 집계 전":"暂未上榜","💠 리바":"💠 丽瓦","리바(💠)":"丽瓦(💠)","리바":"丽瓦","열쇠":"钥匙","열쇠(🔑)":"钥匙(🔑)","열쇠(🔑)만":"仅钥匙(🔑)","열쇠(🔑)만 지급":"仅发放钥匙(🔑)","보유 리바 💠 · 열쇠 🔑":"持有丽瓦 💠 · 钥匙 🔑","플레이":"开始游戏","무기고":"军械库","퀘스트":"任务","온라인":"在线","무기":"武器","스킨":"皮肤","아바타":"头像","랭크":"段位","완료":"完成","확인":"确认","취소":"取消","닫기":"关闭","열기":"打开","열쇠 +2":"钥匙 +2","열쇠 +3":"钥匙 +3","열쇠 +4":"钥匙 +4","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 48종 무기로 20개 아레나를 지배하라!":"从1v1决斗到3v3团队战、个人战FFA和巨型首领战 — 用48种武器统治20个竞技场！","클래식 차콜":"经典炭灰","장착 무기":"装备武器","브론즈":"青铜","실버":"白银","골드":"黄金","플래티넘":"铂金","다이아":"钻石","마스터":"大师","챔피언":"冠军","만렙":"满级","만렙 MAX":"满级 MAX","다음 티어":"下一段位","RP 남음":"RP 还差","최고 티어 달성 · CHAMPION":"达到最高段位 · CHAMPION","관리자 모드 · 최고 티어 달성 · ∞":"管理员模式 · 已达最高段位 · ∞","모드 선택":"选择模式","팀 인원":"队伍人数","맵 선택":"选择地图","AI 난이도":"AI难度","AI":"AI","쉬움":"简单","보통":"普通","어려움":"困难","프로":"职业","전투 시작":"开始战斗","훈련 시작":"开始训练","무기 로드아웃":"武器配置","4-SLOT · 무기고에서 교체":"4-SLOT · 在军械库更换","커리어":"生涯","총 처치":"总击杀","헤드샷":"爆头","최다 연승":"最高连胜","훈련장 전용 맵":"训练专用地图","60초 · 무한 탄약 · 정지/이동 표적":"60秒 · 无限弹药 · 静止/移动靶","사격 훈련장":"射击训练场","60초 에임 트레이닝":"60秒瞄准训练","사격 훈련장 · 60초 에임 트레이닝":"射击训练场 · 60秒瞄准训练","1대1 듀얼":"1v1 决斗","AI 라이벌과 5선승 승부":"与AI对手先胜5局","팀전":"团队战","3대3 팀전":"3v3 团队战","아군":"友军","개인전 FFA":"个人战 FFA","나 vs AI 5명 각자전":"你 vs 5个AI · 各自为战","마지막 생존자 승리":"最后的幸存者获胜","5선승":"先胜5局","메가 보스전":"巨型首领战","거대 보스 1기와 1대1":"与巨大首领1对1","연사·돌진 패턴":"连射·冲锋模式","격파 시 열쇠":"击破得钥匙","탑뷰 아레나":"俯视竞技场","조감 시점 아레나 슈터":"俯瞰视角竞技场射击","훈련장":"训练场","👑 1대10 무쌍":"👑 1v10 无双","1대1 또는 3대3 1승":"1v1或3v3取得1胜","1대1":"1v1","2대2":"2v2","3대3":"3v3","4대4":"4v4","5대5":"5v5","1대1 · 3대3":"1v1 · 3v3","저격":"狙击","아레나":"竞技场","우주선":"太空船","창고":"仓库","도심 옥상":"都市屋顶","사막 유적":"沙漠遗迹","설원 기지":"雪原基地","용암 캐니언":"熔岩峡谷","놀이터":"游乐场","중세 성곽":"中世纪城堡","지하철역":"地铁站","항구":"港口","스타디움":"体育场","도서관":"图书馆","공장":"工厂","고대 신전":"古代神庙","오락실":"游戏厅","협곡":"峡谷","쇼핑몰":"购物中心","도장":"道场","궤도 정거장":"轨道空间站","옥상":"屋顶","사막":"沙漠","설원":"雪原","용암":"熔岩","성곽":"城堡","지하철":"地铁","구장":"球场","신전":"神庙","궤도":"轨道","대칭형 · 중앙 고지":"对称 · 中央高地","근접전 · 에너지 코어":"近战 · 能量核心","장거리 · 엄폐물":"远距离 · 掩体","황금빛 노을 · 스카이라인":"金色晚霞 · 天际线","사막 · 중앙 아치":"沙漠 · 中央拱门","설원 · 레이더 고지":"雪原 · 雷达高地","용암 · 중앙 다리":"熔岩 · 中央桥","미끄럼틀 · 개방형":"滑梯 · 开放式","성채 · 중앙 다리":"城堡 · 中央桥","대합실 · 중앙 승강장":"候车大厅 · 中央站台","컨테이너 · 크레인":"集装箱 · 起重机","잔디 구장 · 골대":"草坪球场 · 球门","서가 · 중앙 아트리움":"书架 · 中央中庭","컨베이어 · 캣워크":"传送带 · 天桥","계단 피라미드 · 연못":"阶梯金字塔 · 池塘","네온 홀 · 상품 무대":"霓虹大厅 · 奖品舞台","메사 고지 · 장거리 사선":"台地高台 · 远距离射击线","2층 발코니 · 에스컬레이터":"二层露台 · 自动扶梯","다다미 · 낮은 엄폐물":"榻榻米 · 低矮掩体","반응로 · 관측 데크":"反应堆 · 观测甲板","돌격소총":"突击步枪","스나이퍼":"狙击枪","샷건":"霰弹枪","카타나":"武士刀","나이프":"匕首","수류탄":"手雷","기관단총":"冲锋枪","리볼버":"左轮手枪","미니건":"加特林","활":"弓","로켓 런처":"火箭筒","레일건":"电磁炮","권총":"手枪","3점사 소총":"三连发步枪","데저트 이글":"沙漠之鹰","석궁":"弩","신호탄":"信号弹","빙결총":"冰冻枪","해머":"战锤","플라즈마 라이플":"等离子步枪","쌍권총":"双持手枪","더블배럴 샷건":"双管霰弹枪","자동 샷건":"自动霰弹枪","기관총":"轻机枪","반자동 스나이퍼":"半自动狙击枪","도끼":"战斧","화염방사기":"火焰喷射器","레이저빔":"激光束","소음기 권총":"消音手枪","전술 소총":"战术步枪","AK 라이플":"AK步枪","펌프 샷건":"泵动霰弹枪","소드오프":"短管霰弹枪","레일 피스톨":"电磁手枪","아이스 스태프":"冰霜法杖","플라즈마 캐논":"等离子炮","수리검":"手里剑","야구 방망이":"棒球棍","카빈":"卡宾枪","스카우트 라이플":"侦察步枪","벡터 SMG":"矢量冲锋枪","스트라이커 샷건":"打击者霰弹枪","헌팅 라이플":"狩猎步枪","마체테":"砍刀","테슬라 코일":"特斯拉线圈","유탄 발사기":"榴弹发射器","번개 레일건":"雷电电磁炮","메가 폭발 런처":"巨型爆破发射器","골든 미니건":"黄金加特林","광선검":"光剑","블랙홀 수류탄":"黑洞手雷","플라즈마 권총":"等离子手枪","초토화":"毁灭者","궤도 레이저":"轨道激光","별빛 블래스터":"星光爆破枪","전체":"全部","돌격":"突击","기관":"机枪","근접":"近战","특수":"特殊","👑 전용":"👑 专属","주무기":"主武器","보조무기":"副武器","근접무기":"近战武器","유틸리티":"战术道具","일반":"普通","희귀":"稀有","영웅":"史诗","전설":"传说","클래식":"经典","네온 시안":"霓虹青","크림슨 퓨리":"猩红之怒","골드 크라운":"黄金皇冠","사이버 퍼플":"赛博紫","아이스 크리스탈":"冰晶","선셋 오렌지":"日落橙","에메랄드 베놈":"翡翠毒液","미드나잇 스텔스":"午夜潜行","레인보우 프리즘":"彩虹棱镜","제식 기본 도색":"制式基础涂装","일렉트릭 시안 발광":"电光青色发光","핏빛 크림슨 에디션":"血红版","챔피언 전용 골드":"冠军专属金","네온 퍼플 홀로그램":"霓虹紫全息","빙결 결정 코팅":"冰晶涂层","노을빛 오렌지 그라데이션":"晚霞橙渐变","독성 에메랄드 발광":"剧毒翡翠发光","심야 전술 블랙아웃":"深夜战术屏蔽","무지갯빛 프리즘 코팅":"虹彩棱镜涂层","원샷 헤드샷":"一枪爆头","4.4배 스코프":"4.4倍镜","헤어 / 모자":"发型 / 帽子","복장":"服装","표정 / 바이저":"表情 / 护目镜","기본":"默认","캡 모자":"棒球帽","비니":"针织帽","헤드셋":"耳机","고글":"护目镜","시안 테크":"青色科技","크림슨 스트리트":"猩红街头","화이트 클린":"纯白洁净","골드 엘리트":"黄金精英","미드나잇 퍼플":"午夜紫","미소":"微笑","진지":"严肃","쿨 선글라스":"酷炫墨镜","사이버 바이저":"赛博护目镜","네온 글로우":"霓虹之光","스킨 상자":"皮肤箱","열쇠 상자":"钥匙箱","확률":"概率","희귀 스킨":"稀有皮肤","영웅 스킨":"史诗皮肤","전설 스킨":"传说皮肤","무기 스킨 1종 확정! 희귀 · 영웅 · 전설 등급이 들어 있습니다.":"必得1款武器皮肤！内含稀有、史诗、传说级皮肤。","무기 스킨 또는 보너스 열쇠까지 한 번에! (리바는 나오지 않습니다)":"武器皮肤或奖励钥匙一次拿！(不含丽瓦)","열쇠(🔑)로 새로운 무기를 해금하고, 리바(💠 · 관리자 지급 전용)로 무기 스킨과 아바타를 바꿔 보세요. 스킨은 3D 무기 모델과 탄환·칼날 이펙트에 적용됩니다.":"用钥匙(🔑)解锁新武器，用丽瓦(💠 · 仅管理员发放)更换武器皮肤和头像。皮肤会应用到3D武器模型及子弹、刀刃特效。","스킨과 아바타 아이템은 리바(💠 · 관리자 지급 전용)로 해금됩니다 · 무기는 퀘스트(+1🔑)와 승리(+1🔑)로 모은 열쇠로 해금 · 상자에서 희귀~전설 스킨을 언박싱!":"皮肤和头像用丽瓦(💠 · 仅管理员发放)解锁 · 武器用任务(+1🔑)和胜利(+1🔑)积攒的钥匙解锁 · 从箱子中开出稀有~传说皮肤！","무기 · 스킨":"武器 · 皮肤","상자":"箱子","내 4칸 로드아웃":"我的4格配置","4칸 로드아웃":"4格配置","4-SLOT LOADOUT · 슬롯을 탭하면 필터":"4-SLOT LOADOUT · 点击槽位筛选","슬롯을 탭하면 필터":"点击槽位筛选","필터":"筛选","필터 중":"筛选中","다시 탭하면 해제":"再次点击取消","장착 중":"已装备","장착":"装备","장착됨":"已装备","해금":"解锁","공격력":"攻击力","탄창":"弹匣","연사":"射速","데미지":"伤害","사거리":"射程","범위":"范围","줌":"倍镜","초고속":"极速","빠름":"快速","강한 한 방":"强力一击","보유 열쇠 5개 · 승리 · 퀘스트 · 훈련장 15점으로 열쇠를 모으세요":"持有钥匙 5 把 · 通过胜利、任务、训练场15分积攒钥匙","일일 퀘스트":"每日任务","도전 퀘스트":"挑战任务","1회 한정":"限一次","오늘 완료":"今日完成","받을 수 있는 보상":"可领取奖励","적 5명 처치":"消灭5名敌人","헤드샷 3회":"爆头3次","칼찌(뒤치기) 1회":"背刺1次","점프패드 5회 사용":"使用弹跳台5次","무기 3종 이상 사용하기":"使用3种以上武器","사격 훈련장 15점 달성":"射击训练场得15分","서로 다른 맵 4곳 플레이":"游玩4张不同地图","적 25명 처치":"消灭25名敌人","스킨 또는 아바타 1개 구매":"购买1个皮肤或头像","보상 받기":"领取奖励","완료!":"完成！","일일 퀘스트는 매일 자정에 새로 열리고, 도전 퀘스트는 한 번만 달성하는 큰 목표입니다. 보상은":"每日任务每天午夜重置，挑战任务是一次性的宏大目标。奖励为","만 지급됩니다 — 일일":" — 每日","· 도전":"· 挑战","로 무기를 해금하세요!":"来解锁武器吧！","일일 퀘스트는 매일 자정(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!":"每日任务每天午夜(韩国时间)重置 · 通过任务、胜利、训练场15分获得钥匙！","조준 감도":"瞄准灵敏度","마우스 · 터치 드래그 민감도":"鼠标与触摸拖动灵敏度","사운드":"音效","효과음 켜기 / 끄기":"音效开 / 关","PC 수동 조준":"PC手动瞄准","키보드 · 마우스에서는 오토 조준과 자동 사격이 꺼집니다":"键盘鼠标模式下关闭自动瞄准与自动射击","PC 수동 조준 · 오토 OFF":"PC手动瞄准 · 自动关闭","자동 사격":"自动射击","조준선에 적이 들어오면 자동으로 사격":"敌人进入准星时自动开火","내 계정":"我的账号","현재 상태 ·":"当前状态 ·","이동 ·":"移动 ·","마우스":"鼠标","조준(오토 OFF) ·":"瞄准(自动关闭) ·","좌클릭":"左键","사격 ·":"射击 ·","우클릭":"右键","점프 ·":"跳跃 ·","대시 ·":"冲刺 ·","슬라이드 ·":"滑铲 ·","재장전 ·":"装弹 ·","Q/E · 휠":"Q/E · 滚轮","4칸 순환 ·":"4格轮换 ·","로드아웃 무기":"配置武器","WASD 이동 · 마우스 조준 · 좌클릭 사격 · 우클릭 ADS · Space 점프 · Shift 대시 · C 슬라이드 · R 재장전 · Tab 전적표 · T 댄스 · 1~4 또는 Q/E · 휠로 로드아웃 무기 교체":"WASD 移动 · 鼠标 瞄准 · 左键 射击 · 右键 ADS · Space 跳跃 · Shift 冲刺 · C 滑铲 · R 装弹 · Tab 战绩表 · T 跳舞 · 1~4 或 Q/E · 滚轮切换配置武器","일시정지":"暂停","계속하기":"继续","기권 · 로비로":"认输 · 回大厅","기권 · 포기":"认输 · 放弃","훈련 종료":"结束训练","온라인 방 대결":"在线房间对战","온라인 도전장":"在线挑战","판마다 고르기":"每局自选","출격 전 4칸 무기 선택":"出击前选择4格武器","출격하기!":"出击！","출격 로드아웃 선택":"选择出击配置","무기 슬롯":"武器槽位","매치 로드아웃":"对局配置","함께 겨루는 실시간 랭킹":"一起竞技的实时排行榜","전체 랭킹 · 1대1 도전장 · 방 코드 실시간 점수 대결. 주소만 공유하면 친구도 같은 서버에서 함께 겨룹니다. 보상은":"总排行 · 1v1挑战 · 房间码实时比分对战。分享地址，朋友也能在同一服务器并肩竞技。奖励为","지급됩니다 —":"发放 —","는 관리자 지급 전용입니다.":"仅由管理员发放。","내 순위":"我的排名","온라인 승리":"在线胜场","🏆 닉네임만 정하면 전 세계 랭킹에 바로 올라가요":"🏆 设置昵称即可进入全球排行","가입·로그인 없이 바로 플레이! 닉네임을 정하면 매 경기 기록(RP · 승리 · 킬)이 온라인 랭킹에 자동 저장됩니다.":"无需注册登录即刻开玩！设置昵称后，每局记录(RP·胜场·击杀)会自动保存在在线排行榜。","🏆 랭킹":"🏆 排行","⚔️ 1대1 도전장":"⚔️ 1v1 挑战","🎮 방 코드 대결":"🎮 房间码对战","1대1 도전장":"1v1 挑战","방 코드 대결":"房间码对战","온라인 랭킹판":"在线排行榜","RP 랭킹":"RP排行","승리":"胜场","킬":"击杀","도전 승리":"挑战胜场","로그인하면 내 순위가 여기에 표시됩니다":"登录后在此显示你的排名","아직 랭킹에 없어요":"尚未进入排行榜","한 판만 플레이하면 기록이 올라갑니다":"玩一局即可上榜","아직 참가한 플레이어가 없습니다.":"还没有玩家参加。","첫 번째 주인공이 되어 보세요!":"来当第一个主角吧！","불러오는 중...":"加载中...","🔄 새로고침":"🔄 刷新","온라인 랭킹":"在线排行","온라인 연결됨":"在线已连接","실시간 전 세계 랭킹":"实时全球排行榜","닉네임만 정하면 자동 동기화":"设置昵称即可自动同步","— 같은 맵·규칙으로 기록 대결":"— 同地图同规则比拼成绩","비동기 도전장은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"异步挑战将在下次更新开放。目前 🌐 全球排行榜实时运行中。","지금은 🏆 랭킹 탭에서 전 세계 순위를 확인하고, 닉네임을 정하면 매 경기 기록이 자동으로 올라갑니다.":"现在可在 🏆 排行标签查看全球排名，设置昵称后每局记录会自动上传。","— 친구와 실시간 점수 경쟁":"— 与好友实时比分竞速","방 코드 실시간 대결은 다음 업데이트에서 열려요. 지금은 🌐 전 세계 랭킹이 실시간으로 동작합니다.":"房间码实时对战将在下次更新开放。目前 🌐 全球排行榜实时运行中。","나":"我","계정 로그인":"账号登录","🟢 서버 연결됨":"🟢 服务器已连接","🌐 Supabase 온라인 연결됨":"🌐 已连接 Supabase 在线","나 vs AI 5명":"你 vs 5个AI","선착 5킬/5선승":"先达5杀/先胜5局","1대1 레이드":"1v1 首领战","보상은 열쇠(🔑)만 지급":"仅发放钥匙(🔑)奖励","가입·로그인 없이 바로 플레이할 수 있어요. 닉네임만 정하면 매 경기 기록(RP · 승리 · 킬)이 이 브라우저의 플레이어 ID로 전 세계 랭킹에 자동 저장됩니다.":"无需注册登录即可开玩。设置昵称后，每局记录(RP·胜场·击杀)会以本浏览器的玩家ID自动保存到全球排行榜。","플레이어":"玩家","선수":"玩家","불러오는 중":"加载中","댄스":"跳舞","댄스 (T)":"跳舞 (T)","관전 중":"观战中","다음 아군":"下一个队友","다음 아군 보기":"查看下一个队友","재장전":"装弹","🕺 티배깅!":"🕺 嘲讽蹲！","∞ 무한 탄약":"∞ 无限弹药","👑 관리자 치트":"👑 管理员作弊","모두 OFF":"全部关闭","🛡️ 무적":"🛡️ 无敌","💥 원샷 원킬":"💥 一击必杀","♾️ 무한탄약":"♾️ 无限弹药","⚡ 이동속도":"⚡ 移动速度","🦘 점프력":"🦘 跳跃力","적 전원 처치":"击败全部敌人","HP 150 회복":"恢复 HP 150","관리자가 직접 켤 때만 작동 · 로그아웃·매치 시작 시 모두 OFF":"仅管理员手动开启时生效 · 退出登录或开局时全部关闭","아군을 지원 중...":"正在支援队友...","전적표":"战绩表","보스 체력":"首领血量","사격":"射击","조준":"瞄准","점프":"跳跃","대시":"冲刺","슬라이드":"滑铲","훈련장 · 점수":"训练场 · 分数","Tab 길게 누르거나 버튼으로 열고 닫습니다":"长按 Tab 或点击按钮开关","무한 탄약":"无限弹药","훈련 결과":"训练结果","로비로":"回大厅","재대결":"再战","다시 도전":"再次挑战","최고 기록":"最高记录","명중률":"命中率","명중":"命中","발사":"发射","점수":"分数","획득 열쇠":"获得钥匙","처치":"击杀","사망":"死亡","피해량":"伤害量","라운드 승리":"回合胜利","라운드 패배":"回合失败","메가 보스 격파! · 열쇠 보상 획득":"巨型首领击破！ · 获得钥匙奖励","메가 보스에게 패배...":"被巨型首领击败...","승리!":"胜利！","패배":"失败","더블 킬":"双杀","트리플 킬":"三杀","쿼드라 킬":"四杀","언스토퍼블!":"势不可挡！","☢️ 초토화":"☢️ 毁灭","퀘스트 보상 수령! +":"已领取任务奖励！ +","👑 최고관리자":"👑 最高管理员","🛡️ 부관리자":"🛡️ 副管理员","📊 통계·공지":"📊 统计·公告","👥 유저 관리":"👥 玩家管理","🛡️ 치트·무기":"🛡️ 作弊·武器","🙂 내 프로필":"🙂 我的资料","🚪 관리자 로그아웃":"🚪 管理员退出","통계 불러오는 중...":"正在加载统计...","총 유저":"总用户","24시간 활성":"24小时活跃","차단":"封禁","최고 RP":"最高RP","총 판수":"总场次","총 킬":"总击杀","평균 RP":"平均RP","👑 최고 RP 플레이어":"👑 最高RP玩家","💠 총 리바":"💠 总丽瓦","🔑 총 열쇠":"🔑 总钥匙","총 승리":"总胜场","전체 공지 문구":"全服公告文字","로비 상단에 공지 배너 표시":"在大厅顶部显示公告横幅","공지 스타일":"公告样式","일반 파랑":"普通 蓝","이벤트 노랑":"活动 黄","주의 주황":"注意 橙","긴급 빨강":"紧急 红","🚨 긴급 팝업 배너 (새 공지 1회 크게 표시)":"🚨 紧急弹窗横幅 (新公告大图显示一次)","공지 미리보기":"公告预览","상점 가격 배율":"商店价格倍率","1.00 = 정가 · 0.80 = 20% 할인 (0.10 ~ 5.00)":"1.00 = 原价 · 0.80 = 8折 (0.10 ~ 5.00)","🛡️ 부관리자는":"🛡️ 副管理员只能修改","공지 문구 · 배너 표시":"公告文字 · 横幅开关","상점 배율 · 공지 스타일 · 팝업 · 열쇠/리바 지급 · RP 수정 · 초기화/삭제 · 부관리자 임명은 최고관리자 전용입니다.":"商店倍率 · 公告样式 · 弹窗 · 钥匙/丽瓦发放 · RP修改 · 重置/删除 · 副管理员任命仅限最高管理员。","💾 설정 저장":"💾 保存设置","🔄 통계 · 유저 새로고침":"🔄 刷新统计与玩家","닉네임 검색":"搜索昵称","검색 결과가 없습니다.":"没有搜索结果。","아직 등록된 플레이어가 없습니다.":"还没有注册的玩家。","검색 결과":"搜索结果","🔄 플레이어 새로고침":"🔄 刷新玩家","🚫 차단됨":"🚫 已封禁","승":"胜","패":"负","💾 저장":"💾 保存","✏️ 수정":"✏️ 编辑","↺ 초기화":"↺ 重置","✅ 차단해제":"✅ 解除封禁","🚫 차단":"🚫 封禁","🗑️ 삭제":"🗑️ 删除","🛡️ 부관리자 해제":"🛡️ 解除副管理员","🛡️ 부관리자 임명":"🛡️ 任命副管理员","✏️ 닉네임 수정":"✏️ 修改昵称","⚡ 전투 치트는":"⚡ 战斗作弊","기본 전부 OFF":"默认全部关闭","· 새로고침하거나 로그아웃하면 자동으로 모두 꺼집니다. (내가 원할 때만 ON)":" · 刷新或退出登录时自动全部关闭。(只在需要时开启)","무적 (God Mode)":"无敌 (God Mode)","적의 공격에 피해 0":"受到敌人攻击伤害为0","한방킬 (One-Shot)":"一击必杀 (One-Shot)","내가 쏜 공격은 한 방에 처치":"你的攻击一击击败对手","무한탄창 (Infinite Ammo)":"无限弹药 (Infinite Ammo)","재장전 없이 무한 탄약":"无需装弹的无限弹药","노쿨 (No Cooldown)":"无冷却 (No Cooldown)","사격 · 재장전 · 대시 쿨다운 0":"射击·装弹·冲刺冷却为0","🏃 이동속도 배율":"🏃 移动速度倍率","🦘 점프력 배율":"🦘 跳跃力倍率","🔓 내 전체 무기 즉시 해금 (48종)":"🔓 立即解锁我的全部武器 (48种)","🔑 나에게 열쇠 +100":"🔑 给自己钥匙 +100","💠 나에게 리바 +1000":"💠 给自己丽瓦 +1000","내가 플레이어로 등록되어 있으면 서버 기록에도 반영되고, 아니면 이 기기 잔액에만 적용됩니다.":"如果已注册为玩家，也会同步到服务器记录；否则仅作用于本设备余额。","최고관리자 콘솔":"最高管理员控制台","부관리자 콘솔":"副管理员控制台","관리자 세션 만료 · 자동 로그아웃":"管理员会话过期 · 自动退出","관리자 비밀번호를 입력해 주세요":"请输入管理员密码","관리자 비밀번호가 올바르지 않습니다":"管理员密码错误","설정이 저장되었습니다 · 공지/배율이 즉시 반영되었습니다":"设置已保存 · 公告/倍率立即生效","설정이 저장되었습니다":"设置已保存","설정 저장에 실패했습니다":"保存设置失败","관리자 세션이 만료되었습니다 · 다시 로그인해 주세요":"管理员会话已过期 · 请重新登录","관리자 로그아웃 · 이 기기의 자동 로그인이 해제되었습니다":"管理员已退出 · 已取消此设备的自动登录","플레이어 목록을 불러오지 못했습니다":"无法加载玩家列表","플레이어 로그인":"玩家登录","새 계정 가입":"注册新账号","관리자":"管理员","아이디":"账号","비밀번호":"密码","로그인":"登录","가입하고 바로 로그인":"注册并登录","비밀번호 확인":"确认密码","닉네임 (선택)":"昵称 (可选)","아이디와 비밀번호를 입력해 주세요":"请输入账号和密码","아이디 또는 비밀번호가 올바르지 않습니다.":"账号或密码错误。","비밀번호는 4~64자로 입력해 주세요":"密码请设置为4~64个字符","비밀번호가 서로 일치하지 않습니다":"两次输入的密码不一致","아이디는 한글·영문·숫자·밑줄 2~20자로 입력해 주세요":"账号需为2~20位字母、数字或下划线","로그인 중...":"登录中...","가입 중...":"注册中...","처리 중...":"处理中...","확인 중...":"确认中...","로그인에 실패했습니다":"登录失败","회원가입에 실패했습니다":"注册失败","관리자 로그인에 실패했습니다":"管理员登录失败","다른 계정으로 전환":"切换账号","비밀번호 보기":"显示密码","비밀번호 숨기기":"隐藏密码","👑 관리자 콘솔 열기":"👑 打开管理员控制台","🎁 열쇠 5 · 기본 무기 6종 (리바는 관리자 지급 전용)":"🎁 5把钥匙 · 6种基础武器 (丽瓦仅管理员发放)","세션":"会话","⚡ 빠른 매칭":"⚡ 快速匹配","⚡ 빠른 매칭 시작":"⚡ 开始快速匹配","상대를 찾는 중...":"正在寻找对手...","아직 대기 중인 플레이어가 없어요. 잠시만 기다려 주세요 — 상대가 들어오면 자동으로 매칭됩니다.":"还没有等待中的玩家。请稍等 — 有对手加入后会自动匹配。","✕ 매칭 취소":"✕ 取消匹配","매칭 취소":"取消匹配","기다리는 동안 AI 라이벌과 먼저 1대1 연습해 볼까요?":"等待期间要不要先和AI对手练一局1v1？","🤖 AI와 먼저 연습하기":"🤖 先和AI练习","대기 중에도 다른 탭에서 방 코드 대결로 친구를 직접 초대할 수 있어요.":"等待时也可以在其他标签用房间码对战直接邀请好友。","지금 접속해 있는 다른 플레이어와 실시간 1대1로 바로 겨뤄요! 두 명이 모이면 방 코드 없이 자동으로 3D 아레나가 열립니다.":"马上和当前在线的其他玩家实时1v1对战！两人凑齐后无需房间码，自动开启3D竞技场。","🎮 방 만들기":"🎮 创建房间","방 만들기":"创建房间","맵":"地图","2명":"2人","4명":"4人","6명":"6人","명":"人","친구와 같은 방에 들어가 실시간 3D 배틀! BLUE vs RED · 5선승 · 승리 시 +1 🔑":"和好友进入同一房间实时3D对战！BLUE vs RED · 先胜5局 · 获胜+1 🔑","방을 만들면 6자리 코드가 생깁니다. 친구가 그 코드를 입력하면 같은 방으로 들어와 BLUE / RED 팀 자리를 고릅니다.":"创建房间后会生成6位房间码。好友输入后即可进入同一房间并选择BLUE / RED队伍位置。","🔑 코드로 입장":"🔑 输入代码加入","6자리 방 코드":"6位房间码","입장":"加入","방 코드를 입력하면 바로 입장해서 실시간 3D 대전이 열립니다.":"输入房间码立即进入，开启实时3D对战。","📋 코드 복사":"📋 复制代码","빈 자리":"空位","빠른 매칭 성공! 곧 경기가 자동으로 시작됩니다...":"快速匹配成功！比赛即将自动开始...","▶ 경기 시작":"▶ 开始比赛","🤖 빈 자리 AI 채워서 시작":"🤖 用AI补满空位并开始","호스트가 경기를 시작하면 자동으로 입장됩니다":"房主开始比赛后会自动进入","같은 팀은 협동, 상대 팀은 적!":"同队合作，对方是敌人！","🔄 팀 바꾸기":"🔄 切换队伍","나가기":"离开","내 이름을 탭하거나 팀 바꾸기 버튼으로 BLUE/RED 자리를 옮길 수 있어요. 두 팀에 각각 최소 1명이 있어야 경기를 시작할 수 있습니다.":"点击自己的名字或切换队伍按钮可在BLUE/RED位置间移动。两队各至少需要1人才能开始比赛。","그 팀 자리가 꽉 찼습니다":"那个队伍已满","🔵 BLUE 팀으로 이동!":"🔵 已移动到BLUE队！","🔴 RED 팀으로 이동!":"🔴 已移动到RED队！","방 코드는 6자리입니다":"房间码为6位","방을 찾을 수 없습니다":"找不到房间","방을 찾을 수 없습니다 · 코드를 확인해 주세요":"找不到房间 · 请检查房间码","방이 꽉 찼습니다":"房间已满","양 팀에 각각 최소 1명의 플레이어가 필요합니다":"两队各至少需要1名玩家","빈 자리가 있습니다 · 빈 자리를 AI로 채우거나 인원을 맞춰 주세요":"有空位 · 请用AI补满或凑齐人数","상대방이 나갔습니다":"对手已离开","실시간 PvP를 하려면 닉네임이 필요합니다. 닉네임을 정하면 전 세계 랭킹에도 기록이 올라가요!":"实时PvP需要昵称。设置后记录也会上传到世界排行榜！","실시간 온라인 PvP":"实时在线PvP","1대1 실시간 PvP":"1v1 实时PvP","2대2 실시간 PvP":"2v2 实时PvP","3대3 실시간 PvP":"3v3 实时PvP","크로스로드":"十字路口","대형 · 사통팔달 교차로":"大型 · 四通八达十字路口","교차로":"十字路口","아레나보다 약 1.7배 넓은 80m 교차로. 중앙 4기둥 아치 타워와 네 모퉁이 고지대가 사선 거리를 만든다.":"比竞技场宽约1.7倍的80m十字路口。中央四柱拱门塔与四角高地构成远距离射线。","실시간 3D 1대1 · 2대2 · 3대3":"实时3D 1v1 · 2v2 · 3v3","실시간 채팅":"实时聊天","채팅":"聊天","전체 채팅":"全局聊天","방 채팅":"房间聊天","연결 중...":"连接中...","🟢 연결됨":"🟢 已连接","🟡 연결 중...":"🟡 连接中...","연결됨":"已连接","전송":"发送","메시지 입력":"输入消息","메시지 입력 (욕설은 xxxxx 처리)":"输入消息（脏话自动替换为 xxxxx）","전체 채팅 메시지 입력 (욕설은 xxxxx 처리)":"输入全局聊天消息（脏话替换为 xxxxx）","방 채팅 메시지 입력 (욕설은 xxxxx 처리)":"输入房间聊天消息（脏话替换为 xxxxx）","최대 120자 · 욕설은 자동으로 xxxxx 처리됩니다":"最多120字 · 脏话自动替换为 xxxxx","아직 전체 채팅이 없습니다 · 첫 메시지를 남겨 보세요!":"暂无全局聊天 · 来发第一条消息吧！","아직 방 채팅이 없습니다 · 인사해 보세요!":"暂无房间聊天 · 打个招呼吧！","지금은 참가 중인 방이 없습니다":"当前没有加入的房间","너무 빨리 보내고 있어요 · 잠시 후 다시":"发送太快了 · 请稍后再试","🗑️ 메시지 삭제됨":"🗑️ 已删除消息","탭하여 이 메시지 삭제":"点击删除此消息","🗳️ 맵 투표":"🗳️ 地图投票","다음 판 맵을 고르세요":"选择下一局地图","맵을 눌러 투표하세요 · 표 수만큼 % 확률로 추첨!":"点击地图投票 · 按票数%概率抽选！","투표 완료":"已投票","다른 맵을 누르면 변경":"点击其他地图可更改","당첨":"中选","확률로 뽑힘!":"%概率抽中！","표":"票","개 맵":"张地图","방 맵 선택":"选择房间地图","맵 선택 · 21 ARENAS":"选择地图 · 21 ARENAS","팀 인원에 맞는 맵만 고를 수 있어요":"只显示适合当前人数的地图","전용":"专用","곳 중 선택":" 张可选","변경 ▸":"更改 ▸","이 인원에게는 열린 맵이 아닙니다":"该人数不可选择此地图","🔫 무기 바꾸기":"🔫 更换武器","🔫 무기 바꾸기 · 다음 라운드":"🔫 更换武器 · 下一回合","🔫 무기 바꾸기 (다음 라운드)":"🔫 更换武器（下一回合）","무기 적용!":"应用武器！","🔫 무기 교체 완료 · 다음 라운드 적용!":"🔫 武器已更换 · 下一回合生效！","맵 밖으로 나가서 사망!":"离开地图范围而死亡！","🗺️ 맵 선택":"🗺️ 选择地图","🔓 내 전체 무기 즉시 해금 (57종: 기본 48 + OP 9)":"🔓 立即解锁全部武器 (57种: 基础48 + OP 9)","👑 OP 무기 9종은 최고관리자 세션에서 항상 자동 해금 · 일반 48종은 이 기기에 즉시 저장됩니다.":"👑 9把OP武器在最高管理员会话中始终自动解锁 · 48把普通武器立即保存到本设备。","🔓 전체 무기 해금":"🔓 解锁全部武器","🔓 전체 무기 해금 — 내 계정은 이 기기에서 57종(일반 48 + 👑 OP 9) 즉시 해금, 다른 플레이어는 무기 해금이 기기 저장이라 전체 무기 값만큼 열쇠(🔑)로 대신 지급됩니다.":"🔓 解锁全部武器 — 自己的账号在本设备立即解锁57种(普通48 + 👑 OP 9)，其他玩家的解锁保存在各自设备，因此改为发放等值的钥匙(🔑)。","최고관리자만 전체 무기를 해금해 줄 수 있습니다":"只有最高管理员可以解锁全部武器","🔥 실시간 PvP · 맵 투표 · 57종 무기":"🔥 实时PvP · 地图投票 · 57种武器","아레나 선택":"选择竞技场","💬 실시간 채팅":"💬 实时聊天","🌐 전체 채팅":"🌐 全局聊天","🏠 방 채팅":"🏠 房间聊天","최대 120자":"最多120字","욕설은 자동으로 xxxxx 처리됩니다":"脏话自动替换为 xxxxx","맵을 눌러 투표하세요":"点击地图投票","표 수만큼 % 확률로 추첨!":"按票数%概率抽选！","표 수만큼":"票数","3D 로비 입장":"进入3D大厅","LIVE 3D HUB · 다른 플레이어와 만나기":"LIVE 3D HUB · 与其他玩家见面","← 메뉴로 나가기":"← 返回菜单","3D 로비 · ":"3D大厅 · ","명 접속":"人在线","왼쪽 조이스틱 / WASD 이동 · 드래그로 시점 · 점프 · 아래 버튼으로 매치·무기고·아바타·랭킹 · 🎯 사격장!":"左摇杆 / WASD 移动 · 拖动视角 · 跳跃 · 下方按钮：对战·军械库·头像·排行榜·🎯 靶场！","🔄 화면을 가로로 돌려 주세요!":"🔄 请将屏幕横过来！","RIVALS ARENA는 가로 화면 전용입니다 · 휴대폰을 옆으로 돌리면 바로 시작돼요":"RIVALS ARENA 仅支持横屏 · 把手机横过来即可开始","가로 화면 안내":"横屏提示","3D 로비 허브":"3D大厅枢纽","배틀 게이트":"战斗之门","무기고 부스":"武器库展台","사격 연습장":"射击练习场","랭킹보드":"排行榜","무기 · 스킨 · 아바타":"武器 · 皮肤 · 头像","즉시 사격 훈련":"立即开始射击训练","실시간 글로벌 랭킹":"实时全球排行榜","오프라인 · 랭킹을 불러올 수 없어요":"离线 · 无法加载排行榜","아직 랭킹이 비어 있어요":"排行榜还是空的","헤드기어":"头饰","아이웨어 / 페이스":"眼镜 / 面部","백기어 / 윙":"背部装备 / 翅膀","오라 / 트레일":"光环 / 拖尾","전투 헬멧":"战斗头盔","터프한 전투 헬멧":"硬朗的战斗头盔","닌자 머리띠":"忍者头带","바람에 나부끼는 머리띠":"随风飘动的头带","토끼 귀":"兔耳朵","쫑긋 토끼 귀":"竖起的兔耳朵","고양이 귀":"猫耳朵","야옹 고양이 귀":"喵喵猫耳","천사 링":"天使光环","머리 위 빛나는 링":"头顶闪耀的光环","데빌 혼":"恶魔角","뾰족한 악마 뿔":"尖尖的恶魔角","클래식 블록키":"经典方块","옐로 헤드 · 블루 토르소 · 그린 레그":"黄色头部 · 蓝色躯干 · 绿色双腿","스카이 블루":"天空蓝","맑은 하늘빛 후디":"清爽天蓝连帽衫","포레스트 캠퍼":"森林露营者","숲속 캠퍼 룩":"林间露营造型","네온 핑크":"霓虹粉","킥 받는 네온 핑크":"抢眼霓虹粉","섀도우 블랙":"暗影黑","올블랙 스텔스":"全黑潜行","사이버 고글":"赛博护目镜","듀얼 렌즈 사이버 고글":"双镜片赛博护目镜","배틀 마스크":"战斗面罩","필터 달린 배틀 마스크":"带滤芯的战斗面罩","별 글래스":"星星眼镜","별모양 반짝 글래스":"闪亮的星星眼镜","없음":"无","등 장식 없음":"无背部装饰","택티컬 백팩":"战术背包","든든한 택티컬 백팩":"结实的战术背包","히어로 망토":"英雄披风","바람을 가르는 망토":"迎风飞扬的披风","카타나 꽂이":"武士刀鞘","등에 멘 카타나":"背在身后的武士刀","배틀 실드":"战斗盾牌","등에 멘 라운드 실드":"背在身后的圆盾","네온 윙":"霓虹翅膀","빛나는 네온 날개":"发光的霓虹翅膀","제트팩":"喷气背包","불꽃 뿜는 제트팩":"喷火的喷气背包","오라 없음":"无光环","글로우 링":"发光环","발밑 글로우 링":"脚下的发光环","스파크":"火花","톡톡 튀는 스파크":"噼啪四溅的火花","이모탈 파이어":"炼狱火焰","타오르는 불꽃 오라":"熊熊燃烧的火焰光环","프로스트 오라":"冰霜光环","서리 결정 오라":"冰霜结晶光环","레인보우 오라":"彩虹光环","무지갯빛 오라":"五彩斑斓的光环","승률":"胜率","헤드샷률":"爆头率","최고 연승":"最高连胜","최근 주력 무기":"最近常用武器","그랜드마스터":"宗师","최고 티어 달성 · GRANDMASTER":"已达最高段位 · GRANDMASTER","🔥 7일 출석":"🔥 7日签到","일째":"天","오늘 출석 완료 ✓":"今日已签到 ✓","오늘 출석 받기":"今日签到","오늘 출석 보상은 이미 받았어요!":"今日签到奖励已领取!","무기 살펴보기":"检视武器","무기 살펴보기 (I)":"检视武器 (I)","이모트":"表情动作","손 흔들기":"挥手","손 흔들기 (Z)":"挥手 (Z)","댄스 (X)":"跳舞 (X)","브이":"剪刀手","브이 (V)":"剪刀手 (V)","도발":"挑衅","도발 (B)":"挑衅 (B)","가까이 있는 플레이어":"附近的玩家","1v1 신청":"发起1v1","잠시 후 다시 신청할 수 있어요":"请稍后再试","⚔️ 1v1 신청을 보냈어요! 수락을 기다리는 중...":"⚔️ 已发送1v1邀请! 等待对方接受...","1v1 대결 신청":"1v1 对战邀请","수락":"接受","거절":"拒绝","1v1 신청이 거절되었습니다":"1v1邀请被拒绝了","⚔️ 1v1 대결 성사! 곧 경기가 시작됩니다":"⚔️ 1v1对战成立! 即将开始","⚔️ 1v1 대결 수락! 곧 경기가 시작됩니다":"⚔️ 已接受1v1! 即将开始","⚔️ 1v1 대결 성사! 곧 경기가 자동으로 시작됩니다...":"⚔️ 1v1对战成立! 比赛即将自动开始...","57종 무기로 24개 아레나를 지배하라!":"用57种武器制霸24个竞技场!","1대1 듀얼부터 3대3 팀전, 개인전 FFA와 메가 보스전까지 — 57종 무기로 24개 아레나를 지배하라!":"从1v1决斗到3v3团队战、个人战FFA与巨型Boss战 — 用57种武器制霸24个竞技场!","맵 선택 · 24 ARENAS":"选择地图 · 24 ARENAS","구름 성채":"云上城堡","하늘 섬 · 황금 다리 · 중앙 성채":"天空岛屿 · 黄金桥 · 中央城堡","하늘 성채":"天空城堡","84m 하늘에 떠 있는 다섯 섬의 성채. 황금 다리와 중앙 구름 성채, 발밑이 구름 낭떠러지라 떨어지면 즉사한다!":"漂浮在84m高空中的五座天空岛屿城塞。黄金桥与中央云端城堡，脚下是云海悬崖，掉落即死!","벚꽃 정원":"樱花庭院","도리이 · 연못 아치교 · 벚꽃 나무":"鸟居 · 池塘拱桥 · 樱花树","80m 봄날의 벚꽃 정원. 진홍빛 도리이 문과 잉어 연못 위 아치교, 분홍 벚꽃 수관과 따뜻한 석등이 가득하다.":"80m春日樱花庭院。朱红鸟居、锦鲤池上的拱桥、粉色樱花树冠与温暖石灯遍布其中。","네온 시티":"霓虹都市","네온 빌딩 · 스카이브리지 · 점프패드":"霓虹大楼 · 空中廊桥 · 弹跳板","80m 사이버펑크 황혼의 옥상 도시. 시안·마젠타 빌보드와 12개 타워, 하늘을 잇는 스카이브리지와 점프패드가 번쩍인다.":"80m赛博朋克黄昏屋顶都市。青色与品红广告牌、12座高塔、连接天空的廊桥与弹跳板闪闪发光。","매치":"对战","랭킹":"排行榜","클래식 로비":"经典大厅","매치 선택":"选择对战","빠른 매칭":"快速匹配","AI 연습":"AI练习","3D 아바타 미리보기":"3D头像预览","언어":"语言","앱 표시 언어 설정":"应用显示语言","클래식 메뉴 보기":"查看经典菜单","2D 로비 · 무기고 · 퀘스트 · 랭킹을 한 화면에서":"大厅 · 武器库 · 任务 · 排行榜 一屏查看","로비 메뉴":"大厅菜单","실시간 1대1 온라인":"实时1对1在线","AI 라이벌 · 5선승":"AI对手 · 五局三胜","팀워크 승부":"团队配合对决","3인 팀 배틀":"3人团队战","친구와 실시간 대전":"与好友实时对战","사격 훈련장 · 60초":"射击训练场 · 60秒","모드 · 맵 · 난이도 전체":"模式 · 地图 · 难度 全部","3D 로비":"3D大厅","1v1 · 2v2 · 3v3":"1v1 · 2v2 · 3v3","아바타 꾸미기":"装扮头像"}};

  var DICT_EXTRA = {"en": {"해적선": "Pirate Ship", "PIRATE SHIP": "PIRATE SHIP", "돛대 · 나무 통 · 황금 나침반": "Masts · Barrels · Golden Compass", "바다 위 대형 범선의 갑판. 흰 돛을 단 세 돛대와 선장실 아치, 나무 통, 황금 나침반과 푸른 수평선이 펼쳐진다.": "The deck of a great sailing ship at sea. Three masts with white sails, a captain's cabin arch, wooden barrels, a golden compass and a blue horizon.", "우주 정거장": "Space Station", "SPACE STATION": "SPACE STATION", "지구 곡선 · 에너지 링 · 무중력 점프패드": "Earth curve · Energy rings · Zero-G jump pads", "지구 곡선이 보이는 우주 돔 정거장. 발광 에너지 링과 곡선 코리더 아치, 강력한 무중력 점프패드, 별빛이 가득한 스카이가 반짝인다.": "A space-dome station overlooking Earth's curve. Glowing energy rings, curved corridor arches, boosted zero-G jump pads and a starlit sky.", "캔디 월드": "Candy World", "CANDY WORLD": "CANDY WORLD", "롤리팝 가로수 · 도넛 아치 · 컵케이크 포탑": "Lollipop orchard · Donut arches · Cupcake turrets", "파스텔 핑크와 민트빛 광장. 거대한 둥근 막대사탕 가로수와 도넛 아치, 컵케이크 포탑, 달콤한 구름 하늘이 반긴다.": "A pastel pink and mint plaza with giant round lollipop trees, donut arches, cupcake turrets and a sweet cloudy sky.", "고대 신전": "Ancient Temple", "ANCIENT TEMPLE": "ANCIENT TEMPLE", "이끼 기둥 · 무너진 아치 · 금빛 제단": "Mossy columns · Ruined arches · Golden altar", "이끼 낀 원통 신전 기둥과 무너진 아치문이 둘러싼 금빛 제단. 둥근 열대수와 폭포, 안개 낀 산맥이 신비롭게 펼쳐진다.": "A golden altar ringed by mossy round temple columns and ruined archways, with round tropical trees, waterfalls and misty mountains.", "스나이퍼 원샷": "Sniper One-Shot", "SNIPER ONE-SHOT": "SNIPER ONE-SHOT", "저격총 고정 · 한 방 즉사 · 5선승": "Sniper locked · One-shot kill · First to 5", "저격총 고정 · 한 방 즉사": "Sniper only · One-shot kill", "근접 칼전": "Melee Only", "MELEE ONLY": "MELEE ONLY", "근접 무기 고정 · 이동속도 1.2배 · 5선승": "Melee locked · 1.2× move speed · First to 5", "근접 무기 고정 · 스피드 1.2×": "Melee only · 1.2× speed", "무기 랜덤전": "Gun Game", "GUN GAME": "GUN GAME", "킬할 때마다 무기 교체 · 선착 6킬 승리": "Weapon changes every kill · First to 6 kills", "킬마다 무기 교체 · 선착 6킬": "New weapon each kill · First to 6 kills", "헤드샷 콤보": "Headshot Combo", "연속 헤드샷 보너스!": "Consecutive headshot bonus!", "연속 헤드샷! 보너스 +": "Headshot streak! Bonus +", "헤드샷 4연속! 보너스 점수 폭발": "4 headshots in a row! Bonus explosion", "🏃 파쿠르 정복! 오늘의 보물 열쇠는 이미 받았어요 · 내일 다시!": "🏃 Parkour conquered! Today's treasure key is already claimed · Come back tomorrow!", "✨ 보물 상자 발견! +1 🔑 열쇠 획득! (하루 1회)": "✨ Treasure chest found! +1 🔑 key earned! (once per day)", "연속 헤드샷 보너스": "Consecutive headshot bonus", "피부톤": "Skin Tone", "18 프리셋 + 자유 HEX": "18 presets + free HEX", "헤어스타일": "Hairstyle", "18 스타일 + 자유 HEX": "18 styles + free HEX", "눈 / 눈썹 표정": "Eyes · Brows", "13 표정 + 눈동자 HEX": "13 expressions + iris HEX", "입 표정": "Mouth", "헤드기어 / 모자": "Headgear · Hats", "아이웨어 / 마스크": "Eyewear · Mask", "상의 / 재킷": "Top · Jacket", "패턴 / 데칼": "Pattern · Decal", "하의 / 신발": "Pants · Shoes", "백기어 / 윙": "Back Gear · Wings", "오라 / 잔상": "Aura · Trail", "체형 미세 조절": "Body Ratio", "머리 · 어깨 · 키 ±10% (시각 전용)": "Head · Shoulders · Height ±10% (visual only)", "🎲 랜덤 조합": "🎲 Random", "↺ 기본값": "↺ Reset", "저장": "Save", "불러오기": "Load", "자유 HEX": "Free HEX", "피부": "Skin", "헤어": "Hair", "눈동자": "Iris", "헤드기어": "Head", "아이웨어": "Glasses", "상의": "Top", "소매": "Sleeve", "바지": "Pants", "신발": "Shoes", "백기어": "Back", "오라": "Aura", "머리 크기": "Head Size", "어깨 너비": "Shoulder Width", "키": "Height", "🎲 랜덤 조합! 완전 새로운 아바타 탄생": "🎲 Random combo! A brand new avatar is born", "↺ 아바타를 기본값으로 되돌렸어요": "↺ Avatar reset to default", "코디 1": "Look 1", "코디 2": "Look 2", "코디 3": "Look 3", "코디 1은 아직 비어 있어요": "Look 1 slot is empty", "💾 코디 1 저장 완료!": "💾 Look 1 saved!", "📂 코디 1 불러오기 완료!": "📂 Look 1 loaded!", "탑햇": "Top Hat", "마법사 모자": "Wizard Hat", "카우보이 모자": "Cowboy Hat", "사무라이 투구": "Samurai Kabuto", "베레모": "Beret", "해적 두건": "Pirate Bandana", "바이킹 투구": "Viking Helm", "꽃 화환": "Flower Crown", "벼킷햇": "Bucket Hat", "드래곤 뿔": "Dragon Horns", "티아라": "Crystal Tiara", "사이보그 헬름": "Cyborg Helm", "네온 고글": "Neon Goggles", "사이버 마스크": "Cyber Mask", "선글라스": "Sunglasses", "안대": "Eye Patch", "VR 바이저": "VR Visor", "여우 가면": "Fox Mask", "픽셀 글래스": "Pixel Shades", "단안경": "Gold Monocle", "해골 마스크": "Skull Mask", "섀도 닌자": "Shadow Ninja", "스틸 나이트": "Steel Knight", "로열 가운": "Royal Robe", "해저드 슈트": "Hazmat Suit", "펑크 재킷": "Punk Jacket", "어스트로 슈트": "Astro Suit", "천사 날개": "Angel Wings", "악마 날개": "Demon Wings", "호버 드론": "Hover Drone", "일렉 기타": "Electric Guitar", "영웅 깃발": "Hero Banner", "등불": "Spirit Lantern", "사신의 낫": "Reaper Scythe", "로켓 부스터": "Rocket Thruster", "볼트 오라": "Volt Aura", "톡식 오라": "Toxic Aura", "사쿠라 오라": "Sakura Aura", "갤럭시 오라": "Galaxy Aura", "골든 오라": "Golden Aura", "보이드 오라": "Void Aura", "자동": "Auto", "스노우": "Snow", "포슬린": "Porcelain", "아이보리": "Ivory", "크림": "Cream", "피치": "Peach", "로즈": "Rose", "허니": "Honey", "애프리콧": "Apricot", "샌드": "Sand", "탠": "Tan", "브론즈": "Bronze", "캐러멜": "Caramel", "앰버": "Amber", "코코아": "Cocoa", "체스트넛": "Chestnut", "에스프레소": "Espresso", "에보니": "Ebony", "옵시디언": "Obsidian", "짧은 스포츠": "Sport Crop", "스파이크": "Spiky", "단발 보브": "Bob Cut", "장발": "Long Flow", "포니테일": "Ponytail", "트윈테일": "Twin Tails", "곱슬": "Curly", "모히칸": "Mohawk", "울프컷": "Wolf Cut", "사이드파트": "Side Part", "삭발": "Buzz Cut", "아프로": "Afro", "댕기머리": "Twin Braids", "포마드": "Slick Back", "헝클": "Messy", "상투": "Top Knot", "히메컷": "Hime Cut", "네온 스파이크": "Neon Spikes", "웃는 눈": "Happy", "쿨": "Cool", "분노": "Angry", "별눈": "Star Eyes", "하트눈": "Heart Eyes", "고양이눈": "Cat Eyes", "윙크": "Wink", "졸림": "Sleepy", "놀람": "Shocked", "네온 글로우": "Neon Glow Eyes", "빙글빙글": "Swirl", "매서운 눈": "Sharp", "씨익": "Grin", "오": "Open", "고양이입": "Cat Mouth", "무표정": "Flat", "삐침": "Frown", "메롱": "Tongue", "송곳니": "Fang", "뽀뽀": "Kiss", "활짝": "Big Smile", "스트라이프": "Stripes", "그라디언트": "Gradient", "카모": "Camo", "체크": "Check", "사이버 라인": "Cyber Lines", "별": "Stars", "번개": "Lightning", "도트": "Dots", "플레임": "Flame", "타이거": "Tiger", "운동화": "Sneakers", "전투화": "Combat Boots", "하이탑": "High-Tops", "메카 부츠": "Mecha Boots", "슬리퍼": "Slippers", "축구화": "Cleats", "카우보이 부츠": "Cowboy Boots", "아이스 스케이트": "Ice Skates", "번개 부츠": "Thunder Boots", "마법 신발": "Magic Shoes", "토끼 슬리퍼": "Bunny Slippers", "황금 부츠": "Golden Boots", "📜 관리 기록": "📜 Audit Log", "📊 통계·공지": "📊 Stats · Notice", "👥 유저 관리": "👥 Players", "🛡️ 치트·무기": "🛡️ Cheats · Weapons", "총 유저": "Total Players", "현재 온라인": "Online Now", "차단 중": "Banned", "부관리자": "Sub-admins", "뮤트 중": "Muted", "임명은 최고관리자만": "Owner appoints", "온라인": "Online", "차단됨": "Banned", "뮤트됨": "Muted", "RP 높은순": "Highest RP", "최근 활동순": "Recent Activity", "킬 많은순": "Most Kills", "열쇠 많은순": "Most Keys", "닉네임순": "Nickname", "닉네임 / ID 검색": "Search nickname / ID", "정렬": "Sort", "불러오는 중...": "Loading...", "조건에 맞는 유저가 없습니다.": "No players match the filter.", "🔄 플레이어 새로고침": "🔄 Refresh Players", "유저": "User", "👑 최고": "👑 Owner", "🛡️ 부관": "🛡️ Sub", "← 목록": "← List", "🪪 닉네임 변경": "🪪 Change Nickname", "💾 저장": "💾 Save", "📊 능력치 조정": "📊 Adjust Stats", "최고관리자": "Owner", "💾 전적 저장 (RP · 승 · 패 · 킬)": "💾 Save Stats (RP · W · L · K)", "🔑 직접 설정": "🔑 Set directly", "💠 직접 설정": "💠 Set directly", "⚔️ 제재 · 운영": "⚔️ Moderation", "⚠️ 경고 발송": "⚠️ Send Warning", "경고 문구 (예: 욕설 금지)": "Warning text (e.g. No swearing)", "⚠️ 발송": "⚠️ Send", "🔇 채팅 뮤트": "🔇 Chat Mute", "뮤트 아님": "Not muted", "뮤트 사유 (선택)": "Mute reason (optional)", "10분": "10 min", "1시간": "1 hour", "24시간": "24 hours", "🔊 해제": "🔊 Unmute", "👢 강제 킥": "👢 Force Kick", "대전방 · 매치 즉시 퇴장": "Instant exit from room / match", "킥 사유 (선택)": "Kick reason (optional)", "👢 강제 퇴장": "👢 Kick Now", "🚫 차단": "🚫 Ban", "현재 차단 중": "Currently banned", "✅ 차단 해제": "✅ Unban", "기간 또는 영구 · 사유 기록": "Timed or permanent · reason saved", "차단 사유 (선택)": "Ban reason (optional)", "1일": "1 day", "7일": "7 days", "30일": "30 days", "영구": "Permanent", "👑 관리자 도구": "👑 Admin Tools", "최고관리자 전용": "Owner only", "🛡️ 부관 임명": "🛡️ Appoint Sub", "🛡️ 부관 해제": "🛡️ Remove Sub", "🔓 전체 무기 해금": "🔓 Unlock All Weapons", "🎁 친구 선물": "🎁 Gift", "확인 후 즉시 지급": "Granted after confirm", "🔑 +50 선물": "🔑 +50 Gift", "💠 +500 선물": "💠 +500 Gift", "⚠️ 되돌릴 수 없는 작업": "⚠️ Irreversible", "확인 팝업 필수": "Confirm popup required", "↺ 기록 초기화": "↺ Reset Records", "🔄 즉시 동기화": "🔄 Sync Now", "🗑️ 유저 삭제": "🗑️ Delete Player", "RP · 승 · 패 · 킬 · 🔑 · 💠 조정, 전체 무기 해금, 선물, 기록 초기화, 유저 삭제, 부관리자 임명은 최고관리자만 할 수 있습니다.": "RP · W · L · K · 🔑 · 💠 edits, weapon unlock, gifts, resets, deleting players and appointing sub-admins are owner-only.", "관리자 · 대상 · 내용 검색": "Search admin · target · details", "제재": "Moderation", "지급": "Grant", "역할": "Role", "수정": "Edit", "삭제": "Delete", "공지": "Notice", "아직 기록이 없습니다.": "No records yet.", "조건에 맞는 기록이 없습니다.": "No matching records.", "⚠️ 서버 감사 로그를 불러오지 못해 이 기기에 임시 저장된 기록을 보여줍니다.": "⚠️ Could not load the server audit log — showing records saved on this device.", "차단": "Ban", "차단 해제": "Unban", "뮤트": "Mute", "뮤트 해제": "Unmute", "경고": "Warning", "강제 퇴장": "Force Kick", "열쇠·리바 지급": "Keys · Riva grant", "선물": "Gift", "부관 임명": "Appoint Sub", "부관 해제": "Remove Sub", "능력치 수정": "Stat edit", "기록 초기화": "Reset records", "유저 삭제": "Delete player", "공지 변경": "Notice changed", "설정 변경": "Settings changed", "🔇 채팅 뮤트 중": "🔇 Chat muted", "최고관리자 콘솔": "Owner Console", "부관리자 콘솔": "Sub-admin Console", "적용": "Apply", "3판 플레이": "Play 3 matches", "10킬 달성": "Reach 10 kills", "로비 이모트 · 파쿠르 체험": "Lobby emote · parkour", "첫 승리": "First Victory", "킬 10": "10 Kills", "킬 50": "50 Kills", "5연승": "5 Win Streak", "파쿠르 정복": "Parkour Conqueror", "아바타 꾸미기": "Avatar Stylist", "사격 훈련 15점": "Range 15 Points", "5킬 콤보": "5-Kill Combo", "맵 투어": "Map Tour", "10판 플레이": "Play 10 Matches", "이모트 마스터": "Emote Master", "헤드샷 10": "10 Headshots", "1대1 · 팀전에서 첫 승리를 거두기": "Win your first 1v1 or team match", "누적 10명 처치": "10 total eliminations", "누적 50명 처치": "50 total eliminations", "5판 연속 승리": "Win 5 matches in a row", "3D 로비 파쿠르 8단 정상에 오르기": "Reach the top of the 8-step 3D lobby parkour", "아바타 스튜디오에서 코디를 완성하기": "Complete a look in the Avatar Studio", "60초 훈련장에서 15점 이상 획득": "Score 15+ in the 60s training range", "한 판에서 5연속 처치 달성": "Get 5 kills in a row in one match", "서로 다른 맵 10곳 플레이": "Play 10 different maps", "매치 10판 완료": "Complete 10 matches", "로비 이모트 4종 모두 사용": "Use all 4 lobby emotes", "누적 헤드샷 10회": "10 total headshots", "업적 배지": "Achievement Badges", "🏅 해금 완료": "🏅 Unlocked", "🏅 내 업적 배지": "🏅 My Achievement Badges", "일일 퀘스트 9종은 매일 자정에 새로 열리고, 도전 퀘스트와 업적 배지 12종은 한 번만 달성하는 누적 목표입니다. 보상은": "Nine daily quests reset at midnight; challenge quests and 12 achievement badges are one-time cumulative goals. Rewards are", "로 무기를 해금하세요!": " to unlock weapons!", "일일": "Daily", "도전": "Challenge", "업적": "Achievement", "빙하 수정 동굴": "Glacier Crystal Cave", "빙하 동굴 · 얼음 아치 · 오로라": "Glacier Cave · Ice Arches · Aurora", "빙하 동굴": "Glacier Cave", "80m 빙하 수정 동굴. 투명한 시안빛 얼음 아치와 결정 기둥, 중앙 오로라 수정 첨탑과 얼어붙은 호수가 극광 아래 빛난다.": "An 80m glacier crystal cave. Translucent cyan ice arches, crystal pillars, a central aurora crystal spire and a frozen lake glow under the polar lights.", "사이버 도장": "Cyber Dojo", "붉은 도리이 · 네온 격자 · 기와 지붕": "Red Torii · Neon Grid · Tiled Roofs", "80m 밤하늘 아래 사이버 도장. 붉은 토리이와 네온 격자 바닥, 전통 기와 곡선 지붕의 사각 누각과 등불이 빛난다.": "An 80m cyber dojo under the night sky. Red torii gates, a neon grid floor, curved tiled-roof pavilions and glowing lanterns shine in the dark.", "주간 퀘스트": "Weekly Quests", "주간 완료": "Weekly Done", "이번 주 20판 플레이": "Play 20 matches this week", "이번 주 100킬 달성": "Get 100 kills this week", "이번 주 10승 달성": "Win 10 matches this week", "일일 퀘스트 9종은 매일 자정에, 주간 퀘스트 3종은 매주 월요일 0시에 새로 열리고, 도전 퀘스트와 업적 배지 12종은 한 번만 달성하는 누적 목표입니다. 보상은": "Nine daily quests reset at midnight and three weekly quests reset every Monday 00:00; challenge quests and 12 achievement badges are one-time cumulative goals. Rewards are", "· 주간": "· weekly", "· 업적": "· achievements", "일일 퀘스트는 매일 자정, 주간 퀘스트는 매주 월요일 0시(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!": "Daily quests reset at midnight and weekly quests every Monday 00:00 (KST) · Earn Keys from quests, wins, and 15 pts in training!", "📊 활동 · 티어 요약": "📊 Activity · Tier Summary", "🏅 티어 분포": "🏅 Tier Distribution", "📅 최근 7일 활동": "📅 Activity · Last 7 Days", "🕒 최근 24시간 활동": "🕒 Activity · Last 24 Hours", "활동": "Active", "신규": "New", "24시간 전": "24h ago", "지금": "Now", "⏰ 만료됨(해제 권장)": "⏰ Expired (unban recommended)", "⏰ 만료됨": "⏰ Expired", "⏰ 차단 만료됨": "⏰ Ban expired", "원클릭 해제": "One-click unban", "⏰ 만료됨 → ✅ 지금 해제": "⏰ Expired → ✅ Unban now", "✅ 차단 해제 (확인 팝업)": "✅ Unban (confirm)", "⚡ 빠른 공지 프리셋": "⚡ Quick Notice Presets", "🛠️ 점검 안내": "🛠️ Maintenance", "🎉 이벤트 안내": "🎉 Event", "📜 규칙 안내": "📜 Rules", "🛠️ 서버 점검 안내 · 오늘 밤 23:00~24:00(한국 시간) 잠시 접속이 불안정할 수 있습니다. 양해 부탁드립니다!": "🛠️ Server maintenance · Tonight 23:00–24:00 (KST) connection may be briefly unstable. Thank you for understanding!", "🎉 주간 이벤트 진행 중! 이번 주 20판 플레이 · 100킬 · 10승 주간 퀘스트를 달성하고 🔑 열쇠 보상을 받아 가세요!": "🎉 Weekly event live! Complete this week’s 20 matches · 100 kills · 10 wins weekly quests and claim 🔑 Key rewards!", "📜 함께 즐기는 아레나! 욕설 · 팀킬 · 핵 사용은 즉시 차단됩니다. 매너 플레이로 모두가 즐거운 경기 만들어 주세요!": "📜 An arena we all enjoy! Profanity · team-killing · hacks lead to an immediate ban. Play fair and keep it fun for everyone!", "🚀 저중력 배틀": "🚀 Low Gravity Battle", "LOW GRAVITY": "LOW GRAVITY", "중력 0.45× · 점프 높이 ↑ · 공중전 · 5선승": "Gravity 0.45× · Higher jumps · Aerial duels · First to 5", "중력 0.45× · 점프 높이 ↑ · 공중전": "Gravity 0.45× · Higher jumps · Aerial duels", "⚡ 터보 대시": "⚡ Turbo Dash", "TURBO SPEED": "TURBO SPEED", "이동속도 1.35× · 빠른 템포 근접·돌격전 · 5선승": "Move speed 1.35× · Fast-paced rush combat · First to 5", "이동속도 1.35× · 빠른 템포 · 5선승": "Move speed 1.35× · Fast tempo · First to 5", "이동속도 1.35× · 빠른 템포": "Move speed 1.35× · Fast tempo", "저중력 배틀": "Low Gravity Battle", "터보 대시": "Turbo Dash", "빙하·도장 개척자": "Glacier · Dojo Pioneer", "신규 맵 빙하 수정 동굴 · 사이버 도장 모두 플레이": "Play both new maps: Glacier Crystal Cave and Cyber Dojo", "특수 모드 매니아": "Special Mode Maniac", "특수 모드 5종 중 3종 이상 플레이": "Play 3 or more of the 5 special modes", "주간 퀘스트 완료": "Weekly Quest Complete", "주간 퀘스트 보상을 1회 수령": "Claim a weekly quest reward once", "킬 100": "100 Kills", "누적 100명 처치": "100 total eliminations", "일일 퀘스트 9종은 매일 자정에, 주간 퀘스트 3종은 매주 월요일 0시에 새로 열리고, 도전 퀘스트와 업적 배지 16종은 한 번만 달성하는 누적 목표입니다. 보상은": "Nine daily quests reset at midnight and three weekly quests reset every Monday 00:00; challenge quests and 16 achievement badges are one-time cumulative goals. Rewards are", "일일 퀘스트 9종은 매일 자정에 새로 열리고, 도전 퀘스트와 업적 배지 16종은 한 번만 달성하는 누적 목표입니다. 보상은": "Nine daily quests reset at midnight; challenge quests and 16 achievement badges are one-time cumulative goals. Rewards are"}, "ja": {"해적선": "海賊船", "돛대 · 나무 통 · 황금 나침반": "マスト・木の樽・黄金の羅針盤", "바다 위 대형 범선의 갑판. 흰 돛을 단 세 돛대와 선장실 아치, 나무 통, 황금 나침반과 푸른 수평선이 펼쳐진다.": "海に浮かぶ大型帆船の甲板。白い帆の三本マストと船長室のアーチ、木の樽、黄金の羅針盤、青い水平線が広がる。", "우주 정거장": "宇宙ステーション", "지구 곡선 · 에너지 링 · 무중력 점프패드": "地球の曲線・エネルギリング・無重力ジャンプパッド", "지구 곡선이 보이는 우주 돔 정거장. 발광 에너지 링과 곡선 코리더 아치, 강력한 무중력 점프패드, 별빛이 가득한 스카이가 반짝인다.": "地球の曲線が見える宇宙ドームのステーション。発光エネルギリング、曲線コリドアーチ、強力な無重力ジャンプパッド、星空のスカイ。", "캔디 월드": "キャンディワールド", "롤리팝 가로수 · 도넛 아치 · 컵케이크 포탑": "ロリポップ並木・ドーナツアーチ・カップケーキ砲塔", "파스텔 핑크와 민트빛 광장. 거대한 둥근 막대사탕 가로수와 도넛 아치, 컵케이크 포탑, 달콤한 구름 하늘이 반긴다.": "パステルピンクとミントの広場。巨大な丸いロリポップの木々、ドーナツアーチ、カップケーキ砲塔、甘い雲の空。", "고대 신전": "古代神殿", "이끼 기둥 · 무너진 아치 · 금빛 제단": "苔の柱・崩れたアーチ・黄金の祭壇", "이끼 낀 원통 신전 기둥과 무너진 아치문이 둘러싼 금빛 제단. 둥근 열대수와 폭포, 안개 낀 산맥이 신비롭게 펼쳐진다.": "苔むした円柱の神殿柱と崩れたアーチ門に囲まれた黄金の祭壇。丸い熱帯樹と滝、霧の山脈が神秘的に広がる。", "스나이퍼 원샷": "スナイパー・ワンショット", "저격총 고정 · 한 방 즉사 · 5선승": "狙撃銃固定・一撃即死・5本先取", "저격총 고정 · 한 방 즉사": "狙撃銃固定・一撃即死", "근접 칼전": "近接ナイフ戦", "근접 무기 고정 · 이동속도 1.2배 · 5선승": "近接武器固定・移動速度1.2倍・5本先取", "근접 무기 고정 · 스피드 1.2×": "近接武器固定・スピード1.2×", "무기 랜덤전": "武器ランダム戦", "킬할 때마다 무기 교체 · 선착 6킬 승리": "キルごとに武器チェンジ・先に6キルで勝利", "킬마다 무기 교체 · 선착 6킬": "キルごとに武器チェンジ・先に6キル", "헤드샷 콤보": "ヘッドショットコンボ", "연속 헤드샷 보너스!": "連続ヘッドショットボーナス!", "연속 헤드샷! 보너스 +": "連続ヘッドショット! ボーナス +", "헤드샷 4연속! 보너스 점수 폭발": "4連続ヘッドショット! ボーナス得点爆発", "🏃 파쿠르 정복! 오늘의 보물 열쇠는 이미 받았어요 · 내일 다시!": "🏃 パルクール制覇! 今日の宝物キーは受け取り済み · また明日!", "✨ 보물 상자 발견! +1 🔑 열쇠 획득! (하루 1회)": "✨ 宝物箱を発見! +1 🔑 キー獲得! (1日1回)", "피부톤": "肌の色", "18 프리셋 + 자유 HEX": "18プリセット + 自由HEX", "헤어스타일": "髪型", "18 스타일 + 자유 HEX": "18スタイル + 自由HEX", "눈 / 눈썹 표정": "目・眉の表情", "13 표정 + 눈동자 HEX": "13表情 + 瞳HEX", "입 표정": "口元の表情", "헤드기어 / 모자": "ヘッドギア・帽子", "아이웨어 / 마스크": "アイウェア・マスク", "상의 / 재킷": "トップス・ジャケット", "패턴 / 데칼": "パターン・デカール", "하의 / 신발": "ボトム・靴", "백기어 / 윙": "背中装備・翼", "오라 / 잔상": "オーラ・残像", "체형 미세 조절": "体型の微調整", "머리 · 어깨 · 키 ±10% (시각 전용)": "頭・肩・身長 ±10%（見た目のみ）", "🎲 랜덤 조합": "🎲 ランダム", "↺ 기본값": "↺ リセット", "저장": "保存", "불러오기": "読込", "자유 HEX": "自由HEX", "피부": "肌", "헤어": "髪", "눈동자": "瞳", "헤드기어": "頭", "아이웨어": "アイウェア", "상의": "トップス", "소매": "袖", "바지": "ズボン", "신발": "靴", "백기어": "背中", "오라": "オーラ", "머리 크기": "頭の大きさ", "어깨 너비": "肩幅", "키": "身長", "🎲 랜덤 조합! 완전 새로운 아바타 탄생": "🎲 ランダム！全く新しいアバター誕生", "↺ 아바타를 기본값으로 되돌렸어요": "↺ アバターを初期状態に戻しました", "코디 1": "コーデ 1", "코디 2": "コーデ 2", "코디 3": "コーデ 3", "코디 1은 아직 비어 있어요": "コーデ1はまだ空です", "💾 코디 1 저장 완료!": "💾 コーデ1 保存完了！", "📂 코디 1 불러오기 완료!": "📂 コーデ1 読込完了！", "탑햇": "トップハット", "마법사 모자": "魔法使いの帽子", "카우보이 모자": "カウボーイハット", "사무라이 투구": "侍の兜", "베레모": "ベレー帽", "해적 두건": "海賊のバンダナ", "바이킹 투구": "ヴァイキングの兜", "꽃 화환": "花冠", "벼킷햇": "バケットハット", "드래곤 뿔": "ドラゴンの角", "티아라": "ティアラ", "사이보그 헬름": "サイボーグヘルム", "네온 고글": "ネオンゴーグル", "사이버 마스크": "サイバーマスク", "선글라스": "サングラス", "안대": "眼帯", "VR 바이저": "VRバイザー", "여우 가면": "狐のお面", "픽셀 글래스": "ピクセル眼鏡", "단안경": "単眼鏡", "해골 마스크": "スカルマスク", "섀도 닌자": "シャドウ忍者", "스틸 나이트": "スチールナイト", "로열 가운": "ロイヤルローブ", "해저드 슈트": "防護スーツ", "펑크 재킷": "パンクジャケット", "어스트로 슈트": "アストロスーツ", "천사 날개": "天使の翼", "악마 날개": "悪魔の翼", "호버 드론": "ホバードローン", "일렉 기타": "エレキギター", "영웅 깃발": "英雄の旗", "등불": "提灯", "사신의 낫": "死神の鎌", "로켓 부스터": "ロケットブースター", "볼트 오라": "ボルトオーラ", "톡식 오라": "トキシックオーラ", "사쿠라 오라": "サクラオーラ", "갤럭시 오라": "ギャラクシーオーラ", "골든 오라": "ゴールデンオーラ", "보이드 오라": "ヴォイドオーラ", "자동": "自動", "스노우": "スノウ", "포슬린": "ポーセリン", "아이보리": "アイボリー", "크림": "クリーム", "피치": "ピーチ", "로즈": "ローズ", "허니": "ハニー", "애프리콧": "アプリコット", "샌드": "サンド", "탠": "タン", "브론즈": "ブロンズ", "캐러멜": "キャラメル", "앰버": "アンバー", "코코아": "ココア", "체스트넛": "チェスナット", "에스프레소": "エスプレッソ", "에보니": "エボニー", "옵시디언": "オブシディアン", "짧은 스포츠": "スポーツショート", "스파이크": "スパイク", "단발 보브": "ボブカット", "장발": "ロング", "포니테일": "ポニーテール", "트윈테일": "ツインテール", "곱슬": "カーリー", "모히칸": "モヒカン", "울프컷": "ウルフカット", "사이드파트": "サイドパート", "삭발": "ベリーショート", "아프로": "アフロ", "댕기머리": "三つ編みツイン", "포마드": "ポマード", "헝클": "寝ぐせ", "상투": "ちょんまげ", "히메컷": "姫カット", "네온 스파이크": "ネオンスパイク", "웃는 눈": "笑顔の目", "쿨": "クール", "분노": "怒り", "별눈": "星の目", "하트눈": "ハートの目", "고양이눈": "猫の目", "윙크": "ウインク", "졸림": "眠そう", "놀람": "驚き", "네온 글로우": "ネオングロー", "빙글빙글": "ぐるぐる", "매서운 눈": "鋭い目", "씨익": "ニヤリ", "오": "ポカン", "고양이입": "猫口", "무표정": "無表情", "삐침": "むくれ顔", "메롱": "あっかんべー", "송곳니": "八重歯", "뽀뽀": "キス顔", "활짝": "満面の笑み", "스트라이프": "ストライプ", "그라디언트": "グラデーション", "카모": "カモフラ", "체크": "チェック", "사이버 라인": "サイバーライン", "별": "星", "번개": "稲妻", "도트": "ドット", "플레임": "炎", "타이거": "タイガー", "운동화": "スニーカー", "전투화": "戦闘ブーツ", "하이탑": "ハイカット", "메카 부츠": "メカブーツ", "슬리퍼": "スリッパ", "축구화": "スパイク", "카우보이 부츠": "カウボーイブーツ", "아이스 스케이트": "アイススケート", "번개 부츠": "サンダーブーツ", "마법 신발": "マジックシューズ", "토끼 슬리퍼": "うさぎスリッパ", "황금 부츠": "ゴールデンブーツ", "📜 관리 기록": "📜 管理記録", "📊 통계·공지": "📊 統計・お知らせ", "👥 유저 관리": "👥 ユーザー管理", "🛡️ 치트·무기": "🛡️ チート・武器", "총 유저": "総ユーザー", "현재 온라인": "現在オンライン", "차단 중": "BAN中", "부관리자": "副管理者", "뮤트 중": "ミュート中", "임명은 최고관리자만": "任命は最高管理者のみ", "온라인": "オンライン", "차단됨": "BAN済み", "뮤트됨": "ミュート中", "RP 높은순": "RP高い順", "최근 활동순": "最近の活動順", "킬 많은순": "キル多い順", "열쇠 많은순": "キー多い順", "닉네임순": "ニックネーム順", "닉네임 / ID 검색": "ニックネーム / ID 検索", "정렬": "並び替え", "불러오는 중...": "読み込み中...", "조건에 맞는 유저가 없습니다.": "条件に合うユーザーがいません。", "🔄 플레이어 새로고침": "🔄 プレイヤー更新", "유저": "一般", "👑 최고": "👑 最高", "🛡️ 부관": "🛡️ 副管", "← 목록": "← 一覧", "🪪 닉네임 변경": "🪪 ニックネーム変更", "💾 저장": "💾 保存", "📊 능력치 조정": "📊 ステータス調整", "최고관리자": "最高管理者", "💾 전적 저장 (RP · 승 · 패 · 킬)": "💾 戦績保存 (RP・勝・敗・キル)", "🔑 직접 설정": "🔑 直接設定", "💠 직접 설정": "💠 直接設定", "⚔️ 제재 · 운영": "⚔️ 制裁・運営", "⚠️ 경고 발송": "⚠️ 警告送信", "경고 문구 (예: 욕설 금지)": "警告文 (例: 暴言禁止)", "⚠️ 발송": "⚠️ 送信", "🔇 채팅 뮤트": "🔇 チャットミュート", "뮤트 아님": "ミュートなし", "뮤트 사유 (선택)": "ミュート理由 (任意)", "10분": "10分", "1시간": "1時間", "24시간": "24時間", "🔊 해제": "🔊 解除", "👢 강제 킥": "👢 強制キック", "대전방 · 매치 즉시 퇴장": "対戦部屋・試合から即退出", "킥 사유 (선택)": "キック理由 (任意)", "👢 강제 퇴장": "👢 強制退出", "🚫 차단": "🚫 BAN", "현재 차단 중": "現在BAN中", "✅ 차단 해제": "✅ BAN解除", "기간 또는 영구 · 사유 기록": "期間・永久・理由記録", "차단 사유 (선택)": "BAN理由 (任意)", "1일": "1日", "7일": "7日", "30일": "30日", "영구": "永久", "👑 관리자 도구": "👑 管理者ツール", "최고관리자 전용": "最高管理者専用", "🛡️ 부관 임명": "🛡️ 副管任命", "🛡️ 부관 해제": "🛡️ 副管解除", "🔓 전체 무기 해금": "🔓 全武器解放", "🎁 친구 선물": "🎁 ギフト", "확인 후 즉시 지급": "確認後すぐ付与", "🔑 +50 선물": "🔑 +50 ギフト", "💠 +500 선물": "💠 +500 ギフト", "⚠️ 되돌릴 수 없는 작업": "⚠️ 元に戻せない操作", "확인 팝업 필수": "確認ポップアップ必須", "↺ 기록 초기화": "↺ 記録リセット", "🔄 즉시 동기화": "🔄 即時同期", "🗑️ 유저 삭제": "🗑️ ユーザー削除", "RP · 승 · 패 · 킬 · 🔑 · 💠 조정, 전체 무기 해금, 선물, 기록 초기화, 유저 삭제, 부관리자 임명은 최고관리자만 할 수 있습니다.": "RP・勝・敗・キル・🔑・💠 の調整、全武器解放、ギフト、記録リセット、ユーザー削除、副管任命は最高管理者のみ可能です。", "관리자 · 대상 · 내용 검색": "管理者・対象・内容を検索", "제재": "制裁", "지급": "付与", "역할": "役割", "수정": "編集", "삭제": "削除", "공지": "お知らせ", "아직 기록이 없습니다.": "まだ記録がありません。", "조건에 맞는 기록이 없습니다.": "条件に合う記録がありません。", "⚠️ 서버 감사 로그를 불러오지 못해 이 기기에 임시 저장된 기록을 보여줍니다.": "⚠️ サーバー監査ログを読み込めないため、この端末に保存された記録を表示しています。", "차단": "BAN", "차단 해제": "BAN解除", "뮤트": "ミュート", "뮤트 해제": "ミュート解除", "경고": "警告", "강제 퇴장": "強制退出", "열쇠·리바 지급": "キー・リバ付与", "선물": "ギフト", "부관 임명": "副管任命", "부관 해제": "副管解除", "능력치 수정": "ステータス編集", "기록 초기화": "記録リセット", "유저 삭제": "ユーザー削除", "공지 변경": "お知らせ変更", "설정 변경": "設定変更", "🔇 채팅 뮤트 중": "🔇 チャットミュート中", "최고관리자 콘솔": "最高管理者コンソール", "부관리자 콘솔": "副管理者コンソール", "적용": "適用", "3판 플레이": "3試合プレイ", "10킬 달성": "10キル達成", "로비 이모트 · 파쿠르 체험": "ロビーエモート・パルクール", "첫 승리": "初勝利", "킬 10": "キル 10", "킬 50": "キル 50", "5연승": "5連勝", "파쿠르 정복": "パルクール制覇", "아바타 꾸미기": "アバター装飾", "사격 훈련 15점": "射撃訓練15点", "5킬 콤보": "5キルコンボ", "맵 투어": "マップツアー", "10판 플레이": "10試合プレイ", "이모트 마스터": "エモートマスター", "헤드샷 10": "ヘッドショット 10", "1대1 · 팀전에서 첫 승리를 거두기": "1v1・チーム戦で初勝利を挙げる", "누적 10명 처치": "累計10人撃破", "누적 50명 처치": "累計50人撃破", "5판 연속 승리": "5試合連続勝利", "3D 로비 파쿠르 8단 정상에 오르기": "3Dロビーのパルクール8段の頂上へ", "아바타 스튜디오에서 코디를 완성하기": "アバタースタジオでコーデを完成", "60초 훈련장에서 15점 이상 획득": "60秒訓練場で15点以上獲得", "한 판에서 5연속 처치 달성": "1試合で5連続撃破", "서로 다른 맵 10곳 플레이": "異なるマップ10箇所をプレイ", "매치 10판 완료": "マッチ10試合を完了", "로비 이모트 4종 모두 사용": "ロビーエモート4種をすべて使用", "누적 헤드샷 10회": "累計ヘッドショット10回", "업적 배지": "実績バッジ", "🏅 해금 완료": "🏅 解除完了", "🏅 내 업적 배지": "🏅 マイ実績バッジ", "일일 퀘스트 9종은 매일 자정에 새로 열리고, 도전 퀘스트와 업적 배지 12종은 한 번만 달성하는 누적 목표입니다. 보상은": "デイリークエスト9種は毎日0時に更新、チャレンジクエストと実績バッジ12種は一度きりの累積目標です。報酬は", "로 무기를 해금하세요!": "で武器を解放しよう!", "일일": "デイリー", "도전": "チャレンジ", "업적": "実績", "빙하 수정 동굴": "氷河クリスタル洞窟", "빙하 동굴 · 얼음 아치 · 오로라": "氷河の洞窟 · 氷のアーチ · オーロラ", "빙하 동굴": "氷河の洞窟", "80m 빙하 수정 동굴. 투명한 시안빛 얼음 아치와 결정 기둥, 중앙 오로라 수정 첨탑과 얼어붙은 호수가 극광 아래 빛난다.": "80mの氷河クリスタル洞窟。透明なシアンの氷のアーチと結晶の柱、中央のオーロラ水晶の尖塔と凍った湖が極光の下で輝く。", "사이버 도장": "サイバー道場", "붉은 도리이 · 네온 격자 · 기와 지붕": "赤い鳥居 · ネオングリッド · 瓦屋根", "80m 밤하늘 아래 사이버 도장. 붉은 토리이와 네온 격자 바닥, 전통 기와 곡선 지붕의 사각 누각과 등불이 빛난다.": "夜空の下の80mサイバー道場。赤い鳥居とネオングリッドの床、伝統瓦の曲線屋根の四角い楼閣と灯籠が輝く。", "주간 퀘스트": "週間クエスト", "주간 완료": "週間完了", "이번 주 20판 플레이": "今週20試合プレイ", "이번 주 100킬 달성": "今週100キル達成", "이번 주 10승 달성": "今週10勝達成", "일일 퀘스트 9종은 매일 자정에, 주간 퀘스트 3종은 매주 월요일 0시에 새로 열리고, 도전 퀘스트와 업적 배지 12종은 한 번만 달성하는 누적 목표입니다. 보상은": "デイリークエスト9種は毎日0時、ウィークリークエスト3種は毎週月曜0時に更新され、チャレンジクエストと実績バッジ12種は一度きりの累積目標です。報酬は", "· 주간": "· 週間", "· 업적": "· 実績", "일일 퀘스트는 매일 자정, 주간 퀘스트는 매주 월요일 0시(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!": "デイリークエストは毎日0時、ウィークリークエストは毎週月曜0時(韓国時間)にリセット · キーはクエスト・勝利・訓練場15点で獲得!", "📊 활동 · 티어 요약": "📊 活動 · ティア概要", "🏅 티어 분포": "🏅 ティア分布", "📅 최근 7일 활동": "📅 直近7日の活動", "🕒 최근 24시간 활동": "🕒 直近24時間の活動", "활동": "活動", "신규": "新規", "24시간 전": "24時間前", "지금": "今", "⏰ 만료됨(해제 권장)": "⏰ 期限切れ(解除推奨)", "⏰ 만료됨": "⏰ 期限切れ", "⏰ 차단 만료됨": "⏰ 禁止期限切れ", "원클릭 해제": "ワンクリック解除", "⏰ 만료됨 → ✅ 지금 해제": "⏰ 期限切れ → ✅ 今すぐ解除", "✅ 차단 해제 (확인 팝업)": "✅ 禁止解除 (確認あり)", "⚡ 빠른 공지 프리셋": "⚡ クイックお知らせプリセット", "🛠️ 점검 안내": "🛠️ メンテナンス", "🎉 이벤트 안내": "🎉 イベント", "📜 규칙 안내": "📜 ルール", "🛠️ 서버 점검 안내 · 오늘 밤 23:00~24:00(한국 시간) 잠시 접속이 불안정할 수 있습니다. 양해 부탁드립니다!": "🛠️ サーバーメンテナンス · 今夜23:00~24:00(韓国時間)しばらく接続が不安定になる場合があります。ご了承ください!", "🎉 주간 이벤트 진행 중! 이번 주 20판 플레이 · 100킬 · 10승 주간 퀘스트를 달성하고 🔑 열쇠 보상을 받아 가세요!": "🎉 週間イベント開催中! 今週の20試合 · 100キル · 10勝のウィークリークエストを達成して🔑キー報酬を受け取ろう!", "📜 함께 즐기는 아레나! 욕설 · 팀킬 · 핵 사용은 즉시 차단됩니다. 매너 플레이로 모두가 즐거운 경기 만들어 주세요!": "📜 みんなで楽しむアリーナ! 暴言 · チームキル · チートは即時BAN。マナープレイで楽しい試合を作りましょう!", "🚀 저중력 배틀": "🚀 低重力バトル", "LOW GRAVITY": "LOW GRAVITY", "중력 0.45× · 점프 높이 ↑ · 공중전 · 5선승": "重力0.45×・ジャンプ上昇↑・空中戦・5本先取", "중력 0.45× · 점프 높이 ↑ · 공중전": "重力0.45×・ジャンプ上昇↑・空中戦", "⚡ 터보 대시": "⚡ ターボダッシュ", "TURBO SPEED": "TURBO SPEED", "이동속도 1.35× · 빠른 템포 근접·돌격전 · 5선승": "移動速度1.35×・高速テンポの近接・突撃戦・5本先取", "이동속도 1.35× · 빠른 템포 · 5선승": "移動速度1.35×・高速テンポ・5本先取", "이동속도 1.35× · 빠른 템포": "移動速度1.35×・高速テンポ", "저중력 배틀": "低重力バトル", "터보 대시": "ターボダッシュ", "빙하·도장 개척자": "氷河・道場の開拓者", "신규 맵 빙하 수정 동굴 · 사이버 도장 모두 플레이": "新マップ「氷河クリスタル洞窟」と「サイバー道場」の両方をプレイ", "특수 모드 매니아": "特殊モードマニア", "특수 모드 5종 중 3종 이상 플레이": "5種の特殊モードのうち3種以上をプレイ", "주간 퀘스트 완료": "ウィークリークエスト達成", "주간 퀘스트 보상을 1회 수령": "ウィークリークエストの報酬を1回受け取る", "킬 100": "キル 100", "누적 100명 처치": "累計100人撃破", "일일 퀘스트 9종은 매일 자정에, 주간 퀘스트 3종은 매주 월요일 0시에 새로 열리고, 도전 퀘스트와 업적 배지 16종은 한 번만 달성하는 누적 목표입니다. 보상은": "デイリークエスト9種は毎日0時、ウィークリークエスト3種は毎週月曜0時に更新され、チャレンジクエストと実績バッジ16種は一度きりの累積目標です。報酬は", "일일 퀘스트 9종은 매일 자정에 새로 열리고, 도전 퀘스트와 업적 배지 16종은 한 번만 달성하는 누적 목표입니다. 보상은": "デイリークエスト9種は毎日0時に更新、チャレンジクエストと実績バッジ16種は一度きりの累積目標です。報酬は"}, "zh": {"해적선": "海盗船", "돛대 · 나무 통 · 황금 나침반": "桅杆 · 木桶 · 金色罗盘", "바다 위 대형 범선의 갑판. 흰 돛을 단 세 돛대와 선장실 아치, 나무 통, 황금 나침반과 푸른 수평선이 펼쳐진다.": "海面上的大型帆船甲板。三根白帆桅杆、船长室拱门、木桶、金色罗盘和蓝色海平线。", "우주 정거장": "太空站", "지구 곡선 · 에너지 링 · 무중력 점프패드": "地球弧线 · 能量环 · 零重力弹跳板", "지구 곡선이 보이는 우주 돔 정거장. 발광 에너지 링과 곡선 코리더 아치, 강력한 무중력 점프패드, 별빛이 가득한 스카이가 반짝인다.": "能看见地球弧线的太空穹顶站。发光能量环、弧形走廊拱门、强力零重力弹跳板与星光天空。", "캔디 월드": "糖果世界", "롤리팝 가로수 · 도넛 아치 · 컵케이크 포탑": "棒棒糖行道树 · 甜甜圈拱门 · 纸杯蛋糕炮塔", "파스텔 핑크와 민트빛 광장. 거대한 둥근 막대사탕 가로수와 도넛 아치, 컵케이크 포탑, 달콤한 구름 하늘이 반긴다.": "粉彩粉与薄荷色广场。巨大圆形棒棒糖树、甜甜圈拱门、纸杯蛋糕炮塔和甜蜜云朵天空。", "고대 신전": "古代神庙", "이끼 기둥 · 무너진 아치 · 금빛 제단": "苔藓石柱 · 残破拱门 · 黄金祭坛", "이끼 낀 원통 신전 기둥과 무너진 아치문이 둘러싼 금빛 제단. 둥근 열대수와 폭포, 안개 낀 산맥이 신비롭게 펼쳐진다.": "苔藓圆柱神庙柱与残破拱门环绕的黄金祭坛。圆形热带树、瀑布与薄雾山脉神秘展开。", "스나이퍼 원샷": "狙击一枪", "저격총 고정 · 한 방 즉사 · 5선승": "固定狙击枪 · 一枪秒杀 · 先胜5局", "저격총 고정 · 한 방 즉사": "固定狙击枪 · 一枪秒杀", "근접 칼전": "近战刀战", "근접 무기 고정 · 이동속도 1.2배 · 5선승": "固定近战武器 · 移动速度1.2倍 · 先胜5局", "근접 무기 고정 · 스피드 1.2×": "固定近战武器 · 速度1.2×", "무기 랜덤전": "随机武器战", "킬할 때마다 무기 교체 · 선착 6킬 승리": "每次击杀更换武器 · 先达6杀获胜", "킬마다 무기 교체 · 선착 6킬": "每次击杀换武器 · 先达6杀", "헤드샷 콤보": "爆头连击", "연속 헤드샷 보너스!": "连续爆头奖励!", "연속 헤드샷! 보너스 +": "连续爆头! 奖励 +", "헤드샷 4연속! 보너스 점수 폭발": "连续4次爆头! 奖励分数爆发", "🏃 파쿠르 정복! 오늘의 보물 열쇠는 이미 받았어요 · 내일 다시!": "🏃 跑酷征服! 今日宝箱钥匙已领取 · 明天再来!", "✨ 보물 상자 발견! +1 🔑 열쇠 획득! (하루 1회)": "✨ 发现宝箱! +1 🔑 获得钥匙! (每日一次)", "피부톤": "肤色", "18 프리셋 + 자유 HEX": "18种预设 + 自由HEX", "헤어스타일": "发型", "18 스타일 + 자유 HEX": "18种发型 + 自由HEX", "눈 / 눈썹 표정": "眼睛·眉毛表情", "13 표정 + 눈동자 HEX": "13种表情 + 瞳色HEX", "입 표정": "嘴型表情", "헤드기어 / 모자": "头饰·帽子", "아이웨어 / 마스크": "眼镜·面具", "상의 / 재킷": "上衣·外套", "패턴 / 데칼": "图案·贴花", "하의 / 신발": "裤子·鞋", "백기어 / 윙": "背饰·翅膀", "오라 / 잔상": "光环·残影", "체형 미세 조절": "体型微调", "머리 · 어깨 · 키 ±10% (시각 전용)": "头·肩·身高 ±10%（仅外观）", "🎲 랜덤 조합": "🎲 随机搭配", "↺ 기본값": "↺ 重置", "저장": "保存", "불러오기": "读取", "자유 HEX": "自由HEX", "피부": "皮肤", "헤어": "头发", "눈동자": "瞳孔", "헤드기어": "头饰", "아이웨어": "眼镜", "상의": "上衣", "소매": "袖子", "바지": "裤子", "신발": "鞋", "백기어": "背饰", "오라": "光环", "머리 크기": "头大小", "어깨 너비": "肩宽", "키": "身高", "🎲 랜덤 조합! 완전 새로운 아바타 탄생": "🎲 随机搭配！全新头像诞生", "↺ 아바타를 기본값으로 되돌렸어요": "↺ 头像已恢复默认", "코디 1": "搭配 1", "코디 2": "搭配 2", "코디 3": "搭配 3", "코디 1은 아직 비어 있어요": "搭配1还是空的", "💾 코디 1 저장 완료!": "💾 搭配1 已保存！", "📂 코디 1 불러오기 완료!": "📂 搭配1 已读取！", "탑햇": "高礼帽", "마법사 모자": "巫师帽", "카우보이 모자": "牛仔帽", "사무라이 투구": "武士头盔", "베레모": "贝雷帽", "해적 두건": "海盗头巾", "바이킹 투구": "维京头盔", "꽃 화환": "花环", "벼킷햇": "渔夫帽", "드래곤 뿔": "龙角", "티아라": "王冠头饰", "사이보그 헬름": "赛博头盔", "네온 고글": "霓虹护目镜", "사이버 마스크": "赛博面具", "선글라스": "太阳镜", "안대": "眼罩", "VR 바이저": "VR目镜", "여우 가면": "狐狸面具", "픽셀 글래스": "像素眼镜", "단안경": "单片眼镜", "해골 마스크": "骷髅面具", "섀도 닌자": "暗影忍者", "스틸 나이트": "钢铁骑士", "로열 가운": "皇家长袍", "해저드 슈트": "防化服", "펑크 재킷": "朋克夹克", "어스트로 슈트": "宇航服", "천사 날개": "天使翅膀", "악마 날개": "恶魔翅膀", "호버 드론": "悬浮无人机", "일렉 기타": "电吉他", "영웅 깃발": "英雄旗帜", "등불": "灯笼", "사신의 낫": "死神镰刀", "로켓 부스터": "火箭推进器", "볼트 오라": "雷电光环", "톡식 오라": "剧毒光环", "사쿠라 오라": "樱花光环", "갤럭시 오라": "星系光环", "골든 오라": "黄金光环", "보이드 오라": "虚空光环", "자동": "自动", "스노우": "雪白", "포슬린": "瓷白", "아이보리": "象牙", "크림": "奶油", "피치": "蜜桃", "로즈": "玫瑰", "허니": "蜂蜜", "애프리콧": "杏色", "샌드": "沙色", "탠": "古铜", "브론즈": "青铜", "캐러멜": "焦糖", "앰버": "琥珀", "코코아": "可可", "체스트넛": "栗色", "에스프레소": "浓缩咖啡", "에보니": "乌木", "옵시디언": "黑曜石", "짧은 스포츠": "运动短发", "스파이크": "刺猬头", "단발 보브": "波波头", "장발": "长发", "포니테일": "马尾辫", "트윈테일": "双马尾", "곱슬": "卷发", "모히칸": "莫西干", "울프컷": "狼尾剪", "사이드파트": "偏分", "삭발": "寸头", "아프로": "爆炸头", "댕기머리": "双麻花辫", "포마드": "背头", "헝클": "乱发", "상투": "发髻", "히메컷": "公主切", "네온 스파이크": "霓虹尖刺", "웃는 눈": "笑眼", "쿨": "冷酷", "분노": "愤怒", "별눈": "星星眼", "하트눈": "爱心眼", "고양이눈": "猫眼", "윙크": "眨眼", "졸림": "困倦", "놀람": "惊讶", "네온 글로우": "霓虹发光", "빙글빙글": "晕头转向", "매서운 눈": "锐利眼神", "씨익": "坏笑", "오": "喔", "고양이입": "猫嘴", "무표정": "面无表情", "삐침": "撅嘴", "메롱": "吐舌", "송곳니": "小虎牙", "뽀뽀": "亲亲", "활짝": "大笑", "스트라이프": "条纹", "그라디언트": "渐变", "카모": "迷彩", "체크": "格子", "사이버 라인": "赛博线条", "별": "星星", "번개": "闪电", "도트": "圆点", "플레임": "火焰", "타이거": "虎纹", "운동화": "运动鞋", "전투화": "作战靴", "하이탑": "高帮鞋", "메카 부츠": "机甲靴", "슬리퍼": "拖鞋", "축구화": "足球鞋", "카우보이 부츠": "牛仔靴", "아이스 스케이트": "冰刀鞋", "번개 부츠": "雷电靴", "마법 신발": "魔法鞋", "토끼 슬리퍼": "兔子拖鞋", "황금 부츠": "黄金靴", "📜 관리 기록": "📜 管理记录", "📊 통계·공지": "📊 统计·公告", "👥 유저 관리": "👥 玩家管理", "🛡️ 치트·무기": "🛡️ 作弊·武器", "총 유저": "总玩家", "현재 온라인": "当前在线", "차단 중": "封禁中", "부관리자": "副管理员", "뮤트 중": "禁言中", "임명은 최고관리자만": "仅超级管理员任命", "온라인": "在线", "차단됨": "已封禁", "뮤트됨": "已禁言", "RP 높은순": "RP从高到低", "최근 활동순": "最近活跃", "킬 많은순": "击杀最多", "열쇠 많은순": "钥匙最多", "닉네임순": "昵称排序", "닉네임 / ID 검색": "搜索昵称 / ID", "정렬": "排序", "불러오는 중...": "加载中...", "조건에 맞는 유저가 없습니다.": "没有符合条件的玩家。", "🔄 플레이어 새로고침": "🔄 刷新玩家", "유저": "玩家", "👑 최고": "👑 超级", "🛡️ 부관": "🛡️ 副管", "← 목록": "← 列表", "🪪 닉네임 변경": "🪪 修改昵称", "💾 저장": "💾 保存", "📊 능력치 조정": "📊 调整数值", "최고관리자": "超级管理员", "💾 전적 저장 (RP · 승 · 패 · 킬)": "💾 保存战绩 (RP·胜·负·击杀)", "🔑 직접 설정": "🔑 直接设置", "💠 직접 설정": "💠 直接设置", "⚔️ 제재 · 운영": "⚔️ 处罚·运营", "⚠️ 경고 발송": "⚠️ 发送警告", "경고 문구 (예: 욕설 금지)": "警告内容 (例: 禁止辱骂)", "⚠️ 발송": "⚠️ 发送", "🔇 채팅 뮤트": "🔇 聊天禁言", "뮤트 아님": "未禁言", "뮤트 사유 (선택)": "禁言原因 (可选)", "10분": "10分钟", "1시간": "1小时", "24시간": "24小时", "🔊 해제": "🔊 解除", "👢 강제 킥": "👢 强制踢出", "대전방 · 매치 즉시 퇴장": "立即离开房间/对局", "킥 사유 (선택)": "踢出原因 (可选)", "👢 강제 퇴장": "👢 强制踢出", "🚫 차단": "🚫 封禁", "현재 차단 중": "当前封禁中", "✅ 차단 해제": "✅ 解除封禁", "기간 또는 영구 · 사유 기록": "限期或永久·记录原因", "차단 사유 (선택)": "封禁原因 (可选)", "1일": "1天", "7일": "7天", "30일": "30天", "영구": "永久", "👑 관리자 도구": "👑 管理员工具", "최고관리자 전용": "仅超级管理员", "🛡️ 부관 임명": "🛡️ 任命副管", "🛡️ 부관 해제": "🛡️ 解除副管", "🔓 전체 무기 해금": "🔓 解锁全部武器", "🎁 친구 선물": "🎁 赠送", "확인 후 즉시 지급": "确认后立即发放", "🔑 +50 선물": "🔑 +50 赠送", "💠 +500 선물": "💠 +500 赠送", "⚠️ 되돌릴 수 없는 작업": "⚠️ 不可撤销", "확인 팝업 필수": "必须确认弹窗", "↺ 기록 초기화": "↺ 重置记录", "🔄 즉시 동기화": "🔄 立即同步", "🗑️ 유저 삭제": "🗑️ 删除玩家", "RP · 승 · 패 · 킬 · 🔑 · 💠 조정, 전체 무기 해금, 선물, 기록 초기화, 유저 삭제, 부관리자 임명은 최고관리자만 할 수 있습니다.": "RP·胜·负·击杀·🔑·💠 调整、解锁全部武器、赠送、重置记录、删除玩家、任命副管仅超级管理员可操作。", "관리자 · 대상 · 내용 검색": "搜索管理员·对象·内容", "제재": "处罚", "지급": "发放", "역할": "角色", "수정": "修改", "삭제": "删除", "공지": "公告", "아직 기록이 없습니다.": "暂无记录。", "조건에 맞는 기록이 없습니다.": "没有符合条件的记录。", "⚠️ 서버 감사 로그를 불러오지 못해 이 기기에 임시 저장된 기록을 보여줍니다.": "⚠️ 无法读取服务器审计日志，显示本机暂存的记录。", "차단": "封禁", "차단 해제": "解除封禁", "뮤트": "禁言", "뮤트 해제": "解除禁言", "경고": "警告", "강제 퇴장": "强制踢出", "열쇠·리바 지급": "钥匙·리바 发放", "선물": "赠送", "부관 임명": "任命副管", "부관 해제": "解除副管", "능력치 수정": "修改数值", "기록 초기화": "重置记录", "유저 삭제": "删除玩家", "공지 변경": "公告变更", "설정 변경": "设置变更", "🔇 채팅 뮤트 중": "🔇 聊天禁言中", "최고관리자 콘솔": "超级管理员控制台", "부관리자 콘솔": "副管理员控制台", "적용": "应用", "3판 플레이": "进行3局", "10킬 달성": "达成10次击杀", "로비 이모트 · 파쿠르 체험": "大厅表情·跑酷体验", "첫 승리": "首次胜利", "킬 10": "击杀 10", "킬 50": "击杀 50", "5연승": "5连胜", "파쿠르 정복": "跑酷征服", "아바타 꾸미기": "装扮头像", "사격 훈련 15점": "射击训练15分", "5킬 콤보": "5杀连击", "맵 투어": "地图巡游", "10판 플레이": "进行10局", "이모트 마스터": "表情大师", "헤드샷 10": "爆头 10", "1대1 · 팀전에서 첫 승리를 거두기": "在1v1或团队战中取得首胜", "누적 10명 처치": "累计击杀10人", "누적 50명 처치": "累计击杀50人", "5판 연속 승리": "连续赢得5局", "3D 로비 파쿠르 8단 정상에 오르기": "登上3D大厅8级跑酷顶端", "아바타 스튜디오에서 코디를 완성하기": "在头像工作室完成造型", "60초 훈련장에서 15점 이상 획득": "在60秒训练场获得15分以上", "한 판에서 5연속 처치 달성": "单局达成5连杀", "서로 다른 맵 10곳 플레이": "游玩10个不同地图", "매치 10판 완료": "完成10局比赛", "로비 이모트 4종 모두 사용": "使用全部4种大厅表情", "누적 헤드샷 10회": "累计爆头10次", "업적 배지": "成就徽章", "🏅 해금 완료": "🏅 已解锁", "🏅 내 업적 배지": "🏅 我的成就徽章", "일일 퀘스트 9종은 매일 자정에 새로 열리고, 도전 퀘스트와 업적 배지 12종은 한 번만 달성하는 누적 목표입니다. 보상은": "9种日常任务每天午夜刷新，挑战任务与12种成就徽章是一次性累计目标。奖励为", "로 무기를 해금하세요!": "用于解锁武器!", "일일": "日常", "도전": "挑战", "업적": "成就", "빙하 수정 동굴": "冰川水晶洞穴", "빙하 동굴 · 얼음 아치 · 오로라": "冰河洞穴 · 冰拱 · 极光", "빙하 동굴": "冰河洞穴", "80m 빙하 수정 동굴. 투명한 시안빛 얼음 아치와 결정 기둥, 중앙 오로라 수정 첨탑과 얼어붙은 호수가 극광 아래 빛난다.": "80m冰川水晶洞穴。透明的青色冰拱、水晶立柱、中央极光水晶尖塔与冰封湖泊在极光下闪耀。", "사이버 도장": "赛博道场", "붉은 도리이 · 네온 격자 · 기와 지붕": "红色鸟居 · 霓虹网格 · 瓦屋顶", "80m 밤하늘 아래 사이버 도장. 붉은 토리이와 네온 격자 바닥, 전통 기와 곡선 지붕의 사각 누각과 등불이 빛난다.": "夜空下的80m赛博道场。红色鸟居、霓虹网格地板、传统瓦片曲面屋顶的方形楼阁与灯笼熠熠生辉。", "주간 퀘스트": "每周任务", "주간 완료": "每周完成", "이번 주 20판 플레이": "本周游玩20局", "이번 주 100킬 달성": "本周达成100击杀", "이번 주 10승 달성": "本周达成10胜", "일일 퀘스트 9종은 매일 자정에, 주간 퀘스트 3종은 매주 월요일 0시에 새로 열리고, 도전 퀘스트와 업적 배지 12종은 한 번만 달성하는 누적 목표입니다. 보상은": "9种每日任务每天0点刷新，3种每周任务每周一0点刷新，挑战任务与12种成就徽章为一次性累计目标。奖励仅", "· 주간": "· 每周", "· 업적": "· 成就", "일일 퀘스트는 매일 자정, 주간 퀘스트는 매주 월요일 0시(한국 시간)에 초기화됩니다 · 열쇠는 퀘스트 · 승리 · 훈련장 15점으로 획득!": "每日任务每天0点重置，每周任务每周一0点(韩国时间)重置 · 通过任务、胜利、训练场15分获得钥匙!", "📊 활동 · 티어 요약": "📊 活动 · 段位汇总", "🏅 티어 분포": "🏅 段位分布", "📅 최근 7일 활동": "📅 最近7天活动", "🕒 최근 24시간 활동": "🕒 最近24小时活动", "활동": "活跃", "신규": "新增", "24시간 전": "24小时前", "지금": "现在", "⏰ 만료됨(해제 권장)": "⏰ 已到期(建议解封)", "⏰ 만료됨": "⏰ 已到期", "⏰ 차단 만료됨": "⏰ 封禁已到期", "원클릭 해제": "一键解封", "⏰ 만료됨 → ✅ 지금 해제": "⏰ 已到期 → ✅ 立即解封", "✅ 차단 해제 (확인 팝업)": "✅ 解封 (需确认)", "⚡ 빠른 공지 프리셋": "⚡ 快捷公告预设", "🛠️ 점검 안내": "🛠️ 维护通知", "🎉 이벤트 안내": "🎉 活动通知", "📜 규칙 안내": "📜 规则通知", "🛠️ 서버 점검 안내 · 오늘 밤 23:00~24:00(한국 시간) 잠시 접속이 불안정할 수 있습니다. 양해 부탁드립니다!": "🛠️ 服务器维护通知 · 今晚23:00~24:00(韩国时间)连接可能短暂不稳定，敬请谅解!", "🎉 주간 이벤트 진행 중! 이번 주 20판 플레이 · 100킬 · 10승 주간 퀘스트를 달성하고 🔑 열쇠 보상을 받아 가세요!": "🎉 每周活动进行中! 完成本周20局 · 100击杀 · 10胜每周任务，领取🔑钥匙奖励!", "📜 함께 즐기는 아레나! 욕설 · 팀킬 · 핵 사용은 즉시 차단됩니다. 매너 플레이로 모두가 즐거운 경기 만들어 주세요!": "📜 共同享受的竞技场! 辱骂 · 恶意队友伤害 · 外挂将立即封禁。文明游戏，让大家都玩得开心!", "🚀 저중력 배틀": "🚀 低重力战斗", "LOW GRAVITY": "LOW GRAVITY", "중력 0.45× · 점프 높이 ↑ · 공중전 · 5선승": "重力0.45× · 跳跃更高↑ · 空中战 · 先胜5局", "중력 0.45× · 점프 높이 ↑ · 공중전": "重力0.45× · 跳跃更高↑ · 空中战", "⚡ 터보 대시": "⚡ 涡轮冲刺", "TURBO SPEED": "TURBO SPEED", "이동속도 1.35× · 빠른 템포 근접·돌격전 · 5선승": "移动速度1.35× · 快节奏近战·冲锋战 · 先胜5局", "이동속도 1.35× · 빠른 템포 · 5선승": "移动速度1.35× · 快节奏 · 先胜5局", "이동속도 1.35× · 빠른 템포": "移动速度1.35× · 快节奏", "저중력 배틀": "低重力战斗", "터보 대시": "涡轮冲刺", "빙하·도장 개척자": "冰川·道馆开拓者", "신규 맵 빙하 수정 동굴 · 사이버 도장 모두 플레이": "在新地图「冰川水晶洞窟」和「赛博道场」各游玩一次", "특수 모드 매니아": "特殊模式狂热者", "특수 모드 5종 중 3종 이상 플레이": "游玩5种特殊模式中的3种以上", "주간 퀘스트 완료": "完成周常任务", "주간 퀘스트 보상을 1회 수령": "领取1次周常任务奖励", "킬 100": "击杀 100", "누적 100명 처치": "累计击杀100人", "일일 퀘스트 9종은 매일 자정에, 주간 퀘스트 3종은 매주 월요일 0시에 새로 열리고, 도전 퀘스트와 업적 배지 16종은 한 번만 달성하는 누적 목표입니다. 보상은": "每日任务9种每天0点刷新、周常任务3种每周一0点刷新，挑战任务与16种成就徽章为一次性累计目标。奖励为", "일일 퀘스트 9종은 매일 자정에 새로 열리고, 도전 퀘스트와 업적 배지 16종은 한 번만 달성하는 누적 목표입니다. 보상은": "每日任务9种每天0点刷新，挑战任务与16种成就徽章为一次性累计目标。奖励为"}};
  /* v20.0 — bright curved arena lobby zone signs (4-language keys) */
  (function () {
    var V20 = {
      en: { "무기 쇼룸 · 왼쪽 벽": "Armory showroom · left wall", "발판을 밟아 대결 시작": "Step on a pad to start a duel", "정면 벽면 전광판 · 시상대": "Wall LED board · podium", "START · 8단 파쿠르": "START · 8-step parkour" },
      ja: { "무기 쇼룸 · 왼쪽 벽": "武器ショールーム・左の壁", "발판을 밟아 대결 시작": "パッドを踏んで対決開始", "정면 벽면 전광판 · 시상대": "正面壁の電光掲示板・表彰台", "START · 8단 파쿠르": "START・8段パルクール" },
      zh: { "무기 쇼룸 · 왼쪽 벽": "武器展厅 · 左侧墙面", "발판을 밟아 대결 시작": "踩上平台开始对决", "정면 벽면 전광판 · 시상대": "正面墙LED屏 · 领奖台", "START · 8단 파쿠르": "START · 8段跑酷" }
    };
    for (var lg in V20) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V20[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V20[lg][k]; } }
  })();
  /* v22.2 — pattern weapon skins + anonymous visitor counter (4-language keys) */
  (function () {
    var V222 = {
      en: {
        "골드 다마스쿠스": "Gold Damascus", "GOLD DAMASCUS": "GOLD DAMASCUS", "흐르는 황금 물결 무늬": "Flowing golden wave pattern",
        "사이버 회로": "Cyber Circuit", "CYBER CIRCUIT": "CYBER CIRCUIT", "발광 PCB 회로 네온": "Glowing PCB circuit neon",
        "미드나잇 카본": "Midnight Carbon", "MIDNIGHT CARBON": "MIDNIGHT CARBON", "심야 전술 카본 위브": "Midnight tactical carbon weave",
        "크로마 프리즘": "Chroma Prism", "CHROMA PRISM": "CHROMA PRISM", "무지개빛 프리즘 순환 코팅": "Cycling rainbow prism coat",
        "카본 파이버": "Carbon Fiber", "CARBON FIBER": "CARBON FIBER", "대각선 우븐 카본 + 실버 스레드": "Diagonal woven carbon + silver thread",
        "갤럭시 성운": "Galaxy Nebula", "GALAXY NEBULA": "GALAXY NEBULA", "별빛과 성운이 흐르는 우주": "Drifting stars and nebula space",
        "용암 크랙": "Magma Crack", "MAGMA CRACK": "MAGMA CRACK", "흑요석을 가르는 발광 균열": "Glowing cracks across obsidian",
        "타이거 스트라이프": "Tiger Stripe", "TIGER STRIPE": "TIGER STRIPE", "호랑이 줄무늬 오렌지": "Tiger-striped orange",
        "디지털 카모": "Digital Camo", "DIGITAL CAMO": "DIGITAL CAMO", "픽셀 블록 디지털 위장": "Pixel-block digital camouflage",
        "홀로그램": "Hologram", "HOLOGRAM": "HOLOGRAM", "무지갯빛 스캔라인 홀로그램": "Iridescent scanline hologram",
        "사쿠라 에디션": "Sakura Edition", "SAKURA EDITION": "SAKURA EDITION", "파스텔 벚꽃잎 + 골드 포인트": "Pastel petals + gold accents",
        "보이드 글로우": "Void Glow", "VOID GLOW": "VOID GLOW", "심연의 보랏빛 소용돌이": "Abyssal violet swirl",
        "크림슨 드래곤": "Crimson Dragon", "CRIMSON DRAGON": "CRIMSON DRAGON", "용비늘 크림슨 + 골드 엣지": "Dragon-scale crimson + gold edge",
        "일렉트릭 시안 발광 격자": "Electric cyan glowing lattice",
        "핏빛 크림슨 에너지 핏줄": "Blood-crimson energy veins",
        "빙결 결정 패싯 코팅": "Frozen crystal facet coating",
        "보석 패싯 에메랄드 발광": "Gem-facet emerald glow",
        "열쇠가 부족합니다 · 🔑 ": "Not enough Keys · 🔑 ", "개 더 필요": " more needed",
        "👣 방문자 현황": "👣 Visitors", "KST 기준": "KST",
        "👥 총 방문": "👥 Total Visitors", "📅 오늘 방문": "📅 Today", "🟢 실시간 동접": "🟢 Online Now",
        "📈 최근 7일 방문자 추이": "📈 7-day visitor trend", "일별 방문자": "Daily visitors",
        "막대 위 숫자 = 그날 방문자 수": "Number above bar = visitors that day",
        "방문 통계는 최고관리자 전용입니다": "Visit stats are owner-admin only",
        "방문 통계를 불러오지 못했어요": "Could not load visit stats",
        "스킨 해금 · 장착 완료! · 🔑 ": "Skin unlocked & equipped! · 🔑 ", " 사용": " used"
      },
      ja: {
        "골드 다마스쿠스": "ゴールドダマスカス", "GOLD DAMASCUS": "GOLD DAMASCUS", "흐르는 황금 물결 무늬": "流れる黄金の波紋",
        "사이버 회로": "サイバー回路", "CYBER CIRCUIT": "CYBER CIRCUIT", "발광 PCB 회로 네온": "発光PCB回路ネオン",
        "미드나잇 카본": "ミッドナイトカーボン", "MIDNIGHT CARBON": "MIDNIGHT CARBON", "심야 전술 카본 위브": "深夜戦術カーボン織り",
        "크로마 프리즘": "クロマプリズム", "CHROMA PRISM": "CHROMA PRISM", "무지개빛 프리즘 순환 코팅": "虹色プリズム循環コート",
        "카본 파이버": "カーボンファイバー", "CARBON FIBER": "CARBON FIBER", "대각선 우븐 카본 + 실버 스레드": "斜め織りカーボン＋シルバー糸",
        "갤럭시 성운": "ギャラクシー星雲", "GALAXY NEBULA": "GALAXY NEBULA", "별빛과 성운이 흐르는 우주": "星明かりと星雲が流れる宇宙",
        "용암 크랙": "マグマクラック", "MAGMA CRACK": "MAGMA CRACK", "흑요석을 가르는 발광 균열": "黒曜石を割る発光亀裂",
        "타이거 스트라이프": "タイガーストライプ", "TIGER STRIPE": "TIGER STRIPE", "호랑이 줄무늬 오렌지": "虎縞模様のオレンジ",
        "디지털 카모": "デジタルカモ", "DIGITAL CAMO": "DIGITAL CAMO", "픽셀 블록 디지털 위장": "ピクセルブロック迷彩",
        "홀로그램": "ホログラム", "HOLOGRAM": "HOLOGRAM", "무지갯빛 스캔라인 홀로그램": "虹色スキャンラインホログラム",
        "사쿠라 에디션": "サクラエディション", "SAKURA EDITION": "SAKURA EDITION", "파스텔 벚꽃잎 + 골드 포인트": "パステル桜花びら＋ゴールド",
        "보이드 글로우": "ヴォイドグロー", "VOID GLOW": "VOID GLOW", "심연의 보랏빛 소용돌이": "深淵の紫の渦",
        "크림슨 드래곤": "クリムゾンドラゴン", "CRIMSON DRAGON": "CRIMSON DRAGON", "용비늘 크림슨 + 골드 엣지": "龍鱗クリムゾン＋ゴールド縁",
        "일렉트릭 시안 발광 격자": "エレクトリックシアンの発光格子",
        "핏빛 크림슨 에너지 핏줄": "血色クリムゾンのエネルギーの血管",
        "빙결 결정 패싯 코팅": "氷結結晶ファセットコート",
        "보석 패싯 에메랄드 발광": "宝石ファセットのエメラルド発光",
        "열쇠가 부족합니다 · 🔑 ": "鍵が足りません · 🔑 ", "개 더 필요": "個不足",
        "👣 방문자 현황": "👣 訪問者状況", "KST 기준": "KST基準",
        "👥 총 방문": "👥 総訪問", "📅 오늘 방문": "📅 今日の訪問", "🟢 실시간 동접": "🟢 同時接続",
        "📈 최근 7일 방문자 추이": "📈 直近7日間の訪問者推移", "일별 방문자": "日別訪問者",
        "막대 위 숫자 = 그날 방문자 수": "棒の上の数字＝その日の訪問者数",
        "방문 통계는 최고관리자 전용입니다": "訪問統計は最高管理者専用です",
        "방문 통계를 불러오지 못했어요": "訪問統計を読み込めませんでした",
        "스킨 해금 · 장착 완료! · 🔑 ": "スキン解除・装着完了！ · 🔑 ", " 사용": "使用"
      },
      zh: {
        "골드 다마스쿠스": "黄金大马士革", "GOLD DAMASCUS": "GOLD DAMASCUS", "흐르는 황금 물결 무늬": "流动的黄金波纹",
        "사이버 회로": "赛博电路", "CYBER CIRCUIT": "CYBER CIRCUIT", "발광 PCB 회로 네온": "发光PCB电路霓虹",
        "미드나잇 카본": "午夜碳纤维", "MIDNIGHT CARBON": "MIDNIGHT CARBON", "심야 전술 카본 위브": "午夜战术碳纤编织",
        "크로마 프리즘": "彩光棱镜", "CHROMA PRISM": "CHROMA PRISM", "무지개빛 프리즘 순환 코팅": "彩虹棱镜循环涂层",
        "카본 파이버": "碳纤维", "CARBON FIBER": "CARBON FIBER", "대각선 우븐 카본 + 실버 스레드": "对角编织碳纤 + 银色丝线",
        "갤럭시 성운": "银河星云", "GALAXY NEBULA": "GALAXY NEBULA", "별빛과 성운이 흐르는 우주": "星光与星云流动的宇宙",
        "용암 크랙": "熔岩裂纹", "MAGMA CRACK": "MAGMA CRACK", "흑요석을 가르는 발광 균열": "划破黑曜石的发光裂隙",
        "타이거 스트라이프": "虎纹", "TIGER STRIPE": "TIGER STRIPE", "호랑이 줄무늬 오렌지": "虎纹橙色",
        "디지털 카모": "数码迷彩", "DIGITAL CAMO": "DIGITAL CAMO", "픽셀 블록 디지털 위장": "像素块数码伪装",
        "홀로그램": "全息", "HOLOGRAM": "HOLOGRAM", "무지갯빛 스캔라인 홀로그램": "彩虹扫描线全息",
        "사쿠라 에디션": "樱花限定", "SAKURA EDITION": "SAKURA EDITION", "파스텔 벚꽃잎 + 골드 포인트": "粉彩花瓣 + 金色点缀",
        "보이드 글로우": "虚空辉光", "VOID GLOW": "VOID GLOW", "심연의 보랏빛 소용돌이": "深渊紫色漩涡",
        "크림슨 드래곤": "绯红巨龙", "CRIMSON DRAGON": "CRIMSON DRAGON", "용비늘 크림슨 + 골드 엣지": "龙鳞绯红 + 金色镶边",
        "일렉트릭 시안 발광 격자": "电光青色发光网格",
        "핏빛 크림슨 에너지 핏줄": "血色绯红能量脉络",
        "빙결 결정 패싯 코팅": "冰晶切面涂层",
        "보석 패싯 에메랄드 발광": "宝石切面翡翠发光",
        "열쇠가 부족합니다 · 🔑 ": "钥匙不足 · 🔑 ", "개 더 필요": "个还不够",
        "👣 방문자 현황": "👣 访客情况", "KST 기준": "KST标准",
        "👥 총 방문": "👥 总访问", "📅 오늘 방문": "📅 今日访问", "🟢 실시간 동접": "🟢 实时在线",
        "📈 최근 7일 방문자 추이": "📈 近7天访客趋势", "일별 방문자": "每日访客",
        "막대 위 숫자 = 그날 방문자 수": "柱上数字 = 当日访客数",
        "방문 통계는 최고관리자 전용입니다": "访问统计仅限最高管理员",
        "방문 통계를 불러오지 못했어요": "无法加载访问统计",
        "스킨 해금 · 장착 완료! · 🔑 ": "皮肤解锁并装备完成！ · 🔑 ", " 사용": " 已使用"
      }
    };
    for (var lg in V222) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V222[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V222[lg][k]; } }
  })();
  /* v23.0 — armory skin filter / presets / pattern crate + 30-day visitor stats (4-language keys) */
  (function () {
    var V230 = {
      en: {
        "스킨 필터": "Skin Filter", "보유": "Owned", "미보유": "Unowned", "프리셋": "Presets",
        "✓ 적용": "✓ Apply", "⚡ 전체 무기 일괄 적용": "⚡ Apply to All Weapons",
        "현재 스킨 구성을 프리셋에 저장": "Save current skin setup to preset",
        "프리셋을 모든 무기에 적용": "Apply preset to all weapons",
        "현재 무기 스킨을 모든 무기에 일괄 적용": "Apply this weapon's skin to all weapons",
        "미보유 스킨이 없습니다 · 모든 스킨을 보유 중!": "No unowned skins — you own them all!",
        "표시할 스킨이 없습니다": "No skins to show",
        "패턴 스킨 상자": "Pattern Skin Crate",
        "패턴·재질 스킨 18종(클래식 제외) 중 1종 확정! 중복 보유 시 +1 🔑로 환급됩니다.": "Guaranteed 1 of 18 pattern/material skins (Classic excluded)! Duplicates refund +1 🔑.",
        "희귀 패턴": "Rare Pattern", "영웅 패턴": "Epic Pattern", "전설 패턴": "Legendary Pattern",
        "패턴 스킨": "Pattern Skins", "무기 스킨": "Weapon Skins",
        "방문자 기간": "Visitor range", "7일": "7 Days", "30일": "30 Days",
        "📈 최근 30일 방문자 추이": "📈 30-day visitor trend",
        "기간 합계": "Period Total", "최고 일 방문": "Best Day", "일평균": "Daily Avg",
        "하루 평균 방문자": "Average visitors per day",
        "방문 통계 불러오는 중...": "Loading visitor stats...",
        "이 스킨은 아직 보유하지 않았습니다 · 🔑 로 해금하세요": "You don't own this skin yet · unlock it with 🔑",
        "프리셋이 비어 있습니다 · 💾 저장으로 현재 구성을 저장하세요": "This preset is empty · save your current setup with 💾"
      },
      ja: {
        "스킨 필터": "スキンフィルター", "보유": "所持", "미보유": "未所持", "프리셋": "プリセット",
        "✓ 적용": "✓ 適用", "⚡ 전체 무기 일괄 적용": "⚡ 全武器に一括適用",
        "현재 스킨 구성을 프리셋에 저장": "現在のスキン構成をプリセットに保存",
        "프리셋을 모든 무기에 적용": "プリセットを全武器に適用",
        "현재 무기 스킨을 모든 무기에 일괄 적용": "現在の武器スキンを全武器に一括適用",
        "미보유 스킨이 없습니다 · 모든 스킨을 보유 중!": "未所持スキンはありません · 全スキン所持中！",
        "표시할 스킨이 없습니다": "表示するスキンがありません",
        "패턴 스킨 상자": "パターンスキン箱",
        "패턴·재질 스킨 18종(클래식 제외) 중 1종 확정! 중복 보유 시 +1 🔑로 환급됩니다.": "パターン・素材スキン18種（クラシック除く）から1種確定！重複は +1 🔑還元。",
        "희귀 패턴": "レアパターン", "영웅 패턴": "エピックパターン", "전설 패턴": "レジェンドパターン",
        "패턴 스킨": "パターンスキン", "무기 스킨": "武器スキン",
        "방문자 기간": "訪問者期間", "7일": "7日", "30일": "30日",
        "📈 최근 30일 방문자 추이": "📈 直近30日間の訪問者推移",
        "기간 합계": "期間合計", "최고 일 방문": "最多日の訪問", "일평균": "1日平均",
        "하루 평균 방문자": "1日あたりの平均訪問者",
        "방문 통계 불러오는 중...": "訪問統計を読み込み中...",
        "이 스킨은 아직 보유하지 않았습니다 · 🔑 로 해금하세요": "このスキンは未所持です · 🔑 で解除してください",
        "프리셋이 비어 있습니다 · 💾 저장으로 현재 구성을 저장하세요": "プリセットが空です · 💾 で現在の構成を保存してください"
      },
      zh: {
        "스킨 필터": "皮肤筛选", "보유": "已拥有", "미보유": "未拥有", "프리셋": "预设",
        "✓ 적용": "✓ 应用", "⚡ 전체 무기 일괄 적용": "⚡ 一键应用全部武器",
        "현재 스킨 구성을 프리셋에 저장": "将当前皮肤配置保存到预设",
        "프리셋을 모든 무기에 적용": "将预设应用到全部武器",
        "현재 무기 스킨을 모든 무기에 일괄 적용": "将当前武器皮肤应用到全部武器",
        "미보유 스킨이 없습니다 · 모든 스킨을 보유 중!": "没有未拥有的皮肤 · 已拥有全部皮肤！",
        "표시할 스킨이 없습니다": "没有可显示的皮肤",
        "패턴 스킨 상자": "图案皮肤箱",
        "패턴·재질 스킨 18종(클래식 제외) 중 1종 확정! 중복 보유 시 +1 🔑로 환급됩니다.": "18种图案·材质皮肤（不含经典）必得1种！重复获得返还 +1 🔑。",
        "희귀 패턴": "稀有图案", "영웅 패턴": "史诗图案", "전설 패턴": "传说图案",
        "패턴 스킨": "图案皮肤", "무기 스킨": "武器皮肤",
        "방문자 기간": "访客区间", "7일": "7天", "30일": "30天",
        "📈 최근 30일 방문자 추이": "📈 近30天访客趋势",
        "기간 합계": "期间合计", "최고 일 방문": "单日最高", "일평균": "日均",
        "하루 평균 방문자": "每日平均访客",
        "방문 통계 불러오는 중...": "正在加载访客统计...",
        "이 스킨은 아직 보유하지 않았습니다 · 🔑 로 해금하세요": "你尚未拥有此皮肤 · 用 🔑 解锁吧",
        "프리셋이 비어 있습니다 · 💾 저장으로 현재 구성을 저장하세요": "预设为空 · 用 💾 保存当前配置"
      }
    };
    for (var lg in V230) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V230[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V230[lg][k]; } }
  })();
  /* v24.0 — preset names (P1~P5) · pattern crate draw show · visitor device/lang + weekly/monthly trends (4-language keys) */
  (function () {
    var V240 = {
      en: {
        "프리셋 이름 (최대 12자)": "Preset name (max 12 chars)", "✎ 이름 저장": "✎ Save Name", "프리셋 이름 저장": "Save preset name",
        "이름": "Name", "중복 환급": "Duplicate Refund",
        "📱 기기 · 🌐 언어 분포": "📱 Device · 🌐 Language Split", "📱 기기": "📱 Device", "🌐 언어": "🌐 Language",
        "모바일": "Mobile", "한국어": "Korean", "언어 분포": "Language split",
        "아직 기기 기록이 없습니다 · v24.0 이후 방문부터 자동 집계": "No device data yet · tracked from visits after v24.0",
        "기기·언어 분포 불러오는 중...": "Loading device & language stats...",
        "기기·언어 통계를 불러오지 못했어요": "Could not load device & language stats",
        "🗓️ 주간 추이 (4주)": "🗓️ Weekly Trend (4 weeks)", "📅 월간 추이 (6개월)": "📅 Monthly Trend (6 months)",
        "주별 방문자": "visitors per week", "월별 방문자": "visitors per month"
      },
      ja: {
        "프리셋 이름 (최대 12자)": "プリセット名（最大12文字）", "✎ 이름 저장": "✎ 名前を保存", "프리셋 이름 저장": "プリセット名を保存",
        "이름": "名前", "중복 환급": "重複還元",
        "📱 기기 · 🌐 언어 분포": "📱 端末 · 🌐 言語分布", "📱 기기": "📱 端末", "🌐 언어": "🌐 言語",
        "모바일": "モバイル", "한국어": "韓国語", "언어 분포": "言語分布",
        "아직 기기 기록이 없습니다 · v24.0 이후 방문부터 자동 집계": "端末記録はまだありません · v24.0 以降の訪問から自動集計",
        "기기·언어 분포 불러오는 중...": "端末・言語統計を読み込み中...",
        "기기·언어 통계를 불러오지 못했어요": "端末・言語統計を読み込めませんでした",
        "🗓️ 주간 추이 (4주)": "🗓️ 週間推移（4週）", "📅 월간 추이 (6개월)": "📅 月間推移（6か月）",
        "주별 방문자": "週別訪問者", "월별 방문자": "月別訪問者"
      },
      zh: {
        "프리셋 이름 (최대 12자)": "预设名称（最多12字）", "✎ 이름 저장": "✎ 保存名称", "프리셋 이름 저장": "保存预设名称",
        "이름": "名称", "중복 환급": "重复返还",
        "📱 기기 · 🌐 언어 분포": "📱 设备 · 🌐 语言分布", "📱 기기": "📱 设备", "🌐 언어": "🌐 语言",
        "모바일": "手机", "한국어": "韩语", "언어 분포": "语言分布",
        "아직 기기 기록이 없습니다 · v24.0 이후 방문부터 자동 집계": "暂无设备记录 · v24.0 之后的访问开始自动统计",
        "기기·언어 분포 불러오는 중...": "正在加载设备与语言统计...",
        "기기·언어 통계를 불러오지 못했어요": "无法加载设备与语言统计",
        "🗓️ 주간 추이 (4주)": "🗓️ 周趋势（4周）", "📅 월간 추이 (6개월)": "📅 月趋势（6个月）",
        "주별 방문자": "每周访客", "월별 방문자": "每月访客"
      }
    };
    for (var lg in V240) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V240[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V240[lg][k]; } }
  })();
  /* v25.0 — 10-pull draw + odds popover · preset share codes · hourly visitor heatmap (4-language keys) */
  (function () {
    var V250 = {
      en: {
        "10연 뽑기": "10× Draw", "10% 할인": "10% Off", "📊 확률 보기": "📊 View Odds",
        "📊 패턴 스킨 상자 확률 공개": "📊 Pattern Crate Odds",
        "패턴 스킨 상자 · 10연 뽑기": "Pattern Skin Crate · 10× Draw",
        "중복 환급 합산": "Total Duplicate Refund", "중복": "Dup", "전설": "Legendary",
        "패턴·재질 스킨 18종(클래식 제외) · 1회 뽑기 기준 확률 · 10연 뽑기는 각 뽑기가 독립적으로 같은 확률로 추첨됩니다.":
          "18 pattern/material skins (classic excluded) · per-draw odds · each of the 10 draws rolls independently with the same odds.",
        "중복 보유 스킨은 +1 🔑 열쇠로 환급 · 💠 리바는 등장하지 않습니다": "Duplicate skins refund +1 🔑 · Riva (💠) never drops",
        "1회 뽑기 기준 확률": "Odds per single draw",
        "공유": "Share", "📤 코드 복사": "📤 Copy Code", "📥 코드 불러오기": "📥 Load Code",
        "공유 코드 붙여넣기 (RA-P1:...)": "Paste share code (RA-P1:...)",
        "현재 프리셋을 공유 코드로 복사": "Copy this preset as a share code",
        "공유 코드를 불러와 프리셋에 저장": "Load a share code into this preset",
        "프리셋 공유 코드": "Preset share code",
        "공유 코드를 읽을 수 없습니다 · RA-P1:… 형식 확인": "Could not read the share code · check the RA-P1:… format",
        "🕒 시간대별 활동 (0~23시)": "🕒 Hourly Activity (0–23h)",
        "최근 7일": "Last 7 Days",
        "오늘은 아직 시간대 기록이 없습니다": "No hourly records for today yet",
        "최근 7일 시간대 기록이 없습니다": "No hourly records for the last 7 days",
        " · v25.0 이후 방문부터 자동 집계": " · tracked automatically from visits after v25.0",
        "시간대 범위": "Hourly range",
        "시간대 통계를 불러오는 중...": "Loading hourly stats...",
        "시간대 통계를 불러오지 못했어요": "Could not load hourly stats",
        "오늘 시간대 방문 합계": "Today hourly visits total",
        "최근 7일 시간대 방문 합계": "Last 7 days hourly visits total",
        "가장 활발한 시간대": "Most active hour",
        "명 ·": "people · ", "명)": " people)"
      },
      ja: {
        "10연 뽑기": "10連ガチャ", "10% 할인": "10%オフ", "📊 확률 보기": "📊 確率を見る",
        "📊 패턴 스킨 상자 확률 공개": "📊 パターンスキン箱の確率公開",
        "패턴 스킨 상자 · 10연 뽑기": "パターンスキン箱 · 10連ガチャ",
        "중복 환급 합산": "重複還元合計", "중복": "重複", "전설": "レジェンド",
        "패턴·재질 스킨 18종(클래식 제외) · 1회 뽑기 기준 확률 · 10연 뽑기는 각 뽑기가 독립적으로 같은 확률로 추첨됩니다.":
          "パターン・素材スキン18種（クラシック除く）· 1回あたりの確率 · 10連は各回が独立して同じ確率で抽選されます。",
        "중복 보유 스킨은 +1 🔑 열쇠로 환급 · 💠 리바는 등장하지 않습니다": "重複スキンは +1 🔑 還元 · 💠 リバは出現しません",
        "1회 뽑기 기준 확률": "1回あたりの確率",
        "공유": "共有", "📤 코드 복사": "📤 コードをコピー", "📥 코드 불러오기": "📥 コードを読み込む",
        "공유 코드 붙여넣기 (RA-P1:...)": "共有コードを貼り付け (RA-P1:...)",
        "현재 프리셋을 공유 코드로 복사": "このプリセットを共有コードとしてコピー",
        "공유 코드를 불러와 프리셋에 저장": "共有コードを読み込んでプリセットに保存",
        "프리셋 공유 코드": "プリセット共有コード",
        "공유 코드를 읽을 수 없습니다 · RA-P1:… 형식 확인": "共有コードを読み込めません · RA-P1:… の形式を確認",
        "🕒 시간대별 활동 (0~23시)": "🕒 時間帯別アクティビティ (0~23時)",
        "최근 7일": "直近7日",
        "오늘은 아직 시간대 기록이 없습니다": "今日はまだ時間帯記録がありません",
        "최근 7일 시간대 기록이 없습니다": "直近7日の時間帯記録がありません",
        " · v25.0 이후 방문부터 자동 집계": " · v25.0 以降の訪問から自動集計",
        "시간대 범위": "時間帯の範囲",
        "시간대 통계를 불러오는 중...": "時間帯統計を読み込み中...",
        "시간대 통계를 불러오지 못했어요": "時間帯統計を読み込めませんでした",
        "오늘 시간대 방문 합계": "今日の時間帯訪問合計",
        "최근 7일 시간대 방문 합계": "直近7日の時間帯訪問合計",
        "가장 활발한 시간대": "最も活発な時間帯",
        "명 ·": "人 · ", "명)": "人)"
      },
      zh: {
        "10연 뽑기": "十连抽", "10% 할인": "9折", "📊 확률 보기": "📊 查看概率",
        "📊 패턴 스킨 상자 확률 공개": "📊 图案皮肤箱概率公开",
        "패턴 스킨 상자 · 10연 뽑기": "图案皮肤箱 · 十连抽",
        "중복 환급 합산": "重复返还合计", "중복": "重复", "전설": "传说",
        "패턴·재질 스킨 18종(클래식 제외) · 1회 뽑기 기준 확률 · 10연 뽑기는 각 뽑기가 독립적으로 같은 확률로 추첨됩니다.":
          "18种图案·材质皮肤（不含经典）· 单抽概率 · 十连中每一抽都独立按相同概率抽取。",
        "중복 보유 스킨은 +1 🔑 열쇠로 환급 · 💠 리바는 등장하지 않습니다": "重复皮肤返还 +1 🔑 · 不会出现 💠 利巴",
        "1회 뽑기 기준 확률": "单抽概率",
        "공유": "分享", "📤 코드 복사": "📤 复制代码", "📥 코드 불러오기": "📥 导入代码",
        "공유 코드 붙여넣기 (RA-P1:...)": "粘贴分享代码 (RA-P1:...)",
        "현재 프리셋을 공유 코드로 복사": "将当前预设复制为分享代码",
        "공유 코드를 불러와 프리셋에 저장": "导入分享代码并保存到预设",
        "프리셋 공유 코드": "预设分享代码",
        "공유 코드를 읽을 수 없습니다 · RA-P1:… 형식 확인": "无法读取分享代码 · 请检查 RA-P1:… 格式",
        "🕒 시간대별 활동 (0~23시)": "🕒 时段活跃度 (0~23时)",
        "최근 7일": "最近7天",
        "오늘은 아직 시간대 기록이 없습니다": "今天暂无时段记录",
        "최근 7일 시간대 기록이 없습니다": "最近7天暂无时段记录",
        " · v25.0 이후 방문부터 자동 집계": " · v25.0 之后的访问开始自动统计",
        "시간대 범위": "时段范围",
        "시간대 통계를 불러오는 중...": "正在加载时段统计...",
        "시간대 통계를 불러오지 못했어요": "无法加载时段统计",
        "오늘 시간대 방문 합계": "今日时段访问合计",
        "최근 7일 시간대 방문 합계": "最近7天时段访问合计",
        "가장 활발한 시간대": "最活跃时段",
        "명 ·": "人 · ", "명)": "人)"
      }
    };
    for (var lg in V250) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V250[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V250[lg][k]; } }
  })();
  /* v26.0 — bullet decal option · kill vignette · preset share link · crate history (4-language keys) */
  (function () {
    var V260 = {
      en: {
        "탄착 데칼": "Bullet Decals", "벽·바닥에 남는 총알 자국 · 끄기 / 기본 / 길게": "Bullet marks on walls & floors · Off / Basic / Long",
        "끄기": "Off", "길게": "Long",
        "🔗 링크 복사": "🔗 Copy Link", "현재 프리셋을 ?preset= 공유 링크로 복사": "Copy this preset as a ?preset= share link",
        "🔗 스킨 프리셋 공유 링크": "🔗 Shared Skin Preset Link",
        "개 무기 스킨이 적용됩니다 · 보유 중인 스킨만 반영": "weapon skins will apply · only owned skins",
        "적용할 스킨이 없는 프리셋입니다": "This preset has no skins to apply",
        "링크로 접속해도 자동으로 적용되지 않습니다 ·": "Opening the link never applies it automatically ·",
        "을 누르면 프리셋": " saves it to preset",
        "에 저장되고 현재 스킨에 반영됩니다. (보유하지 않은 스킨은 제외)": " and applies it to your current skins. (unowned skins skipped)",
        "📊 내 상자 기록": "📊 My Crate History", "🧹 기록 지우기": "🧹 Clear History",
        "총 뽑기": "Total Draws", "중복 환급 🔑": "Dup Refund 🔑",
        "아직 상자를 열지 않았습니다 · 상자를 열면 여기에 기록됩니다": "No crates opened yet · your draws will appear here",
        "내 상자 기록을 지웠습니다": "Crate history cleared",
        "내 상자 기록 지우기": "Clear my crate history"
      },
      ja: {
        "탄착 데칼": "着弾デカール", "벽·바닥에 남는 총알 자국 · 끄기 / 기본 / 길게": "壁・床に残る弾痕 · オフ / 標準 / 長め",
        "끄기": "オフ", "길게": "長め",
        "🔗 링크 복사": "🔗 リンクをコピー", "현재 프리셋을 ?preset= 공유 링크로 복사": "このプリセットを ?preset= 共有リンクとしてコピー",
        "🔗 스킨 프리셋 공유 링크": "🔗 スキンプリセット共有リンク",
        "개 무기 스킨이 적용됩니다 · 보유 중인 스킨만 반영": "個の武器スキンが適用されます · 所持スキンのみ反映",
        "적용할 스킨이 없는 프리셋입니다": "適用できるスキンがないプリセットです",
        "링크로 접속해도 자동으로 적용되지 않습니다 ·": "リンクを開いても自動適用されません ·",
        "을 누르면 프리셋": "を押すとプリセット",
        "에 저장되고 현재 스킨에 반영됩니다. (보유하지 않은 스킨은 제외)": "に保存され現在のスキンに反映されます。（未所持は除外）",
        "📊 내 상자 기록": "📊 マイ箱履歴", "🧹 기록 지우기": "🧹 履歴を消す",
        "총 뽑기": "総ガチャ回数", "중복 환급 🔑": "重複還元 🔑",
        "아직 상자를 열지 않았습니다 · 상자를 열면 여기에 기록됩니다": "まだ箱を開けていません · 開封するとここに記録されます",
        "내 상자 기록을 지웠습니다": "箱の履歴を消しました",
        "내 상자 기록 지우기": "マイ箱履歴を消す"
      },
      zh: {
        "탄착 데칼": "弹痕贴花", "벽·바닥에 남는 총알 자국 · 끄기 / 기본 / 길게": "墙面·地面弹痕 · 关闭 / 标准 / 持久",
        "끄기": "关闭", "길게": "持久",
        "🔗 링크 복사": "🔗 复制链接", "현재 프리셋을 ?preset= 공유 링크로 복사": "将当前预设复制为 ?preset= 分享链接",
        "🔗 스킨 프리셋 공유 링크": "🔗 皮肤预设分享链接",
        "개 무기 스킨이 적용됩니다 · 보유 중인 스킨만 반영": "件武器皮肤将被应用 · 仅限已拥有",
        "적용할 스킨이 없는 프리셋입니다": "此预设没有可应用的皮肤",
        "링크로 접속해도 자동으로 적용되지 않습니다 ·": "打开链接不会自动应用 ·",
        "을 누르면 프리셋": "将保存到预设",
        "에 저장되고 현재 스킨에 반영됩니다. (보유하지 않은 스킨은 제외)": "并应用到当前皮肤。（未拥有的皮肤将跳过）",
        "📊 내 상자 기록": "📊 我的箱子记录", "🧹 기록 지우기": "🧹 清除记录",
        "총 뽑기": "总抽取", "중복 환급 🔑": "重复返还 🔑",
        "아직 상자를 열지 않았습니다 · 상자를 열면 여기에 기록됩니다": "还没有开过箱子 · 抽取后会显示在这里",
        "내 상자 기록을 지웠습니다": "已清除箱子记录",
        "내 상자 기록 지우기": "清除我的箱子记录"
      }
    };
    for (var lg in V260) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V260[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V260[lg][k]; } }
  })();
  /* v27.0 — kill burst · preset QR modal · kill vignette intensity · decal size · crate pity & skin ranking (4 languages) */
  (function () {
    var V270 = {
      en: {
        "킬 비네트": "Kill Vignette", "처치 순간 화면 가장자리 색 번쩍임 · 끄기 / 약하게 / 기본 / 강하게": "Coloured edge flash on a kill · Off / Weak / Default / Strong",
        "약하게": "Weak", "강하게": "Strong",
        "탄착 데칼 크기": "Decal Size", "벽·바닥 총알 자국 크기 · 작게 / 기본 / 크게": "Bullet mark size on walls & floors · Small / Default / Large",
        "작게": "Small", "크게": "Large",
        "📱 QR 보기": "📱 Show QR", "현재 프리셋 공유 링크를 QR 코드로 보기": "Show this preset's share link as a QR code",
        "📱 스킨 프리셋 QR 코드": "📱 Skin Preset QR Code",
        "휴대폰 카메라로 스캔하면 이 프리셋의 공유 링크가 열립니다 · 링크로 접속해도 자동 적용되지 않고 확인 모달이 뜹니다.": "Scan with a phone camera to open this preset's share link · Opening the link never applies it automatically — a confirm dialog appears.",
        "프리셋 공유 링크": "Preset share link", "📋 링크 복사": "📋 Copy Link",
        "공유 링크가 너무 깁니다 · 🔗 링크 복사로 공유해 주세요": "Share link is too long · please share it with 🔗 Copy Link",
        "🔮 전설 미획득 연속 뽑기": "🔮 Draws Since Last Legendary", "전설이 나오면 0으로 초기화 · 확률은 변하지 않아요": "Resets to 0 on a Legendary · drop rates never change",
        "🏆 획득 스킨 TOP 6": "🏆 Top 6 Skins Obtained", "많이 획득한 순 · 최대 6종": "Most obtained first · up to 6",
        "아직 획득 기록이 없습니다": "No acquisitions yet"
      },
      ja: {
        "킬 비네트": "キルビネット", "처치 순간 화면 가장자리 색 번쩍임 · 끄기 / 약하게 / 기본 / 강하게": "撃破瞬間に画面端がスキン色で発光 · オフ / 弱く / 標準 / 強く",
        "약하게": "弱く", "강하게": "強く",
        "탄착 데칼 크기": "着弾デカールサイズ", "벽·바닥 총알 자국 크기 · 작게 / 기본 / 크게": "壁・床の弾痕の大きさ · 小さく / 標準 / 大きく",
        "작게": "小さく", "크게": "大きく",
        "📱 QR 보기": "📱 QR 表示", "현재 프리셋 공유 링크를 QR 코드로 보기": "このプリセットの共有リンクをQRコードで表示",
        "📱 스킨 프리셋 QR 코드": "📱 スキンプリセットQRコード",
        "휴대폰 카메라로 스캔하면 이 프리셋의 공유 링크가 열립니다 · 링크로 접속해도 자동 적용되지 않고 확인 모달이 뜹니다.": "スマホのカメラでスキャンするとこのプリセットの共有リンクが開きます · 自動適用はされず確認ダイアログが表示されます。",
        "프리셋 공유 링크": "プリセット共有リンク", "📋 링크 복사": "📋 リンクをコピー",
        "공유 링크가 너무 깁니다 · 🔗 링크 복사로 공유해 주세요": "共有リンクが長すぎます · 🔗 リンクをコピーで共有してください",
        "🔮 전설 미획득 연속 뽑기": "🔮 伝説未獲得の連続ガチャ数", "전설이 나오면 0으로 초기화 · 확률은 변하지 않아요": "伝説が出ると0にリセット · 確率は変わりません",
        "🏆 획득 스킨 TOP 6": "🏆 獲得スキン TOP 6", "많이 획득한 순 · 최대 6종": "獲得数の多い順 · 最大6種",
        "아직 획득 기록이 없습니다": "まだ獲得記録がありません"
      },
      zh: {
        "킬 비네트": "击杀暗角", "처치 순간 화면 가장자리 색 번쩍임 · 끄기 / 약하게 / 기본 / 강하게": "击杀瞬间屏幕边缘皮肤色闪光 · 关闭 / 弱 / 标准 / 强",
        "약하게": "弱", "강하게": "强",
        "탄착 데칼 크기": "弹痕贴花大小", "벽·바닥 총알 자국 크기 · 작게 / 기본 / 크게": "墙面·地面弹痕大小 · 小 / 标准 / 大",
        "작게": "小", "크게": "大",
        "📱 QR 보기": "📱 显示二维码", "현재 프리셋 공유 링크를 QR 코드로 보기": "以二维码显示当前预设的分享链接",
        "📱 스킨 프리셋 QR 코드": "📱 皮肤预设二维码",
        "휴대폰 카메라로 스캔하면 이 프리셋의 공유 링크가 열립니다 · 링크로 접속해도 자동 적용되지 않고 확인 모달이 뜹니다.": "用手机相机扫描即可打开此预设的分享链接 · 打开链接不会自动应用，会弹出确认框。",
        "프리셋 공유 링크": "预设分享链接", "📋 링크 복사": "📋 复制链接",
        "공유 링크가 너무 깁니다 · 🔗 링크 복사로 공유해 주세요": "分享链接过长 · 请用 🔗 复制链接 分享",
        "🔮 전설 미획득 연속 뽑기": "🔮 连续未获传说抽取数", "전설이 나오면 0으로 초기화 · 확률은 변하지 않아요": "抽到传说时归零 · 概率不会改变",
        "🏆 획득 스킨 TOP 6": "🏆 获得皮肤 TOP 6", "많이 획득한 순 · 최대 6종": "按获得次数排序 · 最多6种",
        "아직 획득 기록이 없습니다": "还没有获得记录"
      }
    };
    for (var lg in V270) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V270[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V270[lg][k]; } }
  })();
  /* v28.0 — kill burst intensity · decal 3/6/12s · QR skin chips + PNG save · crate 7-day trend & legendary gap (4 languages) */
  (function () {
    var V280 = {
      en: {
        "킬 버스트": "Kill Burst", "처치 순간 스킨 파티클 폭발 · 끄기 / 기본 / 강하게": "Skin particle burst on a kill · Off / Default / Strong",
        "벽·바닥에 남는 총알 자국 · 끄기 / 3초 / 6초 / 12초": "Bullet marks on walls & floors · Off / 3s / 6s / 12s",
        "📥 이미지 저장": "📥 Save Image", "QR · 프리셋 이름 · 무기 수 · 링크를 카드 PNG로 저장": "Saves a PNG card with QR · preset name · weapon count · link",
        "스킨이 없는 프리셋입니다": "This preset has no skins", "프리셋 스킨 미리보기": "Preset skin preview",
        "이미지 저장에 실패했습니다 · 다시 시도해 주세요": "Image save failed · please try again",
        "📅 최근 7일 일별 뽑기": "📅 Draws per Day (Last 7 Days)",
        "⏳ 전설 획득 간격": "⏳ Legendary Drop Gap",
        "간격 = 전설이 나올 때까지 뽑은 횟수(그 전설 포함)": "Gap = draws until a Legendary (including that draw)",
        "아직 전설 획득 기록이 없습니다": "No Legendary obtained yet",
        "평균": "Avg", "최소": "Min", "최대": "Max", "기록": "Logs", "마지막 간격": "Last gap"
      },
      ja: {
        "킬 버스트": "キルバースト", "처치 순간 스킨 파티클 폭발 · 끄기 / 기본 / 강하게": "撃破瞬間にスキンパーティクルが爆発 · オフ / 標準 / 強く",
        "벽·바닥에 남는 총알 자국 · 끄기 / 3초 / 6초 / 12초": "壁・床に残る弾痕 · オフ / 3秒 / 6秒 / 12秒",
        "📥 이미지 저장": "📥 画像を保存", "QR · 프리셋 이름 · 무기 수 · 링크를 카드 PNG로 저장": "QR・プリセット名・武器数・リンクをカードPNGで保存",
        "스킨이 없는 프리셋입니다": "スキンのないプリセットです", "프리셋 스킨 미리보기": "プリセットのスキンプレビュー",
        "이미지 저장에 실패했습니다 · 다시 시도해 주세요": "画像の保存に失敗しました · もう一度お試しください",
        "📅 최근 7일 일별 뽑기": "📅 直近7日の日別ガチャ",
        "⏳ 전설 획득 간격": "⏳ 伝説獲得間隔",
        "간격 = 전설이 나올 때까지 뽑은 횟수(그 전설 포함)": "間隔 = 伝説が出るまでに引いた回数（その伝説を含む）",
        "아직 전설 획득 기록이 없습니다": "まだ伝説の獲得記録がありません",
        "평균": "平均", "최소": "最小", "최대": "最大", "기록": "記録", "마지막 간격": "最後の間隔"
      },
      zh: {
        "킬 버스트": "击杀爆发", "처치 순간 스킨 파티클 폭발 · 끄기 / 기본 / 강하게": "击杀瞬间皮肤粒子爆发 · 关闭 / 标准 / 强",
        "벽·바닥에 남는 총알 자국 · 끄기 / 3초 / 6초 / 12초": "墙面·地面弹痕 · 关闭 / 3秒 / 6秒 / 12秒",
        "📥 이미지 저장": "📥 保存图片", "QR · 프리셋 이름 · 무기 수 · 링크를 카드 PNG로 저장": "将QR·预设名·武器数·链接保存为卡片PNG",
        "스킨이 없는 프리셋입니다": "此预设没有皮肤", "프리셋 스킨 미리보기": "预设皮肤预览",
        "이미지 저장에 실패했습니다 · 다시 시도해 주세요": "图片保存失败 · 请重试",
        "📅 최근 7일 일별 뽑기": "📅 最近7天每日抽取",
        "⏳ 전설 획득 간격": "⏳ 传说获得间隔",
        "간격 = 전설이 나올 때까지 뽑은 횟수(그 전설 포함)": "间隔 = 抽到传说为止的抽取次数（含该传说）",
        "아직 전설 획득 기록이 없습니다": "还没有获得传说的记录",
        "평균": "平均", "최소": "最小", "최대": "最大", "기록": "记录", "마지막 간격": "最后间隔"
      }
    };
    for (var lg in V280) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V280[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V280[lg][k]; } }
  })();
  /* v29.0 — QR card themes · crate 7/30-day trend + legendary gap histogram · decal fade · settings backup code (4 languages) */
  (function () {
    var V290 = {
      en: {
        "다크": "Dark", "라이트": "Light", "스킨색 프레임": "Skin Frame", "QR 카드 테마": "QR Card Theme",
        "📅 최근 30일 일별 뽑기": "📅 Draws per Day (Last 30 Days)", "추이 기간": "Trend range",
        "📊 전설 간격 분포": "📊 Legendary Gap Distribution",
        "탄착 데칼 페이드": "Decal Fade", "벽·바닥 총알 자국이 사라지는 방식 · 부드럽게 / 선명하게": "How bullet marks fade out · Smooth / Crisp",
        "부드럽게": "Smooth", "선명하게": "Crisp",
        "📦 설정 백업 · 복원": "📦 Settings Backup · Restore",
        "감도·킬 버스트·킬 비네트·데칼·언어 설정을 코드로 복사/복원": "Copy / restore sensitivity, kill burst, kill vignette, decal & language settings as a code",
        "📤 설정 코드 복사": "📤 Copy Settings Code", "📥 설정 불러오기": "📥 Load Settings",
        "RA-SET:… 설정 코드 붙여넣기": "Paste RA-SET:… settings code",
        "설정 코드 복사 완료!": "Settings code copied!",
        "설정 코드를 읽을 수 없습니다 · RA-SET:… 형식 확인": "Cannot read settings code · check the RA-SET:… format"
      },
      ja: {
        "다크": "ダーク", "라이트": "ライト", "스킨색 프레임": "スキンカラーフレーム", "QR 카드 테마": "QRカードテーマ",
        "📅 최근 30일 일별 뽑기": "📅 直近30日の日別ガチャ", "추이 기간": "集計期間",
        "📊 전설 간격 분포": "📊 伝説獲得間隔の分布",
        "탄착 데칼 페이드": "弾痕フェード", "벽·바닥 총알 자국이 사라지는 방식 · 부드럽게 / 선명하게": "壁・床の弾痕の消え方 · なめらか / くっきり",
        "부드럽게": "なめらか", "선명하게": "くっきり",
        "📦 설정 백업 · 복원": "📦 設定バックアップ・復元",
        "감도·킬 버스트·킬 비네트·데칼·언어 설정을 코드로 복사/복원": "感度・キルバースト・キルビネット・デカール・言語設定をコードでコピー/復元",
        "📤 설정 코드 복사": "📤 設定コードをコピー", "📥 설정 불러오기": "📥 設定を読み込む",
        "RA-SET:… 설정 코드 붙여넣기": "RA-SET:… 設定コードを貼り付け",
        "설정 코드 복사 완료!": "設定コードをコピーしました！",
        "설정 코드를 읽을 수 없습니다 · RA-SET:… 형식 확인": "設定コードを読み取れません · RA-SET:… 形式を確認"
      },
      zh: {
        "다크": "深色", "라이트": "浅色", "스킨색 프레임": "皮肤色边框", "QR 카드 테마": "QR卡片主题",
        "📅 최근 30일 일별 뽑기": "📅 最近30天每日抽取", "추이 기간": "统计期间",
        "📊 전설 간격 분포": "📊 传说间隔分布",
        "탄착 데칼 페이드": "弹痕淡出", "벽·바닥 총알 자국이 사라지는 방식 · 부드럽게 / 선명하게": "墙面·地面弹痕消失方式 · 柔和 / 清晰",
        "부드럽게": "柔和", "선명하게": "清晰",
        "📦 설정 백업 · 복원": "📦 设置备份·恢复",
        "감도·킬 버스트·킬 비네트·데칼·언어 설정을 코드로 복사/복원": "将灵敏度·击杀爆发·击杀暗角·弹痕·语言设置复制/恢复为代码",
        "📤 설정 코드 복사": "📤 复制设置代码", "📥 설정 불러오기": "📥 读取设置",
        "RA-SET:… 설정 코드 붙여넣기": "粘贴 RA-SET:… 设置代码",
        "설정 코드 복사 완료!": "已复制设置代码！",
        "설정 코드를 읽을 수 없습니다 · RA-SET:… 형식 확인": "无法读取设置代码 · 请确认 RA-SET:… 格式"
      }
    };
    for (var lg in V290) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V290[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V290[lg][k]; } }
  })();
  /* v30.0 — kill ring count · backup presets + QR · weekday distribution · QR resolution / custom accent (4 languages) */
  (function () {
    var V300 = {
      en: {
        "쇼크웨이브 링": "Shockwave Rings", "처치 순간 퍼지는 충격파 링 개수 · 1개 / 3개 / 4개": "Shockwave rings on a kill · 1 / 3 / 4",
        "1개": "1", "3개": "3", "4개": "4",
        "프리셋 포함": "Include Presets", "스킨 프리셋 1~5 이름·스킨도 코드에 함께 저장": "Also store skin presets 1–5 names & skins in the code",
        "📱 백업 QR": "📱 Backup QR", "📱 설정 백업 QR 코드": "📱 Settings Backup QR Code",
        "휴대폰 카메라로 스캔하면 설정 백업 코드(RA-SET:…)가 열립니다 · 다른 기기의 설정 → 📦 설정 백업 · 복원 입력칸에 붙여넣으면 그대로 복원됩니다.": "Scan with a phone camera to open the RA-SET:… backup code · paste it into Settings → 📦 Settings Backup · Restore on another device to restore.",
        "백업 코드가 너무 깁니다 · 프리셋 포함을 끄고 다시 시도해 주세요": "Backup code is too long · turn off Include Presets and try again",
        "설정 백업 코드": "Settings backup code", "📋 코드 복사": "📋 Copy Code",
        "QR 카드 해상도": "QR Card Resolution", "표준 720": "Standard 720", "고화질 1080": "HD 1080",
        "커스텀 액센트 색": "Custom accent colour",
        "📅 요일별 뽑기 분포 (월~일)": "📅 Draws by Weekday (Mon–Sun)",
        "아직 요일별 기록이 없습니다": "No weekday records yet",
        "월요일": "Monday", "화요일": "Tuesday", "수요일": "Wednesday", "목요일": "Thursday", "금요일": "Friday", "토요일": "Saturday", "일요일": "Sunday",
        "월": "Mon", "화": "Tue", "수": "Wed", "목": "Thu", "금": "Fri", "토": "Sat", "일": "Sun"
      },
      ja: {
        "쇼크웨이브 링": "ショックウェーブリング", "처치 순간 퍼지는 충격파 링 개수 · 1개 / 3개 / 4개": "撃破瞬間に広がる衝撃波リングの数 · 1個 / 3個 / 4個",
        "1개": "1個", "3개": "3個", "4개": "4個",
        "프리셋 포함": "プリセットを含める", "스킨 프리셋 1~5 이름·스킨도 코드에 함께 저장": "スキンプリセット1〜5の名前・スキンもコードに一緒に保存",
        "📱 백업 QR": "📱 バックアップQR", "📱 설정 백업 QR 코드": "📱 設定バックアップQRコード",
        "휴대폰 카메라로 스캔하면 설정 백업 코드(RA-SET:…)가 열립니다 · 다른 기기의 설정 → 📦 설정 백업 · 복원 입력칸에 붙여넣으면 그대로 복원됩니다.": "スマホのカメラでスキャンすると設定バックアップコード（RA-SET:…）が開きます · 別の端末の設定 → 📦 設定バックアップ · 復元の入力欄に貼り付けるとそのまま復元されます。",
        "백업 코드가 너무 깁니다 · 프리셋 포함을 끄고 다시 시도해 주세요": "バックアップコードが長すぎます · プリセットを含めるをオフにして再試行してください",
        "설정 백업 코드": "設定バックアップコード", "📋 코드 복사": "📋 コードをコピー",
        "QR 카드 해상도": "QRカード解像度", "표준 720": "標準 720", "고화질 1080": "高画質 1080",
        "커스텀 액센트 색": "カスタムアクセントカラー",
        "📅 요일별 뽑기 분포 (월~일)": "📅 曜日別ガチャ分布（月〜日）",
        "아직 요일별 기록이 없습니다": "まだ曜日別の記録がありません",
        "월요일": "月曜日", "화요일": "火曜日", "수요일": "水曜日", "목요일": "木曜日", "금요일": "金曜日", "토요일": "土曜日", "일요일": "日曜日",
        "월": "月", "화": "火", "수": "水", "목": "木", "금": "金", "토": "土", "일": "日"
      },
      zh: {
        "쇼크웨이브 링": "冲击波环", "처치 순간 퍼지는 충격파 링 개수 · 1개 / 3개 / 4개": "击杀瞬间扩散的冲击波环数量 · 1个 / 3个 / 4个",
        "1개": "1个", "3개": "3个", "4개": "4个",
        "프리셋 포함": "包含预设", "스킨 프리셋 1~5 이름·스킨도 코드에 함께 저장": "将皮肤预设1~5的名称·皮肤一并存入代码",
        "📱 백업 QR": "📱 备份二维码", "📱 설정 백업 QR 코드": "📱 设置备份二维码",
        "휴대폰 카메라로 스캔하면 설정 백업 코드(RA-SET:…)가 열립니다 · 다른 기기의 설정 → 📦 설정 백업 · 복원 입력칸에 붙여넣으면 그대로 복원됩니다.": "用手机相机扫描可打开设置备份代码(RA-SET:…) · 在另一台设备的设置 → 📦 设置备份 · 恢复输入框中粘贴即可还原。",
        "백업 코드가 너무 깁니다 · 프리셋 포함을 끄고 다시 시도해 주세요": "备份代码过长 · 请关闭包含预设后重试",
        "설정 백업 코드": "设置备份代码", "📋 코드 복사": "📋 复制代码",
        "QR 카드 해상도": "QR卡片分辨率", "표준 720": "标准 720", "고화질 1080": "高清 1080",
        "커스텀 액센트 색": "自定义强调色",
        "📅 요일별 뽑기 분포 (월~일)": "📅 按星期抽取分布（周一~周日）",
        "아직 요일별 기록이 없습니다": "还没有按星期的记录",
        "월요일": "星期一", "화요일": "星期二", "수요일": "星期三", "목요일": "星期四", "금요일": "星期五", "토요일": "星期六", "일요일": "星期日",
        "월": "一", "화": "二", "수": "三", "목": "四", "금": "五", "토": "六", "일": "日"
      }
    };
    for (var lg in V300) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V300[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V300[lg][k]; } }
  })();
  /* v31.0 — effect quality presets · ring thickness · decal slot badge · ?set= settings backup link + PNG card · 12-month crate trend (4 languages) */
  (function () {
    var V310 = {
      en: {
        "⚡ 이펙트 품질": "⚡ Effect Quality",
        "킬 버스트·킬 비네트·데칼·링을 한 번에 · 저 = 저사양/배터리 절약 · 중 = 기본 · 고 = 풀 이펙트": "Kill burst · kill vignette · decals · rings in one tap · Low = low-end/battery saver · Mid = default · High = full effects",
        "저": "Low", "중": "Mid", "고": "High", "저사양": "Low-end", "풀 이펙트": "Full effects",
        "쇼크웨이브 링 두께": "Shockwave Ring Thickness",
        "처치 순간 퍼지는 충격파 링 굵기 · 얇게 / 기본 / 두껍게": "Shockwave ring thickness on a kill · Thin / Default / Thick",
        "얇게": "Thin", "두껍게": "Thick",
        "탄착 데칼 슬롯 사용률": "Decal slot usage", "켜짐": "On", "꺼짐": "Off",
        "🔗 설정 백업 링크": "🔗 Settings Backup Link", "프리셋 포함됨": "presets included", "프리셋 없음": "no presets",
        "개 항목이 적용됩니다 · 이 기기의 설정이 아래 값으로 바뀝니다": "items will be applied · this device's settings change to the values below",
        "불러올 설정이 없습니다": "No settings to load",
        "을 누르면 이 기기 설정이 위 값으로 바뀌고 주소의 링크가 제거됩니다.": "to change this device's settings to the values above · the link is then removed from the address.",
        "설정 링크를 읽을 수 없습니다 · RA-SET:… 형식 확인": "Cannot read the settings link · check the RA-SET:… format",
        "설정 백업 링크 복사 완료!": "Settings backup link copied!",
        "설정 백업 이미지 저장 완료!": "Settings backup image saved!",
        "QR · 백업 코드 · 설정 요약을 카드 PNG로 저장": "Save QR · backup code · settings summary as a card PNG",
        "12개월": "12M", "📅 최근 12개월 월별 뽑기": "📅 Draws by Month (12 months)"
      },
      ja: {
        "⚡ 이펙트 품질": "⚡ エフェクト品質",
        "킬 버스트·킬 비네트·데칼·링을 한 번에 · 저 = 저사양/배터리 절약 · 중 = 기본 · 고 = 풀 이펙트": "キルバースト・キルビネット・デカール・リングを一括 · 低＝低スペック/省電力 · 中＝標準 · 高＝フルエフェクト",
        "저": "低", "중": "中", "고": "高", "저사양": "低スペック", "풀 이펙트": "フルエフェクト",
        "쇼크웨이브 링 두께": "ショックウェーブリングの太さ",
        "처치 순간 퍼지는 충격파 링 굵기 · 얇게 / 기본 / 두껍게": "撃破瞬間に広がる衝撃波リングの太さ · 細い / 標準 / 太い",
        "얇게": "細い", "두껍게": "太い",
        "탄착 데칼 슬롯 사용률": "デカールスロット使用率", "켜짐": "オン", "꺼짐": "オフ",
        "🔗 설정 백업 링크": "🔗 設定バックアップリンク", "프리셋 포함됨": "プリセット含む", "프리셋 없음": "プリセットなし",
        "개 항목이 적용됩니다 · 이 기기의 설정이 아래 값으로 바뀝니다": "項目が適用されます · この端末の設定が下の値に変わります",
        "불러올 설정이 없습니다": "読み込む設定がありません",
        "을 누르면 이 기기 설정이 위 값으로 바뀌고 주소의 링크가 제거됩니다.": "を押すとこの端末の設定が上の値に変わり、アドレスのリンクが削除されます。",
        "설정 링크를 읽을 수 없습니다 · RA-SET:… 형식 확인": "設定リンクを読み込めません · RA-SET:… 形式を確認",
        "설정 백업 링크 복사 완료!": "設定バックアップリンクをコピーしました！",
        "설정 백업 이미지 저장 완료!": "設定バックアップ画像を保存しました！",
        "QR · 백업 코드 · 설정 요약을 카드 PNG로 저장": "QR・バックアップコード・設定概要をカードPNGで保存",
        "12개월": "12ヶ月", "📅 최근 12개월 월별 뽑기": "📅 直近12ヶ月の月別ガチャ"
      },
      zh: {
        "⚡ 이펙트 품질": "⚡ 特效品质",
        "킬 버스트·킬 비네트·데칼·링을 한 번에 · 저 = 저사양/배터리 절약 · 중 = 기본 · 고 = 풀 이펙트": "击杀爆发·击杀暗角·弹痕·冲击环一键设置 · 低 = 低配/省电 · 中 = 默认 · 高 = 全特效",
        "저": "低", "중": "中", "고": "高", "저사양": "低配", "풀 이펙트": "全特效",
        "쇼크웨이브 링 두께": "冲击波环粗细",
        "처치 순간 퍼지는 충격파 링 굵기 · 얇게 / 기본 / 두껍게": "击杀瞬间扩散的冲击波环粗细 · 细 / 默认 / 粗",
        "얇게": "细", "두껍게": "粗",
        "탄착 데칼 슬롯 사용률": "弹痕槽使用率", "켜짐": "开", "꺼짐": "关",
        "🔗 설정 백업 링크": "🔗 设置备份链接", "프리셋 포함됨": "含预设", "프리셋 없음": "无预设",
        "개 항목이 적용됩니다 · 이 기기의 설정이 아래 값으로 바뀝니다": "项将被应用 · 本设备设置将变为以下值",
        "불러올 설정이 없습니다": "没有可读取的设置",
        "을 누르면 이 기기 설정이 위 값으로 바뀌고 주소의 링크가 제거됩니다.": "后，本设备设置将变为以上值，地址中的链接会被移除。",
        "설정 링크를 읽을 수 없습니다 · RA-SET:… 형식 확인": "无法读取设置链接 · 请确认 RA-SET:… 格式",
        "설정 백업 링크 복사 완료!": "已复制设置备份链接！",
        "설정 백업 이미지 저장 완료!": "已保存设置备份图片！",
        "QR · 백업 코드 · 설정 요약을 카드 PNG로 저장": "将二维码·备份代码·设置摘要保存为卡片PNG",
        "12개월": "12个月", "📅 최근 12개월 월별 뽑기": "📅 最近12个月每月抽取"
      }
    };
    for (var lg in V310) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V310[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V310[lg][k]; } }
  })();
  /* v32.0 — crate 12-month rarity stack + legendary badge · backup QR card theme/res preview · custom effect presets C1~C3 · shockwave ring colour (4 languages) */
  (function () {
    var V320 = {
      en: {
        "🎛 커스텀 프리셋": "🎛 Custom Presets",
        "현재 이펙트 7가지를 C1~C3에 저장 · 칩을 누르면 원클릭 복원": "Save the current 7 effect settings into C1~C3 · tap a chip to restore in one tap",
        "커스텀 이펙트 프리셋": "Custom effect presets",
        "현재 이펙트 7가지를 선택한 슬롯에 저장": "Save the current 7 effect settings into the selected slot",
        "쇼크웨이브 링 색": "Shockwave Ring Colour",
        "처치 순간 퍼지는 충격파 링 색 · 스킨색 / 골드 / 시안 / 화이트": "Shockwave ring colour on a kill · Skin / Gold / Cyan / White",
        "스킨색": "Skin", "골드": "Gold", "시안": "Cyan", "화이트": "White",
        "백업 QR 카드 테마": "Backup QR card theme", "백업 카드 해상도": "Backup card resolution",
        "커스텀 색": "Custom colour", "백업 설정 미리보기": "Backup settings preview",
        "카드 미리보기": "Card preview",
        "테마·해상도를 바꾸면 즉시 반영 · PNG 저장에 그대로 적용됩니다": "Updates instantly when you change theme/resolution · used as-is for PNG save",
        "12개월 전설": "12M legendary",
        "월별 등급 스택": "Monthly rarity stack"
      },
      ja: {
        "🎛 커스텀 프리셋": "🎛 カスタムプリセット",
        "현재 이펙트 7가지를 C1~C3에 저장 · 칩을 누르면 원클릭 복원": "現在のエフェクト7項目をC1~C3に保存 · チップを押すとワンクリック復元",
        "커스텀 이펙트 프리셋": "カスタムエフェクトプリセット",
        "현재 이펙트 7가지를 선택한 슬롯에 저장": "現在のエフェクト7項目を選択スロットに保存",
        "쇼크웨이브 링 색": "ショックウェーブリングの色",
        "처치 순간 퍼지는 충격파 링 색 · 스킨색 / 골드 / 시안 / 화이트": "撃破瞬間に広がる衝撃波リングの色 · スキン色 / ゴールド / シアン / ホワイト",
        "스킨색": "スキン色", "골드": "ゴールド", "시안": "シアン", "화이트": "ホワイト",
        "백업 QR 카드 테마": "バックアップQRカードのテーマ", "백업 카드 해상도": "バックアップカードの解像度",
        "커스텀 색": "カスタムカラー", "백업 설정 미리보기": "バックアップ設定プレビュー",
        "카드 미리보기": "カードプレビュー",
        "테마·해상도를 바꾸면 즉시 반영 · PNG 저장에 그대로 적용됩니다": "テーマ・解像度を変えると即反映 · PNG保存にそのまま適用されます",
        "12개월 전설": "12ヶ月レジェンド",
        "월별 등급 스택": "月別レア度スタック"
      },
      zh: {
        "🎛 커스텀 프리셋": "🎛 自定义预设",
        "현재 이펙트 7가지를 C1~C3에 저장 · 칩을 누르면 원클릭 복원": "将当前7项特效设置保存到C1~C3 · 点击芯片一键恢复",
        "커스텀 이펙트 프리셋": "自定义特效预设",
        "현재 이펙트 7가지를 선택한 슬롯에 저장": "将当前7项特效设置保存到所选槽",
        "쇼크웨이브 링 색": "冲击波环颜色",
        "처치 순간 퍼지는 충격파 링 색 · 스킨색 / 골드 / 시안 / 화이트": "击杀瞬间扩散的冲击波环颜色 · 皮肤色 / 金色 / 青色 / 白色",
        "스킨색": "皮肤色", "골드": "金色", "시안": "青色", "화이트": "白色",
        "백업 QR 카드 테마": "备份QR卡片主题", "백업 카드 해상도": "备份卡片分辨率",
        "커스텀 색": "自定义颜色", "백업 설정 미리보기": "备份设置预览",
        "카드 미리보기": "卡片预览",
        "테마·해상도를 바꾸면 즉시 반영 · PNG 저장에 그대로 적용됩니다": "更改主题/分辨率即时更新 · PNG保存直接应用",
        "12개월 전설": "12个月传说",
        "월별 등급 스택": "每月稀有度堆叠"
      }
    };
    for (var lg in V320) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V320[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V320[lg][k]; } }
  })();
  /* v33.0 — crate weekday×time-of-day heatmap · custom preset names + delete · shockwave ring style (4 languages) */
  (function () {
    var V330 = {
      en: {
        "🗓 요일×시간대 뽑기 히트맵": "🗓 Weekday × Time-of-Day Draw Heatmap",
        "요일×시간대 뽑기 히트맵": "Weekday × time-of-day draw heatmap",
        "아직 시간대별 기록이 없습니다 · 새 뽑기부터 자동 기록됩니다": "No time-of-day records yet · new draws are counted automatically",
        "0~3시": "0~3h", "4~7시": "4~7h", "8~11시": "8~11h", "12~15시": "12~15h", "16~19시": "16~19h", "20~23시": "20~23h",
        "현재 이펙트 7가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "Save the current 7 effect settings into C1~C3 · edit name (max 8 chars) · × clears a slot",
        "이름 (최대 8자)": "Name (max 8 chars)",
        "커스텀 프리셋 이름 (최대 8자)": "Custom preset name (max 8 chars)",
        "✏️ 이름 저장": "✏️ Save name",
        "쇼크웨이브 링 스타일": "Shockwave Ring Style",
        "처치 순간 퍼지는 충격파 링 모양 · 실선 / 점선 / 이중": "Shockwave ring shape on a kill · Solid / Dashed / Double",
        "실선": "Solid", "점선": "Dashed", "이중": "Double"
      },
      ja: {
        "🗓 요일×시간대 뽑기 히트맵": "🗓 曜日×時間帯 ガチャヒートマップ",
        "요일×시간대 뽑기 히트맵": "曜日×時間帯 ガチャヒートマップ",
        "아직 시간대별 기록이 없습니다 · 새 뽑기부터 자동 기록됩니다": "時間帯別の記録はまだありません · 新しいガチャから自動記録されます",
        "0~3시": "0~3時", "4~7시": "4~7時", "8~11시": "8~11時", "12~15시": "12~15時", "16~19시": "16~19時", "20~23시": "20~23時",
        "현재 이펙트 7가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "現在のエフェクト7項目をC1~C3に保存 · 名前(最大8文字)編集 · ×でスロット消去",
        "이름 (최대 8자)": "名前（最大8文字）",
        "커스텀 프리셋 이름 (최대 8자)": "カスタムプリセット名（最大8文字）",
        "✏️ 이름 저장": "✏️ 名前を保存",
        "쇼크웨이브 링 스타일": "ショックウェーブリングのスタイル",
        "처치 순간 퍼지는 충격파 링 모양 · 실선 / 점선 / 이중": "撃破瞬間に広がる衝撃波リングの形状 · 実線 / 点線 / 二重",
        "실선": "実線", "점선": "点線", "이중": "二重"
      },
      zh: {
        "🗓 요일×시간대 뽑기 히트맵": "🗓 星期×时段 抽取热力图",
        "요일×시간대 뽑기 히트맵": "星期×时段抽取热力图",
        "아직 시간대별 기록이 없습니다 · 새 뽑기부터 자동 기록됩니다": "还没有时段记录 · 新的抽取会自动记录",
        "0~3시": "0~3时", "4~7시": "4~7时", "8~11시": "8~11时", "12~15시": "12~15时", "16~19시": "16~19时", "20~23시": "20~23时",
        "현재 이펙트 7가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "将当前7项特效设置保存到C1~C3 · 编辑名称(最多8字) · ×清除槽位",
        "이름 (최대 8자)": "名称（最多8字）",
        "커스텀 프리셋 이름 (최대 8자)": "自定义预设名称（最多8字）",
        "✏️ 이름 저장": "✏️ 保存名称",
        "쇼크웨이브 링 스타일": "冲击波环样式",
        "처치 순간 퍼지는 충격파 링 모양 · 실선 / 점선 / 이중": "击杀瞬间扩散的冲击波环形状 · 实线 / 虚线 / 双层",
        "실선": "实线", "점선": "虚线", "이중": "双层"
      }
    };
    for (var lg in V330) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V330[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V330[lg][k]; } }
  })();
  /* v34.0 — crate heatmap colour themes + cell detail · backup QR story layout + custom note · 9-key fx presets · ring spin speed (4 languages) */
  (function () {
    var V340 = {
      en: {
        "히트맵 색 테마": "Heatmap colour theme", "블루": "Blue", "히트": "Heat",
        "셀을 누르면 그 시간대 상세가 표시됩니다": "Tap a cell to see that time slot's details",
        "기록 없음": "No records",
        "백업 카드 레이아웃": "Backup card layout", "표준": "Standard", "스토리 9:16": "Story 9:16",
        "커스텀 문구 (최대 20자)": "Custom text (max 20)", "백업 카드 커스텀 문구": "Backup card custom text",
        "테마·해상도·레이아웃·문구를 바꾸면 즉시 반영 · PNG 저장에 그대로 적용됩니다": "Changes to theme, resolution, layout or text apply instantly · used as-is for PNG save",
        "현재 이펙트 9가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "Save the current 9 effect settings into C1~C3 · edit name (max 8 chars) · × clears a slot",
        "현재 이펙트 9가지를 선택한 슬롯에 저장": "Save the current 9 effect settings into the selected slot",
        "쇼크웨이브 링 회전 속도": "Shockwave Ring Spin Speed",
        "점선 링이 도는 속도 · 느리게 / 기본 / 빠르게": "Speed of the rotating dashed ring · Slow / Basic / Fast",
        "느리게": "Slow", "빠르게": "Fast"
      },
      ja: {
        "히트맵 색 테마": "ヒートマップのカラーテーマ", "블루": "ブルー", "히트": "ヒート",
        "셀을 누르면 그 시간대 상세가 표시됩니다": "セルを押すとその時間帯の詳細が表示されます",
        "기록 없음": "記録なし",
        "백업 카드 레이아웃": "バックアップカードのレイアウト", "표준": "標準", "스토리 9:16": "ストーリー 9:16",
        "커스텀 문구 (최대 20자)": "カスタム文言（最大20文字）", "백업 카드 커스텀 문구": "バックアップカードのカスタム文言",
        "테마·해상도·레이아웃·문구를 바꾸면 즉시 반영 · PNG 저장에 그대로 적용됩니다": "テーマ・解像度・レイアウト・文言を変えると即反映 · PNG保存にそのまま適用されます",
        "현재 이펙트 9가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "現在のエフェクト9項目をC1~C3に保存 · 名前(最大8文字)編集 · ×でスロット消去",
        "현재 이펙트 9가지를 선택한 슬롯에 저장": "現在のエフェクト9項目を選択スロットに保存",
        "쇼크웨이브 링 회전 속도": "ショックウェーブリングの回転速度",
        "점선 링이 도는 속도 · 느리게 / 기본 / 빠르게": "点線リングが回る速度 · 遅く / 基本 / 速く",
        "느리게": "遅く", "빠르게": "速く"
      },
      zh: {
        "히트맵 색 테마": "热力图配色主题", "블루": "蓝色", "히트": "热力",
        "셀을 누르면 그 시간대 상세가 표시됩니다": "点击格子显示该时段的详细",
        "기록 없음": "无记录",
        "백업 카드 레이아웃": "备份卡片布局", "표준": "标准", "스토리 9:16": "Story 9:16",
        "커스텀 문구 (최대 20자)": "自定义文字（最多20字）", "백업 카드 커스텀 문구": "备份卡片自定义文字",
        "테마·해상도·레이아웃·문구를 바꾸면 즉시 반영 · PNG 저장에 그대로 적용됩니다": "更改主题/分辨率/布局/文字即时更新 · PNG保存直接应用",
        "현재 이펙트 9가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "将当前9项特效设置保存到C1~C3 · 编辑名称(最多8字) · ×清除槽位",
        "현재 이펙트 9가지를 선택한 슬롯에 저장": "将当前9项特效设置保存到所选槽",
        "쇼크웨이브 링 회전 속도": "冲击波环旋转速度",
        "점선 링이 도는 속도 · 느리게 / 기본 / 빠르게": "虚线环旋转速度 · 慢 / 基本 / 快",
        "느리게": "慢", "빠르게": "快"
      }
    };
    for (var lg in V340) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V340[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V340[lg][k]; } }
  })();
  /* v35.0 — shockwave ring dash spacing · 10-key fx presets · heatmap custom colour picker · backup card neon glow theme (4 languages) */
  (function () {
    var V350 = {
      en: {
        "쇼크웨이브 링 대시 간격": "Shockwave Ring Dash Spacing",
        "점선 링의 대시 길이와 간격 · 촘촘하게 / 기본 / 넓게": "Dash length and gap of the dashed ring · Tight / Basic / Wide",
        "촘촘하게": "Tight", "넓게": "Wide",
        "현재 이펙트 10가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "Save the current 10 effect settings into C1~C3 · edit name (max 8 chars) · × clears a slot",
        "현재 이펙트 10가지를 선택한 슬롯에 저장": "Save the current 10 effect settings into the selected slot",
        "글로우": "Glow"
      },
      ja: {
        "쇼크웨이브 링 대시 간격": "ショックウェーブリングのダッシュ間隔",
        "점선 링의 대시 길이와 간격 · 촘촘하게 / 기본 / 넓게": "点線リングのダッシュ長と間隔 · 細かく / 基本 / 広く",
        "촘촘하게": "細かく", "넓게": "広く",
        "현재 이펙트 10가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "現在のエフェクト10項目をC1~C3に保存 · 名前(最大8文字)編集 · ×でスロット消去",
        "현재 이펙트 10가지를 선택한 슬롯에 저장": "現在のエフェクト10項目を選択スロットに保存",
        "글로우": "グロー"
      },
      zh: {
        "쇼크웨이브 링 대시 간격": "冲击波环虚线间距",
        "점선 링의 대시 길이와 간격 · 촘촘하게 / 기본 / 넓게": "虚线环的虚线与间隔长度 · 紧密 / 基本 / 宽松",
        "촘촘하게": "紧密", "넓게": "宽松",
        "현재 이펙트 10가지를 C1~C3에 저장 · 이름(최대 8자) 편집 · ×로 슬롯 지우기": "将当前10项特效设置保存到C1~C3 · 编辑名称(最多8字) · ×清除槽位",
        "현재 이펙트 10가지를 선택한 슬롯에 저장": "将当前10项特效设置保存到所选槽",
        "글로우": "辉光"
      }
    };
    for (var lg in V350) { if (!DICT_EXTRA[lg]) DICT_EXTRA[lg] = {}; for (var k in V350[lg]) { if (!DICT_EXTRA[lg][k]) DICT_EXTRA[lg][k] = V350[lg][k]; } }
  })();
  ['en', 'ja', 'zh'].forEach(function (lg) { var ex = DICT_EXTRA[lg] || {}, d = DICT[lg]; for (var kk in ex) { if (ex.hasOwnProperty(kk) && !d[kk]) d[kk] = ex[kk]; } });
  var PATTERNS = [
    { re: /^프리셋 (\d+) 공유 링크 복사 완료!$/, tr: [], out: {"en": "Preset $1 share link copied!", "ja": "プリセット$1共有リンクをコピーしました！", "zh": "已复制预设$1分享链接！"} },
    { re: /^총 (\d+)회 뽑기 · 최근 (\d+)건$/, tr: [], out: {"en": "Total $1 draws · last $2", "ja": "合計$1回 · 直近$2件", "zh": "共$1次 · 最近$2条"} },
    { re: /^프리셋 (\d+) 공유 코드 복사 완료!$/, tr: [], out: {"en": "Preset $1 share code copied!", "ja": "プリセット$1共有コードをコピーしました！", "zh": "已复制预设$1分享代码！"} },
    { re: /^프리셋 (\d+) 불러오기 완료 · (\d+)개 무기 스킨$/, tr: [], out: {"en": "Preset $1 loaded · $2 weapon skins", "ja": "プリセット$1読み込み完了 · $2武器スキン", "zh": "已导入预设$1 · $2件武器皮肤"} },
    { re: /^프리셋 (\d+)이 비어 있습니다 · 먼저 💾 저장하세요$/, tr: [], out: {"en": "Preset $1 is empty · save it first with 💾", "ja": "プリセット$1は空です · 先に 💾 で保存してください", "zh": "预设$1为空 · 请先用 💾 保存"} },
    { re: /^(\d+)종 · 합계 (\d+)% · 종당 ([\d.]+)%$/, tr: [], out: {"en": "$1 types · $2% total · $3% each", "ja": "$1種 · 合計$2% · 各$3%", "zh": "$1种 · 合计$2% · 单个$3%"} },
    { re: /^\((\d+)명\)$/, tr: [], out: {"en": "($1 people)", "ja": "($1人)", "zh": "($1人)"} },
    { re: /^프리셋 (\d+) 적용 · (\d+)개 무기 스킨 변경$/, tr: [], out: {"en": "Preset $1 applied · $2 weapon skins changed", "ja": "プリセット$1適用 · $2武器スキン変更", "zh": "已应用预设$1 · $2件武器皮肤已更改"} },
    { re: /^프리셋 (\d+) 저장 완료 · (\d+)개 무기 스킨$/, tr: [], out: {"en": "Preset $1 saved · $2 weapon skins", "ja": "プリセット$1保存完了 · $2武器スキン", "zh": "已保存预设$1 · $2件武器皮肤"} },
    { re: /^전체 무기 (\d+)개에 (.+) 스킨 일괄 적용!$/, tr: [2], out: {"en": "$2 skin applied to all $1 weapons!", "ja": "全$1武器に$2スキンを一括適用！", "zh": "已对全部$1件武器批量应用$2皮肤！"} },
    { re: /^프리셋 (\d+)이 비어 있습니다 · 💾 저장으로 현재 구성을 저장하세요$/, tr: [], out: {"en": "Preset $1 is empty · save your current setup with 💾", "ja": "プリセット$1は空です · 💾 で現在の構成を保存してください", "zh": "预设$1为空 · 用 💾 保存当前配置"} },
    { re: /^🏅 업적 해금! (\S+) (.+?) · \+(\d+) 🔑$/, tr: [2], out: {"en": "🏅 Achievement unlocked! $1 $2 · +$3 🔑", "ja": "🏅 実績解除! $1 $2 · +$3 🔑", "zh": "🏅 成就解锁! $1 $2 · +$3 🔑"} },
    { re: /^🔥 (\d+)일째 출석! \+(\d+) 🔑$/, tr: [], out: {"en": "🔥 Day $1 login! +$2 🔑", "ja": "🔥 $1日目ログイン! +$2 🔑", "zh": "🔥 连续签到$1天! +$2 🔑"} },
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
        { re: /^💾 코디 (\d) 저장 완료!$/, tr: [], out: {"en": "💾 Look $1 saved!", "ja": "💾 コーデ$1 保存完了!", "zh": "💾 搭配$1 已保存!"} },
        { re: /^📂 코디 (\d) 불러오기 완료!$/, tr: [], out: {"en": "📂 Look $1 loaded!", "ja": "📂 コーデ$1 読込完了!", "zh": "📂 搭配$1 已读取!"} },
        { re: /^코디 (\d)은 아직 비어 있어요$/, tr: [], out: {"en": "Look $1 slot is empty", "ja": "コーデ$1はまだ空です", "zh": "搭配$1还是空的"} },
        { re: /^코디 (\d)을 읽을 수 없어요$/, tr: [], out: {"en": "Could not read Look $1", "ja": "コーデ$1を読み込めません", "zh": "无法读取搭配$1"} },
    { re: /^보유 열쇠 (\d+)개$/, tr: [], out: {"en": "Keys held: $1", "ja": "所持キー $1個", "zh": "持有钥匙 $1把"} },
    { re: new RegExp("^최근 7일 \+(\d+)$"), tr: [], out: {"en": "$1 joined in 7 days", "ja": "7日以内 +$1", "zh": "7天内 +$1"} },
    { re: new RegExp("^24시간 활성 (\d+)$"), tr: [], out: {"en": "$1 active in 24h", "ja": "24時間アクティブ $1", "zh": "24小时内活跃 $1"} },
    { re: new RegExp("^로비 (\d+) · 대전 (\d+)$"), tr: [], out: {"en": "Lobby $1 · Battle $2", "ja": "ロビー $1・対戦 $2", "zh": "大厅 $1 · 对战 $2"} },
    { re: new RegExp("^영구 (\d+)$"), tr: [], out: {"en": "Permanent $1", "ja": "永久 $1", "zh": "永久 $1"} },
    { re: new RegExp("^경고 누적 (\d+)명$"), tr: [], out: {"en": "$1 warned", "ja": "警告累計 $1人", "zh": "警告累计 $1人"} },
    { re: new RegExp("^누적 (\d+)회$"), tr: [], out: {"en": "Total $1", "ja": "累計 $1回", "zh": "累计 $1次"} },
    { re: new RegExp("^ID ([0-9a-f-]{8,36})$"), tr: [], out: {"en": "ID $1", "ja": "ID $1", "zh": "ID $1"} },
    { re: new RegExp("^가입 (.+) · 최근활동 (.+)$"), tr: [], out: {"en": "Joined $1 · Active $2", "ja": "登録 $1・最近の活動 $2", "zh": "加入 $1 · 最近活跃 $2"} },
    { re: new RegExp("^해제 (.+)$"), tr: [], out: {"en": "until $1", "ja": "解除 $1", "zh": "解除 $1"} },
    { re: new RegExp("^(\d+)건$"), tr: [], out: {"en": "$1 entries", "ja": "$1件", "zh": "$1条"} },
    { re: new RegExp("^(\\d+)명 기준 · 온라인 (\\d+) · 7일 활동 (\\d+)명$"), tr: [], out: {"en": "$1 players · online $2 · active 7d $3", "ja": "$1人基準 · オンライン $2 · 7日活動 $3人", "zh": "$1人基准 · 在线 $2 · 7日活跃 $3人"} },
    { re: new RegExp("^⏰ 기간 차단이 (.+) 에 만료되었습니다 — 아직 차단 플래그가 남아 있으니 지금 해제를 권장합니다$"), tr: [], out: {"en": "⏰ Timed ban expired at $1 — the ban flag is still set; unban recommended", "ja": "⏰ 期限付き禁止が $1 に期限切れ — 禁止フラグが残っています。解除を推奨", "zh": "⏰ 限时封禁已于 $1 到期 — 封禁标记仍存在，建议解封"} },
    { re: new RegExp("^⏰ 기간 차단이 (.+) 에 만료되었습니다 — 아직 차단 플래그가 남아 있으니 지금 해제를 권장합니다 · 사유: (.+)$"), tr: [], out: {"en": "⏰ Timed ban expired at $1 — the ban flag is still set; unban recommended · Reason: $2", "ja": "⏰ 期限付き禁止が $1 に期限切れ — 禁止フラグが残っています。解除を推奨 · 理由: $2", "zh": "⏰ 限时封禁已于 $1 到期 · 封禁标记仍存在，建议解封 · 原因: $2"} },
    { re: /^누적 방문 ([\d,]+)회$/, tr: [], out: {"en": "Total visits $1", "ja": "累計訪問 $1回", "zh": "累计访问 $1次"} },
    { re: /^오늘 ([\d,]+)회$/, tr: [], out: {"en": "$1 today", "ja": "今日 $1回", "zh": "今天 $1次"} },
    { re: /^오늘 (\d{4}-\d{2}-\d{2})$/, tr: [], out: {"en": "Today $1", "ja": "今日 $1", "zh": "今天 $1"} },
    /* v24.0 — preset names · pattern crate duplicate · visitor meta */
    { re: /^P(\d+) 이름 \(최대 12자\)$/, tr: [], out: {"en": "P$1 name (max 12 chars)", "ja": "P$1 名前（最大12文字）", "zh": "P$1 名称（最多12字）"} },
    { re: /^프리셋 (\d+) 이름 저장 · (.+)$/, tr: [2], out: {"en": "Preset $1 name saved · $2", "ja": "プリセット$1名保存 · $2", "zh": "已保存预设$1名称 · $2"} },
    { re: /^프리셋 (\d+) 이름 지움$/, tr: [], out: {"en": "Preset $1 name cleared", "ja": "プリセット$1名を消去", "zh": "已清除预设$1名称"} },
    { re: /^(\d+)명 집계$/, tr: [], out: {"en": "$1 tracked", "ja": "$1人集計", "zh": "$1人统计"} },
    { re: /^모바일 (\d+)% · PC (\d+)%$/, tr: [], out: {"en": "Mobile $1% · PC $2%", "ja": "モバイル $1% · PC $2%", "zh": "手机 $1% · PC $2%"} },
    { re: /^(\d+)월$/, tr: [], out: {"en": "$1", "ja": "$1月", "zh": "$1月"} },
    /* v27.0 — preset QR modal · crate pity & skin ranking */
    { re: /^프리셋 (\d+) · (.+) · (\d+)개 무기 스킨$/, tr: [2], out: {"en": "Preset $1 · $2 · $3 weapon skins", "ja": "プリセット$1 · $2 · $3武器スキン", "zh": "预设$1 · $2 · $3件武器皮肤"} },
    { re: /^×(\d+)$/, tr: [], out: {"en": "×$1", "ja": "×$1", "zh": "×$1"} },
    { re: /^QR v(\d+)$/, tr: [], out: {"en": "QR v$1", "ja": "QR v$1", "zh": "QR v$1"} },
    { re: /^(\d+)×(\d+) · EC (M|L)$/, tr: [], out: {"en": "$1×$2 · EC $3", "ja": "$1×$2 · EC $3", "zh": "$1×$2 · EC $3"} },
    /* v28.0 — QR PNG save · 7-day trend · legendary gap */
    { re: /^프리셋 (\d+) 이미지 저장 완료!$/, tr: [], out: {"en": "Preset $1 image saved!", "ja": "プリセット$1の画像を保存しました！", "zh": "已保存预设$1图片！"} },
    { re: /^7일 합계 (\d+)회 · 오늘 (\d+)회$/, tr: [], out: {"en": "$1 draws in 7 days · $2 today", "ja": "7日合計$1回 · 今日$2回", "zh": "7天合计$1次 · 今天$2次"} },
    { re: /^(\d+(?:\.\d+)?)회$/, tr: [], out: {"en": "$1 draws", "ja": "$1回", "zh": "$1次"} },
    /* v29.0 — settings backup code · 30-day trend · legendary gap histogram */
    { re: /^설정 불러오기 완료 · (\d+)개 항목 적용$/, tr: [], out: {"en": "Settings loaded · $1 items applied", "ja": "設定を読み込みました · $1項目を適用", "zh": "已读取设置 · 应用$1项"} },
    { re: /^(\d+)일 합계 (\d+)회 · 오늘 (\d+)회$/, tr: [], out: {"en": "$1-day total $2 draws · $3 today", "ja": "$1日合計$2回 · 今日$3回", "zh": "$1天合计$2次 · 今天$3次"} },
    { re: /^구간별 횟수 · 최근 (\d+)회 기준$/, tr: [], out: {"en": "Counts per range · last $1", "ja": "区間別回数 · 直近$1回基準", "zh": "各区间次数 · 最近$1次"} },
    /* v30.0 — weekday distribution summary · average gap · settings-backup QR code length */
    { re: /^총 (\d+)회 · 최다 (월요일|화요일|수요일|목요일|금요일|토요일|일요일) (\d+)회$/, tr: [2], out: {"en": "Total $1 draws · Busiest $2 ($3)", "ja": "合計$1回 · 最多$2 $3回", "zh": "共$1次 · 最多$2 $3次"} },
    { re: /^평균 ([\d.]+)회$/, tr: [], out: {"en": "Avg $1 draws", "ja": "平均$1回", "zh": "平均$1次"} },
    { re: /^(\d+)자$/, tr: [], out: {"en": "$1 chars", "ja": "$1文字", "zh": "$1字"} },
    /* v31.0 — effect quality toast · settings backup link modal · skin-preset chip summary · 12-month crate total */
    { re: /^이펙트 품질 · (.+) 적용$/, tr: [1], out: {"en": "Effect quality · $1 applied", "ja": "エフェクト品質 · $1 適用", "zh": "特效品质 · 已应用$1"} },
    { re: /^설정 (\d+)개 항목 · (프리셋 포함됨|프리셋 없음)$/, tr: [2], out: {"en": "Settings $1 items · $2", "ja": "設定$1項目 · $2", "zh": "设置$1项 · $2"} },
    { re: /^스킨 프리셋 · (\d+)개 슬롯 · (\d+)개 무기 스킨$/, tr: [], out: {"en": "Skin presets · $1 slots · $2 weapon skins", "ja": "スキンプリセット · $1枠 · $2武器スキン", "zh": "皮肤预设 · $1个槽 · $2件武器皮肤"} },
    { re: /^12개월 합계 (\d+)회 · 이번 달 (\d+)회$/, tr: [], out: {"en": "12-month total $1 draws · this month $2", "ja": "12ヶ月合計$1回 · 今月$2回", "zh": "12个月合计$1次 · 本月$2次"} },
    /* v32.0 — custom effect preset chips/toasts · legendary month badge · ring colour */
    { re: /^C(\d+) 비어 있음 · 💾 저장으로 현재 이펙트 저장$/, tr: [], out: {"en": "C$1 is empty · save the current effect setup with 💾", "ja": "C$1は空です · 💾 で現在のエフェクトを保存", "zh": "C$1为空 · 用 💾 保存当前特效"} },
    { re: /^커스텀 프리셋 C(\d+) 적용 · (\d+)개 이펙트 설정$/, tr: [], out: {"en": "Custom preset C$1 applied · $2 effect settings", "ja": "カスタムプリセットC$1適用 · $2件のエフェクト設定", "zh": "已应用自定义预设C$1 · $2项特效设置"} },
    { re: /^커스텀 프리셋 C(\d+) 저장 완료 · (\d+)개 이펙트 설정$/, tr: [], out: {"en": "Custom preset C$1 saved · $2 effect settings", "ja": "カスタムプリセットC$1保存完了 · $2件のエフェクト設定", "zh": "已保存自定义预设C$1 · $2项特效设置"} },
    { re: /^C(\d+) · 저장된 이펙트 복원$/, tr: [], out: {"en": "C$1 · restore saved effects", "ja": "C$1 · 保存済みエフェクトを復元", "zh": "C$1 · 恢复已保存特效"} },
    { re: /^C(\d+) · 비어 있음$/, tr: [], out: {"en": "C$1 · empty", "ja": "C$1 · 空", "zh": "C$1 · 空"} },
    { re: /^전설 (\d+)회$/, tr: [], out: {"en": "Legendary ×$1", "ja": "レジェンド $1回", "zh": "传说 $1次"} },
    { re: /^12개월 전설 (\d+)회$/, tr: [], out: {"en": "12M legendary $1", "ja": "12ヶ月レジェンド$1回", "zh": "12个月传说$1次"} },
    /* v33.0 — heatmap busiest badge · preset delete/name chips · ring style */
    { re: /^가장 활발한 시간대 · (월요일|화요일|수요일|목요일|금요일|토요일|일요일) (\d+~\d+시) · (\d+)회$/, tr: [1, 2], out: {"en": "Busiest time · $1 $2 · $3 draws", "ja": "最も活発な時間帯 · $1 $2 · $3回", "zh": "最活跃时段 · $1 $2 · $3次"} },
    { re: /^C(\d+) 프리셋 삭제 완료$/, tr: [], out: {"en": "C$1 preset deleted", "ja": "C$1プリセットを削除しました", "zh": "已删除C$1预设"} },
    { re: /^(.+) 프리셋 지우기$/, tr: [], out: {"en": "Delete $1 preset", "ja": "$1プリセットを削除", "zh": "删除$1预设"} },
    { re: /^(.+) · 저장된 이펙트 복원$/, tr: [], out: {"en": "$1 · restore saved effects", "ja": "$1 · 保存済みエフェクトを復元", "zh": "$1 · 恢复已保存特效"} },
    { re: /^(.+) · 비어 있음$/, tr: [], out: {"en": "$1 · empty", "ja": "$1 · 空", "zh": "$1 · 空"} },
    /* v34.0 — heatmap cell detail (weekday · band · count · vs all-slot average) */
    { re: /^(.+) (\d+~\d+시) · (\d+)회 · 전체 시간대 평균 대비 ×([\d.]+)배$/, tr: [1, 2], out: {"en": "$1 $2 · $3 draws · ×$4 the all-slot average", "ja": "$1 $2 · $3回 · 全時間帯平均の×$4倍", "zh": "$1 $2 · $3次 · 全时段平均的×$4倍"} },
    { re: /^(.+) (\d+~\d+시) · (\d+)회 · 전체 시간대 평균 대비 ([+-]\d+)%$/, tr: [1, 2], out: {"en": "$1 $2 · $3 draws · $4% vs the all-slot average", "ja": "$1 $2 · $3回 · 全時間帯平均比 $4%", "zh": "$1 $2 · $3次 · 与全时段平均相比 $4%"} },
    { re: /^(.+) (\d+~\d+시) · (\d+)회 · 기록 없음$/, tr: [1, 2], out: {"en": "$1 $2 · $3 draws · no records", "ja": "$1 $2 · $3回 · 記録なし", "zh": "$1 $2 · $3次 · 无记录"} }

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
