import type {StageDefinition} from "../stage";
import {room} from "./room";

// 2단계는 회랑을 처음 배우는 맵이다. 글 없이 맵 구성만으로 다음을 차례로 겪는다.
// 1. 회랑 A를 돌려 끊긴 길을 잇는다.
// 2. ㄱ자 팔로는 출발 길과 서쪽 길을 동시에 이을 수 없어, 쉼터 발판에 내려선 뒤 다시 돌려야 한다(회랑 위에서는 돌릴 수 없다).
// 3. 누름판을 밟으면 숨어 있던 운반 발판이 솟아오른다.
// 4. 외딴 청록 발판은 건너편 누름판을 밟으면 회랑 R로 솟아오른다.
// 5. R을 돌리고 시점을 왼쪽으로 돌려야 R의 남쪽 팔이 위층 길과 이어져 보인다.
function rotatingGarden():StageDefinition{
  const {path, wheel, slider, seam, plate, stage} = room();
  path("near", ["start", 5, 0, 1], ["garden-walk", 4, 0, 1], ["garden-edge", 3, 0, 1]);
  path("near", ["pivot-pad", 1, 0, -1]);
  path("near", ["west-walk", -1, 0, 1], ["ferry-plate", -2, 0, 1]);
  path("far", ["ferry-landing", -2, 0, -4], ["circle-plate", -3, 0, -4]);
  path("far", ["sky-arrival", -7, 1, 0], ["sky-walk", -8, 1, 0], ["door-landing", -9, 1, 0], ["door", -9, 1, -1]);
  wheel('A', [1, 0, 1], ["east", "north"], 2);
  wheel('R', [-5, 0, -4], ["east", "south"], 2);
  slider("ferry", [-2, 0, 0], "north", [0, 3], 0, "far");
  plate("ferry-plate", "ferry");
  plate("circle-plate", 'R');
  // R이 들어올 수 없는 방향(3)에서도 같은 자리에 팔이 오므로, 보이는 대로 이어지게 함께 정의한다.
  seam("R-south", "sky-arrival", "south", {R: 0});
  seam("R-east", "sky-arrival", "south", {R: 3});
  return stage("start", "door", {focus: [-2, 0.3, -1.5], initialYaw: Math.PI / 4, viewWidth: 19.5, viewHeight: 13});
}

export const levelTwo:StageDefinition = rotatingGarden();
