import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import TankGamePage from "../page"

describe("TankGamePage", () => {
  it("[INV-1] shows a start button first, then the HUD and scene after starting", async () => {
    const user = userEvent.setup()
    render(<TankGamePage />)

    expect(screen.queryByTestId("hud-level")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "게임 시작" }))

    expect(screen.getByTestId("hud-level")).toBeInTheDocument()
    expect(screen.getByTestId("hud-lives")).toBeInTheDocument()
    expect(screen.getByTestId("hud-ammo")).toBeInTheDocument()
    expect(screen.getByTestId("hud-wind")).toBeInTheDocument()
    expect(screen.getByTestId("hud-weather")).toBeInTheDocument()
    expect(screen.getByTestId("terrain-polygon")).toBeInTheDocument()
    expect(screen.getByTestId("tank")).toBeInTheDocument()
  })
})
