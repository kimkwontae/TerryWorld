# 개발 환경 기록 (Phase 0)

조사 시점: 2026-11-27 (KST 기준 기기 날짜)

## 1. 기기 및 Termux

| 항목 | 실제 확인값 |
| --- | --- |
| 작업 디렉터리 | `/data/data/com.termux/files/home/terri-amusement` |
| OS / 커널 | Linux 6.6.127-android15-8-p87b1ce1-abogkiS938NKSUDDZJB-4k, aarch64 |
| Android 버전 | 17 |
| 기기 제조사 / 모델 | Samsung / SM-S938N |
| 지원 ABI | arm64-v8a |
| Termux APK 배포처 | GITHUB (`TERMUX_APK_RELEASE=GITHUB`) |
| Termux 버전 | 0.118.1 |
| Termux 패키지 관리자 | apt (debian) |
| Termux 저장소 | termux-main, tur, x11, root, glibc |
| tmux | 설치됨 (3.8) |

### 설치된 Termux 플러그인

- `com.termux.widget` versionCode 1000
- `com.termux.x11` versionCode 15

## 2. 개발 도구 버전

| 도구 | 확인 명령 | 결과 |
| --- | --- | --- |
| Node.js | `node --version` | v24.22.3 |
| npm | `npm --version` | 12.2.3 |
| Git | `git --version` | 2.56.1 |
| Python | `python --version` | 3.14.10 |
| tmux | `tmux -V` | tmux 3.8 |

## 3. Android 네이티브 빌드 가능성 조사

확인한 명령과 결과:

```text
ANDROID_HOME=            (비어 있음)
ANDROID_SDK_ROOT=        (비어 있음)
sdkmanager: not found
gradle: not found
java: not found
javac: not found
공통 Android SDK 디렉터리 없음
```

Termux 패키지 저장소 조사 결과:

- `openjdk-17` 패키지는 존재한다.
- `gradle` 패키지는 존재한다.
- `android-sdk` 계열 패키지는 검색되지 않았다.

즉, JDK와 Gradle 자체는 Termux에 설치할 수 있지만, Android SDK
Build-Tools/Platform-Tools 및 Android Gradle Plugin이 요구하는
x86_64 호스트 도구를 이 aarch64 Termux 환경에서 그대로 실행할 수
있다고 확인되지 않았다. 이번 Phase 0에서는 확인되지 않은 SDK/Gradle
설치를 무리하게 진행하지 않았다.

## 4. 빌드 전략

### Termux에서 수행할 작업

- Vite + TypeScript + Phaser 소스 개발
- `npm run typecheck`
- `npm run build`
- Vite 개발 서버를 같은 기기 브라우저에서 열어 터치/화면비 확인
  (`npm run dev -- --host 0.0.0.0`)

### 원격에서 수행할 작업

- Capacitor Android 프로젝트 동기화
- Android AAB/APK 빌드
- 실제 기기 설치 및 테스트

원격 빌드는 GitHub Actions 또는 별도 Linux/Windows 빌드 머신을
사용한다. 서명 키와 비밀번호는 저장소에 커밋하지 않고 GitHub Actions
secrets 또는 별도 비밀 저장소에 보관한다.

## 4.1 Termux npm 스크립트 실행 방식

이 Termux 환경에는 `/usr/bin/env`가 없고
`/data/data/com.termux/files/usr/bin/env`만 있다. npm 패키지의
`node_modules/.bin/*` 스크립트가 `#!/usr/bin/env node`를 사용하면
실행되지 않는다. 이를 피하기 위해 `package.json`의 스크립트는
다음처럼 Node 실행 파일을 직접 지정한다.

```json
{
  "scripts": {
    "dev": "node ./node_modules/vite/bin/vite.js",
    "build": "node ./node_modules/typescript/bin/tsc --noEmit && node ./node_modules/vite/bin/vite.js build",
    "typecheck": "node ./node_modules/typescript/bin/tsc --noEmit"
  }
}
```

## 4.2 브라우저 스모크 테스트 환경

- Firefox 160.0.1 (Termux 설치 바이너리)
- `--headless --screenshot`으로 1280×720 화면 캡처
- Chrome Android는 설치되어 있으나 `screencap` 권한이 없어
  화면 캡처 기반 자동 검증에는 사용하지 못했다.
- 자세한 결과는 `docs/TESTING.md`에 기록한다.

## 5. tmux 운용

```bash
tmux new -s terri
tmux attach -t terri
tmux ls
```

권장 pane:

1. 코딩 에이전트
2. 개발 서버 / 빌드 / 테스트
3. Git 상태, 로그, 문서

## 6. 아직 확인하지 않은 것

- 실제 Android 기기(또는 에뮬레이터)에서의 터치, 가로 고정, WebView
  오디오 정책, 성능(FPS)은 아직 측정하지 않았다.
- Termux에서 Android SDK/Gradle 네이티브 빌드가 성공하는지 확인하지
  않았다. 현재 전략은 원격 빌드다.
- GitHub Actions workflow는 Phase 8에서 작성한다.


## 7. 릴리스 빌드 환경 (2026-12-25 추가)

- 로컬 Termux에서는 계속 `npm test`, `npm run typecheck`, `npm run build`만 수행하고
  Android 빌드는 GitHub Actions에서 진행한다.
- 디버그 APK: `.github/workflows/android-debug.yml`이 `main` 푸시마다 단위 테스트 →
  웹 빌드 → Capacitor sync → `assembleDebug` → 서명/버전 검증 → 아티팩트 업로드.
  버전은 `versionName=1.0.<run_number>`, `versionCode=<run_number>`.
- 릴리스 AAB/APK: `.github/workflows/android-release.yml`을 수동 실행한다.
  `package.json`의 버전(현재 1.0.0)과 실행 번호를 기본값으로 사용하며 입력값으로
  덮어쓸 수 있다. 테스트·웹 빌드 후 `bundleRelease`와 `assembleRelease`를 만들고
  `apksigner`/`jarsigner`로 서명을 확인해 `terri-amusement-release` 아티팩트로 올린다.
- 필요한 GitHub Actions secrets:
  - `ANDROID_RELEASE_KEYSTORE_BASE64`: PKCS12/JKS 업로드 키스토어 base64
  - `ANDROID_RELEASE_STORE_PASSWORD`
  - `ANDROID_RELEASE_KEY_ALIAS`
  - `ANDROID_RELEASE_KEY_PASSWORD`
- 워크플로가 `android/release.keystore`와 임시 `android/keystore.properties`를
  실행 중에만 생성한다. 저장소에 업로드 키나 비밀번호를 커밋하지 않는다.
- 실제 기기 장시간 검증은 디버그/릴리스 APK에서 `?diag=1&perf=low`를 붙여
  FPS·텍스처 수·JS heap을 확인하고 `docs/RELEASE_TEST_CHECKLIST.md` §10에 기록한다.
