export const TILE_SIZE = 1.2;

export type Position = readonly [number, number, number];
type TilePair = readonly [string, string];

export interface TileDefinition{
  id:string;
  position:Position;
  group?:string;
}

export interface IllusionLink{
  a:string;
  b:string;
  yaw:number;
  aEdge:Position;
  bEdge:Position;
  aHalfEdge:Position;
  bHalfEdge:Position;
  rotation?:{id:string; yaw:number;};
}

export interface SliderDefinition{
  tile:string;
  axis:Position;
  distance:number;
  initialOffset?:number;
  connects:readonly TilePair[];
}

export interface LadderDefinition{
  upper:string;
  lower:string;
  top:Position;
  bottom:Position;
  heading:number;
}

export interface RotatorDefinition{
  id:string;
  pivot:Position;
  tiles:readonly string[];
  initialYaw:number;
  docks:readonly {yaw:number; edges:readonly TilePair[]}[];
}

export interface StageDefinition{
  tiles:readonly TileDefinition[];
  physicalEdges:readonly TilePair[];
  illusionLinks:readonly IllusionLink[];
  sliders:readonly SliderDefinition[];
  ladders:readonly LadderDefinition[];
  rotators?:readonly RotatorDefinition[];
  start:string;
  goal:string;
  goalYaw?:number;
  camera:{
    focus:Position;
    initialYaw:number;
    elevation:number;
    viewWidth:number;
    viewHeight:number;
  };
}

export function isDocked(slider:SliderDefinition, offsets:ReadonlyMap<string, number>):boolean{
  return Math.abs(offsets.get(slider.tile) ?? slider.initialOffset ?? slider.distance) <= 0.015;
}

export function rotatorYaw(rotator:RotatorDefinition, offsets?:ReadonlyMap<string, number>):number{
  return offsets?.get(rotator.id) ?? rotator.initialYaw;
}

export function isRotatorAligned(rotator:RotatorDefinition, yaw:number, offsets:ReadonlyMap<string, number>):boolean{
  const delta = rotatorYaw(rotator, offsets) - yaw;
  return Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < 0.001;
}

export function shiftTilePoint(stage:StageDefinition, id:string, position:Position, offsets?:ReadonlyMap<string, number>):Position{
  const rotator = stage.rotators?.find(({tiles}):boolean => tiles.includes(id));
  if(rotator){
    const [x, , z] = rotator.pivot;
    const yaw = rotatorYaw(rotator, offsets);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    position = [x + (position[0] - x) * cos + (position[2] - z) * sin, position[1], z - (position[0] - x) * sin + (position[2] - z) * cos];
  }
  const slider = stage.sliders.find(({tile}):boolean => tile === id);
  if(!slider) return position;
  const offset = offsets?.get(id) ?? slider.initialOffset ?? slider.distance;
  return [position[0] + slider.axis[0] * offset, position[1] + slider.axis[1] * offset, position[2] + slider.axis[2] * offset];
}

export function getTilePosition(stage:StageDefinition, id:string, offsets?:ReadonlyMap<string, number>):Position{
  const {position} = stage.tiles.find(({id: tile}):boolean => tile === id)!;
  return shiftTilePoint(stage, id, position, offsets);
}

const entryYaw = Math.PI / 4;
const exitYaw = Math.atan2(1, -3);
const elevation = Math.atan2(3, Math.hypot(4, 4));
const terraceHeight = -1.65;
const liftTravel = 1.5;
const liftBottom = terraceHeight - liftTravel;
const exitHeight = terraceHeight - Math.hypot(1, 3) * Math.tan(elevation);

export const stage:StageDefinition = {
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

export {stage as tutorialStage};

export const levelOne:StageDefinition = {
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
