# 2D 탱크 포격 게임 구현 계획

## 아키텍처 결정

| 결정 | 선택 | 이유 |
|---|---|---|
| 렌더링 방식 | SVG (Canvas 아님) | 사용자 확정 사항. jsdom은 Canvas 2D context를 지원하지 않지만 SVG는 실제 DOM이라 Vitest + Testing Library로 탱크 위치·각도·지형 파괴 상태·목표물 제거를 직접 단언할 수 있다 |
| 게임 로직 구조 | 순수 함수(`lib/tank-game/*`)로 로직을 분리하고, React 훅(`hooks/useTankGameEngine.ts`)은 `requestAnimationFrame`으로 `dt`를 계산해 순수 함수를 호출하는 얇은 wiring만 담당 | 로직을 rAF/타이머 mocking 없이 직접 테스트 가능하게 만든다 |
| 랜덤성 주입 | 지형·장애물·목표물 생성, 바람/날씨 갱신 함수는 RNG를 인자로 받는다 (기본값 `Math.random`) | 테스트에서 시드 고정 함수를 주입해 결정론적으로 단언한다 |
| 라우트 위치 | 신규 라우트 `app/tank-game/page.tsx` | 기존 데모 루트 페이지(`app/page.tsx`)를 보존하고, 필요 시 되돌리기 쉽다 |
| 상태 관리 | React `useReducer` + `useRef` (외부 상태 라이브러리 미도입) | 프로젝트에 이미 있는 의존성만으로 충분하고, 불필요한 의존성 추가를 피한다 |
| 포탄 착탄 판정 기준선 | 지형 충돌 이전에는 고정 baseline(y=0, 화면 하단) 기준으로 도달 거리를 측정 | S5(바람/날씨 궤도 영향)를 지형 파괴 시스템(S6) 이전에 독립적으로 테스트 가능하게 분리 |

## 인프라 리소스

None

## 데이터 모델

### GameState (런타임 상태, 영속 저장 없음)
- level: number
- status: 'ready' | 'aiming' | 'levelClear' | 'gameOver' | 'gameClear'
- lives: number
- ammoRemaining: number
- tank: Tank
- wind: Wind
- weather: 'clear' | 'rain' | 'snow'
- terrain: Terrain
- obstacles: Obstacle[]
- targets: Target[]
- projectile: Projectile | null
- explosion: Explosion | null
- nextWeatherChangeAt: number

### Tank
- x, angle, power: number
- charging: boolean

### Terrain
- heights: number[] (x 컬럼별 높이 heightmap)

### Obstacle / Target
- id: string
- x, y, radius: number
- destroyed: boolean

### Projectile
- x, y, vx, vy: number

### Wind
- direction: 1 | -1
- speed: number

## 필요 스킬

| 스킬 | 적용 Task | 용도 |
|---|---|---|
| shadcn | Task 2 | "게임 시작" 버튼에 기존 `Button` 컴포넌트 재사용, className으로 기본 스타일 덮어쓰지 않기 |
| next-best-practices | Task 2 | 신규 라우트 `app/tank-game/page.tsx` 작성 시 파일 컨벤션·`'use client'` 경계 확인 |
| vercel-react-best-practices | Task 5 | 매 프레임 바뀌는 포탄 좌표는 `rerender-use-ref-transient-values`에 따라 `useRef`로 관리하고, 이동 로직은 `rerender-move-effect-to-event`에 따라 이벤트 핸들러에 둔다 |
| web-design-guidelines | Task 2, 10, 11, 12 | HUD·레벨 클리어/게임 오버/게임 클리어 메시지의 대비·포커스 상태 점검 |

## 영향 받는 파일

| 파일 경로 | 변경 유형 | 관련 Task |
|---|---|---|
| `types/tank-game.ts` | New | Task 1, 7 |
| `config/tank-game.ts` | New | Task 1, 12 |
| `lib/tank-game/terrain.ts` | New | Task 1, 8 |
| `lib/tank-game/level.ts` | New | Task 1 |
| `lib/tank-game/physics.ts` | New | Task 5, 7 |
| `lib/tank-game/weather.ts` | New | Task 6 |
| `lib/tank-game/collision.ts` | New | Task 8, 10 |
| `hooks/useTankGameEngine.ts` | New | Task 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 |
| `components/tank-game/GameScene.tsx` | New | Task 2, 3, 5, 8, 9, 10 |
| `components/tank-game/Hud.tsx` | New | Task 2, 4, 5, 7 |
| `components/tank-game/LevelMessage.tsx` | New | Task 10, 11, 12 |
| `app/tank-game/page.tsx` | New | Task 2 |

## Tasks

### Task 1: 지형·장애물·목표물 랜덤 생성 로직

- **담당 판정 기준**: 없음 (기반 작업 — Task 8의 S6, Task 10의 S8, Task 12의 S10이 이 로직 위에서 검증된다)
- **크기**: M (4 파일)
- **의존성**: None
- **참조**:
  - 없음
- **구현 대상**:
  - `types/tank-game.ts`
  - `config/tank-game.ts` (MOVE_RANGE, WIND_CHANGE_INTERVAL_MS[5000,15000], LIVES=3, AMMO_BUFFER=2, TOTAL_LEVELS=15, GRAVITY 등 상수 + `targetCountForLevel(level)` 커브)
  - `lib/tank-game/terrain.ts` (`generateTerrain(rng)`, `generateObstacles(rng, terrain)`)
  - `lib/tank-game/level.ts` (`createLevel(levelNumber, rng)` → terrain·obstacles·targets·ammo 조합)
  - 각 colocated `*.test.ts`
- **검증**: `bun run test -- lib/tank-game`
  - `generateTerrain`이 유효 범위 내 heightmap을 반환하는지, `createLevel(n)`의 목표물 수가 `targetCountForLevel(n)`과 일치하는지 단정

---

### Task 2: 게임 진입 화면과 HUD

- **담당 판정 기준**: INV-1
- **크기**: M (4 파일)
- **의존성**: Task 1
- **참조**:
  - shadcn + "button" (게임 시작 버튼)
  - next-best-practices + "file-conventions" (신규 라우트)
  - `components/component-example.tsx` (기존 Card/Button 사용 패턴)
- **구현 대상**:
  - `hooks/useTankGameEngine.ts` (Task 1의 `createLevel(1)`로 초기 상태만 생성하는 스켈레톤)
  - `components/tank-game/GameScene.tsx` (SVG로 지형 polygon, 탱크, 장애물, 목표물 렌더)
  - `components/tank-game/Hud.tsx` (바람·날씨·남은 포탄·남은 목숨·레벨·각도·파워를 GameState로부터 표시)
  - `app/tank-game/page.tsx` ("게임 시작" 버튼 → 엔진 마운트)
  - 각 colocated `*.test.tsx` (페이지는 `app/tank-game/__tests__/page.test.tsx`)
- **검증**: `bun run test -- tank-game`
  - `[INV-1]` 서로 다른 GameState를 `Hud`에 주입해 바람·날씨·포탄·목숨·레벨 텍스트가 모두 렌더되고 값 변경 시 갱신되는지 확인

---

### Checkpoint: Tasks 1~2 이후
- [x] 모든 테스트 통과: `bun run test`
- [x] 빌드 성공: `bun run build`
- [x] 커버리지 검사 통과: `scripts/spec-coverage.sh tank-game --tests` (INV-1만 해당, 나머지는 이후 Task 예정대로 미인용)
- [x] `/tank-game` 진입 시 지형·탱크·목표물·HUD가 표시되는 것이 end-to-end로 동작

---

### Task 3: 탱크 좌우 이동

- **담당 판정 기준**: S1-1, S1-2, S1-3, INV-2
- **크기**: S (2 파일)
- **의존성**: Task 2
- **참조**:
  - 없음
- **구현 대상**:
  - `hooks/useTankGameEngine.ts` (MOVE_TANK 액션 + ←→ keydown/keyup 리스너, `config.MOVE_RANGE` 경계 clamp)
  - `components/tank-game/GameScene.tsx` (탱크 SVG의 x 위치 반영)
- **검증**: `bun run test -- useTankGameEngine|GameScene`
  - `[S1-1]`/`[S1-2]` 렌더된 페이지에 → / ← keydown을 시뮬레이션해 탱크 SVG의 위치 속성이 이동하는지 확인
  - `[S1-3]`/`[INV-2]` 경계까지 이동 후 같은 방향키를 계속 눌러도 더 이상 이동하지 않는지 확인

---

### Task 4: 포신 각도 조절

- **담당 판정 기준**: S2-1, S2-2
- **크기**: S (2 파일)
- **의존성**: Task 3
- **참조**:
  - 없음
- **구현 대상**:
  - `hooks/useTankGameEngine.ts` (ADJUST_ANGLE 액션 + ↑↓ 리스너)
  - `components/tank-game/Hud.tsx` (각도 값 표시가 정적 초기값이 아닌 동적 상태를 반영하도록 연결)
- **검증**: `bun run test -- useTankGameEngine|Hud`
  - `[S2-1]`/`[S2-2]` ↑/↓ keydown 시뮬레이션 후 Hud에 표시된 각도 텍스트가 증가/감소하는지 확인

---

### Task 5: 파워 충전 및 발사

- **담당 판정 기준**: S3-1, S3-2
- **크기**: M (4 파일)
- **의존성**: Task 4
- **참조**:
  - vercel-react-best-practices + "rerender-use-ref-transient-values" (포탄 좌표는 매 프레임 갱신되므로 ref로 관리)
- **구현 대상**:
  - `lib/tank-game/physics.ts` (`stepProjectile(state, dt)`: 중력만 적용하는 기본 포물선, baseline y=0 도달 시 비활성화)
  - `hooks/useTankGameEngine.ts` (스페이스바 keydown 시 파워 충전 시작, keyup 시 발사 + rAF 루프로 `stepProjectile` 호출, 포탄 수 1 감소)
  - `components/tank-game/GameScene.tsx` (포탄 SVG 렌더)
  - `components/tank-game/Hud.tsx` (파워 게이지 표시)
  - 각 colocated 테스트
- **검증**: `bun run test -- tank-game`
  - `[S3-1]` 스페이스바를 누른 상태를 유지하며 시간 진행 → Hud 파워 게이지 값이 증가하는지 확인
  - `[S3-2]` 스페이스바를 뗀 시점의 파워로 포탄이 생성되고 남은 포탄 수가 1 감소하는지 확인

---

### Task 6: 바람·날씨 랜덤 변경과 화면 표시

- **담당 판정 기준**: S4-1, S4-2
- **크기**: S (2 파일)
- **의존성**: Task 2
- **참조**:
  - 없음
- **구현 대상**:
  - `lib/tank-game/weather.ts` (`pickWind(rng)`, `pickWeather(rng)`, `scheduleNextChangeMs(rng)` → `config.WIND_CHANGE_INTERVAL_MS` 범위)
  - `hooks/useTankGameEngine.ts` (tick에서 경과 시간이 `nextWeatherChangeAt`을 넘으면 갱신)
- **검증**: `bun run test -- weather|useTankGameEngine`
  - `[S4-1]`/`[S4-2]` `vi.useFakeTimers()` + 주입한 시드 RNG로 시간을 진행시켜 Hud의 바람·날씨 텍스트가 새 값으로 갱신되는지 확인

---

### Task 7: 바람·날씨가 포탄 궤도에 미치는 영향

- **담당 판정 기준**: S5-1, S5-2, S5-3, S5-4
- **크기**: M (4 파일)
- **의존성**: Task 5, Task 6
- **참조**:
  - 없음
- **구현 대상**:
  - `types/tank-game.ts` (`Wind`에 표시용 오차 필드 추가, 예: `displaySpeed` — 눈 날씨일 때 실제 적용 `speed`와 다르게 계산되는 값)
  - `lib/tank-game/physics.ts` (`stepProjectile`에 바람 가속도, 비 날씨 감속, 눈 날씨 저각도 마찰 효과 추가)
  - `lib/tank-game/weather.ts` (날씨 갱신 시 눈이면 `displaySpeed`에 오차를 부여하는 계산 추가)
  - `hooks/useTankGameEngine.ts` (발사 시 현재 wind/weather를 physics 호출에 전달)
  - `components/tank-game/Hud.tsx` (바람 세기는 `wind.displaySpeed`를 렌더 — 맑음/비에서는 `speed`와 동일, 눈에서는 오차가 반영된 값)
- **검증**: `bun run test -- physics|weather|Hud`
  - `[S5-1]` 동일 angle/power, 순풍 vs 역풍 vs 무풍 조건으로 각각 시뮬레이션해 도달 거리 순서를 비교
  - `[S5-2]` 동일 조건에서 맑음 vs 비의 도달 거리를 비교
  - `[S5-3]` 눈 날씨의 GameState를 `Hud`에 주입해 렌더된 바람 세기 텍스트(`displaySpeed`)가 실제 적용값(`speed`)과 다를 수 있음을 확인
  - `[S5-4]` 낮은 각도에서 맑음 vs 눈의 도달 거리를 비교

---

### Checkpoint: Tasks 3~7 이후
- [x] 모든 테스트 통과: `bun run test`
- [x] 빌드 성공: `bun run build`
- [x] 커버리지 검사 통과: `scripts/spec-coverage.sh tank-game --tests` (S1~S5, INV-1만 해당, 나머지는 이후 Task 예정대로 미인용)
- [x] 이동·조준·발사·바람/날씨 표시와 궤도 영향이 end-to-end로 동작

---

### Task 8: 지형·장애물 파괴

- **담당 판정 기준**: S6-1, S6-2, INV-3
- **크기**: M (4 파일)
- **의존성**: Task 5 (포탄 비행 시스템 필요)
- **참조**:
  - 없음
- **구현 대상**:
  - `lib/tank-game/collision.ts` (`hitsTerrain(projectile, terrain)`, `hitsObstacle(projectile, obstacles)`)
  - `lib/tank-game/terrain.ts` (`destroyTerrainAt(heights, x, radius)`, 장애물 `destroyed` 플래그 처리; radius는 낙하 속도·높이에 비례)
  - `hooks/useTankGameEngine.ts` (tick마다 지형/장애물 충돌 검사를 Task 5의 baseline(y=0) 판정보다 먼저 수행한다. 지형 heightmap이 커버하는 x 범위 안에서는 지형 충돌이 우선하고, 범위를 벗어난 경우에만 기존 baseline 판정으로 포탄을 비활성화한다)
  - `components/tank-game/GameScene.tsx` (갱신된 heightmap과 장애물 상태 렌더)
- **검증**: `bun run test -- terrain|collision|tank-game`
  - `[S6-1]` 지형 좌표를 향해 발사 → 명중 지점 주변 heightmap이 낮아지고 GameScene의 지형 polygon points가 갱신되는지 확인
  - `[S6-2]` 높은 낙하(큰 낙하 속도) vs 낮은 낙하로 각각 파괴한 반경을 비교
  - `[INV-3]` 같은 지점을 다시 겨냥해도(또는 레벨 재도전 전까지) 파괴된 지형이 복구되지 않는지 확인

---

### Task 9: 지형 붕괴에 따른 탱크 하강

- **담당 판정 기준**: S7-1
- **크기**: S (2 파일)
- **의존성**: Task 8
- **참조**:
  - 없음
- **구현 대상**:
  - `hooks/useTankGameEngine.ts` (매 tick 탱크 x 위치의 지형 높이를 조회해 탱크 y를 그 높이로 갱신)
  - `components/tank-game/GameScene.tsx` (탱크 SVG의 y 위치 반영)
- **검증**: `bun run test -- useTankGameEngine|GameScene`
  - `[S7-1]` 탱크 바로 아래 지형을 파괴한 뒤 tick을 진행시켜 탱크 SVG의 y 위치가 낮아진 지형 표면과 일치하는지 확인

---

### Checkpoint: Tasks 8~9 이후
- [x] 모든 테스트 통과: `bun run test`
- [x] 빌드 성공: `bun run build`
- [x] 커버리지 검사 통과: `scripts/spec-coverage.sh tank-game --tests` (S1~S6, INV-1~INV-3만 해당, 나머지는 이후 Task 예정대로 미인용)
- [x] 지형·장애물 파괴와 탱크 하강이 end-to-end로 동작

---

### Task 10: 목표물 명중과 레벨 클리어

- **담당 판정 기준**: S8-1, S8-2
- **크기**: M (4 파일)
- **의존성**: Task 8
- **참조**:
  - web-design-guidelines (레벨 클리어 메시지 대비·포커스)
- **구현 대상**:
  - `lib/tank-game/collision.ts` (`hitsTarget(projectile, targets)`)
  - `hooks/useTankGameEngine.ts` (명중 시 target 제거 + explosion 상태 세팅, 남은 목표물 0이면 status='levelClear' 후 `createLevel(level+1)`로 다음 레벨 진입)
  - `components/tank-game/GameScene.tsx` (목표물 제거·폭발 이펙트 렌더)
  - `components/tank-game/LevelMessage.tsx` ("레벨 클리어" 표시, 신규)
- **검증**: `bun run test -- collision|tank-game|LevelMessage`
  - `[S8-1]` 포탄이 목표물 좌표에 명중하도록 시뮬레이션 → 목표물 SVG가 사라지고 폭발 이펙트 요소가 나타나며 남은 목표물 수가 감소하는지 확인
  - `[S8-2]` 레벨의 마지막 목표물 명중 시 "레벨 클리어" 텍스트가 표시되고 다음 레벨(증가한 목표물 수)로 전환되는지 확인

---

### Task 11: 레벨 실패와 목숨 소모

- **담당 판정 기준**: S9-1, S9-2, S9-3
- **크기**: S (2 파일)
- **의존성**: Task 10
- **참조**:
  - 없음
- **구현 대상**:
  - `hooks/useTankGameEngine.ts` (목표물이 남은 채 ammoRemaining이 0이 되면 lives 1 감소; lives>0이면 같은 레벨 번호로 `createLevel` 재호출(새 지형·새 바람), lives===0이면 status='gameOver')
  - `components/tank-game/LevelMessage.tsx` ("게임 오버" 표시 추가)
- **검증**: `bun run test -- useTankGameEngine|LevelMessage`
  - `[S9-1]`/`[S9-2]` 포탄을 목표물에 명중시키지 않고 모두 소진 → 남은 목숨이 감소하고 새 지형으로 같은 레벨이 재시작되는지 확인 (재생성된 heightmap이 이전과 달라지는지 시드 비교)
  - `[S9-3]` 목숨을 0까지 소진 → "게임 오버" 텍스트가 표시되는지 확인

---

### Task 12: 난이도 진행과 게임 클리어

- **담당 판정 기준**: S10-1, S10-2, S10-3
- **크기**: M (3 파일)
- **의존성**: Task 11
- **참조**:
  - 없음
- **구현 대상**:
  - `config/tank-game.ts` (`targetCountForLevel`이 1~15 구간에서 비감소임을 보장하도록 커브 확정)
  - `hooks/useTankGameEngine.ts` (레벨 클리어 시 `level === TOTAL_LEVELS`이면 status='gameClear')
  - `components/tank-game/LevelMessage.tsx` ("게임 클리어" 표시 추가)
- **검증**: `bun run test -- config|useTankGameEngine|LevelMessage`
  - `[S10-1]` 레벨 1~15의 `targetCountForLevel` 값을 순회하며 비감소(이전 레벨 이상)인지 단정
  - `[S10-2]` 각 레벨의 포탄 허용 수(`targetCount + AMMO_BUFFER`)가 목표물 수보다 많은지 단정
  - `[S10-3]` 15레벨을 연속 클리어하는 흐름을 시뮬레이션해 "게임 클리어" 텍스트가 표시되는지 확인

---

### 최종 Checkpoint
- [x] spec.md의 **End-to-end 검증** 절차를 실행하고, 통과한 판정 기준의 체크박스를 spec.md에서 켠다 (체크는 실행 증거로만 켠다)

## 미결정 항목

- `targetCountForLevel`의 정확한 증가 폭(예: 3레벨마다 +1 vs 매 레벨 +1)은 Task 12 구현 중 TDD로 확정한다. spec S10-1의 제약("이전 레벨 이상")만 만족하면 되므로 구현 시점의 밸런싱 판단에 맡긴다.
