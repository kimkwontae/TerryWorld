# Three.js 3D 확장 설계서

> 기준: `main` @ `2f44c85` + 3D 작업 브랜치 `feature/threejs-3d`  
> 작성일: 2026-12-09  
> 관련 문서: `HANDOFF.md`, `docs/DECISIONS.md`, `tools/assetgen/openrouter/PLAN.md`

이 문서는 기존 Phaser 2D 게임을 유지하면서 Three.js 3D 레이어를 추가하는
설계와 단계별 실행 계획입니다. 1단계 기반 시스템을 먼저 만들고, 아쿠아리움에서
검증한 뒤 범퍼카 → 나머지 게임 → 허브 순서로 확장합니다.

---

## 1. 현재 저장소 분석

### 1.1 렌더링/루프

- `src/main.ts`에서 `new Phaser.Game(createGameConfig('game-container'))`로 시작.
- Phaser 설정: `type: Phaser.AUTO`, `Scale.ENVELOP`, 디자인 기준 1280×720,
  Arcade Physics, `activePointers: 2`.
- `src/game/viewport.ts`가 기기 비율에 맞춰 `VIEW.width/height`를 1280×720
  이상으로 늘리고, 1280×720 안전 영역을 중앙에 유지한다.
- 각 Scene은 `create()`에서 `applyViewportCamera(this)`로 카메라 스크롤을
  `VIEW.left/top`에 맞춘다.
- `BackdropScene`이 모든 Scene 뒤에 전체 화면 그라데이션을 그린다.
- Scene 렌더링은 Phaser의 단일 WebGL(또는 Canvas) 컨텍스트에서 이루어진다.

### 1.2 Scene 생명주기

- `BaseGameScene`이 공통 HUD(홈/일시정지), 앱 숨김/복귀, 홈 이동을 담당.
- 각 게임 Scene은 `create()`, `update(time, delta)`, `SHUTDOWN`, `PAUSE`를 사용.
- `PauseScene`은 게임 Scene을 `pause()`하고 오버레이를 띄운다.
- `ResultScene`은 게임 종료 후 보상/스티커를 지급하고 허브로 돌아간다.
- `applyViewport(game)`가 `VIEWPORT_RESIZED`를 모든 Scene에 전파한다.

### 1.3 입력

- Phaser Input이 모든 터치/드래그를 처리한다.
- 동물농장/기차/아쿠아리움은 `dragstart/drag/dragend`와
  `pointer.worldX/worldY`를 사용한다.
- 범퍼카는 `TouchSteerInput`이 포인터를 읽어 차량 조향 벡터를 만든다.
- 인형뽑기는 `Button` 컨테이너의 `pointerdown`을 사용한다.
- 3D에서도 **Phaser가 입력의 단일 진실**이 되어야 한다. Three는 입력을
  직접 받지 않고, Phaser 좌표를 Raycaster용 NDC로 변환해 전달받는다.

### 1.4 에셋

- 2D 스프라이트: `public/assets/fluent/`, `public/assets/cars/`,
  `public/assets/kenney/`, `public/assets/toon/`.
- 모든 2D 에셋은 `src/game/assets.ts`의 key/path로 관리하고
  `PreloadScene`에서 로드한다.
- 3D 에셋은 아직 없음. `public/assets/3d/`를 새로 만들고 GLB를 둔다.
- 기존 OpenRouter 파이프라인은 2D PNG 전용이므로 3D와 분리한다.

### 1.5 빌드/배포

- Vite 6 + TypeScript 5.9 strict.
- Capacitor 8 Android, GitHub Actions에서 debug APK 빌드.
- Termux에는 Java/Android SDK가 없어 로컬 APK 빌드는 불가.
- Android WebView에서 실제 터치/오디오/FPS 검증은 아직 미완료.

---

## 2. 아키텍처 결정

### 2.1 채택: Phaser 위에 투명 3D 레이어

```text
┌─────────────────────────────────────────────┐
│  DOM: #game-container                       │
│                                             │
│  ┌───────────────────────────────────────┐  │
│  │ Phaser canvas (z-index 1)             │  │
│  │  - HUD, 텍스트, 먹이, 버튼, 입력       │  │
│  │  - 투명 배경(3D Scene에서만)           │  │
│  └───────────────────────────────────────┘  │
│  ┌───────────────────────────────────────┐  │
│  │ Three canvas (z-index 0, pointer:none)│  │
│  │  - 3D 방/수조/물고기/장식/조명         │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

- **Phaser**: 게임 로직, Scene, HUD, 텍스트, 입력, 오디오, 저장, 보상 유지.
- **Three.js**: 3D 장면 렌더링만 담당. 입력은 받지 않는다.
- **Three canvas는 Phaser canvas 뒤**에 둔다.
- 3D Scene에서는 Phaser canvas를 투명하게 만들고, `BackdropScene`을 숨긴다.
  Phaser Scene은 UI만 그리고, Three가 방/수조 배경까지 그린다.
- 2D Scene에서는 기존처럼 Phaser가 전체 배경을 그리므로 투명 canvas여도
  시각적 차이가 없다.

이 방식의 장점:

- 기존 2D 게임을 한 번에 갈아엎지 않고 게임별로 전환할 수 있다.
- HUD/먹이/버튼/드래그 판정을 Phaser 그대로 유지한다.
- 3D 실패 시 기존 2D Scene으로 즉시 fallback할 수 있다.
- Three canvas를 화면 전체에 두고, Phaser UI만 위에 얹으면 되므로
  좌표 정렬이 단순하다.

### 2.2 단일 Three 렌더러 공유

- Three canvas/WebGLRenderer는 앱 전체에서 **하나만** 만든다.
  (`ThreeRendererManager` 싱글턴)
- 3D Scene이 바뀔 때 root Object3D만 교체한다.
- 여러 3D Scene이 동시에 활성화되지 않도록 `activeRoot` 하나만 허용한다.
- 이렇게 하면 WebGL 컨텍스트 수를 Phaser 1 + Three 1 = 2개로 제한한다.

### 2.3 장기 검토: 단일 렌더러

장기적으로는 Phaser와 Three를 하나의 WebGL 컨텍스트로 합치는 방안도 있다.

| 방식 | 장점 | 단점 |
| --- | --- | --- |
| 분리 캔버스(채택) | 점진적 전환, 롤백 쉬움, Phaser UI 유지 | WebGL 컨텍스트 2개, 합성 비용 |
| Phaser Canvas renderer + Three WebGL | WebGL 1개 | Phaser 2D 성능 저하 가능 |
| 단일 WebGL 커스텀 렌더러 | GPU/메모리 최적 | 구현 난이도 매우 높음, 회귀 위험 |

1단계에서는 분리 캔버스로 시작하고, Android WebView에서 FPS/GPU 메모리를
측정한 뒤 필요하면 단일 렌더러를 재검토한다.

### 2.4 Feature flag와 fallback

`src/three/config.ts`에 게임별 플래그를 둔다.

```ts
export const THREE_FLAGS = {
  aquarium: true,
  bumper: false,
  train: false,
  farm: false,
  claw: false,
  hub: false,
} as const;
```

- URL `?3d=0`이면 모든 3D를 끄고 기존 2D로 실행.
- `?3d=1`이면 강제 3D.
- WebGL 미지원/초기화 실패 시 자동으로 2D Scene 유지.
- 3D Scene은 기존 2D Scene을 삭제하지 않고, 렌더링 경로만 분기한다.

---

## 3. 1단계: 기반 시스템

### 3.1 모듈

```text
src/three/
├─ config.ts                 # feature flags, 성능 설정
├─ ThreeRendererManager.ts   # 단일 canvas/renderer, resize, render
├─ ThreeAssetManager.ts      # GLTFLoader, 캐시, clone, dispose
├─ ThreeCameraManager.ts     # ortho/perspective, VIEW 대응
├─ ThreeInputBridge.ts       # Phaser pointer → NDC → Raycaster
├─ ThreeAnimationManager.ts  # AnimationMixer, clip 재생/정지
├─ ThreeSceneBase.ts         # Scene 생명주기 어댑터
└─ demo/ThreeDemoScene.ts    # 개발용 검증 Scene (허브 미등록)
```

### 3.2 `ThreeRendererManager`

책임:

- `<canvas class="three-layer">`를 `#game-container`에 1회 생성.
- `WebGLRenderer({ canvas, alpha: true, antialias: true,
  powerPreference: 'high-performance' })`.
- `setClearColor(0x000000, 0)`.
- 픽셀 비율 상한: `Math.min(devicePixelRatio, 1.5)` (저사양 1.25 옵션).
- `setActiveRoot(root)` / `clearActiveRoot()`.
- `resize()`: 캔버스 CSS 크기와 `VIEW`에 맞춰 renderer/camera 갱신.
- `render()`: activeRoot가 있을 때만 렌더.
- `dispose()`: renderer.dispose, canvas 제거(앱 종료 시).
- `getStats()`: draw calls/triangles/memory (개발 오버레이용).

렌더 루프:

- 별도 `requestAnimationFrame`을 만들지 않는다.
- Phaser Scene의 `POST_UPDATE` 또는 `update()` 끝에서 `render()`를 호출한다.
- Scene이 pause되면 Phaser update가 멈추므로 3D도 자동으로 멈춘다.
- 앱이 hidden이면 `BaseGameScene`이 pause를 호출하므로 3D도 멈춘다.

### 3.3 `ThreeAssetManager`

책임:

- `GLTFLoader`로 GLB 로드.
- URL 단위 캐시: 같은 GLB를 여러 번 로드하지 않는다.
- `clone(key)`: `SkeletonUtils.clone`로 스키닝/노드 계층 복제.
- `dispose(key)` / `disposeAll()`: geometry/material/texture 해제.
- 진행률 콜백(선택).
- 로드 실패 시 명확한 에러와 2D fallback 신호.

API 초안:

```ts
await assets.load('fish-blue', 'assets/3d/aquarium/fish-blue.glb');
const fish = assets.instantiate('fish-blue'); // clone
assets.release('fish-blue'); // 참조 카운트가 0이면 dispose
```

### 3.4 `ThreeCameraManager`

- 아쿠아리움/허브: **OrthographicCamera**.
  - Phaser 좌표 `(x, y)`를 Three 좌표 `(x, -y)`로 매핑.
  - `left = VIEW.left`, `right = VIEW.left + VIEW.width`,
    `top = -VIEW.top`, `bottom = -(VIEW.top + VIEW.height)`.
  - 카메라 위치 `(VIEW.width / 2, -VIEW.height / 2, 1000)`,
    `lookAt`은 같은 x/y, z=0.
- 범퍼카/허브: PerspectiveCamera(추후).
- `resize()`에서 `VIEW`와 캔버스 비율에 맞춰 left/right/top/bottom 갱신.
- `screenToNdc(worldX, worldY)`는 InputBridge에서 사용.

### 3.5 `ThreeInputBridge`

- Phaser Scene의 `pointerdown/pointermove/pointerup`을 구독.
- `pointer.worldX/worldY`를 NDC로 변환:
  ```ts
  const nx = ((worldX - VIEW.left) / VIEW.width) * 2 - 1;
  const ny = -(((worldY - VIEW.top) / VIEW.height) * 2 - 1);
  ```
- `raycaster.setFromCamera({x: nx, y: ny}, camera)`.
- `raycast(objects)`로 교차 객체 반환.
- 드래그 상태(`isDown`, `startX/Y`, `deltaX/Y`) 제공.
- Phaser 입력을 소비하지 않는다. 기존 드래그/버튼과 공존한다.

### 3.6 `ThreeSceneBase`

Phaser Scene과 Three Scene을 연결하는 추상 클래스.

```ts
export abstract class ThreeSceneBase {
  protected readonly scene = new THREE.Scene();
  protected readonly camera: THREE.Camera;
  protected readonly assets = new ThreeAssetManager();
  protected readonly input: ThreeInputBridge;

  constructor(protected readonly phaser: Phaser.Scene, options: ThreeSceneOptions) {}
  async create(): Promise<void> {}
  update(deltaMs: number): void {}
  render(): void {}
  resize(): void {}
  dispose(): void {}
}
```

생명주기 연결:

- `create()`: renderer.show, root 등록, `POST_UPDATE` → render.
- `update(delta)`: Phaser Scene의 `update()`에서 호출. delta는 50ms 상한.
- `PAUSE`: renderer는 마지막 프레임 유지, mixer delta 정지.
- `RESUME`: clock 재설정(큰 delta 방지).
- `SHUTDOWN`: root 제거, assets.disposeAll, 이벤트 해제, renderer.hide.
- `VIEWPORT_RESIZED`: camera/renderer resize.

### 3.7 `ThreeAnimationManager`

- 모델별 `AnimationMixer` 관리.
- `play(key, clipName, { loop, clamp })`.
- `update(deltaSeconds)`.
- `stopAll()`, `dispose()`.
- GLB에 애니메이션이 없으면 코드 애니메이션(꼬리 회전, 상하 bob)을 사용.

### 3.8 검증 Scene

`ThreeDemoScene`(개발용, 허브 미등록):

- 투명 Phaser Scene + 3D 수조/물고기 2~3개.
- Phaser 텍스트/버튼이 3D 위에 보이는지 확인.
- 포인터로 3D 물고기 raycast/hover 확인.
- `?3d=0`으로 2D fallback 확인.
- `?scene=ThreeDemoScene`으로 직접 시작.

---

## 4. 2단계: 아쿠아리움 3D

### 4.1 3D로 옮기는 것

- 수조 프레임/유리/물/모래/바위/해초/산호
- 물고기 5종 모델 + 꼬리/지느러미 애니메이션
- 기포, 빛줄기, 먹이 반응
- 물고기 성장(스케일) 애니메이션
- 카메라/조명

### 4.2 Phaser에 남기는 것

- HUD(홈/일시정지), 제목/설명, 튜토리얼
- 먹이 컨테이너(드래그), `먹이` 라벨, 먹이 위치
- 승리 조건(`fish.size >= WIN_SIZE`), 결과/보상
- 입력 이벤트와 드래그 판정

### 4.3 레이어링

- AquariumScene이 3D 모드일 때:
  - `cameras.main.setBackgroundColor('rgba(0,0,0,0)')`
  - `BackdropScene`을 숨김
  - `drawTank()`를 호출하지 않음 (3D가 수조/방을 그림)
  - Phaser는 UI/먹이만 그림
- 2D 모드일 때는 기존 `drawTank()`/스프라이트 경로 그대로.
- Scene 종료 시 BackdropScene 복원.

### 4.4 논리/렌더 분리

- 기존 `FishView`의 `container.x/y`, `size`, `direction`, `eating`을
  **논리 상태**로 유지한다.
- 3D 모드에서는 Phaser 스프라이트를 `setVisible(false)`로 두고,
  3D `FishModel`이 논리 상태를 따라간다.
- `update()`에서 기존 이동/경계/성장 로직을 그대로 사용하고,
  마지막에 `sync3D()`로 위치/스케일/방향을 복사한다.
- 먹이 좌표는 Phaser `food.x/y`를 그대로 3D로 매핑한다.
- `feedFish()`의 성장/먹기 연출은 3D 모델 스케일/회전으로 대체하되,
  `fish.size`와 승리 조건은 기존 로직을 유지한다.

### 4.5 3D 수조 구성

- OrthographicCamera, `toThree(x,y) = (x,-y)`.
- 배경: 파스텔 그라데이션 평면/큰 박스.
- 수조: 뒤판, 좌우/아래 프레임, 투명 유리 평면.
- 모래: 낮은 박스 + 약간의 굴곡.
- 장식: GLB 인스턴스(바위/해초/산호) 또는 절차적 메쉬.
- 물고기: GLB 5종, `size`에 따라 스케일.
- 조명: AmbientLight + DirectionalLight + 따뜻한 PointLight.
- 안개/빛줄기: 반투명 평면, `depthWrite:false`.
- 기포: InstancedMesh 또는 작은 구체 풀.

### 4.6 승리 연출

- 기존 `completeWithFish()`를 유지하되, 3D 물고기를 중앙으로 이동/확대.
- Phaser 배너/사운드/보상은 그대로.

---

## 5. 3단계: 범퍼카 3D

- 차량 GLB 5색(또는 단일 모델 + 머티리얼 색상).
- 아이소메트릭 아레나: 바닥 타일, 벽, 콘, 범퍼.
- 차량 조향/회전/충돌: 기존 Arcade Physics 유지 또는 Three 물리로 대체.
  - 1차는 **Phaser Arcade Physics를 유지**하고 3D 모델만 동기화한다.
  - 충돌 반응/별 이펙트는 3D 파티클로 전환.
- 60초/자유 모드, 결과/보상 유지.

---

## 6. 4단계: 나머지 게임

### 6.1 기차여행

- 기관차 + 객차 4량 3D 모델.
- 5개 스테이지 배경(숲/마을/사막/눈밭/종점) 3D 디오라마.
- 승객은 기존 Kenney 2D 스프라이트를 창문 뒤에 유지하거나 3D로 교체.
- 창문 좌표(`trainLayout.ts`)는 3D 모델 기준으로 재산출.

### 6.2 동물농장

- 동물 8종 3D 모델 + idle/walk/eat 애니메이션.
- 먹이 8종 3D 모델.
- 드래그/먹이 반응/완료 조건 유지.

### 6.3 인형뽑기

- 기계/집게/상품 3D 모델.
- 집게 이동/집기 애니메이션.
- 단어 선택 UI는 Phaser 유지.

---

## 7. 5단계: 허브 3D

- 미니어처 아이소메트릭 놀이동산 디오라마.
- 5개 시설(농장/범퍼/기차/수조/인형뽑기)을 3D로 배치.
- 시설 터치 → 기존 Phaser 게임 Scene 진입.
- 허브 카드 UI는 Phaser 오버레이로 유지(3D 시설 위에 표시).
- 카메라 회전/줌은 옵션. 3세 대상이므로 과한 조작은 피한다.

---

## 8. 3D 에셋 파이프라인

### 8.1 위치/구조

```text
public/assets/3d/
├─ aquarium/
│  ├─ fish-blue.glb
│  ├─ fish-tropical.glb
│  ├─ fish-blowfish.glb
│  ├─ fish-shark.glb
│  ├─ fish-dolphin.glb
│  ├─ decor-rock.glb
│  ├─ decor-seaweed.glb
│  ├─ decor-coral.glb
│  └─ manifest.json
├─ bumper/
├─ train/
├─ farm/
├─ claw/
└─ hub/
```

`manifest.json` 항목:

```json
{
  "key": "fish-blue",
  "file": "fish-blue.glb",
  "license": "Project original (generated with Three.js)",
  "provenance": "tools/assetgen3d/make_aquarium_glbs.mjs",
  "scale": 1.0,
  "center": [0, 0, 0],
  "upAxis": "Y",
  "animationNodes": ["tail", "finL", "finR"],
  "maxTriangles": 2000
}
```

### 8.2 생성

- 1차: `tools/assetgen3d/make_aquarium_glbs.mjs`가 Three.js로 로우폴리
  GLB를 생성한다. (외부 저작권 이슈 없음)
- 2차: Blender에서 다듬은 GLB를 같은 경로에 둔다.
- Blender 후처리 체크리스트:
  - Apply all transforms
  - Origin to center / feet
  - Y-up, meters
  - Decimate/merge by distance
  - Texture atlas 또는 vertex color
  - Export glTF 2.0 binary (.glb), +Y up
  - animation clip 이름 고정

### 8.3 검증

`tools/assetgen3d/validate_glb.py`:

- 파일 존재/크기
- glTF version 2.0
- scene/node/mesh 수
- triangle 수 상한
- bounding box 크기/중심
- material/texture 수
- animation clip 이름
- 외부 URI 없는지 (GLB embedded)

### 8.4 승격/검수

`tools/assetgen3d/promote3d.py`:

- `--from`/`--to`/`--dry-run`
- manifest 검증
- 기존 파일 백업
- license/provenance 누락 시 실패
- `public/assets/3d/`만 대상으로 한다 (2D `promote.py`와 분리).

### 8.5 라이선스

- 프로젝트 생성 모델: 프로젝트 소유.
- 외부 모델: CC0만 우선 사용, `THIRD_PARTY_NOTICES.md`와
  `public/assets/3d/<game>/manifest.json`에 출처 기록.
- AI 생성 3D 모델을 쓰는 경우 모델/제공자 약관을 별도 확인한다.

---

## 9. 성능/Android WebView

### 9.1 예산(초기 목표)

| 항목 | 목표 |
| --- | --- |
| FPS | 50~60 (중급 Android) |
| draw calls | < 60 (아쿠아리움) |
| triangles | < 50k (아쿠아리움) |
| GPU 메모리 | < 80MB 추가 |
| WebGL 컨텍스트 | 2개 (Phaser + Three) |
| 픽셀 비율 | 1.25~1.5 |
| 텍스처 | 512 이하, 압축은 추후 |

### 9.2 최적화 원칙

- Low-poly, flat shading, vertex color 우선.
- 정적 장식은 merge/instancing.
- 그림자 맵은 기본 OFF, 필요 시 1개 저해상도.
- 투명 유리/물은 `depthWrite:false`, draw call 최소화.
- 파티클은 풀/InstancedMesh.
- Scene 종료 시 geometry/material/texture/render target dispose.
- visibility hidden/Scene pause 시 렌더 중단.
- `renderer.info`를 개발 오버레이에 표시.

### 9.3 메모리 누수 검증

- 허브 → 아쿠아리움 → 허브를 10회 반복.
- `renderer.info.memory.geometries/textures`가 증가하지 않는지 확인.
- `performance.memory`(Chrome) 또는 Android Studio Profiler.
- Scene 전환 후 `ThreeRendererManager`의 activeRoot가 null인지 확인.

---

## 10. 테스트 매트릭스

| 항목 | 2D 회귀 | 3D 아쿠아리움 |
| --- | --- | --- |
| typecheck/build | 필수 | 필수 |
| 허브/5개 카드 | 필수 | 필수 |
| 동물농장 | 필수 | - |
| 범퍼카 | 필수 | 추후 |
| 기차여행 | 필수 | 추후 |
| 아쿠아리움 | fallback | 필수 |
| 인형뽑기 | 필수 | 추후 |
| 드래그/터치 | 필수 | 필수 |
| 일시정지/복귀 | 필수 | 필수 |
| 앱 hidden/visible | 필수 | 필수 |
| 화면 회전/리사이즈 | 필수 | 필수 |
| Scene 반복 전환 | 필수 | 필수 |
| FPS/GPU 메모리 | - | 필수(실기기) |

---

## 11. 단계별 산출물/완료 기준

### 1단계

- [x] `src/three/*` 모듈 6종 (`ThreeRendererManager`, `ThreeAssetManager`,
      `ThreeCameraManager`, `ThreeInputBridge`, `ThreeSceneBase`,
      `ThreeAnimationManager`) + `config.ts`, `ThreeDebugHud.ts`
- [x] Three canvas + renderer + resize + dispose
- [x] GLB 로드/캐시/clone
- [x] Phaser pointer → Raycaster
- [x] 아쿠아리움에서 3D + Phaser UI 동시 표시 (코드 경로)
- [x] `?3d=0` fallback (headless 스크린샷으로 2D 확인)
- [x] typecheck/build
- [ ] 3D 1280×720 스크린샷 (현재 Termux headless Firefox는 WebGL 미지원)
- [ ] FPS/메모리 초기 측정 (실기기 필요)

### 2단계

- [x] 아쿠아리움 3D 수조/물고기/장식/기포 (GLB 8종 생성/검증)
- [x] 기존 먹이 드래그/성장/승리/보상 유지 (2D fallback 경로 유지)
- [x] 2D fallback 유지 (headless 스크린샷 확인)
- [x] Scene 종료 시 리소스 해제 (코드 경로)
- [ ] 실기기 터치/성능/3D 화면 확인

### 3단계 이후

- 범퍼카 → 기차 → 동물농장 → 인형뽑기 → 허브
- 각 단계마다 2D 회귀 + 3D 검증 + APK 빌드.

---

## 12. 리스크와 대응

| 리스크 | 대응 |
| --- | --- |
| Android WebView에서 WebGL 2개 컨텍스트 부담 | 단일 Three 렌더러, 픽셀 비율 상한, 3D Scene만 활성화, 실기기 측정 |
| Phaser canvas 투명 시 2D 배경 깨짐 | 2D Scene은 전체 배경을 그리므로 유지, 3D Scene만 Backdrop 숨김 |
| 좌표 불일치 | Ortho camera + `(x,-y)` 매핑, InputBridge 공통 사용 |
| GLB 로딩 실패 | 2D fallback, 로딩 에러 표시, 레퍼런스 모델 유지 |
| 메모리 누수 | `ThreeSceneBase.dispose()`에서 root traverse dispose, 10회 전환 테스트 |
| 번들 크기 증가 | Three 동적 import 검토, 3D Scene 진입 시 로드 |
| iOS/Android GPU 차이 | 저사양 프리셋, antialias/픽셀 비율 토글 |
| 기존 게임 회귀 | 게임별 feature flag, 2D 경로 보존, 단계별 스크린샷 |

---

## 13. 파일 변경 예상

1단계:

- `package.json` (+ `three`, `@types/three`)
- `src/three/*` 신규
- `src/game/createGameConfig.ts` (`transparent: true`, demo scene 등록)
- `src/style.css` (`.three-layer`, z-index)
- `index.html` (필요 시 overlay container)
- `src/game/events.ts` (필요 시 3D 이벤트)
- `docs/THREEJS_3D_PLAN.md` (이 문서)
- `docs/DECISIONS.md` (D-043)

2단계:

- `src/games/aquarium/AquariumScene.ts` (3D 분기)
- `src/three/aquarium/*` 신규
- `public/assets/3d/aquarium/*.glb` + manifest
- `tools/assetgen3d/*`

3단계 이후:

- 게임별 Scene/모델/매니저
- 허브 3D 디오라마

---

## 14. 첫 구현 순서

1. branch `feature/threejs-3d` 생성
2. `three`/`@types/three` 설치
3. `ThreeRendererManager` + canvas/CSS
4. `ThreeCameraManager` + `ThreeInputBridge`
5. `ThreeAssetManager` + GLB 테스트
6. `ThreeSceneBase` + `ThreeDemoScene`
7. typecheck/build + 1280×720 스크린샷
8. 아쿠아리움 3D 통합
9. GLB 물고기/장식 생성 및 검수
10. 2D fallback/회귀 테스트
11. Android WebView 실기기 테스트
12. APK/문서 갱신
