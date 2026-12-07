import {MathUtils, Vector3} from "three";
import type {IllusionLink, StageDefinition} from "./stage";

interface Step{
  tile:string;
  from:Vector3;
  to:Vector3;
  bridge?:{fromEdge:Vector3; toEdge:Vector3; depth:Vector3;};
  elapsed:number;
  duration:number;
}

export class Walker{
  readonly position = new Vector3();
  heading = Math.PI / 3;
  tile:string;
  private desiredHeading = this.heading;
  private readonly tilePositions:Map<string, Vector3>;
  private remaining:string[] = [];
  private step?:Step;

  constructor(private readonly stage:StageDefinition){
    this.tilePositions = new Map(stage.tiles.map(({id, position}):[string, Vector3] => [id, new Vector3(...position)]));
    this.tile = stage.start;
    this.reset();
  }

  get walking():boolean{
    return !!this.step || this.remaining.length > 0;
  }

  get crossing():boolean{
    return !!this.step?.bridge;
  }

  get route():readonly string[]{
    return this.step ? [this.step.tile, ...this.remaining] : this.remaining;
  }

  setRoute(route:readonly string[]):void{
    this.remaining = route.slice(1);
  }

  reset():void{
    this.tile = this.stage.start;
    this.position.copy(this.tilePositions.get(this.tile)!);
    this.desiredHeading = this.heading = Math.PI / 3;
    this.remaining = [];
    this.step = undefined;
  }

  advance(delta:number, activeLinks:readonly IllusionLink[]):"blocked"|undefined{
    const turn = MathUtils.euclideanModulo(this.desiredHeading - this.heading + Math.PI, Math.PI * 2) - Math.PI;
    this.heading += turn * (1 - Math.exp(-18 * delta));

    while(delta > 0){
      if(!this.step){
        const next = this.remaining.shift();
        if(next === undefined) return;
        if(!this.startStep(next, activeLinks)){
          this.remaining = [];
          return "blocked";
        }
      }

      const step = this.step!;
      const elapsed = Math.min(delta, step.duration - step.elapsed);
      step.elapsed += elapsed;
      delta -= elapsed;
      const t = step.elapsed / step.duration;

      if(step.bridge){
        const {fromEdge, toEdge, depth} = step.bridge;
        const blend = MathUtils.smoothstep(t, 0.28, 0.72);
        // 겹쳐 보이는 변을 따라 걷는 동안 카메라 깊이도 연속적으로 옮긴다.
        if(t < 0.5) this.position.lerpVectors(step.from, fromEdge, t * 2).addScaledVector(depth, blend);
        else this.position.lerpVectors(toEdge, step.to, t * 2 - 1).addScaledVector(depth, blend - 1);
      } else {
        this.position.lerpVectors(step.from, step.to, t);
      }

      if(t < 1) return;
      this.position.copy(step.to);
      this.tile = step.tile;
      this.step = undefined;
    }
  }

  private startStep(tile:string, activeLinks:readonly IllusionLink[]):boolean{
    const from = this.tilePositions.get(this.tile)!;
    const to = this.tilePositions.get(tile)!;
    const link = this.stage.illusionLinks.find(({a, b}):boolean => (a === this.tile && b === tile) || (b === this.tile && a === tile));
    let bridge:Step["bridge"];
    if(link){
      if(!activeLinks.includes(link)) return false;
      const forward = link.a === this.tile;
      const fromEdge = new Vector3(...(forward ? link.aEdge : link.bEdge));
      const toEdge = new Vector3(...(forward ? link.bEdge : link.aEdge));
      bridge = {fromEdge, toEdge, depth: toEdge.clone().sub(fromEdge)};
    }
    const direction = bridge?.fromEdge ?? to;
    this.desiredHeading = Math.atan2(direction.x - from.x, direction.z - from.z);
    const distance = bridge ? from.distanceTo(bridge.fromEdge) + to.distanceTo(bridge.toEdge) : from.distanceTo(to);
    this.step = {tile, from, to, bridge, elapsed: 0, duration: Math.max(0.16, distance / 3.05)};
    return true;
  }
}
