import {TILE_SIZE, type StageDefinition} from "../stage";

const entryYaw = Math.PI / 4;
const exitYaw = Math.atan2(1, -3);
const elevation = Math.atan2(3, Math.hypot(4, 4));
const terraceHeight = -1.65;
const liftTravel = 1.5;
const liftBottom = terraceHeight - liftTravel;
const exitHeight = terraceHeight - Math.hypot(1, 3) * Math.tan(elevation);

export const tutorialStage:StageDefinition = {
  tiles: [
    {id: "start", position: [-3.6, 0, 3], group: "near"},
    {id: "near-1", position: [-2.4, 0, 3], group: "near"},
    {id: "near-2", position: [-1.2, 0, 3], group: "near"},
    {id: "near-turn", position: [0, 0, 3], group: "near"},
    {id: "near-3", position: [0, 1.35, 1.8], group: "near"},
    {id: "seam-a", position: [0, 1.35, 0.6], group: "near"},
    {id: "seam-b", position: [-4, terraceHeight, -4.6], group: "far"},
    {id: "far-1", position: [-4, terraceHeight, -5.8], group: "far"},
    {id: "far-turn", position: [-4, terraceHeight, -7], group: "far"},
    {id: "far-2", position: [-2.5, liftBottom, -7], group: "far"},
    {id: "far-3", position: [-2.3, exitHeight, -4], group: "far"},
    {id: "goal", position: [-1.1, exitHeight, -4], group: "far"},
  ],
  physicalEdges: [
    ["start", "near-1"],
    ["near-turn", "near-3"],
    ["near-3", "seam-a"],
    ["seam-b", "far-1"],
    ["far-1", "far-turn"],
    ["far-3", "goal"],
  ],
  sliders: [
    {tile: "near-2", axis: [0, 0, 1], distance: 1.45, connects: [["near-1", "near-2"], ["near-2", "near-turn"]]},
    {tile: "far-2", axis: [0, 1, 0], distance: liftTravel, initialOffset: 0, connects: [["far-turn", "far-2"]]},
  ],
  ladders: [
    {
      upper: "near-3",
      lower: "near-turn",
      top: [0, 1.35, 2.55],
      bottom: [0, 0, 2.55],
      heading: Math.PI,
    },
    {
      upper: "far-turn",
      lower: "far-2",
      top: [-3.06, terraceHeight, -7],
      bottom: [-3.06, liftBottom, -7],
      heading: -Math.PI / 2,
    },
  ],
  illusionLinks: [
    {
      a: "seam-a",
      b: "seam-b",
      yaw: entryYaw,
      aEdge: [0, 1.35, 0],
      bEdge: [-4, terraceHeight, -4],
      aHalfEdge: [TILE_SIZE / 2, 0, 0],
      bHalfEdge: [TILE_SIZE / 2, 0, 0],
    },
    {
      a: "far-2",
      b: "far-3",
      yaw: exitYaw,
      aEdge: [-1.9, liftBottom, -7],
      bEdge: [-2.9, exitHeight, -4],
      aHalfEdge: [0, 0, TILE_SIZE / 2],
      bHalfEdge: [0, 0, TILE_SIZE / 2],
    },
  ],
  start: "start",
  goal: "goal",
  camera: {
    focus: [-2, -1.1, -1.55],
    initialYaw: entryYaw + 0.34,
    elevation,
    viewWidth: 16,
    viewHeight: 13.2,
  },
};
