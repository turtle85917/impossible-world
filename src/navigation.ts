import {Vector3, type OrthographicCamera} from "three";
import {isDocked, isRotatorAligned, shiftTilePoint, type IllusionLink, type Position, type StageDefinition} from "./stage";

const CONNECT_DISTANCE = 4;

interface IllusionAlignment{
  connected:boolean;
  error:number;
  progress:number;
}

function projectEndpoint(center:Position, halfEdge:Position, sign:number, camera:OrthographicCamera):Vector3{
  return new Vector3(center[0] + halfEdge[0] * sign, center[1] + halfEdge[1] * sign, center[2] + halfEdge[2] * sign).project(camera);
}

function shiftedHalfEdge(stage:StageDefinition, tile:string, edge:Position, half:Position, shifted:Position, offsets:ReadonlyMap<string, number>):Position{
  const endpoint = shiftTilePoint(stage, tile, [edge[0] + half[0], edge[1] + half[1], edge[2] + half[2]], offsets);
  return [endpoint[0] - shifted[0], endpoint[1] - shifted[1], endpoint[2] - shifted[2]];
}

export function getShiftedIllusionLink(stage:StageDefinition, link:IllusionLink, offsets:ReadonlyMap<string, number>):IllusionLink{
  const aEdge = shiftTilePoint(stage, link.a, link.aEdge, offsets);
  const bEdge = shiftTilePoint(stage, link.b, link.bEdge, offsets);
  return {
    ...link,
    aEdge, bEdge,
    aHalfEdge: shiftedHalfEdge(stage, link.a, link.aEdge, link.aHalfEdge, aEdge, offsets),
    bHalfEdge: shiftedHalfEdge(stage, link.b, link.bEdge, link.bHalfEdge, bEdge, offsets),
  };
}

export function canProjectIllusion(stage:StageDefinition, link:IllusionLink, offsets:ReadonlyMap<string, number>):boolean{
  const alignment = link.slider;
  if(alignment){
    const slider = stage.sliders.find(({tile}):boolean => tile === alignment.tile);
    if(!slider || !isDocked(slider, offsets, alignment.offset)) return false;
  }
  if(!link.rotation) return true;
  const rotator = stage.rotators?.find(({id}):boolean => id === link.rotation?.id);
  return !!rotator && isRotatorAligned(rotator, link.rotation.yaw, offsets);
}

export function getIllusionAlignment(link:IllusionLink, camera:OrthographicCamera, viewportWidth:number, viewportHeight:number):IllusionAlignment{
  const aStart = projectEndpoint(link.aEdge, link.aHalfEdge, -1, camera);
  const aEnd = projectEndpoint(link.aEdge, link.aHalfEdge, 1, camera);
  const bStart = projectEndpoint(link.bEdge, link.bHalfEdge, -1, camera);
  const bEnd = projectEndpoint(link.bEdge, link.bHalfEdge, 1, camera);

  const distance = (a:Vector3, b:Vector3):number => Math.hypot((a.x - b.x) * viewportWidth / 2, (a.y - b.y) * viewportHeight / 2);

  // 같은 변의 양 끝을 비교해 중심만 겹치는 경우를 걸러낸다.
  const error = Math.min(Math.max(distance(aStart, bStart), distance(aEnd, bEnd)), Math.max(distance(aStart, bEnd), distance(aEnd, bStart)));
  const progressRange = Math.max(CONNECT_DISTANCE, Math.min(viewportWidth, viewportHeight) * 0.2);

  return {
    connected: error <= CONNECT_DISTANCE,
    error,
    progress: Math.max(0, 1 - error / progressRange),
  };
}

export function areEndpointsDocked(stage:StageDefinition, from:string, to:string, offsets:ReadonlyMap<string, number>):boolean{
  const isEdge = ([a, b]:readonly [string, string]):boolean => (a === from && b === to) || (b === from && a === to);
  if(!stage.sliders.every((slider):boolean => {
    const docks = slider.docks?.filter(({edges}):boolean => edges.some(isEdge));
    if(docks?.length) return docks.some(({offset}):boolean => isDocked(slider, offsets, offset));
    if(isDocked(slider, offsets)) return true;
    if(slider.tile === from || slider.tile === to) return false;
    return !slider.connects.some(isEdge);
  })) return false;
  return (stage.rotators ?? []).every((rotator):boolean => {
    const docks = rotator.docks.filter(({edges}):boolean => edges.some(isEdge));
    return !docks.length || docks.some(({yaw}):boolean => isRotatorAligned(rotator, yaw, offsets));
  });
}

export function findRoute(stage:StageDefinition, from:string, to:string, activeLinks:readonly IllusionLink[], offsets:ReadonlyMap<string, number>, hidden:ReadonlySet<string> = new Set()):string[]|null{
  const neighbors = new Map<string, string[]>(stage.tiles.map(({id}):[string, string[]] => [id, []]));
  if(!neighbors.has(from) || !neighbors.has(to)) return null;

  const connect = (a:string, b:string):void => {
    if(hidden.has(a) || hidden.has(b)) return;
    neighbors.get(a)?.push(b);
    neighbors.get(b)?.push(a);
  };

  const connectPhysical = (a:string, b:string):void => {
    if(areEndpointsDocked(stage, a, b, offsets)) connect(a, b);
  };

  for(const [a, b] of stage.physicalEdges) connectPhysical(a, b);
  for(const slider of stage.sliders){
    for(const [a, b] of slider.connects) connectPhysical(a, b);
    for(const {edges} of slider.docks ?? []){
      for(const [a, b] of edges) connectPhysical(a, b);
    }
  }
  for(const rotator of stage.rotators ?? []){
    for(const {edges} of rotator.docks){
      for(const [a, b] of edges) connectPhysical(a, b);
    }
  }
  for(const {a, b} of activeLinks) connect(a, b);

  const queue = [from];
  const previous = new Map<string, string|undefined>([[from, undefined]]);

  for(const tile of queue){
    if(tile === to){
      const route = [tile];
      for(let parent = previous.get(tile); parent !== undefined; parent = previous.get(parent)){
        route.push(parent);
      }
      return route.reverse();
    }

    for(const neighbor of neighbors.get(tile) ?? []){
      if(previous.has(neighbor)) continue;
      previous.set(neighbor, tile);
      queue.push(neighbor);
    }
  }

  return null;
}
