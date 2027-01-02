# 태리월드 Google Play 광고 전용 출시 안내

2027년 1월 2일 · Android · 패키지 `com.terri.amusement` · 대상 API 36

[내부 테스트 준비 현황과 서명 절차](READINESS.md) · [스토어 문안과 이미지](STORE_KO.md) · [개인정보 처리방침](../PRIVACY.md) · [기기 점검표](../RELEASE_TEST_CHECKLIST.md)

## 1. 소유자 계정과 앱 만들기

- [Play Console](https://play.google.com/console/)에서 [개발자 등록](https://support.google.com/googleplay/android-developer/answer/6112435?hl=ko)을 진행합니다. 계정 유형을 실제 소유자에 맞추고 등록비 25달러와 신원·기기 확인은 소유자가 처리합니다.
- 이미 앱이 있으면 기존 항목, 등록된 업로드 인증서와 사용한 버전 코드를 먼저 확인합니다. 새 앱이라면 [앱 만들기](https://support.google.com/googleplay/android-developer/answer/9859152?hl=ko)에서 한국어, 태리월드, 게임, 무료로 시작합니다. 패키지명은 영구적이므로 첫 등록 전에 확인합니다. 콘솔에서 패키지 소유권 확인이 나오면 해당 계정의 안내를 따릅니다.
- Android 앱 서명에는 Play 앱 서명을 사용하고 업로드 키는 따로 보관합니다. 새 키로 서명한 번들은 기존에 다른 업로드 키가 등록된 앱에 제출할 수 없습니다. 디버그 키를 출시 키로 사용하지 마세요. 최초 업로드 전 비공개 키와 암호를 각각 안전하게 백업하세요.

## 2. 내부 테스트와 배너

1. 서명 준비가 끝나면 [내부 테스트](https://support.google.com/googleplay/android-developer/answer/9845334?hl=ko)에서 `internal` 모드의 서명 AAB를 사용합니다. 디버그판과 서명이 다르므로 기존 기록이 있는 기기에서는 앱을 삭제하지 마세요. 비공개 테스트에도 샘플 광고를 사용합니다.
2. 놀이 완료 후 공통 결과 화면이 열리는 게임을 반복합니다. 첫 두 결과는 광고가 없고 3의 배수에서만 하단 배너를 요청할 수 있습니다. 직전 표시로부터 3분이 지나지 않거나 화면이 좁으면 건너뜁니다. 보상만 주고 계속 진행하는 게임은 이 횟수에 포함하지 않습니다.
3. 배너 요청 중 터치, 2초 이상 지연, 오프라인, 앱 전환이나 지도 복귀 때 광고가 갑자기 뜨지 않는지 확인합니다. 배너 자동 새로고침은 해제하세요. 광고를 직접 클릭하지 마세요.
4. 설정 → 보호자에서 오답과 정답, 완료한 놀이와 스티커 수, 한·영 개인정보 처리방침 열기와 복귀를 확인합니다. 보호자 메뉴에는 광고가 없습니다. 덧셈 문제는 법적 동의나 본인 확인 수단이 아닙니다.

## 3. AdMob 설정

1. [AdMob](https://admob.google.com/)에서 [아직 스토어에 게시하지 않은 Android 앱](https://support.google.com/admob/answer/9989980?hl=ko)으로 태리월드를 추가합니다. 앱 ID 하나와 결과 화면용 고정 배너 단위 하나를 만듭니다. 자동 새로고침을 해제합니다.
2. 아동 대상 설정·최대 콘텐츠 등급 G·광고 차단 설정을 확인합니다. 이 앱은 미디에이션, 전면·보상형 광고를 쓰지 않습니다. [가족 정책](https://support.google.com/googleplay/android-developer/answer/9893335?hl=ko)과 [인증된 SDK 버전](https://support.google.com/googleplay/android-developer/answer/9283445?hl=en)을 제출 때 다시 확인합니다.
3. AdMob에 표시되는 게시자별 인증 문구를 본인 소유 개발자 웹사이트의 루트 `/app-ads.txt`에 게시합니다. 스토어에 같은 웹사이트를 연결하고, 스토어에서 앱을 찾을 수 있게 되면 AdMob과 연결해 [사이트 인증과 광고 게재 준비 검토](https://support.google.com/admob/answer/14538460?hl=ko)를 완료합니다. GitHub 저장소의 일반 파일 URL은 도메인 루트가 아닙니다.
4. 실제 광고 전에는 판매 국가의 아동 개인정보·보호자 동의 및 광고 관련 요건을 검토합니다. 별도 동의가 필요한 지역은 이를 구현하기 전 배포에서 제외합니다. 이 버전에는 지역별 동의 관리 화면이 없습니다. 테스트 광고와 달리 실제 ID를 쓰는 빌드로 광고를 클릭해 시험하지 마세요.

## 4. 스토어 등록정보와 앱 콘텐츠

- [등록 문안 및 이미지](STORE_KO.md), 실제 지원 이메일과 [공개 개인정보 처리방침](https://github.com/kimkwontae/TerryWorld/blob/main/docs/PRIVACY.md)을 입력합니다. 로그아웃 상태에서 열리는지와 실제 문의처를 검토합니다.
- 실제 대상이 만 3세라면 만 5세 이하를 선택합니다. 광고 포함, 인앱 구매 없음, 게임 로그인 불필요를 반영합니다. 심사 접근 안내에 ‘설정 → 보호자 → 표시된 두 자리 덧셈 결과의 숫자를 왼쪽부터 입력’이라고 적습니다. 콘텐츠 등급에 경찰 추격·수갑·화재 등을 반영합니다.
- [데이터 보안 양식](https://support.google.com/googleplay/android-developer/answer/10787469?hl=ko)에 ‘수집 없음’을 그대로 사용하지 마세요. [광고 SDK의 공개 정보](https://developers.google.com/admob/android/privacy/play-data-disclosure)에 따라 IP 기반 대략적 위치, 앱 상호작용, 진단·비정상 종료 정보, 기기 또는 기타 ID, 광고·분석·부정 방지 목적과 공유 여부를 확인합니다. Android 광고 ID 권한은 병합 결과에서 제거합니다.
- 음성·그래픽·음원 배포 권리, 지원 이메일, 광고 표시, 출시 국가, 광고 SDK 동작을 실제 출시 빌드에 맞게 검토합니다.

## 5. 빌드와 공개

`main`에 푸시하면 디버그 APK와 미서명 internal AAB·APK를 검사합니다. 다운로드용 디버그 APK도 샘플 배너만 사용합니다. 별도 릴리스 작업은 기본적으로 검증만 합니다. 서명 파일을 받으려면 `check_only`를 해제하고 Play Console의 기존 최대 코드보다 큰 `version_code`를 직접 입력하세요. 워크플로는 Play의 코드 사용 이력을 조회하지 않습니다.

| 모드 | 결과 화면 배너 |
| --- | --- |
| 디버그, test, internal | Google 샘플 |
| live | 본인 광고 단위 1개 |

[Android Release AAB](https://github.com/kimkwontae/TerryWorld/actions/workflows/android-release.yml)에서 `ads_mode`를 선택합니다. GitHub Actions 저장소 변수에 `ADMOB_APP_ID`(~ 포함), `ADMOB_RESULT_ID`(/ 포함)를 설정합니다. 실제 ID가 없거나 게시자 번호가 다르면 live 빌드가 실패합니다. 서명은 [README](../../README.md)의 출시 설정을 따릅니다. 개인 키나 암호는 저장소와 채팅에 넣지 마세요.

로컬에서는 `npm ci`, `npm run cap:sync` 후 Android 디렉터리에서 `TERRI_ADS_MODE=internal VERSION_CODE=117 VERSION_NAME=1.0.117 ./gradlew :app:bundleRelease`를 실행합니다. 업로드 서명 설정이 없으면 산출물은 미서명입니다. 실광고 빌드는 `TERRI_ADS_MODE=live` 및 앞의 두 환경 변수를 사용합니다. 매번 Play에 올린 최대 코드보다 높은 새 정수로 변경합니다.

2023년 11월 13일 이후 만든 개인 개발자 계정이면 [비공개 테스트 요건](https://support.google.com/googleplay/android-developer/answer/14151465?hl=ko)을 확인하세요. 최소 12명이 연속 14일 이상 참여한 다음 프로덕션 액세스를 신청합니다. 내부 테스트만으로 대체되지 않습니다. 승인 후에도 실광고 빌드의 새로운 버전 코드, 배포 국가, 가격, 사전 출시 보고서와 정책 검토를 확인한 뒤 프로덕션에 제출합니다.
