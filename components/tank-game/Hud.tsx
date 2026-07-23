import type { GameState, Weather } from "@/types/tank-game"

const WEATHER_LABEL: Record<Weather, string> = {
  clear: "맑음",
  rain: "비",
  snow: "눈",
}

export function Hud({ state }: { state: GameState }) {
  return (
    <div
      role="status"
      className="flex flex-wrap gap-4 rounded-lg bg-card p-3 text-sm text-card-foreground ring-1 ring-foreground/10"
    >
      <span data-testid="hud-level">레벨 {state.level}</span>
      <span data-testid="hud-lives">목숨 {state.lives}</span>
      <span data-testid="hud-ammo">남은 포탄 {state.ammoRemaining}</span>
      <span data-testid="hud-angle">각도 {state.tank.angle}°</span>
      <span data-testid="hud-power">파워 {state.tank.power}</span>
      <span data-testid="hud-wind">
        바람 {state.wind.direction === 1 ? "→" : "←"} {state.wind.displaySpeed}
      </span>
      <span data-testid="hud-weather">날씨 {WEATHER_LABEL[state.weather]}</span>
    </div>
  )
}
