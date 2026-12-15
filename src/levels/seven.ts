import type {StageDefinition} from "../stage";
import {room} from "./room";

// 7단계 일식의 탑: 여섯 구역이 저마다 다른 테마와 중심 기믹을 갖는다. 그림자 다리·쌍둥이 승강탑·달 정원은 회랑을 하나만 쓰고
// 운반·승강 발판과 착시가 중심이며, 떨어지는 별은 회랑 셋, 시계 기관실과 일식의 문은 회랑 다섯이 중심이다.
// 구역은 처음부터 보이는 구간과 누름판으로 솟는 큰 땅 둘로 나뉜다. 누름판은 구역마다 셋(땅 누름판 둘과 장치 하나만 드러내는 장치 누름판 하나)이고,
// 마지막 구역만 장치 누름판이 둘이다. 땅은 대개 누름판 가까이 솟아 앞으로 나아가고, 일부 구역에서만 지나온 곳으로 한 번 되돌아간다.
// 누름판만 밟고 되돌아 나오는 막다른 땅 조각은 두지 않는다. 땅 조각마다 장치가 실려 있거나 다른 곳으로 이어지는 통로다.
// 착시는 깨끗한 착시 규칙(위 칸은 이음매의 카메라 쪽, 시선 칸과 뒤쪽 이웃은 비움, 이음매 변은 같은 높이의 이웃 발판과 맞붙지 않음)을 따르고,
// 문 칸에는 착시가 닿지 않는다. 모든 회랑·발판·누름판이 필수이고, 막다른 상태가 없다.

// 7-1 그림자 다리(회랑 하나): 서쪽 부두에서 착시로 아치 회랑의 서쪽 부두에 건넌다. 아치 회랑을 돌려 북쪽 종 누름판을 밟으면 남쪽 강에 도개 승강대가 솟고,
// 서쪽 부두로 돌아와 회랑을 다시 돌려 남쪽 부두로 건너 승강대를 타고 갑판 누름판에 오르면 동쪽 둑(땅, 도개 발판과 강 승강 발판)이 솟는다.
// 도개 발판과 강 승강 발판을 함께 맞춘 착시로 갈아타고, 승강 발판에서 착시로 동쪽 섬 누름판에 건너면 망루(땅, 하늘 다리 발판)와 문이 솟는다.
// 망루 끝에서 착시로 하늘 다리 발판에 올라 발판을 밀어 문 층계참에 닿는다.
function shadowBridge():StageDefinition{
  const {path, wheel, slider, ladder, seam, plate, stage} = room();
  path("near", ["start", -3, 1, 2], ["pier", -2, 0, 2], ["quay", -1, 0, 2], ["quay-end", 0, 0, 2], ["west-pier", 3, 1, 0], ["south-pier", 5, 1, 2], ["plate-a", 5, 2, 4], ["bank-1", 6, 2, 4], ["bank-2", 7, 2, 4], ["bank-3", 8, 2, 4], ["bank-4", 9, 2, 4]);
  path("far", ["bell-plate", 5, 1, -2], ["plate-b", 15, 2, 1], ["watch-1", 15, 2, 0], ["watch-2", 15, 2, -1], ["watch-3", 15, 2, -2], ["watch-4", 15, 2, -3], ["watch-5", 14, 2, -3], ["door-landing", 7, 3, -6], ["door", 7, 3, -7]);
  wheel("arch", [5, 1, 0], ["west", "south"], 0);
  slider("bascule", [5, 1, 3], "up", [0, 1], 1);
  slider("draw", [10, 2, 4], "north", [0, 2, 4], 2);
  slider("hoist", [12, 0, -1], "up", [0, 1, 2, 3], 2);
  slider("span", [12, 3, -6], "west", [0, 2, 4], 2);
  ladder("start", "pier");
  plate("plate-a", "bank-1", "bank-2", "bank-3", "bank-4", "plate-b", "draw", "hoist");
  plate("plate-b", "watch-1", "watch-2", "watch-3", "watch-4", "watch-5", "door-landing", "door", "span");
  plate("bell-plate", "bascule");
  seam("quay-end", "west-pier", "east", {});
  seam("hoist", "plate-b", "east", {hoist: 1});
  seam("plate-b", "hoist", "west", {hoist: 3});
  seam("watch-5", "span", "north", {span: 0});
  seam("hoist", "draw", "south", {hoist: 1, draw: 1});
  seam("draw", "hoist", "north", {draw: 1, hoist: 3});
  return stage("start", "door", {focus: [6, 1.5, -1], initialYaw: Math.PI / 4, viewWidth: 30, viewHeight: 25}, "bridge");
}

// 7-2 쌍둥이 승강탑(회랑 하나): 서쪽 탑 승강 발판을 1층에 세운 착시로 안쪽 난간에 건너고, 안쪽 승강 발판을 올린 착시로 서쪽 탑 꼭대기 누름판에 오르면
// 동쪽 탑 꼭대기와 탑 아래 마당(땅, 동쪽 승강 발판)이 솟는다. 꼭대기 길의 착시로 동쪽 탑에 건너 승강 발판으로 마당에 내려가 곤돌라 누름판을 밟으면
// 곤돌라가 솟는다. 곤돌라를 서쪽 끝으로 몰아 착시로 남쪽 누름판에 건너면 남동쪽 하늘 정원(땅, 정원 회랑)과 문이 솟는다.
// 정원 회랑은 팔이 ㄱ자이고 들어가는 서쪽 디딤칸(사다리)과 나가는 동쪽 디딤칸(문 층계참)이 반대편이라, 남쪽 디딤칸에 내려 다시 돌려야 건넌다.
// 정원은 땅이 솟은 뒤 누름판 위의 여행자를 가리지 않도록 누름판의 남동쪽에 둔다.
function twinTowers():StageDefinition{
  const {path, wheel, slider, ladder, seam, plate, stage} = room();
  path("near", ["start", -2, 1, 0], ["pier", -2, 0, 1], ["court-1", 8, 1, -4], ["court-2", 8, 1, -3], ["court-3", 8, 1, -2], ["court-4", 9, 1, -2], ["gondola-plate", 9, 1, -1], ["plate-b", 1, 2, 3], ["garden-0", 1, 2, 4], ["garden-0b", 1, 2, 5], ["garden-1", 1, 2, 6], ["garden-w", 1, 3, 7], ["garden-s", 3, 3, 9], ["door-landing", 5, 3, 7], ["door", 5, 3, 6]);
  path("far", ["ledge", 2, 2, -1], ["ledge-2", 3, 2, -1], ["plate-a", 2, 4, -4], ["top-2", 2, 4, -5], ["top-3", 2, 4, -6], ["east-top", 5, 3, -4], ["east-top-2", 6, 3, -4]);
  wheel("wheel", [3, 3, 7], ["east", "north"], 3);
  slider("west-lift", [-1, 0, 1], "up", [0, 1, 2, 3], 2);
  slider("inner-lift", [4, 2, -1], "up", [0, 1], 1);
  slider("east-lift", [7, 1, -4], "up", [0, 1, 2], 1);
  slider("gondola", [3, 1, 0], "east", [0, 2, 4, 6], 1);
  ladder("start", "pier");
  ladder("garden-w", "garden-1");
  plate("plate-a", "top-2", "top-3", "east-top", "east-top-2", "court-1", "court-2", "court-3", "court-4", "gondola-plate", "plate-b", "east-lift");
  plate("plate-b", "garden-0", "garden-0b", "garden-1", "garden-w", "garden-s", "door-landing", "door", "wheel-hub");
  plate("gondola-plate", "gondola");
  seam("west-lift", "ledge", "east", {"west-lift": 1});
  seam("ledge", "west-lift", "west", {"west-lift": 3});
  seam("east-top", "top-3", "west", {});
  seam("inner-lift", "plate-a", "north", {"inner-lift": 1});
  seam("gondola", "plate-b", "south", {gondola: 0});
  return stage("start", "door", {focus: [3, 2, 1], initialYaw: Math.PI / 4, viewWidth: 28, viewHeight: 26}, "towers");
}

// 7-3 떨어지는 별(회랑 셋): 3층 별자리 단에서 별 승강 발판으로 내려와 맞물린 별자리 회랑 a·b를 건넌다. 두 회랑은 팔이 ㄱ자이고
// 들어가는 디딤칸(a 북쪽)과 나가는 디딤칸(b 남쪽)이 서로 반대편이라, 옆 디딤칸에 내려 회랑을 다시 돌리고 올라타야 건넌다.
// b 남쪽 누름판을 밟으면 착시 너머에 별똥 섬(땅, 나루)이 솟는다. 섬의 별 누름판은 회랑 c를 솟게 하고, 나루를 타고 c의 동쪽으로 돌아가
// c를 건너 누름판을 밟으면 사다리 위 하늘길(땅, 하늘 승강 발판)과 문이 솟는다. 하늘 승강 발판을 올려 착시로 문 쪽 하늘 길에 닿는다.
function fallingStar():StageDefinition{
  const {path, wheel, slider, ladder, seam, plate, ornament, stage} = room();
  path("near", ["reef-east", 6, 0, 2], ["plate-a", 4, 0, 4], ["isle-entry", 1, 1, 6], ["isle-1", 0, 1, 6], ["isle-3", -2, 1, 6], ["isle-4", -3, 1, 6], ["star-plate", -3, 1, 5]);
  path("far", ["start", 8, 3, -3], ["pier", 7, 2, -3], ["ledge", 6, 2, -3], ["north-step", 4, 0, -3], ["east-step", 6, 0, -1], ["plate-b", -3, 1, 1], ["sky-1", -3, 2, 0], ["sky-2", -2, 2, 0], ["sky-3", -1, 2, 0], ["sky-gate", 2, 4, -3], ["sky-gate-2", 2, 4, -4], ["door-landing", 2, 4, -5], ["door", 2, 4, -6]);
  wheel('a', [4, 0, -1], ["east", "north"], 1);
  wheel('b', [4, 0, 2], ["east", "north"], 1);
  wheel('c', [-3, 1, 3], ["west", "south"], 3);
  slider("star-lift", [5, 0, -3], "up", [0, 1, 2], 0);
  slider("ferry", [-1, 1, 6], "north", [0, 3], 1);
  slider("sky-lift", [0, 2, 0], "up", [0, 1], 1);
  ladder("start", "pier");
  ladder("sky-1", "plate-b");
  plate("plate-a", "isle-entry", "isle-1", "isle-3", "isle-4", "star-plate", "plate-b", "ferry");
  plate("plate-b", "sky-1", "sky-2", "sky-3", "sky-gate", "sky-gate-2", "door-landing", "door", "sky-lift");
  plate("star-plate", "c-hub");
  seam("plate-a", "isle-entry", "west", {});
  seam("sky-lift", "sky-gate", "north", {"sky-lift": 1});
  for(const tile of ["ledge", "isle-4"]) ornament("crystal", tile);
  return stage("start", "door", {focus: [1.5, 1.5, 0], initialYaw: Math.PI / 4, viewWidth: 28, viewHeight: 25}, "star");
}

// 7-4 달 정원(회랑 하나): 연못 뗏목과 달 문 회랑, 연꽃 승강 발판(연꽃 누름판으로 솟음)을 착시로 갈아타 동쪽 둑 누름판에 오르면
// 윗정원 테라스와 3층 정자(땅, 등롱 발판)가 솟는다. 테라스에서 착시로 정자에 오르고 등롱 발판으로 건너 정자 서쪽 누름판을 밟으면
// 서쪽 문 섬(땅, 구름 발판)이 솟는다. 구름 발판을 남쪽 끝으로 보내 착시로 문 섬에 내려간다.
function moonGarden():StageDefinition{
  const {path, wheel, slider, ladder, seam, plate, ornament, stage} = room();
  path("near", ["start", -3, 1, 5], ["pier", -2, 0, 5], ["west-dock", -1, 0, 5], ["door-landing", -6, 2, 1], ["door", -7, 2, 1], ["lotus-east", 8, 1, 2], ["moon-south", 3, 1, 3]);
  path("far", ["moon-step", 1, 1, 1], ["lotus-plate", 3, 1, -1], ["bank-south", 7, 2, 1], ["bank-north", 7, 2, 0], ["plate-a", 7, 2, -1], ["entry", 7, 2, -2], ["terrace-1", 7, 2, -3], ["terrace-2", 6, 2, -3], ["pavilion-1", 4, 3, -6], ["pavilion-2", 3, 3, -6], ["pavilion-3", -1, 3, -6], ["pavilion-4", -1, 3, -5], ["plate-b", -1, 3, -4], ["west-path", -2, 3, -4], ["gate-3", -6, 2, 0], ["east-step", 5, 1, 1], ["gate-1", -6, 2, -2], ["gate-2", -6, 2, -1]);
  wheel("moon", [3, 1, 1], ["east", "north"], 0);
  slider("raft", [0, 0, 5], "east", [0, 6], 1);
  slider("lotus", [7, 0, 2], "up", [0, 1, 2], 0);
  slider("lantern", [2, 3, -6], "west", [0, 2], 1);
  slider("cloud", [-3, 3, -4], "south", [0, 2, 4], 2);
  ladder("start", "pier");
  plate("plate-a", "entry", "terrace-1", "terrace-2", "pavilion-1", "pavilion-2", "pavilion-3", "pavilion-4", "plate-b", "lantern");
  plate("plate-b", "west-path", "gate-3", "door-landing", "door", "gate-1", "gate-2", "cloud");
  plate("lotus-plate", "lotus");
  seam("terrace-2", "pavilion-1", "north", {});
  seam("gate-1", "cloud", "east", {cloud: 2});
  seam("gate-1", "cloud", "east", {cloud: 0});
  seam("raft", "lotus-east", "north", {raft: 1});
  seam("raft", "moon-south", "west", {raft: 1});
  for(const tile of ["west-dock", "bank-south", "gate-2"]) ornament("flower", tile);
  return stage("start", "door", {focus: [1, 1.5, -1], initialYaw: Math.PI / 4, viewWidth: 30, viewHeight: 25}, "garden");
}

// 7-5 시계 기관실(회랑 다섯): 아래층 맞물린 톱니 회랑 a·b와 1층 톱니 c, 추 승강 발판으로 추 꼭대기 누름판에 오르면 동쪽 2층 발코니(땅, 톱니 d)가 솟는다.
// 발코니의 열쇠 누름판은 3층에 태엽 톱니 e를 솟게 한다. 톱니 b·c·d·e는 서로의 팔 사이 착시로만 이어져 두 톱니를 함께 맞춰야 건너고,
// 회랑 위에서는 그 회랑을 돌릴 수 없어 톱니를 갈아타며 맞춘다. e를 건너 누름판을 밟으면 서쪽 태엽 탑(땅, 탑 승강 발판)과 4층 문이 솟는다.
function clockEngine():StageDefinition{
  const {path, wheel, slider, ladder, seam, plate, stage} = room();
  path("near", ["start", -3, 1, 0], ["pier", -2, 0, 0]);
  path("far", ["plate-a", 10, 2, -3], ["balcony-1", 10, 2, -4], ["key-plate", 11, 2, -4], ["balcony-2", 10, 2, -5], ["balcony-3", 10, 2, -6], ["plate-b", 4, 3, -11], ["tower-1", 3, 3, -11], ["tower-2", 2, 3, -11], ["door-landing", -2, 4, -13], ["door", -3, 4, -13], ["gear-step", 0, 0, -2]);
  wheel('a', [0, 0, 0], ["west", "south"], 0);
  wheel('b', [3, 0, 0], ["north", "south"], 2);
  wheel('c', [7, 1, -3], ["east", "west", "south"], 3);
  wheel('d', [8, 2, -6], ["east", "north", "west"], 0);
  wheel('e', [4, 3, -9], ["north", "west"], 3);
  slider("weight", [9, 0, -3], "up", [0, 1, 2], 2);
  slider("tower-lift", [-1, 3, -13], "up", [0, 1], 0);
  ladder("start", "pier");
  plate("plate-a", "balcony-1", "key-plate", "balcony-2", "balcony-3", "plate-b", "d-hub");
  plate("plate-b", "tower-1", "tower-2", "door-landing", "door", "tower-lift");
  plate("key-plate", "e-hub");
  seam("tower-2", "tower-lift", "west", {"tower-lift": 1});
  seam("b-south", "c-west", "east", {b: 1, c: 1});
  seam("b-north", "d-east", "north", {b: 3, d: 3});
  seam("b-north", "c-south", "east", {b: 0, c: 3});
  seam("b-north", "d-west", "east", {b: 0, d: 1});
  seam("c-east", "e-north", "north", {c: 0, e: 2});
  seam("c-west", "e-west", "north", {c: 3, e: 0});
  seam("d-north", "e-west", "north", {d: 1, e: 2});
  return stage("start", "door", {focus: [4, 2, -5], initialYaw: Math.PI / 4, viewWidth: 28, viewHeight: 26}, "clock");
}

// 7-6 일식의 문(모든 기믹, 마지막 구역): 아래층 마당의 회랑 a·b와 나루로 동쪽 단 누름판에 닿으면 동쪽 제단(땅, 회랑 d)이 솟는다.
// d를 돌려 착시로 높은 제단에 올라 새벽 누름판을 밟으면 마당에 그림자 승강 발판이 솟고, 마당으로 돌아가 승강 발판을 타고 제단 다리 누름판을 밟으면
// 서쪽 하늘 4층 단(땅, 회랑 g)과 문 층계참이 솟는다. 높은 제단에서는 회랑 b의 팔로 내려가는 착시도 있어 막다른 곳이 아니다.
// g의 팔에서 착시로 황혼 누름판에 오르면 하늘 5층에 회랑 f가 솟고, f의 한 팔이 서로 반대 시점에서 하늘 단과 문 층계참에 착시로 닿아 검은 해의 문으로 건너간다.
// 검은 해는 시점을 돌려도 움직이지 않도록 CSS 배경에 그린다.
function eclipseGate():StageDefinition{
  const {path, wheel, slider, ladder, seam, plate, stage} = room();
  path("near", ["start", -3, 1, 5], ["pier", -2, 0, 5], ["dais", 8, 2, 2], ["plate-a", 8, 2, 3], ["altar-1", 9, 2, 3], ["altar-2", 10, 2, 3], ["altar-3", 10, 2, 2], ["altar-4", 10, 2, 1], ["stone-west", -2, 1, 3], ["west-step", -2, 0, -1]);
  path("far", ["altar-high", 8, 3, -5], ["dawn-plate", 9, 3, -5], ["altar-bridge", 6, 3, -5], ["plate-b", 6, 3, -6], ["sky-1", 5, 3, -6], ["sky-2", 4, 3, -6], ["sky-west", -2, 4, -8], ["sky-west-2", -2, 4, -9], ["dusk-plate", -1, 4, -9], ["door-landing", 4, 4, -12], ["door", 4, 4, -13], ["court-north", 0, 0, -3]);
  wheel('a', [0, 0, -1], ["east", "north", "south"], 0);
  wheel('b', [4, 1, 0], ["east", "west"], 1);
  wheel('d', [10, 2, -1], ["north", "west", "south"], 3);
  wheel('g', [2, 3, -6], ["north", "west", "south"], 0);
  wheel('f', [1, 5, -9], ["east", "west"], 2);
  slider("ferry", [-1, 0, 5], "east", [0, 2, 4], 2);
  slider("shade", [4, 0, -2], "up", [0, 1, 2, 3], 2);
  ladder("start", "pier");
  plate("plate-a", "altar-1", "altar-2", "altar-3", "altar-4", "altar-high", "dawn-plate", "altar-bridge", "plate-b", "d-hub");
  plate("plate-b", "sky-1", "sky-2", "sky-west", "sky-west-2", "dusk-plate", "door-landing", "door", "g-hub");
  plate("dawn-plate", "shade");
  plate("dusk-plate", "f-hub");
  seam("sky-west", "f-east", "east", {f: 1});
  seam("door-landing", "f-east", "west", {f: 1});
  seam("a-north", "b-west", "east", {a: 3, b: 1});
  seam("a-north", "b-west", "east", {a: 0, b: 0});
  seam("a-east", "stone-west", "south", {a: 3});
  seam("b-east", "dais", "east", {b: 0});
  seam("b-west", "dawn-plate", "north", {b: 2});
  seam("d-south", "altar-high", "north", {d: 2});
  seam("g-south", "dusk-plate", "north", {g: 3});
  seam("ferry", "stone-west", "west", {ferry: 1});
  seam("shade", "altar-bridge", "north", {shade: 2});
  return stage("start", "door", {focus: [4, 2, -4], initialYaw: Math.PI / 4, viewWidth: 31, viewHeight: 26}, "eclipse");
}

// 구역 순서는 최단 풀이 길이 순이다(18 → 19 → 20 → 21 → 23 → 28단계). 마지막 일식의 문이 가장 길다.
export const levelSeven:readonly StageDefinition[] = [shadowBridge(), twinTowers(), fallingStar(), moonGarden(), clockEngine(), eclipseGate()];
