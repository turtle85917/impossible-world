import {TILE_SIZE, type StageDefinition} from "../stage";

const alignmentYaw = Math.PI / 4;
const elevation = Math.atan2(3, Math.hypot(4, 4));

export const levelOne:StageDefinition = {
  tiles: [
    {id: "watch-start", position: [-4.8, 1.4, 3.6], group: "far"},
    {id: "watch-balcony", position: [-3.6, 1.4, 3.6], group: "far"},
    {id: "court-landing", position: [-2.4, 0, 3.6], group: "near"},
    {id: "court-corner", position: [-2.4, 0, 2.4], group: "near"},
    {id: "court-dock", position: [-1.2, 0, 2.4], group: "near"},
    {id: "cross-bridge", position: [0, 0, 2.4], group: "near"},
    {id: "arc-entry", position: [1.2, 0, 2.4], group: "near"},
    {id: "arc-east", position: [2.4, 0, 2.4], group: "near"},
    {id: "arc-turn", position: [2.4, 0, 1.2], group: "near"},
    {id: "arc-south", position: [2.4, 0, 0], group: "near"},
    {id: "arc-inner", position: [1.2, 0, 0], group: "near"},
    {id: "spire-foot", position: [1.2, 0, -1.2], group: "near"},
    {id: "spire-top", position: [1.2, 1.5, -2.4], group: "near"},
    {id: "sky-walk", position: [0, 1.5, -2.4], group: "near"},
    {id: "sky-edge", position: [-1.2, 1.5, -2.4], group: "near"},
    {id: "moon-landing", position: [-4.4, 0, -4.4], group: "far"},
    {id: "moon-bend", position: [-4.4, 0, -5.6], group: "far"},
    {id: "moon-bridge", position: [-4.4, 0, -6.8], group: "far"},
    {id: "moon-dock", position: [-4.4, 0, -8], group: "far"},
    {id: "moon-gate", position: [-3.2, 0, -8], group: "far"},
  ],
  physicalEdges: [
    ["watch-start", "watch-balcony"],
    ["watch-balcony", "court-landing"],
    ["court-landing", "court-corner"],
    ["court-corner", "court-dock"],
    ["arc-entry", "arc-east"],
    ["arc-east", "arc-turn"],
    ["arc-turn", "arc-south"],
    ["arc-south", "arc-inner"],
    ["arc-inner", "spire-foot"],
    ["spire-foot", "spire-top"],
    ["spire-top", "sky-walk"],
    ["sky-walk", "sky-edge"],
    ["moon-landing", "moon-bend"],
    ["moon-dock", "moon-gate"],
  ],
  sliders: [
    {tile: "cross-bridge", axis: [0, 0, 1], distance: 1.45, connects: [["court-dock", "cross-bridge"], ["cross-bridge", "arc-entry"]]},
    {tile: "moon-bridge", axis: [1, 0, 0], distance: 1.45, connects: [["moon-bend", "moon-bridge"], ["moon-bridge", "moon-dock"]]},
  ],
  ladders: [
    {
      upper: "watch-balcony", lower: "court-landing",
      top: [-3, 1.4, 3.6], bottom: [-3, 0, 3.6], heading: Math.PI / 2,
    },
    {
      upper: "spire-top", lower: "spire-foot",
      top: [1.2, 1.5, -1.8], bottom: [1.2, 0, -1.8], heading: Math.PI,
    },
  ],
  illusionLinks: [
    {
      a: "sky-edge", b: "moon-landing", yaw: alignmentYaw,
      aEdge: [-1.8, 1.5, -2.4], bEdge: [-3.8, 0, -4.4],
      aHalfEdge: [0, 0, TILE_SIZE / 2], bHalfEdge: [0, 0, TILE_SIZE / 2],
    },
  ],
  start: "watch-start",
  goal: "moon-gate",
  goalYaw: -Math.PI / 2,
  camera: {
    focus: [-1.15, 0.25, -2],
    initialYaw: 0.12,
    elevation,
    viewWidth: 12,
    viewHeight: 14.6,
  },
};
