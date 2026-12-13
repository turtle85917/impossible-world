import {AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, EdgesGeometry, Euler, Group, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Quaternion, Raycaster, RingGeometry, Scene, Vector2, Vector3, WebGLRenderer} from "three";
import {levels, type Level} from "./levels";
import {drawFullscreenIcon, toggleFullscreen} from "./fullscreen";

const numerals = ["I", "II", "III", "IV", "V", "VI"];
const themeNames = {start: "여행의 시작", middle: "여행 중반", late: "여행 후반", finale: "여행 마무리"};

function faceTexture(numeral:string, unlocked:boolean):CanvasTexture{
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = unlocked ? "#284755" : "#252b3a";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = unlocked ? "#a7e4d0" : "#52576a";
  ctx.lineWidth = 5;
  ctx.strokeRect(17, 17, 222, 222);
  ctx.strokeStyle = unlocked ? "#7fa99d" : "#3a4251";
  ctx.lineWidth = 2;
  ctx.strokeRect(29, 29, 198, 198);
  ctx.font = "700 106px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = unlocked ? "#fff1b5" : "#707788";
  ctx.shadowColor = unlocked ? "#9cfce0" : "transparent";
  ctx.shadowBlur = unlocked ? 30 : 0;
  ctx.fillText(numeral, 128, 136);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = "srgb";
  return texture;
}

// cleared: 깬 마지막 레벨 번호, rooms: 레벨별로 다음에 시작할 구역 번호(0부터)
export interface SelectionProgress{
  cleared:number;
  rooms:readonly number[];
}

export function showSelection(renderer:WebGLRenderer, hudCanvas:HTMLCanvasElement, unlocked:number, progress:SelectionProgress, onLevel:(index:number)=>void, onTutorial:()=>void, onInteract:()=>void, onChoose:()=>void, onSettings:()=>void, onLocked:()=>void, onButton:()=>void):()=>void{
  const scene = new Scene();
  scene.background = new Color("#141b2c");
  scene.add(new AmbientLight("#91b0c7", 2));
  const light = new DirectionalLight("#e7d9b4", 2.2);
  light.position.set(3, 5, 6);
  scene.add(light);
  const camera = new OrthographicCamera(-4, 4, 4, -4, 0.1, 50);
  camera.position.set(0, 2.2, 8);
  camera.lookAt(0, 0, 0);
  const cube = new Group();
  cube.rotation.set(0.24, -0.55, 0);
  scene.add(cube);
  const body = new Mesh(new BoxGeometry(2.4, 2.4, 2.4), new MeshBasicMaterial({color: "#17242f"}));
  cube.add(body);
  cube.add(new LineSegments(new EdgesGeometry(body.geometry), new LineBasicMaterial({color: "#8ac3b5"})));
  const faces:Mesh[] = [];
  const placements = [
    {position: [0, 0, 1.211], rotation: [0, 0, 0]},
    {position: [1.211, 0, 0], rotation: [0, Math.PI / 2, 0]},
    {position: [0, 0, -1.211], rotation: [0, Math.PI, 0]},
    {position: [-1.211, 0, 0], rotation: [0, -Math.PI / 2, 0]},
    {position: [0, 1.211, 0], rotation: [-Math.PI / 2, 0, 0]},
    {position: [0, -1.211, 0], rotation: [Math.PI / 2, 0, 0]},
  ];
  for(let index = 0; index < 6; index++){
    const texture = faceTexture(numerals[index], index + 1 <= unlocked && !!levels[index + 1].stage);
    const face = new Mesh(new PlaneGeometry(2.31, 2.31), new MeshBasicMaterial({map: texture, toneMapped: false}));
    face.position.set(...placements[index].position as [number, number, number]);
    face.rotation.set(...placements[index].rotation as [number, number, number]);
    face.userData.level = index + 1;
    cube.add(face);
    faces.push(face);
  }
  const cubeMaterials = cube.children.map((child):MeshBasicMaterial|LineBasicMaterial => (child as Mesh|LineSegments).material as MeshBasicMaterial|LineBasicMaterial);
  // 6단계까지 깨면 큐브 뒤에 7단계로 들어가는 검은 원이 나타난다.
  // 테두리는 7단계 구역 수만큼 호로 나뉘어, 깬 구역은 금색으로 채우고 이어서 할 구역은 밝은 금색으로 표시한다.
  const finale = levels[7];
  let eclipse:Group|undefined;
  let disc:Mesh|undefined;
  const rim:{material:MeshBasicMaterial; kind:"done"|"current"|"rest"|"cleared"}[] = [];
  if(progress.cleared >= 6){
    eclipse = new Group();
    eclipse.position.set(0, -0.2, -4);
    scene.add(eclipse);
    disc = new Mesh(new CircleGeometry(3.35, 96), new MeshBasicMaterial({color: "#020306", transparent: true}));
    disc.userData.level = 7;
    eclipse.add(disc);
    const count = finale.stage ? finale.rooms?.length ?? 1 : 1;
    const done = progress.rooms[7] ?? 0;
    const length = Math.PI * 2 / count;
    const gap = count > 1 ? 0.035 : 0;
    for(let room = 0; room < count; room++){
      const kind = !finale.stage ? "rest" : progress.cleared >= 7 && !done ? "cleared" : room < done ? "done" : room === done ? "current" : "rest";
      // 테두리는 움직이지 않는다. 이어서 할 구역만 밝은 금색으로 구별한다.
      const material = new MeshBasicMaterial({color: kind === "rest" ? "#41506e" : kind === "current" ? "#fff0c2" : "#e5c77d", transparent: true, opacity: kind === "cleared" ? 0.5 : kind === "rest" ? 0.75 : 1});
      // 12시 방향에서 시계 방향으로 1구역부터 놓는다.
      const arc = new Mesh(new RingGeometry(3.35, 3.385, 48, 1, Math.PI / 2 - (room + 1) * length + gap / 2, length - gap), material);
      arc.position.z = -0.01;
      eclipse.add(arc);
      rim.push({material, kind});
    }
    eclipse.lookAt(camera.position);
    faces.push(disc);
  }

  const canvas = renderer.domElement;
  canvas.dataset.stage = "selection";
  canvas.setAttribute("aria-label", "레벨 선택. 큐브를 돌려 해금된 면을 선택하세요.");
  const hud = hudCanvas.getContext("2d")!;
  const listeners = new AbortController();
  const options = {signal: listeners.signal};
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 1;
  let height = 1;
  let hover = 1;
  let finaleHover = false;
  let shakeStarted = -1000;
  let press:{id:number; x:number; y:number; lastX:number; lastY:number; dragged:boolean}|undefined;
  let transition:{index:number; started:number; from:Quaternion; to:Quaternion}|undefined;
  let swell = 1;
  const finaleDuration = 1500;
  renderer.autoClear = true;
  renderer.setClearColor("#141b2c", 1);
  renderer.localClippingEnabled = false;

  function resize():void{
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    hudCanvas.width = Math.round(width * ratio);
    hudCanvas.height = Math.round(height * ratio);
    hud.setTransform(ratio, 0, 0, ratio, 0, 0);
    const viewHeight = width < 600 ? 10.5 : 8.2;
    const aspect = width / height;
    camera.left = -viewHeight * aspect / 2;
    camera.right = viewHeight * aspect / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
  }

  function faceAt(x:number, y:number):number|undefined{
    const bounds = canvas.getBoundingClientRect();
    pointer.set(2 * (x - bounds.left) / bounds.width - 1, 1 - 2 * (y - bounds.top) / bounds.height);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(faces, false)[0]?.object.userData.level as number|undefined;
  }

  function settingsBounds():{x:number; y:number}{
    const margin = Math.min(34, Math.max(14, width * 0.027));
    return {x: width - margin - 46, y: margin};
  }

  function select(index:number):void{
    if(transition) return;
    if((index <= unlocked || index === 7 && !!eclipse) && levels[index]?.stage){
      const pitch = Math.atan2(camera.position.y, camera.position.z);
      const yaw = [0, 0, -Math.PI / 2, Math.PI, Math.PI / 2, 0, 0][index];
      const tilt = index === 5 ? Math.PI / 2 - pitch : index === 6 ? -Math.PI / 2 - pitch : -pitch;
      transition = {index, started: performance.now(), from: cube.quaternion.clone(), to: index === 7 ? cube.quaternion.clone() : new Quaternion().setFromEuler(new Euler(tilt, yaw, 0))};
      if(index === 7){
        for(const material of cubeMaterials){
          material.transparent = true;
          material.needsUpdate = true;
        }
      }
      onChoose();
      return;
    }
    shakeStarted = performance.now();
    navigator.vibrate?.(90);
    onLocked();
  }

  function draw(now:number):void{
    hud.clearRect(0, 0, width, height);
    // 7단계로 들어갈 때는 검은 원이 화면을 덮으므로 글자만 걷어 낸다.
    const swallowing = transition?.index === 7;
    hud.globalAlpha = swallowing ? 1 - MathUtils.smoothstep(reducedMotion.matches ? 1 : (now - transition!.started) / finaleDuration, 0, 0.35) : 1;
    hud.textAlign = "center";
    hud.textBaseline = "middle";
    hud.fillStyle = "#f3ecdc";
    hud.font = "700 25px system-ui";
    hud.fillText("여행의 장", width / 2, Math.max(65, height * 0.12));
    const level:Level|undefined = levels[finaleHover ? 7 : hover];
    const top = captionTop();
    hud.fillStyle = "#e5d2a8";
    hud.font = "700 16px system-ui";
    hud.fillText(level ? themeNames[level.theme] : themeNames.start, width / 2, top);
    hud.fillStyle = "#cbd4dc";
    hud.font = "500 13px system-ui";
    hud.fillText(finaleHover && !finale.stage ? "VII · 마지막 장" : level ? level.name : "", width / 2, top + 25);
    if(finaleHover){
      hud.fillStyle = "#97a3b8";
      hud.font = "500 12px system-ui";
      const note = finale.rooms ? roomText(finale.rooms.length, 7) : "구역 없이 이어진 마지막 장.";
      hud.fillText(finale.stage ? note : "여섯 장을 지난 여행자에게만 보이는 그림자. 아직 문이 열리지 않았습니다.", width / 2, top + 48);
    }else if(level?.rooms && hover <= unlocked) drawRooms(level.rooms.length, hover, top + 52);
    hud.fillStyle = "#dfdecf";
    hud.font = "500 14px system-ui";
    hud.fillText("튜토리얼 다시하기", width / 2, height - 48);
    const settings = settingsBounds();
    hud.fillStyle = "#fffaf1";
    hud.beginPath();
    hud.roundRect(settings.x, settings.y, 46, 46, 12);
    hud.fill();
    hud.fillStyle = "#493b64";
    hud.font = "700 25px system-ui";
    hud.fillText("⚙", settings.x + 23, settings.y + 23);
    hud.fillStyle = "#fffaf1";
    hud.beginPath();
    hud.roundRect(settings.x - 54, settings.y, 46, 46, 12);
    hud.fill();
    drawFullscreenIcon(hud, settings.x - 31, settings.y + 23, "#493b64");
    hud.globalAlpha = 1;
    if(transition && !swallowing){
      const progress = reducedMotion.matches ? 1 : Math.min(1, (now - transition.started) / 900);
      hud.fillStyle = `rgba(0, 0, 0, ${MathUtils.smoothstep(progress, 0.18, 1)})`;
      hud.fillRect(0, 0, width, height);
    }
  }

  // 검은 원이 있으면 글자 묶음이 테두리에 걸리지 않도록 원 안쪽 아래에 놓는다. 숨 쉬며 줄어든 크기를 기준으로 해서 글자가 흔들리지 않는다.
  function captionTop():number{
    if(!eclipse) return height * 0.77;
    const edge = eclipse.localToWorld(new Vector3(0, -3.35 * 0.955 / eclipse.scale.y, 0)).project(camera);
    return Math.min(height * 0.81 + 24, (1 - edge.y) / 2 * height - 22);
  }

  function roomText(count:number, index:number):string{
    const done = progress.rooms[index] ?? 0;
    return progress.cleared >= index && !done ? "모든 구역 완료 · 다시 하면 1구역부터" : `${done + 1}구역 진행 중 · ${done + 1} / ${count}`;
  }

  // 구역이 나뉜 레벨은 구역 칸을 나란히 그린다. 깬 구역은 채우고, 이어서 할 구역은 테두리로 표시한다.
  function drawRooms(count:number, index:number, y:number):void{
    const done = progress.rooms[index] ?? 0;
    const cleared = progress.cleared >= index;
    const size = 34;
    const gap = 6;
    const left = width / 2 - (count * size + (count - 1) * gap) / 2;
    for(let room = 0; room < count; room++){
      const x = left + room * (size + gap);
      hud.beginPath();
      hud.roundRect(x, y - 3, size, 6, 3);
      hud.fillStyle = room < done ? "#e5c77d" : cleared && !done ? "rgba(229, 199, 125, 0.38)" : "rgba(203, 212, 220, 0.18)";
      hud.fill();
      if(room === done){
        hud.strokeStyle = "#e5c77d";
        hud.lineWidth = 1.5;
        hud.stroke();
      }
    }
    hud.fillStyle = "#b9c3cc";
    hud.font = "500 12px system-ui";
    hud.fillText(roomText(count, index), width / 2, y + 18);
  }

  canvas.addEventListener("pointerdown", (event):void => {
    if(event.button !== 0 || press || transition) return;
    onInteract();
    canvas.setPointerCapture(event.pointerId);
    press = {id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, dragged: false};
  }, options);
  canvas.addEventListener("pointermove", (event):void => {
    if(press?.id === event.pointerId){
      if(Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5) press.dragged = true;
      if(press.dragged){
        cube.rotation.y += (event.clientX - press.lastX) * 0.008;
        cube.rotation.x = MathUtils.clamp(cube.rotation.x + (event.clientY - press.lastY) * 0.008, -1.25, 1.25);
      }
      press.lastX = event.clientX;
      press.lastY = event.clientY;
    }else{
      const index = faceAt(event.clientX, event.clientY);
      finaleHover = index === 7;
      if(index && !finaleHover) hover = index;
    }
  }, options);
  canvas.addEventListener("pointerup", (event):void => {
    if(press?.id !== event.pointerId) return;
    const dragged = press.dragged;
    press = undefined;
    if(dragged) return;
    const settings = settingsBounds();
    if(event.clientX >= settings.x && event.clientX <= settings.x + 46 && event.clientY >= settings.y && event.clientY <= settings.y + 46){
      onSettings();
      return;
    }
    if(event.clientX >= settings.x - 54 && event.clientX <= settings.x - 8 && event.clientY >= settings.y && event.clientY <= settings.y + 46){
      onButton();
      toggleFullscreen();
      return;
    }
    if(Math.abs(event.clientX - width / 2) < 100 && event.clientY > height - 78){
      onButton();
      onTutorial();
      return;
    }
    const index = faceAt(event.clientX, event.clientY);
    // 터치에서는 호버가 없으므로 원을 누르면 정보를 띄운다.
    finaleHover = index === 7;
    if(index) select(index);
  }, options);
  canvas.addEventListener("pointercancel", ():void => {press = undefined;}, options);
  canvas.addEventListener("keydown", (event):void => {
    onInteract();
    if(event.key === "ArrowLeft" || event.key === "ArrowRight"){
      cube.rotation.y += event.key === "ArrowLeft" ? -Math.PI / 2 : Math.PI / 2;
      event.preventDefault();
    }else if(event.key === "ArrowUp" || event.key === "ArrowDown"){
      cube.rotation.x = MathUtils.clamp(cube.rotation.x + (event.key === "ArrowUp" ? -Math.PI / 2 : Math.PI / 2), -1.25, 1.25);
      event.preventDefault();
    }else if(event.key === "Enter"){
      const index = faceAt(width / 2, height / 2);
      if(index) select(index);
      event.preventDefault();
    }else if(event.key === '7' && eclipse){
      finaleHover = true;
      select(7);
      event.preventDefault();
    }else if(event.key.toLowerCase() === 'f'){
      onButton();
      toggleFullscreen();
      event.preventDefault();
    }else if(event.key.toLowerCase() === 't'){
      onButton();
      onTutorial();
      event.preventDefault();
    }
  }, options);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  canvas.focus({preventScroll: true});
  renderer.setAnimationLoop((now):void => {
    if(transition?.index === 7){
      // 큐브는 흐려지며 물러나고, 검은 원은 흐려지지 않은 채 화면을 덮을 때까지 커진다.
      const progress = reducedMotion.matches ? 1 : Math.min(1, (now - transition.started) / finaleDuration);
      for(const material of cubeMaterials) material.opacity = 1 - MathUtils.smoothstep(progress, 0, 0.55);
      cube.scale.setScalar(1 - MathUtils.smoothstep(progress, 0, 1) * 0.14);
      const cover = Math.hypot(camera.right, camera.top + 1) / 3.35 * 1.08;
      eclipse!.scale.setScalar(MathUtils.lerp(swell, cover, MathUtils.smoothstep(progress, 0.08, 1)));
      const material = disc!.material as MeshBasicMaterial;
      material.opacity = MathUtils.lerp(material.opacity, 1, Math.min(1, progress * 4));
      for(const {material: arc} of rim) arc.opacity = Math.min(arc.opacity, 1 - MathUtils.smoothstep(progress, 0, 0.45));
      if(progress >= 1){
        onLevel(7);
        return;
      }
    }else if(transition){
      const progress = reducedMotion.matches ? 1 : Math.min(1, (now - transition.started) / 900);
      cube.quaternion.slerpQuaternions(transition.from, transition.to, MathUtils.smoothstep(progress, 0, 0.75));
      cube.scale.setScalar(1 + progress * 0.72);
      if(progress >= 1){
        onLevel(transition.index);
        return;
      }
    }else if(!press && !reducedMotion.matches) cube.rotation.y += 0.00045;
    if(!transition){
      const shake = Math.max(0, 1 - (now - shakeStarted) / 420);
      cube.rotation.z = reducedMotion.matches ? 0 : Math.sin((now - shakeStarted) * 0.13) * 0.065 * shake;
    }
    if(eclipse && transition?.index !== 7){
      // 숨 쉬듯 원판이 옅어졌다 짙어지며 부풀었다 가라앉는다. 동작 줄이기에서는 멈춘다.
      const breath = reducedMotion.matches ? 1 : 0.5 + 0.5 * Math.sin(now * 0.0007);
      (disc!.material as MeshBasicMaterial).opacity = 0.42 + breath * 0.58;
      swell = reducedMotion.matches ? 1 : 0.955 + breath * 0.09;
      eclipse.scale.setScalar(swell);
    }
    renderer.render(scene, camera);
    draw(now);
  });
  return ():void => {
    listeners.abort();
    observer.disconnect();
    renderer.setAnimationLoop(null);
    scene.traverse((object):void => {
      if(object instanceof Mesh){
        object.geometry.dispose();
        if(Array.isArray(object.material)) for(const material of object.material) material.dispose();
        else object.material.dispose();
      }else if(object instanceof LineSegments){
        object.geometry.dispose();
        (object.material as LineBasicMaterial).dispose();
      }
    });
    for(const face of faces){
      const material = face.material as MeshBasicMaterial;
      material.map?.dispose();
    }
  };
}
