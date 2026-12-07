import {Light, MathUtils, OrthographicCamera, Raycaster, Vector2, Vector3, WebGLRenderer} from "three";
import {createAudio} from "./audio";
import {createCharacter} from "./character";
import {bindInput, type SlideAxis} from "./input";
import {findRoute, getIllusionAlignment, getShiftedIllusionLink} from "./navigation";
import {createStageScene} from "./scene";
import {getTilePosition, isDocked, stage, type IllusionLink, type SliderDefinition} from "./stage";
import {Walker} from "./walk";
import "./style.css";

const viewport = document.querySelector<HTMLElement>("#viewport")!;
const resetButton = document.querySelector<HTMLButtonElement>("#reset")!;
const replayButton = document.querySelector<HTMLButtonElement>("#replay")!;
const soundButton = document.querySelector<HTMLButtonElement>("#sound")!;
const alignmentPanel = document.querySelector<HTMLElement>("#link-status")!;
const alignmentLabel = document.querySelector<HTMLElement>("#link-label")!;
const alignmentMeter = document.querySelector<HTMLElement>("#link-meter")!;
const startMarker = document.querySelector<HTMLElement>("#start-marker")!;
const goalMarker = document.querySelector<HTMLElement>("#goal-marker")!;
const sliderMarkers = document.querySelector<HTMLElement>("#slider-markers")!;
const guide = document.querySelector<HTMLElement>("#guide")!;
const guideTitle = document.querySelector<HTMLElement>("#guide-title")!;
const guideText = document.querySelector<HTMLElement>("#guide-text")!;
const message = document.querySelector<HTMLElement>("#stage-message")!;
const completeCard = document.querySelector<HTMLElement>("#complete-card")!;
const soundPreference = "foldline.sound";

interface SlideControl{
  slider:SliderDefinition;
  axis:SlideAxis;
  marker:HTMLElement;
  pin:Vector2;
  base:Vector3;
  direction:Vector3;
  target:number;
}

const statusLabels = {
  positioning: "발판을 맞추세요",
  searching: "길이 떨어져 있어요",
  lift: "높이 발판을 맞추세요",
  board: "금색 발판에 올라타세요",
  aligned: "길이 이어졌어요",
  walking: "여행자가 이동하는 중",
  crossing: "이어진 길을 건너는 중",
  climbing: "사다리를 타는 중",
  complete: "목표에 도착했어요",
};

const hints = {
  horizontal: ["움직이는 발판", "청록색 발판을 레일 끝까지 밀어 길을 이으세요."],
  rotate: ["시점 맞추기", "빈 화면을 좌우로 드래그해 두 길의 끝을 맞추세요."],
  lower: ["사다리 연결", "금색 발판을 내려 사다리 끝에 맞추세요."],
  board: ["발판에 올라타기", "금색 발판을 누르면 여행자가 사다리를 타고 내려가요."],
  raise: ["높이 맞추기", "여행자가 탄 금색 발판을 위로 올려 맞은편 길과 높이를 맞추세요."],
  verticalView: ["시점 맞추기", "빈 화면을 드래그해 금색 발판과 목표 길의 끝을 맞추세요."],
  goal: ["목표로 이동", "문이나 발판을 누르면 여행자가 이동해요."],
} as const;

type Hint = keyof typeof hints;

function makeRenderer():WebGLRenderer|undefined{
  try {
    return new WebGLRenderer({alpha: true, antialias: true});
  } catch(error){
    console.error(error);
    message.textContent = "3D 화면을 열 수 없어요. 브라우저에서 WebGL 2를 사용할 수 있는지 확인해 주세요.";
    guide.hidden = true;
    resetButton.disabled = true;
    soundButton.disabled = true;
  }
}

function play(renderer:WebGLRenderer):void{
  const {scene, surfaces, setFeedback, setSliderOffset, update} = createStageScene(stage);
  const character = createCharacter();
  const audio = createAudio();
  scene.add(character.root);
  for(const child of scene.children){
    if(child instanceof Light) child.layers.enable(1);
  }

  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "겹쳐진 길 게임판");
  canvas.setAttribute("aria-describedby", "keyboard-help");
  viewport.append(canvas);
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const focus = new Vector3(...stage.camera.focus);
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const walker = new Walker(stage);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const startAnchor = new Vector3(...getTilePosition(stage, stage.start)).add(new Vector3(0, 1.26, 0));
  const goalAnchor = new Vector3(...getTilePosition(stage, stage.goal)).add(new Vector3(0, 1.84, 0));
  const markerProjection = new Vector3();
  const projectionStart = new Vector3();
  const projectionEnd = new Vector3();
  const sliderAnchor = new Vector3();
  const offsets = new Map<string, number>();
  const sliderControls = new Map<string, SlideControl>();

  for(const slider of stage.sliders){
    const axis = slider.axis[1] ? "vertical" : "horizontal";
    const marker = document.createElement("span");
    marker.className = "slider-marker";
    marker.dataset.axis = axis;
    marker.dataset.tile = slider.tile;
    marker.textContent = axis === "vertical" ? '↕' : '↔';
    sliderMarkers.append(marker);
    const direction = new Vector3(...slider.axis);
    const base = new Vector3(...getTilePosition(stage, slider.tile)).addScaledVector(direction, -slider.distance);
    sliderControls.set(slider.tile, {slider, axis, marker, pin: new Vector2(), base, direction, target: slider.distance});
    offsets.set(slider.tile, slider.distance);
    setSliderOffset(slider.tile, slider.distance);
  }

  const horizontal = [...sliderControls.values()].find(({axis}):boolean => axis === "horizontal");
  const vertical = [...sliderControls.values()].find(({axis}):boolean => axis === "vertical");
  const liftLink = stage.illusionLinks.find(({a, b}):boolean => a === vertical?.slider.tile || b === vertical?.slider.tile);
  let grabbed:{control:SlideControl; initial:number; previous:number; axis:Vector2}|undefined;
  let yaw = stage.camera.initialYaw;
  let targetYaw = yaw;
  let width = 1;
  let height = 1;
  let connected:IllusionLink[] = [];
  let hovered:string|null = null;
  let complete = false;
  let messageUntil = 0;
  let nextFootstep = 0;
  let soundEnabled = true;
  let soundLive = false;
  let currentHint:Hint = "horizontal";
  try {
    soundEnabled = localStorage.getItem(soundPreference) !== "off";
  } catch {
    // 저장소 접근이 제한된 환경에서는 이번 플레이 동안만 설정을 유지한다.
  }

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
    return (raycaster.intersectObjects(surfaces, false)[0]?.object.userData.tileId as string|undefined) ?? null;
  }

  function sliderAt(x:number, y:number, id:string|null, radius:number = 22):SlideControl|undefined{
    const direct = id ? sliderControls.get(id) : undefined;
    const bounds = viewport.getBoundingClientRect();
    let nearest:SlideControl|undefined;
    let shortest = radius;
    for(const control of sliderControls.values()){
      if(control.marker.style.visibility !== "visible") continue;
      const distance = Math.hypot(x - bounds.left - control.pin.x, y - bounds.top - control.pin.y);
      if(distance <= shortest){
        nearest = control;
        shortest = distance;
      }
    }
    // 구조물이 겹쳐 보이는 시점에서도 손가락 아래의 화면 표식이 우선이다.
    return nearest && (!direct || shortest <= 16) ? nearest : direct;
  }

  function projectSlideAxis(control:SlideControl):Vector2{
    projectionStart.copy(control.base).project(camera);
    projectionEnd.copy(control.base).add(control.direction).project(camera);
    return new Vector2((projectionEnd.x - projectionStart.x) * width / 2, (projectionStart.y - projectionEnd.y) * height / 2);
  }

  function beginSlide(x:number, y:number):boolean{
    const control = sliderAt(x, y, tileAt(x, y));
    if(!control) return false;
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
    if(!commit) control.target = previous;
    else if(control.target < 0.3) control.target = 0;
    else if(control.slider.distance - control.target < 0.2) control.target = control.slider.distance;
    setHover(null);
  }

  function nudge(axis:SlideAxis, direction:number):void{
    const control = axis === "vertical" ? vertical : horizontal;
    if(!control || grabbed || walker.walking || complete) return;
    control.target = direction > 0 ? 0 : control.slider.distance;
    message.textContent = "";
  }

  function moveSliders(delta:number):void{
    for(const {slider, target} of sliderControls.values()){
      const current = offsets.get(slider.tile)!;
      if(current === target) continue;
      const wasDocked = isDocked(slider, offsets);
      const next = reducedMotion.matches || Math.abs(current - target) < 0.008 ? target : MathUtils.damp(current, target, 23, delta);
      offsets.set(slider.tile, next);
      setSliderOffset(slider.tile, next);
      if(!wasDocked && isDocked(slider, offsets)){
        message.textContent = "";
        audio.effect("dock");
      }
    }
  }

  function announce(text:string):void{
    message.textContent = text;
    messageUntil = performance.now() + 2900;
  }

  function syncMovementLock():void{
    const locked = walker.walking;
    if(resetButton.disabled === locked) return;
    resetButton.disabled = locked;
    canvas.classList.toggle("is-moving", locked);
  }

  function goTo(id:string|null):void{
    if(!id || complete || walker.walking || id === walker.tile) return;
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
      cancelInput();
      syncMovementLock();
      setHover(null);
    } else {
      announce("이어진 발판만 갈 수 있어요. 화면의 조작 안내를 따라 길을 맞춰 보세요.");
    }
  }

  function reset():void{
    if(walker.walking) return;
    cancelInput();
    targetYaw = yaw = stage.camera.initialYaw;
    grabbed = undefined;
    for(const control of sliderControls.values()){
      const {tile, distance} = control.slider;
      control.target = distance;
      offsets.set(tile, distance);
      setSliderOffset(tile, distance);
    }
    walker.reset(offsets);
    connected = [];
    complete = false;
    nextFootstep = 0;
    completeCard.hidden = true;
    message.textContent = "";
    setHover(null);
    frameCamera();
    canvas.focus({preventScroll: true});
  }

  function renderMarker(marker:HTMLElement, anchor:Vector3, visible:boolean):Vector3{
    marker.style.visibility = visible ? "visible" : "hidden";
    const point = markerProjection.copy(anchor).project(camera);
    point.x = (point.x + 1) * width / 2;
    point.y = (1 - point.y) * height / 2;
    marker.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -100%)`;
    return point;
  }

  function routeTo(tile:string):string[]|null{
    return findRoute(stage, walker.tile, tile, connected, offsets);
  }

  function nextHint(horizontalReady:boolean, liftRatio:number):Hint{
    if(routeTo(stage.goal)) return "goal";
    if(vertical && walker.tile === vertical.slider.tile) return liftRatio < 0.99 ? "raise" : "verticalView";
    if(vertical && routeTo(vertical.slider.tile)) return "board";
    if(stage.ladder && routeTo(stage.ladder.upper)) return "lower";
    return horizontalReady ? "rotate" : "horizontal";
  }

  function refreshGuide(hint?:Hint):void{
    guide.hidden = hint === undefined;
    if(hint === undefined || hint === currentHint) return;
    currentHint = hint;
    guideTitle.textContent = hints[hint][0];
    guideText.textContent = hints[hint][1];
  }

  function goToNextTarget():void{
    if(vertical && walker.tile !== vertical.slider.tile && !routeTo(stage.goal) && routeTo(vertical.slider.tile)){
      goTo(vertical.slider.tile);
    } else {
      goTo(stage.goal);
    }
  }

  function updateSoundButton():void{
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.title = soundEnabled ? "소리 끄기" : "소리 켜기";
  }

  async function startSound():Promise<void>{
    if(!soundEnabled || soundLive) return;
    soundLive = await audio.enable() && soundEnabled;
  }

  function activateOnInput(event:Event):void{
    if(event.target instanceof Node && soundButton.contains(event.target)) return;
    void startSound();
  }

  soundButton.addEventListener("click", ():void => {
    soundEnabled = !soundEnabled;
    if(soundEnabled) void startSound();
    else {
      soundLive = false;
      audio.mute();
    }
    try {
      localStorage.setItem(soundPreference, soundEnabled ? "on" : "off");
    } catch {
      // 저장소를 쓸 수 없어도 현재 소리 설정은 적용된다.
    }
    updateSoundButton();
  });
  document.addEventListener("pointerdown", (event):void => {
    if(event.pointerType === "mouse") activateOnInput(event);
  });
  document.addEventListener("pointerup", (event):void => {
    if(event.pointerType !== "mouse") activateOnInput(event);
  });
  document.addEventListener("keydown", activateOnInput);
  updateSoundButton();

  const cancelInput = bindInput(canvas, {
    isLocked: ():boolean => walker.walking,
    beginSlide,
    slide: moveSlide,
    endSlide,
    nudge,
    rotate(pixels):void{
      if(grabbed || complete) return;
      targetYaw -= pixels * 0.004;
    },
    stopRotating():void{
      const turn = MathUtils.euclideanModulo(stage.camera.alignedYaw - targetYaw + Math.PI, Math.PI * 2) - Math.PI;
      if(Math.abs(turn) < 0.036) targetYaw += turn;
    },
    pick: (x, y):void => goTo(sliderAt(x, y, null, 14)?.slider.tile ?? tileAt(x, y) ?? sliderAt(x, y, null)?.slider.tile ?? null),
    hover(x, y):void{
      if(walker.walking || complete){
        setHover(null);
        return;
      }
      const id = tileAt(x, y);
      const control = sliderAt(x, y, id);
      setHover(control?.slider.tile ?? id, control);
    },
    clearHover: ():void => setHover(null),
    goToNextTarget,
  });
  resetButton.addEventListener("click", reset);
  replayButton.addEventListener("click", reset);
  new ResizeObserver(resize).observe(viewport);
  resize();
  frameCamera();

  let previousTime = performance.now();
  renderer.setAnimationLoop((now):void => {
    const delta = MathUtils.clamp((now - previousTime) / 1000, 0, 0.05);
    previousTime = now;
    if(!walker.walking){
      if(!grabbed){
        yaw = reducedMotion.matches ? targetYaw : MathUtils.damp(yaw, targetYaw, 16, delta);
        if(Math.abs(yaw - targetYaw) < 0.0001) yaw = targetYaw;
        frameCamera();
      }
      moveSliders(delta);
    }

    const previousLinks = connected;
    let entryProgress = 1;
    let liftProgress = 1;
    connected = stage.illusionLinks.filter((link):boolean => {
      const alignment = getIllusionAlignment(getShiftedIllusionLink(stage, link, offsets), camera, width, height);
      if(link === liftLink) liftProgress = alignment.progress;
      else entryProgress = Math.min(entryProgress, alignment.progress);
      return alignment.connected;
    });
    if(connected.some((link):boolean => !previousLinks.includes(link))){
      message.textContent = "";
      audio.effect("connect");
    }
    if(walker.advance(delta, connected, offsets) === "blocked") announce("길이 다시 벌어졌어요. 끝을 맞춘 뒤 발판을 선택하세요.");
    syncMovementLock();
    if(walker.walking && now >= nextFootstep){
      audio.effect(walker.climbing ? "climb" : "step");
      nextFootstep = now + (walker.climbing ? 265 : 285);
    }
    if(!complete && walker.tile === stage.goal){
      complete = true;
      completeCard.hidden = false;
      message.textContent = "";
      audio.effect("complete");
      replayButton.focus({preventScroll: true});
    }

    const liftRatio = vertical ? offsets.get(vertical.slider.tile)! / vertical.slider.distance : 1;
    const hint = complete || walker.walking ? undefined : nextHint(!horizontal || isDocked(horizontal.slider, offsets), liftRatio);
    const status = complete ? "complete" : walker.climbing ? "climbing" : walker.crossing ? "crossing" :
      walker.walking ? "walking" : hint === "goal" ? "aligned" : hint === "horizontal" ? "positioning" :
      hint === "board" ? "board" : hint === "lower" || hint === "raise" ? "lift" : "searching";
    if(alignmentPanel.dataset.state !== status){
      alignmentPanel.dataset.state = status;
      alignmentLabel.textContent = statusLabels[status];
      if(status === "aligned" || status === "crossing") message.textContent = "";
    }
    if(message.textContent && now > messageUntil) message.textContent = "";
    const progress = hint === "horizontal" && horizontal ? 1 - offsets.get(horizontal.slider.tile)! / horizontal.slider.distance :
      hint === "lower" ? 1 - liftRatio : hint === "raise" ? liftRatio : hint === "verticalView" ? liftProgress : hint === "rotate" ? entryProgress : 1;
    alignmentMeter.style.transform = `scaleX(${progress})`;
    refreshGuide(hint);
    renderMarker(startMarker, startAnchor, !complete && walker.tile === stage.start && !walker.walking);
    renderMarker(goalMarker, goalAnchor, !complete);
    for(const control of sliderControls.values()){
      const {slider, marker, base, direction, pin} = control;
      sliderAnchor.copy(base).addScaledVector(direction, offsets.get(slider.tile)!);
      sliderAnchor.y += walker.tile === slider.tile ? 1.3 : 0.52;
      const point = renderMarker(marker, sliderAnchor, !complete && !walker.walking);
      pin.set(point.x, point.y - 14);
      marker.dataset.docked = String(isDocked(slider, offsets) || control === vertical && !!liftLink && connected.includes(liftLink));
      marker.dataset.active = String(grabbed?.control === control);
    }

    setFeedback(hovered, walker.route, connected, grabbed?.control.slider.tile ?? null);
    update(now / 1000, complete);
    character.pose(walker.position, walker.heading, walker.walking, walker.crossing, delta, now / 1000, walker.climbing, walker.climbPhase);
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
}

const renderer = makeRenderer();
if(renderer) play(renderer);
