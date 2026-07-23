"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { GameScene } from "@/components/tank-game/GameScene"
import { Hud } from "@/components/tank-game/Hud"
import { LevelMessage } from "@/components/tank-game/LevelMessage"
import { useTankGameEngine } from "@/hooks/useTankGameEngine"

export default function TankGamePage() {
  const { state } = useTankGameEngine()
  const [started, setStarted] = useState(false)

  if (!started) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-semibold">탱크 포격 게임</h1>
        <Button onClick={() => setStarted(true)}>게임 시작</Button>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center gap-4 p-4">
      <Hud state={state} />
      <LevelMessage status={state.status} />
      <GameScene state={state} />
    </main>
  )
}
