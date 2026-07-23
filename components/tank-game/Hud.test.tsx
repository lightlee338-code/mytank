import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { GameState } from "@/types/tank-game"
import { Hud } from "./Hud"

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    level: 1,
    status: "ready",
    lives: 3,
    ammoRemaining: 5,
    tank: { x: 400, y: 100, angle: 45, power: 0, charging: false },
    wind: { direction: 1, speed: 10, displaySpeed: 10 },
    weather: "clear",
    terrain: { heights: [100] },
    obstacles: [],
    targets: [],
    projectile: null,
    explosion: null,
    nextWeatherChangeAt: 0,
    levelTransitionAt: null,
    ...overrides,
  }
}

describe("Hud", () => {
  it("[INV-1] renders wind, weather, remaining ammo, remaining lives, and level", () => {
    render(<Hud state={makeState()} />)
    expect(screen.getByTestId("hud-wind")).toHaveTextContent("10")
    expect(screen.getByTestId("hud-weather")).toHaveTextContent("맑음")
    expect(screen.getByTestId("hud-ammo")).toHaveTextContent("5")
    expect(screen.getByTestId("hud-lives")).toHaveTextContent("3")
    expect(screen.getByTestId("hud-level")).toHaveTextContent("1")
  })

  it("[INV-1] updates displayed values when GameState changes", () => {
    const { rerender } = render(<Hud state={makeState()} />)
    rerender(
      <Hud
        state={makeState({
          level: 2,
          lives: 2,
          ammoRemaining: 4,
          weather: "rain",
          wind: { direction: -1, speed: 20, displaySpeed: 20 },
        })}
      />
    )
    expect(screen.getByTestId("hud-wind")).toHaveTextContent("20")
    expect(screen.getByTestId("hud-weather")).toHaveTextContent("비")
    expect(screen.getByTestId("hud-ammo")).toHaveTextContent("4")
    expect(screen.getByTestId("hud-lives")).toHaveTextContent("2")
    expect(screen.getByTestId("hud-level")).toHaveTextContent("2")
  })

  it("[S5-3] in snow, the displayed wind speed may differ from the actual applied speed", () => {
    render(
      <Hud
        state={makeState({
          weather: "snow",
          wind: { direction: 1, speed: 20, displaySpeed: 24 },
        })}
      />
    )
    // Hud renders wind.displaySpeed (the possibly-noisy value), not the true wind.speed used by physics
    expect(screen.getByTestId("hud-wind")).toHaveTextContent("24")
    expect(screen.getByTestId("hud-wind")).not.toHaveTextContent("바람 → 20")
  })
})
