/**
 * An author's mark: a small woodcut-style print of ink cells, mirrored like a face, drawn from their handle. The same
 * handle always gets the same print. It stands in for a profile photo, which the result doesn't carry, in the same
 * cell language as the logo and the page's prints. Decorative: the name beside it says who it is.
 */
export function PrintMark({ seed, size = 56, className }: { seed: string; size?: number; className?: string }) {
  const cells = pattern(seed.toLowerCase())
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
    >
      {cells.map(([row, col]) => (
        <rect key={`${row}-${col}`} x={8 + col * 10} y={8 + row * 10} width={9} height={9} />
      ))}
    </svg>
  )
}

/** FNV-1a: a small, stable hash, so a handle maps to the same print on the server and in the browser. */
function hash(text: string, salt: number): number {
  let h = (2166136261 ^ salt) >>> 0
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h
}

/** Five rows of five cells, the left three chosen by the hash and mirrored to the right; never too sparse to read. */
function pattern(seed: string): [number, number][] {
  for (let salt = 0; salt < 8; salt++) {
    const h = hash(seed, salt)
    const cells: [number, number][] = []
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if ((h >>> (row * 3 + col)) & 1) {
          cells.push([row, col])
          if (col < 2) cells.push([row, 4 - col])
        }
      }
    }
    if (cells.length >= 9 && cells.length <= 19) return cells
  }
  // A plain cross, only if eight tries all came out too sparse or too full.
  return [
    [0, 2],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2],
    [2, 3],
    [2, 4],
    [3, 2],
    [4, 2],
  ]
}
