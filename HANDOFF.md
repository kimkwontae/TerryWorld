# 태리월드 — 최종 구현 인수인계서

> 기준 시점: 2026-12-19
> 저장소: `https://github.com/kimkwontae/TerryWorld.git`  
> 현재 브랜치/커밋: `main` (최신 커밋은 `git log` 참고)
> 작업 경로: `/data/data/com.termux/files/home/terri-amusement` (Termux, Android)  
> 재검증 경로: `/public/TerryWorld` (Acode Terminal, Alpine 3.21)

만 3세 어린이를 위한 **오프라인 미니게임 모음**입니다. Phaser 3 + TypeScript + Vite로
구현했고 Capacitor로 Android APK를 만듭니다. 이 문서는 다음 담당 에이전트가 바로
이어받을 수 있도록 현재 구현, 실행 방법, 에셋 파이프라인, 검증 상태, 주의사항을
정리한 것입니다.

---

## 1. 한눈에 보기

- 미니게임 12개: 동물농장, 범버카(3D), 기차여행, 아쿠아리움, 인형뽑기,
  요리교실, 블럭 쌓기, 그림그리기, 연주회, 상상공장, 부수기 대왕, 동물병원
- 공통: 놀이동산 허브, 설정, 일시정지, 결과, 스티커 보상, 저장
- 비주얼: 파스텔 3D 토이 + 아이소메트릭, 벡터 하늘 장식, 둥근 UI
- 에셋: OpenRouter 이미지 생성 → 로컬 후처리/검수 → `promote.py`로 반영
- 현재 상태 (2026-12-14 재검증):
  - `npm run typecheck` 통과 (TypeScript 5.9.3, strict)
  - `npm run build` 통과 — `index-*.js` 1,666.30 kB / gzip 391.19 kB
  - OpenRouter 파이프라인 `selftest.py` 통과 (`requests`/`pillow`/`numpy`/**`scipy`** 필요)
  - `npx cap sync android` 통과 (Java 불필요)
  - Vite 개발 서버 기동 확인 (HTTP 200)
  - GitHub Actions Android Debug APK 성공 (최신 run은 저장소 Actions 탭 참고)
  - 실제 Android 기기의 손가락 터치/오디오/FPS는 아직 미검증

---

## 2. 실행/빌드

이 Termux 환경에는 `/usr/bin/env`가 없어서 `npm run` 스크립트가 Node 경로를 직접
지정합니다. 아래 명령을 그대로 사용하세요.

```bash
npm install
npm run typecheck
npm run build
npm run dev -- --host 0.0.0.0
```

### APK

로컬 Termux에는 Java/Android SDK가 없어서 `./gradlew`를 직접 실행할 수 없습니다.
`npx cap sync android`까지는 가능하고, APK는 GitHub Actions가 빌드합니다.

```bash
npm run build
node ./node_modules/@capacitor/cli/bin/capacitor sync android
git push origin main
gh run list --limit 1
gh run watch <run-id> --exit-status
```

- 워크플로: `.github/workflows/android-debug.yml`
- 산출물: `terri-amusement-debug-apk` artifact (`app-debug.apk`)
- `versionCode` = GitHub run number, `versionName` = `1.0.<run-number>`
  (`android/app/build.gradle`이 `VERSION_CODE`/`VERSION_NAME` 환경변수를 읽음)
- 고정 디버그 서명 키를 사용합니다. Play Store 업로드용 키가 아닙니다.

---

## 3. 프로젝트 구조

```text
src/
├─ main.ts
├─ data/games.ts                 # 10개 게임 정의(제목/설명/아이콘/색)
├─ game/
│  ├─ GameRegistry.ts
│  ├─ assets.ts                  # Phaser 에셋 key/path 목록
│  ├─ createGameConfig.ts        # Scene 등록
│  ├─ events.ts                  # SCENE_KEYS, GAME_EVENTS
│  ├─ viewport.ts                # 1280×720 안전 영역 + 여백 확장
│  ├─ backdrop.ts                # 카메라 배경
│  └─ spriteSheets.ts            # 동물/물고기 4프레임 시트 생성
├─ scenes/
│  ├─ BootScene.ts
│  ├─ PreloadScene.ts
│  ├─ OpeningScene.ts            # 가족 인사 + 태리월드 입장
│  ├─ ParkScene.ts               # 허브
│  ├─ PauseScene.ts
│  ├─ ResultScene.ts
│  ├─ SettingsScene.ts
│  └─ CreditsScene.ts
├─ three/                        # Three.js 3D 레이어
│  ├─ config.ts                  # 3D feature flag (?3d=0/1)
│  ├─ ThreeRendererManager.ts    # 단일 투명 Three canvas
│  ├─ ThreeSceneBase.ts          # Phaser Scene 수명주기 연결
│  ├─ ThreeAssetManager.ts       # GLB 로더/캐시
│  └─ bumper/
│     ├─ bumperPhysics.ts        # 가속/조향/원형 경기장 물리
│     └─ BumperArena3D.ts        # 3D 경기장·카트·추적 카메라
├─ games/
│  ├─ BaseGameScene.ts           # 공통 HUD/홈/일시정지/앱 숨김 처리
│  ├─ bumper-cars-3d/
│  │  └─ BumperCars3DScene.ts    # 범버카(3D) Phaser Scene
│  ├─ cooking/
│  │  └─ entities/MomChef.ts     # 요리사 엄마(모자·앞치마)
│  ├─ animal-farm/
│  │  ├─ AnimalFarmScene.ts
│  │  └─ data/animals.ts         # 동물 8 + 먹이 8
││  ├─ train-travel/
│  │  ├─ TrainTravelScene.ts
│  │  ├─ trainLayout.ts          # 창 좌표(자동 생성)
│  │  ├─ data/stages.ts          # 5개 스테이지
│  │  └─ entities/Person.ts
│  ├─ aquarium/
│  │  └─ AquariumScene.ts
│  └─ claw-machine/
│     └─ ClawMachineScene.ts
├─ systems/
│  ├─ AudioManager.ts
│  ├─ WebAudioBus.ts            # 첫 터치에서 잠금 해제하는 공용 Web Audio
│  ├─ FullscreenManager.ts
│  ├─ InputRecovery.ts
│  ├─ KioskMode.ts
│  ├─ Voice.ts                  # Android 네이티브 TTS + Web Speech 폴백
│  ├─ NavigationGuard.ts
│  ├─ RewardManager.ts
│  └─ SaveManager.ts
└─ ui/
   ├─ Button.ts
   ├─ HomeButton.ts
   ├─ Hud.ts
   ├─ PausePanel.ts
   ├─ SettingsPanel.ts
   ├─ isometric.ts
   ├─ sky.ts                    # 벡터 태양/구름/풍선
   └─ toyPanel.ts
```

에셋:

```text
public/assets/
├─ fluent/                       # 게임에서 실제 사용하는 512px 스프라이트
├─ cars/                         # 범퍼카 PNG 5색 + SVG 원본
├─ kenney/                       # 수조 장식, 승객 스프라이트
├─ audio/                        # CC0 음악/효과음
└─ generated-openrouter/         # 생성/검수용 (gitignore)
tools/assetgen/
├─ openrouter/                   # OpenRouter 파이프라인
├─ promote.py                    # 검수된 에셋 승격 + 백업
├─ recolor.py                    # 차량/객차 색 파생
├─ train_windows.py              # 객차 창 뚫기 + trainLayout.ts 생성
└─ map.json                      # 특수 승격 경로
```

---

## 4. 게임별 구현

| 게임 | Scene key | 조작 | 승리/종료 | 주요 에셋 |
| --- | --- | --- | --- | --- |
| 동물농장 | `AnimalFarmScene` | 먹이를 동물에게 드래그 | 8마리 모두 알맞은 먹이를 먹이면 완료 | `animal-*`, `food-*`, `bg-*` |
| 범버카 | `BumperCars3DScene` | 화면 터치로 가속, 가로 위치로 비례 조향 | 자유 놀이(최고 속도 제한) | Kenney Car Kit GLB 5종, `cone.glb` |
| 기차여행 | `TrainTravelScene` | 지나가는 사람을 객차로 드래그 | 12명 모두 태우면 완료 | `train-locomotive`, `train-car-*` |
| 아쿠아리움 | `AquariumScene` | 새우 먹이를 물고기에게 드래그 | 한 물고기가 `WIN_SIZE(3.0)`까지 성장 | `fish-*`, `food-shrimp` |
| 인형뽑기 | `ClawMachineScene` | 그림에 맞는 단어 버튼 선택 | 4개 카테고리(과일/동물/탈것/사람) 완료 | `food-*`, `animal-*`, `vehicle-*`, `person-*`, `teddy-bear` |
| 요리교실 | `CookingScene` | 재료를 냄비에 드래그 후 불 켜기 | 10개 레시피 성공 | `food-*`, `icon-cooking` |
| 블럭 쌓기 | `BlockStackScene` | 블럭을 드래그해 낙하 | 5단계 목표를 차례로 달성 | `icon-blocks`, `animal-rabbit`, `star` |
| 그림그리기 | `DrawingScene` | 손가락/마우스로 드로잉 | `완성!` 버튼 | `icon-drawing` |
| 연주회 | `MusicScene` | 건반/북/탬버린 탭 | 동요 3곡 완성 → 결과/스티커 | `icon-music`, `animal-*` |
| 상상공장 | `ImaginationFactoryScene` | 큰 빨간 버튼 탭 + 이벤트 소품 탭 | 8가지 상상 발견 → 스티커 패널/계속 놀기 | `icon-factory`, `animal-*`, `food-*`, `fish-*` |
| 부수기 대왕 | `SmashKingScene` | 큰 빨간 버튼 탭 또는 스와이프, 파편 탭 | 탑 6종 부수기 → 스티커 패널/계속 놀기 | `icon-smash`, `animal-*`, Matter.js |
| 동물병원 | `AnimalHospitalScene` | 도구 탭-탭 또는 드래그 | 동물 6마리 치료 → 스티커 패널/계속 놀기 | `icon-hospital`, `animal-*` |

### 4.0 오프닝

- 앱을 실행하면 집안 거실 배경의 `OpeningScene`에서 태리(왼쪽)·엄마(오른쪽)·아빠(가운데 뒤)가 등장
- 태리: "엄마, 오늘은 어디가?" → 엄마: "오늘은 태리월드 가자!"
- 대사는 이름표 없는 말풍선으로만 표시(인트로 음성 없음). 말할 때
  해당 캐릭터만 기준 크기의 1.035배로 살짝 커졌다가 원래 크기로 돌아옴
- 화면이 흰색으로 환해진 뒤 `ParkScene`이 열리고 게임 카드 12개가 4열×3행으로 나타남
- 우측 상단 `건너뛰기`로 바로 허브에 갈 수 있음
- 가족 캐릭터: `public/assets/characters/{terri,mom,dad,mom-chef}.png`
  (`tools/assetgen/characters.py`가 3D 토이 베이스에서 파생)
- 태리는 직선 앞머리 + 양갈래 포니테일 + 산호색 우주복 + 곰/분홍꽃
  가슴 프린트 + 볼터치로 3세 아이처럼 구성 (Fluent Girl 3D 머리 +
  person-baby 몸통, 참고 사진의 특징만 반영하고 사진 파일은 저장하지 않음)

### 4.1 동물농장

- 동물 8: 소, 돼지, 양, 닭, 토끼, 오리, 염소, 말
- 먹이 8: 풀, 당근, 사과, 옥수수, 물고기, 건초, 바나나, 빵
- 동물마다 선호 먹이가 있고, 틀린 먹이는 거절 반응만 하고 벌점은 없음
- 하단 먹이 트레이에서 드래그, 동물 위에 놓으면 먹기 반응
- 8마리 모두 먹이면 `completeGame('animal-farm')` → 결과/스티커

### 4.2 범버카

- 기존 2D 범퍼카는 제거하고, `BumperCars3DScene`을 허브의 `범버카` 카드로 사용
- Three.js 투명 캔버스를 Phaser UI 레이어 뒤에 배치
- WebGL 미지원/로드 실패 시 안내 문구를 1.5초 보여 주고 허브로 복귀
- 원형 경기장 안에 플레이어 카트 1대 + AI 카트 4대
- 주인공은 **양갈래 머리 여자아이**(분홍 셔츠, 분홍 머리끈)
- 화면을 누르는 동안 가속(최고 `MAX_SPEED=6.5`), 놓으면 감속
- **손가락 시작점 기준 상대 조향**: 누른 지점이 핸들 중립이며, 좌우로
  약 86px 움직이면 최대 조향(8px 데드존). 손을 떼면 중립으로 복귀
- 속도/회전 튜닝: 가속 3.2, 감속 4.0, 최대 회전 1.7rad/s, 조향 보간
- 카메라 거리 6.3/높이 3.5, 회전 추적 완화, 속도에 따른 FOV 52→56
- 주인공 카트는 조향 시 차체가 기울고, 피격 시 AI 카트가 0.8초 동안
  빙글빙글 돈다
- 카트끼리/벽과 충돌하면 별 이펙트, 카메라 흔들림, 효과음과 함께
  바깥쪽으로 반동(`knockX/knockZ`)이 적용되어 팅겨남(차량 충돌 판정
  반지름 0.9, 벽 충돌 시 속도 55% 유지)
- **별 8개 모으기**: 반지름 13 경기장에 흩어진 작은 별(표시 배율 1.15,
  보너스 별 0.9)을 가까이 지나가면 획득(판정 거리 1.05). AI 카트와
  부딪히면 보너스 별이 충돌 지점에서 1.8m 떨어져 생기므로 직접 가서
  먹어야 함. 8개를 모두 모으면 결과 화면 → `범버카 달인` 스티커 지급
- HUD: 상단 별 카운터와 튜토리얼 문구(첫 터치 후 사라짐), 하단 핸들
  게이지·속도 바 (하단 좌/우 텍스트 표시는 제거)
- 내장 헬멧 운전자 노드를 제거하고, 런타임에 머리카락·얼굴·셔츠·팔·핸들이
  있는 앉은 캐릭터를 카트 안에 생성
- 운전자 5명은 피부색, 머리색, 머리 스타일(양갈래/뾰족/곱슬/번/아프로),
  셔츠색, 안경/주근깨/웃는 입 모양이 각각 달라 서로 구분됨
- 경기장 주변: 하늘 그라데이션, 구름, 풍선, 소나무·둥근 나무, 덤불,
  꽃밭(인스턴싱), 크림색 산책로, 8개 가로등과 삼각 깃발 장식(인스턴싱)
- 3D 에셋: Kenney Car Kit CC0 (`public/assets/3d/bumper-cars/`)

### 4.3 기차여행

- 기관차 1 + 객차 4 (노랑/분홍/초록/파랑), 객차 사이를 살짝 띄움
- 객차마다 큰 창 3개(약 40×48px), 승객 12명
- 화면 아래를 지나가는 사람을 원하는 객차 위로 드래그하면 그 칸에 탑승
- 창문에 앉은 사람을 기차 밖으로 드래그하면 내려서 다시 걷기 시작
- 창문 위에서 놓으면 다시 앉고, 톡 누르는 것도 하차로 인정
- 탑승/하차 때 현재 인원을 큰 숫자와 `하나`~`열둘` 음성으로 표시
- 5개 스테이지: 초록 숲, 작은 마을, 사막, 눈밭, 종점
  (각 10초, 종점 8초)
- 12명 모두 태우면 완료
- `trainLayout.ts`의 창 좌표는 `tools/assetgen/train_side_art.py`가 생성하며 직접 수정 금지

### 4.4 아쿠아리움

- 물고기 5: blue, tropical, blowfish, shark, dolphin
- 먹이(새우)를 물고기 위에 놓으면 먹고 성장
- 성장 단계는 `GROW_STEP(0.33)`, 한 물고기가 `3.0`이 되면 완료 연출
- 먹이를 3초 동안 주지 않으면 3초마다 한 단계씩 작아지며, 각 물고기의
  초기 크기 이하로는 작아지지 않음. 먹이를 먹으면 3초 타이머가 초기화됨
- 수조 프레임/모래/해초/돌은 Phaser Graphics + Kenney Fish Pack(CC0)

### 4.5 인형뽑기

- 4개 카테고리 × 10개 상품 = 40개
- 화면 상단에 목표 그림, 하단에 단어 버튼 3개(정답 1 + 오답 2)
- 정답을 고르면 집게가 내려가 상품을 집어 올림
- 카테고리 10개를 모두 맞히면 다음 카테고리, 4개를 모두 끝내면 완료
- 텍스처는 `public/assets/fluent/`의 512px 스프라이트 사용
- 파인애플은 몸통 1.38배·잎 0.80배로 재합성하고 -32° 대각선으로 배치해
  다른 과일과 비슷한 크기로 보이게 보정

### 4.6 요리교실

- 그림 레시피 10종(수프·샐러드·샌드위치·피자·토스트·꼬치·구이·조림·주스 등)
- 레시피 카드를 760×132로 키우고 재료 아이콘/완성 그림을 크게 표시
- 재료 트레이에서 냄비로 드래그하거나 톡 눌러 넣기, `🔥 불 켜기`로 조리
- 톡 누르기는 손가락이 48px 정도 흔들려도 인정해 3세 터치 실수를 줄임
- 요리사는 엄마 캐릭터(`MomChef`)로 교체. 성공: 음식/엄마 하트/스티커.
  실패: 귀여운 이상한 음식/엄마 시무룩/즉시 재시도
- 엄마 스커트는 원본의 투명 깨짐을 새 A라인 스커트로 복원
- 결과 패널의 `다시 해볼까?`/`다음 요리` 버튼은 패널 안쪽에 배치
- 10개 레시피를 모두 성공하면 `ResultScene` → `sticker-cooking`

### 4.7 블럭 쌓기

- Phaser 내장 Matter.js 사용 (Arcade 기본값 유지, 이 Scene만 Matter)
- 트레이에서 블럭을 직접 화면으로 드래그해 놓음
- 난이도 버튼 없이 5단계가 자동으로 이어지고, 단계마다 별의 높이와
  좌우 위치가 바뀜 (1단계 380px → 5단계 172px)
- 블럭 크기를 약 20% 줄여 한 번에 너무 빨리 쌓이지 않게 함
- 무너져도 게임 오버 없이 `다시`로 재시도
- 성공 시 `sticker-blocks`

### 4.8 그림그리기

- `CanvasTexture` 1040×450에 직접 드로잉
- 8색 팔레트, 고정 굵기 크레용, 지우개, 별/하트/물고기 스탬프(하단 노출)
- Undo 6단계, 지우기 확인 패널, `완성!` → 결과/스티커
- 색칠 템플릿/갤러리는 후속 확장

### 4.9 연주회

- Web Audio 신디사이저: 도레미파솔라시도 8건반(건반 라벨 표시) + 드럼/탬버린
- 건반은 3배음, 드럼은 저음 몸통+중음 스냅+노이즈 클릭, 탬버린은
  하이패스 몸통+고음 심머로 분리하고 마스터 컴프레서로 소리를 정돈
- 앱 공용 `WebAudioBus`를 첫 터치에서 잠금 해제해 Android WebView에서도
  악기 소리가 나도록 함. 배경음악은 연주회 진입 시 끄고, 허브에서 복원
- 동물 친구 3종이 연주에 반응. 연주할 때마다 짧게 커졌다 제자리로 돌아오며,
  연타해도 원래 크기를 유지
- 동요 3곡 가이드 연주: `반짝반짝 작은별`, `동물 행진곡`(북 포함),
  `무지개 노래`(탬버린 포함). 상단 노트 칩 줄과 현재 건반 테두리/화살표,
  낮은 볼륨의 가이드 음으로 다음 음을 안내하고 틀려도 진행을 초기화하지 않음
- 곡 완료 시 축하 패널의 `다음 곡` 버튼, 3곡 완성 시 결과 화면과
  `sticker-music` 지급. 우측 `다른 노래` 선택 패널과 `자유 연주` 전환 유지


### 4.10 상상공장

- 10번째 허브 카드(제목 `상상공장`, 설명 `빨간 버튼을 눌러요`, `icon-factory`).
  허브 카드와 스티커가 10개가 되어도 4열 컴팩트 배치/4열 스티커 그리드로
  표시된다. 기존 `연주회`는 그대로 유지
- 화면 구성: 공장 파이프/기어가 있는 파스텔 무대, 상단 전구 8개,
  양옆에 테리와 곰인형 구경꾼, 하단 중앙에 큰 빨간 버튼(`눌러요!`)
- 버튼을 누르면 버튼이 눌리며 증기·별이 튀고 8가지 이벤트 중 하나가
  시작된다. 이벤트 중 버튼을 다시 누르면 다음 이벤트로 넘어가지 않고
  버튼이 튀며 작은 별만 뿌려 입력이 끊기지 않는다
- 이벤트 8종:
  1. `🎈 풍선 대폭발` — 파이프에서 풍선 34개가 쏟아져 흩날리며 터치하면 터짐
  2. `🎂 케이크 착지!` — 거대한 케이크가 곰 머리에 착지, 생크림·체리 파티클
  3. `🚀 소 로켓 발사!` — 소가 탄 로켓이 흔들리다 발사되어 오른쪽 위로
     날아가고, 소가 낙하산을 타고 쿠션에 착지
  4. `🛁 비눗방울 대홍수` — 거품·방울이 차오르고 오리·펭귄이 둥둥 떠서
     방울을 터뜨릴 수 있음
  5. `🐘 코끼리 대재채기!` — 깃털로 코를 간질이면 주변 물건을 빨아들였다가
     재채기와 함께 색종이·과일·인형이 쏟아짐
  6. `🐟 하늘에서 물고기 비` — 구름에서 물고기 13마리가 쏟아져 웅덩이에
     착지. 구름을 누르면 물고기를 더 떨어뜨리고, 물고기를 터치하면 터짐
  7. `🐑 양들 트램펄린 대점프!` — 양 3마리가 트램펄린에서 점점 높이 점프,
     구름에 쿵 부딪히면 구름이 흔들리며 터짐
  8. `🎩 토끼 대소동!` — 마술 모자에서 토끼들이 차례로 튀어나오고 거대
     토끼가 등장하며 모자가 기울어짐
- 상단 전구 8개: 처음 본 이벤트마다 하나씩 켜지며 도레미파솔라시도
  순서의 짧은 음이 재생된다. 처음 3회는 서로 다른 이벤트, 이후에는
  못 본 이벤트 65% / 이미 본 이벤트 35%, 직전 이벤트 연속 금지
- 전구 8개가 모두 켜지면 `completeGame('imagination-factory')`로
  `sticker-imagination-factory`(`상상 대장`)를 지급하고 `계속 놀기` /
  `집에 가기` 패널을 표시한다. 결과 화면으로 강제 이동하지 않음
- 이벤트 연출은 `factoryEvents.ts`, 벡터 아트는 `factoryArt.ts`,
  버튼·수명주기·보상은 `ImaginationFactoryScene.ts`로 분리. 모든
  타이머와 트윈 타깃을 추적해 다음 이벤트 시작·재진입·씬 종료 시 정리
- 사운드는 `AudioManager` 기존 효과음 + `WebAudioBus`에 추가한 합성
  효과음(`boing`, `squeak`, `splat`, `sneeze`, `rumble`, `moo`) 사용

### 4.11 부수기 대왕

- 11번째 허브 카드(제목 `부수기 대왕`, 설명 `탑을 와르르 무너뜨려요`,
  `icon-smash`). `docs/plans/smash-king.md` 계획 구현
- 장난감 방 무대 중앙에 아슬아슬하게 쌓인 탑과 하단 `와르르!` 큰 빨간
  버튼. 버튼 탭 또는 무대 스와이프로 부수기 시작
- Matter.js로 탑 조각을 생성해 static으로 고정해 두었다가 충격 순간
  dynamic으로 전환하고 충격점 기준 속도·회전을 적용한다. Matter는 생성 시
  static인 바디의 질량을 복원하지 못하므로 **동적으로 생성한 뒤
  `setStatic(true)`로 고정**하는 방식을 사용한다
- 탑 테마 6종(21/18/12/12/10/18개 조각, 최대 21개):
  `🧱 블록 탑`, `🍮 젤리 탑`, `🎂 케이크 탑`, `🦆 오리 탑`,
  `🐻 동물 탑`, `🥫 컵 탑`. 동물·오리는 기존 에셋을 CanvasTexture로
  축소해 사용하고 나머지는 벡터 텍스처로 생성
- 부수는 도구 5종: 거대 쇠공, 코끼리 발, 고양이 앞발, 공룡 꼬리,
  무지개 볼링공. 도구마다 등장·충격 연출과 속도/카메라 흔들림이 다름
- 무너지는 조각을 터치하면 `pop`과 함께 별가루가 터지며 조각이 사라짐.
  충돌 중에는 바닥/벽과 부딪힐 때 테마별 소리(`clatter`/`jelly`/`squeak`)를
  스로틀해 재생
- 상단 전구 6개: 처음 부순 탑 테마마다 켜지고 도레미파솔라 음계 재생.
  첫 3회는 서로 다른 탑, 이후 못 부순 탑 65% / 이미 부순 탑 35%,
  직전 테마·도구 연속 금지
- 6개를 모두 부수면 `completeGame('smash-king')`로 `와르르 대장`
  스티커를 지급하고 `계속 놀기`/`집에 가기` 패널을 띄운다. 결과 화면으로
  강제 이동하지 않으며 계속 놀기 시 새 탑을 바로 세운다
- 물리 월드·타이머·트윈 타깃을 추적해 다음 탑 생성과 씬 종료 시 정리.
  씬 종료 시 Matter 플러그인이 먼저 내려가 `this.matter.world`가 null이
  되므로 월드 참조를 캡처해 `collisionstart` 리스너를 해제한다 - 사운드는 `WebAudioBus` 합성 효과음 `smash`, `jelly`, `clatter`,
  `feather`, `roll` 추가 사용
- 파일: `SmashKingScene.ts`, `smashThemes.ts`, `smashArt.ts`

### 4.12 동물병원

- 12번째 허브 카드(제목 `동물병원`, 설명 `아픈 동물을 고쳐줘요`,
  `icon-hospital`). `docs/plans/animal-hospital.md` 계획 구현
- 민트색 진료실 배경(진료대·커튼·약품 선반·분홍 커튼 출입구), 상단
  반창고 진행 칸 6개, 하단 의사 도구 트레이 6칸
- 의사 도구 6종(벡터 아이콘): 청진기, 반창고, 얼음주머니, 빗, 칫솔, 깃털.
  도구를 탭한 뒤 동물을 탭하거나, 도구를 손가락으로 끌어 동물 위에
  놓으면 적용된다(고스트 아이콘·선택 테두리·환자 대상 링 표시)
- 환자 6종과 2단계 치료(모두 기존 동물 에셋 사용):
  - 코끼리: 깃털(간지럼 재채기) → 청진기
  - 곰: 얼음주머니(가시 부기) → 반창고
  - 사자: 빗(엉킨 갈기) → 반창고
  - 호랑이: 칫솔(이에 낀 사탕) → 얼음주머니
  - 펭귄: 얼음주머니(머리 혹) → 반창고
  - 토끼: 청진기(딸꾹질) → 깃털
- 틀린 도구도 실패 없이 도구별 재미 반응(하트 두근, 반창고 붙이기,
  냉기 반짝, 빗질, 거품 양치, 간지럼)을 보여주며 진행은 유지된다.
  1.6초 동안 올바른 도구를 쓰지 않으면 필요한 도구 칸에 노란 링이
  깜빡인다
- 2단계를 마치면 동물이 폴짝 뛰고 하트·색종이·`❤ 낫았어요!` 도장이
  나타나며 도구 트레이가 큰 `다음 친구 🐾` 버튼으로 바뀐다
- 환자 첫 3명은 서로 다르게, 이후에는 못 만난 환자 65% / 이미 만난 환자
  35%, 직전 환자 연속 금지. 6마리를 완치하면 `completeGame('animal-hospital')`로
  `동물 의사` 스티커를 지급하고 `계속 놀기`/`집에 가기` 패널을 띄운다
- 사운드는 기존 `AudioManager` + `WebAudioBus`의 `heartbeat`, `sparkle`,
  `comb`, `ice`, `feather`, `sneeze`, `boing` 등을 사용
- 파일: `AnimalHospitalScene.ts`, `patients.ts`, `hospitalArt.ts`

---

## 5. UI/비주얼 시스템

### 5.1 팔레트와 배경

- `src/ui/isometric.ts`의 `PASTEL` 팔레트 사용
- 허브/게임 배경은 파스텔 그라데이션 + 아이소메트릭 보드
- 1280×720 안전 영역을 유지하면서 기기 비율에 맞춰 월드를 확장
  (`src/game/viewport.ts`, `VIEW.left/top/width/height`)
- 화면 비율 변경/폴더블/멀티윈도우 시 `VIEWPORT_RESIZED`로 재계산

### 5.2 하늘 장식 (`src/ui/sky.ts`)

기존 Fluent Emoji 비트맵 태양/구름/풍선이 배경과 이질적이어서 **벡터 장식**으로
교체했습니다.

- `addSkySun(scene, x, y, size, { depth, alpha })`
- `addSkyCloud(scene, x, y, size, { depth, alpha })`
- `addSkyBalloon(scene, x, y, size, color, { depth, alpha })`

사용처:

- 허브 `ParkScene`: 태양 1, 구름 2, 풍선 2
- 동물농장, 기차여행, 범퍼카, 인형뽑기: 태양/구름
- 범퍼카: 풍선 2 (기존 🎈 이모지 제거)

하늘 장식은 `depth: 1`, 카드/헤더는 더 높은 depth로 올려 UI 뒤에 위치합니다.

### 5.3 공통 UI

- `Button.ts`: 2겹 그림자 + 파스텔 테두리 + 상단 하이라이트/하단 림.
  어두운 외곽선은 사용하지 않음.
- `HomeButton.ts`: 벡터 집 아이콘 (이모지 아님)
- `Hud.ts`: 벡터 일시정지 아이콘, 공통 제목
- `toyPanel.ts`: 둥근 카드/패널 + 부드러운 그림자
- `PausePanel.ts`, `SettingsPanel.ts`: 동일한 토이 패널 스타일
- `ParkScene` 카드: 아이콘 78px, 파스텔 테두리, `놀러가기` 필 버튼

### 5.4 아쿠아리움 먹이 라벨

- 먹이 흰 원: 반지름 36, 중심 `(0, -6)`
- 새우 이미지: 46×46
- `먹이` 라벨: `y = 48` (원 아래)
- 튜토리얼 링: 반지름 40
- 목적: 원/링과 한글 라벨이 겹치지 않게 분리

---

## 6. 에셋 생성 파이프라인 (OpenRouter)

### 6.1 구조

```text
tools/assetgen/openrouter/
├─ config/models.json           # 모델/fallback/일일 상한/재시도
├─ config/style.json            # 공통 스타일/카테고리/배경 크기
├─ data/assets.<game>.json      # 게임별 생성 정의
├─ data/<game>_manifest.json    # 커밋되는 provenance (모델/프롬프트/비용)
├─ scripts/generate.py          # 생성 CLI
├─ scripts/openrouter_api.py    # API/카탈로그/fallback/비용 기록
├─ scripts/postprocess.py       # 마젠타 컷아웃/정규화/컨택트 시트
├─ scripts/reprocess.py         # 원본에서 재후처리(무과금)
├─ scripts/sprite_sheet.py      # 스프라이트 시트
├─ scripts/phaser_register.py   # Phaser 등록 보고서
└─ scripts/selftest.py          # 로컬 자체 테스트
```

### 6.2 모델

`config/models.json`:

| 역할 | 모델 |
| --- | --- |
| base | `recraft/recraft-v4.1-flash-v2` |
| character | `black-forest-labs/flux-3-image-klein` |
| fallback 1 | `bytedance-seed/seedream-5-0-flash` |
| fallback 2 | `google/gemini-3-pro-image` |
| transparent | `bytedance-seed/seedream-5-0-flash` |

- OpenRouter 이미지 모델 목록은 `/api/v1/images/models` (일반 `/models` 아님)
- 일일 상한: **$3.00**, 요청별 `usage.cost`를 `generation_history.json`에 기록
- FLUX는 참조 이미지 최소 256px를 요구 → `generate.py`가 자동 업스케일
- FLUX 콘텐츠 차단/오류 시 Seedream → Gemini 순으로 fallback
- Gemini는 비싸고 투명 배경 품질이 불안정하므로 가능하면 Seedream 우선

### 6.3 주요 CLI

```bash
S=tools/assetgen/openrouter/scripts
GAME=animal-farm   # animal-farm | aquarium | bumper-cars | train-travel | claw-machine | hub

# API 키/모델 확인 (무과금)
python $S/generate.py --check

# 프롬프트/모델/참조 확인 (무과금)
python $S/generate.py --game $GAME --dry-run

# 대표 4개 테스트
python $S/generate.py --game $GAME --test --sleep 3

# 특정 키만
python $S/generate.py --game $GAME --only animal-cow,food-carrot --sleep 2

# 강제 재생성
python $S/generate.py --game $GAME --only food-grapes --force

# 원본에서 재후처리 (무과금)
python $S/reprocess.py --game $GAME

# 로컬 자체 테스트 (무과금)
cd $S && python selftest.py && cd -
```

결과는 `public/assets/generated-openrouter/<game>/`에 저장됩니다.
`public/assets/generated-openrouter/`는 gitignore 대상입니다.

### 6.4 후처리 옵션

`data/assets.<game>.json` 항목에서 지정:

| 옵션 | 의미 |
| --- | --- |
| `global_key` | 넓은 마젠타 제거. 분홍/보라가 없는 털/빨간 차체에만 사용 |
| `key_shadow` | 어두운 마젠타 그림자만 제거. 분홍 드레스 안전 |
| `top_key` | 상단 일부 영역에만 넓은 마젠타 제거 (포도 줄기/소방차 사다리) |
| `aspect` | 정사각형 대신 고정 비율 캔버스 (기차 객차 280:152, 기관차 360:270) |
| `size` | 출력 크기(기본 512) |
| `alpha` | 투명 스프라이트 여부 |
| `output` | `base`(승격 후보) / `review`(검수용) |

컷아웃은 다음 순서입니다.

1. 코너 flood-fill로 단색 배경 제거
2. `key_shadow`/`global_key`/`top_key` 색상 보정
3. 가장 큰 연결 요소만 유지
4. 1px erosion으로 색 번짐 제거
5. 내용 bbox 크롭 + 6% 여백
6. 512 정사각형 또는 `aspect` 캔버스로 리사이즈

### 6.5 기차 아트

기차는 **정측면 벡터 아트**를 사용합니다. 3/4 원근이 없어 차체가 평행하고
창문 3개가 모두 같은 크기입니다.

1. `python tools/assetgen/train_side_art.py`
2. `public/assets/fluent/train-car-{yellow,pink,green,blue}.png` (512×278)
   와 `train-locomotive.png` (512×384)를 생성
3. 같은 스크립트가 `src/games/train-travel/trainLayout.ts`를 생성
   - 창문 크기: `nw=0.1094`, `nh=0.2590` (3개 동일)
   - 객차 간격: `[-780, -562, -344, -126]` (218px 간격)
4. `TRAIN_CAR_DISPLAY`는 280×152, 기관차 표시는 360×270입니다.

이전 OpenRouter 생성/재색칠 기차 파이프라인(`train_windows.py`,
`recolor.py`)은 히스토리로만 남아 있습니다. 최종 런타임 에셋을 다시
생성할 때는 `train_side_art.py`를 사용하세요. 창 좌표를 손으로 고치지
마세요.

### 6.6 승격

```bash
python tools/assetgen/promote.py \
  --from public/assets/generated-openrouter/<game>/base \
  --dry-run

python tools/assetgen/promote.py \
  --from public/assets/generated-openrouter/<game>/base
```

- 기본 대상: `public/assets/fluent/`
- 특수 경로: `tools/assetgen/map.json`
- 기존 파일은 `public/assets/_backup/promote-<timestamp>/`에 백업
- `--allow-new` 없이는 기존 대상이 있는 파일만 승격
- `car-base`, `train-car-base`는 `map.json`의 `skip`으로 보호

Phaser 등록 확인:

```bash
python tools/assetgen/openrouter/scripts/phaser_register.py \
  --assets tools/assetgen/openrouter/data/assets.<game>.json \
  --generated-root public/assets/generated-openrouter/<game> \
  --out tools/assetgen/openrouter/data/phaser-registration.<game>.json
```

이 스크립트는 `src/game/assets.ts`를 자동 수정하지 않고, 추가해야 할 키만
보고합니다.

---

## 7. 에셋 현황

### 7.1 게임 반영 완료

| 게임 | 반영 수 | 내용 |
| --- | ---: | --- |
| 동물농장 | 20 | 동물 8, 먹이 8, 소품 4 |
| 범퍼카 | 5 | `car-{black,blue,green,red,silver}.png` |
| 아쿠아리움 | 6 | 물고기 5, 새우 먹이 1 |
| 기차여행 | 5 | 기관차 1, 객차 4 |
| 인형뽑기 | 37 (+4 재사용) | 상품 37개 재생성, 사과/바나나/토끼/소는 농장 에셋 재사용 |
| 허브 | 기존 유지 | 소/기차/열대어/곰인형은 512px, `automobile`은 256px 유지 |
| 요리교실 | +1 icon | 런타임 벡터 주방/냄비/요리사, 기존 `food-*` 재사용 |
| 블럭 쌓기 | +1 icon | 런타임 블럭 텍스처/Matter.js, `animal-rabbit` 재사용 |
| 그림그리기 | +1 icon | CanvasTexture 드로잉, `icon-drawing` |
| 연주회 | +1 icon | Web Audio 신디사이저, 기존 `animal-*` 재사용 |
| 상상공장 | +1 icon | 자체 제작 `icon-factory.png`, 벡터 공장/소품, 기존 동물·음식·물고기 재사용 |
| 부수기 대왕 | +1 icon | 자체 제작 `icon-smash.png`, 벡터 탑 조각/도구, Matter.js, 기존 동물 에셋 축소 재사용 |
| 동물병원 | +1 icon | 자체 제작 `icon-hospital.png`, 벡터 진료실/도구 6종, 기존 동물 6종 재사용 |

### 7.2 review로 남긴 에셋 (게임 미반영)

- 동물농장: `animal-cow-happy`, `animal-pig-happy`, `farm-background`,
  `farm-barn`, `farm-fence`
- 아쿠아리움: `aquarium-background`
- 기차여행: `train-background`
- 범퍼카: `bumper-arena`, `obstacle-cone`, `obstacle-bumper`,
  `effect-star`, `effect-dust`, 차량 recolor 시트
- 인형뽑기: `claw-machine`, `claw-background`
- 허브: `automobile` 512px 재생성본

review 에셋은 `public/assets/generated-openrouter/<game>/review/`에 있습니다.
코드에 연결하려면 별도 승인 후 장면 수정이 필요합니다.

### 7.3 알려진 에셋 이슈

- `effect-dust`는 마젠타 잔여색이 남아 있어 그대로 쓰면 안 됩니다.
- `claw-machine`은 유리 부분이 마젠타로 번져 review에만 둡니다.
- `automobile` 512px는 창문이 뚫려 보여 기존 256px를 유지합니다.
- `bg-sun`, `bg-cloud`, `bg-balloon` PNG는 벡터 하늘로 교체되어
  현재 사용되지 않습니다(에셋 목록에는 남아 있음).

---

## 8. 검증/테스트

### 8.1 정적 검사/빌드

```bash
npm run typecheck
npm run build
```

둘 다 통과합니다.

2026-12-14 재검증(Alpine 3.21 + Node 22.23.5 + npm 10.9.1):

| 명령 | 결과 | 산출물 |
| --- | --- | --- |
| `npm install` | 통과 | 114 packages |
| `npm run typecheck` | 통과 | - |
| `npm run build` | 통과 (4.54s) | JS 1,666.30 kB / gzip 391.19 kB, CSS 1.26 kB, HTML 1.05 kB |
| `npx cap sync android` | 통과 (0.17s) | `android/app/src/main/assets/public` (gitignored) |
| `python3 .../selftest.py` | 통과 | postprocess 512×512 RGBA, sprite_sheet 2프레임 |
| Vite dev server | HTTP 200 | `/` 1,008 B, `/src/main.ts` 9,135 B |

### 8.2 파이프라인

```bash
cd tools/assetgen/openrouter/scripts
python selftest.py
```

통과 항목:

- `postprocess`: 512×512 RGBA, 투명 코너, 불투명 중앙
- `sprite_sheet`: 2프레임 + 메타데이터

### 8.3 화면 검증

Termux에서 Vite 개발 서버를 띄우고, 같은 Android 기기의 headless Firefox로
1280×720 스크린샷을 캡처해 확인했습니다.

확인한 화면(2026-11~12 headless Firefox 기록. 아래 5개 카드는 당시 기록이며
현재 허브는 12개 카드(4열×3행)입니다):

- 허브 카드(당시 5개) → **현재 12개 = 4열×3행**, 벡터 태양/구름/풍선, 스티커 선반
- 동물농장 동물/먹이/하늘
- 범퍼카 모드 선택/차량/아레나/벡터 풍선
- 기차여행 기관차+객차 연결, 창문 승객 표시
- 아쿠아리움 물고기/먹이 라벨 분리
- 인형뽑기 상품/단어 버튼
- 요리 성공/실패, 블럭 물리/성공, 그림 드로잉/스탬프/완성,
  음악 연주/따라하기, 9개 카드 허브/스티커 패널
- 공통 HUD의 벡터 홈/일시정지 아이콘

### 8.4 아직 검증하지 않은 것

- 실제 Android Chrome/WebView 손가락 터치/멀티터치
- 실제 기기 오디오 출력
- FPS/메모리
- 앱 백그라운드 전환/복귀의 실기기 동작
- 16:9 이외 비율의 실기기 레이아웃
- Play Store용 AAB/릴리스 서명

---

## 9. 주요 결정 (요약)

`docs/DECISIONS.md`의 최근 항목:

| ID | 내용 |
| --- | --- |
| D-038 | OpenRouter 이미지 API 에셋 시스템 도입, AI 생성물 provenance/review 정책 |
| D-039 | 범퍼카 아이 운전자 복원/좌우 반전, 기차 객차 확대/연결 |
| D-040 | 기차 기관차/객차 재생성, 창 좌표 갱신, 참조 업스케일 |
| D-041 | 인형뽑기 상품 재생성, 닫힌 마젠타 구멍 보정, fallback 순서 |
| D-042 | 공통 하늘 장식 벡터화, 버튼/아이콘 정리, 아쿠아리움 먹이 라벨 |

핵심 원칙:

- 게임 코드는 자동으로 수정하지 않고, 에셋은 검수 후 `promote.py`로만 반영
- 새 배경/기계/이펙트는 review에 두고 별도 승인 후 통합
- AI 생성물은 모델/프롬프트/비용을 manifest에 기록
- 3세 대상: 무서운 요소/텍스트/워터마크/복잡한 손가락 개수 검수

---

## 10. 문서 상태

2026-12-14에 아래 문서를 현재 구현에 맞춰 갱신했습니다.

| 문서 | 상태 | 비고 |
| --- | --- | --- |
| `README.md` | 갱신 | Phase 10 추가, 검증 수치/산출물 크기 갱신, 미병합 브랜치 명시 |
| `docs/TESTING.md` | 갱신 | 머리말에 "시간순 기록" 명시, §26에 2026-12-14 재검증 추가 |
| `tools/assetgen/openrouter/README.md` | 갱신 | 6개 세트/항목 수, `scipy` 의존성, 기차여행 명칭 |
| `HANDOFF.md` | 갱신 | 기준 커밋/시점, 빌드 수치, 허브 카드 수 |

남은 부채:

- `DEVELOPMENT_PLAN.md`는 **SSOT(요구사항/티켓)** 문서라 과거 계획이 그대로
  남아 있습니다. 구현 현황은 이 문서 §4와 `docs/TESTING.md`를 기준으로 보세요.
- `package-lock.json`의 루트 버전/`phaser` 범위가 `package.json`과 불일치합니다
  (lock `1.0.0` + `^3.90.0` vs package `0.1.0` + `3.90.0`). `npm ci`는 통과하지만
  `npm install`을 실행하면 lock이 재작성되어 diff가 생깁니다.
- 「§8.3 화면 검증」의 스크린샷 목록은 2026-11~12 시점 기록입니다.

---

## 11. 다음 작업 제안

우선순위 순:

1. **실기기 검증**
   - Android Chrome/WebView에서 드래그(먹이/승객/새우), 멀티터치, 오디오,
     전체화면, 앱 숨김/복귀, FPS 확인
2. **문서 최신화 — 2026-12-14 완료**
   - `README.md`, `docs/TESTING.md`, `tools/assetgen/openrouter/README.md`,
     `HANDOFF.md` 갱신 (§10 참고)
   - 남은 것: `package-lock.json` ↔ `package.json` 동기화, `DEVELOPMENT_PLAN.md`
     현황 표 추가
3. **review 에셋 통합 여부 결정**
   - 농장/수조/기차/범퍼 배경을 실제 코드에 연결할지
   - `effect-dust` 프롬프트 재조정 후 범퍼 이펙트 연결
4. **에셋 정리/용량 최적화** (미해결, 우선순위 상향 권장)
   - 사용하지 않는 `bg-sun`/`bg-cloud`/`bg-balloon` 로드 제거
   - `PreloadScene`이 81개 PNG(10.3MB)를 일괄 선행 로드 → 아틀라스화/
     Scene별 지연 로딩 검토 (`food-hay` 346KB 등 단일 파일 과대)
   - `pngquant`/`optipng`로 파일 크기 축소 여부 실험
   - `automobile` 512px 창문 보정 또는 256px 유지 확정
5. **선택적 UI 확장**
   - 설정/일시정지 패널까지 벡터 아이콘 통일
   - 허브 카드 색/문구 톤 추가 조정

---

## 12. 인수인계 체크리스트

### 절대 하지 말 것

- `.env` 커밋/출력 금지 (`OPENROUTER_API_KEY` 포함)
- 좀비열차 추가 금지. 기차 게임은 `TrainTravelScene` 하나뿐
- `src/game/assets.ts`의 키를 임의로 바꾸지 말 것
- `trainLayout.ts`를 손으로 수정하지 말 것 (`train_windows.py` 사용)
- review 에셋을 검수 없이 `public/assets/fluent/`에 복사하지 말 것
- `public/assets/generated-openrouter/`를 커밋하지 말 것 (gitignore)
- `generation_history.json`, `model_catalog.json`을 커밋하지 말 것 (gitignore)
- `public/assets/_backup/`을 커밋하지 말 것 (gitignore)

### 작업 시작 시

```bash
git status -sb
npm run typecheck
npm run build
```

### 에셋 작업 시

```bash
python tools/assetgen/openrouter/scripts/generate.py --check
python tools/assetgen/openrouter/scripts/generate.py --game <game> --test --sleep 3
# 컨택트 시트 검수
python tools/assetgen/promote.py --from public/assets/generated-openrouter/<game>/base --dry-run
python tools/assetgen/promote.py --from public/assets/generated-openrouter/<game>/base
npm run typecheck && npm run build
```

### 배포 시

```bash
git add -A
git commit -m "..."
git push origin main
gh run list --limit 1
gh run watch <run-id> --exit-status
```

---

## 13. 참고 파일

- 제품/에셋 계획: `tools/assetgen/openrouter/PLAN.md`
- 에셋 출처/라이선스: `docs/ASSET_GUIDE.md`, `THIRD_PARTY_NOTICES.md`,
  `licenses/`
- 주요 결정: `docs/DECISIONS.md`
- 후속 구현 계획: `docs/plans/smash-king.md`, `docs/plans/animal-hospital.md`
- 검증 기록(일부 오래됨): `docs/TESTING.md`
- OpenRouter 파이프라인: `tools/assetgen/openrouter/README.md`
- CI: `.github/workflows/android-debug.yml`

---

문의/인수인계 시 이 문서의 기준 커밋(`82abf0e`)과 실제 `git log`를 먼저
대조하세요.
