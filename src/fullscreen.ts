// 브라우저 전체화면 전환. 지원하지 않는 브라우저(iPhone Safari 등)에서는 아무 일도 하지 않는다.
export function toggleFullscreen():void{
  if(document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.()?.catch(():void => {});
}

// 네 모서리 꺾쇠 아이콘. 전체화면일 때는 꺾쇠가 안쪽을 향해 나가기를 뜻한다.
export function drawFullscreenIcon(ctx:CanvasRenderingContext2D, x:number, y:number, color:string):void{
  const inward = !!document.fullscreenElement;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for(const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){
    const cx = x + sx * (inward ? 4 : 9);
    const cy = y + sy * (inward ? 4 : 9);
    const dx = (inward ? sx : -sx) * 5;
    const dy = (inward ? sy : -sy) * 5;
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy);
    ctx.stroke();
  }
  ctx.restore();
}
