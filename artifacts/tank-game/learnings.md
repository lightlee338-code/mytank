---
triggers: [spec-coverage.sh, "테스트 미인용", checkpoint, 중간 체크포인트]
status: verified
scope: this-repo (scripts/spec-coverage.sh)
date: 2026-07-23
---
## 중간 체크포인트에서 spec-coverage.sh --tests는 전체 통과를 기대하지 않는다

**지시문**: `scripts/spec-coverage.sh <feature> --tests`는 spec.md의 모든 ID를 검사하며 아직 구현하지 않은 Task의 ID는 항상 "테스트 미인용"으로 실패한다. 중간 체크포인트에서는 그 시점까지 완료된 Task가 담당하는 ID만 걸러서 확인하고, 나머지 ID의 실패는 정상으로 간주한다. 전체 통과는 plan.md의 "최종 Checkpoint"에서만 요구된다.
**에피소드**: Checkpoint(Tasks 1~2) 실행 시 INV-1을 제외한 S1~S10, INV-2, INV-3이 모두 "테스트 미인용"으로 보고됐다. Task 3~12가 아직 구현되지 않았으므로 당연한 결과였다.
**증거**: commit c5a43d7 이후 `scripts/spec-coverage.sh tank-game --tests` 실행 결과, INV-1은 실패 목록에 없고 나머지 미구현 ID만 실패로 보고됨.

---
triggers: [ANGLE_MAX, "포신 각도", tank-game angle, physics.ts, wind direction, S5-1]
status: verified
scope: this-repo (artifacts/tank-game)
date: 2026-07-23
---
## 탱크 포신 각도 범위를 0-90이 아닌 0-180으로 넓혀 양방향 발사를 지원한다

**지시문**: `config/tank-game.ts`의 `ANGLE_MIN/ANGLE_MAX`는 0~180이다 (0=오른쪽 수평, 90=수직, 180=왼쪽 수평). MOVE_RANGE(250~550)가 화면 전체 너비(0~800)의 일부만 커버하므로, 각도가 0~90(오른쪽 전용)이면 탱크 왼쪽에 생성된 목표물을 원천적으로 맞출 수 없다. 바람 가속도(`wind.direction * wind.speed`)는 발사체의 진행 방향과 무관하게 그대로 더하면 된다 — "같은 방향=가속, 반대 방향=감속"은 부호 연산에서 자연히 나온다. 별도의 "발사 방향 상대 판정" 로직은 불필요하다.
**에피소드**: Task 5(파워 충전 및 발사) 구현 중 발사 속도 벡터(`vx=cos(angle)*speed`, `vy=sin(angle)*speed`)를 설계하면서, 각도가 0~90으로 제한되면 항상 오른쪽으로만 발사되어 왼쪽 목표물이 도달 불가능함을 발견했다. 별도의 "방향" 상태를 추가하는 대신 각도 범위를 0~180으로 넓혀 각도 하나로 양방향을 표현하도록 단순화했다. Task 7에서 실제로 `stepProjectile`에 `vx += wind.direction * wind.speed * WIND_ACCEL_SCALE * dt`를 그대로 적용해봤더니, 부호 연산만으로 순풍/역풍 효과가 올바르게 나왔다 (hypothesis에서 우려했던 "vx 부호 대비 판정" 로직은 실제로 불필요했음).
**증거**: commit c68531e (각도 범위 확장), commit ed9a803의 `lib/tank-game/physics.ts` + `lib/tank-game/physics.test.ts`의 `[S5-1]` 테스트(순풍 > 무풍 > 역풍 도달거리 통과).

---
triggers: [Projectile, launchAngle, physics.ts, "낮은 각도", SNOW_LOW_ANGLE, S5-4]
status: verified
scope: this-repo (artifacts/tank-game)
date: 2026-07-23
---
## 눈 날씨의 "낮은 각도" 판정은 실시간 tank.angle이 아니라 발사 시점 각도를 저장해서 써야 한다

**지시문**: 비행 중인 포탄에 각도 의존적인 효과(예: 눈 날씨 저각도 저항)를 적용해야 하면, 매 tick의 `state.tank.angle`을 참조하지 말고 발사 시점 각도를 `Projectile`에 필드로 저장해 두고 그것을 참조하라. `Projectile` 타입은 plan.md의 데이터 모델에 없던 `launchAngle: number` 필드가 추가됐다.
**에피소드**: S5-4("눈 날씨에서 낮은 각도로 발사하면 도달 거리가 짧아진다")를 구현하면서, 포탄이 날아가는 동안 플레이어가 조준 각도(`tank.angle`)를 계속 바꿀 수 있고, 순간 속도 벡터의 각도(`atan2(vy, vx)`)는 중력 때문에 낙하할수록 항상 수평에 가까워져 "낮은 각도로 쐈는지"를 사후에 판별하는 기준이 될 수 없음을 발견했다. 발사 시점에 `launchAngle: state.tank.angle`을 포탄에 박아 넣어 비행 내내 불변으로 참조하는 방식으로 해결했다.
**증거**: commit ed9a803, `types/tank-game.ts`의 `Projectile.launchAngle`, `lib/tank-game/physics.ts`의 `SNOW_LOW_ANGLE_THRESHOLD` 분기, `lib/tank-game/physics.test.ts`의 `[S5-4]` 테스트 통과.

---
triggers: [Claude_Browser, preview_start, rAF, "requestAnimationFrame", HMR, "Fast Refresh", 라이브 브라우저, tank-game 체크포인트]
status: verified
scope: this-repo (mcp__Claude_Browser 도구 + Next dev 서버, 이 샌드박스 한정)
date: 2026-07-23
---
## rAF 루프가 있는 실시간 게임은 이 샌드박스의 Claude_Browser로 라이브 검증하기 어렵다

**지시문**: `useTankGameEngine`처럼 `requestAnimationFrame` tick 루프 + 전역 keydown/keyup 리스너를 쓰는 화면을 이 환경에서 수동 브라우저 검증할 때는 (1) 검증 도중 소스 파일을 절대 수정하지 않는다 — 편집이 Fast Refresh를 트리거하면 진행 중이던 rAF 루프/리스너가 겹쳐 실행되며 state가 오염된다. (2) `preview_start`로 만든 서버 프로세스가 세션 중 예고 없이 죽는다 (`preview_list`가 빈 배열 반환) — 매 상호작용 전에 `preview_list`로 생존을 확인하고, 죽어있으면 재시작 후 처음부터 다시 테스트한다. (3) 그래도 클릭 한 번만으로 각도가 바뀌고 포탄 수가 줄어드는 등 입력하지 않은 변화가 관찰되면, 이는 코드 버그가 아니라 이전 세션의 "유령" 상태/입력이 남아있는 도구 결함일 가능성이 높다 — 이 경우 라이브 검증을 무리하게 반복하지 말고, 결정론적 RNG + `vi.useFakeTimers()` 기반 자동화 테스트(이미 S1~S5를 34개 테스트로 커버함)를 1차 근거로 삼고, 사용자에게 라이브 검증이 불확실했음을 투명하게 보고한다.
**에피소드**: Task 7 체크포인트에서 Hud.tsx의 바람 세기 소수점 표시를 고치며 동시에 브라우저로 라이브 조작 테스트를 하다가, 파일 저장 → Fast Refresh가 게임 진행 중에 발생했고 이후 앵글이 거꾸로 줄어들거나(90→54) 스페이스바를 누르지 않았는데 포탄 수가 줄어드는 등 설명 불가능한 상태 변화가 반복 관찰됐다. `preview_list`가 계속 빈 배열을 반환해 서버 프로세스가 반복적으로 죽고 있었음도 함께 확인됨. 파일 수정 없이 깨끗한 상태에서 단발 조작(ArrowUp 1회)만 시도했을 때는 90→120으로 정상 증가해, 코드 자체는 정상이고 조작 방식(파일 수정 병행, 서버 불안정)이 원인이었음을 확인했다.
**증거**: 이 세션의 browser 도구 호출 기록 — `preview_list` 빈 배열 반복, `read_console_messages`에서 "[Fast Refresh] rebuilding" 로그, 단발 ArrowUp 테스트에서 각도 90→120 정상 동작. 코드 정확성의 1차 근거는 `bun run test`의 34개 통과 테스트(S1-1~S5-4).
**추가 확인 (최종 코드 리뷰 수정 검증 단계)**: `mcp__Claude_Browser__computer`의 `key` 액션(예: `{action:"key", text:"Right"}`)은 keydown→keyup을 거의 동시에(실제 경과 시간 없이) 보내는 것으로 보인다 — 이동/충전처럼 "누르고 있는 시간"에 비례해 값이 바뀌는 상호작용에는 변화가 전혀 관측되지 않아 마치 입력이 씹힌 것처럼 보였다. `mcp__Claude_Browser__javascript_tool`로 `window.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight'}))` → `await new Promise(r=>setTimeout(r,400))` → `keyup`을 직접 실행해 원하는 실제 경과 시간을 만들어주니 탱크가 정확히 예상 거리(400→448, MOVE_SPEED*0.4s)만큼 이동했다. **지시문 보강**: 이 앱에서 "누르고 있기"를 라이브 검증할 때는 `computer` 도구의 `key` 액션 대신 `javascript_tool`로 KeyboardEvent를 직접 dispatch하고 `setTimeout`으로 원하는 hold 시간을 확보하라.

---
triggers: [useReducer, reducer 테스트, "충돌 시뮬레이션", hitsTarget, 랜덤 배치, 조준 계산, S8-1]
status: verified
scope: this-repo (artifacts/tank-game)
date: 2026-07-23
---
## 랜덤 배치된 목표물에 실제 물리로 명중시키는 테스트 대신 reducer를 직접 export해서 단위 테스트한다

**지시문**: `useTankGameEngine`처럼 위치가 랜덤 생성되는 요소(목표물·장애물)에 대해 "명중" 시나리오를 테스트해야 하면, 탄도학을 역산해 실제로 맞히는 각도/파워를 계산하려 하지 말고 `reducer`(와 `Action` 타입, `createInitialState`)를 hook 밖으로 `export`해서 원하는 위치의 `projectile`을 직접 주입한 `GameState`를 만들어 `reducer(state, action)`을 호출한다. CLAUDE.md의 "게임 로직은 순수 함수로" 원칙과도 맞는다 — reducer도 결국 `(state, action) => state` 순수 함수이므로 직접 테스트 가능해야 한다.
**에피소드**: S8-1(포탄이 목표물에 명중)을 테스트하면서, 목표물이 레벨마다 랜덤 x 좌표에 생성되기 때문에 시드 RNG로 사전에 정확한 좌표를 알아내고 그 좌표에 명중하는 각도/파워를 역산하는 것은 과도하게 복잡하고 깨지기 쉬웠다. `reducer`를 export하고 `projectile: { x: target.x, y: target.y, vx: 0, vy: 0, ... }`을 직접 만들어 `TICK` 액션을 한 번 dispatch하는 방식으로 바꾸니 결정론적이고 간단해졌다.
**증거**: commit e6ef4c5, `hooks/useTankGameEngine.ts`의 `export function reducer`/`export type Action`, `hooks/useTankGameEngine.test.ts`의 `[S8-1]`/`[S8-2]` 테스트.

---
triggers: [requestAnimationFrame, "dt clamp", "게임 루프", game loop, 탭 비활성화, backgrounded tab, status gating, 독립 코드 리뷰]
status: verified
scope: this-repo (rAF 기반 실시간 게임 feature 전반에 적용 가능)
date: 2026-07-23
---
## rAF 게임 루프는 dt를 항상 clamp하고, 플레이어 입력은 항상 게임 status로 게이팅한다

**지시문**: `requestAnimationFrame` 기반 tick 루프를 만들 때는 처음부터 두 가지를 반드시 넣는다. (1) `dt = Math.min(rawDt, MAX_DT)` — 탭이 백그라운드로 가면 브라우저가 rAF를 멈췄다가 재개 시 `rawDt`가 수 초 단위로 커질 수 있고, 물리 공식에 `dt`가 배율로 들어가면(마찰 계수 `1 - DRAG*dt` 등) 부호가 뒤집히거나 충돌 판정을 건너뛰는(터널링) 버그로 이어진다. (2) 이동·조준·차징·발사 같은 "플레이어 입력 처리" 블록은 전부 `state.status === "ready"`(정상 플레이 상태) 조건으로 감싼다 — 그렇지 않으면 레벨클리어/게임오버/게임클리어 화면에서도 캐릭터가 계속 움직이는 것이 사용자에게 그대로 보인다. 둘 다 처음 tick 루프를 설계하는 Task(이 feature에서는 Task 3, 파워/발사 도입은 Task 5)에서 바로 넣는 편이 나중에 되짚어 고치는 것보다 싸다.
**에피소드**: Task 3~12까지 구현할 때는 이 둘을 넣지 않고도 모든 테스트가 통과했다 — 테스트가 `vi.useFakeTimers()`로 항상 작은 고정 `dt`를 주고, 항상 `status`가 정상 플레이 상태인 시나리오만 구성했기 때문에 두 버그 모두 커버되지 않았다. Task 12 완료 후 독립 코드 리뷰(에이전트에게 위임)에서 둘 다 지적됐고, 수정 후 회귀 테스트(레벨 전환 테스트 2개)가 깨져서 "한 번의 큰 dt로 전환 딜레이를 건너뛰는" 기존 테스트 방식 자체가 dt clamp와 상충한다는 것도 함께 드러났다 — 테스트를 여러 번의 작은 tick을 누적하는 `advanceTicks` 헬퍼로 바꿔서 해결했다.
**증거**: commit a6a651d — `config/tank-game.ts`의 `MAX_DT`, `hooks/useTankGameEngine.ts`의 `Math.min(action.dt, MAX_DT)`와 `if (state.status === "ready")` 게이팅, `hooks/useTankGameEngine.test.ts`의 `advanceTicks` 헬퍼 + "input is frozen once the round is over" 테스트 2개.
