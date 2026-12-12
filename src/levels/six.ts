import type {StageDefinition} from "../stage";
import {room} from "./room";

// 6단계는 회랑 일곱 개짜리 격자다. 5단계보다 착시가 많고 시점이 셋 이상으로 갈리며, 마지막 구역은 회랑끼리 잇는 착시로 두 층을 오간다.
// 출발 단은 카메라 쪽을 향한 사다리로 내려온다.

// 별의 톱니: 네 개와 세 개로 엇갈린 격자. 뒤쪽 위층 두 칸과 동쪽 위층 회랑을 서로 다른 시점으로 잇는다.
function orrery():StageDefinition{
  const {path, wheel, ladder, seam, stage} = room();
  path("near", ["start", -2, 1, 2], ["pier", -2, 0, 3]);
  path("far", ["north-gallery", 4, 1, -4], ["north-landing", 5, 1, -4]);
  path("far", ["east-gallery", 13, 1, -2], ["door-landing", 13, 1, -3], ["door", 13, 1, -4]);
  wheel('a', [0, 0, 0], ["east", "west"], 0);
  wheel('b', [3, 0, 0], ["east", "west"], 2);
  wheel('c', [6, 0, 0], ["north", "west"], 1);
  wheel('d', [9, 0, 0], ["east", "west"], 1);
  wheel('e', [0, 0, 3], ["east", "north"], 2);
  wheel('f', [3, 0, 3], ["east", "west", "south"], 0);
  wheel('g', [6, 0, 3], ["east", "west"], 2);
  ladder("start", "pier");
  seam("b-east", "north-landing", "north", {b: 1});
  seam("c-north", "north-gallery", "north", {c: 0});
  seam("d-east", "east-gallery", "east", {d: 0});
  return stage("start", "door", {focus: [5.5, 0.5, 0], initialYaw: Math.PI / 4, viewWidth: 26, viewHeight: 18});
}

// 심연의 고리: 동쪽 위층 회랑의 두 칸이 한 회랑의 두 방향과 각각 맞물리고, 문은 2층 높이의 뒤쪽 단에 있다.
function abyss():StageDefinition{
  const {path, wheel, ladder, seam, stage} = room();
  path("near", ["start", -2, 1, -1], ["pier", -2, 0, 0]);
  path("far", ["door-landing", 2, 2, -6], ["door", 2, 2, -7]);
  path("far", ["east-ledge", 10, 1, 0], ["east-gallery", 10, 1, 2]);
  wheel('a', [0, 0, 0], ["north", "west"], 2);
  wheel('b', [3, 0, 0], ["north", "west"], 2);
  wheel('c', [6, 0, 0], ["west", "south"], 1);
  wheel('d', [0, 0, 3], ["north", "south"], 1);
  wheel('e', [3, 0, 3], ["east", "west"], 0);
  wheel('f', [6, 0, 3], ["east", "north"], 1);
  wheel('g', [9, 0, 3], ["north", "south"], 2);
  ladder("start", "pier");
  seam("c-west", "east-gallery", "east", {c: 2});
  seam("c-south", "door-landing", "north", {c: 2});
  seam("g-north", "east-ledge", "west", {g: 0});
  seam("g-north", "east-ledge", "north", {g: 1});
  seam("g-south", "east-gallery", "west", {g: 0});
  return stage("start", "door", {focus: [4, 0.8, -1], initialYaw: Math.PI / 4, viewWidth: 24, viewHeight: 19});
}

// 이중 궤도: 아래층 2x2 격자와 한 층 위의 회랑 셋이 회랑끼리의 착시로만 이어지고, 2층 꼭대기 회랑에서 문으로 간다.
function orbits():StageDefinition{
  const {path, wheel, ladder, seam, stage} = room();
  path("near", ["start", -3, 1, 3], ["pier", -2, 0, 3]);
  path("far", ["door-landing", -4, 2, -8], ["door", -5, 2, -8], ["crown-west", -3, 2, -8]);
  path("far", ["crown-middle", 0, 2, -8], ["crown-east", 1, 2, -8]);
  wheel('a', [0, 0, 0], ["north", "west", "south"], 3);
  wheel('b', [3, 0, 0], ["west", "south"], 1);
  wheel('c', [0, 0, 3], ["east", "west"], 3);
  wheel('d', [3, 0, 3], ["west", "south"], 0);
  wheel('e', [-1, 1, -4], ["north", "west", "south"], 2);
  wheel('f', [2, 1, -4], ["north", "west"], 1);
  wheel('g', [5, 1, -4], ["east", "north"], 3);
  ladder("start", "pier");
  seam("a-north", "e-north", "north", {a: 0, e: 1});
  seam("b-west", "f-north", "north", {b: 2, f: 2});
  seam("b-south", "f-west", "north", {b: 2, f: 0});
  seam("e-north", "crown-west", "north", {e: 0});
  seam("e-north", "crown-east", "north", {e: 0});
  seam("f-west", "crown-middle", "north", {f: 3});
  return stage("start", "door", {focus: [0.5, 0.8, -2.5], initialYaw: Math.PI / 4, viewWidth: 24, viewHeight: 19});
}

export const levelSix:readonly StageDefinition[] = [orrery(), abyss(), orbits()];
