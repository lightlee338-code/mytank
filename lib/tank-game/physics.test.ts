import { describe, expect, it } from "vitest"
import type { GameState } from "@/types/tank-game"
import { stepProjectile } from "./physics"

function makeState(projectile: GameState["projectile"]): GameState {
  return {
    level: 1,
    status: "aiming",
    lives: 3,
    ammoRemaining: 5,
    tank: { x: 400, angle: 90, power: 0, charging: false },
    wind: { direction: 1, speed: 0, displaySpeed: 0 },
    weather: "clear",
    terrain: { heights: [100] },
    obstacles: [],
    targets: [],
    projectile,
    explosion: null,
    nextWeatherChangeAt: 0,
  }
}

describe("stepProjectile", () => {
  it("returns null when there is no projectile in flight", () => {
    expect(stepProjectile(makeState(null), 0.1)).toBeNull()
  })

  it("applies gravity to reduce vy and moves x/y by velocity over dt", () => {
    const state = makeState({ x: 0, y: 50, vx: 100, vy: 100 })
    const next = stepProjectile(state, 0.1)
    expect(next).not.toBeNull()
    expect(next!.x).toBeCloseTo(10)
    expect(next!.vy).toBeLessThan(100)
    expect(next!.vx).toBe(100)
  })

  it("deactivates (returns null) once the projectile reaches the y=0 baseline", () => {
    const state = makeState({ x: 0, y: 1, vx: 0, vy: -50 })
    expect(stepProjectile(state, 0.1)).toBeNull()
  })
})
