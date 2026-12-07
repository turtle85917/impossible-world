import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineLoop,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import {TILE_SIZE, type IllusionLink, type LadderDefinition, type Position, type SliderDefinition, type StageDefinition, type TileDefinition} from "./stage";

const SLAB_HEIGHT = 0.27;
const MARK_CLEARANCE = 0.01;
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
};

type Palette = typeof palettes.near;

interface SliderVisual{
  group:Group;
  origin:Vector3;
  axis:Vector3;
  accent:MeshStandardMaterial;
  offset:number;
}

interface SeamMark{
  material:MeshStandardMaterial;
  idleColor:string;
  activeColor:string;
  endFaces:BoxGeometry["groups"];
}

interface StageScene{
  scene:Scene;
  surfaces:Object3D[];
  setSliderOffset(tile:string, offset:number):void;
  setFeedback(hovered:string|null, path:readonly string[], activeLinks:readonly IllusionLink[], activeSlider?:string|null):void;
  update(time:number, complete:boolean):void;
}

const stone = (color:string):MeshStandardMaterial => new MeshStandardMaterial({color, roughness: 0.85});
const paint = (color:string):MeshBasicMaterial => new MeshBasicMaterial({color});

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

function sliderHandle(parent:Group, vertical:boolean, surfaces:Object3D[], tile:string):MeshStandardMaterial{
  const handle = new Group();
  parent.add(handle);
  const face = new Group();
  face.position.y = vertical ? -0.11 : -0.135;
  // 옆면 손잡이가 가로 발판의 도킹면을 침범하지 않게 한다.
  if(!vertical) face.rotation.y = Math.PI / 2;
  handle.add(face);
  const base = stone(vertical ? "#926028" : "#255c58");
  const accent = stone(vertical ? "#d8984b" : "#488e85");
  accent.emissive.copy(accent.color);
  block(face, vertical ? 0.42 : 0.69, vertical ? 0.37 : 0.22, 0.075, base, 0, 0, 0.614);
  const sideAccent = block(face, vertical ? 0.34 : 0.62, vertical ? 0.29 : 0.16, 0.025, accent, 0, 0, 0.66);
  block(handle, 0.61, 0.024, 0.3, base, 0, 0.013, 0.26);
  const deckAccent = block(handle, 0.53, 0.012, 0.234, accent, 0, 0.03, 0.26);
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
  handle.add(deckIcon);
  registerPickable(handle, tile, surfaces);
  return accent;
}

function sliderGuide(scene:Scene, origin:Vector3, slider:SliderDefinition):void{
  const guide = new Group();
  guide.position.copy(origin);
  scene.add(guide);
  if(Math.abs(slider.axis[1]) > 0.5){
    const rail = stone("#a17a58");
    const stop = stone("#f0c27f");
    const end = slider.distance * slider.axis[1];
    for(const x of [-0.46, 0.46]){
      block(guide, 0.066, Math.abs(end) + 0.34, 0.066, rail, x, end / 2 - 0.12, 0.69);
      for(const y of [-0.19, end - 0.19]) block(guide, 0.135, 0.115, 0.13, stop, x, y, 0.69);
    }
    block(guide, 1.05, 0.10, 0.19, rail, 0, -0.36, 0.65);
    return;
  }

  guide.rotation.y = Math.atan2(-slider.axis[2], slider.axis[0]);
  const rail = stone("#817d9b");
  const stop = stone("#80b1aa");
  for(const z of [-0.34, 0.34]){
    block(guide, slider.distance + 0.89, 0.095, 0.095, rail, slider.distance / 2, -0.326, z);
    for(const x of [-0.37, slider.distance + 0.37]) block(guide, 0.12, 0.134, 0.155, stop, x, -0.326, z);
  }
  block(guide, 0.17, 0.12, 0.84, rail, 0.08, -0.412, 0);
}

function buildLadder(scene:Scene, ladder:LadderDefinition):void{
  const group = new Group();
  group.name = "ladder";
  group.position.set(...ladder.bottom);
  group.rotation.y = ladder.heading;
  group.translateZ(0.21);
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

function portal(parent:Object3D, yaw:number):{group:Group; door:MeshStandardMaterial; emblem:Mesh<PlaneGeometry, MeshBasicMaterial>}{
  const group = new Group();
  group.position.set(-Math.sin(yaw) * 0.39, 0.042, -Math.cos(yaw) * 0.39);
  group.rotation.y = yaw;
  parent.add(group);

  block(group, 1.07, 0.085, 0.38, stone("#f6d8bb"), 0, -0.001, 0.01);
  arch(group, 0.97, 1.3, 0.31, "#b97c65", -0.17);
  arch(group, 0.94, 1.3, 0.045, "#f0c8a4", 0.14);
  arch(group, 0.76, 1.159, 0.033, "#9c695c", 0.185);
  arch(group, 0.65, 1.067, 0.013, "#2f464a", 0.218);
  const door = arch(group, 0.535, 0.992, 0.009, "#3e6262", 0.231).material;
  door.emissive.set("#71dfb6");
  door.emissiveIntensity = 0.045;

  const slat = stone("#304e54");
  for(let i = -2; i <= 2; i++){
    block(group, 0.012, 0.66 + (2 - Math.abs(i)) * 0.045, 0.012, slat, i * 0.088, 0.34, 0.246);
  }

  const emblem = new Mesh(new PlaneGeometry(0.132, 0.132), paint("#e9c784"));
  emblem.rotation.z = Math.PI / 4;
  emblem.position.set(0, 0.68, 0.254);
  group.add(emblem);
  const center = new Mesh(new PlaneGeometry(0.046, 0.046), paint("#3e6262"));
  center.position.z = 0.001;
  emblem.add(center);

  return {group, door, emblem};
}

export function createStageScene(stage:StageDefinition):StageScene{
  const scene = new Scene();
  const surfaces:Object3D[] = [];
  const tiles = new Map<string, {slab:BoxGeometry; top:MeshStandardMaterial; outline:LineBasicMaterial}>();
  const sliding = new Map<string, SliderVisual>();
  const leaves:Group[] = [];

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
  const sliderByTile = new Map(stage.sliders.map((slider):[string, SliderDefinition] => [slider.tile, slider]));
  const layoutEdges = [...stage.physicalEdges, ...stage.sliders.flatMap((slider):SliderDefinition["connects"] => slider.connects)];
  const paletteOf = (tile:TileDefinition):Palette => tile.group === "far" ? palettes.far : palettes.near;
  const alignedView = new Vector3(Math.sin(stage.camera.alignedYaw), 0, Math.cos(stage.camera.alignedYaw));
  const edge = TILE_SIZE / 2 - 0.018;
  const outlineShape = new BufferGeometry().setFromPoints([
    new Vector3(-edge, 0.005, -edge), new Vector3(edge, 0.005, -edge),
    new Vector3(edge, 0.005, edge), new Vector3(-edge, 0.005, edge),
  ]);
  const targetSurface = new PlaneGeometry(TILE_SIZE, TILE_SIZE);
  const surfaceMaterial = new MeshBasicMaterial({colorWrite: false, depthWrite: false});

  for(const tile of stage.tiles){
    const group = new Group();
    group.position.set(...tile.position);
    scene.add(group);
    tileGroups.set(tile.id, group);
    const colors = paletteOf(tile);
    const top = stone(colors.top);
    const side = stone(colors.side);
    const slab = block(group, TILE_SIZE, SLAB_HEIGHT, TILE_SIZE, [side, side, top, stone(colors.shade), side, side], 0, -SLAB_HEIGHT / 2, 0);

    const outline = new LineBasicMaterial({color: colors.line, transparent: true, opacity: 0.28});
    group.add(new LineLoop(outlineShape, outline));
    const surface = new Mesh(targetSurface, surfaceMaterial);
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = 0.007;
    surface.userData.tileId = tile.id;
    group.add(surface);
    surfaces.push(surface);
    tiles.set(tile.id, {slab: slab.geometry, top, outline});

    const slider = sliderByTile.get(tile.id);
    if(slider){
      group.name = `slider:${tile.id}`;
      registerPickable(slab, tile.id, surfaces);
      const accent = sliderHandle(group, Math.abs(slider.axis[1]) > 0.5, surfaces, tile.id);
      sliderGuide(scene, group.position, slider);
      sliding.set(tile.id, {group, origin: group.position.clone(), axis: new Vector3(...slider.axis), accent, offset: 0});
    }
  }

  let goalPortal:ReturnType<typeof portal>|undefined;
  for(const tile of stage.tiles){
    const group = tileGroups.get(tile.id)!;
    const palette = paletteOf(tile);
    const neighbors = layoutEdges.flatMap(([a, b]):string[] => a === tile.id ? [b] : b === tile.id ? [a] : []);
    const directions = stage.tiles.filter((other):boolean => neighbors.includes(other.id))
      .map(({position}):Vector3 => new Vector3(position[0] - tile.position[0], 0, position[2] - tile.position[2]).normalize());

    if(tile.id === stage.start){
      plinth(group, palette, 0.38);
      marker(group, 0.249, 0.269, "#857ab0", 0.009);
      marker(group, 0.298, 0.305, "#e5ddef", 0.009);
    } else if(tile.id === stage.goal){
      plinth(group, palette, 0.58);
      const entrance = directions[0] ?? alignedView.clone();
      if(entrance.dot(alignedView) < 0.35){
        entrance.cross(up);
        if(entrance.dot(alignedView) < 0) entrance.negate();
      }
      goalPortal = portal(group, Math.atan2(entrance.x, entrance.z));
      registerPickable(goalPortal.group, tile.id, surfaces);
    } else if(!sliderByTile.has(tile.id) && directions.length === 2 && Math.abs(directions[0].dot(directions[1])) < 0.4){
      pier(group, palette, tile.group === "far" ? 1.08 : 1.9);
      const opensRight = directions[0].x + directions[1].x < 0;
      const x = opensRight ? 0.94 : -0.28;
      const z = -(directions[0].z + directions[1].z) * (opensRight ? 0.1 : 0.92);
      block(group, 0.59, 0.14, 0.59, stone(palette.trim), x * 0.9, -0.325, z * 0.9);
      leaves.push(planter(group, palette, x, -0.255, z));
    }
  }

  if(stage.ladder) buildLadder(scene, stage.ladder);
  for(const slider of stage.sliders) setSliderOffset(slider.tile, slider.distance);

  const tilePositions = new Map(stage.tiles.map((tile):[string, Position] => [tile.id, tile.position]));
  const seamMarks = new Map<IllusionLink, SeamMark>();
  const endFaceCounts = new Map<BoxGeometry["groups"][number], number>();
  for(const link of stage.illusionLinks){
    const {a, b, aEdge, bEdge} = link;
    const atLift = [a, b].some((tile):boolean => Boolean(sliderByTile.get(tile)?.axis[1]));
    const idleColor = atLift ? "#7c9b86" : "#caa876";
    const activeColor = atLift ? "#b9ffdd" : "#ffe3a1";
    const material = new MeshStandardMaterial({color: idleColor, emissive: activeColor, roughness: 0.8});
    const endFaces:BoxGeometry["groups"] = [];
    seamMarks.set(link, {material, idleColor, activeColor, endFaces});
    for(const [id, position] of [[a, aEdge], [b, bEdge]] as const){
      const center = tilePositions.get(id);
      const group = tileGroups.get(id);
      if(!center || !group) continue;
      const direction = new Vector3(position[0] - center[0], 0, position[2] - center[2]).normalize();
      // BoxGeometry의 그룹 0/1은 X면, 4/5는 Z면이다.
      const side = Math.abs(direction.x) > Math.abs(direction.z) ? (direction.x > 0 ? 0 : 1) : (direction.z > 0 ? 4 : 5);
      const endFace = tiles.get(id)?.slab.groups[side];
      if(endFace){
        endFaces.push(endFace);
        endFaceCounts.set(endFace, endFace.count);
      }
      const cross = new Vector3(-direction.z, 0, direction.x);
      for(const index of [-1, 0, 1]){
        const pin = direction.clone().multiplyScalar(TILE_SIZE * 0.41).addScaledVector(cross, index * 0.17);
        const mark = block(group, index === 0 ? 0.083 : 0.033, 0.006, 0.027, material, pin.x, MARK_CLEARANCE, pin.z);
        mark.rotation.y = Math.atan2(direction.x, direction.z);
        mark.castShadow = false;
        mark.receiveShadow = false;
      }
    }
  }

  function setSliderOffset(tile:string, offset:number):void{
    const visual = sliding.get(tile);
    if(!visual || visual.offset === offset) return;
    visual.offset = offset;
    visual.group.position.copy(visual.origin).addScaledVector(visual.axis, offset);
    visual.group.updateMatrixWorld(true);
  }

  let alignedLinks:readonly IllusionLink[] = [];
  function setFeedback(hovered:string|null, path:readonly string[], activeLinks:readonly IllusionLink[], activeSlider:string|null = null):void{
    alignedLinks = activeLinks;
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
    for(const [link, {material, idleColor, activeColor, endFaces}] of seamMarks){
      const aligned = activeLinks.includes(link);
      material.color.set(aligned ? activeColor : idleColor);
      // 이음매가 열리면 단면이 뒤쪽 발판의 윗면을 가리지 않게 한다.
      if(aligned) for(const face of endFaces) face.count = 0;
    }
  }

  function update(time:number, complete:boolean):void{
    for(const [link, {material}] of seamMarks){
      material.emissiveIntensity = alignedLinks.includes(link) ? 0.66 + Math.sin(time * 4.3) * 0.19 : 0.07;
    }
    leaves.forEach((crown, index):void => {
      crown.rotation.z = Math.sin(time * 1.35 + index * 1.3) * 0.065;
    });
    if(goalPortal){
      goalPortal.door.emissiveIntensity = complete ? 0.85 + Math.sin(time * 4) * 0.18 : 0.042;
      goalPortal.emblem.rotation.z = Math.PI / 4 + (complete ? Math.sin(time * 3) * 0.12 : 0);
    }
  }

  return {scene, surfaces, setSliderOffset, setFeedback, update};
}
