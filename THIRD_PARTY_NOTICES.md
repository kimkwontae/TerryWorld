# Third-Party Notices

이 문서는 배포 시 함께 제공해야 하는 제3자 소프트웨어 및 에셋 고지다.
전체 라이선스 원문은 `licenses/` 폴더에 보관한다.

## 1. 프로젝트 코드 및 원본 에셋

- 프로젝트: 태리월드 (`terri-amusement`)
- Copyright © 2026 kimkwontae. All rights reserved.
- 현재 게임 코드와 Phaser Graphics로 그린 도형은 프로젝트 원본이다.
- 한국어·영어 안내 MP3 589개와 환경음 7개, 2027년 1월에 추가한 효과음 40개는 OpenAI Sound로 생성한 뒤 프로젝트에서 편집했다. 파일 목록과 검증 범위는 [음원 작업 기록](docs/AUDIO.md)에 정리했다.
- 롤러코스터 탑승객 환호성 3종(`assets/audio/sfx/coaster-{hill,drop,loop}.ogg`)과 야간 폭죽 소리(`assets/audio/sfx/firework.ogg`)는 OpenAI Sound로 생성해 편집했다. 배경음과 기존 효과음의 CC0 출처는 아래에 기록한다.
- 시스템 이모지(🐄, 🚂, 🐠 등)는 운영체제가 렌더링하는 글리프이며,
  앱에 이미지 파일로 재배포되지 않는다. 최종 배포 전에는 자체 제작
  또는 CC0 에셋으로 교체하는 것을 권장한다.

## 2. 오픈소스 소프트웨어

| 패키지 | 버전 | 라이선스 | 라이선스 원문 |
| --- | --- | --- | --- |
| Phaser | 3.90.0 | MIT | `licenses/phaser-MIT.txt` |
| Three.js | 0.187.0 | MIT | `licenses/three-MIT.txt` |
| @capacitor/core | 8.6.3 | MIT | `licenses/capacitor-core-MIT.txt` |
| @capacitor/android | 8.6.3 | MIT | `licenses/capacitor-android-MIT.txt` |
| @capacitor/cli | 8.7.2 | MIT | `licenses/capacitor-cli-MIT.txt` |
| Vite | 6.4.6 | MIT | `licenses/vite-MIT.txt` |
| TypeScript | 5.9.3 | Apache-2.0 | `licenses/typescript-Apache-2.0.txt` |
| @types/node | 26.6.11 | MIT | `licenses/types-node-MIT.txt` |

### Android

- Google Mobile Ads SDK (`play-services-ads` 25.5.0) — 놀이 결과 화면 배너

- AndroidX AppCompat, Core, CoordinatorLayout, SplashScreen: Apache-2.0
- Gradle Wrapper: Apache-2.0
- Android SDK / Build Tools: Android SDK License

Android 의존성의 전체 라이선스는 Android Gradle 빌드 시 생성되는
라이브러리 고지와 Android SDK 라이선스를 함께 확인한다.

## 3. 에셋 라이선스

| 에셋 | 출처 | 라이선스 | 라이선스 원문 |
| --- | --- | --- | --- |
| 동물·사람 얼굴·음식·물고기·기관차 아이콘 | Microsoft Fluent Emoji 3D | MIT | `licenses/fluentui-emoji-MIT.txt` |
| 기차여행 승객 스프라이트 | Kenney Toon Characters | CC0 1.0 | `licenses/kenney-toon-characters-CC0.txt` |
| 아쿠아리움 해초/돌 장식 | Kenney Fish Pack | CC0 1.0 | `licenses/kenney-fish-pack-CC0.txt` |
| UI/배경/도형 | 프로젝트 원본 | 프로젝트 소유 | - |
| 배경음 5종 | OpenGameArt (Cleyton Kauffman, skrjablin, wipics, BenjaTheMaker, heartade) | CC0 1.0 | `licenses/oga-*-CC0.txt` |
| 인터페이스 효과음 | Kenney Interface Sounds | CC0 1.0 | `licenses/kenney-interface-sounds-CC0.txt` |
| 물보라 효과음 | OpenGameArt (rubberduck) | CC0 1.0 | `licenses/oga-water-splash-slime-CC0.txt` |
| 금속 충돌 효과음 | OpenGameArt (BMacZero) | CC0 1.0 | `licenses/oga-metal-impact-sounds-CC0.txt` |
| 자동차 경적 | OpenGameArt (Yaroslav_Novikov) | CC0 1.0 | `licenses/oga-car-signal-CC0.txt` |
| 범버카 차량 (아이 운전자) | OpenRouter FLUX 3 Image Klein 생성 후 재색칠 | 모델/제공자 약관 확인 | `licenses/openrouter-image-models-2026-12.txt` |
| 기차 기관차/객차 | 프로젝트 원본 SVG 렌더링 (`tools/assetgen/train_side_art.py`) | 프로젝트 소유 | - |
| 추가 게임 아이콘/런타임 벡터 아트 | 프로젝트 원본 SVG/Phaser Graphics | 프로젝트 소유 | - |
| 태리월드 로고/런처 아이콘 | 프로젝트 원본 SVG 렌더링 (`tools/assetgen/park_icon.py`) | 프로젝트 소유 | - |
| 인형뽑기 상품 | OpenRouter FLUX 3 Image Klein 재생성 | 모델/제공자 약관 확인 | `licenses/openrouter-image-models-2026-12.txt` |
| 3D 범퍼카 카트/콘 | Kenney Car Kit (www.kenney.nl) | CC0 1.0 | `licenses/kenney-car-kit-CC0.txt` |

실제 이미지/폰트/사운드 에셋의 파일별 출처와 라이선스는
`docs/ASSET_GUIDE.md`의 표에 기록한다.

- CC0 에셋: 원본 URL과 라이선스 증빙
- CC BY 에셋: 저작자 표시 문구와 원본 URL
- OFL 폰트: 폰트 라이선스 전문과 저작권 고지
- 외주/커미션: 작업물 양도 또는 독점 사용 계약서
- AI 생성: 컨셉 시안 여부와 최종 원본 제작 기록

## 4. 배포 전 확인

- [ ] `licenses/`의 라이선스 원문이 최신 버전과 일치함
- [ ] `docs/ASSET_GUIDE.md`의 모든 에셋에 출처/라이선스가 있음
- [ ] 앱 안에 크레딧/라이선스 화면이 있음
- [ ] CC BY 등 저작자 표시 의무가 앱과 문서에 반영됨
- [ ] 최종 APK/AAB에 라이선스 고지가 포함됨
- [ ] AI 생성물은 최종 에셋으로 사용하지 않았거나 법률 검토를 거침

## 5. 문의

라이선스 관련 문의: 프로젝트 소유자에게 문의한다.

## Jua

Copyright 2018 The Jua Project Authors. Distributed under the SIL Open Font License 1.1.
[Source](https://github.com/google/fonts/tree/main/ofl/jua) · [License](licenses/Jua-OFL.txt)
