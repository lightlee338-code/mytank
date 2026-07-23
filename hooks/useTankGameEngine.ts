"use client"

import { useEffect, useReducer, useRef } from "react"
import {
  ANGLE_MIN,
  ANGLE_MAX,
  ANGLE_SPEED,
  LIVES,
  MOVE_RANGE,
  MOVE_SPEED,
  POWER_CHARGE_RATE,
  POWER_MAX,
  POWER_MIN,
  POWER_VELOCITY_SCALE,
} from "@/config/tank-game"
import { createLevel } from "@/lib/tank-game/level"
import { stepProjectile } from "@/lib/tank-game/physics"
import { heightAt } from "@/lib/tank-game/terrain"
import type { GameState } from "@/types/tank-game"

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function initialTankAngle(): number {
  return (ANGLE_MIN + ANGLE_MAX) / 2
}

export function createInitialState(level = 1): GameState {
  const levelData = createLevel(level)
  return {
    level,
    status: "ready",
    lives: LIVES,
    ammoRemaining: levelData.ammo,
    tank: {
      x: (MOVE_RANGE.min + MOVE_RANGE.max) / 2,
      angle: initialTankAngle(),
      power: POWER_MIN,
      charging: false,
    },
    wind: { direction: 1, speed: 0, displaySpeed: 0 },
    weather: "clear",
    terrain: levelData.terrain,
    obstacles: levelData.obstacles,
    targets: levelData.targets,
    projectile: null,
    explosion: null,
    nextWeatherChangeAt: 0,
  }
}

interface TickInput {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  charging: boolean
}

type Action = { type: "TICK"; dt: number; input: TickInput } | { type: "FIRE" }

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "TICK": {
      const { dt, input } = action
      let tank = state.tank
      let changed = false

      if (input.left !== input.right) {
        const x = clamp(tank.x + (input.right ? 1 : -1) * MOVE_SPEED * dt, MOVE_RANGE.min, MOVE_RANGE.max)
        tank = { ...tank, x }
        changed = true
      }
      if (input.up !== input.down) {
        const angle = clamp(tank.angle + (input.up ? 1 : -1) * ANGLE_SPEED * dt, ANGLE_MIN, ANGLE_MAX)
        tank = { ...tank, angle }
        changed = true
      }
      if (tank.charging !== input.charging) {
        tank = { ...tank, charging: input.charging }
        changed = true
      }
      if (input.charging && state.ammoRemaining > 0) {
        const power = Math.min(POWER_MAX, tank.power + POWER_CHARGE_RATE * dt)
        tank = { ...tank, power }
        changed = true
      }

      let projectile = state.projectile
      if (projectile) {
        projectile = stepProjectile(state, dt)
        changed = true
      }

      if (!changed) return state
      return { ...state, tank, projectile }
    }
    case "FIRE": {
      if (state.ammoRemaining <= 0) return state
      const angleRad = (state.tank.angle * Math.PI) / 180
      const speed = state.tank.power * POWER_VELOCITY_SCALE
      const originY = heightAt(state.terrain, state.tank.x)
      return {
        ...state,
        ammoRemaining: state.ammoRemaining - 1,
        tank: { ...state.tank, power: POWER_MIN, charging: false },
        projectile: {
          x: state.tank.x,
          y: originY,
          vx: Math.cos(angleRad) * speed,
          vy: Math.sin(angleRad) * speed,
        },
      }
    }
    default:
      return state
  }
}

export function useTankGameEngine() {
  const [state, dispatch] = useReducer(reducer, undefined, () => createInitialState(1))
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
      dispatch({ type: "TICK", dt, input: { ...pressedRef.current } })
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return { state, dispatch }
}
