import {
  ANGLE_MAX,
  GRAVITY,
  RAIN_DRAG,
  SNOW_LOW_ANGLE_DRAG,
  SNOW_LOW_ANGLE_THRESHOLD,
  WIND_ACCEL_SCALE,
} from "@/config/tank-game"
import type { GameState, Projectile } from "@/types/tank-game"

export function stepProjectile(state: GameState, dt: number): Projectile | null {
  const projectile = state.projectile
  if (!projectile) return null

  let vx = projectile.vx + state.wind.direction * state.wind.speed * WIND_ACCEL_SCALE * dt
  const vy = projectile.vy - GRAVITY * dt

  if (state.weather === "rain") {
    vx *= 1 - RAIN_DRAG * dt
  }

  if (state.weather === "snow") {
    const angleFromHorizontal = Math.min(projectile.launchAngle, ANGLE_MAX - projectile.launchAngle)
    if (angleFromHorizontal < SNOW_LOW_ANGLE_THRESHOLD) {
      vx *= 1 - SNOW_LOW_ANGLE_DRAG * dt
    }
  }

  const x = projectile.x + vx * dt
  const y = projectile.y + vy * dt

  if (y <= 0) return null

  return { x, y, vx, vy, launchAngle: projectile.launchAngle }
}
