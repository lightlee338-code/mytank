import { describe, expect, it } from "vitest"
import { WIND_CHANGE_INTERVAL_MS, WIND_SPEED_MAX, WIND_SPEED_MIN } from "@/config/tank-game"
import { applyDisplaySpeedNoise, pickWeather, pickWind, scheduleNextChangeMs } from "./weather"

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

describe("pickWind", () => {
  it("returns a direction of 1 or -1 and a speed within the configured range", () => {
    const rng = mulberry32(1)
    for (let i = 0; i < 20; i++) {
      const wind = pickWind(rng)
      expect([1, -1]).toContain(wind.direction)
      expect(wind.speed).toBeGreaterThanOrEqual(WIND_SPEED_MIN)
      expect(wind.speed).toBeLessThanOrEqual(WIND_SPEED_MAX)
    }
  })
})

describe("pickWeather", () => {
  it("only returns clear, rain, or snow", () => {
    const rng = mulberry32(2)
    for (let i = 0; i < 20; i++) {
      expect(["clear", "rain", "snow"]).toContain(pickWeather(rng))
    }
  })
})

describe("scheduleNextChangeMs", () => {
  it("returns a value within WIND_CHANGE_INTERVAL_MS", () => {
    const rng = mulberry32(3)
    const [min, max] = WIND_CHANGE_INTERVAL_MS
    for (let i = 0; i < 20; i++) {
      const ms = scheduleNextChangeMs(rng)
      expect(ms).toBeGreaterThanOrEqual(min)
      expect(ms).toBeLessThanOrEqual(max)
    }
  })
})

describe("applyDisplaySpeedNoise", () => {
  it("leaves displaySpeed equal to the true speed in clear or rain", () => {
    const wind = { direction: 1 as const, speed: 20, displaySpeed: 20 }
    expect(applyDisplaySpeedNoise(wind, "clear", mulberry32(5)).displaySpeed).toBe(20)
    expect(applyDisplaySpeedNoise(wind, "rain", mulberry32(5)).displaySpeed).toBe(20)
  })

  it("can offset displaySpeed away from the true speed in snow", () => {
    const wind = { direction: 1 as const, speed: 20, displaySpeed: 20 }
    const rng = mulberry32(7)
    const noisy = applyDisplaySpeedNoise(wind, "snow", rng)
    expect(noisy.speed).toBe(20)
    expect(noisy.displaySpeed).not.toBe(20)
    expect(noisy.displaySpeed).toBeGreaterThanOrEqual(0)
  })
})
