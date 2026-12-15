import {shiftTilePoint, TILE_SIZE, type IllusionLink, type LadderDefinition, type LookName, type OrnamentDefinition, type PlateDefinition, type Position, type RotatorDefinition, type SliderDefinition, type StageDefinition, type TileDefinition, type WaterfallDefinition} from "../stage";

// 5단계 이후의 맵은 격자 좌표로 배치하고, 연결·문·사다리·착시 시점은 실제 기하에서 계산한다.
// 손으로 적은 도킹 목록과 실제 배치가 어긋나 붙어 보이는데 못 건너거나 떨어져 있는데 건너지는 일을 막기 위해서다.
export const TIER = 1.8;

export type Heading = "east"|"west"|"north"|"south";
export type GridTile = readonly [id:string, x:number, height:number, z:number];
type Grid = readonly [x:number, height:number, z:number];
type Edge = readonly [string, string];

const quarter = Math.PI / 2;
const half = TILE_SIZE / 2;
const elevation = Math.atan2(3, Math.hypot(4, 4));
const vectors:Record<Heading, Position> = {east: [1, 0, 0], west: [-1, 0, 0], north: [0, 0, -1], south: [0, 0, 1]};

interface Wheel{
  id:string;
  pivot:Position;
  tiles:string[];
  initialTurn:number;
}

interface Carrier{
  id:string;
  axis:Position;
  stops:number[];
  initialStop:number;
}

interface Seam{
  a:string;
  b:string;
  direction:Heading;
  setting:Readonly<Record<string, number>>;
}

export interface Room{
  path(group:"near"|"far", ...tiles:readonly GridTile[]):void;
  wheel(id:string, pivot:Grid, arms:readonly Heading[], initialTurn:number):void;
  slider(id:string, base:Grid, axis:Heading|"up", stops:readonly number[], initialStop:number, group?:"near"|"far"):void;
  ladder(upper:string, lower:string):void;
  seam(a:string, b:string, direction:Heading, setting?:Readonly<Record<string, number>>):void;
  plate(tile:string, ...hidden:readonly string[]):void;
  fall(tile:string, side:Heading):void;
  ornament(kind:OrnamentDefinition["kind"], at:string|Grid):void;
  stage(start:string, goal:string, camera:{focus:Grid; initialYaw:number; viewWidth:number; viewHeight:number}, look?:LookName):StageDefinition;
}

function world([x, height, z]:Grid):Position{
  return [x * TILE_SIZE, height * TIER, z * TILE_SIZE];
}

function rotate(point:Position, pivot:Position, yaw:number):Position{
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const x = point[0] - pivot[0];
  const z = point[2] - pivot[2];
  return [pivot[0] + x * cos + z * sin, point[1], pivot[2] - x * sin + z * cos];
}

function near(a:number, b:number):boolean{
  return Math.abs(a - b) < 1e-6;
}

function touching(a:Position, b:Position):boolean{
  return near(a[1], b[1]) && near(Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]), TILE_SIZE) && (near(a[0], b[0]) || near(a[2], b[2]));
}

export function room():Room{
  const tiles:TileDefinition[] = [];
  const wheels:Wheel[] = [];
  const carriers:Carrier[] = [];
  const ladderPairs:Edge[] = [];
  const seams:Seam[] = [];
  const plates:PlateDefinition[] = [];
  const waterfalls:WaterfallDefinition[] = [];
  const ornaments:OrnamentDefinition[] = [];

  function find(id:string):TileDefinition{
    const tile = tiles.find((candidate):boolean => candidate.id === id);
    if(!tile) throw new Error(`없는 타일: ${id}`);
    return tile;
  }

  function path(group:"near"|"far", ...points:readonly GridTile[]):void{
    for(const [id, x, height, z] of points) tiles.push({id, position: world([x, height, z]), group});
  }

  function wheel(id:string, pivot:Grid, arms:readonly Heading[], initialTurn:number):void{
    const center = world(pivot);
    tiles.push({id: id + "-hub", position: center});
    for(const arm of arms){
      const [dx, , dz] = vectors[arm];
      tiles.push({id: `${id}-${arm}`, position: [center[0] + dx * TILE_SIZE, center[1], center[2] + dz * TILE_SIZE]});
    }
    wheels.push({id, pivot: center, tiles: [id + "-hub", ...arms.map((arm):string => `${id}-${arm}`)], initialTurn});
  }

  function slider(id:string, base:Grid, axis:Heading|"up", stops:readonly number[], initialStop:number, group:"near"|"far" = "near"):void{
    if(stops[0] !== 0) throw new Error(`${id}: 첫 정지 위치는 기준 위치(0)여야 함`);
    tiles.push({id, position: world(base), group});
    const unit = axis === "up" ? TIER : TILE_SIZE;
    carriers.push({id, axis: axis === "up" ? [0, 1, 0] : vectors[axis], stops: stops.map((stop):number => stop * unit), initialStop});
  }

  function ladder(upper:string, lower:string):void{
    ladderPairs.push([upper, lower]);
  }

  function seam(a:string, b:string, direction:Heading, setting:Readonly<Record<string, number>> = {}):void{
    seams.push({a, b, direction, setting});
  }

  // hidden에는 회랑 id(중심 칸을 뺀 팔이 숨는다), 회랑 중심 칸 id(`a-hub`: 받침 기둥까지 회랑 전체가 숨는다),
  // 운반 발판 id, 고정 발판 id를 줄 수 있다. 여러 칸을 함께 숨기면 새 땅이 통째로 솟아오른다.
  function plate(tile:string, ...hidden:readonly string[]):void{
    plates.push({tile, reveals: hidden.flatMap((id):string[] => {
      const spin = wheels.find((candidate):boolean => candidate.id === id);
      if(spin) return spin.tiles.slice(1);
      const whole = wheels.find((candidate):boolean => candidate.tiles[0] === id);
      return whole ? [...whole.tiles] : [find(id).id];
    })});
  }

  // 장식: 발판 옆면 폭포, 말뚝·망원경. 길 연결과 무관하다.
  function fall(tile:string, side:Heading):void{
    waterfalls.push({tile: find(tile).id, direction: [vectors[side][0], 0, vectors[side][2]]});
  }

  function ornament(kind:OrnamentDefinition["kind"], at:string|Grid):void{
    ornaments.push(typeof at === "string" ? {kind, tile: find(at).id} : {kind, position: world(at)});
  }

  function stage(start:string, goal:string, camera:{focus:Grid; initialYaw:number; viewWidth:number; viewHeight:number}, look?:LookName):StageDefinition{
    const wheelOf = (id:string):Wheel|undefined => wheels.find(({tiles: members}):boolean => members.includes(id));
    const carrierOf = (id:string):Carrier|undefined => carriers.find((carrier):boolean => carrier.id === id);
    const physicalEdges:Edge[] = [];
    const rotatorDocks = new Map<string, Map<number, Edge[]>>(wheels.map(({id}):[string, Map<number, Edge[]>] => [id, new Map()]));
    const sliderDocks = new Map<string, Map<number, Edge[]>>(carriers.map(({id}):[string, Map<number, Edge[]>] => [id, new Map()]));
    const dock = (docks:Map<number, Edge[]>, key:number, edge:Edge):void => {
      docks.set(key, [...docks.get(key) ?? [], edge]);
    };

    // 장치의 상태별 위치. 바퀴는 회전 수, 운반 발판은 정지 위치 번호로 센다.
    const states = (id:string):{key:number; place:(point:Position)=>Position}[] => {
      const spin = wheelOf(id);
      if(spin) return [0, 1, 2, 3].map((turn):{key:number; place:(point:Position)=>Position} => ({key: turn, place: (point):Position => rotate(point, spin.pivot, turn * quarter)}));
      const carrier = carrierOf(id);
      if(carrier) return carrier.stops.map((stop, key):{key:number; place:(point:Position)=>Position} => ({key, place: ([x, y, z]):Position => [x + carrier.axis[0] * stop, y + carrier.axis[1] * stop, z + carrier.axis[2] * stop]}));
      return [{key: 0, place: (point):Position => point}];
    };
    const owner = (id:string):string|undefined => wheelOf(id)?.id ?? carrierOf(id)?.id;
    const isLadder = (a:string, b:string):boolean => ladderPairs.some(([upper, lower]):boolean => (upper === a && lower === b) || (upper === b && lower === a));

    for(const {id, tiles: members} of wheels) for(const arm of members.slice(1)) physicalEdges.push([id + "-hub", arm]);
    for(let i = 0; i < tiles.length; i++){
      for(let j = i + 1; j < tiles.length; j++){
        const a = tiles[i];
        const b = tiles[j];
        const ownerA = owner(a.id);
        const ownerB = owner(b.id);
        if(ownerA && ownerA === ownerB) continue;
        if(isLadder(a.id, b.id)) continue;
        const pairs:[number, number][] = [];
        for(const stateA of states(a.id)) for(const stateB of states(b.id)){
          if(touching(stateA.place(a.position), stateB.place(b.position))) pairs.push([stateA.key, stateB.key]);
        }
        if(!pairs.length) continue;
        if(!ownerA && !ownerB){
          physicalEdges.push([a.id, b.id]);
          continue;
        }
        // 도킹은 장치마다 따로 기록되고 모두 맞아야 열린다. 맞닿는 상태 조합이 곱집합이 아니면 엉뚱한 조합에서도 열리게 된다.
        const keysA = [...new Set(pairs.map(([key]):number => key))];
        const keysB = [...new Set(pairs.map(([, key]):number => key))];
        if(keysA.length * keysB.length !== pairs.length) throw new Error(`${a.id}↔${b.id}의 도킹 상태가 곱집합이 아님`);
        const edge:Edge = [a.id, b.id];
        for(const [side, keys] of [[ownerA, keysA], [ownerB, keysB]] as const){
          if(!side) continue;
          const docks = rotatorDocks.get(side) ?? sliderDocks.get(side)!;
          for(const key of keys) dock(docks, key, edge);
        }
      }
    }

    const ladders:LadderDefinition[] = ladderPairs.map(([upper, lower]):LadderDefinition => {
      const top = find(upper).position;
      const bottom = find(lower).position;
      if(owner(upper) || wheelOf(lower)) throw new Error(`사다리 ${upper}→${lower}: 위쪽은 고정 발판, 아래쪽은 고정 발판이나 승강 발판이어야 함`);
      if(!(top[1] > bottom[1]) || !touching([top[0], 0, top[2]], [bottom[0], 0, bottom[2]])) throw new Error(`사다리 ${upper}→${lower}: 한 칸 옆의 더 낮은 발판이어야 함`);
      const x = (top[0] + bottom[0]) / 2;
      const z = (top[2] + bottom[2]) / 2;
      if(carrierOf(lower)) dock(sliderDocks.get(lower)!, 0, [upper, lower]);
      else physicalEdges.push([upper, lower]);
      // 여행자는 사다리를 바깥에서 마주 보고 오르므로 사다리 면은 위쪽 발판에서 아래쪽 발판을 향한다.
      return {upper, lower, top: [x, top[1], z], bottom: [x, bottom[1], z], heading: Math.atan2(bottom[0] - top[0], bottom[2] - top[2]), climbFromOutside: true};
    });

    const rotators:RotatorDefinition[] = wheels.map(({id, pivot, tiles: members, initialTurn}):RotatorDefinition => ({
      id, pivot, tiles: members, initialYaw: initialTurn * quarter,
      docks: [...rotatorDocks.get(id)!].sort(([a], [b]):number => a - b).map(([turn, edges]):RotatorDefinition["docks"][number] => ({yaw: turn * quarter, edges})),
    }));
    const sliders:SliderDefinition[] = carriers.map(({id, axis, stops, initialStop}):SliderDefinition => {
      const docks = sliderDocks.get(id)!;
      // 도킹 목록에 오른 연결은 그 목록의 위치에서만 열린다. 기준 위치(0)와 다른 위치에서 모두 닿는 연결은 기준 위치도 목록에 넣어야 기준 위치에서 닫히지 않는다.
      const moving = new Set([...docks].filter(([key]):boolean => key > 0).flatMap(([, edges]):Edge[] => edges));
      const resting = (docks.get(0) ?? []).filter((edge):boolean => moving.has(edge));
      return {
        tile: id, axis, stops, initialOffset: stops[initialStop], distance: stops[stops.length - 1],
        connects: docks.get(0) ?? [],
        docks: [
          ...resting.length ? [{offset: 0, edges: resting}] : [],
          ...[...docks].filter(([key]):boolean => key > 0).map(([key, edges]):{offset:number; edges:Edge[]} => ({offset: stops[key], edges})),
        ],
      };
    });

    const partial = {tiles, physicalEdges, illusionLinks: [], sliders, ladders, rotators, start, goal, camera: {...camera, focus: world(camera.focus), elevation}};
    const illusionLinks = seams.map(({a, b, direction, setting}):IllusionLink => {
      const offsets = new Map<string, number>();
      let rotation:IllusionLink["rotation"];
      let slide:IllusionLink["slider"];
      for(const [id, value] of Object.entries(setting)){
        const spin = wheels.find((candidate):boolean => candidate.id === id);
        if(spin){
          offsets.set(id, value * quarter);
          rotation ??= {id, yaw: value * quarter};
        }else{
          offsets.set(id, carrierOf(id)!.stops[value]);
          slide ??= {tile: id, offset: carrierOf(id)!.stops[value]};
        }
      }
      for(const id of [a, b]){
        const mover = owner(id);
        if(mover && !offsets.has(mover)) throw new Error(`착시 ${a}→${b}: ${mover}의 상태를 정해야 함`);
      }
      const [dx, , dz] = vectors[direction];
      // 정렬된 상태의 월드 좌표에서 이음매를 정하고, 장치의 기본 좌표계로 되돌려 저장한다.
      const unshift = (id:string, point:Position):Position => {
        const spin = wheelOf(id);
        if(spin) return rotate(point, spin.pivot, -offsets.get(spin.id)!);
        const carrier = carrierOf(id);
        const offset = carrier ? offsets.get(id)! : 0;
        return carrier ? [point[0] - carrier.axis[0] * offset, point[1] - carrier.axis[1] * offset, point[2] - carrier.axis[2] * offset] : point;
      };
      const placed = (id:string):Position => shiftTilePoint(partial, id, find(id).position, offsets);
      const [ax, ay, az] = placed(a);
      const [bx, by, bz] = placed(b);
      const aEdge:Position = [ax + dx * half, ay, az + dz * half];
      const bEdge:Position = [bx - dx * half, by, bz - dz * half];
      const depth = [bEdge[0] - aEdge[0], bEdge[1] - aEdge[1], bEdge[2] - aEdge[2]];
      const sign = Math.sign(depth[1]);
      if(!sign || !near(Math.hypot(depth[0], depth[2]) / Math.abs(depth[1]), 1 / Math.tan(elevation))) throw new Error(`착시 ${a}→${b}: 카메라 고도와 맞지 않는 깊이 ${depth.map((value):string => value.toFixed(2)).join(", ")}`);
      const edge:Position = [dz * half, 0, dx * half];
      const halfEdge = (id:string, center:Position):Position => {
        const end = unshift(id, [center[0] + edge[0], center[1], center[2] + edge[2]]);
        const middle = unshift(id, center);
        return [end[0] - middle[0], end[1] - middle[1], end[2] - middle[2]];
      };
      return {
        a, b, yaw: Math.atan2(depth[0] * sign, depth[2] * sign),
        aEdge: unshift(a, aEdge), bEdge: unshift(b, bEdge), aHalfEdge: halfEdge(a, aEdge), bHalfEdge: halfEdge(b, bEdge),
        rotation, slider: slide,
      };
    });

    for(const {tile, reveals} of plates){
      if(owner(tile)) throw new Error(`누름판 ${tile}: 고정 발판이어야 함`);
      // 문은 숨길 수 있다(안3: 문이 있는 구역이 통째로 솟아오름).
      if(reveals.includes(tile) || reveals.includes(start)) throw new Error(`누름판 ${tile}: 출발과 누름판 자신은 숨길 수 없음`);
    }

    const approach = physicalEdges.filter((edge):boolean => edge.includes(goal)).map(([a, b]):string => a === goal ? b : a);
    if(approach.length !== 1 || owner(goal)) throw new Error(`문 ${goal}: 고정 발판 하나에서만 들어와야 함`);
    const door = find(goal).position;
    const front = find(approach[0]).position;
    return {...partial, look, waterfalls, ornaments, illusionLinks, plates, goalYaw: Math.atan2(front[0] - door[0], front[2] - door[2])};
  }

  return {path, wheel, slider, ladder, seam, plate, fall, ornament, stage};
}
