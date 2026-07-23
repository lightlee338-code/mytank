import { describe, expect, it } from "vitest"
import { TERRAIN_COLUMNS, TERRAIN_MAX_HEIGHT, TERRAIN_MIN_HEIGHT } from "@/config/tank-game"
import { destroyTerrainAt, generateObstacles, generateTerrain, heightAt } from "./terrain"

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe("generateTerrain", () => {
  it("returns a heightmap with TERRAIN_COLUMNS entries within the valid range", () => {
    const terrain = generateTerrain(mulberry32(1))
    expect(terrain.heights).toHaveLength(TERRAIN_COLUMNS)
    for (const h of terrain.heights) {
      expect(h).toBeGreaterThanOrEqual(TERRAIN_MIN_HEIGHT)
      expect(h).toBeLessThanOrEqual(TERRAIN_MAX_HEIGHT)
    }
  })

  it("produces different terrain for different seeds", () => {
    const a = generateTerrain(mulberry32(1))
    const b = generateTerrain(mulberry32(2))
    expect(a.heights).not.toEqual(b.heights)
  })
})

describe("destroyTerrainAt", () => {
  it("lowers heights within the destroy radius and leaves distant columns untouched", () => {
    const terrain = generateTerrain(mulberry32(1))
    const targetX = 400
    const before = heightAt(terrain, targetX)
    const destroyed = destroyTerrainAt(terrain, targetX, 30)
    expect(heightAt(destroyed, targetX)).toBeLessThan(before)
    expect(destroyed.heights[0]).toEqual(terrain.heights[0])
  })

  it("never lowers a column below 0", () => {
    const terrain = { heights: new Array(81).fill(10) }
    const destroyed = destroyTerrainAt(terrain, 400, 1000)
    for (const h of destroyed.heights) {
      expect(h).toBeGreaterThanOrEqual(0)
    }
  })
})

describe("generateObstacles", () => {
  it("returns the requested count of non-destroyed obstacles", () => {
    const terrain = generateTerrain(mulberry32(1))
    const obstacles = generateObstacles(mulberry32(2), terrain, 3)
    expect(obstacles).toHaveLength(3)
    for (const o of obstacles) {
      expect(o.destroyed).toBe(false)
    }
  })
})
