interface GameInput{
  rotate(pixels:number):void;
  stopRotating():void;
  pick(x:number, y:number):void;
  hover(x:number, y:number):void;
  clearHover():void;
  goToGoal():void;
}

export function bindInput(canvas:HTMLCanvasElement, input:GameInput):void{
  let press:{id:number; x:number; y:number; lastX:number; dragging:boolean;}|undefined;

  canvas.addEventListener("pointerdown", (event):void => {
    if(press || event.button !== 0 || !event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    press = {id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, dragging: false};
  });

  canvas.addEventListener("pointermove", (event):void => {
    if(press?.id !== event.pointerId){
      if(!press && event.pointerType === "mouse") input.hover(event.clientX, event.clientY);
      return;
    }
    if(!press.dragging && Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 5){
      press.dragging = true;
      canvas.classList.add("is-dragging");
      input.clearHover();
    }
    if(press.dragging){
      input.rotate(event.clientX - press.lastX);
      press.lastX = event.clientX;
    }
  });

  function endPress(event:PointerEvent):void{
    if(press?.id !== event.pointerId) return;
    const {dragging} = press;
    press = undefined;
    canvas.classList.remove("is-dragging");
    if(dragging) input.stopRotating();
    else if(event.type === "pointerup") input.pick(event.clientX, event.clientY);
  }

  canvas.addEventListener("pointerup", endPress);
  canvas.addEventListener("pointercancel", endPress);
  canvas.addEventListener("lostpointercapture", endPress);
  canvas.addEventListener("pointerleave", input.clearHover);

  canvas.addEventListener("keydown", (event):void => {
    if(event.key === "Enter" || event.key === ' ') input.goToGoal();
    else if(event.key === "ArrowLeft" || event.key === "ArrowRight"){
      input.rotate(event.key === "ArrowRight" ? 12.5 : -12.5);
      input.stopRotating();
    } else return;
    event.preventDefault();
  });
}
