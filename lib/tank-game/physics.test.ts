import { describe, expect, it } from "vitest"
import { POWER_VELOCITY_SCALE } from "@/config/tank-game"
import type { GameState, Wind } from "@/types/tank-game"
import { stepProjectile } from "./physics"

function makeState(projectile: GameState["projectile"], overrides: Partial<GameState> = {}): GameState {
  return {
    level: 1,
    status: "ready",
    lives: 3,
    ammoRemaining: 5,
    tank: { x: 400, y: 100, angle: 90, power: 0, charging: false },
    wind: { direction: 1, speed: 0, displaySpeed: 0 },
    weather: "clear",
    terrain: { heights: [100] },
    obstacles: [],
    targets: [],
    projectile,
    explosion: null,
    nextWeatherChangeAt: 0,
    levelTransitionAt: null,
    ...overrides,
  }
}

describe("stepProjectile", () => {
  it("returns null when there is no projectile in flight", () => {
    expect(stepProjectile(makeState(null), 0.1)).toBeNull()
  })

  it("applies gravity to reduce vy and moves x/y by velocity over dt", () => {
    const state = makeState({ x: 0, y: 50, vx: 100, vy: 100, launchAngle: 45 })
    const next = stepProjectile(state, 0.1)
    expect(next).not.toBeNull()
    expect(next!.x).toBeCloseTo(10)
    expect(next!.vy).toBeLessThan(100)
    expect(next!.vx).toBe(100)
  })

  it("deactivates (returns null) once the projectile reaches the y=0 baseline", () => {
    const state = makeState({ x: 0, y: 1, vx: 0, vy: -50, launchAngle: 90 })
    expect(stepProjectile(state, 0.1)).toBeNull()
  })
})

const DT = 1 / 60
const MAX_STEPS = 3000

function landingDistance(angleDeg: number, power: number, wind: Wind, weather: GameState["weather"]): number {
  const angleRad = (angleDeg * Math.PI) / 180
  const speed = power * POWER_VELOCITY_SCALE
  let projectile: GameState["projectile"] = {
    x: 0,
    y: 0,
    vx: Math.cos(angleRad) * speed,
    vy: Math.sin(angleRad) * speed,
    launchAngle: angleDeg,
  }
  const baseState = makeState(projectile, { wind, weather })

  for (let i = 0; i < MAX_STEPS; i++) {
    const next = stepProjectile({ ...baseState, projectile }, DT)
    if (next === null) break
    projectile = next
  }
  return projectile.x
}

describe("wind effect on trajectory [S5-1]", () => {
  it("[S5-1] a tailwind (same direction as travel) lands farther than no wind, which lands farther than a headwind", () => {
    const angle = 45 // fires to the right (vx > 0)
    const power = 80
    const noWind: Wind = { direction: 1, speed: 0, displaySpeed: 0 }
    const tailwind: Wind = { direction: 1, speed: 30, displaySpeed: 30 }
    const headwind: Wind = { direction: -1, speed: 30, displaySpeed: 30 }

    const tailwindDistance = landingDistance(angle, power, tailwind, "clear")
    const noWindDistance = landingDistance(angle, power, noWind, "clear")
    const headwindDistance = landingDistance(angle, power, headwind, "clear")

    expect(tailwindDistance).toBeGreaterThan(noWindDistance)
    expect(noWindDistance).toBeGreaterThan(headwindDistance)
  })

  it("[S5-1] holds symmetrically for a leftward launch (angle > 90, vx < 0)", () => {
    const angle = 135 // fires to the left (vx < 0)
    const power = 80
    const noWind: Wind = { direction: 1, speed: 0, displaySpeed: 0 }
    const tailwind: Wind = { direction: -1, speed: 30, displaySpeed: 30 } // blows left, same as travel
    const headwind: Wind = { direction: 1, speed: 30, displaySpeed: 30 } // blows right, opposes travel

    const tailwindDistance = Math.abs(landingDistance(angle, power, tailwind, "clear"))
    const noWindDistance = Math.abs(landingDistance(angle, power, noWind, "clear"))
    const headwindDistance = Math.abs(landingDistance(angle, power, headwind, "clear"))

    expect(tailwindDistance).toBeGreaterThan(noWindDistance)
    expect(noWindDistance).toBeGreaterThan(headwindDistance)
  })
})

describe("rain effect on trajectory [S5-2]", () => {
  it("[S5-2] rain shortens the landing distance compared to clear weather under the same wind", () => {
    const angle = 45
    const power = 80
    const wind: Wind = { direction: 1, speed: 0, displaySpeed: 0 }

    const clearDistance = landingDistance(angle, power, wind, "clear")
    const rainDistance = landingDistance(angle, power, wind, "rain")

    expect(rainDistance).toBeLessThan(clearDistance)
  })
})

describe("snow effect at low angles on trajectory [S5-4]", () => {
  it("[S5-4] firing at a low angle in snow lands shorter than the same low angle in clear weather", () => {
    const lowAngle = 15
    const power = 80
    const wind: Wind = { direction: 1, speed: 0, displaySpeed: 0 }

    const clearDistance = landingDistance(lowAngle, power, wind, "clear")
    const snowDistance = landingDistance(lowAngle, power, wind, "snow")

    expect(snowDistance).toBeLessThan(clearDistance)
  })
})
