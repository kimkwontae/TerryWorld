# 에셋 제작 및 교체 가이드

이 문서는 임시 이모지/도형 에셋을 실제 에셋으로 교체하기 위한
작업 기준이다. 실제 파일을 추가할 때마다 이 문서의 표에 출처와
라이선스를 기록한다.

## 1. 기본 원칙

- 2D 카툰, 둥근 실루엣, 밝고 구분이 쉬운 색을 사용한다.
- 공포·공격적인 표현, 과도한 디테일, 빠른 깜박임을 피한다.
- 동물/사람/물고기는 가능하면 **투명 배경 PNG/WebP**로 만든다.
- 같은 게임 안에서는 외곽선 두께, 광원 방향, 그림자, 색감을 통일한다.
- 외부 에셋은 상업적 사용과 수정 가능 여부를 확인하고 기록한다.
- 유명 캐릭터/브랜드를 모방하지 않는다.
- AI 생성 에셋은 도구, 모델, 프롬프트, 생성일, 상업적 이용 조건을
  함께 기록한다.

## 2. 권장 소스 전략

가장 현실적인 방법은 **하이브리드**다.

| 영역 | 권장 소스 | 이유 |
| --- | --- | --- |
| 동물, 자동차, 기차, 물고기 | CC0 에셋 팩 또는 AI 생성 + 보정 | 일관된 스타일을 빠르게 확보 |
| 배경 | AI 생성 또는 직접 벡터 작업 | 1280×720 구도에 맞추기 쉬움 |
| UI 버튼/아이콘 | 직접 SVG/PNG 제작 | 터치 영역과 색을 정확히 제어 |
| 효과음/배경음 | CC0 음원 팩 또는 Web Audio 합성 | 라이선스가 단순하고 용량이 작음 |
| 스티커/보상 | 직접 제작 또는 AI 생성 | 게임별 통일된 수집 요소 |

예시 CC0 소스:

- Kenney: https://kenney.nl/assets (CC0)
- OpenGameArt: https://opengameart.org (에셋별 라이선스 확인 필요)
- Freesound: https://freesound.org (에셋별 라이선스 확인 필요)

> 라이선스는 다운로드 시점에 반드시 다시 확인한다. 사이트 전체가
> CC0라도 개별 에셋의 조건이 다를 수 있다.

## 3. 필요한 에셋 목록

### 공통

- 놀이동산 배경 1종
- 버튼/패널 9-slice 또는 개별 PNG
- 홈/일시정지/설정/전체화면 아이콘
- 스티커 4종
- 공통 효과음: 탭, 성공, 거절, 충돌, 기차, 물고기

### 동물농장

- 동물 8종 전신: 소, 돼지, 양, 닭, 토끼, 오리, 염소, 말
- 동물 상태별 프레임: idle, walk 2~4프레임, happy, reject
- 먹이 8종: 풀, 당근, 사과, 옥수수, 물고기, 건초, 바나나, 빵
- 농장 배경, 울타리, 헛간, 꽃/풀 장식

### 범버카

- 플레이어 검정 차량 1종
- NPC 차량 4종
- 아레나 바닥/벽/장식
- 충돌 별/먼지 효과

### 기차여행

- 기관차 1종
- 객차 4종
- 바퀴/연기/선로 장식
- 승객 12종 전신: 아빠, 엄마, 할머니, 할아버지, 꼬마, 삼촌,
  이모, 선생님, 의사, 소방관, 경찰관, 요리사
- 승객별 탑승 반응 이모티콘/말풍선
- 5개 스테이지 배경: 숲, 마을, 사막, 눈밭, 종점

### 아쿠아리움

- 물고기 5종: 기본/성장/먹기 프레임
- 먹이(새우) 아이콘
- 수조 프레임, 모래, 해초, 산호, 돌, 조개, 불가사리
- 물방울/광원/반짝임 효과
- 성장 단계별 크기 또는 스케일 기준

## 4. 파일 규격

| 종류 | 권장 규격 |
| --- | --- |
| 배경 | 1280×720 또는 1920×1080, WebP/PNG |
| 동물/사람/물고기 | 256×256 또는 512×512, 투명 PNG |
| 기차/자동차 | 512×256~512×512, 투명 PNG |
| UI 아이콘 | 128×128, 투명 PNG/SVG |
| 스프라이트 시트 | 프레임 크기 균일, JSON atlas |
| 효과음 | OGG 우선, 44.1kHz, 짧게 |
| 배경음 | OGG/MP3, 루프 지점 확인 |

가능하면 2배 해상도로 제작한 뒤 게임에서 축소해 선명도를 확보한다.
용량이 큰 배경은 WebP를 사용한다.

## 5. AI 생성 프롬프트 템플릿

캐릭터:

```text
2D cartoon game asset for a children's amusement park game,
full body [동물/사람], side view, friendly rounded silhouette,
bright cheerful colors, thick soft outlines, simple flat shading,
transparent background, centered, no text, no logo, no watermark,
consistent with a cute preschool art style, 1024x1024
```

배경:

```text
2D cartoon background for a preschool amusement park game,
[장소], wide landscape composition, soft pastel colors,
simple rounded shapes, no characters, no text, no logo,
bright and friendly, 16:9
```

물고기:

```text
2D cartoon [물고기 종류] game sprite, full body, side view,
friendly face, bright colors, thick soft outline, transparent background,
centered, no text, no logo, 512x512
```

AI 생성 후 반드시 확인할 것:

- 투명 배경 또는 단색 배경 분리
- 손가락/발/눈 개수 확인
- 원하지 않는 글자/워터마크 제거
- 동일 캐릭터의 상태별 색/비율 일치
- 상업적 이용 약관 확인

## 6. 라이선스 기록 양식

`docs/ASSET_GUIDE.md`에 아래 표를 채운다.

| 파일 | 게임/Scene | 출처 | 작성자 | 라이선스 | 원본 URL | 수정 내용 | 확인일 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 예: animal-cow-idle.png | 동물농장 | AI 생성 | - | 도구 약관 확인 | - | 배경 제거 | 2026-11-28 |

AI 생성은 추가로 기록한다.

- 도구/모델:
- 프롬프트:
- 생성일:
- 상업적 이용 조건:

## 7. Phaser 통합 절차

1. `public/assets/...` 아래에 파일을 추가한다.
2. `PreloadScene` 또는 `AssetManager`에 로더를 추가한다.
3. 기존 `this.add.text(..., emoji)`를 `this.add.image/sprite`로 교체한다.
4. 애니메이션이 필요하면 atlas JSON과 `this.anims.create`를 사용한다.
5. 원본 비율과 터치 판정 영역을 유지한다.
6. 실제 기기에서 크기/색/성능을 확인한다.

예시:

```ts
this.load.atlas('farm-animals', 'assets/games/animal-farm/animals.png', 'assets/games/animal-farm/animals.json');
```

```ts
const cow = this.add.sprite(x, y, 'farm-animals', 'cow-idle-0');
```

## 8. 교체 순서

한 번에 모든 에셋을 바꾸지 말고 작은 파일럿부터 진행한다.

1. 소 1종( idle/walk/happy ) + 사과 1종
2. 물고기 1종 + 먹이 1종
3. 기차 기관차 + 승객 1명
4. UI 버튼 1종
5. 위 결과를 보고 스타일을 확정한 뒤 전체 확장

## 9. 완료 체크리스트

- [ ] 에셋 목록과 파일명이 확정됨
- [ ] 스타일 파일럿 1세트가 실제 기기에서 확인됨
- [ ] 모든 외부 에셋의 출처/라이선스가 기록됨
- [ ] AI 생성물의 도구/프롬프트/약관이 기록됨
- [ ] 임시 이모지/도형이 실제 에셋으로 교체됨
- [ ] 로딩 시간과 메모리가 측정됨
- [ ] 16:9 이외 화면 비율에서 잘림이 없음
- [ ] 실제 기기에서 터치/성능 테스트 완료
