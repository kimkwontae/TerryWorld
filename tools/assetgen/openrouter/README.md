# OpenRouter 게임 에셋 생성 시스템

Termux + Python + OpenRouter 이미지 API로 Phaser 게임 에셋을 만들고,
로컬에서 배경 제거·크기 정규화·스프라이트 시트·Phaser 등록 보고서를
생성하는 독립 파이프라인입니다. GPU/ComfyUI는 사용하지 않습니다.

## 현재 범위

`--game <set>`으로 6개 세트를 처리합니다. 세트 정의는
`data/assets.<set>.json`, 생성 이력은 `data/<set>_manifest.json`에 남습니다.

| 세트 | 항목 수 | 내용 |
| --- | ---: | --- |
| `animal-farm` | 25 | 동물 8, 먹이 8, 소품 6 (표정/배경은 review) |
| `bumper-cars` | 6 | 차량 5색 + 이펙트, 아레나는 review |
| `train-travel` | 6 | 기관차 1, 객차 4, 배경 1 |
| `aquarium` | 7 | 물고기 5, 먹이 새우, 수조 배경(review) |
| `claw-machine` | 43 | 상품 37 + 기계/배경(review) |
| `hub` | 1 | 허브 카드 아이콘 |

- 기존 게임 코드는 자동으로 수정하지 않습니다. 생성물은
  `public/assets/generated-openrouter/`에 저장하고, 검수 후 기존
  `promote.py`로 기존 경로에 반영합니다.
- 검수 후 review로 남은 에셋 목록은 `HANDOFF.md` §7.2를 참고하세요.

## 모델

`config/models.json`:

| 역할 | 모델 | 용도 |
| --- | --- | --- |
| base | `recraft/recraft-v4.1-flash-v2` | 먹이, 소품, 배경 |
| character | `black-forest-labs/flux-3-image-klein` | 동물, 표정, 참조 기반 |
| fallback | Gemini 3 Pro Image, Seedream 5.0 Flash | 모델 미지원/오류 시 |

- OpenRouter 이미지 모델 목록은 `GET /api/v1/images/models`에서
  확인합니다(일반 `/models` 목록과 별개).
- FLUX Klein은 참조 이미지를 지원하지만 `background=transparent`
  파라미터는 지원하지 않습니다. 그래서 마젠타 배경으로 생성한 뒤
  Pillow로 로컬 크로마 컷아웃합니다.
- Seedream 계열로 대체되면 API 투명 배경도 지원합니다.
- 모델이 목록에 없거나 400/404/422를 반환하면 fallback으로 자동
  전환합니다. 401/402는 즉시 중단합니다.

## 설정

```bash
python -m pip install --user requests pillow numpy scipy
```

- `scipy`는 `scripts/postprocess.py`(erosion/거리 변환)와 `recolor.py`,
  `train_windows.py`가 `scipy.ndimage`를 쓰기 때문에 필수입니다.
  없으면 `selftest.py`가 `ModuleNotFoundError: No module named 'scipy'`로
  실패합니다.
- 검증한 버전(2026-12-14, Python 3.12.16): `requests` 2.34.2,
  `pillow` 13.0.0, `numpy` 2.5.5, `scipy` 1.18.1. `selftest.py` 통과.

API 키를 저장소 루트 `.env`에 넣습니다(`.env`는 gitignore).

```bash
OPENROUTER_API_KEY=sk-or-v1-...
```

## 실행

```bash
S=tools/assetgen/openrouter/scripts

# API 키/모델 가용성 확인 (과금 없음)
python $S/generate.py --check

# 프롬프트/모델/참조 확인 (과금 없음)
python $S/generate.py --dry-run

# 로컬 후처리/스프라이트 시트 자체 테스트 (과금 없음)
cd $S && python selftest.py && cd -

# 4개 대표 에셋만 생성 (동물 1, 먹이 1, 소품 1, 배경 1)
python $S/generate.py --test

# 동물농장 전체 25개 생성 (기본값)
python $S/generate.py

# 다른 세트 생성
python $S/generate.py --game aquarium
python $S/generate.py --game train-travel
python $S/generate.py --game claw-machine

# 특정 키만 재생성
python $S/generate.py --only animal-cow,food-carrot --force
```

결과:

```
public/assets/generated-openrouter/animal-farm/
├── base/                 # 검수 후 기존 게임에 반영할 스프라이트
├── review/               # 표정/배경 등 검토용
├── raw/                  # API 원본
└── _contact-sheet.png    # 한눈에 보는 검수 시트
```

## 후처리

- 마젠타/단색 배경을 flood-fill로 제거
- 1px erosion으로 색 번짐 제거
- 내용 bbox 기준 크롭, 6% 여백, 정사각 512×512
- 배경은 16:9 1536×864로 크롭/리사이즈
- 스프라이트 시트: `scripts/sprite_sheet.py`
- Phaser 등록 보고서: `scripts/phaser_register.py`
  - `src/game/assets.ts`의 키와 대상 경로를 검사해
    `data/phaser-registration.animal-farm.json` 생성
  - 소스 코드를 자동 수정하지 않고, 추가해야 할 엔트리만 제안

## 검수와 반영

1. `_contact-sheet.png`와 `base/`를 확인합니다.
2. 마음에 들지 않는 키만 `--only ... --force`로 재생성합니다.
3. 다음 명령으로 기존 경로에 반영합니다(원본은 자동 백업).

```bash
python tools/assetgen/promote.py \
  --from public/assets/generated-openrouter/animal-farm/base \
  --dry-run
python tools/assetgen/promote.py \
  --from public/assets/generated-openrouter/animal-farm/base
```

4. `python tools/assetgen/openrouter/scripts/phaser_register.py`로
   등록 상태를 확인합니다.
5. `npm run typecheck && npm run build` 후 APK를 다시 빌드합니다.

검증 기록(2026-12-14): `npm run typecheck`·`npm run build` 통과,
`selftest.py` 통과. 생성 API 호출은 실행하지 않았습니다(키 미설정).

## 비용/기록

- 모든 요청의 `usage.cost`를 `data/generation_history.json`에 기록합니다.
- `config/models.json`의 `daily_cap_usd`(기본 $3)를 넘으면 중단합니다.
- 기존 출력 파일이 있으면 건너뜁니다(`--force`로 재생성).
- 생성 이력과 프롬프트는 `data/animal-farm_manifest.json`에 남습니다.

## 주의

- 1차 검증 전에는 기존 게임 코드/에셋을 덮어쓰지 않습니다.
- AI 생성물의 최종 사용 조건은 모델/제공자 약관을 확인하고
  `docs/ASSET_GUIDE.md`·`licenses/`에 기록해야 합니다.
- 3세 대상이므로 손가락/눈/이빨 개수, 무서운 요소, 상표 유사성을
  검수합니다.
