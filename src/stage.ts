export const TILE_SIZE = 1.2;
export const LADDER_RUNG_OFFSET = 0.21;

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
  slider?:{tile:string; offset:number;};
}

export interface SliderDefinition{
  tile:string;
  axis:Position;
  distance:number;
  initialOffset?:number;
  connects:readonly TilePair[];
  stops?:readonly number[];
  docks?:readonly {offset:number; edges:readonly TilePair[]}[];
}

export interface LadderDefinition{
  upper:string;
  lower:string;
  top:Position;
  bottom:Position;
  heading:number;
  climbFromOutside?:boolean;
}

export interface RotatorDefinition{
  id:string;
  pivot:Position;
  tiles:readonly string[];
  initialYaw:number;
  docks:readonly {yaw:number; edges:readonly TilePair[]}[];
}

// 발판 옆면에서 물이 흘러내리는 장식. direction은 물이 떨어지는 옆면 쪽(수평 단위 벡터)이며, 길 연결에는 영향을 주지 않는다.
export interface WaterfallDefinition{
  tile:string;
  direction:Position;
}

export interface StageDefinition{
  tiles:readonly TileDefinition[];
  physicalEdges:readonly TilePair[];
  illusionLinks:readonly IllusionLink[];
  sliders:readonly SliderDefinition[];
  ladders:readonly LadderDefinition[];
  rotators?:readonly RotatorDefinition[];
  waterfalls?:readonly WaterfallDefinition[];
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

export function isDocked(slider:SliderDefinition, offsets:ReadonlyMap<string, number>, dock:number = 0):boolean{
  return Math.abs((offsets.get(slider.tile) ?? slider.initialOffset ?? slider.distance) - dock) <= 0.015;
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
