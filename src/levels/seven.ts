import type {StageDefinition} from "../stage";
import {room} from "./room";

// 7단계의 여섯 구역은 5·6단계의 맞물린 회랑 격자에 수평 운반 발판, 승강 발판, 사다리를 더한다.
// 운반 발판은 격자 줄 사이가 아니라 바깥에 둔다. 줄 사이에 두면 한 자리에서 장치를 모두 맞추고 한 번에 건너는 지름길이 생기기 때문이다.
// 달 수로: 세로 2x2 격자 동쪽의 수로를 타고 들어가, 뒤 왼쪽 시점의 착시로 서쪽 위층 회랑에 오른다.
function moonCanal():StageDefinition{
  const {path, wheel, slider, ladder, seam, stage} = room();
  path("near", ["start", 4, 1, 9], ["pier", 5, 0, 9]);
  path("far", ["door-landing", -4, 1, -4], ["door", -5, 1, -4], ["west-gallery", -4, 1, -3], ["west-landing", -4, 1, -2]);
  wheel('a', [0, 0, 0], ["north", "west", "south"], 3);
  wheel('b', [3, 0, 0], ["north", "west"], 3);
  wheel('c', [0, 0, 3], ["east", "west"], 2);
  wheel('d', [3, 0, 3], ["north", "south"], 1);
  slider("canal", [5, 0, 8], "north", [0, 2, 5, 8], 3);
  ladder("start", "pier");
  seam("a-west", "west-landing", "west", {a: 0});
  return stage("start", "door", {focus: [1, 0.5, 2.5], initialYaw: Math.PI / 4, viewWidth: 24, viewHeight: 20});
}

// 그림자 나루: 남쪽 나루로 아래 줄 회랑에 오르고, 서쪽과 동쪽 위층 회랑의 착시를 오간다.
function shadowFerry():StageDefinition{
  const {path, wheel, slider, ladder, seam, stage} = room();
  path("near", ["start", -3, 1, 5], ["pier", -2, 0, 5]);
  path("far", ["door-landing", 10, 1, -3], ["door", 10, 1, -4], ["east-gallery", 10, 1, -2], ["west-gallery", -4, 1, 1], ["west-landing", -4, 1, 2]);
  wheel('a', [0, 0, 0], ["east", "west"], 2);
  wheel('b', [3, 0, 0], ["north", "south"], 0);
  wheel('c', [6, 0, 0], ["east", "west"], 1);
  wheel('d', [0, 0, 3], ["east", "south"], 2);
  wheel('e', [3, 0, 3], ["north", "south"], 2);
  slider("ferry", [-1, 0, 5], "east", [0, 1, 4, 7], 2);
  ladder("start", "pier");
  seam("a-east", "west-landing", "west", {a: 2});
  seam("c-east", "east-gallery", "east", {c: 0});
  seam("d-east", "west-gallery", "west", {d: 2});
  return stage("start", "door", {focus: [4, 0.5, 1], initialYaw: Math.PI / 4, viewWidth: 25, viewHeight: 19});
}

// 쌍둥이 승강탑: 아래층 회랑 줄과 2층 회랑 줄을 양 끝 승강 발판이 잇고, 아래층에서 2층으로 회랑끼리 착시가 이어진다.
function twinLifts():StageDefinition{
  const {path, wheel, slider, ladder, seam, stage} = room();
  path("near", ["start", 2, 1, 2], ["pier", 3, 0, 2]);
  path("far", ["door-landing", 8, 2, -4], ["door", 8, 2, -5]);
  wheel('a', [0, 0, 0], ["west", "south"], 3);
  wheel('b', [3, 0, 0], ["north", "south"], 3);
  wheel('c', [6, 0, 0], ["east", "south"], 3);
  wheel('d', [0, 2, -4], ["north", "west"], 3);
  wheel('f', [3, 2, -4], ["north", "west", "south"], 0);
  wheel('e', [6, 2, -4], ["east", "west"], 0);
  slider("west-lift", [0, 0, -2], "up", [0, 1, 2], 2);
  slider("east-lift", [6, 0, -2], "up", [0, 1, 2], 0);
  ladder("start", "pier");
  seam("b-north", "e-east", "west", {b: 2, e: 3});
  return stage("start", "door", {focus: [3, 1.2, -2.5], initialYaw: Math.PI / 4, viewWidth: 23, viewHeight: 20});
}

// 떨어지는 별: 2층 출발 단에서 승강 발판으로 내려와 격자를 지나고, 왼쪽 시점의 착시로 서쪽 위층 회랑의 문에 닿는다.
function fallingStar():StageDefinition{
  const {path, wheel, slider, seam, stage} = room();
  path("far", ["start", 9, 2, 4], ["start-walk", 9, 2, 3]);
  path("far", ["door-landing", -4, 1, -1], ["door", -5, 1, -1], ["west0", -4, 1, 0], ["west1", -4, 1, 1], ["west2", -4, 1, 2], ["west3", -4, 1, 3], ["west4", -4, 1, 4], ["west5", -4, 1, 5], ["west6", -4, 1, 6]);
  wheel('a', [0, 0, 0], ["east", "south"], 2);
  wheel('b', [3, 0, 0], ["north", "south"], 3);
  wheel('c', [6, 0, 0], ["east", "west"], 0);
  wheel('d', [0, 0, 3], ["east", "north"], 2);
  wheel('e', [3, 0, 3], ["north", "west"], 2);
  wheel('f', [6, 0, 3], ["east", "south"], 2);
  slider("lift", [8, 0, 3], "up", [0, 1, 2], 0);
  seam("d-north", "west5", "west", {d: 1});
  return stage("start", "door", {focus: [2.5, 0.8, 0.5], initialYaw: Math.PI / 4, viewWidth: 25, viewHeight: 19});
}

// 궤도 부두: 아래층 격자 앞을 지나는 나루가 승강 발판으로 이어지고, 2층 회랑 둘을 지나 문에 닿는다.
function orbitDock():StageDefinition{
  const {path, wheel, slider, ladder, stage} = room();
  path("near", ["start", -3, 1, 0], ["pier", -2, 0, 0]);
  path("far", ["door-landing", 8, 2, -2], ["door", 8, 2, -3], ["rim", 6, 2, 3]);
  wheel('a', [0, 0, 0], ["east", "south"], 0);
  wheel('b', [3, 0, 0], ["east", "north"], 0);
  wheel('c', [0, 0, 3], ["east", "north"], 2);
  wheel('d', [3, 0, 3], ["east", "west"], 2);
  wheel('e', [8, 2, 0], ["north", "south"], 1);
  wheel('f', [8, 2, 3], ["west", "south"], 1);
  slider("ferry", [0, 0, 5], "east", [0, 3, 6, 7], 1);
  slider("lift", [8, 0, 5], "up", [0, 1, 2], 1);
  ladder("start", "pier");
  return stage("start", "door", {focus: [3.5, 0.8, 1.5], initialYaw: Math.PI / 4, viewWidth: 24, viewHeight: 19});
}

// 일식의 문: 나루로 아래층 격자에 오르고, 회랑끼리 잇는 착시로 2층 회랑에 닿은 뒤 3층 관문에는 다시 착시로만 오른다.
function eclipseGate():StageDefinition{
  const {path, wheel, slider, ladder, seam, stage} = room();
  path("near", ["start", -3, 1, 5], ["pier", -2, 0, 5]);
  path("far", ["door-landing", 4, 3, -2], ["door", 3, 3, -2], ["crown-gallery", 5, 3, -2], ["crown-landing", 6, 3, -2], ["ridge-gallery", 11, 3, 5], ["ridge-landing", 11, 3, 6]);
  wheel('a', [0, 0, 0], ["east", "north"], 0);
  wheel('b', [3, 0, 0], ["north", "south"], 2);
  wheel('d', [0, 0, 3], ["east", "north"], 1);
  wheel('e', [3, 0, 3], ["north", "south"], 0);
  wheel('g', [8, 2, 5], ["east", "west"], 0);
  wheel('h', [8, 2, 2], ["east", "west", "south"], 2);
  slider("ferry", [-1, 0, 5], "east", [0, 1, 4, 6], 3);
  ladder("start", "pier");
  seam("b-south", "h-west", "north", {b: 1, h: 1});
  seam("g-west", "ridge-landing", "east", {g: 3});
  seam("h-west", "ridge-gallery", "south", {h: 2});
  seam("h-south", "crown-landing", "north", {h: 2});
  return stage("start", "door", {focus: [3.5, 1.2, 1], initialYaw: Math.PI / 4, viewWidth: 25, viewHeight: 20});
}

export const levelSeven:readonly StageDefinition[] = [moonCanal(), shadowFerry(), twinLifts(), fallingStar(), orbitDock(), eclipseGate()];
