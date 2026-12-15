import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  Line,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  RepeatWrapping,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Plane,
  PlaneGeometry,
  RingGeometry,
  TorusGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import {hiddenTiles, LADDER_RUNG_OFFSET, TILE_SIZE, type IllusionLink, type LadderDefinition, type LookName, type Position, type RotatorDefinition, type SliderDefinition, type StageDefinition, type TileDefinition} from "./stage";

const SLAB_HEIGHT = 0.27;
const MARK_CLEARANCE = 0.01;
const dialShade = new Color("#173b36");
// 착시 쌍을 구분하는 색. 한 구역의 착시는 최대 여섯 개다.
const seamPalette = ["#f2b33d", "#3fbfd6", "#e8668a", "#86cf55", "#a98af0", "#f0854a"];
const up = new Vector3(0, 1, 0);

const palettes = {
  near: {
    top: "#c1bbea", side: "#a39acb", shade: "#8c81b7", line: "#6e648f",
    trim: "#d7cdec", column: "#ada0d0", base: "#a297c1",
  },
  far: {
    top: "#ebb798", side: "#d59a7d", shade: "#bc7b65", line: "#9c6255",
    trim: "#f2cfb6", column: "#d7a084", base: "#c88f76",
  },
  stair: {
    top: "#a6d4c4", side: "#75ac9f", shade: "#4d7c79", line: "#477470",
    trim: "#d8e9d5", column: "#8bafa4", base: "#687e88",
  },
};

type Palette = typeof palettes.near;

// 구역 테마별 발판 색. 회랑(stair)은 장치이므로 바꾸지 않는다.
const looks:Record<LookName, {near:Palette; far:Palette}> = {
  reservoir: {
    near: {top: "#bccbd3", side: "#94a8b4", shade: "#7a8e9c", line: "#5f7280", trim: "#dbe5ea", column: "#a3b5c0", base: "#8a9ba8"},
    far: {top: "#c9d4a4", side: "#a3b182", shade: "#879669", line: "#6c7a52", trim: "#e2e8c8", column: "#b0bc8e", base: "#949f74"},
  },
  dock: {
    near: {top: "#d8b48c", side: "#b48d68", shade: "#977253", line: "#7a5a40", trim: "#ecd2b2", column: "#a88563", base: "#8c6b4e"},
    far: {top: "#a9c6c2", side: "#82a5a2", shade: "#668986", line: "#4f6e6c", trim: "#d2e4df", column: "#8fb0ab", base: "#6f8f8c"},
  },
  orrery: {
    near: {top: "#eadfc6", side: "#c9b994", shade: "#ab9a74", line: "#8a7856", trim: "#f6eedb", column: "#d2c39e", base: "#a8946d"},
    far: {top: "#dcae62", side: "#b98a45", shade: "#9a6f33", line: "#7a5626", trim: "#f0cf8e", column: "#c4934d", base: "#8f6a35"},
  },
  well: {
    near: {top: "#9fc2bd", side: "#71958f", shade: "#557873", line: "#3f5e5a", trim: "#c6e0da", column: "#7fa39d", base: "#4f6d69"},
    far: {top: "#b7b2d6", side: "#8d88b3", shade: "#716c96", line: "#565277", trim: "#d8d4ec", column: "#9a95c0", base: "#625e86"},
  },
  orbit: {
    near: {top: "#c6b3e6", side: "#9f8bc6", shade: "#8370aa", line: "#66558a", trim: "#e2d6f4", column: "#ad99d2", base: "#76659c"},
    far: {top: "#f0b9a6", side: "#d1917e", shade: "#b37463", line: "#8f5a4b", trim: "#f8d6ca", column: "#d99f8b", base: "#9d6656"},
  },
  dome: {
    near: {top: "#a9abdc", side: "#8588bf", shade: "#6c6ea6", line: "#55578a", trim: "#cfd0ef", column: "#9194c8", base: "#74769f"},
    far: {top: "#e6cb92", side: "#c9a96c", shade: "#ad8d55", line: "#8c6f40", trim: "#f3e2bd", column: "#d1b37a", base: "#a98c5c"},
  },
  garden: {
    near: {top: "#e4e8ee", side: "#bfc6d2", shade: "#a2aab8", line: "#828b9b", trim: "#f6f8fb", column: "#c9d0db", base: "#9aa3b2"},
    far: {top: "#b9d6c6", side: "#93b3a2", shade: "#779786", line: "#5c7a6a", trim: "#dbeee3", column: "#a0c0af", base: "#6f8e7e"},
  },
  bridge: {
    near: {top: "#d6d6d6", side: "#ababab", shade: "#8e8e8e", line: "#6c6c6c", trim: "#efefef", column: "#b7b7b7", base: "#7d7d7d"},
    far: {top: "#8f8f96", side: "#6c6c73", shade: "#55555c", line: "#3e3e44", trim: "#b8b8be", column: "#77777e", base: "#4a4a50"},
  },
  towers: {
    near: {top: "#e2b9a0", side: "#bf8e72", shade: "#a27258", line: "#7f5541", trim: "#f2d6c4", column: "#c99a7e", base: "#8d5f48"},
    far: {top: "#c9705a", side: "#a65440", shade: "#88402f", line: "#682f22", trim: "#e49a86", column: "#b15f4a", base: "#733527"},
  },
  star: {
    near: {top: "#9fa8d8", side: "#7a82b6", shade: "#626a9b", line: "#4a5180", trim: "#c6ccec", column: "#868ec2", base: "#565e8c"},
    far: {top: "#f2dc8c", side: "#d1b968", shade: "#b29b4f", line: "#8e7a39", trim: "#faecbd", column: "#d9c173", base: "#9d8642"},
  },
  clock: {
    near: {top: "#d9b48e", side: "#b48c66", shade: "#96714f", line: "#76573b", trim: "#eed2b4", column: "#bd9670", base: "#83623f"},
    far: {top: "#c98a5a", side: "#a66a3e", shade: "#88532e", line: "#683f21", trim: "#e3b08a", column: "#b07348", base: "#744528"},
  },
  eclipse: {
    near: {top: "#c9c4d4", side: "#a29cb1", shade: "#857f96", line: "#666079", trim: "#e5e1ec", column: "#ada7bc", base: "#726c84"},
    far: {top: "#e8c46a", side: "#c6a04a", shade: "#a68437", line: "#826628", trim: "#f5dc9d", column: "#cfa955", base: "#8f702e"},
  },
};

interface SliderVisual{
  group:Group;
  origin:Vector3;
  axis:Vector3;
  accent:MeshStandardMaterial;
  offset:number;
  sunk:number;
}

// 누름판으로 드러나는 장면 조각. base는 다 솟아오른 높이이고, 운반 발판은 정지 위치를 따르므로 slider로 따로 옮긴다.
// still이면 솟아오르지 않고 제자리에 있다가, 솟아오르기가 끝날 때 나타난다.
interface Riser{
  object:Object3D;
  base:number;
  slider?:SliderVisual;
  still?:boolean;
  // 두 누름판이 양 끝을 따로 드러내는 사다리처럼, 이 누름판들이 모두 눌린 뒤에야 나타나는 조각.
  needs?:readonly string[];
}

interface SeamMark{
  material:MeshStandardMaterial;
  idleColor:string;
  activeColor:string;
  endFaces:BoxGeometry["groups"];
  edges:Line[];
  key:string;
}

interface Dial{
  mount:Group;
  head:Group;
  face:MeshStandardMaterial;
  glyph:MeshBasicMaterial;
  amount:number;
}

interface StageScene{
  scene:Scene;
  surfaces:Object3D[];
  rotatorHandles:Object3D[];
  exit:ExitAnimation;
  setSliderOffset(tile:string, offset:number):void;
  setRotatorAngle(id:string, yaw:number):void;
  setFeedback(hovered:string|null, path:readonly string[], activeLinks:readonly IllusionLink[], activeSlider?:string|null, nearness?:ReadonlyMap<IllusionLink, number>):void;
  setOccupied(tile:string, still:boolean):void;
  setPlate(tile:string, pressed:boolean, instant:boolean):void;
  update(time:number, complete:boolean):void;
}

interface ExitAnimation{
  start:Vector3;
  end:Vector3;
  heading:number;
  setOpen(progress:number):void;
}

const stone = (color:string):MeshStandardMaterial => new MeshStandardMaterial({color, roughness: 0.85});
const paint = (color:string):MeshBasicMaterial => new MeshBasicMaterial({color});

// 저수지·부두 구역 아래에 깔리는 물. 잔물결 무늬가 천천히 흘러간다.
function waterSurface(parent:Object3D, stage:StageDefinition, tint:string):CanvasTexture{
  const xs = stage.tiles.map(({position}):number => position[0]);
  const zs = stage.tiles.map(({position}):number => position[2]);
  const low = Math.min(...stage.tiles.map(({position}):number => position[1]));
  const ripple = document.createElement("canvas");
  ripple.width = ripple.height = 128;
  const ctx = ripple.getContext("2d")!;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#ffffff";
  for(let i = 0; i < 14; i++){
    ctx.globalAlpha = 0.18 + (i % 4) * 0.06;
    ctx.beginPath();
    ctx.ellipse(i * 47 % 128, i * 83 % 128, 9 + i % 5 * 3, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const map = new CanvasTexture(ripple);
  map.colorSpace = "srgb";
  map.wrapS = map.wrapT = RepeatWrapping;
  const width = Math.max(...xs) - Math.min(...xs) + TILE_SIZE * 10;
  const depth = Math.max(...zs) - Math.min(...zs) + TILE_SIZE * 10;
  map.repeat.set(width / 4, depth / 4);
  const water = new Mesh(new PlaneGeometry(width, depth), new MeshBasicMaterial({map, transparent: true, opacity: 0.62, depthWrite: false}));
  water.rotation.x = -Math.PI / 2;
  water.position.set((Math.max(...xs) + Math.min(...xs)) / 2, low - 1.55, (Math.max(...zs) + Math.min(...zs)) / 2);
  water.renderOrder = -1;
  parent.add(water);
  return map;
}

// 부두 말뚝: 발판 모서리에서 물속까지 내려가는 나무 기둥 두 개와 밧줄 고리.
function mooringPosts(parent:Group):void{
  const wood = stone("#7d5a3e");
  const cap = stone("#5a3f2b");
  for(const [x, z] of [[0.56, 0.56], [-0.56, 0.56]]){
    cylinder(parent, new CylinderGeometry(0.075, 0.085, 2.1, 10), wood, x, -0.78, z);
    cylinder(parent, new CylinderGeometry(0.09, 0.09, 0.05, 10), cap, x, 0.29, z);
  }
  const rope = new Mesh(new TorusGeometry(0.1, 0.018, 6, 16), stone("#d8c39a"));
  rope.rotation.x = Math.PI / 2;
  rope.position.set(0.56, 0.12, 0.56);
  parent.add(rope);
}

// 관측 돔 망원경: 세 다리 받침 위에 비스듬히 하늘을 향한 놋쇠 통.
function telescope(parent:Group):void{
  const brass = stone("#c79a4a");
  const dark = stone("#3d3a52");
  const stand = new Group();
  stand.position.set(-0.32, 0, -0.3);
  parent.add(stand);
  for(let i = 0; i < 3; i++){
    const leg = new Mesh(new CylinderGeometry(0.018, 0.022, 0.5, 6), dark);
    const angle = i * Math.PI * 2 / 3;
    leg.position.set(Math.sin(angle) * 0.1, 0.23, Math.cos(angle) * 0.1);
    leg.rotation.set(Math.cos(angle) * 0.35, 0, -Math.sin(angle) * 0.35);
    stand.add(leg);
  }
  const tube = new Mesh(new CylinderGeometry(0.055, 0.075, 0.62, 14), brass);
  tube.position.set(0.06, 0.56, 0.04);
  tube.rotation.set(0.5, 0, -0.75);
  stand.add(tube);
  cylinder(stand, new CylinderGeometry(0.04, 0.04, 0.06, 10), dark, 0, 0.48, 0);
}

// 달 정원의 흰 꽃: 발판 모서리에 낮은 꽃 무더기.
function moonFlowers(parent:Group):void{
  const petal = stone("#f7f5ff");
  const heart = stone("#f0d77a");
  const leaf = stone("#7fa38f");
  for(const [x, z] of [[-0.4, -0.38], [-0.28, -0.44], [-0.44, -0.24]]){
    cylinder(parent, new CylinderGeometry(0.012, 0.014, 0.16, 5), leaf, x, 0.08, z);
    const bloom = new Mesh(new SphereGeometry(0.06, 8, 6), petal);
    bloom.scale.y = 0.55;
    bloom.position.set(x, 0.17, z);
    parent.add(bloom);
    const dot = new Mesh(new SphereGeometry(0.022, 6, 4), heart);
    dot.position.set(x, 0.2, z);
    parent.add(dot);
  }
}

// 떨어지는 별의 빛나는 결정: 발판 모서리에 비스듬히 박힌 결정 기둥.
function starCrystal(parent:Group):void{
  const glow = new MeshBasicMaterial({color: "#ffe9a8"});
  for(const [x, z, h, tilt] of [[-0.38, -0.36, 0.42, 0.25], [-0.24, -0.42, 0.26, -0.3], [-0.44, -0.2, 0.22, 0.4]]){
    const crystal = new Mesh(new CylinderGeometry(0, 0.07, h, 5), glow);
    crystal.position.set(x, h / 2, z);
    crystal.rotation.set(tilt, 0, tilt * 0.6);
    parent.add(crystal);
  }
}

// 관측 돔 구역 뒤에 걸린 둥근 지붕 골조. 장면 뒤쪽 멀리 두어 발판을 가리지 않는다.
function domeFrame(parent:Object3D, stage:StageDefinition):void{
  const metal = stone("#8f87c2");
  const yaw = stage.camera.initialYaw;
  const frame = new Group();
  const [fx, fy, fz] = stage.camera.focus;
  // 뒤로 물러난 만큼 화면에서 위로 올라가므로, 밑동이 화면 아래쪽에 오도록 그만큼 내린다.
  const back = 22;
  const lift = (-stage.camera.viewHeight * 0.36 - back * Math.sin(stage.camera.elevation)) / Math.cos(stage.camera.elevation);
  frame.position.set(fx - Math.sin(yaw) * back, fy + lift, fz - Math.cos(yaw) * back);
  frame.rotation.y = yaw;
  parent.add(frame);
  const radius = stage.camera.viewWidth * 0.56;
  for(const [scale, tilt] of [[1, 0], [0.82, 0], [0.62, 0]]){
    const rib = new Mesh(new TorusGeometry(radius * scale, 0.07, 6, 72, Math.PI), metal);
    rib.rotation.z = tilt;
    frame.add(rib);
  }
  for(let i = 1; i < 6; i++){
    const angle = i * Math.PI / 6;
    const spoke = new Mesh(new CylinderGeometry(0.05, 0.05, radius * 0.38, 6), metal);
    spoke.position.set(Math.cos(angle) * radius * 0.81, Math.sin(angle) * radius * 0.81, 0);
    spoke.rotation.z = angle - Math.PI / 2;
    frame.add(spoke);
  }
}

// 우물 구덩이: 아래로 깊어지는 둥근 벽과, 바닥이 보이지 않는 어두운 원.
function abyssPit(parent:Object3D, [x, y, z]:Position, radius:number):void{
  const wall = new Mesh(new CylinderGeometry(radius, radius * 0.82, 9, 48, 1, true), new MeshStandardMaterial({color: "#2c4a4f", roughness: 0.95, side: DoubleSide}));
  wall.position.set(x, y - 6, z);
  parent.add(wall);
  const lip = new Mesh(new TorusGeometry(radius, 0.14, 8, 64), stone("#6f9690"));
  lip.rotation.x = Math.PI / 2;
  lip.position.set(x, y - 1.5, z);
  parent.add(lip);
  const dark = new Mesh(new RingGeometry(0, radius * 0.82, 48), paint("#0b1618"));
  dark.rotation.x = -Math.PI / 2;
  dark.position.set(x, y - 10.4, z);
  parent.add(dark);
}


// 발판 옆면의 돌 물받이와, 아래로 흐르며 옅어지는 물줄기. 흐름은 무늬 텍스처를 내려 보내 표현한다.
function waterfall(parent:Group, direction:Position):CanvasTexture{
  const fall = new Group();
  fall.rotation.y = Math.atan2(direction[0], direction[2]);
  parent.add(fall);
  block(fall, 1.02, 0.09, 0.2, stone("#9bb9bd"), 0, -0.05, TILE_SIZE / 2 + 0.08);
  block(fall, 0.86, 0.03, 0.16, stone("#7fb4c8"), 0, 0.005, TILE_SIZE / 2 + 0.08);
  const streaks = document.createElement("canvas");
  streaks.width = 64;
  streaks.height = 256;
  const ctx = streaks.getContext("2d")!;
  ctx.fillStyle = "#8fd3e8";
  ctx.fillRect(0, 0, 64, 256);
  for(let i = 0; i < 46; i++){
    ctx.fillStyle = i % 3 ? "#d9f4fb" : "#5fb3cf";
    ctx.globalAlpha = 0.35 + (i * 37 % 10) / 20;
    ctx.fillRect(i * 23 % 64, i * 71 % 256, 2 + i % 3, 20 + i * 13 % 50);
  }
  const map = new CanvasTexture(streaks);
  map.colorSpace = "srgb";
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(1.6, 2.5);
  const fade = document.createElement("canvas");
  fade.width = 4;
  fade.height = 128;
  const fadeCtx = fade.getContext("2d")!;
  const gradient = fadeCtx.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.55, "#bbbbbb");
  gradient.addColorStop(1, "#000000");
  fadeCtx.fillStyle = gradient;
  fadeCtx.fillRect(0, 0, 4, 128);
  const height = 9;
  const sheet = new Mesh(new PlaneGeometry(0.82, height), new MeshBasicMaterial({map, alphaMap: new CanvasTexture(fade), transparent: true, opacity: 0.88, side: DoubleSide, depthWrite: false}));
  sheet.position.set(0, -height / 2 - 0.02, TILE_SIZE / 2 + 0.16);
  fall.add(sheet);
  return map;
}

function block(parent:Object3D, width:number, height:number, depth:number, material:Material|Material[], x:number, y:number, z:number):Mesh<BoxGeometry, Material|Material[]>{
  const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent:Object3D, geometry:CylinderGeometry, material:Material, x:number, y:number, z:number):Mesh<CylinderGeometry, Material>{
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function marker(parent:Object3D, inner:number, outer:number, color:string, y:number):Mesh<RingGeometry, MeshBasicMaterial>{
  const mesh = new Mesh(new RingGeometry(inner, outer, 28), paint(color));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}

function registerPickable(object:Object3D, tile:string, surfaces:Object3D[]):void{
  object.traverse((part):void => {
    if(part instanceof Mesh){
      part.userData.tileId = tile;
      surfaces.push(part);
    }
  });
}

function sliderHandle(parent:Group, slider:SliderDefinition, surfaces:Object3D[]):MeshStandardMaterial{
  const handle = new Group();
  parent.add(handle);
  const vertical = Math.abs(slider.axis[1]) > 0.5;
  const face = new Group();
  face.position.y = vertical ? -0.11 : -0.135;
  // 옆면 손잡이가 가로 발판의 도킹면을 침범하지 않게 한다.
  if(!vertical) face.rotation.y = Math.atan2(slider.axis[0], slider.axis[2]);
  handle.add(face);
  const deck = new Group();
  deck.position.z = 0.24;
  if(!vertical) deck.rotation.y = Math.atan2(-slider.axis[2], slider.axis[0]);
  handle.add(deck);
  const base = stone(vertical ? "#926028" : "#255c58");
  const accent = stone(vertical ? "#d8984b" : "#488e85");
  accent.emissive.copy(accent.color);
  block(face, vertical ? 0.42 : 0.69, vertical ? 0.37 : 0.22, 0.075, base, 0, 0, 0.614);
  const sideAccent = block(face, vertical ? 0.34 : 0.62, vertical ? 0.29 : 0.16, 0.025, accent, 0, 0, 0.66);
  block(deck, 0.61, 0.024, 0.3, base, 0, 0.013, 0);
  const deckAccent = block(deck, 0.53, 0.012, 0.234, accent, 0, 0.03, 0);
  sideAccent.castShadow = deckAccent.castShadow = false;

  const arrow = new Shape();
  arrow.moveTo(-0.225, 0);
  arrow.lineTo(-0.112, 0.079);
  arrow.lineTo(-0.112, 0.026);
  arrow.lineTo(0.112, 0.026);
  arrow.lineTo(0.112, 0.079);
  arrow.lineTo(0.225, 0);
  arrow.lineTo(0.112, -0.079);
  arrow.lineTo(0.112, -0.026);
  arrow.lineTo(-0.112, -0.026);
  arrow.lineTo(-0.112, -0.079);
  arrow.closePath();
  const icon = new Mesh(new ShapeGeometry(arrow), paint("#fff9dd"));
  icon.position.z = sideAccent.position.z + sideAccent.geometry.parameters.depth / 2 + MARK_CLEARANCE;
  icon.scale.setScalar(vertical ? 0.57 : 0.94);
  if(vertical) icon.rotation.z = Math.PI / 2;
  face.add(icon);

  const deckIcon = new Mesh(icon.geometry, icon.material);
  deckIcon.rotation.x = -Math.PI / 2;
  if(vertical) deckIcon.rotation.z = Math.PI / 2;
  deckIcon.scale.setScalar(vertical ? 0.43 : 0.95);
  deckIcon.position.copy(deckAccent.position);
  deckIcon.position.y += deckAccent.geometry.parameters.height / 2 + MARK_CLEARANCE;
  deck.add(deckIcon);
  registerPickable(handle, slider.tile, surfaces);
  return accent;
}

// 승강 레일은 착시 출구 반대편에 둬서 이음매 앞을 비운다. 그쪽 옆 칸을 어떤 상태의 발판이든 지나가면, 출구가 아닌 빈 쪽으로 옮겨 레일이 발판을 뚫지 않게 한다.
function liftRailYaw(stage:StageDefinition, slider:SliderDefinition, origin:Position, exitEdge?:Position):number{
  const spots:Position[] = [];
  for(const tile of stage.tiles){
    if(tile.id === slider.tile) continue;
    const rotator = stage.rotators?.find(({tiles}):boolean => tiles.includes(tile.id));
    const carrier = stage.sliders.find(({tile: id}):boolean => id === tile.id);
    if(rotator){
      const x = tile.position[0] - rotator.pivot[0];
      const z = tile.position[2] - rotator.pivot[2];
      for(const [cos, sin] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) spots.push([rotator.pivot[0] + x * cos + z * sin, tile.position[1], rotator.pivot[2] - x * sin + z * cos]);
    }else if(carrier){
      for(let offset = 0; offset <= carrier.distance + 1e-6; offset += TILE_SIZE / 2) spots.push([tile.position[0] + carrier.axis[0] * offset, tile.position[1] + carrier.axis[1] * offset, tile.position[2] + carrier.axis[2] * offset]);
    }else spots.push(tile.position);
  }
  const preferred = exitEdge ? Math.atan2(origin[0] - exitEdge[0], origin[2] - exitEdge[2]) : 0;
  const free = (yaw:number):boolean => {
    if(exitEdge && Math.cos(yaw - preferred) < -0.5) return false;
    const x = origin[0] + Math.sin(yaw) * TILE_SIZE;
    const z = origin[2] + Math.cos(yaw) * TILE_SIZE;
    return !spots.some(([px, py, pz]):boolean => Math.abs(px - x) < TILE_SIZE / 2 && Math.abs(pz - z) < TILE_SIZE / 2 && py > origin[1] - 0.9 && py < origin[1] + slider.distance + 0.3);
  };
  return [preferred, 0, Math.PI / 2, -Math.PI / 2, Math.PI].find(free) ?? preferred;
}

function sliderGuide(scene:Scene, origin:Vector3, slider:SliderDefinition, railYaw:number):Group{
  const guide = new Group();
  guide.position.copy(origin);
  scene.add(guide);
  if(Math.abs(slider.axis[1]) > 0.5){
    guide.rotation.y = railYaw;
    const rail = stone("#a17a58");
    const stop = stone("#f0c27f");
    const end = slider.distance * slider.axis[1];
    for(const x of [-0.46, 0.46]){
      block(guide, 0.066, Math.abs(end) + 0.1, 0.066, rail, x, end / 2 - 0.24, 0.69);
      for(const y of [-0.19, end - 0.25]) block(guide, 0.135, 0.115, 0.13, stop, x, y, 0.69);
      for(const offset of slider.stops?.slice(1, -1) ?? []){
        block(guide, 0.135, 0.115, 0.13, stop, x, offset * slider.axis[1] - 0.25, 0.69);
      }
    }
    // 레일 맨 아래와 맨 위에 같은 가로대를 달아 오르내리는 범위의 양 끝을 똑같이 표시한다.
    for(const y of [-0.36, Math.max(end, 0) - 0.14]) block(guide, 1.05, 0.10, 0.19, rail, 0, y, 0.65);
    return guide;
  }

  guide.rotation.y = Math.atan2(-slider.axis[2], slider.axis[0]);
  const rail = stone("#817d9b");
  const stop = stone("#80b1aa");
  for(const z of [-0.34, 0.34]){
    block(guide, slider.distance + 0.89, 0.095, 0.095, rail, slider.distance / 2, -0.326, z);
    for(const x of [-0.37, slider.distance + 0.37]) block(guide, 0.12, 0.134, 0.155, stop, x, -0.326, z);
  }
  // 승강 발판처럼 레일 양 끝에 같은 가로대를 달아 오가는 범위의 두 끝을 똑같이 표시한다.
  for(const x of [0.08, slider.distance - 0.08]) block(guide, 0.17, 0.12, 0.84, rail, x, -0.412, 0);
  for(const offset of slider.stops?.slice(1, -1) ?? []){
    block(guide, 0.12, 0.115, 0.84, stop, offset, -0.36, 0);
  }
  return guide;
}

// 누름판의 둥근 버튼. 밟히면 발판 높이로 눌려 들어가고 빛이 꺼진다.
function plateButton(parent:Group):{button:Group; glow:MeshStandardMaterial}{
  cylinder(parent, new CylinderGeometry(0.4, 0.4, 0.02, 32), stone("#8a6a3a"), 0, 0.005, 0);
  const button = new Group();
  parent.add(button);
  const glow = stone("#f4c860");
  glow.emissive.set("#ffcf5a");
  cylinder(button, new CylinderGeometry(0.31, 0.34, 0.09, 32), stone("#d9a441"), 0, 0.05, 0);
  cylinder(button, new CylinderGeometry(0.2, 0.2, 0.012, 28), glow, 0, 0.1, 0);
  return {button, glow};
}


function buildLadder(scene:Scene, ladder:LadderDefinition):Group{
  const group = new Group();
  group.name = "ladder";
  group.position.set(...ladder.bottom);
  group.rotation.y = ladder.heading;
  group.translateZ(LADDER_RUNG_OFFSET);
  scene.add(group);
  const height = ladder.top[1] - ladder.bottom[1];
  const rail = stone("#875a3d");
  const rung = stone("#cc985f");
  const cap = stone("#f2c894");
  for(const x of [-0.29, 0.29]){
    block(group, 0.088, height + 0.21, 0.095, rail, x, height / 2 + 0.07, 0);
    block(group, 0.113, 0.085, 0.115, cap, x, height + 0.16, 0);
    for(const y of [0.14, height - 0.15]) block(group, 0.102, 0.091, 0.16, rail, x, y, 0.074);
  }
  const steps = Math.max(2, Math.round(height / 0.245));
  for(let i = 0; i < steps; i++) block(group, 0.54, 0.064, 0.078, rung, 0, (i + 0.58) * height / steps, -0.018);
  return group;
}

function plinth(parent:Object3D, palette:Palette, depth:number):void{
  const base = stone(palette.base);
  const light = stone(palette.trim);
  block(parent, 1.26, 0.1, 1.26, light, 0, -0.32, 0);
  block(parent, 1.08, depth, 1.08, base, 0, -0.37 - depth / 2, 0);
  block(parent, 1.3, 0.12, 1.3, light, 0, -0.43 - depth, 0);
  block(parent, 1.43, 0.09, 1.43, base, 0, -0.535 - depth, 0);
}

function pier(parent:Object3D, palette:Palette, height:number):void{
  const frame = stone(palette.trim);
  const body = stone(palette.column);
  const base = stone(palette.base);
  block(parent, 1.66, 0.14, 1.66, frame, 0, -0.34, 0);
  block(parent, 1.5, 0.13, 1.5, base, 0, -0.475, 0);
  block(parent, 1.53, 0.12, 1.53, frame, 0, -0.535 - height, 0);
  block(parent, 1.77, 0.15, 1.77, base, 0, -0.67 - height, 0);

  const geometry = new CylinderGeometry(0.18, 0.205, height, 48);
  const positions = geometry.attributes.position;
  for(let i = 0; i < positions.count; i++){
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const flute = 1 - 0.11 * (0.5 + 0.5 * Math.cos(Math.atan2(x, z) * 8));
    positions.setX(i, x * flute);
    positions.setZ(i, z * flute);
  }
  geometry.computeVertexNormals();
  const cap = new CylinderGeometry(0.23, 0.23, 0.085, 24);
  for(const x of [-0.47, 0.47]){
    for(const z of [-0.47, 0.47]){
      cylinder(parent, geometry, body, x, -0.535 - height / 2, z);
      cylinder(parent, cap, frame, x, -0.565, z);
      cylinder(parent, cap, frame, x, -0.51 - height, z);
    }
  }
}

function lookoutSupport(parent:Group, palette:Palette, ladder:LadderDefinition):void{
  const support = new Group();
  support.rotation.y = ladder.heading;
  support.translateZ(0.16);
  support.scale.set(0.84, 1, 0.55);
  parent.add(support);
  pier(support, palette, 1.9 + ladder.top[1] - ladder.bottom[1]);
  marker(parent, 0.24, 0.263, "#8378a3", MARK_CLEARANCE);
  marker(parent, 0.307, 0.317, "#ece5f8", MARK_CLEARANCE);
}

function planter(parent:Object3D, palette:Palette, x:number, y:number, z:number):Group{
  const group = new Group();
  group.position.set(x, y, z);
  parent.add(group);
  cylinder(group, new CylinderGeometry(0.16, 0.12, 0.18, 10), stone(palette.trim), 0, 0.09, 0);
  cylinder(group, new CylinderGeometry(0.17, 0.17, 0.035, 10), stone(palette.side), 0, 0.165, 0);
  cylinder(group, new CylinderGeometry(0.129, 0.129, 0.02, 10), stone("#77675a"), 0, 0.177, 0);

  const crown = new Group();
  crown.position.y = 0.18;
  group.add(crown);
  const leafGeometry = new SphereGeometry(1, 6, 4);
  const colors = ["#639777", "#86aa71", "#adc484", "#477864"].map(stone);
  for(let i = 0; i < 7; i++){
    const angle = i * 2.39996;
    const out = i < 2 ? 0.06 : 0.22;
    const direction = new Vector3(Math.sin(angle) * out, i < 2 ? 0.33 : 0.19, Math.cos(angle) * out);
    const leaf = new Mesh(leafGeometry, colors[i % colors.length]);
    leaf.position.copy(direction).multiplyScalar(0.47);
    leaf.scale.set(0.057, direction.length() * 0.57, 0.035);
    leaf.quaternion.setFromUnitVectors(up, direction.normalize());
    leaf.castShadow = true;
    crown.add(leaf);
  }
  return crown;
}

function arch(parent:Object3D, width:number, height:number, depth:number, color:string, z:number):Mesh<ExtrudeGeometry, MeshStandardMaterial>{
  const radius = width * 0.5;
  const spring = height - radius;
  const shape = new Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(radius, 0);
  shape.lineTo(radius, spring);
  shape.absarc(0, spring, radius, 0, Math.PI, false);
  shape.closePath();
  const frame = new Mesh(new ExtrudeGeometry(shape, {depth, curveSegments: 18, bevelEnabled: false}), stone(color));
  frame.position.z = z;
  frame.castShadow = true;
  frame.receiveShadow = true;
  parent.add(frame);
  return frame;
}

function portalFrame(parent:Group, width:number, height:number, depth:number, color:string, z:number):void{
  const radius = width / 2;
  const spring = height - radius;
  const inner = 0.35;
  const innerSpring = 1.12 - inner;
  const shape = new Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(-radius, spring);
  shape.absarc(0, spring, radius, Math.PI, 0, true);
  shape.lineTo(radius, 0);
  shape.lineTo(inner, 0);
  shape.lineTo(inner, innerSpring);
  shape.absarc(0, innerSpring, inner, 0, Math.PI, false);
  shape.lineTo(-inner, 0);
  shape.closePath();
  const frame = new Mesh(new ExtrudeGeometry(shape, {depth, curveSegments: 18, bevelEnabled: false}), stone(color));
  frame.position.z = z;
  frame.castShadow = frame.receiveShadow = true;
  parent.add(frame);
}

function portal(parent:Group, yaw:number):{group:Group; interior:MeshStandardMaterial; exit:ExitAnimation}{
  const group = new Group();
  group.position.set(-Math.sin(yaw) * 0.39, 0.042, -Math.cos(yaw) * 0.39);
  group.rotation.y = yaw;
  parent.add(group);

  block(group, 1.07, 0.08, 0.40, stone("#f6d8bb"), 0, -0.04, 0.01);
  portalFrame(group, 1.05, 1.39, 0.39, "#b97c65", -0.18);
  portalFrame(group, 0.95, 1.32, 0.042, "#f0c8a4", 0.21);
  const interior = arch(group, 0.72, 1.14, 0.08, "#202f38", -0.19).material;
  interior.emissive.set("#446f6d");
  const panel = new Group();
  group.add(panel);
  arch(panel, 0.69, 1.11, 0.02, "#2f464a", 0.215);
  const door = arch(panel, 0.56, 1.02, 0.01, "#3e6262", 0.233).material;
  door.emissive.set("#71dfb6");
  door.emissiveIntensity = 0.045;

  const slat = stone("#304e54");
  for(let i = -2; i <= 2; i++){
    block(panel, 0.012, 0.66 + (2 - Math.abs(i)) * 0.045, 0.012, slat, i * 0.088, 0.34, 0.246);
  }

  const emblem = new Mesh(new PlaneGeometry(0.132, 0.132), paint("#e9c784"));
  emblem.rotation.z = Math.PI / 4;
  emblem.position.set(0, 0.68, 0.254);
  panel.add(emblem);
  const center = new Mesh(new PlaneGeometry(0.046, 0.046), paint("#3e6262"));
  center.position.z = 0.001;
  emblem.add(center);

  const start = parent.getWorldPosition(new Vector3());
  const end = start.clone().addScaledVector(new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), 0.78);
  const floor = new Plane(up, -start.y - group.position.y);
  panel.traverse((part):void => {
    if(!(part instanceof Mesh)) return;
    const material = part.material as Material;
    material.clippingPlanes = [floor];
    material.clipShadows = true;
  });

  function setOpen(progress:number):void{
    panel.position.y = -1.13 * progress;
    panel.visible = progress < 1;
  }

  return {group, interior, exit: {start, end, heading: yaw + Math.PI, setOpen}};
}

function rotatingBase(scene:Scene, rotator:RotatorDefinition, handles:Object3D[], dials:Map<string, Dial>):Group{
  const base = new Group();
  base.position.set(...rotator.pivot);
  scene.add(base);
  const metal = stone("#638e8a");
  const trim = stone("#c9d8be");
  const teal = stone("#306d65");
  cylinder(base, new CylinderGeometry(1.17, 1.31, 0.24, 32), metal, 0, -2.93, 0);
  cylinder(base, new CylinderGeometry(1.12, 1.18, 0.18, 32), trim, 0, -2.72, 0);
  cylinder(base, new CylinderGeometry(0.84, 0.98, 2.18, 32), metal, 0, -1.54, 0);
  cylinder(base, new CylinderGeometry(0.91, 0.91, 0.13, 32), trim, 0, -0.53, 0);

  const moving = new Group();
  moving.name = rotator.id;
  moving.rotation.y = rotator.initialYaw;
  base.add(moving);
  cylinder(moving, new CylinderGeometry(0.66, 0.81, 0.24, 24), stone("#526e7e"), 0, -0.34, 0);

  const arrow = new Shape();
  arrow.moveTo(-0.06, -0.048);
  arrow.lineTo(0.067, 0);
  arrow.lineTo(-0.06, 0.048);
  arrow.closePath();
  const arrowShape = new ShapeGeometry(arrow);
  const arrowArc = new RingGeometry(0.12, 0.16, 28, 1, Math.PI * 0.13, Math.PI * 1.57);
  const glyph = paint("#fff3c2");
  // 다이얼과 그 받침은 한 묶음으로 두어, 팔이 숨은 회랑에서는 함께 감췄다가 함께 솟아오르게 한다.
  const mount = new Group();
  base.add(mount);
  const dial = new Group();
  dial.position.set(1, 1.2, 1.02);
  mount.add(dial);
  block(mount, 0.42, 0.21, 1.06, metal, 0.96, -0.48, 0.62);
  cylinder(dial, new CylinderGeometry(0.10, 0.16, 1.52, 16), metal, 0, -0.90, 0);
  // 기둥 위의 원판은 한 묶음으로 두어, 여행자가 회랑 위에 있는 동안 함께 좁아지게 한다.
  const head = new Group();
  dial.add(head);
  glyph.transparent = true;
  dials.set(rotator.id, {mount, head, face: teal, glyph, amount: 0});
  cylinder(head, new CylinderGeometry(0.36, 0.34, 0.20, 24), trim, 0, -0.10, 0);
  const face = cylinder(head, new CylinderGeometry(0.40, 0.40, 0.10, 28), teal, 0, 0.038, 0);
  face.userData.rotatorId = rotator.id;
  handles.push(face);
  const arc = new Mesh(arrowArc, glyph);
  arc.rotation.x = -Math.PI / 2;
  arc.position.y = 0.095;
  arc.scale.setScalar(1.4);
  head.add(arc);
  const tip = new Mesh(arrowShape, glyph);
  tip.rotation.x = -Math.PI / 2;
  tip.rotation.z = 0.63;
  tip.position.set(0.13, 0.096, 0.145);
  head.add(tip);
  return moving;
}

function buildStairTile(group:Group, tile:TileDefinition, neighbors:readonly Position[], top:MeshStandardMaterial, surfaces:Object3D[]):void{
  const center = tile.position;
  const slope = neighbors.find((point):boolean => point[1] !== center[1]);
  const alongX = !slope || Math.abs(slope[0] - center[0]) >= Math.abs(slope[2] - center[2]);
  const axis = alongX ? 0 : 2;
  const palette = palettes.stair;
  const side = stone(palette.side);
  const faces = [side, side, top, stone(palette.shade), side, side];
  for(const direction of [-1, 1]){
    const adjacent = neighbors.find((point):boolean => Math.sign(point[axis] - center[axis]) === direction);
    const rise = adjacent ? (adjacent[1] - center[1]) / 2 : 0;
    const count = rise ? 3 : 1;
    const span = TILE_SIZE / (count * 2);
    for(let i = 0; i < count; i++){
      const offset = direction * span * (i + 0.5);
      const height = rise * (i + 0.5) / count;
      const tread = block(group, alongX ? span : TILE_SIZE, SLAB_HEIGHT, alongX ? TILE_SIZE : span, faces, alongX ? offset : 0, height - SLAB_HEIGHT / 2, alongX ? 0 : offset);
      registerPickable(tread, tile.id, surfaces);
    }
  }
}

export function createStageScene(stage:StageDefinition):StageScene{
  const scene = new Scene();
  const surfaces:Object3D[] = [];
  const rotatorHandles:Object3D[] = [];
  const tiles = new Map<string, {slab?:BoxGeometry; top:MeshStandardMaterial; outline:LineBasicMaterial; edges:Map<number, Line>}>();
  const sliding = new Map<string, SliderVisual>();
  const leaves:Group[] = [];
  const dials = new Map<string, Dial>();

  const hemisphere = new HemisphereLight("#fff5e8", "#9486be", 1.72);
  const sun = new DirectionalLight("#fff0dc", 2.05);
  sun.position.set(-5, 11, 7.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  sun.shadow.camera.far = 38;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 2;
  scene.add(hemisphere, sun, sun.target);

  const tileGroups = new Map<string, Group>();
  const guides = new Map<string, Group>();
  const railPins = new Map<string, Object3D[]>();
  const hidden = hiddenTiles(stage);
  const plateButtons = new Map<string, {button:Group; glow:MeshStandardMaterial; pressed:boolean}>();
  const rotationGroups = new Map<string, Group>();
  const rotatorByTile = new Map<string, RotatorDefinition>();
  const tilePositions = new Map(stage.tiles.map((tile):[string, Position] => [tile.id, tile.position]));
  for(const rotator of stage.rotators ?? []){
    rotationGroups.set(rotator.id, rotatingBase(scene, rotator, rotatorHandles, dials));
    for(const tile of rotator.tiles) rotatorByTile.set(tile, rotator);
  }
  const sliderByTile = new Map(stage.sliders.map((slider):[string, SliderDefinition] => [slider.tile, slider]));
  const layoutEdges = [...stage.physicalEdges, ...stage.sliders.flatMap((slider):SliderDefinition["connects"] => slider.connects)];
  const tones = stage.look ? looks[stage.look] : palettes;
  const paletteOf = (tile:TileDefinition):Palette => tile.group === "far" ? tones.far : tones.near;
  const exitYaw = stage.illusionLinks.at(-1)?.yaw ?? stage.camera.initialYaw;
  const exitView = new Vector3(Math.sin(exitYaw), 0, Math.cos(exitYaw));
  const lookoutLadders = new Map(stage.ladders.filter(({lower}):boolean => !sliderByTile.has(lower))
    .map((ladder):[string, LadderDefinition] => [ladder.upper, ladder]));
  const edge = TILE_SIZE / 2 - 0.018;
  const corners = [
    new Vector3(-edge, 0.005, -edge), new Vector3(edge, 0.005, -edge),
    new Vector3(edge, 0.005, edge), new Vector3(-edge, 0.005, edge),
  ];
  const outlineShapes = [5, 0, 4, 1].map((side, index):[number, BufferGeometry] =>
    [side, new BufferGeometry().setFromPoints([corners[index], corners[(index + 1) % corners.length]])]);
  const targetSurface = new PlaneGeometry(TILE_SIZE, TILE_SIZE);
  const surfaceMaterial = new MeshBasicMaterial({colorWrite: false, depthWrite: false});

  for(const tile of stage.tiles){
    const group = new Group();
    group.position.set(...tile.position);
    const rotator = rotatorByTile.get(tile.id);
    if(rotator){
      group.position.sub(new Vector3(...rotator.pivot));
      rotationGroups.get(rotator.id)!.add(group);
    }else scene.add(group);
    tileGroups.set(tile.id, group);
    const colors = rotator ? palettes.stair : paletteOf(tile);
    const top = stone(colors.top);
    const outline = new LineBasicMaterial({color: colors.line, transparent: true, opacity: 0.28});
    const edges = new Map<number, Line>();
    if(rotator){
      const neighbors = stage.physicalEdges.flatMap(([a, b]):Position[] => {
        const other = a === tile.id ? b : b === tile.id ? a : undefined;
        const position = other && rotator.tiles.includes(other) ? tilePositions.get(other) : undefined;
        return position ? [position] : [];
      });
      if(neighbors.some((position):boolean => position[1] !== tile.position[1])){
        buildStairTile(group, tile, neighbors, top, surfaces);
        tiles.set(tile.id, {top, outline, edges});
        continue;
      }
    }
    const side = stone(colors.side);
    const slab = block(group, TILE_SIZE, SLAB_HEIGHT, TILE_SIZE, [side, side, top, stone(colors.shade), side, side], 0, -SLAB_HEIGHT / 2, 0);

    for(const [side, shape] of outlineShapes){
      const line = new Line(shape, outline);
      edges.set(side, line);
      group.add(line);
    }
    const surface = new Mesh(targetSurface, surfaceMaterial);
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = 0.007;
    surface.userData.tileId = tile.id;
    group.add(surface);
    surfaces.push(surface);
    tiles.set(tile.id, {slab: slab.geometry, top, outline, edges});

    const slider = sliderByTile.get(tile.id);
    if(slider){
      group.name = `slider:${tile.id}`;
      registerPickable(slab, tile.id, surfaces);
      const accent = sliderHandle(group, slider, surfaces);
      const exit = slider.axis[1] ? stage.illusionLinks.find(({a, b}):boolean => a === tile.id || b === tile.id) : undefined;
      guides.set(tile.id, sliderGuide(scene, group.position, slider, slider.axis[1] ? liftRailYaw(stage, slider, tile.position, exit?.a === tile.id ? exit.aEdge : exit?.bEdge) : 0));
      sliding.set(tile.id, {group, origin: group.position.clone(), axis: new Vector3(...slider.axis), accent, offset: 0, sunk: 0});
    }
  }

  const isDormantHub = ({id, position}:TileDefinition):boolean => {
    const rotator = rotatorByTile.get(id);
    return !!rotator && position[0] === rotator.pivot[0] && position[2] === rotator.pivot[2] && rotator.tiles.some((tile):boolean => hidden.has(tile));
  };
  let goalPortal:ReturnType<typeof portal>|undefined;
  for(const tile of stage.tiles){
    const group = tileGroups.get(tile.id)!;
    const palette = paletteOf(tile);
    const neighbors = layoutEdges.flatMap(([a, b]):string[] => a === tile.id ? [b] : b === tile.id ? [a] : []);
    const directions = stage.tiles.filter((other):boolean => neighbors.includes(other.id))
      .map(({position}):Vector3 => new Vector3(position[0] - tile.position[0], 0, position[2] - tile.position[2]).normalize());
    const lookoutLadder = lookoutLadders.get(tile.id);

    if(tile.id === stage.start){
      plinth(group, palette, 0.38);
      marker(group, 0.249, 0.269, "#857ab0", 0.009);
      marker(group, 0.298, 0.305, "#e5ddef", 0.009);
    } else if(tile.id === stage.goal){
      plinth(group, palette, 0.58);
      const entrance = directions[0] ?? exitView.clone();
      if(entrance.dot(exitView) < 0.35){
        entrance.cross(up);
        if(entrance.dot(exitView) < 0) entrance.negate();
      }
      goalPortal = portal(group, stage.goalYaw ?? Math.atan2(entrance.x, entrance.z));
      registerPickable(goalPortal.group, tile.id, surfaces);
    } else if(isDormantHub(tile)){
      // 팔이 숨은 회랑의 중심 칸은 장식 없이 둔다. 숨은 팔 쪽으로 화분이 놓이면 팔이 있다는 힌트가 되기 때문이다.
    } else if(stage.plates?.some((plate):boolean => plate.tile === tile.id)){
      const visual = plateButton(group);
      registerPickable(visual.button, tile.id, surfaces);
      plateButtons.set(tile.id, {...visual, pressed: false});
    } else if(lookoutLadder){
      lookoutSupport(group, palette, lookoutLadder);
      block(group, 0.56, 0.14, 0.58, stone(palette.trim), 0.79, -0.325, -0.18);
      leaves.push(planter(group, palette, 0.88, -0.255, -0.18));
    } else if(!sliderByTile.has(tile.id) && directions.length === 2 && Math.abs(directions[0].dot(directions[1])) < 0.4){
      pier(group, palette, tile.group === "far" ? 1.08 : 1.9);
      const opensRight = directions[0].x + directions[1].x < 0;
      const x = opensRight ? 0.94 : -0.28;
      const z = -(directions[0].z + directions[1].z) * (opensRight ? 0.1 : 0.92);
      block(group, 0.59, 0.14, 0.59, stone(palette.trim), x * 0.9, -0.325, z * 0.9);
      leaves.push(planter(group, palette, x, -0.255, z));
    }
  }

  const ladderGroups = stage.ladders.map((ladder):{ladder:LadderDefinition; group:Group} => ({ladder, group: buildLadder(scene, ladder)}));
  const waterfalls = (stage.waterfalls ?? []).map(({tile, direction}):CanvasTexture => waterfall(tileGroups.get(tile)!, direction));
  for(const slider of stage.sliders) setSliderOffset(slider.tile, slider.initialOffset ?? slider.distance);
  const water = stage.look === "reservoir" || stage.look === "dock" ? waterSurface(scene, stage, stage.look === "dock" ? "#5f8c96" : "#7fb8c4") : undefined;
  if(stage.look === "dome") domeFrame(scene, stage);
  for(const {kind, tile, position} of stage.ornaments ?? []){
    if(kind === "post") mooringPosts(tileGroups.get(tile!)!);
    else if(kind === "telescope") telescope(tileGroups.get(tile!)!);
    else if(kind === "flower") moonFlowers(tileGroups.get(tile!)!);
    else if(kind === "crystal") starCrystal(tileGroups.get(tile!)!);
    else abyssPit(scene, position!, TILE_SIZE * 2.3);
  }

  const railMarker = stone("#69a696");
  const railMarkedSides = new Set<string>();
  for(const slider of stage.sliders){
    if(Math.abs(slider.axis[1]) > 0.5) continue;
    const axis = new Vector3(...slider.axis);
    for(const {offset, edges} of [{offset: 0, edges: slider.connects}, ...slider.docks ?? []]){
      for(const [a, b] of edges){
        for(const [id, toward] of [[a, b], [b, a]]){
          if(rotatorByTile.has(id)) continue;
          const group = tileGroups.get(id)!;
          const direction = new Vector3(...tilePositions.get(toward)!).sub(new Vector3(...tilePositions.get(id)!));
          direction.addScaledVector(axis, id === slider.tile ? -offset : offset).setY(0).normalize();
          const side = id + ":" + Math.atan2(direction.x, direction.z).toFixed(4);
          if(railMarkedSides.has(side)) continue;
          railMarkedSides.add(side);
          const tangent = new Vector3(-direction.z, 0, direction.x);
          for(const lateral of [-0.23, 0.23]){
            const pin = direction.clone().multiplyScalar(0.49).addScaledVector(tangent, lateral);
            const mark = block(group, 0.125, 0.008, 0.045, railMarker, pin.x, MARK_CLEARANCE, pin.z);
            mark.rotation.y = Math.atan2(direction.x, direction.z);
            mark.castShadow = false;
            railPins.set(slider.tile, [...railPins.get(slider.tile) ?? [], mark]);
          }
        }
      }
    }
  }
  const seamMarks = new Map<IllusionLink, SeamMark>();
  const endFaceCounts = new Map<BoxGeometry["groups"][number], number>();
  // 같은 착시로 이어지는 두 변만 같은 색을 띤다. 한 변을 여러 착시가 함께 쓰면 착시마다 변과 나란한 줄을 하나씩 긋는다.
  const markedEdges = new Map<string, {group:Group; direction:Vector3; links:IllusionLink[]}>();
  // 같은 두 대상(회랑은 회랑 전체, 그 밖은 발판)을 잇는 착시는 어느 팔로 이어지든 한 연결이므로 같은 색을 쓴다.
  const pairKey = ({a, b}:IllusionLink):string => [a, b].map((id):string => rotatorByTile.get(id)?.id ?? id).sort().join("|");
  const pairColors = [...new Set(stage.illusionLinks.map(pairKey))];
  stage.illusionLinks.forEach((link):void => {
    const {a, b, aEdge, bEdge} = link;
    const idle = new Color(seamPalette[pairColors.indexOf(pairKey(link)) % seamPalette.length]);
    const idleColor = "#" + idle.getHexString();
    const activeColor = "#" + idle.clone().lerp(new Color("#ffffff"), 0.5).getHexString();
    // 같은 색 연결은 재질도 함께 써서, 어느 쪽이 이어지든 표식 전체가 함께 밝아진다.
    const material = [...seamMarks.values()].find(({key}):boolean => key === pairKey(link))?.material ?? new MeshStandardMaterial({color: idleColor, emissive: activeColor, roughness: 0.8});
    const endFaces:BoxGeometry["groups"] = [];
    const edges:Line[] = [];
    seamMarks.set(link, {material, idleColor, activeColor, endFaces, edges, key: pairKey(link)});
    for(const [id, position] of [[a, aEdge], [b, bEdge]] as const){
      const center = tilePositions.get(id);
      const group = tileGroups.get(id);
      if(!center || !group) continue;
      const direction = new Vector3(position[0] - center[0], 0, position[2] - center[2]).normalize();
      // BoxGeometry의 그룹 0/1은 X면, 4/5는 Z면이다.
      const side = Math.abs(direction.x) > Math.abs(direction.z) ? (direction.x > 0 ? 0 : 1) : (direction.z > 0 ? 4 : 5);
      const endFace = tiles.get(id)?.slab?.groups[side];
      const outlineEdge = tiles.get(id)?.edges.get(side);
      if(outlineEdge) edges.push(outlineEdge);
      if(endFace){
        endFaces.push(endFace);
        endFaceCounts.set(endFace, endFace.count);
      }
      const key = id + ":" + side;
      const marked = markedEdges.get(key);
      if(marked) marked.links.push(link);
      else markedEdges.set(key, {group, direction, links: [link]});
    }
  });
  for(const {group, direction, links} of markedEdges.values()){
    const place = (link:IllusionLink, depth:number, length:number, width:number):void => {
      const pin = direction.clone().multiplyScalar(TILE_SIZE * depth);
      const mark = block(group, length, 0.008, width, seamMarks.get(link)!.material, pin.x, MARK_CLEARANCE, pin.z);
      mark.rotation.y = Math.atan2(direction.x, direction.z);
      mark.castShadow = false;
      mark.receiveShadow = false;
    };
    // 같은 색 연결만 지나는 변은 한 줄짜리 표식으로 그린다.
    if(new Set(links.map(pairKey)).size === 1){
      // 변 길이의 대부분을 덮는 띠와, 안쪽으로 짧아지는 두 줄로 그 변을 가리킨다.
      for(const [depth, length, width] of [[0.44, 0.86, 0.055], [0.36, 0.2, 0.06], [0.3, 0.1, 0.05]]) place(links[0], depth, length, width);
    }else links.forEach((link, row):void => place(link, 0.45 - row * 0.075, 0.86, 0.05));
  }

  // 누름판마다 드러낼 장면 조각: 타일, 운반 발판의 레일과 도킹 표식, 팔이 숨은 회랑의 다이얼,
  // 숨은 칸에 걸린 사다리, 중심 칸까지 숨은 회랑의 받침 기둥 전체.
  const risers = new Map<string, Riser[]>();
  // 고정 발판을 여러 칸 드러내는 누름판은 새 땅이 솟아오르는 것이라 더 깊은 곳에서 더 천천히 올라온다.
  const risings = new Map<string, {depth:number; time:number}>();
  for(const {tile: plate, reveals} of stage.plates ?? []){
    const parts = new Set<Object3D>();
    const list:Riser[] = [];
    const add = (object:Object3D|undefined, slider?:SliderVisual, still?:boolean, needs?:readonly string[]):void => {
      if(!object || parts.has(object)) return;
      parts.add(object);
      list.push({object, base: object.position.y, slider, still, needs});
    };
    for(const id of reveals){
      const rotator = rotatorByTile.get(id);
      if(rotator && reveals.includes(rotator.tiles[0])){
        add(rotationGroups.get(rotator.id)?.parent ?? undefined);
        continue;
      }
      add(tileGroups.get(id), sliding.get(id));
      add(guides.get(id));
      // 숨은 발판 자신에 붙은 도킹 표식은 발판과 함께 움직인다. 이웃 고정 발판에 붙은 표식은 함께 솟아오르면
      // 바닥을 뚫고 올라오는 것처럼 보여, 제자리에 있다가 솟아오르기가 끝날 때 나타나게 한다.
      for(const pin of railPins.get(id) ?? []) if(!reveals.some((tile):boolean => tileGroups.get(tile) === pin.parent)) add(pin, undefined, true);
      if(rotator) add(dials.get(rotator.id)?.mount);
    }
    // 사다리는 양 끝 발판이 모두 드러날 때 함께 솟는다. 한쪽 끝만 드러낸 누름판으로 먼저 나타나면 허공에 걸린 사다리가 보인다(7-3).
    for(const {ladder, group} of ladderGroups){
      if(!reveals.includes(ladder.upper) && !reveals.includes(ladder.lower)) continue;
      add(group, undefined, false, stage.plates?.filter((other):boolean => other.reveals.includes(ladder.upper) || other.reveals.includes(ladder.lower)).map((other):string => other.tile));
    }
    risers.set(plate, list);
    const land = reveals.filter((id):boolean => !rotatorByTile.has(id) && !sliderByTile.has(id)).length >= 3;
    risings.set(plate, land ? {depth: 6.5, time: 2.3} : {depth: 2.6, time: 1.15});
  }
  const rising = new Map<string, number>();
  const pressedPlates = new Set<string>();
  const waits = (riser:Riser):boolean => riser.needs?.some((plate):boolean => !pressedPlates.has(plate)) ?? false;

  function sink(riser:Riser, depth:number):void{
    if(riser.still) return;
    if(riser.slider){
      riser.slider.sunk = depth;
      placeSlider(riser.slider);
    }else riser.object.position.y = riser.base - depth;
  }

  // pressed가 거짓이면 드러난 조각을 즉시 감추고 버튼을 올린다. 참이면 아래에서 솟아오르게 한다.
  function setPlate(tile:string, pressed:boolean, instant:boolean):void{
    const visual = plateButtons.get(tile);
    if(visual){
      visual.pressed = pressed;
      visual.button.position.y = pressed ? -0.075 : 0;
    }
    if(pressed) pressedPlates.add(tile);
    else pressedPlates.delete(tile);
    for(const riser of risers.get(tile) ?? []){
      if(pressed && waits(riser)) continue;
      riser.object.visible = pressed && (instant || !riser.still);
      sink(riser, pressed && !instant ? risings.get(tile)!.depth : 0);
    }
    if(pressed && !instant) rising.set(tile, -1);
    else rising.delete(tile);
  }
  for(const {tile} of stage.plates ?? []) setPlate(tile, false, true);

  function placeSlider(visual:SliderVisual):void{
    visual.group.position.copy(visual.origin).addScaledVector(visual.axis, visual.offset);
    visual.group.position.y -= visual.sunk;
    visual.group.updateMatrixWorld(true);
  }

  function setSliderOffset(tile:string, offset:number):void{
    const visual = sliding.get(tile);
    if(!visual || visual.offset === offset) return;
    visual.offset = offset;
    placeSlider(visual);
  }

  function setRotatorAngle(id:string, yaw:number):void{
    const group = rotationGroups.get(id);
    if(!group || group.rotation.y === yaw) return;
    group.rotation.y = yaw;
    group.updateMatrixWorld(true);
  }

  let alignedLinks:readonly IllusionLink[] = [];
  let nearLinks:ReadonlyMap<IllusionLink, number> = new Map();
  function setFeedback(hovered:string|null, path:readonly string[], activeLinks:readonly IllusionLink[], activeSlider:string|null = null, nearness:ReadonlyMap<IllusionLink, number> = new Map()):void{
    alignedLinks = activeLinks;
    nearLinks = nearness;
    for(const [id, {top, outline}] of tiles){
      const selected = id === hovered || id === activeSlider;
      const queued = path.includes(id);
      top.emissive.set(selected ? "#fbebc4" : "#f9d9bc");
      top.emissiveIntensity = selected ? 0.31 : queued ? 0.125 : 0;
      outline.opacity = selected ? 0.67 : queued ? 0.49 : 0.28;
    }
    for(const [id, visual] of sliding){
      visual.accent.emissiveIntensity = id === activeSlider ? 0.42 : id === hovered ? 0.21 : visual.offset === 0 ? 0.14 : 0.05;
    }
    for(const [face, count] of endFaceCounts) face.count = count;
    for(const {edges} of seamMarks.values()) for(const edge of edges) edge.visible = true;
    // 이어진 착시의 표식은 감추지 않고 밝은 색으로 깜박인다. 외곽선만 감춰 두 변이 한 길처럼 보이게 한다.
    for(const [link, {material, idleColor, activeColor, endFaces, edges, key}] of seamMarks){
      const aligned = activeLinks.includes(link);
      if(aligned) for(const edge of edges) edge.visible = false;
      if(!aligned && activeLinks.some((other):boolean => seamMarks.get(other)?.key === key)) continue;
      material.color.set(aligned ? activeColor : idleColor);
      // 이음매가 열리면 단면이 뒤쪽 발판의 윗면을 가리지 않게 한다.
      if(aligned) for(const face of endFaces) face.count = 0;
    }
  }

  function update(time:number, complete:boolean):void{
    for(const map of waterfalls) map.offset.y = time * 0.7;
    if(water) water.offset.set(time * 0.012, time * 0.02);
    for(const [tile, started] of rising){
      if(started < 0){
        rising.set(tile, time);
        continue;
      }
      const {depth, time: duration} = risings.get(tile)!;
      const progress = Math.min(1, (time - started) / duration);
      // 끝에서 살짝 넘쳤다가 자리를 잡는다.
      const eased = 1 + 2.2 * Math.pow(progress - 1, 3) + 1.2 * Math.pow(progress - 1, 2);
      for(const riser of risers.get(tile) ?? []){
        if(waits(riser)) continue;
        sink(riser, progress >= 1 ? 0 : depth * (1 - eased));
        if(progress >= 1) riser.object.visible = true;
      }
      if(progress >= 1) rising.delete(tile);
    }
    for(const {glow, pressed} of plateButtons.values()) glow.emissiveIntensity = pressed ? 0 : 0.35 + Math.sin(time * 2.4) * 0.15;
    // 평소에도 천천히 숨 쉬듯 빛나고, 시점이 맞아 갈수록 밝아진다. 같은 색 연결은 가장 가까운 쪽을 따른다.
    const glow = new Map<MeshStandardMaterial, {aligned:boolean; near:number}>();
    for(const [link, {material}] of seamMarks){
      const state = glow.get(material) ?? {aligned: false, near: 0};
      glow.set(material, {aligned: state.aligned || alignedLinks.includes(link), near: Math.max(state.near, nearLinks.get(link) ?? 0)});
    }
    for(const [material, {aligned, near}] of glow) material.emissiveIntensity = aligned ? 0.66 + Math.sin(time * 4.3) * 0.19 : 0.2 + Math.sin(time * 1.7) * 0.07 + near * 0.42;
    const delta = Math.min(0.1, Math.max(0, time - lastTime));
    lastTime = time;
    for(const [id, dial] of dials){
      // 여행자가 올라선 회랑의 다이얼은 좁아지고 짙어지며 문양이 사라진다. 내려서면 되돌아온다.
      const target = id === occupiedRotator ? 1 : 0;
      dial.amount = occupiedStill ? target : target + (dial.amount - target) * Math.exp(-delta * 14);
      const amount = dial.amount * dial.amount * (3 - 2 * dial.amount);
      const radius = 1 - amount * 0.28;
      dial.head.scale.set(radius, 1, radius);
      dial.face.color.set("#306d65").lerp(dialShade, amount * 0.7);
      dial.glyph.opacity = 1 - amount;
      dial.glyph.visible = amount < 0.99;
    }
    leaves.forEach((crown, index):void => {
      crown.rotation.z = Math.sin(time * 1.35 + index * 1.3) * 0.065;
    });
    if(goalPortal) goalPortal.interior.emissiveIntensity = complete ? 0.6 + Math.sin(time * 4) * 0.12 : 0.28;
  }

  let occupiedRotator:string|undefined;
  let occupiedStill = false;
  let lastTime = 0;
  function setOccupied(tile:string, still:boolean):void{
    occupiedRotator = rotatorByTile.get(tile)?.id;
    occupiedStill = still;
  }

  return {scene, surfaces, rotatorHandles, exit: goalPortal!.exit, setSliderOffset, setRotatorAngle, setFeedback, setOccupied, setPlate, update};
}
