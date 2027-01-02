# 에셋 제작 및 교체 가이드

## 현재 게임 그림 재생성

`tools/assetgen/toy`의 모형과 C++ 렌더러로 게임 그림을 만듭니다. Python 3, NumPy,
WebP를 지원하는 Pillow와 C++17 컴파일러가 있는 환경에서 실행하세요.
이미 렌더링한 WebP와 목록을 함께 커밋하므로 앱 빌드에는 이 도구들이 필요하지 않습니다.

```sh
python tools/assetgen/toy/build.py
npm run build
```

- `studio.py`와 `render.cpp`에서 조명과 색상, 둥근 입체 도형을 정의합니다.
- `friends.py`, `produce.py`, `rides.py`, `props.py`에서 캐릭터와 소품을 만듭니다.
- 과일 모형은 `fruit.py`에서 만들고 기울기와 위치는 `produce.py`에서 조정합니다.
  레몬은 양 끝과 잎이 구분되는지, 파인애플은 껍질의 홈과 펼쳐진 잎이 보이는지
  [인형뽑기 과일 진열대](screenshots/claw-fruit.png)의 123픽셀 그림과 132픽셀 하단 카드에서 확인합니다.
- `python3 tools/assetgen/toy/indicators.py`로 공용 별과 힌트 장갑을 만듭니다. 별은 144×144 원본을 사용하므로 효과 크기는 화면에 표시할 픽셀 단위로 지정합니다. [인형뽑기](screenshots/claw.png)에서는 [집게](screenshots/claw-carry.png)와 기계 장식에도 같은 별 모형을 쓰며, 검지 끝을 기준으로 손 모양을 배치합니다.
- 별 모양은 `studio.py`의 `star_layers()`에서 정의합니다. `star()`는 같은 윤곽으로 앞뒤 면을 만들고, `midway.py`는 3D용 `starMesh.json`을 내보냅니다. `parkModels.json`과 `rideModels.json`의 별 레코드는 중심, 반지름, 두 가지 색과 방향축을 담은 숫자 19개입니다. 기본 도형은 기존처럼 숫자 22개입니다.
- 별을 수정하면 위의 전체 생성 명령으로 배경과 인물, Android 시작 화면까지 함께 갱신합니다. [출발역](screenshots/coaster-station.png)에서 차량과 모자, 성의 세 별을 확인하고, [관람차 시점](screenshots/wheel-friend.png)에서 3D 성과 열기구도 확인합니다.
- `prizes.py`에서 직업 인형 10종과 한 면으로 이어지는 하트를 만듭니다. 인형마다 한영 음성은 `job-*`, 그림은 `prize-*` 키를 씁니다.
- `fairground.py`에서 인형뽑기 기계와 농장을 렌더링합니다. `friends.py`의 `farm_poses()`가 만드는 농장 동작 시트는 160×160 프레임 8열이며, 동물별 행 순서는 `src/games/animal-farm/reactions.ts`와 맞춥니다.
- `scenery.py`, `outdoors.py`, `indoors.py`에서 풍경과 놀이 공간을 만듭니다.
- 출력 위치는 `public/assets/toy`입니다. 일반 그림은 `src/game/toyImages.json`에 자동 등록됩니다.
  새 게임의 `iconTexture`에는 확장자를 뺀 파일 이름을 씁니다.
- `traveler-*` 시트는 96×128 프레임 4열입니다. 객차 창 위치를 바꿀 때는
  `src/games/train-travel/trainLayout.ts`의 승차 좌표도 확인합니다.
- `scene-*` 배경은 게임 진입 시 로드합니다. 1792×960 중심의 1280×720에 조작 영역을 맞춥니다.
  공원 배경은 로딩과 결과 화면에서 공유합니다. 기차의 단계별 언덕은 별도 레이어입니다.
- 범버카와 안전 표지 모형은 `src/three/bumper/toyCar.ts`에서 생성합니다.
- Vite 배포본에는 토이 그림, 음원, 나눔스퀘어라운드 Bold, 라이선스만 복사합니다.
  아래의 기존 외부 그림 및 제작 경로는 이전 버전의 기록입니다.

### 태리월드 지도와 퍼레이드

- `python3 tools/assetgen/toy/park.py`는 두 구역의 배경, 각 시설 모형의 WebP와 실시간 3D용 `src/three/play/parkModels.json`을 함께 만듭니다. `src/data/districts.json`에서 시설 좌표나 크기를 바꾸면 이 명령으로 길과 받침대도 맞춰 주세요.
- 각 구역의 산책길은 `tools/assetgen/toy/promenade.py`의 `EAST`에서 조정합니다. 분수나 아이스크림 가게 앞에서 출발해 오른쪽을 지나 성 앞까지 가는 지점을 지정하면 왼쪽은 대칭으로 연결됩니다. `python3 tools/assetgen/toy/park.py`를 실행하면 배경과 이동 경로 `src/data/paradePaths.json`이 함께 갱신됩니다. `node --experimental-strip-types --test tests/park.test.mjs`로 행렬 간격과 터치 영역을 확인하세요.
- `python3 tools/assetgen/toy/festival.py`는 여기에 퍼레이드, 회전목마 탑승객, 오리 가족까지 함께 생성합니다. 아이스크림과 보트는 `python3 tools/assetgen/toy/attractions.py`로 생성합니다. 전체 생성은 `python3 tools/assetgen/toy/build.py`를 사용합니다.
- `march-<이름>.webp`는 120×144 픽셀 프레임을 8열 2행으로 배치합니다. 위는 걷기, 아래는 회전 인사입니다. 기본 악대와 획득한 스티커의 캐릭터만 불러옵니다.


### 태리자니아와 분무기 제작 기록

2026-12-23에 `outdoors.py`의 `terrizania`로 병원과 상점이 있는 마을을 만들고,
`garden.py`의 `spray` 모형으로 분무기를 제작했습니다. 두 모형 모두 프로젝트의
C++ 렌더러로 그립니다. 출력 파일은 `public/assets/toy/scene-terrizania.webp`와
`public/assets/toy/garden-spray.webp`입니다. 분무기의 분사구 중심은 그림 왼쪽에서
9%, 위에서 19%에 위치합니다. 모형을 바꿀 때는 `GardenScene.ts`의 회전 중심과
[물줄기 시작 위치](screenshots/garden-spray.png)를 함께 확인하세요.

분무기 형태와 배색을 검토할 때만 내장 이미지 생성 도구를 사용했습니다.
앱과 스크린샷에는 코드로 만든 모형이 들어갑니다.

<details>
<summary>분무기 시안에 사용한 프롬프트</summary>

```text
Use case: stylized-concept
Asset type: transparent game sprite for preschool gardening.
Create a single immediately recognizable household plant water SPRAY BOTTLE in upright side profile, nozzle pointing LEFT. Make a very clear silhouette even at thumbnail size. An oversized bright coral-red horizontal plastic sprayer head with a short, ribbed sunny yellow nozzle on its left end and a distinct long curved red squeeze trigger below, generous transparent finger gap between trigger and narrow bottle neck. Ribbed yellow screw collar. Plump rounded translucent turquoise-blue bottle reservoir with a clearly visible wavy blue water line, a few bubbles and one large simple white water droplet symbol on the side. Friendly polished glossy 3D toy render, saturated colors, rounded shapes, soft highlights, dark colored edge shading. Centered and tightly framed with all edges visible. Transparent background, no floor, no cast shadow, no hands, no face, no text, no extra objects, no droplets or spray outside bottle (water will be animated in game).
```
</details>

## 0. 배포 안전 최우선 원칙

이 프로젝트는 향후 Google Play 등 상업 배포를 목표로 하므로,
"무료로 받았다"만으로는 충분하지 않다. 최종 에셋은 아래 중 하나로
제한한다.

1. **CC0 / Public Domain** — 저작자 표시 의무 없이 상업적 사용 가능
2. **직접 제작한 원본** — 프로젝트 소유자가 저작권 보유
3. **외주/커미션 원본** — 작업물 양도 또는 상업적 독점 라이선스 계약서
   보유
4. **명확한 허용 라이선스** — CC BY 4.0 등. 저작자 표시를 앱과 문서에
   포함하고, 수정 가능 여부를 확인한 경우
5. **OFL 폰트** — 폰트 라이선스 전문을 동봉
6. **CC0 음원** — OpenGameArt/Kenney 배경음·효과음

### 사용하지 않는 것이 안전한 것

- `CC BY-NC` (비상업용): 상업 배포와 충돌할 수 있음
- `CC BY-ND` (변경 금지): 리사이즈/합성/색 보정도 문제될 수 있음
- `GPL/AGPL` 에셋: 앱 전체 라이선스에 영향을 줄 수 있음
- "개인 사용만 허용", "출처 불명", "퍼가기 가능"만 적힌 에셋
- 유명 캐릭터/브랜드를 닮은 팬 아트
- 약관이 불명확한 AI 생성물을 최종 에셋으로 사용하는 것

## 1. 기본 원칙

- 입체적인 장난감 모형, 둥근 실루엣, 밝고 구분이 쉬운 색을 사용한다.
- 공포·공격적인 표현, 과도한 디테일, 빠른 깜박임을 피한다.
- 동물/사람/물고기는 가능하면 **투명 배경 PNG/WebP**로 만든다.
- 같은 게임 안에서는 외곽선 두께, 광원 방향, 그림자, 색감을 통일한다.
- 외부 에셋은 상업적 사용과 수정 가능 여부를 확인하고 기록한다.
- 유명 캐릭터/브랜드를 모방하지 않는다.
- 모든 에셋은 파일별로 출처/라이선스 증빙을 남긴다.

## 2. 권장 소스 전략

배포 안전성을 최우선으로 하면 **CC0 + 직접/외주 원본 + OFL 폰트 +
직접 합성 사운드** 조합이 가장 안전하다.

| 영역 | 권장 소스 | 비고 |
| --- | --- | --- |
| 동물, 물고기, 음식, 배경 소품 | Microsoft Fluent Emoji 3D (MIT) | 3D 토이 카툰 일관성 |
| 승객 캐릭터 | 프로젝트 원본 | 12명 개별 스프라이트 시트 |
| 범퍼카 | 프로젝트 원본 SVG | 아이 운전자·고무 범퍼 링 포함 |
| 수조 장식 | Kenney Fish Pack (CC0) | 해초/돌/산호 |
| 배경 | 직접 벡터 제작 또는 CC0 | AI는 컨셉/시안 단계에서만 |
| UI 버튼/아이콘 | 직접 SVG/PNG 제작 | 터치 영역과 색을 정확히 제어 |
| 효과음/배경음 | CC0 음원 (OpenGameArt/Kenney) | 출처/라이선스 증빙 보관 |
| 스티커/보상 | Fluent Emoji + 직접 제작 | 게임별 통일된 수집 요소 |
| 폰트 | OFL 폰트 | 라이선스 전문 동봉 |

예시 CC0 소스:

- Kenney: https://kenney.nl/assets (CC0)
- OpenGameArt: https://opengameart.org (에셋별 라이선스 확인 필요)
- Freesound: https://freesound.org (CC0만 사용 권장)

> 라이선스는 다운로드 시점에 반드시 다시 확인한다. 사이트 전체가
> CC0라도 개별 에셋의 조건이 다를 수 있다.

## 2.1 라이선스 위험 등급

| 등급 | 예시 | 판단 |
| --- | --- | --- |
| 안전 | CC0, Public Domain, 직접 제작, 외주 양도 계약, OFL | 사용 가능 |
| 주의 | CC BY 4.0, CC BY-SA 4.0, Pixabay 등 사이트 라이선스 | 조건/저작자 표시/전파 라이선스 확인 후 사용 |
| 위험 | CC BY-NC, CC BY-ND, GPL/AGPL 에셋, 출처 불명 | 사용하지 않음 |
| 금지 | 유명 캐릭터 팬 아트, 상표/브랜드 모방 | 사용하지 않음 |

## 2.2 AI 생성 에셋 정책

AI 생성물은 최종 배포 에셋의 기본값으로 사용하지 않는다.

- AI는 **컨셉 아트/무드보드/구도 시안** 용도로만 사용한다.
- 최종 에셋은 직접 그리거나, 외주 계약으로 권리를 확보하거나,
  CC0 에셋으로 교체한다.
- 부득이하게 AI 생성물을 사용할 경우:
  - 도구/모델/버전, 프롬프트, 생성일을 기록한다.
  - 해당 도구의 상업적 이용 및 출력물 권리 약관을 캡처해 보관한다.
  - 유명 캐릭터/브랜드/실존 인물과 유사하지 않은지 검토한다.
  - 배포 전 법률 검토 또는 권리 보유 아티스트의 재작업을 거친다.
- AI 생성물은 저작권 등록/보호 범위가 불명확할 수 있으므로,
  마케팅/스토어 스크린샷에도 그대로 사용하지 않는 것을 권장한다.

> **2026-12-03 갱신**: 로컬 ComfyUI + SDXL 파이프라인을 도입했다
> (`tools/assetgen/`, 결정 기록 D-035). AI 생성물은 후보/초안으로
> 생성하고, 위 조항대로 수동 검수·기록을 거친 뒤 최종 채택한다.
> 생성 이력은 `public/assets/generated/manifest.json`에 자동 기록된다.
>
> **2026-12-04 갱신**: 품질 개선을 위해 OpenRouter 이미지 API
> 파이프라인(`tools/assetgen/openrouter/`, D-038)을 추가했다.
> 모델/프롬프트/비용/참조 이력을 기록하고, 검수 시트 확인 후
> `promote.py`로만 기존 게임에 반영한다.

## 3. 필요한 에셋 목록

### 공통

- 놀이동산 배경 1종
- 버튼/패널 9-slice 또는 개별 PNG
- 홈/일시정지/설정/전체화면 아이콘
- 스티커 4종
- 공통 효과음: 탭, 성공, 거절, 충돌, 기차, 물고기
- 배경음 5종: `public/assets/audio/music/`
- 효과음 62종은 `public/assets/audio/sfx/`, 환경음 7종은 `public/assets/audio/ambience/`에서 관리한다. [음원 작업 기록](AUDIO.md)에 출처와 적용 범위를 정리했다.

### 동물농장

- 동물 8종 전신: 소, 돼지, 양, 닭, 토끼, 오리, 염소, 말
- 동물 상태별 프레임: idle, walk 2~4프레임, happy, reject
- 먹이 8종: 풀, 당근, 사과, 옥수수, 물고기, 건초, 바나나, 빵
- 농장 배경, 울타리, 헛간, 꽃/풀 장식

### 범버카

- 플레이어 검정 차량 1종
- NPC 차량 4종
- 차량마다 아이 운전자(얼굴·팔·손) 탑승
- 고무 범퍼 링, 후면 전원 폴, 헤드라이트/테일램프
- 아레나 바닥/벽/장식
- 충돌 별/먼지 효과

### 기차여행

- 기관차 1종
- 객차 4종
- 바퀴/연기/선로 장식
- 승객 12종 전신: 아빠, 엄마, 할머니, 할아버지, 꼬마, 삼촌,
  이모, 선생님, 의사, 소방관, 경찰관, 요리사
- 승객별 탑승 반응과 말풍선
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

## 5. AI 컨셉 시안 프롬프트 (최종 에셋 사용 금지)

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

아래 프롬프트는 **컨셉/구도 시안**용이다. 최종 배포 에셋은 직접 제작, 외주 계약, 또는 CC0 에셋으로 대체한다.

AI 시안 사용 시 반드시 확인할 것:

- 투명 배경 또는 단색 배경 분리
- 손가락/발/눈 개수 확인
- 원하지 않는 글자/워터마크 제거
- 동일 캐릭터의 상태별 색/비율 일치
- 상업적 이용 약관 확인

## 6. 라이선스 기록 양식

`docs/ASSET_GUIDE.md`에 아래 표를 채운다.

| 파일 | 게임/Scene | 출처 | 작성자 | 라이선스 | 원본 URL | 수정 내용 | 증빙 파일 | 확인일 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 예: animal-cow-idle.png | 동물농장 | Kenney | Kenney | CC0 | https://kenney.nl/... | 크기 조정 | licenses/kenney-cc0.txt | 2026-11-28 |

증빙 파일은 `licenses/` 폴더에 보관한다.

- 라이선스 원문 또는 라이선스 페이지 캡처
- 구매/다운로드 영수증
- 외주 계약서(양도/독점 사용 조항 포함)
- AI를 컨셉으로만 사용한 경우: 시안 이미지와 최종 원본 제작 기록

최종 배포 에셋은 아래 조건을 모두 만족해야 한다.

- 출처와 라이선스가 문서화되어 있음
- 상업적 사용과 수정이 허용됨
- 저작자 표시가 필요한 경우 앱의 크레딧과 문서에 반영됨
- 라이선스 전문 또는 증빙이 저장소에 포함됨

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
- [x] `licenses/`에 라이선스 원문/증빙이 보관됨
- [x] `THIRD_PARTY_NOTICES.md`에 코드/에셋 고지가 정리됨
- [x] 앱 안에 크레딧/라이선스 화면이 있음
- [x] AI 생성물은 컨셉 단계에만 사용하고 최종 에셋은 원본/CC0/MIT임
- [ ] 임시 이모지/도형이 실제 에셋으로 교체됨
- [ ] 로딩 시간과 메모리가 측정됨
- [ ] 16:9 이외 화면 비율에서 잘림이 없음
- [ ] 실제 기기에서 터치/성능 테스트 완료
- [ ] 배포 전 라이선스 검토 완료


## 10. 현재 적용된 실제 에셋

### Fluent Emoji 3D (MIT)

- 출처: https://github.com/microsoft/fluentui-emoji
- 라이선스: MIT (`licenses/fluentui-emoji-MIT.txt`)
- 적용 위치: `public/assets/fluent/`
- 사과(`food-apple.png`)는 Fluent Red apple 3D(MIT)를 512px로 업스케일해 사용
- 적용 대상:
  - 동물 8종: 소, 돼지, 양, 닭, 토끼, 오리, 염소, 말
  - 음식 8종: 풀, 당근, 사과, 옥수수, 물고기, 건초, 바나나, 빵
  - 승객 얼굴 12종
  - 물고기 5종: 기본, 열대, 복어, 상어, 돌고래
  - 먹이 새우, 기관차, 자동차 아이콘
  - 배경 소품: 구름, 해, 나무, 소나무, 집, 선인장, 눈사람, 관람차,
    서커스 텐트, 버섯, 풍선
  - 인형뽑기: 진열대별 10종(직업·과일·동물·탈것), 곰인형 아이콘
  - 파인애플: 몸통 1.38배·잎 0.80배, -32° 대각선으로 재합성

### 기차 승객 (프로젝트 원본)

- `python tools/assetgen/train_passengers.py`를 실행하면 `public/assets/train/`에 승객별 PNG가 만들어진다.
- 차량과 승객 생성에는 Python 3과 `rsvg-convert`가 필요하다.
- 96×128 프레임 4열. 0~7은 걷기, 8은 드래그, 9~10은 창문 속 인사다.
- 승객 ID는 `src/games/train-travel/data/travelers.ts`와 일치해야 한다.

### Kenney Toon Characters (CC0, 이전 버전)

- 출처: https://kenney.nl/assets/toon-characters
- 라이선스: CC0 1.0 (`licenses/kenney-toon-characters-CC0.txt`)
- 적용 위치: `public/assets/toon/`
- 이전 기차여행에서 사용한 시트로, 현재는 로드하지 않는다.
- 애니메이션: `walk0`~`walk7`, `cheer0`~`cheer1` atlas 프레임

### Kenney Fish Pack (CC0)

- 출처: https://kenney.nl/assets/fish-pack
- 라이선스: CC0 1.0 (`licenses/kenney-fish-pack-CC0.txt`)
- 적용 위치: `public/assets/kenney/aquarium/`
- 적용 대상: 해초, 돌 장식

### 범버카 PNG 차량 (OpenRouter 생성 후 재색칠)

- 모델: `black-forest-labs/flux-3-image-klein` (기존 `car-blue.png` 참조)
- 생성일: 2026-12-04
- 데이터/프롬프트: `tools/assetgen/openrouter/data/assets.bumper-cars.json`
- 생성 기록: `tools/assetgen/openrouter/data/bumper-cars_manifest.json`
- 후처리: 마젠타 전역 컷아웃 → 512×512 정규화 → `recolor.py` 5색 파생
- 적용 위치: `public/assets/cars/car-{black,blue,green,red,silver}.png`
- 아이 운전자(얼굴·팔·손), 고무 범퍼 링, 스티어링 휠, 전원 폴 포함
- 원본 백업: `public/assets/_backup/promote-20261204T120409Z/`

### 프로젝트 원본 SVG 차량 (디자인 소스)

- 위치: `public/assets/cars/car-*.svg`
- 검정/파랑/초록/빨강/실버 5종
- 3D 토이 느낌의 그라데이션, 고무 범퍼 링, 아이 운전자,
  스티어링 휠, 헤드라이트, 전원 폴 디테일
- 현재 런타임은 위 PNG를 사용하며, SVG는 디자인 원본/백업으로 보관한다.

### 기차 PNG 차량 (프로젝트 원본 SVG 렌더링)

- 소스/생성기: `tools/assetgen/train_side_art.py`
- 생성일: 2026-12-21
- 스타일: **정측면(flat side view)**. 3/4 원근 없이 차체가 수평으로
  놓이고, 객차 창문 3개가 모두 같은 크기/간격이다.
- 적용 위치: `public/assets/fluent/train-{locomotive,car-*}.png`
- 규격:
  - 기관차: 512×384 (게임 표시 335×251)
  - 허브 및 스티커: `public/assets/train/engine-badge.png` (256×256)
  - 객차: 512×278 (게임 표시 280×152)
- 창문 좌표: `train_side_art.py`가 `src/games/train-travel/trainLayout.ts`를
  함께 생성한다. 창문 크기는 `nw=0.1797`, `nh=0.3525`로 모두 동일하다.
- 배경: `train-background`는 review에만 보관하고 현재 Phaser Graphics
  배경을 유지한다.
- 이전 OpenRouter 생성 기차 이미지는 git 히스토리와
  `public/assets/_backup/`에 남아 있으며, 최종 런타임 에셋은 위 SVG
  렌더링본이다.

### 인형뽑기 상품 (OpenRouter 재생성)

- 모델: `black-forest-labs/flux-3-image-klein`
  (기존 Fluent Emoji 상품 이미지를 참조)
- 생성일: 2026-12-07
- 데이터/프롬프트: `tools/assetgen/openrouter/data/assets.claw-machine.json`
- 생성 기록: `tools/assetgen/openrouter/data/claw-machine_manifest.json`
- 후처리:
  - 512×512 투명 PNG 정규화
  - 다리·바퀴·꼬리 안쪽에 남는 마젠타는 `global_key`(호랑이/원숭이/
    기린/자전거)와 `top_key`(소방차 사다리/포도 줄기)로 제거
  - 사과/바나나/토끼/소 4개는 농장에서 이미 승격한 512px 에셋을 재사용
- 적용 위치: `public/assets/fluent/{food,animal,vehicle,person}-*.png`,
  `teddy-bear.png`
- 기계/배경은 review에만 보관하며, 기계 이미지는 유리 색 번짐 때문에
  승격하지 않는다.
- 원본 백업: `public/assets/_backup/promote-20261207T025603Z/`

### 범버카 (Kenney Car Kit)

- 출처: https://kenney.nl/assets/car-kit
- 라이선스: CC0 1.0 (`licenses/kenney-car-kit-CC0.txt`)
- 적용 위치: `public/assets/3d/bumper-cars/`
- 파일: `kart-{oozi,oopi,ooli,oobi,oodi}.glb`, `cone.glb`,
  `Textures/colormap.png`
- 수정: `tools/assetgen/remove_bumper_helmets.py`로 각 카트의 내장
  `character`(헬멧 운전자) 노드를 제거. 운전자는 `BumperArena3D`가 런타임에
  앉은 캐릭터(머리카락·얼굴·셔츠·팔·핸들)로 생성한다. 5종의 머리 스타일/
  피부색/액세서리를 적용한다. 경기장 주변 3D 소품은 Phaser/Three 기본 도형으로
  절차 생성한다(외부 라이선스 없음). 원본 CC0 파일은
  `tools/assetgen/sources/kenney-car-kit/`에 보관.
- 라이브러리: Three.js 0.187.0 (MIT, `licenses/three-MIT.txt`)

### 가족 캐릭터 (3D 토이 베이스 파생)

- 생성기: `tools/assetgen/characters.py`
- 베이스: `public/assets/fluent/person-{baby,mom,dad,chef}.png`,
  `tools/assetgen/sources/girl-light.png` (Fluent Emoji 3D Girl, MIT)
- 적용 위치: `public/assets/characters/{terri,mom,dad,mom-chef}.png`
- 태리: 직선 앞머리 + 양갈래 포니테일 + 산호색 우주복 + 곰/분홍꽃
  가슴 프린트 + 볼터치 (Fluent Girl 3D 머리, 참고 사진은 저장하지 않음)
- 엄마: 안경 없는 중간 길이 곱슬 단발, 요리 Scene에서는 3D 셰프 모자/앞치마
- 엄마 스커트: 원본의 투명 깨짐을 `_clean_mom_dress`로 새 A라인 스커트
  합성해 복원
- 아빠: 3:7 가르마 + 둥근 안경
- 인트로 배경: 거실(창문/커튼/소파/러그/시계/화분) Phaser Graphics
- 파생 방식: 투명 PNG 레이어 합성(픽셀 재조정), 새 생성 모델 호출 없음

### 추가 게임 아이콘/런타임 벡터 아트

- 아이콘 4종: `icon-cooking`, `icon-blocks`, `icon-drawing`, `icon-music`
  - 생성기: `tools/assetgen/game_icons.py` (SVG → 512px PNG)
  - 위치: `public/assets/fluent/icon-*.png`
  - 허브 카드와 스티커 카드에 사용
- 요리교실: 주방/냄비는 Phaser Graphics 벡터, 요리사는 엄마 캐릭터
  (`src/games/cooking/entities/MomChef.ts` + `character-mom-chef`)
- 블럭 쌓기: 블럭 텍스처는 런타임 `generateTexture`, 물리는 Matter.js,
  토끼는 기존 `animal-rabbit` 재사용
- 그림그리기: `CanvasTexture` 드로잉, 별/하트/물고기 스탬프
- 연주회: Web Audio 신디사이저(외부 음원 없음), 동물은 기존
  `animal-*` 재사용
- 모두 프로젝트 원본이므로 외부 라이선스가 없다.

### 태리월드 로고/런처 아이콘

- 소스/생성기: `tools/assetgen/park_icon.py`
- 허브 로고: `public/assets/fluent/icon-park.png` (512px, 투명)
- Android 런처: 같은 스크립트가 `android/app/src/main/res/mipmap-*`의
  `ic_launcher*.png`와 `ic_launcher_foreground.png`를 생성한다.
- 배경색: `values/ic_launcher_background.xml`의 `#CBE9FF`
- 소재: 관람차·서커스 텐트·태양·나무를 담은 프로젝트 원본 벡터.

### CC0 음악/효과음

- 위치: `public/assets/audio/music/`, `public/assets/audio/sfx/`
- 배경음:
  - `park.ogg` — Children's March Theme, Cleyton Kauffman (CC0)
  - `farm.ogg` — Children's Game Music 1 - Picnic, heartade (CC0)
  - `bumper.ogg` — Banana Track, skrjablin (CC0)
  - `train.ogg` — Upbeat short Music Loop, BenjaTheMaker (CC0)
  - `aquarium.ogg` — Happy Loop, wipics (CC0)
- 효과음:
  - `pop`, `happy`, `reject`, `neutral`, `success`, `whoosh`
    — Kenney Interface Sounds (CC0)
  - `splash` — 40 CC0 water/splash/slime SFX, rubberduck (CC0)
  - `bump` — Metal Impact Sounds, BMacZero (CC0)
  - `horn` — Car signal, Yaroslav_Novikov (CC0)
- 모든 음원은 OGG Vorbis로 변환해 사용한다.
- 라이선스 상세: `licenses/oga-*-CC0.txt`,
  `licenses/kenney-interface-sounds-CC0.txt`

### 스프라이트 시트

- 승객: 캐릭터별 PNG를 `this.load.spritesheet`로
  로드하고 Phaser Animation으로 재생한다. 이름은 중립 이름 풀에서
  무작위 순서로 등장한다.
- 범버카: `public/assets/cars/car-*.png`를 160×160으로 로드하고 이동
  방향에 맞춰 회전한다. 아이 운전자도 차체와 함께 회전한다.
- 기차: `train-locomotive.png`와 `train-car-*.png`를 표시 크기로
  늘려 그린다. 객차는 창을 투명하게 뚫어 승객 스프라이트가 창 안에서
  보이도록 하고, 창 좌표는 `trainLayout.ts`를 사용한다.
- 동물/물고기: Fluent Emoji 3D 원본 이미지를 부팅 시 canvas로 4프레임
  스프라이트 시트로 변환하고 Phaser Animation으로 재생한다.
  (`src/game/spriteSheets.ts`)

### 아직 임시/원본 도형인 부분

- UI 버튼, 패널, 배경, 범퍼 아레나, 수조 프레임
- 이 부분은 프로젝트 원본 Phaser Graphics이므로 라이선스 문제는 없다.
- 기차 기관차/객차와 범버카 차량은 위 PNG 에셋을 사용한다.
- 추후 배경/아레나/수조 프레임도 실제 일러스트로 교체할 수 있다.


### 오프라인 안내 음성

Sound로 만든 안내를 문장과 낱말 단위로 나눈 뒤 음량과 앞뒤 여백을 조정했습니다. 앱에 포함된 음성은 한국어 294개와 영어 295개입니다. 인형뽑기 카드 40장은 두 언어 모두 낱말만 읽고, 관람차와 회전목마의 추가 안내 6개도 두 언어로 재생합니다. 동물농장 등 10개 놀이의 조작 안내와 반응 24개도 영어 내장 음성으로 함께 들어 있어, 영어 모드에서도 기기 음성 서비스 없이 같은 안내를 들을 수 있습니다.

태리마트의 상품명, 가격, 무게처럼 바뀌는 정보는 줄바꿈으로 나눕니다. 완성된 문장의 녹음이 있으면 먼저 사용하고, 없으면 각 줄의 파일을 순서대로 재생합니다. 자동으로 다음 화면이 열릴 때는 `Voice.follow`로 최근 안내 하나를 예약합니다. 새 터치로 `Voice.speak`를 호출하거나 일시정지·종료하면 기존 재생과 예약을 취소합니다.

문구나 번역을 바꾸면 녹음도 함께 갱신하고 `node --experimental-strip-types --test tests/speech.test.mjs tests/fairground.test.mjs`로 파일 연결을 검사하세요.

`src/systems/speech/ko/`와 `src/systems/speech/en/` 아래의 MP3를 빌드 시 읽습니다. 직업 낱말과 놀이기구 안내 등은 `speech/manifest.json`의 ID를 파일 이름으로 사용합니다. 나머지 파일 이름은 번역된 문장에서 한글, 영문, 숫자 이외의 연속 문자를 하이픈 하나로 바꾸고 양 끝 하이픈을 지운 값입니다. 예를 들어 “초코 위에 딸기 하나 올려 주세요.”의 파일명은 `초코-위에-딸기-하나-올려-주세요.mp3`입니다. 해당 파일이 없거나 재생이 거절되면 기존 기기 음성을 사용합니다. 기기에서 게임을 실행할 때 외부 음성 생성 서비스를 호출하지 않습니다.
