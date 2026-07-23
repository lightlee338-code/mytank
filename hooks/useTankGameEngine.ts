"use client"

import { useReducer } from "react"
import { ANGLE_MIN, ANGLE_MAX, LIVES, MOVE_RANGE, POWER_MIN } from "@/config/tank-game"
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

type Action = { type: "NOOP" }

function reducer(state: GameState, _action: Action): GameState {
  return state
}

export function useTankGameEngine() {
  const [state, dispatch] = useReducer(reducer, undefined, () => createInitialState(1))
  return { state, dispatch }
}
