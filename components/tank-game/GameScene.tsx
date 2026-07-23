import { SCREEN_HEIGHT, SCREEN_WIDTH } from "@/config/tank-game"
import { heightAt } from "@/lib/tank-game/terrain"
import type { GameState } from "@/types/tank-game"

function toSvgY(worldY: number): number {
  return SCREEN_HEIGHT - worldY
}

function terrainPoints(state: GameState): string {
  const columnCount = state.terrain.heights.length
  const spacing = SCREEN_WIDTH / (columnCount - 1)
  const ridge = state.terrain.heights.map((h, i) => `${i * spacing},${toSvgY(h)}`).join(" ")
  return `0,${SCREEN_HEIGHT} ${ridge} ${SCREEN_WIDTH},${SCREEN_HEIGHT}`
}

export function GameScene({ state }: { state: GameState }) {
  const tankY = heightAt(state.terrain, state.tank.x)
  const barrelLength = 24
  const barrelRad = (state.tank.angle * Math.PI) / 180

  return (
    <svg
      viewBox={`0 0 ${SCREEN_WIDTH} ${SCREEN_HEIGHT}`}
      role="img"
      aria-label="탱크 게임 화면"
      className="w-full max-w-3xl rounded-lg bg-background ring-1 ring-foreground/10"
    >
      <polygon data-testid="terrain-polygon" points={terrainPoints(state)} className="fill-muted" />

      {state.obstacles
        .filter((o) => !o.destroyed)
        .map((o) => (
          <circle
            key={o.id}
            data-testid={`obstacle-${o.id}`}
            cx={o.x}
            cy={toSvgY(o.y)}
            r={o.radius}
            className="fill-secondary-foreground/60"
          />
        ))}

      {state.targets
        .filter((t) => !t.destroyed)
        .map((t) => (
          <circle
            key={t.id}
            data-testid={`target-${t.id}`}
            cx={t.x}
            cy={toSvgY(t.y)}
            r={t.radius}
            className="fill-destructive"
          />
        ))}

      <g data-testid="tank" data-tank-x={state.tank.x} data-tank-y={tankY} transform={`translate(${state.tank.x}, ${toSvgY(tankY)})`}>
        <rect x={-16} y={-10} width={32} height={10} className="fill-primary" />
        <line
          x1={0}
          y1={-10}
          x2={Math.cos(barrelRad) * barrelLength}
          y2={-10 - Math.sin(barrelRad) * barrelLength}
          className="stroke-primary"
          strokeWidth={4}
        />
      </g>

      {state.projectile && (
        <circle
          data-testid="projectile"
          cx={state.projectile.x}
          cy={toSvgY(state.projectile.y)}
          r={4}
          className="fill-foreground"
        />
      )}

      {state.explosion && (
        <circle
          data-testid="explosion"
          cx={state.explosion.x}
          cy={toSvgY(state.explosion.y)}
          r={state.explosion.radius}
          className="fill-destructive/60"
        />
      )}
    </svg>
  )
}
