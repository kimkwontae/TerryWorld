# 로컬 AI 에셋 파이프라인

태리 놀이동산의 스프라이트 에셋을 로컬 GPU에서 직접 생성하기 위한 도구입니다.
ComfyUI + SDXL(Juggernaut XL v9)로 이미지를 만들고, `rembg`로 배경을 제거한 뒤
256×256 투명 PNG로 정규화하고, 모든 생성 이력을 `manifest.json`에 기록합니다.

- 런타임 위치: `~/.local/share/terryworld-assetgen/` (저장소 밖, 약 12GB)
- 출력 기본 위치: `public/assets/generated/` (gitignore 처리됨)
- 대상 GPU: GTX 1080 8GB (Pascal sm_61) 기준으로 검증됨

## 설치

```bash
./tools/assetgen/setup.sh
```

하는 일:

1. `uv` 설치 → Python 3.12 가상환경 생성
2. PyTorch **2.9.1 + CUDA 12.6** 설치 (Pascal sm_61 호환 확인됨)
3. ComfyUI 클론 + 의존성 설치
4. SDXL 체크포인트 `Juggernaut-XL_v9` 다운로드 (약 6.7GB)
5. `rembg` 알파 모델(`isnet-general-use`) 준비
6. CUDA 연산 검증

## 생성

터미널 1에서 서버를 켭니다.

```bash
./tools/assetgen/start-server.sh
# ComfyUI: http://127.0.0.1:8188
```

터미널 2에서 생성합니다.

```bash
./tools/assetgen/generate.sh --list                 # 스펙 키 목록
./tools/assetgen/generate.sh --dry-run --limit 3    # 프롬프트만 확인
./tools/assetgen/generate.sh --only animal-cow --overwrite
./tools/assetgen/generate.sh --only 'animal-*' --limit 8
./tools/assetgen/generate.sh --candidates 2         # 전체 82개, 2후보 중 CLIP 최고점 선택
```

정확도를 위해 프롬프트는 **대상 → 스타일 → 카테고리 힌트** 순서로 조합하고,
배경은 흰색으로 생성한 뒤 알파를 제거합니다. `--candidates N`을 주면 키마다
N장을 생성해 `openai/clip-vit-base-patch32` 코사인 유사도를 재고, **프레임에
닿아 잘린 후보를 먼저 탈락**시킨 뒤 **큰 연결요소(객체)가 1개인 후보**,
그다음 유사도가 가장 높은 것을 저장합니다(시간 N배). 알파 후처리는 희미한
halo를 무시하고 solid 픽셀의 가장 큰 연결요소만 남겨 캔버스의 88%를 채웁니다.
결과 폴더에 `_contact-sheet.png` 검수 시트도 생성됩니다.

### 파생 에셋 (재색칠 · 창문 구멍)

같은 모양에 색만 다른 차량은 색깔별로 다시 생성하지 않습니다.

```bash
# 범버카: 저장소의 파란 범버카 1장에서 채도 높은 본체만 5색으로 파생
"$ASSETGEN_VENV/bin/python" tools/assetgen/recolor.py \
  --kind car --body-mode saturated \
  --base public/assets/cars/car-blue.png --sheet

# 객차: 기존 노란 객차 1장을 중성 회색 본체로 바꾸고, 큰 창문 3개를 뚫는다.
#       (원본 창문이 3개가 아니어도 synthetic 모드로 고정 위치에 뚫는다)
"$ASSETGEN_VENV/bin/python" tools/assetgen/train_windows.py \
  --source public/assets/fluent/train-car-yellow.png \
  --mode synthetic

# 객차 4색 파생 (trainLayout.ts도 함께 갱신됨)
"$ASSETGEN_VENV/bin/python" tools/assetgen/recolor.py --kind train --sheet
```

`recolor.py`는 저채도·고명도 본체 픽셀만 타깃 색으로 곱연산하므로
고무 범퍼, 바퀴, 유리창은 원본 그대로 유지되고 실루엣도 100% 동일합니다.

주요 옵션:

| 옵션 | 설명 |
| --- | --- |
| `--only a,b` / `--only 'food-*'` | 키 또는 glob 선택 |
| `--limit N` | 앞에서 N개만 |
| `--overwrite` | 기존 파일 덮어쓰기 |
| `--size 256` | 최종 스프라이트 크기 (정사각) |
| `--steps 30 --cfg 6` | 샘플러 설정 |
| `--seed 20261203` | 기준 시드 (키별로 결정적으로 파생) |
| `--no-alpha` | 배경 유지 (전체 화면 배경용) |
| `--out PATH` | 출력 디렉터리 변경 |
| `--server URL` | ComfyUI 주소 변경 |

## 출력과 검수

```
public/assets/generated/
├── animal-cow.png       # 256x256 RGBA
├── food-carrot.png
└── manifest.json        # 모델/프롬프트/시드/알파모델/생성시각/라이선스
```

1. `manifest.json`과 이미지를 함께 검수합니다.
2. 3세 대상이므로 **무섭거나 복잡한 결과, 텍스트/손가락 아티팩트, 상표 유사성**을 확인합니다.
3. 채택한 파일을 아래 승격 스크립트로 `public/assets/fluent/`에 반영합니다.
   기존 파일은 `public/assets/_backup/promote-<timestamp>/`에 자동 백업됩니다.
   `decor-*`, `car-*`처럼 대상 경로가 다른 키는 `map.json`이 처리합니다.
   `car-*`는 `public/assets/cars/car-*.png`로 승격되며, PNG가 없을 때만
   AssetManager의 Graphics 플레이스홀더가 사용됩니다.
4. `public/licenses/`에 모델/도구 라이선스 증빙을 보관합니다.

```bash
./tools/assetgen/promote.sh --dry-run          # 미리보기
./tools/assetgen/promote.sh --only 'animal-*'  # 카테고리만
./tools/assetgen/promote.sh                    # generated/ 전체 반영
```

`public/assets/generated/`는 `.gitignore`에 포함되어 있습니다. 최종 채택본만
실제 에셋 경로에 넣어 커밋하세요.

## 스타일/프롬프트 조정

- `prompts.json`의 `style_prefix`, `negative`, 카테고리별 접미사, 체크포인트를 수정합니다.
- `spec.json`의 `items[].subject`로 개별 대상을 조정합니다.
- LoRA를 쓰려면 `~/.local/share/terryworld-assetgen/ComfyUI/models/loras/`에
  `.safetensors`를 넣고 `--lora 파일명.safetensors --lora-strength 0.8`을 지정합니다.

## 모델/라이선스

| 구성 | 라이선스 | 비고 |
| --- | --- | --- |
| Juggernaut XL v9 (SDXL) | CreativeML OpenRAIL++-M | 상업 사용 가능, OpenRAIL 사용 제한 준수 |
| PyTorch | BSD-3 | |
| ComfyUI | GPL-3.0 (도구) | 생성물에는 전파되지 않음 |
| rembg / isnet-general-use | MIT / Apache-2.0 | 알파 컷아웃 |
| uv | Apache-2.0 / MIT | |

- 생성물에는 모델명, 프롬프트, 시드, 생성일, 라이선스를 `manifest.json`에 자동 기록합니다.
- **FLUX.1 [dev]는 비상업 라이선스**이므로 이 파이프라인 기본값으로 쓰지 않습니다.
- 배포 전 `docs/ASSET_GUIDE.md`와 `docs/DECISIONS.md`의 AI 에셋 정책을 함께 확인하세요.

## 문제 해결

- **OOM**: 브라우저/다른 GPU 앱을 닫고, `RESERVE_VRAM=1.0`으로 서버를 재시작하거나
  `start-server.sh`에 `--lowvram`을 추가합니다.
- **검은 이미지/NaN**: 서버가 `--fp32-vae`로 실행 중인지 확인합니다.
- **서버 연결 실패**: `http://127.0.0.1:8188/system_stats`가 응답하는지 확인합니다.
- **모델을 바꾸고 싶다**: `CHECKPOINT=다른파일.safetensors ./tools/assetgen/start-server.sh`
  (파일은 `ComfyUI/models/checkpoints/`에 있어야 함)
