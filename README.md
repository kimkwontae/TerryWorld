# 태리월드

만 3세 어린이를 위한 오프라인 놀이동산 미니게임 모음입니다.
Phaser 3 + TypeScript + Vite로 개발하고, Capacitor로 Android에
패키징합니다.

## 언어 설정

놀이동산 오른쪽 위 설정이나 게임 중 일시 정지 메뉴에서 **English** 또는 **한국어**를 누릅니다.
언어는 기기에 저장되며 게임 진행 상태와 스티커는 그대로 유지됩니다.
기차의 숫자와 태리마트의 상품명, 금액 읽기는 선택한 언어의 기기 음성을 사용합니다.

## 새로 열린 3D 놀이 두 가지

[놀이동산 세 번째 화면](docs/screenshots/park-3.png)에서 해바라기와 소방차를 고를 수 있습니다. 두 게임 모두 시간제한 없이 놀 수 있고, 처음 수확하거나 불을 모두 끄면 각각 스티커를 받습니다. 실시간 3D 놀이에는 WebGL 2가 필요합니다.

### 식물원 가꾸기

![여섯 칸에 자란 딸기와 해바라기, 당근, 수박, 튤립, 옥수수](docs/screenshots/garden.png)

- 아래 화살표로 식물 14종을 둘러보세요. 그림을 빈 흙으로 끌거나 그림과 빈 흙을 차례로 누르면 심을 수 있습니다.
- 분무기를 끌어 물을 줍니다. 심은 곳을 누르면 분무기가 알아서 물을 주고 구름을 누르면 모든 칸에 비가 내립니다.
- 반짝이는 식물을 누르거나 땅속 작물을 위로 뽑으세요. 수확한 식물은 [식물 도감](docs/screenshots/garden-book.png)에 남고 바로 다시 심을 수 있습니다. 도감의 그림을 누르면 이름과 자라는 순서를 알 수 있습니다.
- 여섯 칸의 진행 상태와 도감은 기기에 저장됩니다. 쉬는 동안 식물이 시들거나 사라지지 않습니다.

### 소방차 출동

![소방관이 공원 나무에 물을 뿌리는 모습](docs/screenshots/fire.png)

- 사이렌이 울리고 차고 문이 열리면 화면을 꾹 눌러 [소방차를 운전](docs/screenshots/fire-drive.png)하세요. 손가락을 좌우로 움직이면 방향이 바뀌고 손을 떼면 감속해 멈춥니다. 길을 따라가도록 조향을 돕고 목적지에 도착하면 자동으로 주차합니다.
- 불꽃을 길게 누르거나 손가락을 옮겨 물을 뿌리세요. 바람개비와 화단에도 물을 뿌려 보세요.
- 불을 모두 끄면 마을 사람들이 손을 흔들며 환호합니다. 공원부터 마을의 큰 집까지 여섯 곳을 돌며 불꽃이 한 개에서 네 개까지 늘어납니다.

## 태리마트

놀이동산 두 번째 화면의 카트를 누릅니다. 엄마의 쪽지 양쪽 화살표로 심부름 11개 중 하나를 고르거나 자유 놀이를 시작할 수 있습니다.

![과일 파티 심부름](docs/screenshots/mart.png)

- 쪽지 그림을 누르면 이름을 읽고 해당 매대로 이동합니다. 좌우로 밀거나 카트를 움직여도 매대가 바뀝니다.
- 상품을 누르거나 장바구니로 끌어 담습니다. 한번 담은 물건은 그대로 유지됩니다. 과일과 채소를 저울로 옮기거나 빵집 집게로 물건을 집어 보세요.
- [계산대](docs/screenshots/mart-scan.png)에서 물건을 하나씩 찍고 돈을 냅니다. 거스름돈은 자동으로 지갑에 들어갑니다.
- [영수증](docs/screenshots/mart-receipt.png)을 누르거나 아래로 당기면 바로 스티커를 받습니다. 레시피에 필요한 재료가 모이면 요리교실에서 그 음식부터 만들 수 있습니다.
- 가격과 무게는 놀이용 예시입니다. 단계별로 사용할 수 있는 돈이 다르며 자유 놀이에서는 100원, 500원, 1,000원, 5,000원을 쓸 수 있습니다.

## 놀이동산과 게임 추가

![놀이동산 첫 화면](docs/screenshots/park.png)

[두 번째 화면 보기](docs/screenshots/park-2.png)

화살표를 누르거나 좌우로 밀어 한 페이지에 최대 여섯 개씩 둘러봅니다. 게임에서 돌아오면
보던 페이지가 유지됩니다. 모은 스티커는 위쪽 별을 눌러 열 장씩 볼 수 있습니다.
한글과 영어에 쓰는 나눔스퀘어라운드 Bold는 `public/assets/park`에, 게임 그림은 `public/assets/toy`에 있습니다.

- 동물농장에서는 먹이를 동물에게 끌어 주며 각각 좋아하는 먹이를 찾습니다.
- 아쿠아리움에서는 새우를 물고기에게 끌어 줍니다. 한 마리를 크게 키우면 완료됩니다.
- 인형뽑기는 목표 그림에 맞는 단어를 세 개 중에서 고릅니다. 과일, 동물, 탈것, 사람을 열 개씩 뽑습니다.
- 기차여행에서는 12명의 승객을 원하는 객차에 끌어다 태웁니다. 창문을 누르거나 승객을 끌어내리면 하차합니다.

![기차여행 승객과 객차](docs/screenshots/train.png)

새 게임은 `src/game/createGameConfig.ts`에 장면을, `src/data/games.ts`의
`MINI_GAMES`에 표시 정보와 `stickerLabel`을 등록합니다. 새 아이콘은
[그림 제작 가이드](docs/ASSET_GUIDE.md)에 따라 등록합니다. 허브와 스티커 앨범은 등록 순서대로 자동으로
페이지를 나눕니다. 기존 저장 기록을 유지하려면 게임 ID를 바꾸지 마세요.
완료 시 같은 ID를 `ResultScene`으로 넘기면 스티커가 지급됩니다.

## 개발 이력

- Phase 0: 환경 조사 및 문서화 완료
- Phase 1: Phaser/Vite/TypeScript 기반 구성 완료
- Phase 2: 놀이동산 허브 및 Scene 전환 완료
- Phase 3: 동물농장 프로토타입 완료
- Phase 4: 범퍼카 프로토타입 완료
- Phase 5: 기차여행 프로토타입 완료
- Phase 5.5: 아쿠아리움 프로토타입 완료
- Phase 5.6: 인형뽑기 프로토타입 완료 (단계별 10종)
- Phase 6: 공통 설정/일시정지/저장/보상 기초 완료
- Phase 7: 실제 에셋 교체 완료 (Fluent Emoji 3D, Kenney Toon/Isometric/Fish)
- Phase 8: Capacitor Android 프로젝트/디버그 APK 워크플로 완료
- Phase 9: 교육 게임 4종(요리교실/블록/그림그리기/연주회)과 9개 카드 허브 확장 완료
- Phase 11: Three.js 3D 레이어와 3D 범퍼카 추가, 기존 2D 범퍼카 제거
- Phase 10: 에셋 재생성, 공통 하늘/아이콘 벡터화, 입력·리사이즈 안정화 완료
  (`docs/DECISIONS.md` D-037~D-042)
- Phase 12: 10번째 미니게임 `상상공장`(빨간 버튼 8종 이벤트) 추가,
  허브/스티커 4열 대응, 후속 게임 계획(`docs/plans/`) 수립
- Phase 13: `동물병원`(도구 6종 동물 치료) 추가
- Phase 14: 피드백으로 `상상공장`·`부수기 대왕` 제거, 미니게임 10개
  구성(`동물병원` 유지), 허브 카드 10개·스티커 10개 4열 배치
- Phase 15: `동물병원` 증상·필요 도구 말풍선/강조 가이드와 진료실·도구
  이미지 개선, 장면을 6개 모듈로 리팩토링
- Phase 16: 아픈 부위 표시를 반투명 원 하나로 단순화(내부 도형 제거)
- Phase 17: 동물병원 치료 도구를 논리적인 6종(반창고·얼음주머니·휴지·
  물컵·빗·칫솔)으로 교체하고 증상-치료 연결 수정

- Phase 18: 놀이동산과 공통 UI 개편, 동물농장·아쿠아리움·인형뽑기 놀이 방식 변경
- Phase 19: 세 게임의 기존 규칙 복원, 기차여행 기관차·객차와 승객 12명 교체
- Phase 20: 놀이동산과 게임 전체에 입체 모형, 아이소메트릭 배경, 새 범퍼카 적용

공원과 실내외 놀이 공간은 같은 3D 모형과 조명으로 렌더링한 WebP를 씁니다.
태리 가족, 동물, 물고기, 음식, 악기, 기차와 승객도 같은 제작 도구로 만들었습니다.
범퍼카, 식물원 가꾸기, 소방차 출동은 Three.js로 모형과 움직임을 실시간으로 그립니다.
음악과 효과음은 OpenGameArt와 Kenney의 CC0 음원입니다.

설정 화면의 `라이선스` 버튼에서 주요 라이선스를 확인할 수 있습니다.

요리교실은 그림 레시피와 재료 매칭, 블록 쌓기는 Matter.js 물리,
그림그리기는 CanvasTexture 드로잉, 연주회는 Web Audio 신디사이저를,
동물병원은 도구로 동물을 고치는 역할놀이를 사용합니다. 기기 화면 비율에 맞춰 좌우 검은 여백 없이 채우는 몰입형 전체화면,
뒤로가기 두 번 확인 후 종료, 부모용 `화면 고정`(Android screen pinning)을
지원합니다.

## 음악/효과음

배경음과 효과음은 OpenGameArt와 Kenney의 CC0 음원을 OGG로 변환해
사용합니다. 장면마다 다른 배경음이 재생되고, 설정에서 음악/효과음을
끌 수 있습니다. 모든 음원의 출처와 라이선스는 `licenses/`와
`public/licenses/`에 기록되어 있습니다.

## 화면 비율/폴더블

기기 화면 비율이 바뀌어도 1280x720 안전 영역은 중앙에 유지되고,
남는 영역은 장면별 배경으로 채웁니다. 폴더블 내부/외부 화면 전환과
멀티윈도우 리사이즈 시 게임 월드, 카메라, 입력 경계를 다시 계산합니다.

## APK 업데이트

APK는 저장소에 포함된 고정 디버그 서명 키로 빌드되고, 워크플로 실행
번호로 `versionCode`가 올라갑니다. 서명 키가 바뀐 최초 한 번만 기존
앱을 삭제한 뒤 설치하면, 이후에는 새 APK를 기존 앱 위에 바로
업데이트할 수 있습니다. 이 키는 디버그 배포용이며 Google Play 업로드
키로 사용하지 않습니다.

## 개발 명령

이 Termux 환경에는 `/usr/bin/env`가 없어서 `npm run` 스크립트가
Node 경로를 직접 지정합니다. 일반 Linux/Alpine(Acode Terminal 등)에서도
Node가 PATH에 있으면 그대로 동작합니다.

```bash
npm install
npm run typecheck
npm run build
npm run dev -- --host 0.0.0.0
```

검증한 도구 버전: Node 22.23.5, npm 10.9.1, TypeScript 5.9.3,
Vite 6.4.6, Phaser 3.90.0, Python 3.12.16.

## 전체화면

놀이동산 허브 우측 상단의 전체화면 아이콘을 누르면 브라우저
전체화면으로 전환됩니다. Android APK로 설치하면 앱 자체가 가로
전체화면으로 실행됩니다.

## APK 설치 파일 만들기

Termux에는 Android SDK/Java가 없어서 이 기기에서 APK를 직접 빌드할
수 없습니다. 대신 `android/` Capacitor 프로젝트와 GitHub Actions
워크플로를 준비해 두었습니다.

1. 저장소를 GitHub에 push합니다.
2. GitHub의 **Actions → Android Debug APK → Run workflow**를 실행합니다.
3. 완료 후 `terri-amusement-debug-apk` artifact를 내려받아
   `app-debug.apk`를 Android 기기에 설치합니다.

로컬에 Android Studio/Android SDK가 있다면 다음으로 빌드할 수 있습니다.

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

디버그 APK는 테스트 설치용입니다. Play Store 제출용 AAB는 별도 서명
키와 릴리스 빌드 설정이 필요합니다.

## 검증

정적 검사·빌드 (2026-12-14, Alpine 3.21 + Node 22.23.5에서 재실행):

```text
npm run typecheck                통과
npm run build                    통과 (4.54s)
dist/index.html                  1.05 kB │ gzip:   0.55 kB
dist/assets/index-*.css          1.26 kB │ gzip:   0.67 kB
dist/assets/index-*.js       1,666.30 kB │ gzip: 391.19 kB
npx cap sync android             통과 (Java 불필요)
python3 .../openrouter/selftest.py   통과
vite dev server                  HTTP 200
```

기능 스모크 테스트(2026-11~12, Android 17 기기의 headless Firefox 160.0.1,
1280×720): 9개 게임 타일 허브, 동물농장 8종 동물/8종 먹이,
범퍼카 3D 아레나/주인공/조향, 기차여행 승객 12명/객차 4칸,
아쿠아리움 먹이 반응/광원/물고기 성장/결과, 요리 성공/실패,
블록 물리/성공, 그림 드로잉/스탬프, 연주회 노래 3곡 완성/보상, 일시정지/재개,
홈 복귀, 설정, 스티커 저장 및 새로고침 후 유지. 파스텔 아이소메트릭
배경과 부드러운 그림자는 허브·동물농장·범퍼카·기차여행·아쿠아리움·
설정·일시정지 화면 스크린샷으로 확인했습니다.

자세한 기록은 `docs/TESTING.md`를 참고하세요. Chrome WebView,
실제 손가락 터치, 오디오 출력, FPS, Android AAB 빌드는 아직
검증하지 않았습니다.

## 브랜치

- `main` — 현재 배포 기준
- `feature/threejs-3d` — Phaser UI 뒤에 투명 Three.js 렌더러를 두고
  아쿠아리움을 3D로 전환한 실험 브랜치 (미병합, 실기기 WebGL 검증 대기)

## 문서

- `HANDOFF.md` --- 최종 구현 인수인계서 (다른 에이전트/개발자용)
- `DEVELOPMENT_PLAN.md` --- 제품 요구사항 및 구현 순서 (SSOT)
- `docs/ENVIRONMENT.md` --- Termux/Android 개발 환경 기록
- `docs/DECISIONS.md` --- 주요 기술 결정 기록
- `docs/TESTING.md` --- 실제 실행한 검증 기록
- `docs/RELEASE_TEST_CHECKLIST.md` --- 배포 전 실제 기기 테스트 체크리스트
- `docs/ASSET_GUIDE.md` --- 실제 에셋 제작/교체/라이선스 기준
- `THIRD_PARTY_NOTICES.md` --- 배포용 제3자 라이선스 고지
- `licenses/` --- 오픈소스 라이선스 원문

## Android 빌드 전략

Termux에서는 웹 빌드와 타입 검사를 수행합니다. Android SDK/Gradle
네이티브 빌드는 GitHub Actions 또는 별도 Linux/Windows 빌드 머신에서
수행하는 것을 전제로 합니다. 자세한 내용은 `docs/DECISIONS.md`를
참고하세요.
