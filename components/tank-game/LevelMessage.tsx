import type { GameStatus } from "@/types/tank-game"

const MESSAGES: Partial<Record<GameStatus, string>> = {
  levelClear: "레벨 클리어",
  gameOver: "게임 오버",
  gameClear: "게임 클리어",
}

export function LevelMessage({ status }: { status: GameStatus }) {
  const message = MESSAGES[status]
  if (!message) return null

  return (
    <div
      role="status"
      data-testid="level-message"
      className="rounded-lg bg-card px-4 py-2 text-lg font-semibold text-card-foreground ring-1 ring-foreground/10"
    >
      {message}
    </div>
  )
}
