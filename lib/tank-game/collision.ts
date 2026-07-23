import { TERRAIN_DESTROY_BASE_RADIUS, TERRAIN_DESTROY_SPEED_SCALE } from "@/config/tank-game"
import type { Obstacle, Projectile, Target, Terrain } from "@/types/tank-game"
import { heightAt } from "./terrain"

export function hitsTerrain(projectile: Projectile, terrain: Terrain): boolean {
  return projectile.y <= heightAt(terrain, projectile.x)
}

export function hitsObstacle(projectile: Projectile, obstacles: Obstacle[]): boolean {
  return obstacles.some(
    (o) => !o.destroyed && Math.hypot(projectile.x - o.x, projectile.y - o.y) <= o.radius
  )
}

export function hitsTarget(projectile: Projectile, targets: Target[]): Target | null {
  return (
    targets.find(
      (t) => !t.destroyed && Math.hypot(projectile.x - t.x, projectile.y - t.y) <= t.radius
    ) ?? null
  )
}

export function impactRadius(projectile: Projectile): number {
  const speed = Math.hypot(projectile.vx, projectile.vy)
  return TERRAIN_DESTROY_BASE_RADIUS + speed * TERRAIN_DESTROY_SPEED_SCALE
}

export function destroyObstaclesInRadius(
  obstacles: Obstacle[],
  x: number,
  y: number,
  radius: number
): Obstacle[] {
  return obstacles.map((o) =>
    !o.destroyed && Math.hypot(x - o.x, y - o.y) <= radius + o.radius ? { ...o, destroyed: true } : o
  )
}
