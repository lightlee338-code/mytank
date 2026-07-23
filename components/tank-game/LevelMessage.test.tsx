import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { LevelMessage } from "./LevelMessage"

describe("LevelMessage", () => {
  it("[S8-2] shows the level-clear message when status is levelClear", () => {
    render(<LevelMessage status="levelClear" />)
    expect(screen.getByTestId("level-message")).toHaveTextContent("레벨 클리어")
  })

  it("renders nothing during normal gameplay", () => {
    render(<LevelMessage status="aiming" />)
    expect(screen.queryByTestId("level-message")).not.toBeInTheDocument()
  })
})
