import {Vector3, type OrthographicCamera} from "three";
import type {IllusionLink, Position, StageDefinition} from "./stage";

const CONNECT_DISTANCE = 4;

interface IllusionAlignment{
  connected:boolean;
  error:number;
  progress:number;
}

function projectEndpoint(center:Position, halfEdge:Position, sign:number, camera:OrthographicCamera):Vector3{
  return new Vector3(center[0] + halfEdge[0] * sign, center[1] + halfEdge[1] * sign, center[2] + halfEdge[2] * sign).project(camera);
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

export function findRoute(stage:StageDefinition, from:string, to:string, activeLinks:readonly IllusionLink[]):string[]|null{
  const neighbors = new Map<string, string[]>(stage.tiles.map(({id}):[string, string[]] => [id, []]));
  if(!neighbors.has(from) || !neighbors.has(to)) return null;

  const connect = (a:string, b:string):void => {
    neighbors.get(a)?.push(b);
    neighbors.get(b)?.push(a);
  };

  for(const [a, b] of stage.physicalEdges) connect(a, b);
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
