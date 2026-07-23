import { describe, expect, it } from "vitest"
import { TERRAIN_DESTROY_BASE_RADIUS } from "@/config/tank-game"
import type { Obstacle, Terrain } from "@/types/tank-game"
import { destroyObstaclesInRadius, hitsObstacle, hitsTerrain, impactRadius } from "./collision"

const terrain: Terrain = { heights: [100, 100, 100] }

describe("hitsTerrain", () => {
  it("returns true once the projectile falls to or below the terrain surface", () => {
    expect(hitsTerrain({ x: 0, y: 100, vx: 0, vy: -1, launchAngle: 90 }, terrain)).toBe(true)
    expect(hitsTerrain({ x: 0, y: 99, vx: 0, vy: -1, launchAngle: 90 }, terrain)).toBe(true)
  })

  it("returns false while the projectile is still above the terrain surface", () => {
    expect(hitsTerrain({ x: 0, y: 101, vx: 0, vy: -1, launchAngle: 90 }, terrain)).toBe(false)
  })
})

describe("hitsObstacle", () => {
  const obstacles: Obstacle[] = [{ id: "a", x: 50, y: 100, radius: 10, destroyed: false }]

  it("returns true when the projectile is within a non-destroyed obstacle's radius", () => {
    expect(hitsObstacle({ x: 55, y: 105, vx: 0, vy: 0, launchAngle: 90 }, obstacles)).toBe(true)
  })

  it("returns false when out of range or the obstacle is already destroyed", () => {
    expect(hitsObstacle({ x: 500, y: 500, vx: 0, vy: 0, launchAngle: 90 }, obstacles)).toBe(false)
    const destroyed: Obstacle[] = [{ ...obstacles[0], destroyed: true }]
    expect(hitsObstacle({ x: 50, y: 100, vx: 0, vy: 0, launchAngle: 90 }, destroyed)).toBe(false)
  })
})

describe("impactRadius [S6-2]", () => {
  it("[S6-2] a faster-falling (higher-speed) impact produces a wider destroy radius than a slower one", () => {
    const slow = impactRadius({ x: 0, y: 0, vx: 0, vy: -20, launchAngle: 90 })
    const fast = impactRadius({ x: 0, y: 0, vx: 0, vy: -200, launchAngle: 90 })
    expect(fast).toBeGreaterThan(slow)
    expect(slow).toBeGreaterThanOrEqual(TERRAIN_DESTROY_BASE_RADIUS)
  })
})

describe("destroyObstaclesInRadius", () => {
  it("destroys only non-destroyed obstacles within the blast radius", () => {
    const obstacles: Obstacle[] = [
      { id: "near", x: 100, y: 100, radius: 10, destroyed: false },
      { id: "far", x: 500, y: 100, radius: 10, destroyed: false },
      { id: "already-gone", x: 100, y: 100, radius: 10, destroyed: true },
    ]
    const result = destroyObstaclesInRadius(obstacles, 100, 100, 5)

    expect(result.find((o) => o.id === "near")!.destroyed).toBe(true)
    expect(result.find((o) => o.id === "far")!.destroyed).toBe(false)
    expect(result.find((o) => o.id === "already-gone")!.destroyed).toBe(true)
  })
})
