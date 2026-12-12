import type {StageDefinition} from "../stage";
import {room} from "./room";

// 5단계의 세 구역은 모두 팔이 직접 맞물리는 회랑 격자다. 서 있는 회랑은 돌릴 수 없으므로 길을 이을 때마다 발 디딜 회랑을 골라야 하고,
// 위층 회랑에는 특정 회랑 방향과 시점이 맞을 때만 생기는 착시로만 닿는다. 출발 단은 카메라 쪽을 향한 사다리로 내려온다.

// 수문 톱니: 뒤쪽 위층 회랑에 양쪽 뒤 시점(-135°, 135°)의 착시로 오른다.
function sluice():StageDefinition{
  const {path, wheel, ladder, seam, stage} = room();
  path("near", ["start", -2, 1, 2], ["pier", -2, 0, 3]);
  path("far", ["mid-gallery", 4, 1, -4], ["mid-landing", 5, 1, -4]);
  path("far", ["east-gallery", 7, 1, -4], ["door-landing", 8, 1, -4], ["door", 8, 1, -5]);
  wheel('a', [0, 0, 0], ["east", "west"], 2);
  wheel('b', [3, 0, 0], ["west", "south"], 2);
  wheel('c', [6, 0, 0], ["west", "south"], 1);
  wheel('d', [0, 0, 3], ["east", "south"], 3);
  wheel('e', [3, 0, 3], ["east", "west"], 3);
  wheel('f', [6, 0, 3], ["east", "south"], 3);
  ladder("start", "pier");
  seam("c-south", "mid-gallery", "north", {c: 2});
  seam("b-west", "mid-landing", "north", {b: 3});
  seam("c-south", "door-landing", "north", {c: 2});
  return stage("start", "door", {focus: [3, 0.4, 0], initialYaw: Math.PI / 4, viewWidth: 21, viewHeight: 16});
}

// 부두 회랑: 동쪽 위층 회랑에 앞·뒤 오른쪽 시점(45°, 135°)의 착시로 오른다.
function dock():StageDefinition{
  const {path, wheel, ladder, seam, stage} = room();
  path("near", ["start", -3, 1, 3], ["pier", -2, 0, 3]);
  path("far", ["door-landing", 10, 1, -3], ["door", 10, 1, -4], ["north-gallery", 10, 1, -2]);
  path("far", ["east-landing", 10, 1, 1], ["south-gallery", 10, 1, 2]);
  wheel('a', [0, 0, 0], ["north", "south"], 3);
  wheel('b', [3, 0, 0], ["north", "south"], 3);
  wheel('c', [6, 0, 0], ["north", "south"], 3);
  wheel('d', [0, 0, 3], ["east", "north"], 2);
  wheel('e', [3, 0, 3], ["east", "south"], 0);
  wheel('f', [6, 0, 3], ["east", "north", "west"], 2);
  ladder("start", "pier");
  seam("c-south", "north-gallery", "east", {c: 1});
  seam("c-north", "south-gallery", "east", {c: 3});
  seam("f-north", "east-landing", "east", {f: 3});
  return stage("start", "door", {focus: [4.5, 0.5, 0.5], initialYaw: Math.PI / 4, viewWidth: 23, viewHeight: 16});
}

// 관측 돔: 세로로 긴 격자에서 서쪽 위층(왼쪽 시점)과 뒤쪽 위층(뒤 시점)을 번갈아 써야 한다.
function dome():StageDefinition{
  const {path, wheel, ladder, seam, stage} = room();
  path("near", ["start", 5, 1, 5], ["pier", 5, 0, 6]);
  path("far", ["door-landing", -4, 1, -4], ["door", -5, 1, -4], ["north-landing", -3, 1, -4], ["north-gallery", -2, 1, -4]);
  path("far", ["west-gallery", -4, 1, 4], ["west-landing", -4, 1, 5]);
  wheel('a', [0, 0, 0], ["east", "north", "west"], 2);
  wheel('b', [3, 0, 0], ["east", "west"], 1);
  wheel('c', [0, 0, 3], ["north", "west"], 3);
  wheel('d', [3, 0, 3], ["north", "south"], 1);
  wheel('e', [0, 0, 6], ["east", "west"], 0);
  wheel('f', [3, 0, 6], ["east", "north"], 1);
  ladder("start", "pier");
  seam("a-north", "north-gallery", "north", {a: 0});
  seam("c-north", "west-landing", "west", {c: 1});
  seam("e-east", "west-gallery", "west", {e: 2});
  return stage("start", "door", {focus: [0.5, 0.5, 1], initialYaw: Math.PI / 4, viewWidth: 23, viewHeight: 18});
}

export const levelFive:readonly StageDefinition[] = [sluice(), dock(), dome()];
