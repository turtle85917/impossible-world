import type {StageDefinition} from "../stage";
import {room} from "./room";

// 5단계 침수된 관측소: 구역마다 테마와 모양이 다르고, 회랑에 운반 발판, 사다리, 누름판을 섞는다.
// 세 구역은 누름판의 세 가지 쓰임을 하나씩 보여 준다. 5-1은 운반 발판이(안1), 5-2는 문이 있는 부두 전체가(안3), 5-3은 회랑의 팔이(안2) 솟아오른다.
// 모든 구역은 회랑·발판·누름판·착시를 하나라도 빼면 풀 수 없고, 되돌릴 수 없는 막다른 상태가 없다.

// 5-1 수문 저수지: 저수지 바닥의 회랑 다섯 개와 위층 둑길. 둑에서 물이 쏟아지는 앞쪽 단의 누름판을 밟으면
// 동쪽 수로에서 수문 판(운반 발판)이 떠올라, 떨어진 북쪽 회랑 e로 건너갈 수 있다.
function sluiceReservoir():StageDefinition{
  const {path, wheel, slider, seam, plate, fall, stage} = room();
  path("near", ["start", -2, 0, 3]);
  path("far", ["door-landing", -3, 1, -5], ["door", -4, 1, -5], ["dam-west", -2, 1, -5], ["dam-east", -1, 1, -5]);
  path("far", ["plate", -3, 1, 1]);
  wheel('a', [0, 0, 0], ["east", "north", "south"], 1);
  wheel('b', [3, 0, 0], ["east", "south"], 0);
  wheel('c', [0, 0, 3], ["east", "west"], 3);
  wheel('d', [3, 0, 3], ["east", "north"], 2);
  wheel('e', [3, 0, -3], ["east", "west"], 1);
  slider("sluice", [5, 0, 3], "north", [0, 3, 6], 0);
  plate("plate", "sluice");
  seam("a-south", "plate", "west", {a: 2});
  seam("e-west", "dam-east", "west", {e: 0});
  fall("dam-west", "south");
  fall("dam-east", "south");
  return stage("start", "door", {focus: [1, 0.4, -0.5], initialYaw: Math.PI / 4, viewWidth: 22, viewHeight: 17}, "reservoir");
}

// 5-2 잠긴 부두: 물 위 두 줄 잔교를 회랑과 나룻배가 잇는다. 처음에는 문이 보이지 않고,
// 북쪽 잔교 끝의 누름판을 밟으면 물에 잠겨 있던 동쪽 부두와 문이 통째로 떠오른다(안3).
// 위층 다락 발판 둘은 두 시점의 착시를 이어 북쪽 잔교 회랑 사이를 건너는 징검다리다.
function sunkenDock():StageDefinition{
  const {path, wheel, slider, ladder, seam, plate, ornament, stage} = room();
  path("near", ["start", -6, 1, 0], ["pier", -5, 0, 0], ["s1", -1, 0, 0]);
  path("near", ["plate", -5, 0, -5], ["n1", -1, 0, -5], ["n2", 3, 0, -5], ["n3", 7, 0, -5]);
  path("near", ["sunk1", 8, 0, -5], ["sunk2", 9, 0, -5], ["door-landing", 9, 0, -6], ["door", 9, 0, -7]);
  path("far", ["loft-west", -2, 1, -8], ["loft-east", 2, 1, -8]);
  wheel('a', [-3, 0, 0], ["north", "west", "south"], 2);
  wheel('d', [-3, 0, -5], ["north", "west"], 2);
  wheel('e', [1, 0, -5], ["north", "west"], 1);
  wheel('f', [5, 0, -5], ["east", "north", "south"], 3);
  slider("ferry", [-1, 0, -1], "north", [0, 3], 1);
  ladder("start", "pier");
  plate("plate", "sunk1", "sunk2", "door-landing", "door");
  seam("d-north", "loft-west", "north", {d: 1});
  seam("e-north", "loft-west", "west", {e: 0});
  seam("e-north", "loft-east", "north", {e: 1});
  seam("f-east", "loft-east", "north", {f: 2});
  for(const tile of ["pier", "s1", "n1", "n2", "n3"]) ornament("post", tile);
  return stage("start", "door", {focus: [1.5, 0.3, -3], initialYaw: Math.PI / 4, viewWidth: 24, viewHeight: 18}, "dock");
}

// 5-3 관측 돔: 돔 위층 가운데에 외딴 청록 발판이 있고, 아래층 앞마당의 누름판을 밟으면 그 발판에서 망원경 받침 회랑 T의 팔이 솟아오른다(안2).
// 아래층 회랑 다섯 개를 돌려 두 시점의 착시로 위층 남쪽 날개에 오르고, T를 지나 북쪽 날개 끝의 착시로 꼭대기 문에 닿는다.
function domeObservatory():StageDefinition{
  const {path, wheel, seam, plate, ornament, stage} = room();
  path("near", ["start", 6, 0, 5], ["plate", -1, 0, 5], ["west-pad", -5, 0, 5]);
  path("far", ["wing-n", 0, 1, -2], ["wing-n2", 0, 1, -3], ["wing-e", 2, 1, 0], ["wing-e2", 3, 1, 0], ["wing-s", 0, 1, 2]);
  path("far", ["wing-w", -2, 1, 0], ["wing-w2", -3, 1, 0]);
  // 문을 진입 발판의 서쪽에 두면 뒤 왼쪽 시점에서 착시 이음매를 가리므로 북쪽에 둔다.
  path("far", ["door-landing", -2, 2, -6], ["door", -2, 2, -7]);
  wheel('T', [0, 1, 0], ["north", "west"], 1);
  wheel('a', [1, 0, 5], ["west", "south"], 0);
  wheel('b', [4, 0, 5], ["east", "north"], 2);
  wheel('c', [4, 0, 2], ["west", "south"], 3);
  wheel('d', [-3, 0, 5], ["east", "north"], 0);
  wheel('e', [-3, 0, 2], ["east", "north"], 0);
  plate("plate", 'T');
  seam("wing-n2", "door-landing", "north");
  seam("a-west", "wing-s", "north", {a: 2});
  seam("d-east", "wing-s", "east", {d: 1});
  ornament("telescope", "west-pad");
  return stage("start", "door", {focus: [0.5, 0.8, 0], initialYaw: Math.PI / 4, viewWidth: 23.5, viewHeight: 18}, "dome");
}

export const levelFive:readonly StageDefinition[] = [sluiceReservoir(), sunkenDock(), domeObservatory()];
