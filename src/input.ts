export type SlideAxis = "horizontal"|"vertical";
export type HudAction = "settings"|"fullscreen"|"reset"|"continue"|"retry"|"next"|"levels"|"speed"|"cancel";

interface GameInput{
  controlAt(x:number, y:number):HudAction|undefined;
  activateControl(action:HudAction):void;
  shortcut(key:string):boolean;
  isLocked():boolean;
  beginSlide(x:number, y:number):boolean;
  slide(dx:number, dy:number):void;
  endSlide(commit:boolean):void;
  nudge(axis:SlideAxis, direction:number):void;
  rotate(pixels:number):void;
  stopRotating():void;
  pick(x:number, y:number):void;
  hover(x:number, y:number):void;
  clearHover():void;
  goToNextTarget():void;
}

const gameplayKeys = new Set(["Enter", ' ', "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

export function bindInput(canvas:HTMLCanvasElement, input:GameInput, signal?:AbortSignal):()=>void{
  let press:{id:number; x:number; y:number; lastX:number; sliding:boolean; dragging:boolean; control?:HudAction;}|undefined;
  const blockedKeys = new Set<string>();
  const options = {signal};
  let shiftAlone = false;

  function cancelInput():void{
    if(!press) return;
    const {id, sliding} = press;
    press = undefined;
    canvas.classList.remove("is-dragging");
    if(canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    if(sliding) input.endSlide(false);
  }

  canvas.addEventListener("pointerdown", (event):void => {
    if(press || event.button !== 0 || !event.isPrimary) return;
    const control = input.controlAt(event.clientX, event.clientY);
    if(!control && input.isLocked()) return;
    canvas.setPointerCapture(event.pointerId);
    press = {id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, sliding: !control && input.beginSlide(event.clientX, event.clientY), dragging: false, control};
  }, options);

  canvas.addEventListener("pointermove", (event):void => {
    if(press?.id === event.pointerId && press.control){
      if(Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 8) press.dragging = true;
      return;
    }
    if(input.isLocked()) return;
    if(press?.id !== event.pointerId){
      if(!press && event.pointerType === "mouse") input.hover(event.clientX, event.clientY);
      return;
    }
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if(!press.dragging && Math.hypot(dx, dy) >= 5){
      press.dragging = true;
      canvas.classList.add("is-dragging");
      input.clearHover();
    }
    if(press.dragging){
      if(press.sliding) input.slide(dx, dy);
      else {
        input.rotate(event.clientX - press.lastX);
        press.lastX = event.clientX;
      }
    }
  }, options);

  function endPress(event:PointerEvent):void{
    if(press?.id !== event.pointerId) return;
    if(press.control){
      const {control, dragging} = press;
      cancelInput();
      if(event.type === "pointerup" && !dragging && input.controlAt(event.clientX, event.clientY) === control) input.activateControl(control);
      return;
    }
    if(input.isLocked()){
      cancelInput();
      return;
    }
    const {dragging, sliding} = press;
    press = undefined;
    canvas.classList.remove("is-dragging");
    const released = event.type === "pointerup";
    if(sliding) input.endSlide(released && dragging);
    else if(dragging) input.stopRotating();
    if(released && !dragging) input.pick(event.clientX, event.clientY);
  }

  canvas.addEventListener("pointerup", endPress, options);
  canvas.addEventListener("pointercancel", endPress, options);
  canvas.addEventListener("lostpointercapture", endPress, options);
  canvas.addEventListener("pointerleave", ():void => {
    if(!input.isLocked()) input.clearHover();
  }, options);

  canvas.addEventListener("keydown", (event):void => {
    const {key} = event;
    // Shift는 방향키와 함께 쓰므로 단독으로 눌렀다 뗐을 때만 단축키로 처리한다.
    if(key === "Shift"){
      if(!event.repeat) shiftAlone = true;
      return;
    }
    shiftAlone = false;
    if(!event.repeat && input.shortcut(key)){
      event.preventDefault();
      return;
    }
    if(!gameplayKeys.has(key)) return;
    event.preventDefault();
    if(input.isLocked()){
      blockedKeys.add(key);
      return;
    }
    if(event.repeat && blockedKeys.has(key)) return;
    blockedKeys.delete(key);

    if(key === "Enter" || key === ' ') input.goToNextTarget();
    else if(key === "ArrowUp" || key === "ArrowDown") input.nudge("vertical", key === "ArrowDown" ? 1 : -1);
    else {
      const direction = key === "ArrowRight" ? 1 : -1;
      if(event.shiftKey) input.nudge("horizontal", direction);
      else {
        input.rotate(direction * 12.5);
        input.stopRotating();
      }
    }
  }, options);

  canvas.addEventListener("keyup", (event):void => {
    if(event.key !== "Shift" || !shiftAlone) return;
    shiftAlone = false;
    input.shortcut("Shift");
  }, options);

  return cancelInput;
}
