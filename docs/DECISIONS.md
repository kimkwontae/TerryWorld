# 결정 기록 (Decision Log)

## D-001. Termux에서는 웹 빌드, Android AAB는 원격 빌드

- 날짜: 2026-11-27
- 상태: 채택
- 배경: 현재 환경은 Android 17 / aarch64 Termux이며 Java, Gradle,
  Android SDK가 설치되어 있지 않다. Termux 저장소에 `openjdk-17`과
  `gradle`은 있지만 Android SDK 계열 패키지는 확인되지 않았다.
- 결정: Termux에서는 Vite 웹 빌드와 TypeScript 검사만 수행한다.
  Capacitor Android 동기화 및 AAB 빌드는 GitHub Actions 또는 별도
  Linux/Windows 빌드 머신에서 수행한다.
- 이유: 검증되지 않은 네이티브 툴체인을 억지로 구성하는 것보다,
  재현 가능한 원격 빌드가 안전하고 유지보수하기 쉽다.
- 후속 작업: Phase 8에서 GitHub Actions workflow와 서명 비밀 관리
  절차를 작성한다.

## D-002. 첫 구현은 임시 도형/이모지 에셋으로 진행

- 날짜: 2026-11-27
- 상태: 채택
- 배경: 개발 계획서는 실제 그래픽 교체 전에 게임 플레이를 먼저
  검증하도록 요구한다.
- 결정: Phase 1~6은 Phaser Graphics, 도형, 이모지 텍스트, Web Audio
  합성음으로 구현한다. 외부 이미지/음원은 사용하지 않는다.
- 이유: 에셋 라이선스와 다운로드 의존성 없이 오프라인 프로토타입을
  먼저 완성하고, Phase 7에서 실제 에셋으로 교체하기 위해서다.

## D-003. 저장소는 IndexedDB 우선 + localStorage 미러

- 날짜: 2026-11-27
- 상태: 채택
- 배경: 개발 계획서는 IndexedDB 우선, Capacitor Preferences는 설정값
  용도로 지정한다. 그러나 Capacitor WebView와 일부 브라우저에서
  IndexedDB가 차단될 수 있다.
- 결정: `SaveManager`는 IndexedDB를 우선 사용하고, 실패하면
  localStorage로 폴백한다. 저장 데이터는 메모리에 캐시해 Scene에서
  동기적으로 읽는다. 설정/보상 저장 시 IndexedDB와 localStorage에
  함께 기록한다.
- 이유: 부팅 시 비동기 로드가 필요하지만, 게임 중에는 동기 접근이
  필요하다. 두 저장소를 함께 사용해 WebView 호환성과 복구 가능성을
  확보한다.
- 후속 작업: 실제 기기에서 IndexedDB 동작을 확인하고, 필요하면
  Capacitor Preferences 플러그인을 설정값 전용으로 추가한다.

## D-004. 공통 일시정지/설정은 오버레이 Scene으로 분리

- 날짜: 2026-11-27
- 상태: 채택
- 배경: 각 미니게임 Scene에 일시정지 UI를 중복 구현하면 정리 로직이
  어긋나기 쉽다.
- 결정: `PauseScene`과 `SettingsScene`을 반투명 오버레이 Scene으로
  두고, 게임 Scene은 `scene.pause()` 후 오버레이를 `launch`한다.
- 이유: 게임 Scene의 타이머/물리/트윈을 한 번에 멈추고, 재개/홈 복귀
  동작을 한 곳에서 관리할 수 있다.
- 후속 작업: 실제 기기에서 앱 백그라운드 전환 시 오버레이 동작 확인.

## D-005. 입력은 "터치 지점 방향으로 이동" 방식 우선

- 날짜: 2026-11-27
- 상태: 채택 (실기기 테스트 후 변경 가능)
- 배경: 개발 계획서는 화면 중앙 기준 조작과 가상 조이스틱 모두
  가능하도록 입력 시스템을 분리하라고 요구한다.
- 결정: 범버카는 플레이어 차량에서 터치 지점으로 향하는 방향 벡터로
  가속한다. 손을 떼면 감속한다. 조이스틱 방식은 `TouchSteerInput`
  모듈로 분리해 추후 교체할 수 있게 한다.
- 이유: 3세 어린이가 화면 아무 곳이나 눌러 차를 움직일 수 있어
  진입 장벽이 낮다.
- 후속 작업: 실제 기기에서 조작감을 보고 가상 조이스틱으로 교체 여부
  결정.

## D-006. Termux npm 스크립트는 Node 경로를 직접 지정

- 날짜: 2026-11-27
- 상태: 채택
- 배경: 이 Termux 환경에는 `/usr/bin/env`가 없어
  `node_modules/.bin`의 `#!/usr/bin/env node` 스크립트가 실패한다.
- 결정: `package.json` 스크립트에서 `node ./node_modules/...` 형태로
  실행한다.
- 이유: root 권한 없이 `/usr/bin/env` 심볼릭 링크를 만들 수 없고,
  termux-exec의 shebang 우회에 의존하지 않아 재현성이 높다.
- 후속 작업: 다른 Termux 기기에서도 동일하게 동작하는지 확인.

## D-007. 기기 브라우저 검증은 headless Firefox로 수행

- 날짜: 2026-11-27
- 상태: 채택 (임시 검증 수단)
- 배경: Android Chrome은 설치되어 있지만 Termux에서 `screencap`을
  실행할 권한이 없어 화면 캡처 기반 검증이 불가능했다.
- 결정: Termux의 Firefox 160.0.1을 `--headless --screenshot`으로
  실행해 1280×720 스크린샷을 확인한다. 입력은 합성 마우스 이벤트로
  재현한다.
- 이유: 같은 Android 기기에서 실제 브라우저 엔진으로 렌더링과
  Scene 전환을 확인할 수 있다.
- 한계: 실제 손가락 터치, Chrome WebView, 오디오 출력, FPS는
  검증하지 못한다. Phase 8에서 실제 기기 테스트로 보완한다.

