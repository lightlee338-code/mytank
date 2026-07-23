import { GRAVITY } from "@/config/tank-game"
import type { GameState, Projectile } from "@/types/tank-game"

export function stepProjectile(state: GameState, dt: number): Projectile | null {
  const projectile = state.projectile
  if (!projectile) return null

  const vy = projectile.vy - GRAVITY * dt
  const x = projectile.x + projectile.vx * dt
  const y = projectile.y + vy * dt

  if (y <= 0) return null

  return { x, y, vx: projectile.vx, vy }
}
