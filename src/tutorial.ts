import type {HudAction} from "./input";
import {drawFullscreenIcon} from "./fullscreen";

export const tutorialSteps = [
  {action: "right", text: "청록색 발판을 오른쪽으로 밀어 주세요."},
  {action: "tap", text: "사다리 위쪽 발판을 눌러 올라가세요."},
  {action: "turn-right", text: "화면을 오른쪽으로 밀어 금빛 길 끝을 맞추세요."},
  {action: "tap", text: "주황색 발판을 눌러 사다리를 내려가세요."},
  {action: "up", text: "여행자가 탄 주황색 발판을 위로 올리세요."},
  {action: "turn-left", text: "화면을 왼쪽으로 밀어 민트색 길 끝을 맞추세요."},
  {action: "tap", text: "문 앞 발판을 눌러 길을 건너세요."},
] as const;

export interface ScreenPoint{
  x:number;
  y:number;
}

export interface TutorialCue{
  step:number;
  outline:readonly ScreenPoint[];
  anchor?:ScreenPoint;
}

interface HudState{
  cue?:TutorialCue;
  complete?:boolean;
  message?:string;
  time?:number;
  reducedMotion?:boolean;
  stageName?:string;
  roomProgress?:string;
  resetDisabled?:boolean;
  nextLevel?:boolean;
  levelNumber?:number;
  levelTitle?:string;
  entryTime?:number;
  levelsEnabled?:boolean;
  fastWalk?:boolean;
  cancelDisabled?:boolean;
  stats?:ClearStats;
  // 배경이 어두운 구역(관측 돔)에서는 글자를 밝게 쓴다.
  dark?:boolean;
}

// 완료 창에 보여 주는 기록. time은 밀리초다.
export interface ClearStats{
  time:number;
  interactions:number;
  walks:number;
}

interface Hud{
  resize(width:number, height:number, ratio:number):void;
  draw(state:HudState):void;
  controlAt(x:number, y:number, complete:boolean, levelsEnabled:boolean):HudAction|undefined;
}

interface ButtonBounds{
  x:number;
  y:number;
  w:number;
  h:number;
}

export function createHud(canvas:HTMLCanvasElement):Hud{
  const ctx = canvas.getContext("2d")!;
  const hand = new Path2D("M-5 24 L-17 11 Q-20 6 -16 3 Q-13 1 -8 5 L-4 8 L-4 -17 Q-4 -23 1 -23 Q7 -23 7 -17 L7 -4 Q12 -8 16 -2 Q22 -4 24 3 Q30 3 30 10 L29 19 Q28 26 23 29 L23 34 L0 34 L0 29 Z");
  let width = 0;
  let height = 0;
  let nextAvailable = false;
  let walkControlsY = 0;

  let cancelShown = false;

  function resize(nextWidth:number, nextHeight:number, ratio:number):void{
    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function panel(x:number, y:number, w:number, h:number, color:string, radius:number = 12):void{
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function label(value:string, x:number, y:number, color:string, font:string, maxWidth:number = width - 42):void{
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, maxWidth);
  }

  function bounds(action:HudAction):ButtonBounds{
    if(action === "continue" || action === "retry" || action === "next"){
      // 완료 창 버튼은 레벨 선택, 다시하기, (있으면) 다음 레벨 순서로 한 줄에 놓는다.
      const row:HudAction[] = nextAvailable ? ["continue", "retry", "next"] : ["continue", "retry"];
      const w = nextAvailable ? 96 : 120;
      return {x: (width - row.length * w - (row.length - 1) * 10) / 2 + row.indexOf(action) * (w + 10), y: height / 2 + 46, w, h: 44};
    }
    if(action === "levels"){
      const margin = Math.min(34, Math.max(14, width * 0.027));
      return {x: width - margin - 258, y: margin, w: 94, h: 46};
    }
    const margin = Math.min(34, Math.max(14, width * 0.027));
    if(action === "speed" || action === "cancel") return {x: width - margin - (action === "speed" ? 46 : 100), y: walkControlsY, w: 46, h: 46};
    return {x: width - margin - (action === "reset" ? 46 : action === "settings" ? 100 : 154), y: margin, w: 46, h: 46};
  }

  function controlAt(x:number, y:number, complete:boolean, levelsEnabled:boolean):HudAction|undefined{
    const actions:HudAction[] = complete ? ["settings", "fullscreen", "reset", "continue", "retry"] : cancelShown ? ["settings", "fullscreen", "reset", "speed", "cancel"] : ["settings", "fullscreen", "reset", "speed"];
    if(complete && nextAvailable) actions.push("next");
    if(levelsEnabled) actions.push("levels");
    return actions.find((action):boolean => {
      const b = bounds(action);
      return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    });
  }

  function button(action:HudAction, glyph:string, disabled:boolean = false, active:boolean = false):void{
    const {x, y, w, h} = bounds(action);
    const dark = active || action === "continue" || action === "next";
    const walkControl = action === "speed" || action === "cancel";
    ctx.globalAlpha = disabled ? 0.5 : 1;
    panel(x, y, w, h, dark ? "#493b64" : "#fffdf6ee");
    if(action === "fullscreen") drawFullscreenIcon(ctx, x + w / 2, y + h / 2, "#493b64");
    else label(glyph, x + w / 2, y + h / 2, dark ? "#ffffff" : "#493b64", action === "levels" ? "700 12px system-ui" : walkControl ? "800 15px system-ui" : dark || action === "retry" ? "700 14px system-ui" : "700 25px system-ui", w - 12);
    ctx.globalAlpha = 1;
  }

  function animatedLabel(value:string, y:number, gap:number):void{
    const characters = [...value];
    const widths = characters.map((character):number => ctx.measureText(character).width);
    let x = (width - widths.reduce((sum, item):number => sum + item, 0) - gap * (widths.length - 1)) / 2;
    for(let index = 0; index < widths.length; index++){
      ctx.fillText(characters[index], x, y);
      x += widths[index] + gap;
    }
  }

  function drawCue(cue:TutorialCue, time:number, reduced:boolean, safeBottom:number):void{
    const {action, text} = tutorialSteps[cue.step];
    const turning = action === "turn-right" || action === "turn-left";
    const tap = action === "tap";
    if(cue.outline.length){
      ctx.fillStyle = "rgba(14, 11, 22, 0.61)";
      ctx.fillRect(0, 0, width, height);
      ctx.beginPath();
      ctx.moveTo(cue.outline[0].x, cue.outline[0].y);
      for(const {x, y} of cue.outline.slice(1)) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000000";
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#fff1b7";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const range = Math.min(turning ? 122 : 65, width * 0.21);
    const dx = action === "turn-left" ? -range : action === "right" || turning ? range : 0;
    const dy = action === "up" ? -range : 0;
    const center = cue.anchor ?? {x: width / 2 - dx / 2, y: Math.max(96, height - safeBottom - 166)};
    const startX = Math.max(22, Math.min(width - 22, center.x));
    const startY = Math.max(48, Math.min(height - safeBottom - 110, center.y));
    const endX = Math.max(22, Math.min(width - 22, startX + dx));
    const endY = Math.max(48, startY + dy);
    const cycle = ((time % 1550) + 1550) % 1550 / 1550;
    const advance = reduced ? 0.35 : Math.min(1, Math.max(0, (cycle - 0.13) / 0.58));
    const travel = advance * advance * (3 - 2 * advance);
    if(!tap){
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = "#624d82";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke();
      const angle = Math.atan2(endY - startY, endX - startX);
      ctx.beginPath();
      ctx.moveTo(endX - 12 * Math.cos(angle - 0.55), endY - 12 * Math.sin(angle - 0.55));
      ctx.lineTo(endX, endY);
      ctx.lineTo(endX - 12 * Math.cos(angle + 0.55), endY - 12 * Math.sin(angle + 0.55));
      ctx.stroke();
    }else if(reduced || cycle > 0.42 && cycle < 0.76){
      ctx.beginPath();
      ctx.arc(startX, startY, 10 + (reduced ? 0 : (cycle - 0.42) * 32), 0, Math.PI * 2);
      ctx.strokeStyle = "#59426e";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(startX + (endX - startX) * travel, startY + (endY - startY) * travel + (tap ? 15 * Math.abs(1 - 2 * travel) : 0));
    ctx.globalAlpha = reduced || cycle < 0.8 ? 1 : 1 - (cycle - 0.8) * 4.8;
    ctx.scale(0.87, 0.87);
    ctx.translate(0, 23);
    ctx.fillStyle = "#fff8e8";
    ctx.strokeStyle = "#463456";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.fill(hand);
    ctx.stroke(hand);
    ctx.restore();

    const w = Math.min(408, width - 26);
    const y = height - safeBottom - 60;
    panel((width - w) / 2, y, w, 60, "#fffaf1");
    label(`${cue.step + 1} / ${tutorialSteps.length}`, width / 2, y + 17, "#705787", "700 11px system-ui", w - 26);
    label(text, width / 2, y + 38, "#362c42", "700 13px system-ui", w - 24);
  }

  function placeWalkControls(safeBottom:number, cue:boolean, message?:string):void{
    const margin = Math.min(34, Math.max(14, width * 0.027));
    let bottom = height - Math.max(margin, safeBottom);
    // 아래쪽 안내가 버튼 열까지 넓게 펼쳐지면 버튼을 그 위로 올린다.
    function reserve(w:number, top:number):void{
      if((width + w) / 2 > width - margin - 108) bottom = Math.min(bottom, top - 10);
    }
    if(cue) reserve(Math.min(408, width - 26), height - safeBottom - 60);
    if(message){
      ctx.font = "700 13px system-ui";
      reserve(Math.min(ctx.measureText(message).width, width - 42), height - safeBottom - (cue ? 78 : 22) - 10);
    }
    walkControlsY = bottom - 46;
  }

  function draw({cue, complete, message, time = 0, reducedMotion = false, stageName, roomProgress, resetDisabled, nextLevel, levelNumber, levelTitle, entryTime = 0, levelsEnabled, fastWalk = false, cancelDisabled = true, stats, dark = false}:HudState):void{
    nextAvailable = !!nextLevel;
    // 정지 버튼은 걷는 동안에만 보이고 눌린다.
    cancelShown = !complete && !cancelDisabled;
    ctx.clearRect(0, 0, width, height);
    const safeBottom = parseFloat(getComputedStyle(canvas).paddingBottom) || 14;
    if(cue) drawCue(cue, time, reducedMotion, safeBottom);
    if(stageName){
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = dark ? "#e4e0fa" : "#4c3e60";
      ctx.font = "700 13px system-ui";
      ctx.fillText(stageName, 14, 27, Math.max(90, Math.min(240, (levelsEnabled ? bounds("levels").x : width - 14) - 22)));
      if(roomProgress){
        ctx.font = "600 11px system-ui";
        ctx.fillText(roomProgress, 14, 46);
      }
    }
    if(levelNumber && !complete && entryTime < 3100){
      const fade = reducedMotion ? 1 : Math.min(1, entryTime / 550, (3100 - entryTime) / 650);
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = dark ? "#f1ecff" : "#493850";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "700 33px Georgia, serif";
      animatedLabel("Level. " + levelNumber, Math.max(90, height * 0.13), reducedMotion ? 0 : 12 * (1 - Math.min(1, entryTime / 1100)));
      ctx.font = "600 17px system-ui";
      animatedLabel(levelTitle ?? "", Math.max(126, height * 0.13 + 36), reducedMotion ? 0 : 7 * (1 - Math.min(1, entryTime / 1100)));
      ctx.restore();
    }
    if(message) label(message, width / 2, height - safeBottom - (cue ? 78 : 22), cue?.outline.length || dark ? "#fff8ed" : "#443551", "700 13px system-ui");
    if(complete){
      const w = Math.min(340, width - 32);
      panel(0, 0, width, height, "rgba(21, 15, 33, 0.36)", 0);
      panel((width - w) / 2, height / 2 - 112, w, 224, "#fffaf1");
      label("스테이지 완료", width / 2, height / 2 - 76, "#392c49", "800 23px system-ui", w - 20);
      label("여행자가 문에 도착했어요.", width / 2, height / 2 - 44, "#665776", "600 13px system-ui");
      if(stats){
        const seconds = Math.round(stats.time / 1000);
        const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
        label(`걸린 시간 ${clock} · 조작 ${stats.interactions}회 · 걷기 ${stats.walks}회`, width / 2, height / 2 + 4, "#493b64", "700 13px system-ui", w - 24);
      }
      button("continue", "레벨 선택");
      button("retry", "다시하기");
      if(nextAvailable) button("next", "다음 레벨");
    }
    button("settings", "⚙");
    button("fullscreen", "");
    button("reset", '↺', resetDisabled);
    if(levelsEnabled) button("levels", "레벨 선택");
    if(!complete){
      placeWalkControls(safeBottom, !!cue, message);
      if(cancelShown) button("cancel", '■');
      button("speed", fastWalk ? "2×" : "1×", false, fastWalk);
    }
  }

  return {resize, draw, controlAt};
}

