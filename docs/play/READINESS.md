# 태리월드 Android 내부 테스트 준비 현황

대상은 `com.terri.amusement`의 한국어·영어 버전이다. 태리월드 11종과 태리자니아 8종을 포함한다. 다음 단계는 **서명된 internal AAB로 Play 내부 테스트**다. 이 문서는 실기기 테스트나 공개 출시 승인을 대신하지 않는다.

## 광고 전용 버전

- 19가지 놀이와 보상은 모두 무료다. 인앱 구매가 없고 광고는 공통 결과 화면의 하단에 한 개만 표시한다. 설정과 보호자 메뉴에는 배너가 없다.
- 웹 테스트에서는 한·영 개인정보 처리방침, 결과 횟수, 광고 중단 조건을 검사한다. Android 빌드에서는 3분 간격, 요청 후 2초 제한, 터치 중단 조건을 단위 테스트한다. 병합 권한과 APK·AAB 안의 결제 권한 및 SDK 흔적도 검사한다.
- [Android Debug APK](https://github.com/kimkwontae/TerryWorld/actions/workflows/android-debug.yml)의 해당 커밋 결과를 확인한다. 실기기에서 배너 표시, 저장 유지, 화면 회전, 네트워크 전환, 기존 19개 게임 플레이를 점검해야 한다.
- [스토어 자료](STORE_KO.md)는 새 광고 전용 문안을 사용한다. 아이콘 512×512, 그래픽 1024×500, 스크린샷 후보 6장 1280×720은 제출 버전과 대조한다.

## 내부 테스트 진행 순서

1. [Play Console](https://play.google.com/console/)에서 기존 앱 유무, 업로드 인증서와 사용한 최대 버전 코드를 확인한다. 신규 앱도 패키지명과 업로드 키 백업을 먼저 점검한다.
2. [저장소 Actions 설정](https://github.com/kimkwontae/TerryWorld/settings/secrets/actions)에 [서명 비밀 값 4개](../../README.md#apk-설치-파일-만들기)가 있는지 확인한다. 저장소의 디버그 키는 사용하지 않는다.
3. [Android Release AAB](https://github.com/kimkwontae/TerryWorld/actions/workflows/android-release.yml)에서 `main`, `ads_mode=internal`, `check_only=true`로 먼저 실행한다. **Verify signed outputs**가 생략되면 서명이 확인되지 않은 상태다. 성공한 디버그 작업과 미서명 검사는 Play 제출 근거로 사용할 수 없다.
4. 동일 커밋에서 `check_only=false`와 Play에 사용하지 않은 더 큰 `version_code`를 입력한다. **Verify signed outputs**가 성공하면 요약의 커밋, 모드, 버전, SHA-256과 `terri-amusement-release`의 `app-release.aab`를 함께 보관한다. 이 작업은 Play에 자동 제출하지 않는다.
5. [내부 테스트와 배너](README.md#2-내부-테스트와-배너)에 따라 배포한다. [실기기 점검표](../RELEASE_TEST_CHECKLIST.md)를 기록한다. 디버그판과 서명이 다르므로 기존 기록이 있는 앱을 삭제하지 않는다.

## 공개 출시 전 남은 항목

- **기기** — 실제 Play 설치본에서 비행기 모드 시작과 19개 게임 완주, 화면 전환과 복귀, 오디오, 업데이트 후 저장 유지, 결과 배너 위치와 노출 간격을 확인한다.
- **운영** — 앱 지원 이메일, 공개 처리방침, 음성과 이미지 등의 배포 권리 증빙, 판매 국가와 동의 요건, 아동 대상 광고 설정, 데이터 보안 및 콘텐츠 등급 응답을 확정한다. [가족 정책](https://support.google.com/googleplay/android-developer/answer/9893335?hl=ko)과 [대상 API 요건](https://support.google.com/googleplay/android-developer/answer/11926878?hl=ko)을 제출 시 다시 확인한다.
- **수익화** — [AdMob 앱과 배너 설정](README.md#3-admob-설정)과 실광고 모드의 서명 빌드를 별도로 확인한다. 실광고에는 `ADMOB_APP_ID`와 `ADMOB_RESULT_ID`가 필요하다. 테스트에는 실제 ID를 쓰지 않는다.
