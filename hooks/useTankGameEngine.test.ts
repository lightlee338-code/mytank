import { act, fireEvent, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MOVE_RANGE } from "@/config/tank-game"
import { useTankGameEngine } from "./useTankGameEngine"

describe("useTankGameEngine - tank movement", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S1-1] holding ArrowRight moves the tank to the right", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startX = result.current.state.tank.x

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowRight" })
      vi.advanceTimersByTime(500)
      fireEvent.keyUp(window, { key: "ArrowRight" })
    })

    expect(result.current.state.tank.x).toBeGreaterThan(startX)
  })

  it("[S1-2] holding ArrowLeft moves the tank to the left", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startX = result.current.state.tank.x

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowLeft" })
      vi.advanceTimersByTime(500)
      fireEvent.keyUp(window, { key: "ArrowLeft" })
    })

    expect(result.current.state.tank.x).toBeLessThan(startX)
  })

  it("[S1-3][INV-2] the tank stops at the boundary of the movable range and does not cross it", () => {
    const { result } = renderHook(() => useTankGameEngine())

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowRight" })
      vi.advanceTimersByTime(20000)
      fireEvent.keyUp(window, { key: "ArrowRight" })
    })
    expect(result.current.state.tank.x).toBe(MOVE_RANGE.max)

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowRight" })
      vi.advanceTimersByTime(1000)
      fireEvent.keyUp(window, { key: "ArrowRight" })
    })
    expect(result.current.state.tank.x).toBe(MOVE_RANGE.max)
  })
})

describe("useTankGameEngine - barrel angle", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("[S2-1] holding ArrowUp increases the displayed angle", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startAngle = result.current.state.tank.angle

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowUp" })
      vi.advanceTimersByTime(300)
      fireEvent.keyUp(window, { key: "ArrowUp" })
    })

    expect(result.current.state.tank.angle).toBeGreaterThan(startAngle)
  })

  it("[S2-2] holding ArrowDown decreases the displayed angle", () => {
    const { result } = renderHook(() => useTankGameEngine())
    const startAngle = result.current.state.tank.angle

    act(() => {
      fireEvent.keyDown(window, { key: "ArrowDown" })
      vi.advanceTimersByTime(300)
      fireEvent.keyUp(window, { key: "ArrowDown" })
    })

    expect(result.current.state.tank.angle).toBeLessThan(startAngle)
  })
})
