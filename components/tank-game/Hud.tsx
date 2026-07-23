import { POWER_MAX, POWER_MIN } from "@/config/tank-game"
import type { GameState, Weather } from "@/types/tank-game"

const WEATHER_LABEL: Record<Weather, string> = {
  clear: "맑음",
  rain: "비",
  snow: "눈",
}

export function Hud({ state }: { state: GameState }) {
  const powerPercent = Math.round(((state.tank.power - POWER_MIN) / (POWER_MAX - POWER_MIN)) * 100)

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-4 rounded-lg bg-card p-3 text-sm text-card-foreground ring-1 ring-foreground/10"
    >
      <span data-testid="hud-level">레벨 {state.level}</span>
      <span data-testid="hud-lives">남은 목숨 {state.lives}</span>
      <span data-testid="hud-ammo">남은 포탄 {state.ammoRemaining}</span>
      <span data-testid="hud-angle">각도 {Math.round(state.tank.angle)}°</span>
      <span data-testid="hud-power">파워 {Math.round(state.tank.power)}</span>
      <div
        role="progressbar"
        aria-label="파워 게이지"
        aria-valuemin={POWER_MIN}
        aria-valuemax={POWER_MAX}
        aria-valuenow={state.tank.power}
        className="h-2 w-24 overflow-hidden rounded bg-muted"
      >
        <div
          data-testid="hud-power-gauge"
          className="h-full bg-primary"
          style={{ width: `${powerPercent}%` }}
        />
      </div>
      <span data-testid="hud-wind">
        바람 {state.wind.direction === 1 ? "→" : "←"} {Math.round(state.wind.displaySpeed)}
      </span>
      <span data-testid="hud-weather">날씨 {WEATHER_LABEL[state.weather]}</span>
    </div>
  )
}
