export type GameStatus = "ready" | "aiming" | "levelClear" | "gameOver" | "gameClear"
export type Weather = "clear" | "rain" | "snow"

export type Rng = () => number

export interface Tank {
  x: number
  y: number
  angle: number
  power: number
  charging: boolean
}

export interface Terrain {
  heights: number[]
}

export interface Obstacle {
  id: string
  x: number
  y: number
  radius: number
  destroyed: boolean
}

export interface Target {
  id: string
  x: number
  y: number
  radius: number
  destroyed: boolean
}

export interface Projectile {
  x: number
  y: number
  vx: number
  vy: number
  launchAngle: number
}

export interface Explosion {
  x: number
  y: number
  radius: number
}

export interface Wind {
  direction: 1 | -1
  speed: number
  displaySpeed: number
}

export interface GameState {
  level: number
  status: GameStatus
  lives: number
  ammoRemaining: number
  tank: Tank
  wind: Wind
  weather: Weather
  terrain: Terrain
  obstacles: Obstacle[]
  targets: Target[]
  projectile: Projectile | null
  explosion: Explosion | null
  nextWeatherChangeAt: number
  levelTransitionAt: number | null
}

export interface LevelData {
  terrain: Terrain
  obstacles: Obstacle[]
  targets: Target[]
  ammo: number
}
