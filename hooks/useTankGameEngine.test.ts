import { act, fireEvent, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  LEVEL_TRANSITION_DELAY_MS,
  MOVE_RANGE,
  POWER_VELOCITY_SCALE,
  TOTAL_LEVELS,
  WIND_CHANGE_INTERVAL_MS,
} from "@/config/tank-game"
import { mulberry32 } from "@/lib/tank-game/mulberry32"
import { heightAt } from "@/lib/tank-game/terrain"
import type { GameState, Target } from "@/types/tank-game"
import { createInitialState, reducer, useTankGameEngine } from "./useTankGameEngine"

const NO_INPUT = { left: false, right: false, up: false, down: false, charging: false }

// dt is clamped per-tick inside the reducer, so simulating several seconds requires looping
// small steps rather than dispatching one huge-dt TICK.
function advanceTicks(state: GameState, totalSeconds: number, rng: ReturnType<typeof mulberry32>): GameState {
  const STEP = 0.05
  let current = state
  for (let elapsed = 0; elapsed < totalSeconds; elapsed += STEP) {
    current = reducer(current, { type: "TICK", dt: STEP, input: NO_INPUT, rng })
  }
  return current
}

describe("useTankGameEngine - tank movement", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S1-1] holding ArrowRight moves the tank to the right", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startX = result.current.state.tank.x

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowRight" })
      vi.advanceTimersByTime(500)
      fireEvent.keyUp(window, { key: "ArrowRight" })
    })

    expect(result.current.state.tank.x).toBeGreaterThan(startX)
  })

  it("[S1-2] holding ArrowLeft moves the tank to the left", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startX = result.current.state.tank.x

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowLeft" })
      vi.advanceTimersByTime(500)
      fireEvent.keyUp(window, { key: "ArrowLeft" })
    })

    expect(result.current.state.tank.x).toBeLessThan(startX)
  })

  it("[S1-3][INV-2] the tank stops at the boundary of the movable range and does not cross it", () => {
    const { result } = renderHook(() => useTankGameEngine())

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowRight" })
      vi.advanceTimersByTime(20000)
      fireEvent.keyUp(window, { key: "ArrowRight" })
    })
    expect(result.current.state.tank.x).toBe(MOVE_RANGE.max)

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowRight" })
      vi.advanceTimersByTime(1000)
      fireEvent.keyUp(window, { key: "ArrowRight" })
    })
    expect(result.current.state.tank.x).toBe(MOVE_RANGE.max)
  })
})

describe("useTankGameEngine - barrel angle", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S2-1] holding ArrowUp increases the displayed angle", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startAngle = result.current.state.tank.angle

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowUp" })
      vi.advanceTimersByTime(300)
      fireEvent.keyUp(window, { key: "ArrowUp" })
    })

    expect(result.current.state.tank.angle).toBeGreaterThan(startAngle)
  })

  it("[S2-2] holding ArrowDown decreases the displayed angle", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startAngle = result.current.state.tank.angle

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowDown" })
      vi.advanceTimersByTime(300)
      fireEvent.keyUp(window, { key: "ArrowDown" })
    })

    expect(result.current.state.tank.angle).toBeLessThan(startAngle)
  })
})

describe("useTankGameEngine - power charge and fire", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S3-1] holding Space charges the power gauge up over time", () => {
    const { result } = renderHook(() => useTankGameEngine())

    act(() => {
      fireEvent.keyDown(window, { key: " " })
      vi.advanceTimersByTime(150)
    })
    const midPower = result.current.state.tank.power
    expect(midPower).toBeGreaterThan(0)

    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(result.current.state.tank.power).toBeGreaterThan(midPower)

    act(() => {
      fireEvent.keyUp(window, { key: " " })
    })
  })

  it("[S3-2] releasing Space fires a projectile at the charged power and decrements remaining ammo by 1", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startAmmo = result.current.state.ammoRemaining

    act(() => {
      fireEvent.keyDown(window, { key: " " })
      vi.advanceTimersByTime(300)
    })
    const chargedPower = result.current.state.tank.power
    expect(chargedPower).toBeGreaterThan(0)

    act(() => {
      fireEvent.keyUp(window, { key: " " })
    })

    expect(result.current.state.ammoRemaining).toBe(startAmmo - 1)
    expect(result.current.state.tank.power).toBe(0)
    expect(result.current.state.projectile).not.toBeNull()
    // initial angle points straight up (90deg): all charged power becomes vy, vx stays 0
    expect(result.current.state.projectile!.vx).toBeCloseTo(0)
    expect(result.current.state.projectile!.vy).toBeCloseTo(chargedPower * POWER_VELOCITY_SCALE, 0)
  })
})

describe("useTankGameEngine - wind and weather changes", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S4-1][S4-2] wind and weather refresh once the scheduled interval elapses", () => {
    const rng = mulberry32(42)
    const { result } = renderHook(() => useTankGameEngine(rng))
    const initialWind = result.current.state.wind

    act(() => {
      vi.advanceTimersByTime(WIND_CHANGE_INTERVAL_MS[1] + 1000)
    })

    expect(result.current.state.wind).not.toEqual(initialWind)
    expect(["clear", "rain", "snow"]).toContain(result.current.state.weather)
    expect(result.current.state.nextWeatherChangeAt).toBeGreaterThan(-100)
    expect(result.current.state.nextWeatherChangeAt).toBeLessThanOrEqual(WIND_CHANGE_INTERVAL_MS[1])
  })
})

describe("useTankGameEngine - terrain destruction", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S6-1] firing straight up and letting the shell fall back craters the terrain near the impact", () => {
    const rng = mulberry32(11)
    const { result } = renderHook(() => useTankGameEngine(rng))
    const heightsBefore = result.current.state.terrain.heights.reduce((a, b) => a + b, 0)

    act(() => {
      fireEvent.keyDown(window, { key: " " })
      vi.advanceTimersByTime(200)
      fireEvent.keyUp(window, { key: " " })
      vi.advanceTimersByTime(5000)
    })

    expect(result.current.state.projectile).toBeNull()
    const heightsAfter = result.current.state.terrain.heights.reduce((a, b) => a + b, 0)
    expect(heightsAfter).toBeLessThan(heightsBefore)
  })

  it("[INV-3] terrain destroyed by an earlier impact stays destroyed on later ticks", () => {
    const rng = mulberry32(11)
    const { result } = renderHook(() => useTankGameEngine(rng))

    act(() => {
      fireEvent.keyDown(window, { key: " " })
      vi.advanceTimersByTime(200)
      fireEvent.keyUp(window, { key: " " })
      vi.advanceTimersByTime(5000)
    })
    const heightsAfterImpact = [...result.current.state.terrain.heights]

    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(result.current.state.terrain.heights).toEqual(heightsAfterImpact)
  })
})

describe("useTankGameEngine - tank descent after terrain collapse", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S7-1] the tank settles down onto the terrain surface once the ground beneath it is destroyed", () => {
    const rng = mulberry32(11)
    const { result } = renderHook(() => useTankGameEngine(rng))
    const groundBefore = result.current.state.tank.y

    act(() => {
      fireEvent.keyDown(window, { key: " " })
      vi.advanceTimersByTime(200)
      fireEvent.keyUp(window, { key: " " })
      vi.advanceTimersByTime(5000)
    })

    const groundAfterCrater = heightAt(result.current.state.terrain, result.current.state.tank.x)
    expect(groundAfterCrater).toBeLessThan(groundBefore)

    // give the tank plenty of extra ticks to finish settling onto the new (lower) surface
    act(() => {
      vi.advanceTimersByTime(5000)
    })

    expect(result.current.state.tank.y).toBeCloseTo(groundAfterCrater, 5)
    expect(result.current.state.tank.y).toBeLessThan(groundBefore)
  })
})

describe("reducer - target hits and level clear", () => {
  function baseState(targets: Target[]): GameState {
    const state = createInitialState(1, mulberry32(1))
    return {
      ...state,
      wind: { direction: 1, speed: 0, displaySpeed: 0 },
      targets,
      projectile: { x: 400, y: 100, vx: 0, vy: 0, launchAngle: 90 },
    }
  }

  it("[S8-1] a projectile reaching a target destroys it, shows an explosion, and decrements the remaining count", () => {
    const hitTarget: Target = { id: "t1", x: 400, y: 100, radius: 15, destroyed: false }
    const otherTarget: Target = { id: "t2", x: 600, y: 100, radius: 15, destroyed: false }
    const state = baseState([hitTarget, otherTarget])

    const next = reducer(state, { type: "TICK", dt: 0.016, input: NO_INPUT, rng: mulberry32(5) })

    expect(next.targets.find((t) => t.id === "t1")!.destroyed).toBe(true)
    expect(next.targets.find((t) => t.id === "t2")!.destroyed).toBe(false)
    expect(next.explosion).not.toBeNull()
    expect(next.projectile).toBeNull()
    expect(next.targets.filter((t) => !t.destroyed)).toHaveLength(1)
  })

  it("[S8-2] destroying the last target shows levelClear and advances to the next level after the transition delay", () => {
    const onlyTarget: Target = { id: "only", x: 400, y: 100, radius: 15, destroyed: false }
    const state = baseState([onlyTarget])
    const rng = mulberry32(7)

    const afterHit = reducer(state, { type: "TICK", dt: 0.016, input: NO_INPUT, rng })
    expect(afterHit.status).toBe("levelClear")
    expect(afterHit.targets.every((t) => t.destroyed)).toBe(true)

    const afterTransition = advanceTicks(afterHit, LEVEL_TRANSITION_DELAY_MS / 1000 + 0.5, rng)
    expect(afterTransition.level).toBe(2)
    expect(afterTransition.status).toBe("ready")
    expect(afterTransition.targets.length).toBeGreaterThan(0)
    expect(afterTransition.targets.every((t) => !t.destroyed)).toBe(true)
  })
})

describe("reducer - level failure and life loss", () => {
  function failureState(lives: number, level = 3): GameState {
    const state = createInitialState(level, mulberry32(level))
    return {
      ...state,
      lives,
      ammoRemaining: 0,
      targets: [{ id: "remaining", x: 400, y: 100, radius: 15, destroyed: false }],
      projectile: null,
    }
  }

  it("[S9-1][S9-2] running out of ammo with targets remaining decrements lives and restarts the same level with new terrain", () => {
    const state = failureState(3, 3)
    const terrainBefore = state.terrain.heights

    const next = reducer(state, { type: "TICK", dt: 0.016, input: NO_INPUT, rng: mulberry32(123) })

    expect(next.lives).toBe(2)
    expect(next.level).toBe(3)
    expect(next.status).toBe("ready")
    expect(next.terrain.heights).not.toEqual(terrainBefore)
    expect(next.targets.every((t) => !t.destroyed)).toBe(true)
  })

  it("[S9-3] losing the last life shows gameOver", () => {
    const state = failureState(1, 3)

    const next = reducer(state, { type: "TICK", dt: 0.016, input: NO_INPUT, rng: mulberry32(123) })

    expect(next.lives).toBe(0)
    expect(next.status).toBe("gameOver")
  })
})

describe("reducer - game clear at the final level", () => {
  it("[S10-3] clearing level 15's last target shows gameClear instead of advancing to a level 16", () => {
    const state = createInitialState(TOTAL_LEVELS, mulberry32(TOTAL_LEVELS))
    const onlyTarget: Target = { id: "only", x: 400, y: 100, radius: 15, destroyed: false }
    const rng = mulberry32(50)

    const afterHit = reducer(
      { ...state, wind: { direction: 1, speed: 0, displaySpeed: 0 }, targets: [onlyTarget], projectile: { x: 400, y: 100, vx: 0, vy: 0, launchAngle: 90 } },
      { type: "TICK", dt: 0.016, input: NO_INPUT, rng }
    )
    expect(afterHit.status).toBe("levelClear")

    const afterTransition = advanceTicks(afterHit, LEVEL_TRANSITION_DELAY_MS / 1000 + 0.5, rng)

    expect(afterTransition.status).toBe("gameClear")
    expect(afterTransition.level).toBe(TOTAL_LEVELS)
  })
})

describe("reducer - input is frozen once the round is over", () => {
  it("ignores movement, aiming, and charging input while status is not 'ready'", () => {
    const state = createInitialState(1, mulberry32(1))
    const frozen: GameState = { ...state, status: "gameOver" }
    const input = { left: false, right: true, up: true, down: false, charging: true }

    const next = reducer(frozen, { type: "TICK", dt: 0.05, input, rng: mulberry32(2) })

    expect(next.tank.x).toBe(frozen.tank.x)
    expect(next.tank.angle).toBe(frozen.tank.angle)
    expect(next.tank.power).toBe(frozen.tank.power)
  })

  it("does not fire while status is not 'ready'", () => {
    const state = createInitialState(1, mulberry32(1))
    const frozen: GameState = { ...state, status: "gameOver", tank: { ...state.tank, power: 50 } }

    const next = reducer(frozen, { type: "FIRE" })

    expect(next).toBe(frozen)
    expect(next.projectile).toBeNull()
  })
})
