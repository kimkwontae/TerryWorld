# 3D 에셋 파이프라인

2D PNG 파이프라인(`tools/assetgen/openrouter/`)과 분리된 GLB 전용 작업 공간입니다.
게임에서 사용하는 최종 GLB는 `public/assets/3d/<game>/`에 둡니다.

## 현재 아쿠아리움 세트

```bash
# 프로젝트 원본 로우폴리 GLB 생성 (Three.js)
node tools/assetgen3d/make_aquarium_glbs.mjs

# 구조/삼각형/라이선스 검증
python tools/assetgen3d/validate_glb.py public/assets/3d/aquarium
```

생성물:

```text
public/assets/3d/aquarium/
├─ fish-blue.glb
├─ fish-tropical.glb
├─ fish-blowfish.glb
├─ fish-shark.glb
├─ fish-dolphin.glb
├─ decor-rock.glb
├─ decor-seaweed.glb
├─ decor-coral.glb
└─ manifest.json
```

- 노드 이름 규약: `body`, `tail`, `finL`, `finR`, `finDorsal`,
  `eyeL`, `eyeR`
- 물고기는 +X 방향을 바라봅니다.
- `tail`/`finL`/`finR`는 런타임에서 회전 애니메이션을 적용합니다.
- 라이선스: 프로젝트 원본(Three.js 생성). 외부 모델은 CC0만 사용하고
  `manifest.json`에 출처를 기록합니다.

## Blender 교체 작업

Blender에서 만든 모델을 같은 키/노드 이름으로 내보내면 코드 변경 없이 교체됩니다.

1. Apply all transforms
2. Origin을 중심(또는 발)에 맞춤
3. Y-up, meter 단위
4. Decimate / Merge by Distance로 로우폴리 유지
5. 텍스처는 512px 이하 또는 vertex color
6. glTF 2.0 Binary (.glb), +Y up
7. 애니메이션 clip 이름은 `swim`, `idle` 등 고정
8. 아래 draft 폴더에 저장

```text
tools/assetgen3d/out/aquarium/
├─ manifest.json
├─ fish-blue.glb
└─ ...
```

## 검수/승격

```bash
python tools/assetgen3d/validate_glb.py tools/assetgen3d/out/aquarium
python tools/assetgen3d/promote3d.py --game aquarium --dry-run
python tools/assetgen3d/promote3d.py --game aquarium
```

- 검증 실패 시 승격하지 않습니다.
- 기존 파일은 `public/assets/3d/_backup/<game>-<timestamp>/`에 백업됩니다.
- `tools/assetgen3d/out/`와 `_backup/`은 gitignore 대상입니다.

## 성능 기준

| 항목 | 목표 |
| --- | --- |
| 삼각형 | 모델당 20k 이하 (아쿠아리움 전체 50k 이하) |
| draw calls | 100 이하 (아쿠아리움) |
| 텍스처 | 512px 이하 |
| 소재 | MeshStandardMaterial + flatShading |

`?debug3d=1`로 FPS/draw calls/geometry/texture 수를 화면에 표시할 수 있습니다.
