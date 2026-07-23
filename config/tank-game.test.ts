import { describe, expect, it } from "vitest"
import { AMMO_BUFFER, ammoForLevel, TOTAL_LEVELS, targetCountForLevel } from "./tank-game"

describe("targetCountForLevel [S10-1]", () => {
  it("[S10-1] never decreases as the level number increases across all 15 levels", () => {
    let previous = 0
    for (let level = 1; level <= TOTAL_LEVELS; level++) {
      const count = targetCountForLevel(level)
      expect(count).toBeGreaterThanOrEqual(previous)
      previous = count
    }
  })
})

describe("ammoForLevel [S10-2]", () => {
  it("[S10-2] always allows more shots than there are targets, for every level 1-15", () => {
    for (let level = 1; level <= TOTAL_LEVELS; level++) {
      expect(ammoForLevel(level)).toBeGreaterThan(targetCountForLevel(level))
      expect(ammoForLevel(level)).toBe(targetCountForLevel(level) + AMMO_BUFFER)
    }
  })
})
