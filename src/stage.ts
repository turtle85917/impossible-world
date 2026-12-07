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
  aEdge:Position;
  bEdge:Position;
  aHalfEdge:Position;
  bHalfEdge:Position;
}

export interface SliderDefinition{
  tile:string;
  axis:Position;
  distance:number;
  connects:readonly TilePair[];
}

export interface LadderDefinition{
  upper:string;
  lower:string;
  top:Position;
  bottom:Position;
  heading:number;
}

export interface StageDefinition{
  tiles:readonly TileDefinition[];
  physicalEdges:readonly TilePair[];
  illusionLinks:readonly IllusionLink[];
  sliders:readonly SliderDefinition[];
  ladder?:LadderDefinition;
  start:string;
  goal:string;
  camera:{
    focus:Position;
    initialYaw:number;
    alignedYaw:number;
    elevation:number;
    viewWidth:number;
    viewHeight:number;
  };
}

export function isDocked(slider:SliderDefinition, offsets:ReadonlyMap<string, number>):boolean{
  return Math.abs(offsets.get(slider.tile) ?? slider.distance) <= 0.015;
}

export function shiftTilePoint(stage:StageDefinition, id:string, position:Position, offsets?:ReadonlyMap<string, number>):Position{
  const slider = stage.sliders.find(({tile}):boolean => tile === id);
  if(!slider) return position;
  const offset = offsets?.get(id) ?? slider.distance;
  return [position[0] + slider.axis[0] * offset, position[1] + slider.axis[1] * offset, position[2] + slider.axis[2] * offset];
}

export function getTilePosition(stage:StageDefinition, id:string, offsets?:ReadonlyMap<string, number>):Position{
  const {position} = stage.tiles.find(({id: tile}):boolean => tile === id)!;
  return shiftTilePoint(stage, id, position, offsets);
}

const alignedYaw = Math.PI / 4;

export const stage:StageDefinition = {
  tiles: [
    {id: "start", position: [-3.6, 0, 3], group: "near"},
    {id: "near-1", position: [-2.4, 0, 3], group: "near"},
    {id: "near-2", position: [-1.2, 0, 3], group: "near"},
    {id: "near-turn", position: [0, 0, 3], group: "near"},
    {id: "near-3", position: [0, 0, 1.8], group: "near"},
    {id: "seam-a", position: [0, 0, 0.6], group: "near"},
    {id: "seam-b", position: [-4, -3, -4.6], group: "far"},
    {id: "far-1", position: [-4, -3, -5.8], group: "far"},
    {id: "far-turn", position: [-4, -3, -7], group: "far"},
    {id: "far-2", position: [-2.5, -4.5, -7], group: "far"},
    {id: "far-3", position: [-3.3, -4.5, -9], group: "far"},
    {id: "goal", position: [-2.1, -4.5, -9], group: "far"},
  ],
  physicalEdges: [
    ["start", "near-1"],
    ["near-1", "near-2"],
    ["near-2", "near-turn"],
    ["near-turn", "near-3"],
    ["seam-b", "far-1"],
    ["far-1", "far-turn"],
    ["far-3", "goal"],
  ],
  sliders: [
    {tile: "seam-a", axis: [-1, 0, 0], distance: 1.45, connects: [["near-3", "seam-a"]]},
    {tile: "far-2", axis: [0, 1, 0], distance: 1.5, connects: [["far-turn", "far-2"]]},
  ],
  ladder: {
    upper: "far-turn",
    lower: "far-2",
    top: [-3.06, -3, -7],
    bottom: [-3.06, -4.5, -7],
    heading: -Math.PI / 2,
  },
  illusionLinks: [
    {
      a: "seam-a",
      b: "seam-b",
      aEdge: [0, 0, 0],
      bEdge: [-4, -3, -4],
      aHalfEdge: [TILE_SIZE / 2, 0, 0],
      bHalfEdge: [TILE_SIZE / 2, 0, 0],
    },
    {
      a: "far-2",
      b: "far-3",
      aEdge: [-1.9, -4.5, -7],
      bEdge: [-3.9, -4.5, -9],
      aHalfEdge: [0, 0, TILE_SIZE / 2],
      bHalfEdge: [0, 0, TILE_SIZE / 2],
    },
  ],
  start: "start",
  goal: "goal",
  camera: {
    focus: [-2, -2.3, -3],
    initialYaw: alignedYaw + 0.25,
    alignedYaw,
    elevation: Math.atan2(3, Math.hypot(4, 4)),
    viewWidth: 16,
    viewHeight: 13.2,
  },
};
