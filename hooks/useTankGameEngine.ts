"use client"

import { useEffect, useReducer, useRef } from "react"
import { ANGLE_MIN, ANGLE_MAX, LIVES, MOVE_RANGE, MOVE_SPEED, POWER_MIN } from "@/config/tank-game"
import { createLevel } from "@/lib/tank-game/level"
import type { GameState } from "@/types/tank-game"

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

type Action = { type: "MOVE_TANK"; dx: number }

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "MOVE_TANK": {
      const x = Math.max(MOVE_RANGE.min, Math.min(MOVE_RANGE.max, state.tank.x + action.dx))
      return { ...state, tank: { ...state.tank, x } }
    }
    default:
      return state
  }
}

export function useTankGameEngine() {
  const [state, dispatch] = useReducer(reducer, undefined, () => createInitialState(1))
  const pressedRef = useRef({ left: false, right: false })

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") pressedRef.current.right = true
      if (e.key === "ArrowLeft") pressedRef.current.left = true
    }
    function handleKeyUp(e: KeyboardEvent) {
      if (e.key === "ArrowRight") pressedRef.current.right = false
      if (e.key === "ArrowLeft") pressedRef.current.left = false
    }
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    let rafId: number
    let lastTime = Date.now()
    function tick() {
      const now = Date.now()
      const dt = (now - lastTime) / 1000
      lastTime = now
      const { left, right } = pressedRef.current
      if (left !== right) {
        dispatch({ type: "MOVE_TANK", dx: (right ? 1 : -1) * MOVE_SPEED * dt })
      }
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
