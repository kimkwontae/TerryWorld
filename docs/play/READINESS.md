# 태리월드 Android 내부 테스트 준비 현황

대상은 `com.terri.amusement`의 한국어·영어 버전이다. 태리월드 11종과 태리자니아 8종을 포함한다. 다음 단계는 **서명된 internal AAB로 Play 내부 테스트**다. 이 문서는 실기기 테스트나 공개 출시 승인을 대신하지 않는다.

## 이번 점검에서 확인한 범위

| 항목 | 확인 결과 |
| --- | --- |
| 설치 및 빌드 | Windows, Node 24에서 잠금 파일로 재설치했다. npm audit 보고 0건, 테스트 123개 통과, TypeScript 검사, Vite 배포 빌드와 Capacitor 동기화 성공 |
| 게임 진입 | 개발 서버에서 Edge 1280×720, 소프트웨어 WebGL 2와 WebGL 비활성 조건으로 각각 19개 장면에 직접 진입했다. 터치로 일시정지 → 재개 → 일시정지 → 지도 복귀를 확인했다. 시설 선택이나 게임 완주는 별도로 확인해야 한다. |
| 배포 화면 | Edge에서 배포본을 열고 설정, 한·영 개인정보 처리방침 각 3쪽, 보호자 문제 화면 열기와 닫기, 새로고침 후 영어 유지를 확인했다. 해당 경로에서 외부 HTTP 요청이나 페이지 오류는 관찰되지 않았다. Android 네이티브 광고·결제 통신은 별도다. |
| 오프라인 파일 | 배포 파일 1,000개가 Android 동기화 폴더와 바이트 단위로 일치했다. Edge에서 WebP 342개, MP3 589개, OGG 27개를 모두 디코딩했다. |
| 스토어 자료 | [한국어 등록 문안](STORE_KO.md)의 아이콘 512×512, 그래픽 1024×500, 스크린샷 후보 6장 1280×720을 확인했다. 제출 버전과 기기별 화면 대조가 남았다. |

## 내부 테스트 진행 순서

1. [Play Console](https://play.google.com/console/)에서 기존 앱 유무, 업로드 인증서와 사용한 최대 버전 코드를 확인한다. 신규 앱도 패키지명과 업로드 키 백업을 먼저 점검한다.
2. [저장소 Actions 설정](https://github.com/kimkwontae/TerryWorld/settings/secrets/actions)에 [서명 비밀 값 4개](../../README.md#apk-설치-파일-만들기)가 있는지 확인한다. 저장소의 디버그 키는 사용하지 않는다.
3. [Android Release AAB](https://github.com/kimkwontae/TerryWorld/actions/workflows/android-release.yml)에서 `main`, `ads_mode=internal`, `check_only=true`로 먼저 실행한다. **Verify signed outputs**가 생략되면 서명이 확인되지 않은 상태다. 성공한 디버그 작업과 미서명 검사는 Play 제출 근거로 사용할 수 없다.
4. 동일 커밋에서 `check_only=false`와 Play에 사용하지 않은 더 큰 `version_code`를 입력한다. **Verify signed outputs**가 성공하면 요약의 커밋, 모드, 버전, SHA-256과 `terri-amusement-release`의 `app-release.aab`를 함께 보관한다. 이 작업은 Play에 자동 제출하지 않는다.
5. [내부 테스트 및 상품 설정](README.md#2-내부-테스트와-결제)에 따라 배포한다. 라이선스 테스터의 테스트 결제 수단을 확인하고 [실기기 점검표](../RELEASE_TEST_CHECKLIST.md)를 기록한다. 디버그판과 서명이 다르므로 기존 기록이 있는 앱을 삭제하지 않는다.

## 공개 출시 전 남은 항목

- **기기** — 실제 Play 설치본에서 비행기 모드 시작과 19개 게임 완주, 화면 전환과 복귀, 오디오, 업데이트 후 저장 유지, 광고 위치, 구매·취소·대기·환불·복원을 확인한다.
- **운영** — 앱 지원 이메일, 공개 처리방침, 음성과 이미지 등의 배포 권리 증빙, 판매 국가와 동의 요건, 아동 대상 광고 설정, 데이터 보안 및 콘텐츠 등급 응답을 확정한다. [가족 정책](https://support.google.com/googleplay/android-developer/answer/9893335?hl=ko)과 [대상 API 요건](https://support.google.com/googleplay/android-developer/answer/11926878?hl=ko)을 제출 시 다시 확인한다.
- **수익화** — 현재는 기기에서 Play 구매 내역을 조회한다. 서버 검증은 구현하지 않았다. 광고 제거 상품 `remove_ads`의 가격과 판매 상태, [AdMob 앱과 배너 설정](README.md#3-admob-설정), 실광고 모드의 서명 빌드를 별도로 확인한다. 내부 테스트에서는 실광고 ID를 쓰지 않는다.
