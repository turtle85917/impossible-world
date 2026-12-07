import {Light, MathUtils, OrthographicCamera, Raycaster, Vector2, Vector3, WebGLRenderer} from "three";
import {createCharacter} from "./character";
import {bindInput} from "./input";
import {findRoute, getIllusionAlignment} from "./navigation";
import {createStageScene} from "./scene";
import {stage, type IllusionLink} from "./stage";
import {Walker} from "./walk";
import "./style.css";

const viewport = document.querySelector<HTMLElement>("#viewport")!;
const resetButton = document.querySelector<HTMLButtonElement>("#reset")!;
const replayButton = document.querySelector<HTMLButtonElement>("#replay")!;
const alignmentPanel = document.querySelector<HTMLElement>("#link-status")!;
const alignmentLabel = document.querySelector<HTMLElement>("#link-label")!;
const alignmentMeter = document.querySelector<HTMLElement>("#link-meter")!;
const startMarker = document.querySelector<HTMLElement>("#start-marker")!;
const goalMarker = document.querySelector<HTMLElement>("#goal-marker")!;
const message = document.querySelector<HTMLElement>("#stage-message")!;
const completeCard = document.querySelector<HTMLElement>("#complete-card")!;

const statusLabels = {
  searching: "길이 떨어져 있어요",
  aligned: "길이 이어졌어요",
  crossing: "이어진 길을 건너는 중",
  complete: "목표에 도착했어요",
};

function makeRenderer():WebGLRenderer|undefined{
  try {
    return new WebGLRenderer({alpha: true, antialias: true});
  } catch(error){
    console.error(error);
    message.textContent = "3D 화면을 열 수 없어요. 브라우저에서 WebGL 2를 사용할 수 있는지 확인해 주세요.";
    resetButton.disabled = true;
  }
}

function play(renderer:WebGLRenderer):void{
  const {scene, surfaces, setFeedback, update} = createStageScene(stage);
  const character = createCharacter();
  scene.add(character.root);
  for(const child of scene.children){
    if(child instanceof Light) child.layers.enable(1);
  }

  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "겹쳐진 길 게임판");
  canvas.setAttribute("aria-describedby", "keyboard-help");
  viewport.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const focus = new Vector3(...stage.camera.focus);
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const walker = new Walker(stage);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const startAnchor = new Vector3(...stage.tiles.find(({id}):boolean => id === stage.start)!.position).add(new Vector3(0, 1.26, 0));
  const goalAnchor = new Vector3(...stage.tiles.find(({id}):boolean => id === stage.goal)!.position).add(new Vector3(0, 1.84, 0));
  const markerProjection = new Vector3();
  let yaw = stage.camera.initialYaw;
  let targetYaw = yaw;
  let width = 1;
  let height = 1;
  let connected:IllusionLink[] = [];
  let hovered:string|null = null;
  let complete = false;
  let messageUntil = 0;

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
    const viewHeight = stage.camera.viewHeight * Math.max(1, 1.4 / aspect);
    camera.left = -viewHeight * aspect / 2;
    camera.right = viewHeight * aspect / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function setHover(id:string|null):void{
    hovered = id;
    canvas.classList.toggle("is-hovering", id !== null);
  }

  function tileAt(x:number, y:number):string|null{
    const bounds = canvas.getBoundingClientRect();
    if(x < bounds.left || y < bounds.top || x > bounds.right || y > bounds.bottom) return null;
    pointer.set(2 * (x - bounds.left) / bounds.width - 1, 1 - 2 * (y - bounds.top) / bounds.height);
    raycaster.setFromCamera(pointer, camera);
    return (raycaster.intersectObjects(surfaces, false)[0]?.object.userData.tileId as string|undefined) ?? null;
  }

  function announce(text:string):void{
    message.textContent = text;
    messageUntil = performance.now() + 2900;
  }

  function goTo(id:string|null):void{
    if(!id || complete || walker.walking || id === walker.tile) return;
    const route = findRoute(stage, walker.tile, id, connected);
    if(route){
      message.textContent = "";
      walker.setRoute(route);
      setHover(null);
    } else {
      announce("화면을 드래그해 두 길의 끝을 맞춰 보세요.");
    }
  }

  function reset():void{
    targetYaw = yaw = stage.camera.initialYaw;
    walker.reset();
    connected = [];
    complete = false;
    completeCard.hidden = true;
    message.textContent = "";
    setHover(null);
    frameCamera();
    canvas.focus({preventScroll: true});
  }

  function renderMarker(marker:HTMLElement, anchor:Vector3, visible:boolean):void{
    marker.style.visibility = visible ? "visible" : "hidden";
    if(!visible) return;
    const point = markerProjection.copy(anchor).project(camera);
    marker.style.transform = `translate(${(point.x + 1) * width / 2}px, ${(1 - point.y) * height / 2}px) translate(-50%, -100%)`;
  }

  bindInput(canvas, {
    rotate(pixels):void{
      if(walker.crossing || complete) return;
      targetYaw = MathUtils.clamp(targetYaw - pixels * 0.004, stage.camera.alignedYaw - 0.56, stage.camera.alignedYaw + 0.56);
    },
    stopRotating():void{
      if(!walker.crossing && Math.abs(targetYaw - stage.camera.alignedYaw) < 0.036) targetYaw = stage.camera.alignedYaw;
    },
    pick: (x, y):void => goTo(tileAt(x, y)),
    hover: (x, y):void => setHover(walker.walking || complete ? null : tileAt(x, y)),
    clearHover: ():void => setHover(null),
    goToGoal: ():void => goTo(stage.goal),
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
    if(!walker.crossing){
      yaw = reducedMotion.matches ? targetYaw : MathUtils.damp(yaw, targetYaw, 16, delta);
      if(Math.abs(yaw - targetYaw) < 0.0001) yaw = targetYaw;
      frameCamera();
    }

    let progress = 0;
    connected = stage.illusionLinks.filter((link):boolean => {
      const alignment = getIllusionAlignment(link, camera, width, height);
      progress = Math.max(progress, alignment.progress);
      return alignment.connected;
    });
    const aligned = connected.length > 0;
    if(walker.advance(delta, connected) === "blocked") announce("길이 다시 벌어졌어요. 끝을 맞춘 뒤 발판을 선택하세요.");
    if(walker.crossing) targetYaw = yaw;
    if(!complete && walker.tile === stage.goal){
      complete = true;
      completeCard.hidden = false;
      message.textContent = "";
      replayButton.focus({preventScroll: true});
    }

    const status = complete ? "complete" : walker.crossing ? "crossing" : aligned ? "aligned" : "searching";
    if(alignmentPanel.dataset.state !== status){
      alignmentPanel.dataset.state = status;
      alignmentLabel.textContent = statusLabels[status];
      if(status === "aligned" || status === "crossing") message.textContent = "";
    }
    if(message.textContent && now > messageUntil) message.textContent = "";
    alignmentMeter.style.transform = `scaleX(${aligned ? 1 : progress})`;
    canvas.classList.toggle("is-crossing", walker.crossing);
    renderMarker(startMarker, startAnchor, !complete && walker.tile === stage.start && !walker.walking);
    renderMarker(goalMarker, goalAnchor, !complete);

    setFeedback(hovered, walker.route, aligned);
    update(now / 1000, complete);
    character.pose(walker.position, walker.heading, walker.walking, walker.crossing, delta, now / 1000);
    renderer.clear();
    renderer.render(scene, camera);
    if(walker.crossing){
      // 착시 구간에서는 구조물의 실제 깊이로 캐릭터가 잘리지 않게 따로 그린다.
      renderer.clearDepth();
      camera.layers.set(1);
      renderer.render(scene, camera);
      camera.layers.set(0);
    }
  });
}

const renderer = makeRenderer();
if(renderer) play(renderer);
