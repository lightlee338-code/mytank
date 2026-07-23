export const SCREEN_WIDTH = 800
export const SCREEN_HEIGHT = 400

export const TERRAIN_COLUMNS = 81
export const TERRAIN_MIN_HEIGHT = 60
export const TERRAIN_MAX_HEIGHT = 200
export const TERRAIN_STEP_VARIANCE = 20

export const MOVE_RANGE = { min: 250, max: 550 }
export const MOVE_SPEED = 120

export const ANGLE_MIN = 0
export const ANGLE_MAX = 180
export const ANGLE_SPEED = 60

export const POWER_MIN = 0
export const POWER_MAX = 100
export const POWER_CHARGE_RATE = 60
export const POWER_VELOCITY_SCALE = 3

export const GRAVITY = 160

export const WIND_CHANGE_INTERVAL_MS: [number, number] = [5000, 15000]
export const WIND_SPEED_MIN = 0
export const WIND_SPEED_MAX = 40
export const WIND_ACCEL_SCALE = 2
export const SNOW_DISPLAY_SPEED_ERROR = 8
export const RAIN_DRAG = 0.35
export const SNOW_LOW_ANGLE_THRESHOLD = 30
export const SNOW_LOW_ANGLE_DRAG = 0.25

export const LIVES = 3
export const AMMO_BUFFER = 2
export const TOTAL_LEVELS = 15

export const OBSTACLE_RADIUS = 12
export const TARGET_RADIUS = 15

export const TERRAIN_DESTROY_BASE_RADIUS = 15
export const TERRAIN_DESTROY_SPEED_SCALE = 0.2

export const TANK_FALL_SPEED = 150

export const MAX_DT = 0.1

export const EXPLOSION_RADIUS_SCALE = 1.5
export const LEVEL_TRANSITION_DELAY_MS = 1500

export function targetCountForLevel(level: number): number {
  return 1 + Math.floor((level - 1) / 3)
}

export function ammoForLevel(level: number): number {
  return targetCountForLevel(level) + AMMO_BUFFER
}

export function obstacleCountForLevel(level: number): number {
  return 2 + Math.floor((level - 1) / 5)
}
