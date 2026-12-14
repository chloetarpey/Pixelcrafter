let riding=false,pedal=0,bikeVertical=0
function toggleBike(){
  if(!state.hasBike||underground()||state.house)return
  stopAction()
  fishing=null
  swing=0
  equipped=-1
  riding=!riding
  bikeVertical=0
  hotSlot=riding?state.slots.indexOf('Bike'):-1
  sound('click')
}
function bikeSprite(p,phase){
  function line(x,y,u,v,color,width=2){
    p.strokeStyle=color
    p.lineWidth=width
    p.beginPath()
    p.moveTo(x,y)
    p.lineTo(u,v)
    p.stroke()
  }
  for(const x of [-13,13]){
    for(const [r,c] of [[8,'#222039'],[6,'#e2edff']]){
      p.strokeStyle=c
      p.lineWidth=2
      p.beginPath()
      p.arc(x,-9,r,0,Math.PI*2)
      p.stroke()
    }
    for(let i=0;i<4;i++){
      const a=phase*2+i*Math.PI/2
      line(x,-9,x+6*Math.cos(a),-9+6*Math.sin(a),'#737a98',1)
    }
  }
  for(const [a,b,c,d] of [[-13,-9,-5,-19],[-13,-9,0,-9],[-5,-19,0,-9],[0,-9,9,-19],[-5,-19,9,-19],[9,-19,13,-9]]){
    line(a,b,c,d,'#672f46',4)
    line(a,b,c,d,'#ff6045')
  }
  line(-10,-21,-2,-21,ink,4)
  line(10,-18,8,-25,ink,3)
  line(7,-25,14,-25,ink,3)
  line(0,-9,4*Math.cos(phase),-9+4*Math.sin(phase),cream)
  p.fillStyle=gold
  p.fillRect(-2,-11,4,4)
}
function drawVerticalRider(back){
  const girl=state.style==='girl',cap=state.style==='boy'
  const {hair:dye,hat,cut}=state.look
  const hair=!cap&&dye||(girl?'#85402e':'#54302b'),capColor=dye||'#f44e37'
  const lift=Math.round(3*Math.sin(pedal))
  const sway=Math.round(Math.cos(pedal))
  rect(-3,-17,6,16,'#222039')
  rect(-2,-15,4,15,'#222039')
  for(let i=0;i<3;i++){
    const tread=(Math.floor(pedal*8)+i*4)%12
    rect(-1,back?-14+tread:-3-tread,2,1,'#737a98')
  }
  for(const side of [-1,1]){
    const foot=-12+side*lift
    rect(side*5-2,-20,5,foot+22,'#181625')
    rect(side*5-3,foot,6,3,ink)
    rect(side*5-2,foot,4,1,cream)
    rect(side*4-2,foot+3,4,2,'#672f46')
  }
  ctx.save()
  ctx.translate(sway,-12-Math.abs(sway))
  ctx.beginPath()
  ctx.rect(girl||hat?-20:-10,-48,girl||hat?40:20,42)
  ctx.clip()
  hero(ctx,state.style,0,1,state.look)
  if(back){
    rect(-10,-33,20,19,'#100e16')
    rect(-9,-32,18,17,hair)
    rect(-7,-30,11,2,dye&&!cap?'#ffffff3d':girl?'#b3603b':'#744538')
    if(cap&&!hat){
      rect(-8,-34,16,7,capColor)
      rect(-9,-29,18,3,dye||'#ae3031')
      rect(-3,-29,6,2,cream)
    }
    if(girl&&cut)hairBack(cut,rect,hair)
    else if(girl){
      rect(-8,-18,16,7,hair)
      rect(-5,-22,2,9,dye?'#ffffff3d':'#a85636')
    }
    if(hat)hatArt(ctx,hat)
  }else{
    rect(-7,-23,16,7,'#ffc685')
    for(const x of [-5,3])rect(x,-22,2,4,'#100e16')
    if(cap&&!hat)rect(-10,-28,20,3,dye||'#b33232')
  }
  ctx.restore()
  if(state.wearing)headphones(ctx,sway,-12-Math.abs(sway))
  rect(-2,-20,4,12,'#672f46')
  rect(-1,-19,2,11,'#ff6045')
  if(!back)rect(-13,-21,26,3,ink)
  for(const side of [-1,1]){
    rect(side*11-2,back?-26:-22,4,4,'#ffb678')
    if(back)rect(side*13-1,-27,3,3,ink)
  }
  rect(-3,-17,6,4,ink)
  rect(-2,-16,4,2,back?'#ff4545':cream)
}
function drawRider(){
  if(bikeVertical)return drawVerticalRider(bikeVertical<0)
  ctx.save()
  ctx.translate(0,-12)
  hero(ctx,state.style,0,player.face,state.look)
  if(state.wearing)headphones(ctx,0,0,true)
  rect(7,-14,6,4,'#ffb678')
  ctx.restore()
  ctx.scale(player.face,1)
  bikeSprite(ctx,pedal)
  rect(-2+4*Math.cos(pedal),-12+4*Math.sin(pedal),6,3,ink)
}
