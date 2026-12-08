import {MathUtils, Vector3} from "three";
import {areEndpointsDocked, getShiftedIllusionLink} from "./navigation";
import {getTilePosition, LADDER_RUNG_OFFSET, type IllusionLink, type StageDefinition} from "./stage";

const WALK_SPEED = 3.05;
const CLIMB_SPEED = 1.25;

interface LadderStep{
  entry:Vector3;
  exit:Vector3;
  entryEnd:number;
  exitStart:number;
  heading:number;
}

interface Step{
  tile:string;
  from:Vector3;
  to:Vector3;
  bridge?:{fromEdge:Vector3; toEdge:Vector3; depth:Vector3;};
  ladder?:LadderStep;
  elapsed:number;
  duration:number;
}

function headingToward(from:Vector3, to:Vector3):number{
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export class Walker{
  readonly position = new Vector3();
  heading = Math.PI / 3;
  tile:string;
  private desiredHeading = this.heading;
  private remaining:string[] = [];
  private step?:Step;

  constructor(private readonly stage:StageDefinition){
    this.tile = stage.start;
    this.reset();
  }

  get walking():boolean{
    return !!this.step || this.remaining.length > 0;
  }

  get crossing():boolean{
    return !!this.step?.bridge;
  }

  get climbing():boolean{
    const step = this.step;
    return !!step?.ladder && step.elapsed >= step.ladder.entryEnd && step.elapsed < step.ladder.exitStart;
  }

  get climbPhase():number{
    const step = this.step;
    if(!step?.ladder) return 0;
    const {entry, exit, entryEnd, exitStart} = step.ladder;
    const progress = MathUtils.clamp((step.elapsed - entryEnd) / (exitStart - entryEnd), 0, 1);
    return entry.y < exit.y ? progress : 1 - progress;
  }

  get route():readonly string[]{
    return this.step ? [this.step.tile, ...this.remaining] : this.remaining;
  }

  setRoute(route:readonly string[]):void{
    this.remaining = route.slice(1);
  }

  reset(offsets?:ReadonlyMap<string, number>):void{
    this.tile = this.stage.start;
    this.position.set(...getTilePosition(this.stage, this.tile, offsets));
    this.desiredHeading = this.heading = Math.PI / 3;
    this.remaining = [];
    this.step = undefined;
  }

  advance(delta:number, activeLinks:readonly IllusionLink[], offsets:ReadonlyMap<string, number>):"blocked"|undefined{
    const turn = MathUtils.euclideanModulo(this.desiredHeading - this.heading + Math.PI, Math.PI * 2) - Math.PI;
    this.heading += turn * (1 - Math.exp(-18 * delta));

    if(!this.walking){
      this.position.set(...getTilePosition(this.stage, this.tile, offsets));
      return;
    }

    while(delta > 0){
      if(!this.step){
        const next = this.remaining.shift();
        if(next === undefined) return;
        if(!this.startStep(next, activeLinks, offsets)){
          this.remaining = [];
          this.position.set(...getTilePosition(this.stage, this.tile, offsets));
          return "blocked";
        }
      }

      const step = this.step!;
      const elapsed = Math.min(delta, step.duration - step.elapsed);
      step.elapsed += elapsed;
      delta -= elapsed;
      const t = step.elapsed / step.duration;

      if(step.ladder){
        this.moveOnLadder(step, step.ladder);
      } else if(step.bridge){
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

  private startStep(tile:string, activeLinks:readonly IllusionLink[], offsets:ReadonlyMap<string, number>):boolean{
    const link = this.stage.illusionLinks.find(({a, b}):boolean => (a === this.tile && b === tile) || (b === this.tile && a === tile));
    if(link ? !activeLinks.includes(link) : !areEndpointsDocked(this.stage, this.tile, tile, offsets)) return false;
    const from = new Vector3(...getTilePosition(this.stage, this.tile, offsets));
    const to = new Vector3(...getTilePosition(this.stage, tile, offsets));
    const ladder = this.stage.ladders.find(({upper, lower}):boolean => (upper === this.tile && lower === tile) || (lower === this.tile && upper === tile));
    if(ladder){
      const descending = ladder.upper === this.tile;
      const entry = new Vector3(...(descending ? ladder.top : ladder.bottom));
      const exit = new Vector3(...(descending ? ladder.bottom : ladder.top));
      let heading = ladder.heading;
      if(ladder.climbFromOutside){
        // 발판 바깥쪽에서 사다리를 마주 본 채 오르내린다.
        const outward = new Vector3(Math.sin(heading), 0, Math.cos(heading)).multiplyScalar(LADDER_RUNG_OFFSET * 2);
        entry.add(outward);
        exit.add(outward);
        heading += Math.PI;
      }
      const entryEnd = Math.max(0.12, from.distanceTo(entry) / WALK_SPEED);
      const exitStart = entryEnd + entry.distanceTo(exit) / CLIMB_SPEED;
      this.desiredHeading = headingToward(from, entry);
      this.step = {
        tile, from, to, ladder: {entry, exit, entryEnd, exitStart, heading},
        elapsed: 0, duration: exitStart + Math.max(0.12, exit.distanceTo(to) / WALK_SPEED),
      };
      return true;
    }

    let bridge:Step["bridge"];
    if(link){
      const {aEdge, bEdge} = getShiftedIllusionLink(this.stage, link, offsets);
      const forward = link.a === this.tile;
      const fromEdge = new Vector3(...(forward ? aEdge : bEdge));
      const toEdge = new Vector3(...(forward ? bEdge : aEdge));
      bridge = {fromEdge, toEdge, depth: toEdge.clone().sub(fromEdge)};
    }
    this.desiredHeading = headingToward(from, bridge?.fromEdge ?? to);
    const distance = bridge ? from.distanceTo(bridge.fromEdge) + to.distanceTo(bridge.toEdge) : from.distanceTo(to);
    this.step = {tile, from, to, bridge, elapsed: 0, duration: Math.max(0.16, distance / WALK_SPEED)};
    return true;
  }

  private moveOnLadder(step:Step, ladder:LadderStep):void{
    const {entry, exit, entryEnd, exitStart, heading} = ladder;
    if(step.elapsed < entryEnd){
      // 수직 이동이 시작되기 전에 사다리 쪽으로 몸을 돌린다.
      if(step.elapsed >= entryEnd * 0.6) this.desiredHeading = heading;
      this.position.lerpVectors(step.from, entry, step.elapsed / entryEnd);
    } else if(step.elapsed < exitStart){
      this.desiredHeading = heading;
      this.position.lerpVectors(entry, exit, (step.elapsed - entryEnd) / (exitStart - entryEnd));
    } else {
      this.desiredHeading = headingToward(exit, step.to);
      this.position.lerpVectors(exit, step.to, (step.elapsed - exitStart) / (step.duration - exitStart));
    }
  }
}
