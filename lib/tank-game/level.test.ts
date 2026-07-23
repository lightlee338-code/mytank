import { describe, expect, it } from "vitest"
import { ammoForLevel, targetCountForLevel } from "@/config/tank-game"
import { createLevel } from "./level"
import { mulberry32 } from "./mulberry32"

describe("createLevel", () => {
  it.each([1, 4, 7, 12, 15])("level %i has targetCountForLevel(n) targets and ammo above that count", (n) => {
    const level = createLevel(n, mulberry32(n))
    expect(level.targets).toHaveLength(targetCountForLevel(n))
    expect(level.ammo).toEqual(ammoForLevel(n))
    expect(level.ammo).toBeGreaterThan(level.targets.length)
  })

  it("generates a terrain heightmap alongside targets and obstacles", () => {
    const level = createLevel(1, mulberry32(1))
    expect(level.terrain.heights.length).toBeGreaterThan(0)
    expect(Array.isArray(level.obstacles)).toBe(true)
  })
})
