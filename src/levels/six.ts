import type {StageDefinition} from "../stage";
import {room} from "./room";

// 6단계 심연의 천문대: 회랑과 착시만 쓰는 심화 단계다. 구역마다 모양과 테마가 다르다.
// 6-1은 가운데를 두른 말굽, 6-2는 우물을 따라 내려가는 나선, 6-3은 두 층 고리다. 모든 회랑과 착시가 필수이고 막다른 상태가 없다.

// 6-1 태엽 천구의: 가운데 빈 칸을 회랑 다섯 개가 말굽 모양으로 두른다. 뒤쪽 1층 테두리 서쪽 끝과
// 동쪽 1층 단을 서로 다른 시점의 착시로 오가며, 말굽 끝 회랑 c에서 동쪽 단을 거쳐 문으로 오른다.
function clockworkOrrery():StageDefinition{
  const {path, wheel, seam, stage} = room();
  path("near", ["start", -2, 0, 3]);
  path("far", ["rim-west", -1, 1, -3], ["rim-east", 0, 1, -3]);
  path("far", ["east-step", 9, 1, -1], ["east-walk", 9, 1, -2], ["door-landing", 9, 1, -3], ["door", 9, 1, -4]);
  wheel('a', [0, 0, 0], ["north", "west"], 3);
  wheel('b', [3, 0, 0], ["east", "north"], 3);
  wheel('c', [6, 0, 0], ["north", "west"], 2);
  wheel('d', [6, 0, 3], ["east", "south"], 3);
  wheel('h', [0, 0, 3], ["east", "south"], 3);
  seam("a-north", "rim-west", "north", {a: 3});
  seam("b-north", "rim-east", "west", {b: 0});
  seam("c-north", "east-step", "east", {c: 2});
  return stage("start", "door", {focus: [3.5, 0.4, 0.5], initialYaw: Math.PI / 4, viewWidth: 22, viewHeight: 17}, "orrery");
}

// 6-2 심연의 우물: 우물 가장자리를 따라 2층 출발 단에서 바닥의 문까지 나선으로 내려간다. 층마다 회랑 두 개가 맞물리고,
// 층과 층 사이는 회랑끼리 잇는 착시로만 내려갈 수 있어, 위아래 회랑 방향을 함께 맞춰야 한다. 벽에 붙은 작은 단은 쉼터다.
function abyssWell():StageDefinition{
  const {path, wheel, seam, ornament, stage} = room();
  path("far", ["start", -2, 2, 0]);
  path("far", ["ledge-west", 0, 2, -2], ["ledge-mid-west", 1, 2, -2], ["ledge-mid-east", 2, 2, -2], ["ledge-east", 3, 2, -2]);
  path("near", ["floor-west", 0, 0, 9]);
  path("near", ["floor-east", 3, 0, 9]);
  path("near", ["door-landing", -2, 0, 7], ["door", -3, 0, 7]);
  wheel('a', [0, 2, 0], ["east", "north"], 2);
  wheel('b', [3, 2, 0], ["north", "west", "south"], 3);
  wheel('c', [6, 1, 2], ["east", "north"], 3);
  wheel('d', [6, 1, 5], ["east", "west"], 2);
  wheel('e', [3, 0, 7], ["east", "south"], 1);
  wheel('f', [0, 0, 7], ["west", "south"], 2);
  seam("c-north", "b-west", "west", {c: 2, b: 1});
  seam("e-south", "d-west", "east", {e: 0, d: 1});
  ornament("pit", [3, 0, 4]);
  return stage("start", "door", {focus: [2.5, 1, 3.5], initialYaw: Math.PI / 4, viewWidth: 22, viewHeight: 19}, "well");
}

// 이중 궤도: 아래층 2x2 격자와 한 층 위의 회랑 셋이 회랑끼리의 착시로만 이어지고, 위층 회랑 e에서 착시로 2층 꼭대기 단과 문에 오른다.
function orbits():StageDefinition{
  const {path, wheel, seam, stage} = room();
  path("near", ["pier", -3, 0, 3], ["start", -2, 0, 3]);
  path("far", ["door", -6, 2, -8], ["door-landing", -5, 2, -8], ["crown-walk", -4, 2, -8], ["crown", -3, 2, -8]);
  wheel('a', [0, 0, 0], ["east", "west"], 0);
  wheel('b', [3, 0, 0], ["north", "west", "south"], 2);
  wheel('c', [0, 0, 3], ["east", "north"], 2);
  wheel('d', [3, 0, 3], ["north", "west"], 1);
  wheel('e', [-1, 1, -4], ["north", "west", "south"], 3);
  wheel('f', [2, 1, -4], ["east", "north", "west"], 0);
  wheel('g', [5, 1, -4], ["east", "south"], 0);
  seam("b-north", "f-east", "north", {b: 3, f: 3});
  seam("e-south", "crown", "north", {e: 2});
  return stage("start", "door", {focus: [0.5, 0.8, -2.5], initialYaw: Math.PI / 4, viewWidth: 24, viewHeight: 19}, "orbit");
}

export const levelSix:readonly StageDefinition[] = [clockworkOrrery(), abyssWell(), orbits()];
