# 현재 게임 목록 기준 에셋 재생성 계획

현재 저장소의 미니게임은 5개다. 좀비열차는 없으며, 기차 게임은
`기차여행(TrainTravelScene)`이다. 이 계획은 현재 게임만 대상으로 한다.

1. 동물농장
2. 범버카
3. 아쿠아리움
4. 기차여행
5. 인형뽑기
6. 공통 허브/UI

## 진행 원칙

- OpenRouter 이미지 API만 사용하고 로컬 GPU/ComfyUI는 사용하지 않는다.
- 캐릭터/차량/물고기는 참조 이미지 기반 모델(FLUX Klein), 먹이·소품·
  배경은 저비용 모델(Recraft V4.1 Flash V2)을 기본으로 한다.
- 스프라이트는 마젠타 배경 생성 → 로컬 컷아웃 → 512×512 정규화.
  배경은 16:9(1536×864)로 정규화한다.
- 결과는 `public/assets/generated-openrouter/<game>/`에 저장하고
  `_contact-sheet.png`로 검수한다.
- 기존 게임 코드/에셋은 검수 후 `promote.py`로만 반영한다.
- 새 배경/기계/이펙트처럼 코드 연결이 필요한 에셋은 review에 두고,
  별도 승인 후 통합한다.
- 게임별로 "생성 → 검수 → 승격 → 빌드"를 끝낸 뒤 다음 게임으로 간다.
- 일일 상한은 기본 $3. 게임별 예상 비용을 확인하고 배치를 나눈다.

## 1단계: 동물농장 (검증 완료)

에셋 25개:

- 동물 8: cow, pig, sheep, chicken, rabbit, duck, goat, horse
- 먹이 8: grass, carrot, apple, corn, fish, hay, banana, bread
- 소품 4: bg-sun, bg-cloud, bg-tree, bg-pine
- 표정 2: animal-cow-happy, animal-pig-happy (review)
- 배경/장식 3: farm-background, farm-fence, farm-barn (review)

상태:

- 4개 테스트 생성 완료(소, 당근, 해, 농장 배경).
- 25개 전체 생성 완료, 비용 약 $0.195.
- 컷아웃 후처리에서 분리된 마젠타 조각/테두리 문제를 발견해
  largest-component + 경계부 키 제거로 보정 완료.
- 기본 20개를 `promote.py`로 승격 완료(원본 백업).
- 최종 비용 약 $1.00 (fallback 모델 사용분 포함).
- `npm run typecheck && npm run build`와 APK 빌드를 확인한다.

승격 대상(20):

- `public/assets/fluent/animal-*.png` 8개
- `public/assets/fluent/food-*.png` 8개
- `public/assets/fluent/bg-*.png` 4개

review 유지:

- 표정 2, 농장 배경/울타리/헛간 3

## 2단계: 범버카

현재 게임은 SVG 차량 5종과 Phaser Graphics 아레나를 쓴다. 새 에셋:

- 차량 5종(검정/파랑/초록/빨강/실버) — 기존 SVG를 PNG로 렌더해
  참조 이미지로 사용, 3D 토이 스타일로 재생성
- 놀이공원/아레나 배경 1 (review, 16:9)
- 장애물(콘/범퍼) 2 (review)
- 충돌 이펙트(별/먼지) 2 (review, 투명)
- 허브 카드 아이콘 `automobile` 1

예상 11개. 차량은 참조 기반, 나머지는 저비용 모델.

상태: `car-base` 1장을 아이 운전자 포함 중립 회색으로 생성한 뒤
`recolor.py`로 5색을 파생해 승격했다. 배경/장애물/이펙트는 review
단계로 남아 있다. `generate.py --game bumper-cars`로 재생성할 수 있다.

## 3단계: 아쿠아리움 (검증 완료)

- 물고기 5: blue, tropical, blowfish, shark, dolphin
- 물고기 먹이 `food-shrimp` 1
- 수조 배경 1 (review, 16:9)
- 수조 장식은 기존 Kenney Fish Pack CC0 유지

예상 7개. 물고기는 참조 기반, 배경은 저비용 모델.

상태: 테스트 4개 + 추가 3개를 생성해 비용 약 $0.059를 기록했고,
기본 6개(물고기 5, 새우 1)를 `promote.py`로 승격했다. 1280×720
실제 화면에서 새 물고기가 수조 안에 자연스럽게 표시되는 것을 확인했다.
수조 배경은 review 유지(현재 게임은 Phaser Graphics 배경 사용).

## 4단계: 기차여행 (검증 완료)

- 기관차 1
- 객차 4(노랑/분홍/초록/파랑) — 기존 이미지 참조
- 역/철도/배경 2~4 (review, 16:9)
- 승객은 기존 Kenney Toon 스프라이트 유지(라이선스/애니메이션 안정)

예상 7~9개. 차량은 참조 기반, 배경은 저비용 모델.

상태: 기관차 1장과 노란 객차 1장을 참조 생성한 뒤, 객차를 중립
회색으로 바꿔 4색으로 재색칠하고 창을 투명하게 뚫었다. 5개
스프라이트를 승격했고, 1280×720 실제 화면에서 연결부와 창이
자연스러운 것을 확인했다. 기차 배경은 review 유지. 비용 약 $0.19
(초기 참조 크기 오류로 Gemini fallback 1회 포함).

## 5단계: 인형뽑기

현재 4단계 40개 아이템과 기계 UI.

- 과일 10
- 동물 10
- 탈것 10
- 사람 10
- 곰인형 아이콘 `teddy-bear` 1
- 기계/배경 1~2 (review)

예상 42개. 아이템은 투명 스프라이트. 기존 `spec.json`의
fruits/animals/vehicles/people 프롬프트를 재사용하되, 3D 토이
스타일/참조 규칙을 적용한다. 기계는 review 후 코드 통합 여부 결정.

상태: 기존 41개 상품을 참조로 재생성했다. 농장에서 이미 승격한
사과/바나나/토끼/소 4개는 중복 생성하지 않고 그대로 재사용한다.
컷아웃에서 다리·바퀴·꼬리 안쪽의 마젠타가 남는 문제를 발견해
`global_key`(따뜻한 털/빨간 차체)와 `top_key`(포도 줄기) 옵션으로
보정했다. 기계/배경은 review에만 보관하고, 기계 이미지는 유리
색 번짐 때문에 승격하지 않는다.

## 6단계: 허브/공통 UI

- 게임 카드 아이콘: animal-cow, automobile, train-locomotive,
  fish-tropical, teddy-bear
- 배경 소품: bg-sun/cloud/tree/pine/balloon 등
- 스티커/버튼은 기존 벡터/이모지 UI 유지
- 허브 배경은 Phaser Graphics 유지(코드 리스크 최소화)

## 검수 기준

- 3D 토이/아이소메트릭 스타일 일관성
- 같은 캐릭터의 색/비율/얼굴 유지
- 손가락/눈/이빨/다리 개수
- 텍스트/워터마크/로고/프레임 없음
- 3세에게 무섭거나 복잡한 요소 없음
- 투명 배경, 512×512, 내용 bbox 기준 6% 여백
- 컨택트 시트에서 잘림/중복/스타일 이탈 확인

## 비용/일정

| 단계 | 수량 | 예상 비용 | 비고 |
| --- | ---: | ---: | --- |
| 동물농장 | 25 | ~$0.20 | 검증 완료 |
| 범버카 | 11 | ~$0.10 | 차량 승격 완료 |
| 아쿠아리움 | 7 | ~$0.06 | 검증 완료 |
| 기차여행 | 9 | ~$0.08 | 검증 완료 |
| 인형뽑기 | 42 | ~$0.30 | 대량 |
| 허브/UI | 10 | ~$0.08 | 아이콘/소품 |
| 합계 | ~104 | ~$0.82 | 실제 usage.cost 기록 |

- 일일 상한 $3.0. 실패/재시도 비용은 별도.
- 각 단계 후 `data/generation_history.json` 비용을 확인한다.

## 다음 즉시 작업

1. 인형뽑기 `data/assets.claw-machine.json` 작성 → 40개 아이템 배치 생성.
2. 과일/동물/탈것/사람은 투명 스프라이트, 기계는 review 유지.
3. `npm run typecheck && npm run build` → APK 확인.
4. 범퍼카 배경/장애물/이펙트와 허브 아이콘 순서로 마무리.
