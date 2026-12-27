# 태리월드 — 최종 구현 인수인계서

> 기준 시점: 2026-12-22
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

- 놀이동산 9종은 동물농장, 범퍼카(3D), 기차여행, 아쿠아리움, 인형뽑기,
  블록 쌓기, 연주회, 회전목마, 오리 보트입니다.
- 태리자니아 8종은 동물병원, 태리마트, 요리교실, 그림 그리기, 식물원 가꾸기(3D),
  아이스크림 가게, 경찰출동, 소방차 출동(3D)입니다.
- [2026-12-27 개선 검토 결과와 검증 범위](docs/improvement-review.md)를 참고하세요.
- 2026-12-25 릴리스 전 개선 1~4차 요약은 이 문서 맨 아래 §14를 참고한다.
- 공통: 놀이동산 허브, 설정, 일시정지, 결과, 스티커 보상, 저장
- 비주얼: 입체 장난감 모형 WebP 배경/그림, Three.js 게임 3종, 둥근 UI
- 현재 그림은 `tools/assetgen/toy/build.py`로 생성한 `public/assets/toy/*.webp`를 쓴다. 아래의 이전 그림 제작 기록보다 [현재 가이드](docs/ASSET_GUIDE.md)를 우선한다. Vite는 `assets/toy`, `assets/audio`, `assets/park/NanumSquareRoundB.woff2`, `licenses`만 배포본에 복사한다.
- 신규 3D 게임은 [테스트 기록 §38](docs/TESTING.md)을 참고한다.
- 2026-12-22 소방차 출동 불·물 효과 개선: `FireFx.ts`(절차적 텍스처 불꽃·연기·리본 물줄기·물보라·증기·물웅덩이·무지개), 검증 [§39](docs/TESTING.md), 결정 D-076.
- 이전 검증 기록 (2026-12-21)
  - `npm run typecheck` 통과 (TypeScript 5.9.3, strict)
  - `npm run build` 통과 — 메인 JS `index-*.js` 1,690.34 kB / gzip 399.34 kB,
    지연 로딩 `BumperArena3D-*.js` 640.62 kB / gzip 164.60 kB,
    CSS 3.67 kB, 배포 `dist/` 약 11 MB (toy WebP 3.1 MB 포함)
  - OpenRouter 파이프라인 `selftest.py` 통과 (`requests`/`pillow`/`numpy`/**`scipy`** 필요)
  - `npx cap sync android` 통과 (Java 불필요)
  - Vite 개발 서버 기동 확인 (HTTP 200)
  - GitHub Actions Android Debug APK 성공 (최신 run은 저장소 Actions 탭 참고)
  - 저사양 태블릿 성능 최적화(§5.5)와 뒤로가기 두 번 종료 확인창(§5.6) 반영
  - 실제 Android 기기의 손가락 터치/오디오/FPS/뒤로가기 종료는 아직 미검증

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
├─ data/games.ts                 # 13개 게임 정의(제목/설명/아이콘/색)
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
│  ├─ play/                      # 식물원·소방차 3D 장면, 소방 효과, 공용 모형 도구
│  │  └─ FireFx.ts               # 불꽃·연기·물줄기·물보라·웅덩이·무지개 이펙트
│  └─ bumper/
│     ├─ bumperPhysics.ts        # 가속/조향/원형 경기장 물리
│     └─ BumperArena3D.ts        # 3D 경기장·카트·추적 카메라
├─ games/
│  ├─ BaseGameScene.ts           # 공통 HUD/홈/일시정지/앱 숨김 처리
│  ├─ PlayScene.ts               # 식물원·소방차 3D 로딩, 입력 초기화, 스티커
│  ├─ garden/                    # 텃밭과 도감, 성장·수확·저장 복원
│  ├─ fire/                      # 소방차 주행, 출동지와 진화 규칙
│  ├─ bumper-cars-3d/
│  │  └─ BumperCars3DScene.ts    # 범버카(3D) Phaser Scene
│  ├─ cooking/
│  │  └─ entities/MomChef.ts     # 요리사 엄마(모자·앞치마)
│  ├─ animal-farm/
│  │  ├─ AnimalFarmScene.ts
│  │  └─ data/animals.ts         # 동물 8 + 먹이 8
││  ├─ train-travel/
│  │  ├─ TrainTravelScene.ts
│  │  ├─ trainLayout.ts          # 창 좌표(객차 모형과 일치)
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
│  ├─ ExitGuard.ts               # 뒤로가기 두 번 → 종료 확인 팝업 + 네이티브 종료
│  ├─ PerformanceProfile.ts      # 저사양 감지, FPS/AA/3D 화질 프로필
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
   ├─ bakeGraphics.ts            # 정적 Graphics 1회 텍스처 베이킹
   └─ toyPanel.ts
```

에셋:

```text
public/assets/
├─ fluent/                       # 게임에서 사용하는 256px 스프라이트(캐릭터만 512px)
├─ cars/                         # 허브 아이콘용 car-red.png (128px)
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
| 범버카 | `BumperCars3DScene` | 화면 터치로 가속, 가로 위치로 비례 조향 | 자유 놀이(최고 속도 제한) | Three.js 차량 5종과 표지 모형 |
| 기차여행 | `TrainTravelScene` | 지나가는 사람을 객차로 드래그 | 12명 모두 태우면 완료 | `train-locomotive`, `train-car-*` |
| 아쿠아리움 | `AquariumScene` | 새우 먹이를 물고기에게 드래그 | 한 물고기가 `WIN_SIZE(3.0)`까지 성장 | `fish-*`, `food-shrimp` |
| 인형뽑기 | `ClawMachineScene` | 그림에 맞는 단어 버튼 선택 | 4개 카테고리(과일/동물/탈것/사람) 완료 | `food-*`, `animal-*`, `vehicle-*`, `person-*`, `teddy-bear` |
| 요리교실 | `CookingScene` | 재료를 냄비에 드래그 후 불 켜기 | 10개 레시피 성공 | `food-*`, `icon-cooking` |
| 블럭 쌓기 | `BlockStackScene` | 블럭을 드래그해 낙하 | 5단계 목표를 차례로 달성 | `icon-blocks`, `animal-rabbit`, `star` |
| 그림그리기 | `DrawingScene` | 손가락/마우스로 드로잉 | `완성!` 버튼 | `icon-drawing` |
| 연주회 | `MusicScene` | 건반/북/탬버린 탭 | 동요 3곡 완성 → 결과/스티커 | `icon-music`, `animal-*` |
| 동물병원 | `AnimalHospitalScene` | 도구 탭-탭 또는 드래그 | 동물 6마리 치료 → 스티커 패널/계속 놀기 | `icon-hospital`, `animal-*` |
| 태리마트 | `MartScene` | 쪽지 심부름 또는 자유 놀이, 장보기와 결제 | 거스름돈 자동 반환, 영수증을 받으면 스티커와 요리교실 연결 | `mart-*`, `food-*`, `scene-mart` |
| 식물원 가꾸기 | `GardenScene` | 모종 심기, 분무기와 비, 터치 또는 뽑기 | 첫 수확 스티커, 14종 도감과 여섯 칸의 성장 상태 저장 | `garden-*`, `food-*`, Three.js |
| 소방차 출동 | `FireScene` | 누르고 좌우 조향, 도착 후 불꽃을 길게 눌러 진화 | 화재 한 곳 해결 시 스티커, 6개 장소 반복 | `vehicle-fire`, Three.js |

두 장면은 `PlayScene`에서 공통 렌더러에 연결하며 종료 시 인스턴스 버퍼와 재질을 해제한다. `?3d=0`을 붙이거나 WebGL 2를 초기화할 수 없으면 안내 후 놀이동산으로 돌아간다. 기존 버전의 저장 데이터에 `garden`이 없으면 빈 텃밭으로 시작한다. 소방차 출동의 불꽃·연기·불똥·물줄기·물방울·증기·물웅덩이·무지개는 `src/three/play/FireFx.ts`가 절차적 Canvas 텍스처와 인스턴스 빌보드/리본 메시로 그린다.

### 4.0 오프닝

- 앱을 실행하면 집안 거실 배경의 `OpeningScene`에서 태리(왼쪽)·엄마(오른쪽)·아빠(가운데 뒤)가 등장
- 태리: "엄마, 오늘은 어디가?" → 엄마: "오늘은 태리월드 가자!"
- 대사는 이름표 없는 말풍선으로만 표시(인트로 음성 없음). 말할 때
  해당 캐릭터만 기준 크기의 1.035배로 살짝 커졌다가 원래 크기로 돌아옴
- 화면이 흰색으로 환해진 뒤 `ParkScene`이 열리고 게임 카드가 한 페이지에 최대 6개씩 나타남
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
- 3D 에셋: `src/three/bumper/toyCar.ts`의 런타임 둥근 상자/실린더 모형(정적 GLB 없음). 배경·차량·운전자 색감은 `tools/assetgen/toy` WebP와 맞춤
- Three.js/GLTF 로더는 `BumperArena3D` 동적 import 청크로 분리해 허브·2D 게임
  시작 시 파싱하지 않음(범버카 첫 진입에만 로드)
- 저사양 모드: 픽셀비율 1, AA off, mediump, 보조 방향광 제거, 경기장 재질
  Lambert 단순화, 벽 패널 InstancedMesh(20개), 운전자 세부 파츠/그림자 축소

### 4.3 기차여행

- 기관차 1 + 객차 4 (노랑/분홍/초록/파랑), 객차 사이를 살짝 띄움
- 객차마다 큰 창 3개(약 50×54px), 승객 12명
- 승객 원본은 `tools/assetgen/train_passengers.py`, 승객 정보는 `src/games/train-travel/data/travelers.ts`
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
- 텍스처는 `public/assets/fluent/`의 256px 스프라이트 사용
- 파인애플은 몸통 1.38배·잎 0.80배로 재합성하고 -32° 대각선으로 배치해
  다른 과일과 비슷한 크기로 보이게 보정

### 4.6 요리교실

- 그림 레시피 10종(수프·샐러드·샌드위치·피자·토스트·꼬치·구이·조림·주스 등)
- 레시피 카드를 760×132로 키우고 재료 아이콘/완성 그림을 크게 표시
- 재료 트레이에서 냄비로 드래그하거나 톡 눌러 넣기, `불 켜기`로 조리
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
- Undo 6단계(저사양 모드 3단계), 지우기 확인 패널, `완성!` → 결과/스티커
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


### 4.10 동물병원

- 10번째 허브 카드(제목 `동물병원`, 설명 `아픈 동물을 고쳐줘요`,
  `icon-hospital`). `docs/plans/animal-hospital.md` 계획 구현 후
  2026-12-20 시각·가이드 개선 및 모듈 리팩토링, 2026-12-21 아픈 부위 원 단순화·치료 도구 논리 수정
- 민트색 진료실 배경: 중앙 스포트라이트, 양옆 커튼, 약품 선반·화분,
  쿠션 진료대(수납 캐비닛·십자 마크), 분홍 커튼 출입구, 바닥 러그.
  상단 반창고 진행 칸 6개, 하단 도구 트레이 6칸, 트레이 위 안내 문구 pill
- **아픈 곳 표시**: 동물 몸의 아픈 부위에 **반투명 원 하나만** 표시하고
  천천히 맥박친다. 원 안에 작은 원·붉은 점·도형을 넣지 않아 동물 그림을
  가리지 않는다. 증상은 환자 왼쪽 말풍선의 이모지+짧은 문장(예:
  `코가 간질간질!`)으로 설명한다
- **쓸 도구를 한눈에**: 환자 오른쪽 말풍선에 현재 단계에 필요한 도구
  아이콘을 크게 보여주고, 트레이의 같은 도구 칸에 노란 링·위쪽 화살표·
  아이콘 튀어오름을 즉시 표시한다. 트레이 위 문구도
  `휴지로 콧물을 닦아요`처럼 현재 할 일을 안내하고, 도구 선택 시
  `이제 동물을 눌러요!`, 틀린 도구 선택/사용 시 `반짝이는 도구를 골라요!`
  로 바뀐다
- 치료 도구 6종(벡터 아이콘): 반창고, 얼음주머니, 휴지, 물컵, 빗, 칫솔.
  도구를 탭한 뒤 동물을 탭하거나, 도구를 손가락으로 끌어 동물 위에
  놓으면 적용된다(고스트 아이콘·선택 테두리·환자 대상 링 표시)
- 환자 6종의 눈에 보이는 원인과 상식적인 치료(모두 기존 동물 에셋 사용):
  - 코끼리: 콧물이 줄줄 → 휴지로 닦기 (1단계)
  - 곰: 넘어져 팔이 아픔/부음 → 얼음주머니로 부기 빼기 → 반창고 붙이기 (2단계)
  - 사자: 갈기가 엉킴 → 빗으로 빗기 (1단계)
  - 호랑이: 이에 사탕이 끼임 → 칫솔로 닦기 (1단계)
  - 펭귄: 머리에 혹 → 얼음주머니로 식히기 (1단계)
  - 토끼: 딸꾹질이 멈추지 않음 → 물컵으로 물 마시기 (1단계)
- 틀린 도구도 실패 없이 도구별 재미 반응(하트 두근, 반창고 붙이기,
  냉기 반짝, 빗질, 거품 양치, 간지럼)을 보여주며 진행을 유지하고
  안내 링/말풍선은 그대로 남는다
- 마지막 단계를 마치면 동물이 폴짝 뛰고 하트·색종이·`❤ 낫았어요!` 도장이
  나타나며 도구 트레이가 큰 `다음 친구 🐾` 버튼으로 바뀐다
- 환자 첫 3명은 서로 다르게, 이후에는 못 만난 환자 65% / 이미 만난 환자
  35%, 직전 환자 연속 금지. 6마리를 완치하면 `completeGame('animal-hospital')`로
  `동물 의사` 스티커를 지급하고 `계속 놀기`/`집에 가기` 패널을 띄운다
- 사운드는 기존 `AudioManager` + `WebAudioBus`의 `wipe`, `sip`, `sparkle`,
  `comb`, `ice`, `boing`, `squeak` 등을 사용
- 리팩토링 파일 구조:
  - `AnimalHospitalScene.ts` — 상태·입력·환자 전환·보상 오케스트레이션
  - `patients.ts` — 도구 6종·환자 6종, 단계별 도구/행동 문구 데이터
  - `hospitalArt.ts` — 진료실 배경·진행 반창고·도구 아이콘·슬롯 배경
  - `patientVisuals.ts` — 반투명 아픈 부위 원·증상 말풍선·필요 도구 말풍선
  - `hospitalFx.ts` — 파티클·색종이·도장·도구별 반응 애니메이션/타이머
  - `hospitalUi.ts` — `HospitalProgress` 진행 칸, `HospitalTray` 트레이·
    선택/안내 링·화살표·안내 문구 pill

### 4.11 공통 종료 흐름 (`src/systems/ExitGuard.ts`)

- Android 뒤로가기(제스처/3버튼)를 `MainActivity`가 JS `terri-native-back`
  이벤트로 전달한다(API 33+ `OnBackInvokedCallback`, 그 이전 `onBackPressed`).
- 한 번 누르면 하단에 `한 번 더 누르면 게임을 종료할 수 있어요` 힌트가
  2.4초 표시되고, **2.2초 안에 두 번째로 누르면** `게임을 종료할까요?`
  확인 팝업이 열린다.
- 팝업은 `계속 놀기`/`종료하기` 두 버튼이며 열려 있는 동안 `game.loop.sleep()`
  으로 게임을 멈춘다. `계속 놀기`, 바깥 탭, Escape, 뒤로가기로 닫으면
  루프를 다시 깨운다.
- `종료하기`는 `TerriNative.exitApp()`을 호출한다. Android 쪽은 화면 고정
  중이면 `stopLockTask()` 후 `finishAndRemoveTask()`로 앱을 종료한다.
- 브라우저 미리보기에서는 탭을 강제로 닫지 않고 안내 문구만 표시한다.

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

### 5.5 저사양 태블릿 성능 최적화

- `src/systems/PerformanceProfile.ts`가 WebGL 렌더러 문자열, CPU 코어 수,
  `deviceMemory`, Android 여부로 `lowPower` 프로필을 결정한다. Android
  WebView에서 GPU 정보가 불확실하면 안정적인 30fps를 우선한다.
  테스트용으로 `?perf=low` / `?perf=high` 쿼리로 강제할 수 있다.
- 저사양 프로필: Phaser 30fps 제한, `antialias:false`, Three 픽셀비율 1,
  AA off, `mediump`, 낮은 우선순위 렌더러 설정. 고사양: 60fps, AA on,
  Three 픽셀비율 최대 1.5, `highp`.
- Phaser WebGL/Canvas 양쪽에서 정적 배경 Graphics(허브·오프닝·결과·동물농장·
  아쿠아리움·기차(스테이지별)·인형뽑기·요리·블럭·연주회·동물병원)를
  `bakeGraphics.ts`로 Canvas 텍스처 1장에 구워 매 프레임 명령 재생을 제거.
  그라데이션은 공용 `BackdropScene`이 담당하고, 씬 종료 시 베이킹 텍스처를
  제거한다.
- Fluent 이미지 512→256px(캐릭터 512px 유지), `car-red` 128px, 동물/물고기
  스프라이트 시트 프레임 256→160px(640×160), 미사용 `bg-sun`/`bg-cloud`/
  `bg-balloon`/여분 자동차 PNG·SVG 제거. 추적 에셋 `public/` 약 9.4MB.
- `AudioManager`: 시작 시 전체 SFX 풀(40개)과 음악을 만들지 않고 클릭 SFX만
  예열. 음악/나머지 효과음은 첫 사용 시 생성(풀 크기 4→3).
- `BumperArena3D`: 저사양에서 재질 Lambert화, 보조광 제거, 기하 세그먼트 축소,
  운전자 파츠 공유·간소화, 벽 패널 인스턴싱, 보너스 별 최대 4개, 카메라
  벡터/차량 배열 재사용.
- `ResultScene` 색종이 42→20개(저사양), `DrawingScene` Undo 6→3단계(저사양).

### 5.6 종료 확인 UI 스타일

- `src/style.css`의 `.exit-toast`, `.exit-overlay`, `.exit-card`가 기존
  토이 패널과 같은 크림/민트/둥근 테두리 스타일을 사용한다. 버튼은 최소
  72px 높이, `계속 놀기`에 초기 포커스, `prefers-reduced-motion` 대응.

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
5. 런타임 번들 크기를 줄이기 위해 커밋되는 `train-*.png`는 2026-12-21
   성능 최적화에서 256px로 축소했습니다(비율 유지). `train_side_art.py`를
   다시 실행하면 512px 원본이 생성되므로, 필요 시 다시 256px로 줄여 커밋하세요.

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

> 2026-12-21 Phase 20부터 런타임 그림은 `public/assets/toy/*.webp`(157개, 약 3.1MB)와
> `tools/assetgen/toy` C++/Python 렌더러로 자체 제작한 입체 장난감 모형입니다.
> 아래 7.1~7.3의 Fluent/Kenney/OpenRouter 표는 이전 버전의 기록이며, 현재
> 배포본에는 `public/assets/toy`, `public/assets/audio`, `public/assets/park/NanumSquareRoundB.woff2`,
> `public/licenses`만 포함됩니다. 범퍼카는 GLB 대신 `toyCar.ts`의 실시간
> Three.js 모형을 사용합니다.

### 7.1 게임 반영 완료

| 게임 | 반영 수 | 내용 |
| --- | ---: | --- |
| 동물농장 | 20 | 동물 8, 먹이 8, 소품 4 |
| 범퍼카 | 1 | 허브 아이콘 `car-red.png`(128px). 나머지 색상 PNG/SVG와 `car-silver` 제거 |
| 아쿠아리움 | 6 | 물고기 5, 새우 먹이 1 |
| 기차여행 | 5 | 기관차 1, 객차 4 |
| 인형뽑기 | 37 (+4 재사용) | 상품 37개 재생성, 사과/바나나/토끼/소는 농장 에셋 재사용 |
| 허브 | 기존 유지 | 2026-12-21 512px Fluent 에셋을 256px로 축소(캐릭터 PNG는 512px 유지) |
| 요리교실 | +1 icon | 런타임 벡터 주방/냄비/요리사, 기존 `food-*` 재사용 |
| 블럭 쌓기 | +1 icon | 런타임 블럭 텍스처/Matter.js, `animal-rabbit` 재사용 |
| 그림그리기 | +1 icon | CanvasTexture 드로잉, `icon-drawing` |
| 연주회 | +1 icon | Web Audio 신디사이저, 기존 `animal-*` 재사용 |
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
- `bg-sun`, `bg-cloud`, `bg-balloon` PNG는 벡터 하늘 교체 후 미사용이라
  매니페스트와 파일 모두 제거했습니다.

---

## 8. 검증/테스트

### 8.1 정적 검사/빌드

```bash
npm run typecheck
npm run build
```

둘 다 통과합니다.

2026-12-21 Phase 20 재검증(Termux, Node 22, Vite 6.4.6, Phaser 3.90.0):

| 명령 | 결과 | 산출물 |
| --- | --- | --- |
| `npm run typecheck` | 통과 | - |
| `npm run build` | 통과 | 메인 JS 1,690.34 kB / gzip 399.34 kB, 지연 청크 640.62 kB / gzip 164.60 kB, CSS 3.67 kB, HTML 1.05 kB, `dist/` 약 11 MB |
| Vite dev server + headless Firefox | 통과 | 2페이지 허브, 2D 게임 9개 실제 조작, 기차 승하차, 종료 팝업, 3:2/5:4/2:1 배경 확장, Three 아레나 생성/물리 (§TESTING §34) |
| `python3 tools/assetgen/toy/build.py` | 미실행 | 렌더 결과 WebP 157개와 `toyImages.json`은 저장소에 포함 |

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

확인한 화면(2026-12-21 Phase 20 최신 기록은 `docs/TESTING.md` §34):

- 허브 10개 = 2페이지(페이지당 5개), WebP 놀이동산 배경, 스티커 앨범, 설정
- 오프닝·결과·10개 게임 배경/아이콘/캐릭터/도구 WebP 렌더 확인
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
- 저사양 태블릿 실기기 FPS/메모리와 30fps 체감
- Android 13+ 제스처/3버튼 뒤로가기 두 번 종료 팝업, 화면 고정 중 종료
- 실기기 WebGL에서 Phase 20 3D 범버카(둥근 차량·운전자·아레나) 시각/주행 확인
- Phase 20 전체 UI의 Android WebView 터치·폰트(나눔스퀘어라운드 Bold)·오디오·성능 확인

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
| D-073 | 동물병원 치료 도구·증상 연결 논리 수정 |
| D-074 | 저사양 태블릿 성능 최적화(프로필/베이킹/에셋/코드 스플리팅)와 뒤로가기 두 번 종료 |
| D-075 | Phase 20: 전체 UI를 자체 제작 입체 장난감 WebP와 Three.js 토이카로 개편, Vite 배포 에셋 정리 |
| D-076 | 소방차 출동: 구형 불꽃/물 구슬을 절차적 텍스처 불꽃·연기·리본 물줄기·물보라·증기·웅덩이로 교체 |

핵심 원칙:

- 게임 코드는 자동으로 수정하지 않고, 에셋은 검수 후 `promote.py`로만 반영
- 새 배경/기계/이펙트는 review에 두고 별도 승인 후 통합
- AI 생성물은 모델/프롬프트/비용을 manifest에 기록
- 3세 대상: 무서운 요소/텍스트/워터마크/복잡한 손가락 개수 검수

---

## 10. 문서 상태

2026-12-21 성능 최적화·종료 흐름 반영으로 `HANDOFF.md`, `docs/DECISIONS.md`,
`docs/TESTING.md`, `docs/RELEASE_TEST_CHECKLIST.md`를 갱신했습니다.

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
4. **에셋/성능 후속 작업**
   - 완료(2026-12-21): 미사용 `bg-*`/자동차 에셋 제거, Fluent 256px 축소,
     스프라이트 시트 160px, Three 동적 청크 분리, 정적 배경 베이킹
   - 남음: 실기기에서 30fps·메모리·시각 품질 확인 후 필요 시 `PreloadScene`
     Scene별 지연 로딩/아틀라스화 추가 검토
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
- 구현된 계획 문서: `docs/plans/animal-hospital.md`
- 검증 기록(일부 오래됨): `docs/TESTING.md`
- OpenRouter 파이프라인: `tools/assetgen/openrouter/README.md`
- CI: `.github/workflows/android-debug.yml`

---

문의/인수인계 시 실제 `git log`와 이 문서의 기준 시점(2026-12-21)을 먼저
대조하세요.


---

## 14. 2026-12-25 릴리스 전 개선 1~4차

Codex 분석 리포트(v1.0.88)를 바탕으로 1차 안정성 → 2차 게임성 → 3차 감성/시청각 →
4차 성능/구조 순으로 배포했다. 각 차수는 `npm test`·`npm run typecheck`·`npm run build`
통과 후 `main`에 푸시하고 Android Debug APK를 받아 `/sdcard/Download/terri-amusement-debug.apk`에
덮어썼다(1차 v1.0.89, 2차 v1.0.90, 3차 v1.0.91).

- 안정성: 세이브 타임스탬프 화해·재시도(`saveData.ts`, `SaveManager.ts`), 성공 즉시
  보상 저장(`stageGameReward`/`claimGameReward`), 정상 `touchend` 입력 리셋 제외,
  범퍼 포인터 초기화, 성공 음성 화면 전환 유지, CI 단위 테스트 추가.
- 게임성: `firstSticker.ts` 첫 스티커 목표 완화, 인형뽑기 그림+낱말 카드/힌트,
  회전목마 실제 탑승 표시 좌표/자동 흡착/감속, `touch.ts` 공통 46px 허용 범위,
  HUD 음성 다시 듣기, 마트·요리 되돌리기, `IdleAssistant` 3초/6초 도움.
- 감성/시청각: 영어 내장 음성 240개(총 480개), 설정 4항목(음악/효과음/목소리/언어),
  공용 `StickerCelebration`, `parkMap.ts` 역할별 퍼레이드 연출·방문객·성 깃발·합류
  배너, `DrawingStore.ts` 그림 보관함(최대 8장).
- 성능/구조: `gameAssets.json` 게임별 이미지 지연 로딩과 여행객 지연 로딩,
  `fireFxTextures.ts`/`fireFxBatch.ts`, `bumperTextures.ts`/`bumperDriver.ts`,
  `hospitalReward.ts`, `trainSceneParts.ts`, `clawData.ts`, `songs.ts` 분리,
  `MiniGameDefinition.marcher`와 `gameScenes.ts` 등록 단일화, `speech/manifest.json`
  stable ID 27개와 `Voice.speakId/followId`, `Diagnostics.ts`(`?diag=1`),
  `.github/workflows/android-release.yml` 릴리스 AAB 빌드.
- 자동 테스트 60건. 실제 Android 기기 30분 이상 장시간 플레이·메모리·FPS 검증은
  릴리스 체크리스트 §10에 따라 `?diag=1&perf=low`로 수행해야 한다.
