import {Light, Line, MathUtils, Mesh, OrthographicCamera, Raycaster, Vector2, Vector3, WebGLRenderer} from "three";
import {createAudio, type AudioVolumes} from "./audio";
import {createCharacter} from "./character";
import {bindInput, type HudAction, type SlideAxis} from "./input";
import {areEndpointsDocked, canProjectIllusion, findRoute, getIllusionAlignment, getShiftedIllusionLink} from "./navigation";
import {createStageScene} from "./scene";
import {levels, playableCount, type Level} from "./levels";
import {showSelection} from "./selection";
import {toggleFullscreen} from "./fullscreen";
import {createSettings} from "./settings";
import {cameraFocus, cameraZoom, darkLooks, getTilePosition, hiddenTiles, rotatorYaw, TILE_SIZE, type IllusionLink, type RotatorDefinition, type SliderDefinition, type StageDefinition} from "./stage";
import {Walker} from "./walk";
import {createHud, tutorialSteps, type ClearStats, type ScreenPoint, type TutorialCue} from "./tutorial";
import "./style.css";

const viewport = document.querySelector<HTMLElement>("#viewport")!;
const message = document.querySelector<HTMLElement>("#stage-message")!;
const announcement = document.querySelector<HTMLElement>("#tutorial-announcement")!;
const hud = createHud(document.querySelector<HTMLCanvasElement>("#hud")!);
const volumePreference = "foldline.volume.v1";
const tutorialCompletion = "foldline.tutorial.v1";
const unlockedPreference = "foldline.unlocked.v2";
const roomPreference = "foldline.room.v6.";
const speedPreference = "foldline.speed.v1";
const audio = createAudio();
let fastWalk = readPreference(speedPreference) === "2";
function volume(value:unknown, fallback:number):number{
  return typeof value === "number" && Number.isFinite(value) ? MathUtils.clamp(value, 0, 1) : fallback;
}
let volumes:AudioVolumes;
try {
  const saved = JSON.parse(readPreference(volumePreference) ?? "null");
  volumes = {master: volume(saved?.master, readPreference("foldline.sound") === "off" ? 0 : 1), bgm: volume(saved?.bgm, 1), sfx: volume(saved?.sfx, 1)};
} catch {
  volumes = {master: 1, bgm: 1, sfx: 1};
}
audio.setVolumes(volumes);
function playEffect(name:"button"|"locked"):void{
  void audio.enable().then(():void => audio.effect(name));
}
const settings = createSettings(volumes, (next):void => {
  volumes = next;
  audio.setVolumes(next);
  savePreference(volumePreference, JSON.stringify(next));
}, ():void => playEffect("button"));

function readPreference(key:string):string|null{
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function savePreference(key:string, value:string):void{
  try {
    localStorage.setItem(key, value);
  } catch {
    // 저장소를 사용할 수 없어도 현재 플레이에는 바로 반영한다.
  }
}

interface SlideControl{
  slider:SliderDefinition;
  axis:SlideAxis;
  base:Vector3;
  direction:Vector3;
  target:number;
}

function makeRenderer():WebGLRenderer|undefined{
  try {
    return new WebGLRenderer({alpha: true, antialias: true});
  } catch(error){
    console.error(error);
    message.textContent = "3D 화면을 열 수 없어요. 브라우저에서 WebGL 2를 사용할 수 있는지 확인해 주세요.";
    hud.resize(viewport.clientWidth, viewport.clientHeight, window.devicePixelRatio || 1);
    hud.draw({message: message.textContent, resetDisabled: true});
  }
}

// carried: 앞 구역까지 쌓인 기록. 여러 구역 레벨은 완료 창에 레벨 전체 기록을 보여 준다.
function play(renderer:WebGLRenderer, level:Level, room:number, onSelect:()=>void, onNext?:()=>void, onRoomExit?:(stats:ClearStats)=>void, carried:ClearStats = {time: 0, interactions: 0, walks: 0}):()=>void{
  const stage:StageDefinition = level.rooms?.[room] ?? level.stage!;
  audio.setTheme(level.theme);
  const tutorial = level.id === "tutorial";
  const stageName = level.name;
  const roomProgress = level.rooms ? `구역 ${room + 1} / ${level.rooms.length}` : undefined;
  const {scene, surfaces, rotatorHandles, setFeedback, setOccupied, setSliderOffset, setRotatorAngle, setPlate, update, exit} = createStageScene(stage);
  const character = createCharacter();
  const listeners = new AbortController();
  const options = {signal: listeners.signal};
  scene.add(character.root);
  for(const child of scene.children){
    if(child instanceof Light) child.layers.enable(1);
  }

  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", stageName + " 게임판");
  canvas.dataset.stage = level.id;
  if(roomProgress) canvas.dataset.room = String(room + 1);
  else delete canvas.dataset.room;
  viewport.parentElement!.dataset.theme = level.theme;
  if(stage.look) viewport.parentElement!.dataset.look = stage.look;
  else delete viewport.parentElement!.dataset.look;
  canvas.setAttribute("aria-describedby", "keyboard-help");
  viewport.append(canvas);
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true;

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const focus = new Vector3(...stage.camera.focus);
  // 누름판으로 땅이 드러나면 회전 중심이 드러난 부분의 중심으로 부드럽게 옮겨 간다.
  const mapFocus = new Vector3(...stage.camera.focus);
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const walker = new Walker(stage);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const markerProjection = new Vector3();
  const projectionStart = new Vector3();
  const projectionEnd = new Vector3();
  const offsets = new Map<string, number>();
  const sliderControls = new Map<string, SlideControl>();
  const rotators = stage.rotators ?? [];
  const rotationTargets = new Map<string, number>();
  for(const rotator of rotators){
    offsets.set(rotator.id, rotator.initialYaw);
    rotationTargets.set(rotator.id, rotator.initialYaw);
    setRotatorAngle(rotator.id, rotator.initialYaw);
  }

  for(const slider of stage.sliders){
    const axis = slider.axis[1] ? "vertical" : "horizontal";
    const initial = slider.initialOffset ?? slider.distance;
    const direction = new Vector3(...slider.axis);
    const base = new Vector3(...getTilePosition(stage, slider.tile)).addScaledVector(direction, -initial);
    sliderControls.set(slider.tile, {slider, axis, base, direction, target: initial});
    offsets.set(slider.tile, initial);
    setSliderOffset(slider.tile, initial);
  }

  const horizontal = [...sliderControls.values()].find(({axis}):boolean => axis === "horizontal");
  const vertical = [...sliderControls.values()].find(({axis}):boolean => axis === "vertical");
  const liftLink = stage.illusionLinks.find(({a, b}):boolean => a === vertical?.slider.tile || b === vertical?.slider.tile);
  const entryLink = stage.illusionLinks.find((link):boolean => link !== liftLink);
  const liftLadder = stage.ladders.find(({lower}):boolean => lower === vertical?.slider.tile);
  const lookoutLadder = stage.ladders.find((ladder):boolean => ladder !== liftLadder);
  let grabbed:{control:SlideControl; initial:number; previous:number; axis:Vector2}|undefined;
  let yaw = stage.camera.initialYaw;
  let targetYaw = yaw;
  let width = 1;
  let height = 1;
  let connected:IllusionLink[] = [];
  const nearness = new Map<IllusionLink, number>();
  let audibleLinks:readonly IllusionLink[] = [];
  let audibleDocks:Set<SliderDefinition["connects"][number]>|undefined;
  let hovered:string|null = null;
  let complete = false;
  let messageUntil = 0;
  let nextFootstep = 0;
  let exitTime:number|undefined;
  let exitHeading = 0;
  let exitViewYaw = 0;
  let exitCameraFrom = 0;
  const exitPosition = new Vector3();
  const holdDoor = 0.69;
  // 문 앞에서는 문 쪽으로 다가가며 확대하고, 천천히 들어간 뒤 조금 물러난 다음 완료 창을 띄운다.
  const enterDuration = 1.7;
  const settleDuration = 0.75;
  let occupiedRotator:string|undefined;
  let runStarted = performance.now();
  let interactions = carried.interactions;
  let walks = carried.walks;
  let clearTime = 0;
  const settledOffsets = new Map<string, number>();
  // 누름판이 밟히기 전까지 숨어 있는 타일. 숨은 타일로는 길이 이어지지 않고, 숨은 장치는 조작할 수 없다.
  const hidden = hiddenTiles(stage);
  mapFocus.set(...cameraFocus(stage, hidden));
  focus.copy(mapFocus);
  // 드러난 범위에 맞춘 확대 배율. 땅이 솟으면 구역 전체가 들어가도록 부드럽게 물러난다.
  let targetZoom = cameraZoom(stage, hidden);
  let zoom = targetZoom;
  camera.zoom = zoom;
  const pressedPlates = new Set<string>();
  const dormant = (rotator:RotatorDefinition):boolean => rotator.tiles.some((tile):boolean => hidden.has(tile));
  let step = 0;
  let cueStarted = 0;
  const stageStarted = performance.now();
  function frameCamera():void{
    const radius = 24;
    const ring = radius * Math.cos(stage.camera.elevation);
    camera.position.set(Math.sin(yaw) * ring, radius * Math.sin(stage.camera.elevation), Math.cos(yaw) * ring).add(focus);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
  }

  function resize():void{
    width = Math.max(1, viewport.clientWidth);
    height = Math.max(1, viewport.clientHeight);
    const aspect = width / height;
    const viewHeight = Math.max(stage.camera.viewHeight, stage.camera.viewWidth / aspect);
    camera.left = -viewHeight * aspect / 2;
    camera.right = viewHeight * aspect / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    const pixelRatio = Math.min(window.devicePixelRatio, width < 600 ? 1.5 : 1.75);
    if(pixelRatio !== renderer.getPixelRatio()) renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    hud.resize(width, height, pixelRatio);
  }

  function setHover(id:string|null, control?:SlideControl):void{
    hovered = id;
    canvas.classList.toggle("is-hovering", id !== null);
    const active = grabbed?.control ?? control;
    if(active) canvas.dataset.slideAxis = active.axis;
    else delete canvas.dataset.slideAxis;
  }

  function tileAt(x:number, y:number):string|null{
    const bounds = canvas.getBoundingClientRect();
    if(x < bounds.left || y < bounds.top || x > bounds.right || y > bounds.bottom) return null;
    pointer.set(2 * (x - bounds.left) / bounds.width - 1, 1 - 2 * (y - bounds.top) / bounds.height);
    raycaster.setFromCamera(pointer, camera);
    // 감춘 물체도 광선에는 맞으므로 숨은 타일은 고르지 않는다.
    const id = raycaster.intersectObjects(surfaces, false).find(({object}):boolean => !hidden.has(object.userData.tileId))?.object.userData.tileId as string|undefined;
    return id ?? null;
  }

  function slideTarget():SlideControl|undefined{
    return step === 0 ? horizontal : step === 4 ? vertical : undefined;
  }

  function tapTarget():string|undefined{
    return step === 1 ? lookoutLadder?.upper : step === 3 ? liftLadder?.lower : step === 6 ? stage.goal : undefined;
  }

  function turnTarget():IllusionLink|undefined{
    return step === 2 ? entryLink : step === 5 ? liftLink : undefined;
  }

  function screenPoint(x:number, y:number, z:number):ScreenPoint{
    const point = markerProjection.set(x, y, z).project(camera);
    return {x: (point.x + 1) * width / 2, y: (1 - point.y) * height / 2};
  }

  function hitsTile(x:number, y:number, id:string):boolean{
    if(tileAt(x, y) === id) return true;
    const bounds = viewport.getBoundingClientRect();
    const center = screenPoint(...getTilePosition(stage, id, offsets));
    return Math.hypot(x - bounds.left - center.x, y - bounds.top - center.y) <= 22;
  }

  function makeCue():TutorialCue{
    const tile = slideTarget()?.slider.tile ?? tapTarget();
    if(!tile) return {step, outline: []};
    const [x, y, z] = getTilePosition(stage, tile, offsets);
    const edge = TILE_SIZE * 0.56;
    const anchor = screenPoint(x, y, z);
    const outline = [
      screenPoint(x - edge, y, z - edge), screenPoint(x + edge, y, z - edge),
      screenPoint(x + edge, y, z + edge), screenPoint(x - edge, y, z + edge),
    ].map((point):ScreenPoint => ({x: anchor.x + (point.x - anchor.x) * 1.05, y: anchor.y + (point.y - anchor.y) * 1.12}));
    return {step, outline, anchor};
  }

  function updateTutorial(now:number):void{
    if(!tutorial || complete || isBusy() || grabbed || canvas.classList.contains("is-dragging")) return;
    const turn = turnTarget();
    if(turn && connected.includes(turn) && Math.abs(targetYaw - yaw) < 0.001){
      targetYaw = yaw = yaw + MathUtils.euclideanModulo(turn.yaw - yaw + Math.PI, Math.PI * 2) - Math.PI;
      frameCamera();
    }else if(
      !(step === 0 && horizontal && offsets.get(horizontal.slider.tile) === 0) &&
      !(step === 1 && walker.tile === lookoutLadder?.upper) &&
      !(step === 3 && walker.tile === liftLadder?.lower) &&
      !(step === 4 && vertical && offsets.get(vertical.slider.tile) === vertical.slider.distance)
    ) return;
    step++;
    audio.effect("tutorial");
    cueStarted = now;
    announcement.textContent = tutorialSteps[step].text;
  }

  function projectSlideAxis(control:SlideControl):Vector2{
    projectionStart.copy(control.base).project(camera);
    projectionEnd.copy(control.base).add(control.direction).project(camera);
    return new Vector2((projectionEnd.x - projectionStart.x) * width / 2, (projectionStart.y - projectionEnd.y) * height / 2);
  }

  function beginSlide(x:number, y:number):boolean{
    if(!tutorial && rotatorAt(x, y)) return true;
    const control = tutorial ? slideTarget() : sliderControls.get(tileAt(x, y) ?? "");
    if(!control || !hitsTile(x, y, control.slider.tile)) return false;
    if(walker.walking || complete) return true;
    const axis = projectSlideAxis(control);
    if(axis.lengthSq() < 1) return true;
    const initial = offsets.get(control.slider.tile)!;
    grabbed = {control, initial, previous: control.target, axis};
    control.target = initial;
    targetYaw = yaw;
    setHover(control.slider.tile, control);
    return true;
  }

  function moveSlide(dx:number, dy:number):void{
    if(!grabbed) return;
    const {control, initial, axis} = grabbed;
    // 레일이 화면에서 비스듬하거나 세로로 보일 때도 투영 방향을 따라 움직인다.
    control.target = MathUtils.clamp(initial + (dx * axis.x + dy * axis.y) / axis.lengthSq(), 0, control.slider.distance);
  }

  function endSlide(commit:boolean):void{
    if(!grabbed) return;
    const {control, previous} = grabbed;
    grabbed = undefined;
    const {stops, distance} = control.slider;
    if(!commit) control.target = previous;
    else if(stops?.length) control.target = stops.reduce((nearest, stop):number =>
      Math.abs(stop - control.target) < Math.abs(nearest - control.target) ? stop : nearest);
    else if(control.target < 0.3) control.target = 0;
    else if(distance - control.target < 0.2) control.target = distance;
    setHover(null);
  }

  function nudge(axis:SlideAxis, direction:number):void{
    const control = tutorial ? slideTarget() : [...sliderControls.values()].filter(({axis: candidate, slider}):boolean => candidate === axis && !hidden.has(slider.tile))
      .sort((a, b):number => new Vector3(...getTilePosition(stage, a.slider.tile, offsets)).distanceToSquared(walker.position) -
        new Vector3(...getTilePosition(stage, b.slider.tile, offsets)).distanceToSquared(walker.position))[0];
    if(!control || control.axis !== axis || grabbed || walker.walking || complete) return;
    const {stops, distance} = control.slider;
    if(stops?.length){
      control.target = stops[stops.indexOf(control.target) - direction] ?? control.target;
    }else control.target = direction > 0 ? 0 : distance;
    message.textContent = "";
  }

  function moveSliders(delta:number):void{
    for(const {slider, target} of sliderControls.values()){
      const current = offsets.get(slider.tile)!;
      if(current === target) continue;
      const next = reducedMotion.matches || Math.abs(current - target) < 0.008 ? target : MathUtils.damp(current, target, 23, delta);
      offsets.set(slider.tile, next);
      setSliderOffset(slider.tile, next);
      // 발판이 다른 정지 위치에 멈췄을 때만 조작 한 번으로 센다.
      if(next === target && (settledOffsets.get(slider.tile) ?? slider.initialOffset ?? slider.distance) !== target){
        interactions++;
        settledOffsets.set(slider.tile, target);
      }
    }
  }

  function announce(text:string):void{
    message.textContent = text;
    messageUntil = performance.now() + 2900;
  }

  function isBusy():boolean{
    return walker.walking || (exitTime !== undefined && !complete);
  }

  function rotatorAt(x:number, y:number):RotatorDefinition|undefined{
    if(!rotatorHandles.length) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(2 * (x - rect.left) / rect.width - 1, 1 - 2 * (y - rect.top) / rect.height);
    raycaster.setFromCamera(pointer, camera);
    const id = raycaster.intersectObjects(rotatorHandles, false).find(({object}):boolean => {
      const rotator = rotators.find(({id: candidate}):boolean => candidate === object.userData.rotatorId);
      return !!rotator && !dormant(rotator);
    })?.object.userData.rotatorId;
    return rotators.find((rotator):boolean => rotator.id === id);
  }

  function rotateObject(rotator:RotatorDefinition):void{
    if(tutorial || isBusy() || complete || dormant(rotator)) return;
    if(rotator.tiles.includes(walker.tile)){
      // 화면에는 좁아진 다이얼로 이미 보이므로 글을 띄우지 않고, 화면 낭독기에만 이유를 알린다.
      announcement.textContent = "회랑에서 내린 뒤 돌릴 수 있어요.";
      return;
    }
    const angle = rotatorYaw(rotator, offsets);
    if(angle !== rotationTargets.get(rotator.id)) return;
    rotationTargets.set(rotator.id, angle + Math.PI / 2);
    interactions++;
    audio.effect("pick");
  }

  function moveRotators(delta:number):void{
    for(const rotator of rotators){
      const angle = rotatorYaw(rotator, offsets);
      const target = rotationTargets.get(rotator.id)!;
      if(angle === target) continue;
      const next = reducedMotion.matches || Math.abs(angle - target) < 0.008 ? target : MathUtils.damp(angle, target, 14, delta);
      offsets.set(rotator.id, next);
      setRotatorAngle(rotator.id, next);
    }
  }

  function updateConnectionAudio():void{
    const docked = new Set<SliderDefinition["connects"][number]>();
    function addDockedEdges(edges:SliderDefinition["connects"]):void{
      for(const edge of edges){
        if(areEndpointsDocked(stage, edge[0], edge[1], offsets)) docked.add(edge);
      }
    }
    for(const {slider, target} of sliderControls.values()){
      if(offsets.get(slider.tile) !== target) continue;
      addDockedEdges(slider.connects);
      for(const {edges} of slider.docks ?? []) addDockedEdges(edges);
    }
    for(const {id, docks} of rotators){
      if(offsets.get(id) !== rotationTargets.get(id)) continue;
      for(const {edges} of docks) addDockedEdges(edges);
    }

    audibleDocks ??= docked;
    for(const id of audibleDocks) if(!docked.has(id)) audibleDocks.delete(id);
    audibleLinks = audibleLinks.filter((link):boolean => connected.includes(link));
    if(grabbed || canvas.classList.contains("is-dragging") || exitTime !== undefined) return;
    if([...docked].some((edge):boolean => !audibleDocks!.has(edge) && !!routeTo(edge[0], []))){
      message.textContent = "";
      audio.effect("dock");
    }
    audibleDocks = docked;
    if(Math.abs(targetYaw - yaw) >= 0.001 ||
      [...sliderControls.values()].some(({slider, target}):boolean => offsets.get(slider.tile) !== target) ||
      rotators.some(({id}):boolean => offsets.get(id) !== rotationTargets.get(id))) return;
    if(connected.some((link):boolean => !audibleLinks.includes(link) && (!!routeTo(link.a, []) || !!routeTo(link.b, [])))){
      message.textContent = "";
      audio.effect("connect");
    }
    audibleLinks = connected;
  }

  function controlAt(x:number, y:number):HudAction|undefined{
    const rect = canvas.getBoundingClientRect();
    return hud.controlAt(x - rect.left, y - rect.top, complete, true);
  }

  function goTo(id:string|null):void{
    if(!id || (tutorial && id !== tapTarget()) || complete || isBusy() || id === walker.tile) return;
    if(rotators.some((rotator):boolean => rotatorYaw(rotator, offsets) !== rotationTargets.get(rotator.id))){
      announce("회전이 멈춘 뒤 발판을 눌러 주세요.");
      return;
    }
    if(grabbed || [...sliderControls.values()].some(({slider, target}):boolean => Math.abs(offsets.get(slider.tile)! - target) > 0.015)){
      announce("발판이 멈추면 이동할 곳을 눌러 주세요.");
      return;
    }
    const route = routeTo(id);
    if(route){
      message.textContent = "";
      audio.effect("pick");
      targetYaw = yaw;
      walker.setRoute(route);
      walks++;
      cancelInput();
      canvas.classList.add("is-moving");
      setHover(null);
    } else {
      announce("이어진 발판만 갈 수 있어요. 화면의 조작 안내를 따라 길을 맞춰 보세요.");
    }
  }

  function reset():void{
    if(tutorial || isBusy()) return;
    cancelInput();
    targetYaw = yaw = stage.camera.initialYaw;
    grabbed = undefined;
    for(const control of sliderControls.values()){
      const {tile, distance, initialOffset = distance} = control.slider;
      control.target = initialOffset;
      offsets.set(tile, initialOffset);
      setSliderOffset(tile, initialOffset);
    }
    walker.reset(offsets);
    connected = [];
    audibleLinks = [];
    audibleDocks = undefined;
    complete = false;
    nextFootstep = 0;
    exitTime = undefined;
    exit.setOpen(0);
    runStarted = performance.now();
    settledOffsets.clear();
    interactions = carried.interactions;
    walks = carried.walks;
    for(const tile of pressedPlates) setPlate(tile, false, true);
    pressedPlates.clear();
    for(const tile of hiddenTiles(stage)) hidden.add(tile);
    mapFocus.set(...cameraFocus(stage, hidden));
    focus.copy(mapFocus);
    zoom = targetZoom = cameraZoom(stage, hidden);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    occupiedRotator = rotators.find(({tiles}):boolean => tiles.includes(walker.standing))?.id;
    character.root.visible = true;
    for(const rotator of rotators){
      offsets.set(rotator.id, rotator.initialYaw);
      rotationTargets.set(rotator.id, rotator.initialYaw);
      setRotatorAngle(rotator.id, rotator.initialYaw);
    }
    message.textContent = "";
    step = 0;
    cueStarted = performance.now();
    announcement.textContent = stageName;
    setHover(null);
    frameCamera();
    canvas.focus({preventScroll: true});
  }

  function routeTo(tile:string, links:readonly IllusionLink[] = connected):string[]|null{
    return findRoute(stage, walker.tile, tile, links, offsets, hidden);
  }

  function goToNextTarget():void{
    if(tutorial){
      goTo(tapTarget() ?? null);
      return;
    }
    if(routeTo(stage.goal)){
      goTo(stage.goal);
      return;
    }
    let target = walker.tile;
    let distance = 1;
    for(const tile of stage.tiles){
      const route = routeTo(tile.id);
      if(route && route.length > distance){
        target = tile.id;
        distance = route.length;
      }
    }
    goTo(target);
  }

  async function startSound():Promise<void>{
    await audio.enable();
  }

  function activateControl(action:HudAction):void{
    if(complete && onRoomExit) return;
    if(action === "settings"){
      settings.open(canvas);
    }else if(action === "fullscreen"){
      playEffect("button");
      toggleFullscreen();
    }else if(action === "levels"){
      playEffect("button");
      if(!isBusy()) onSelect();
    }else if(action === "reset" || action === "retry"){
      playEffect("button");
      reset();
    }else if(action === "speed"){
      playEffect("button");
      fastWalk = !fastWalk;
      savePreference(speedPreference, fastWalk ? "2" : "1");
      announcement.textContent = fastWalk ? "2배속으로 걷습니다." : "보통 속도로 걷습니다.";
    }else if(action === "cancel"){
      if(!walker.walking || exitTime !== undefined) return;
      playEffect("button");
      walker.cancel();
    }else if(action === "next" && complete && onNext){
      playEffect("button");
      onNext();
    }else if(complete){
      playEffect("button");
      onSelect();
    }
  }

  document.addEventListener("pointerdown", (event):void => {
    if(event.pointerType === "mouse") void startSound();
  }, options);
  document.addEventListener("pointerup", (event):void => {
    if(event.pointerType !== "mouse") void startSound();
  }, options);
  document.addEventListener("keydown", ():void => {
    void startSound();
  }, options);

  const cancelInput = bindInput(canvas, {
    isLocked: ():boolean => isBusy() || complete,
    controlAt,
    activateControl,
    shortcut(key):boolean{
      const normalized = key.toLowerCase();
      if(key === "Shift") activateControl("speed");
      else if(normalized === 'm') activateControl("settings");
      else if(normalized === 'f') activateControl("fullscreen");
      else if(normalized === 'r') activateControl("reset");
      else if(complete && (key === "Enter" || key === ' ')) activateControl("continue");
      else if(!tutorial && /^[1-9]$/.test(key)){
        const rotator = rotators[Number(key) - 1];
        if(rotator) rotateObject(rotator);
        else return false;
      }else return false;
      return true;
    },
    beginSlide,
    slide: moveSlide,
    endSlide,
    nudge,
    rotate(pixels):void{
      if(grabbed || complete || (tutorial && !turnTarget())) return;
      targetYaw -= pixels * 0.004;
    },
    stopRotating():void{
      const turn = tutorial ? turnTarget() : stage.illusionLinks.reduce<IllusionLink|undefined>((nearest, link):IllusionLink =>
        !nearest || Math.abs(MathUtils.euclideanModulo(link.yaw - targetYaw + Math.PI, Math.PI * 2) - Math.PI) <
        Math.abs(MathUtils.euclideanModulo(nearest.yaw - targetYaw + Math.PI, Math.PI * 2) - Math.PI) ? link : nearest, undefined);
      if(!turn) return;
      const correction = MathUtils.euclideanModulo(turn.yaw - targetYaw + Math.PI, Math.PI * 2) - Math.PI;
      if(Math.abs(correction) < 0.036) targetYaw += correction;
    },
    pick(x, y):void{
      if(!tutorial){
        const rotator = rotatorAt(x, y);
        if(rotator) rotateObject(rotator);
        else goTo(tileAt(x, y));
        return;
      }
      const id = tapTarget();
      if(id && hitsTile(x, y, id)) goTo(id);
    },
    hover(x, y):void{
      if(walker.walking || complete) return;
      if(!tutorial){
        const id = tileAt(x, y);
        setHover(id, sliderControls.get(id ?? ""));
        canvas.classList.toggle("is-hovering", !!controlAt(x, y) || !!rotatorAt(x, y) || hovered !== null);
        return;
      }
      const control = slideTarget();
      const id = control?.slider.tile ?? tapTarget();
      if(id && hitsTile(x, y, id)) setHover(id, control);
      else setHover(null);
    },
    clearHover: ():void => setHover(null),
    goToNextTarget,
  }, listeners.signal);
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  resize();
  frameCamera();
  announcement.textContent = tutorial ? stageName + ". " + tutorialSteps[step].text : stageName;
  canvas.focus({preventScroll: true});

  let previousTime = performance.now();
  renderer.setAnimationLoop((now):void => {
    const delta = MathUtils.clamp((now - previousTime) / 1000, 0, 0.05);
    previousTime = now;
    if(!isBusy() && !complete){
      if(!grabbed){
        yaw = reducedMotion.matches ? targetYaw : MathUtils.damp(yaw, targetYaw, 16, delta);
        if(reducedMotion.matches) focus.copy(mapFocus);
        else focus.lerp(mapFocus, 1 - Math.exp(-2.4 * delta));
        if(Math.abs(yaw - targetYaw) < 0.0001) yaw = targetYaw;
        frameCamera();
      }
      if(exitTime === undefined && zoom !== targetZoom){
        zoom = reducedMotion.matches || Math.abs(zoom - targetZoom) < 0.0005 ? targetZoom : MathUtils.damp(zoom, targetZoom, 2.4, delta);
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
      moveSliders(delta);
      moveRotators(delta);
    }

    nearness.clear();
    connected = stage.illusionLinks.filter((link):boolean => {
      if(hidden.has(link.a) || hidden.has(link.b) || !canProjectIllusion(stage, link, offsets)) return false;
      const alignment = getIllusionAlignment(getShiftedIllusionLink(stage, link, offsets), camera, width, height);
      nearness.set(link, alignment.progress);
      return alignment.connected;
    });
    updateConnectionAudio();
    const pace = fastWalk && exitTime === undefined ? 2 : 1;
    if(exitTime === undefined && walker.advance(delta * pace, connected, offsets) === "blocked") announce("길이 다시 벌어졌어요. 발판을 맞춘 뒤 다시 눌러 보세요.");
    // 누름판은 칸 경계를 넘는 순간 눌린다. 지나가기만 해도 작동하며, 드러난 장치는 다시하기 전까지 남는다.
    const plate = stage.plates?.find(({tile}):boolean => tile === walker.standing);
    if(plate && !pressedPlates.has(plate.tile)){
      pressedPlates.add(plate.tile);
      for(const tile of plate.reveals) hidden.delete(tile);
      mapFocus.set(...cameraFocus(stage, hidden));
      targetZoom = cameraZoom(stage, hidden);
      setPlate(plate.tile, true, reducedMotion.matches);
      audio.effect("reveal");
      announcement.textContent = "누름판이 눌려 숨어 있던 장치가 솟아올랐어요.";
    }
    if(!walker.walking && walker.tile === stage.goal && exitTime === undefined){
      exitTime = 0;
      exitHeading = walker.heading;
      exitCameraFrom = yaw;
      const facing = exit.heading + Math.PI;
      const correction = MathUtils.euclideanModulo(facing - yaw + Math.PI, Math.PI * 2) - Math.PI;
      exitViewYaw = Math.abs(correction) > 1.28 ? yaw + correction - Math.sign(correction) * 0.42 : yaw;
      exitPosition.copy(exit.start);
      message.textContent = "";
      audio.effect("door");
    }
    if(exitTime !== undefined && !complete){
      exitTime += delta;
      exit.setOpen(MathUtils.smoothstep(exitTime, 0.12, holdDoor));
      yaw = targetYaw = MathUtils.lerp(exitCameraFrom, exitViewYaw, MathUtils.smoothstep(exitTime, 0, holdDoor));
      // 들어간 뒤에는 확대와 시점을 문 앞에 서기 전의 카메라로 되돌린다.
      const settle = MathUtils.smoothstep(exitTime, holdDoor + enterDuration, holdDoor + enterDuration + settleDuration);
      const closeUp = reducedMotion.matches ? 0 : MathUtils.smoothstep(exitTime, 0, holdDoor) - settle;
      yaw = targetYaw = MathUtils.lerp(yaw, exitCameraFrom, settle);
      focus.copy(mapFocus).lerp(exit.start, 0.7 * closeUp);
      camera.zoom = zoom * (1 + 0.75 * closeUp);
      camera.updateProjectionMatrix();
      frameCamera();
      exitPosition.lerpVectors(exit.start, exit.end, MathUtils.smoothstep(exitTime, holdDoor, holdDoor + enterDuration));
      if(exitTime >= holdDoor + enterDuration + settleDuration){
        character.root.visible = false;
        complete = true;
        clearTime = carried.time + performance.now() - runStarted;
        if(onRoomExit) onRoomExit({time: clearTime, interactions, walks});
        else {
          if(tutorial) savePreference(tutorialCompletion, "complete");
          if(level.rooms) savePreference(roomPreference + level.id, "0");
          // 마지막 레벨을 깨면 levels.length가 저장되어, 선택 화면이 7단계 완료를 구별할 수 있다.
          savePreference(unlockedPreference, String(Math.min(levels.length, Math.max(levels.indexOf(level) + 1, Number(readPreference(unlockedPreference)) || 0))));
          announcement.textContent = stageName + " 완료. Enter 키로 레벨 선택 화면을 여세요.";
          audio.effect("complete");
        }
      }
    }
    const entering = exitTime !== undefined && exitTime >= holdDoor && exitTime < holdDoor + enterDuration && !complete;
    canvas.classList.toggle("is-moving", isBusy());
    if((walker.walking || entering) && now >= nextFootstep){
      audio.effect(walker.climbing ? "climb" : "step");
      nextFootstep = now + (walker.climbing ? 265 : 285) / pace;
    }

    updateTutorial(now);
    if(message.textContent && now > messageUntil) message.textContent = "";
    const cue = tutorial && !isBusy() && !complete ? makeCue() : undefined;
    hud.draw({cue, complete: complete && !onRoomExit, message: message.textContent, time: now - cueStarted, reducedMotion: reducedMotion.matches,
      stageName, roomProgress, resetDisabled: tutorial || isBusy(), nextLevel: !!onNext, stats: complete ? {time: clearTime, interactions, walks} : undefined,
      levelNumber: tutorial ? undefined : levels.indexOf(level), levelTitle: level.title, entryTime: now - stageStarted, levelsEnabled: true,
      fastWalk, cancelDisabled: !walker.walking || exitTime !== undefined, dark: !!stage.look && darkLooks.has(stage.look)});

    setFeedback(hovered, walker.route, connected, grabbed?.control.slider.tile ?? null, nearness);
    setOccupied(walker.standing, reducedMotion.matches);
    const standingRotator = rotators.find(({tiles}):boolean => tiles.includes(walker.standing))?.id;
    if(standingRotator !== occupiedRotator) audio.effect(standingRotator ? "dialClose" : "dialOpen");
    occupiedRotator = standingRotator;
    update(now / 1000, complete);
    const headingDelta = MathUtils.euclideanModulo(exit.heading - exitHeading + Math.PI, Math.PI * 2) - Math.PI;
    const heading = exitTime === undefined ? walker.heading : exitHeading + headingDelta * MathUtils.smoothstep(exitTime, 0, 0.32);
    character.pose(exitTime === undefined ? walker.position : exitPosition, heading, walker.walking || entering, walker.crossing, delta, now / 1000, walker.climbing, walker.climbPhase);
    renderer.clear();
    renderer.render(scene, camera);
    if(walker.crossing){
      // 장면의 실제 깊이가 착시 위를 걷는 캐릭터를 가리지 않도록 별도로 그린다.
      renderer.clearDepth();
      camera.layers.set(1);
      renderer.render(scene, camera);
      camera.layers.set(0);
    }
  });

  return ():void => {
    cancelInput();
    listeners.abort();
    observer.disconnect();
    renderer.setAnimationLoop(null);
    scene.traverse((object):void => {
      if(object instanceof Mesh || object instanceof Line){
        object.geometry.dispose();
        if(Array.isArray(object.material)) for(const material of object.material) material.dispose();
        else object.material.dispose();
      }
      if(object instanceof Light && "shadow" in object) (object as import("three").DirectionalLight).shadow.dispose();
    });
    renderer.renderLists.dispose();
  };
}

const renderer = makeRenderer();
if(renderer){
  let unmount:()=>void;
  const curtain = document.createElement("canvas");
  curtain.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;z-index:2";
  viewport.parentElement!.append(curtain);
  const curtainContext = curtain.getContext("2d")!;
  const reducedTransition = window.matchMedia("(prefers-reduced-motion: reduce)");
  let transitioning = false;
  function paintCurtain(alpha:number):void{
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if(curtain.width !== Math.round(width * ratio) || curtain.height !== Math.round(height * ratio)){
      curtain.width = Math.round(width * ratio);
      curtain.height = Math.round(height * ratio);
      curtainContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    curtainContext.clearRect(0, 0, width, height);
    curtainContext.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    curtainContext.fillRect(0, 0, width, height);
  }
  function fade(from:number, to:number, done:()=>void):void{
    const started = performance.now();
    const duration = reducedTransition.matches ? 0 : 460;
    function frame(now:number):void{
      const progress = duration ? Math.min(1, (now - started) / duration) : 1;
      paintCurtain(from + (to - from) * MathUtils.smoothstep(progress, 0, 1));
      if(progress < 1) requestAnimationFrame(frame);
      else done();
    }
    requestAnimationFrame(frame);
  }
  function reveal():void{
    transitioning = true;
    curtain.style.display = "block";
    curtain.style.pointerEvents = "auto";
    paintCurtain(1);
    fade(1, 0, ():void => {
      curtain.style.display = "none";
      curtain.style.pointerEvents = "none";
      transitioning = false;
    });
  }
  function fadeTo(next:()=>void):void{
    if(transitioning) return;
    transitioning = true;
    curtain.style.display = "block";
    curtain.style.pointerEvents = "auto";
    fade(0, 1, ():void => {next(); reveal();});
  }
  function loadLevel(index:number):void{
    const level = levels[index];
    if(!level?.stage) return;
    const checkpoint = Number(readPreference(roomPreference + level.id));
    loadRoom(index, Number.isInteger(checkpoint) && level.rooms?.[checkpoint] ? checkpoint : 0);
  }
  function loadRoom(index:number, room:number, carried?:ClearStats):void{
    const level = levels[index];
    const onRoomExit = level.rooms?.[room + 1] ? (stats:ClearStats):void => {
      savePreference(roomPreference + level.id, String(room + 1));
      fadeTo(():void => loadRoom(index, room + 1, stats));
    } : undefined;
    const onNext = index > 0 && levels[index + 1]?.stage ? ():void => fadeTo(():void => loadLevel(index + 1)) : undefined;
    unmount?.();
    unmount = play(renderer!, level, room, ():void => fadeTo(showMenu), onNext, onRoomExit, carried);
  }
  function showMenu():void{
    unmount?.();
    audio.setTheme("selection");
    renderer!.domElement.dataset.stage = "selection";
    delete renderer!.domElement.dataset.room;
    viewport.append(renderer!.domElement);
    viewport.parentElement!.dataset.theme = "selection";
    delete viewport.parentElement!.dataset.look;
    const unlocked = Number(readPreference(unlockedPreference)) || 0;
    // 구역 기록이 범위를 벗어나면 loadLevel과 같이 1구역으로 본다.
    const rooms = levels.map(({id, rooms: list}):number => {
      const checkpoint = Number(readPreference(roomPreference + id));
      return Number.isInteger(checkpoint) && list?.[checkpoint] ? checkpoint : 0;
    });
    unmount = showSelection(renderer!, document.querySelector<HTMLCanvasElement>("#hud")!, Math.min(playableCount, Math.max(1, unlocked)), {cleared: unlocked - 1, rooms}, (index):void => {loadLevel(index); reveal();}, ():void => fadeTo(():void => loadLevel(0)), ():void => {void audio.enable();}, ():void => {void audio.enable().then(():void => audio.effect("select"));}, ():void => settings.open(renderer!.domElement), ():void => playEffect("locked"), ():void => playEffect("button"));
  }
  if(readPreference(tutorialCompletion) === "complete") showMenu();
  else loadLevel(0);
}
