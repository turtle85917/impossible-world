import type {AudioVolumes} from "./audio";

interface SettingsPanel{
  open(focus:HTMLElement):void;
  close():void;
}

export function createSettings(initial:AudioVolumes, onChange:(volumes:AudioVolumes)=>void, onButton:()=>void):SettingsPanel{
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:3;touch-action:none;display:none";
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "소리 설정. Master, BGM, SFX 볼륨을 조절합니다.");
  document.querySelector<HTMLElement>(".stage")!.append(canvas);
  const ctx = canvas.getContext("2d")!;
  const labels = ["Master", "BGM", "SFX"] as const;
  let values = {...initial};
  let focused:HTMLElement|undefined;
  let dragging:number|undefined;
  let selected = 0;

  function layout():{x:number; y:number; width:number; height:number; barX:number; barWidth:number}{
    const width = Math.min(370, window.innerWidth - 32);
    const height = 336;
    const x = (window.innerWidth - width) / 2;
    const y = (window.innerHeight - height) / 2;
    return {x, y, width, height, barX: x + 34, barWidth: width - 68};
  }

  function draw():void{
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "rgba(12, 15, 23, 0.68)";
    ctx.fillRect(0, 0, width, height);
    const box = layout();
    ctx.fillStyle = "#fffaf1";
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.width, box.height, 18);
    ctx.fill();
    ctx.fillStyle = "#43394d";
    ctx.font = "700 22px system-ui";
    ctx.textAlign = "left";
    ctx.fillText("소리 설정", box.x + 30, box.y + 42);
    ctx.font = "700 22px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("×", box.x + box.width - 30, box.y + 40);
    for(let index = 0; index < labels.length; index++){
      const key = labels[index].toLowerCase() as keyof AudioVolumes;
      const y = box.y + 104 + index * 75;
      ctx.textAlign = "left";
      ctx.font = "600 15px system-ui";
      ctx.fillStyle = index === selected ? "#27766d" : "#43394d";
      ctx.fillText(labels[index], box.barX, y - 18);
      ctx.textAlign = "right";
      ctx.fillText(Math.round(values[key] * 100) + "%", box.barX + box.barWidth, y - 18);
      ctx.fillStyle = "#ddd5df";
      ctx.beginPath();
      ctx.roundRect(box.barX, y, box.barWidth, 10, 5);
      ctx.fill();
      ctx.fillStyle = "#6b9d99";
      ctx.beginPath();
      ctx.roundRect(box.barX, y, Math.max(1, box.barWidth * values[key]), 10, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(box.barX + box.barWidth * values[key], y + 5, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#43394d";
    }
  }

  function change(index:number, x:number):void{
    const box = layout();
    const key = labels[index].toLowerCase() as keyof AudioVolumes;
    values = {...values, [key]: Math.max(0, Math.min(1, (x - box.barX) / box.barWidth))};
    onChange(values);
    draw();
  }

  function close():void{
    if(canvas.style.display === "none") return;
    canvas.style.display = "none";
    dragging = undefined;
    onButton();
    focused?.focus({preventScroll: true});
  }

  function open(focus:HTMLElement):void{
    if(canvas.style.display !== "none") return;
    focused = focus;
    canvas.style.display = "block";
    onButton();
    draw();
    canvas.focus({preventScroll: true});
  }

  canvas.addEventListener("pointerdown", (event):void => {
    const box = layout();
    if(event.clientX > box.x + box.width - 58 && event.clientY > box.y + 10 && event.clientY < box.y + 65){
      close();
      return;
    }
    for(let index = 0; index < labels.length; index++){
      const y = box.y + 104 + index * 75;
      if(event.clientX >= box.barX - 15 && event.clientX <= box.barX + box.barWidth + 15 && Math.abs(event.clientY - y - 5) < 25){
        dragging = index;
        selected = index;
        canvas.setPointerCapture(event.pointerId);
        change(index, event.clientX);
        return;
      }
    }
    if(event.clientX < box.x || event.clientX > box.x + box.width || event.clientY < box.y || event.clientY > box.y + box.height) close();
  });
  canvas.addEventListener("pointermove", (event):void => {
    if(dragging !== undefined) change(dragging, event.clientX);
  });
  canvas.addEventListener("pointerup", ():void => {dragging = undefined;});
  canvas.addEventListener("pointercancel", ():void => {dragging = undefined;});
  canvas.addEventListener("keydown", (event):void => {
    if(event.key === "Escape") close();
    else if(event.key === "ArrowUp" || event.key === "ArrowDown"){
      selected = Math.max(0, Math.min(2, selected + (event.key === "ArrowDown" ? 1 : -1)));
      draw();
      event.preventDefault();
    }else if(event.key === "ArrowLeft" || event.key === "ArrowRight"){
      const key = labels[selected].toLowerCase() as keyof AudioVolumes;
      values = {...values, [key]: Math.max(0, Math.min(1, values[key] + (event.key === "ArrowRight" ? 0.05 : -0.05)))};
      onChange(values);
      draw();
      event.preventDefault();
    }
  });
  window.addEventListener("resize", ():void => {if(canvas.style.display !== "none") draw();});
  return {open, close};
}
