import { ammoForLevel, obstacleCountForLevel, SCREEN_WIDTH, TARGET_RADIUS, targetCountForLevel } from "@/config/tank-game"
import type { LevelData, Rng, Target, Terrain } from "@/types/tank-game"
import { generateObstacles, generateTerrain, heightAt } from "./terrain"

function generateTargets(rng: Rng, terrain: Terrain, count: number): Target[] {
  const targets: Target[] = []
  for (let i = 0; i < count; i++) {
    const x = TARGET_RADIUS * 2 + rng() * (SCREEN_WIDTH - TARGET_RADIUS * 4)
    const y = heightAt(terrain, x)
    targets.push({ id: `target-${i}`, x, y, radius: TARGET_RADIUS, destroyed: false })
  }
  return targets
}

export function createLevel(levelNumber: number, rng: Rng = Math.random): LevelData {
  const terrain = generateTerrain(rng)
  const targets = generateTargets(rng, terrain, targetCountForLevel(levelNumber))
  const obstacles = generateObstacles(rng, terrain, obstacleCountForLevel(levelNumber))
  return { terrain, obstacles, targets, ammo: ammoForLevel(levelNumber) }
}
