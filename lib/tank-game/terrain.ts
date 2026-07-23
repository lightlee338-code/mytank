import {
  MOVE_RANGE,
  OBSTACLE_RADIUS,
  SCREEN_WIDTH,
  TERRAIN_COLUMNS,
  TERRAIN_MAX_HEIGHT,
  TERRAIN_MIN_HEIGHT,
  TERRAIN_STEP_VARIANCE,
} from "@/config/tank-game"
import type { Obstacle, Rng, Terrain } from "@/types/tank-game"

export function generateTerrain(rng: Rng = Math.random): Terrain {
  const heights: number[] = []
  let current = (TERRAIN_MIN_HEIGHT + TERRAIN_MAX_HEIGHT) / 2
  for (let i = 0; i < TERRAIN_COLUMNS; i++) {
    current += (rng() - 0.5) * TERRAIN_STEP_VARIANCE
    current = Math.max(TERRAIN_MIN_HEIGHT, Math.min(TERRAIN_MAX_HEIGHT, current))
    heights.push(current)
  }
  return { heights }
}

export function columnSpacing(columnCount: number): number {
  return SCREEN_WIDTH / (columnCount - 1)
}

export function heightAt(terrain: Terrain, x: number): number {
  const spacing = columnSpacing(terrain.heights.length)
  const index = Math.round(x / spacing)
  const clamped = Math.max(0, Math.min(terrain.heights.length - 1, index))
  return terrain.heights[clamped]
}

export function destroyTerrainAt(terrain: Terrain, x: number, radius: number): Terrain {
  const spacing = columnSpacing(terrain.heights.length)
  const centerIndex = Math.round(x / spacing)
  const indexRadius = Math.ceil(radius / spacing)
  const heights = terrain.heights.slice()
  for (let i = Math.max(0, centerIndex - indexRadius); i <= Math.min(heights.length - 1, centerIndex + indexRadius); i++) {
    const distance = Math.abs(i - centerIndex) * spacing
    const drop = Math.max(0, radius - distance)
    heights[i] = Math.max(0, heights[i] - drop)
  }
  return { heights }
}

export function generateObstacles(rng: Rng, terrain: Terrain, count: number): Obstacle[] {
  const obstacles: Obstacle[] = []
  for (let i = 0; i < count; i++) {
    const outsideMoveRange = rng() < 0.5
    const x = outsideMoveRange
      ? rng() * (MOVE_RANGE.min - OBSTACLE_RADIUS * 2)
      : MOVE_RANGE.max + OBSTACLE_RADIUS * 2 + rng() * (SCREEN_WIDTH - MOVE_RANGE.max - OBSTACLE_RADIUS * 2)
    const y = heightAt(terrain, x)
    obstacles.push({ id: `obstacle-${i}`, x, y, radius: OBSTACLE_RADIUS, destroyed: false })
  }
  return obstacles
}
