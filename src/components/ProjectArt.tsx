import "./project-art.css";

const COLUMNS = 29;
const ROWS = 13;
const TILE = 26;
const tones = ["mint", "blue", "rose"];

/** A hash mark assembled from generated tiles, for the content platform. */
export function HashMosaic() {
  const tiles = Array.from({ length: COLUMNS * ROWS }, (_, index) => {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    // The mark sits in the middle 11 columns.
    const upright = column === 12 || column === 16;
    const crossbar = (row === 4 || row === 8) && column > 8 && column < 20;
    const filled = (upright && row > 0 && row < 12) || crossbar;
    const seed = (column * 7 + row * 13 + column * row) % 11;
    return { column, row, filled, seed };
  });
  return (
    <div className="project-visual hash-visual" aria-hidden="true">
      <svg
        viewBox={`0 0 ${COLUMNS * TILE} ${ROWS * TILE}`}
        preserveAspectRatio="xMidYMid slice"
      >
        {tiles.map(({ column, row, filled, seed }) => (
          <rect
            key={`${column}-${row}`}
            className={filled ? `tile tile-${tones[seed % 3]}` : "tile"}
            style={{ transitionDelay: `${(column + row) * 14}ms` }}
            x={column * TILE + 2}
            y={row * TILE + 2}
            width={TILE - 4}
            height={TILE - 4}
            rx={filled ? 6 : 11}
          />
        ))}
      </svg>
    </div>
  );
}

const stages = [
  { name: "Discover", count: 9 },
  { name: "Curate", count: 5 },
  { name: "Reach out", count: 3 },
];
const rowY = (row: number, count: number) => 122 + (row - (count - 1) / 2) * 22;

/** Many possible brands narrowing to a few introductions. */
export function AgentFlow() {
  return (
    <div className="project-visual flow-visual" aria-hidden="true">
      <svg viewBox="36 18 408 232">
        {stages.slice(0, -1).map((stage, index) => {
          const next = stages[index + 1];
          return Array.from({ length: stage.count }, (_, row) => {
            const target = Math.round(
              (row / (stage.count - 1)) * (next.count - 1),
            );
            const x = 80 + index * 160;
            const y = rowY(row, stage.count);
            const endY = rowY(target, next.count);
            return (
              <path
                key={`${stage.name}-${row}`}
                className={row % 2 ? "flow-line" : "flow-line is-moving"}
                d={`M${x} ${y} C${x + 80} ${y} ${x + 80} ${endY} ${x + 160} ${endY}`}
              />
            );
          });
        })}
        {stages.map((stage, index) => (
          <g key={stage.name} className={`flow-stage stage-${tones[index]}`}>
            {Array.from({ length: stage.count }, (_, row) => (
              <circle
                key={row}
                cx={80 + index * 160}
                cy={rowY(row, stage.count)}
                r={5 + index * 1.5}
              />
            ))}
            <text x={80 + index * 160} y="240" textAnchor="middle">
              {stage.name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
