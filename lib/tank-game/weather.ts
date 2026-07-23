import { SNOW_DISPLAY_SPEED_ERROR, WIND_CHANGE_INTERVAL_MS, WIND_SPEED_MAX, WIND_SPEED_MIN } from "@/config/tank-game"
import type { Rng, Weather, Wind } from "@/types/tank-game"

const WEATHERS: Weather[] = ["clear", "rain", "snow"]

export function pickWind(rng: Rng = Math.random): Wind {
  const direction = rng() < 0.5 ? -1 : 1
  const speed = WIND_SPEED_MIN + rng() * (WIND_SPEED_MAX - WIND_SPEED_MIN)
  return { direction, speed, displaySpeed: speed }
}

export function pickWeather(rng: Rng = Math.random): Weather {
  return WEATHERS[Math.floor(rng() * WEATHERS.length)]
}

export function applyDisplaySpeedNoise(wind: Wind, weather: Weather, rng: Rng = Math.random): Wind {
  if (weather !== "snow") return { ...wind, displaySpeed: wind.speed }
  const error = (rng() - 0.5) * 2 * SNOW_DISPLAY_SPEED_ERROR
  return { ...wind, displaySpeed: Math.max(0, wind.speed + error) }
}

export function scheduleNextChangeMs(rng: Rng = Math.random): number {
  const [min, max] = WIND_CHANGE_INTERVAL_MS
  return min + rng() * (max - min)
}
