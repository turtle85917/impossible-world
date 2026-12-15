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

// 누름판. 여행자가 이 칸에 들어서면(칸 경계를 넘으면) reveals의 타일이 아래에서 솟아올라 드러나고, 다시하기 전까지 그대로 남는다.
// 숨은 운반 발판은 레일까지 감추고, 팔이 숨은 회랑은 중심 칸만 보이며 다이얼도 감춘다.
export interface PlateDefinition{
  tile:string;
  reveals:readonly string[];
}

// 구역 테마. 발판 색, 배경, 장식을 바꾼다. 장치(회랑·슬라이드·착시 표식) 색은 테마와 무관하게 같다.
export type LookName = "reservoir"|"dock"|"dome"|"orrery"|"well"|"orbit"|"garden"|"bridge"|"towers"|"star"|"clock"|"eclipse";
// 배경이 어두워 화면 글자를 밝게 써야 하는 테마.
export const darkLooks:ReadonlySet<LookName> = new Set(["dome", "orrery", "well", "orbit", "star", "clock", "eclipse"]);

// 길과 무관한 장식. post는 부두 말뚝, telescope는 관측 돔 망원경, flower는 달 정원 꽃, crystal은 별 결정으로 발판(tile)에 붙는다.
// pit은 우물 구덩이로 빈 칸(position, 월드 좌표)에 놓인다.
export interface OrnamentDefinition{
  kind:"post"|"telescope"|"pit"|"flower"|"crystal";
  tile?:string;
  position?:Position;
}

export interface StageDefinition{
  look?:LookName;
  ornaments?:readonly OrnamentDefinition[];
  tiles:readonly TileDefinition[];
  physicalEdges:readonly TilePair[];
  illusionLinks:readonly IllusionLink[];
  sliders:readonly SliderDefinition[];
  ladders:readonly LadderDefinition[];
  rotators?:readonly RotatorDefinition[];
  waterfalls?:readonly WaterfallDefinition[];
  plates?:readonly PlateDefinition[];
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

// 아직 누름판이 밟히지 않아 숨어 있는 타일.
export function hiddenTiles(stage:StageDefinition):Set<string>{
  return new Set(stage.plates?.flatMap(({reveals}):readonly string[] => reveals) ?? []);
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

// 드러난 발판들이 차지할 수 있는 모든 위치. 회랑 팔은 네 방향, 이동 발판은 움직이는 범위 양 끝까지 넣어 장치를 움직여도 값이 흔들리지 않게 한다.
function visiblePoints(stage:StageDefinition, hidden:ReadonlySet<string>):Position[]{
  const points:Position[] = [];
  for(const tile of stage.tiles){
    if(hidden.has(tile.id)) continue;
    const rotator = stage.rotators?.find(({tiles}):boolean => tiles.includes(tile.id));
    const slider = stage.sliders.find(({tile: id}):boolean => id === tile.id);
    if(rotator){
      for(let quarter = 0; quarter < 4; quarter++) points.push(shiftTilePoint(stage, tile.id, tile.position, new Map([[rotator.id, quarter * Math.PI / 2]])));
    }else if(slider){
      for(const offset of [0, slider.distance]) points.push(shiftTilePoint(stage, tile.id, tile.position, new Map([[slider.tile, offset]])));
    }else points.push(tile.position);
  }
  return points;
}

const diagonals = [Math.PI / 4, Math.PI * 3 / 4, -Math.PI / 4, -Math.PI * 3 / 4];

// 화면 위쪽 방향(카메라에서 먼 쪽 수평 성분과 높이 성분)으로 잰 값. 발판 두께만큼 아래쪽 값도 함께 낸다.
function screenUp(stage:StageDefinition, yaw:number, [px, py, pz]:Position):number[]{
  const {elevation} = stage.camera;
  const flat = -Math.sin(elevation) * (px * Math.sin(yaw) + pz * Math.cos(yaw));
  return [flat + py * Math.cos(elevation), flat + (py - TILE_SIZE) * Math.cos(elevation)];
}

// 수평 위치는 발판 범위의 가운데로, 높이는 네 시점에서 화면 위아래 범위의 가운데가 되도록 고른 값의 평균으로 정한다.
function visibleFocus(stage:StageDefinition, hidden:ReadonlySet<string>):Position{
  const points = visiblePoints(stage, hidden);
  if(!points.length) return stage.camera.focus;
  const span = (values:readonly number[]):number => (Math.min(...values) + Math.max(...values)) / 2;
  const x = span(points.map(([px]):number => px));
  const z = span(points.map(([, , pz]):number => pz));
  const {elevation} = stage.camera;
  let y = 0;
  for(const yaw of diagonals){
    const middle = span(points.flatMap((point):number[] => screenUp(stage, yaw, point)));
    y += (middle + Math.sin(elevation) * (x * Math.sin(yaw) + z * Math.cos(yaw))) / Math.cos(elevation) / 4;
  }
  return [x, y, z];
}

// 네 대각 시점에서 점들이 회전 중심으로부터 화면 가로·세로로 가장 멀리 떨어진 거리. 발판 반 폭과 두께를 넣는다.
function screenReach(stage:StageDefinition, points:readonly Position[], focus:Position):[number, number]{
  let across = 0;
  let tall = 0;
  for(const yaw of diagonals){
    const center = focus[0] * Math.cos(yaw) - focus[2] * Math.sin(yaw);
    const [middle] = screenUp(stage, yaw, focus);
    for(const point of points){
      across = Math.max(across, Math.abs(point[0] * Math.cos(yaw) - point[2] * Math.sin(yaw) - center) + TILE_SIZE * Math.SQRT1_2);
      for(const up of screenUp(stage, yaw, point)) tall = Math.max(tall, Math.abs(up - middle));
    }
  }
  return [across, tall];
}

export function cameraZoom(stage:StageDefinition, hidden:ReadonlySet<string>):number{
  if(!stage.plates?.length || !hidden.size) return 1;
  const points = visiblePoints(stage, hidden);
  if(!points.length) return 1;
  // 드러난 부분이 회전 중심에서 화면 끝까지 닿는 거리를, 구역 전체가 전체 회전 중심에서 닿는 거리에 맞춘다. 범위 폭이 아니라 중심에서의 거리로 재야
  // 드러난 부분이 화면 한쪽으로 치우친 시점에서도 화면 밖으로 넘치지 않는다.
  const [across, tall] = screenReach(stage, points, visibleFocus(stage, hidden));
  const [fullAcross, fullTall] = screenReach(stage, visiblePoints(stage, new Set()), visibleFocus(stage, new Set()));
  return Math.max(1, Math.min(1 / 0.6, fullAcross / across, fullTall / tall));
}

// 카메라가 돌아가는 중심. 누름판으로 숨은 땅이 있는 구역은 지금 드러난 발판들이 화면 가운데에 오도록 정한다.
export function cameraFocus(stage:StageDefinition, hidden:ReadonlySet<string>):Position{
  return stage.plates?.length ? visibleFocus(stage, hidden) : stage.camera.focus;
}
