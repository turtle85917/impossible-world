import {TILE_SIZE, type StageDefinition} from "../stage";

const elevation = Math.atan2(3, Math.hypot(4, 4));
const wheelCrossingYaw = Math.PI / 2;
const ferryTravel = TILE_SIZE * 4;
const liftMiddle = TILE_SIZE * 2;
const halfTile = TILE_SIZE / 2;

export const levelThree:StageDefinition = {
  tiles: [
    {id: "sun-start", position: [-8.4, 1.5, 4.4], group: "near"},
    {id: "sun-balcony", position: [-7.2, 1.5, 4.4], group: "near"},
    {id: "court-foot", position: [-6, 0, 4.4], group: "near"},
    {id: "court-turn", position: [-6, 0, 5.6], group: "near"},
    {id: "ferry-west", position: [-4.8, 0, 5.6], group: "near"},
    {id: "ferry", position: [-3.6, 0, 5.6], group: "near"},
    {id: "ferry-east", position: [1.2, 0, 4.4], group: "near"},
    {id: "wheel-entry", position: [2.4, 0, 4.4], group: "near"},
    {id: "wheel-hub", position: [3.6, 0, 4.4], group: "near"},
    {id: "wheel-arm", position: [4.8, 0, 4.4], group: "near"},
    {id: "wheel-bend", position: [4.8, 0, 3.2], group: "near"},
    {id: "loop-bank", position: [6, 0, 4.4], group: "far"},
    {id: "loop-east", position: [6, 0, 5.6], group: "far"},
    {id: "loop-turn", position: [6, 0, 6.8], group: "far"},
    {id: "loop-walk", position: [4.8, 0, 6.8], group: "far"},
    {id: "loop-dock", position: [3.6, 0, 6.8], group: "far"},
    {id: "sky-arrival", position: [4.4, 1.5, 0], group: "far"},
    {id: "sky-turn", position: [4.4, 1.5, -1.2], group: "far"},
    {id: "sky-walk", position: [3.2, 1.5, -1.2], group: "far"},
    {id: "sky-corner", position: [2, 1.5, -1.2], group: "far"},
    {id: "sky-west", position: [2, 1.5, -2.4], group: "far"},
    {id: "sky-balcony", position: [0.8, 1.5, -2.4], group: "far"},
    {id: "moon-lift", position: [-0.4, 0, -2.4], group: "far"},
    {id: "star-arrival", position: [1.6, 0.9, -5.6], group: "near"},
    {id: "star-walk", position: [1.6, 0.9, -6.8], group: "near"},
    {id: "star-gate", position: [1.6, 0.9, -8], group: "near"},
  ],
  physicalEdges: [
    ["sun-start", "sun-balcony"],
    ["sun-balcony", "court-foot"],
    ["court-foot", "court-turn"],
    ["court-turn", "ferry-west"],
    ["wheel-entry", "wheel-hub"],
    ["wheel-hub", "wheel-arm"],
    ["wheel-arm", "wheel-bend"],
    ["loop-bank", "loop-east"],
    ["loop-east", "loop-turn"],
    ["loop-turn", "loop-walk"],
    ["loop-walk", "loop-dock"],
    ["sky-arrival", "sky-turn"],
    ["sky-turn", "sky-walk"],
    ["sky-walk", "sky-corner"],
    ["sky-corner", "sky-west"],
    ["sky-west", "sky-balcony"],
    ["star-arrival", "star-walk"],
    ["star-walk", "star-gate"],
  ],
  sliders: [
    {
      tile: "ferry", axis: [1, 0, 0], distance: ferryTravel, connects: [["ferry-west", "ferry"]],
      stops: [0, ferryTravel / 2, ferryTravel],
      docks: [{offset: ferryTravel, edges: [["ferry", "ferry-east"]]}],
    },
    {
      tile: "moon-lift", axis: [0, 1, 0], distance: liftMiddle * 2, initialOffset: 0,
      stops: [0, liftMiddle, liftMiddle * 2], connects: [["sky-balcony", "moon-lift"]],
    },
  ],
  ladders: [
    {
      upper: "sun-balcony", lower: "court-foot",
      top: [-6.6, 1.5, 4.4], bottom: [-6.6, 0, 4.4], heading: -Math.PI / 2,
    },
    {
      upper: "sky-balcony", lower: "moon-lift",
      top: [0.2, 1.5, -2.4], bottom: [0.2, 0, -2.4], heading: Math.PI / 2,
    },
  ],
  illusionLinks: [
    {
      a: "wheel-bend", b: "sky-arrival", yaw: Math.PI * 3 / 4,
      aEdge: [5.4, 0, 3.2], bEdge: [4.4, 1.5, 0.6],
      aHalfEdge: [0, 0, halfTile], bHalfEdge: [halfTile, 0, 0],
      rotation: {id: "wheel", yaw: wheelCrossingYaw},
    },
    {
      a: "moon-lift", b: "star-arrival", yaw: -Math.PI / 4,
      aEdge: [-0.4, 0, -3], bEdge: [1.6, 0.9, -5],
      aHalfEdge: [halfTile, 0, 0], bHalfEdge: [halfTile, 0, 0],
      slider: {tile: "moon-lift", offset: liftMiddle},
    },
  ],
  rotators: [
    {
      id: "wheel",
      pivot: [3.6, 0, 4.4],
      tiles: ["wheel-entry", "wheel-hub", "wheel-arm", "wheel-bend"],
      initialYaw: -Math.PI / 2,
      docks: [
        {yaw: -Math.PI / 2, edges: [["loop-dock", "wheel-arm"]]},
        {yaw: 0, edges: [["ferry-east", "wheel-entry"], ["wheel-arm", "loop-bank"]]},
        {yaw: wheelCrossingYaw, edges: [["loop-dock", "wheel-entry"]]},
        {yaw: Math.PI, edges: [["ferry-east", "wheel-arm"], ["wheel-entry", "loop-bank"]]},
      ],
    },
  ],
  start: "sun-start",
  goal: "star-gate",
  goalYaw: 0,
  camera: {
    focus: [-0.8, 0.05, 0.45],
    initialYaw: 0.14,
    elevation,
    viewWidth: 22.5,
    viewHeight: 15.4,
  },
};
