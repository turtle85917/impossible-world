import {TILE_SIZE, type StageDefinition} from "../stage";

const entryYaw = Math.PI / 4;
const elevation = Math.atan2(3, Math.hypot(4, 4));

export const levelTwo:StageDefinition = {
  tiles: [
    {id: "garden-start", position: [2.8, 0, -0.8], group: "far"},
    {id: "lower-turn", position: [2.8, 0, -2], group: "far"},
    {id: "lower-dock", position: [1.6, 0, -2], group: "far"},
    {id: "wing-entry", position: [2.4, 1.5, 0], group: "near"},
    {id: "wing-arm", position: [1.2, 1.5, 0], group: "near"},
    {id: "wing-hub", position: [0, 1.5, 0], group: "near"},
    {id: "wing-turn", position: [-1.2, 1.5, 0], group: "near"},
    {id: "wing-exit", position: [-1.2, 1.5, -1.2], group: "near"},
    {id: "upper-dock", position: [-1.2, 1.5, -2.4], group: "near"},
    {id: "upper-walk", position: [-2.4, 1.5, -2.4], group: "near"},
    {id: "garden-gate", position: [-3.6, 1.5, -2.4], group: "near"},
  ],
  physicalEdges: [
    ["garden-start", "lower-turn"], ["lower-turn", "lower-dock"],
    ["wing-entry", "wing-arm"], ["wing-arm", "wing-hub"], ["wing-hub", "wing-turn"], ["wing-turn", "wing-exit"],
    ["upper-dock", "upper-walk"], ["upper-walk", "garden-gate"],
  ],
  illusionLinks: [
    {
      a: "lower-dock", b: "wing-entry", yaw: entryYaw,
      aEdge: [1, 0, -2], bEdge: [3, 1.5, 0],
      aHalfEdge: [0, 0, TILE_SIZE / 2], bHalfEdge: [0, 0, TILE_SIZE / 2],
      rotation: {id: "tower-wing", yaw: 0},
    },
  ],
  sliders: [],
  ladders: [],
  rotators: [
    {
      id: "tower-wing",
      pivot: [0, 1.5, 0],
      tiles: ["wing-entry", "wing-arm", "wing-hub", "wing-turn", "wing-exit"],
      initialYaw: -Math.PI / 2,
      docks: [{yaw: 0, edges: [["wing-exit", "upper-dock"]]}],
    },
  ],
  start: "garden-start",
  goal: "garden-gate",
  goalYaw: 0,
  camera: {
    focus: [-0.45, 0.1, -0.9],
    initialYaw: entryYaw + Math.PI / 2,
    elevation,
    viewWidth: 12,
    viewHeight: 9.6,
  },
};
