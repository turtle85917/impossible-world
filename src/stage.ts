export const TILE_SIZE = 1.2

export type Position = readonly [number, number, number]

export interface TileDefinition {
  id: string
  position: Position
  group?: string
}

export interface IllusionLink {
  a: string
  b: string
  aEdge: Position
  bEdge: Position
  aHalfEdge: Position
  bHalfEdge: Position
}

export interface StageDefinition {
  tiles: readonly TileDefinition[]
  physicalEdges: readonly (readonly [string, string])[]
  illusionLinks: readonly IllusionLink[]
  start: string
  goal: string
  camera: {
    focus: Position
    initialYaw: number
    alignedYaw: number
    elevation: number
    viewHeight: number
  }
}

const alignedYaw = Math.PI / 4

export const stage: StageDefinition = {
  tiles: [
    { id: 'start', position: [-3.6, 0, 3], group: 'near' },
    { id: 'near-1', position: [-2.4, 0, 3], group: 'near' },
    { id: 'near-2', position: [-1.2, 0, 3], group: 'near' },
    { id: 'near-turn', position: [0, 0, 3], group: 'near' },
    { id: 'near-3', position: [0, 0, 1.8], group: 'near' },
    { id: 'seam-a', position: [0, 0, 0.6], group: 'near' },
    { id: 'seam-b', position: [-4, -3, -4.6], group: 'far' },
    { id: 'far-1', position: [-4, -3, -5.8], group: 'far' },
    { id: 'far-turn', position: [-4, -3, -7], group: 'far' },
    { id: 'far-2', position: [-2.8, -3, -7], group: 'far' },
    { id: 'far-3', position: [-1.6, -3, -7], group: 'far' },
    { id: 'goal', position: [-0.4, -3, -7], group: 'far' },
  ],
  physicalEdges: [
    ['start', 'near-1'],
    ['near-1', 'near-2'],
    ['near-2', 'near-turn'],
    ['near-turn', 'near-3'],
    ['near-3', 'seam-a'],
    ['seam-b', 'far-1'],
    ['far-1', 'far-turn'],
    ['far-turn', 'far-2'],
    ['far-2', 'far-3'],
    ['far-3', 'goal'],
  ],
  illusionLinks: [
    {
      a: 'seam-a',
      b: 'seam-b',
      aEdge: [0, 0, 0],
      bEdge: [-4, -3, -4],
      aHalfEdge: [TILE_SIZE / 2, 0, 0],
      bHalfEdge: [TILE_SIZE / 2, 0, 0],
    },
  ],
  start: 'start',
  goal: 'goal',
  camera: {
    focus: [-2, -2.45, -2],
    initialYaw: alignedYaw + 0.25,
    alignedYaw,
    elevation: Math.atan2(3, Math.hypot(4, 4)),
    viewHeight: 9.6,
  },
}
