"use client"

import { useEffect, useReducer, useRef } from "react"
import {
  ANGLE_MIN,
  ANGLE_MAX,
  ANGLE_SPEED,
  EXPLOSION_RADIUS_SCALE,
  LEVEL_TRANSITION_DELAY_MS,
  LIVES,
  MOVE_RANGE,
  MOVE_SPEED,
  POWER_CHARGE_RATE,
  POWER_MAX,
  POWER_MIN,
  POWER_VELOCITY_SCALE,
  TANK_FALL_SPEED,
  TOTAL_LEVELS,
} from "@/config/tank-game"
import { hitsObstacle, hitsTarget, hitsTerrain, impactRadius } from "@/lib/tank-game/collision"
import { createLevel } from "@/lib/tank-game/level"
import { stepProjectile } from "@/lib/tank-game/physics"
import { destroyTerrainAt, heightAt } from "@/lib/tank-game/terrain"
import { applyDisplaySpeedNoise, pickWeather, pickWind, scheduleNextChangeMs } from "@/lib/tank-game/weather"
import type { GameState, Rng } from "@/types/tank-game"

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function initialTankAngle(): number {
  return (ANGLE_MIN + ANGLE_MAX) / 2
}

function enterLevel(level: number, lives: number, rng: Rng): GameState {
  const levelData = createLevel(level, rng)
  const weather = pickWeather(rng)
  const wind = applyDisplaySpeedNoise(pickWind(rng), weather, rng)
  const tankX = (MOVE_RANGE.min + MOVE_RANGE.max) / 2
  return {
    level,
    status: "ready",
    lives,
    ammoRemaining: levelData.ammo,
    tank: {
      x: tankX,
      y: heightAt(levelData.terrain, tankX),
      angle: initialTankAngle(),
      power: POWER_MIN,
      charging: false,
    },
    wind,
    weather,
    terrain: levelData.terrain,
    obstacles: levelData.obstacles,
    targets: levelData.targets,
    projectile: null,
    explosion: null,
    nextWeatherChangeAt: scheduleNextChangeMs(rng),
    levelTransitionAt: null,
  }
}

export function createInitialState(level = 1, rng: Rng = Math.random): GameState {
  return enterLevel(level, LIVES, rng)
}

interface TickInput {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  charging: boolean
}

export type Action = { type: "TICK"; dt: number; input: TickInput; rng: Rng } | { type: "FIRE" }

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "TICK": {
      const { dt, input, rng } = action
      let tank = state.tank

      if (input.left !== input.right) {
        const x = clamp(tank.x + (input.right ? 1 : -1) * MOVE_SPEED * dt, MOVE_RANGE.min, MOVE_RANGE.max)
        tank = { ...tank, x }
      }
      if (input.up !== input.down) {
        const angle = clamp(tank.angle + (input.up ? 1 : -1) * ANGLE_SPEED * dt, ANGLE_MIN, ANGLE_MAX)
        tank = { ...tank, angle }
      }
      if (tank.charging !== input.charging) {
        tank = { ...tank, charging: input.charging }
      }
      if (input.charging && state.ammoRemaining > 0) {
        const power = Math.min(POWER_MAX, tank.power + POWER_CHARGE_RATE * dt)
        tank = { ...tank, power }
      }

      let projectile = state.projectile ? stepProjectile(state, dt) : null
      let terrain = state.terrain
      let obstacles = state.obstacles
      let targets = state.targets
      let explosion = state.explosion
      let status = state.status
      let levelTransitionAt = state.levelTransitionAt

      if (projectile) {
        const hitTarget = hitsTarget(projectile, targets)
        if (hitTarget) {
          targets = targets.map((t) => (t.id === hitTarget.id ? { ...t, destroyed: true } : t))
          explosion = { x: hitTarget.x, y: hitTarget.y, radius: hitTarget.radius * EXPLOSION_RADIUS_SCALE }
          projectile = null
          if (targets.every((t) => t.destroyed)) {
            status = "levelClear"
            levelTransitionAt = LEVEL_TRANSITION_DELAY_MS
          }
        } else if (hitsTerrain(projectile, terrain) || hitsObstacle(projectile, obstacles)) {
          const radius = impactRadius(projectile)
          terrain = destroyTerrainAt(terrain, projectile.x, radius)
          obstacles = obstacles.map((o) =>
            !o.destroyed && Math.hypot(projectile!.x - o.x, projectile!.y - o.y) <= radius + o.radius
              ? { ...o, destroyed: true }
              : o
          )
          projectile = null
        }
      }

      let lives = state.lives
      if (!projectile && status !== "gameOver" && state.ammoRemaining === 0 && !targets.every((t) => t.destroyed)) {
        lives -= 1
        if (lives <= 0) {
          status = "gameOver"
        } else {
          return enterLevel(state.level, lives, rng)
        }
      }

      const groundHeight = heightAt(terrain, tank.x)
      if (tank.y > groundHeight) {
        tank = { ...tank, y: Math.max(groundHeight, tank.y - TANK_FALL_SPEED * dt) }
      } else if (tank.y !== groundHeight) {
        tank = { ...tank, y: groundHeight }
      }

      let wind = state.wind
      let weather = state.weather
      let nextWeatherChangeAt = state.nextWeatherChangeAt - dt * 1000
      if (nextWeatherChangeAt <= 0) {
        weather = pickWeather(rng)
        wind = applyDisplaySpeedNoise(pickWind(rng), weather, rng)
        nextWeatherChangeAt = scheduleNextChangeMs(rng)
      }

      if (status === "levelClear" && levelTransitionAt !== null) {
        levelTransitionAt -= dt * 1000
        if (levelTransitionAt <= 0) {
          if (state.level >= TOTAL_LEVELS) {
            status = "gameClear"
            levelTransitionAt = null
          } else {
            return enterLevel(state.level + 1, state.lives, rng)
          }
        }
      }

      return {
        ...state,
        tank,
        projectile,
        terrain,
        obstacles,
        targets,
        explosion,
        status,
        lives,
        levelTransitionAt,
        wind,
        weather,
        nextWeatherChangeAt,
      }
    }
    case "FIRE": {
      if (state.ammoRemaining <= 0 || (state.status !== "ready" && state.status !== "aiming")) return state
      const angleRad = (state.tank.angle * Math.PI) / 180
      const speed = state.tank.power * POWER_VELOCITY_SCALE
      return {
        ...state,
        ammoRemaining: state.ammoRemaining - 1,
        tank: { ...state.tank, power: POWER_MIN, charging: false },
        explosion: null,
        projectile: {
          x: state.tank.x,
          y: state.tank.y,
          vx: Math.cos(angleRad) * speed,
          vy: Math.sin(angleRad) * speed,
          launchAngle: state.tank.angle,
        },
      }
    }
    default:
      return state
  }
}

export function useTankGameEngine(rng: Rng = Math.random) {
  const [state, dispatch] = useReducer(reducer, undefined, () => createInitialState(1, rng))
  const pressedRef = useRef({ left: false, right: false, up: false, down: false, charging: false })

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") pressedRef.current.right = true
      if (e.key === "ArrowLeft") pressedRef.current.left = true
      if (e.key === "ArrowUp") pressedRef.current.up = true
      if (e.key === "ArrowDown") pressedRef.current.down = true
      if (e.key === " ") pressedRef.current.charging = true
    }
    function handleKeyUp(e: KeyboardEvent) {
      if (e.key === "ArrowRight") pressedRef.current.right = false
      if (e.key === "ArrowLeft") pressedRef.current.left = false
      if (e.key === "ArrowUp") pressedRef.current.up = false
      if (e.key === "ArrowDown") pressedRef.current.down = false
      if (e.key === " ") {
        pressedRef.current.charging = false
        dispatch({ type: "FIRE" })
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    let rafId: number
    let lastTime = Date.now()
    function tick() {
      const now = Date.now()
      const dt = (now - lastTime) / 1000
      lastTime = now
      dispatch({ type: "TICK", dt, input: { ...pressedRef.current }, rng })
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
      cancelAnimationFrame(rafId)
    }
  }, [rng])

  return { state, dispatch }
}
