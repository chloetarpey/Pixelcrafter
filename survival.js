const trees=objects.filter(o=>o.kind==='tree')
const slimes=[]
const splashes=[]
let aim=null
let approach=[]
function routeToTree(tree){
  const start={x:player.x,y:player.y}
  const queue=[start]
  const visited=new Set()
  for(const point of queue){
    if(visited.size>5000)break
    if(Math.hypot(tree.x-point.x,tree.y-point.y)<40){
      const path=[]
      for(let p=point;p.previous;p=p.previous)path.push(p)
      return path
    }
    for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8],[8,8],[8,-8],[-8,8],[-8,-8]]){
      const x=point.x+dx,y=point.y+dy
      const id=Math.round(x)+','+Math.round(y)
      if(visited.has(id))continue
      visited.add(id)
      if(walkable(x,y))queue.push({x,y,previous:point})
    }
  }
  return []
}
let hurt=0,spawnDelay=0,swing=0,heldTarget=null,actionPointer=null
let chop=0,fall=null
let blocking=false,guardPose=0
const cycle=200
const duskStart=cycle-50
const fadeSeconds=12
function darkness(){
  return Math.max(0,Math.min(1,(state.clock-duskStart)/fadeSeconds,(cycle-state.clock)/fadeSeconds))
}
function restoreWorld(data){
  state.clock=data?.clock??0
  if(!data?.cycleSeconds&&state.clock>=50)state.clock+=cycle-100
  state.cycleSeconds=cycle
  state.hearts=data?.hearts??10
  state.logs=data?.logs??0
  state.apples=data?.apples??0
  state.felled={...data?.felled}
  state.drops=(data?.drops??[]).slice()
  slimes.length=0
  splashes.length=0
  hurt=spawnDelay=swing=0
  fall=null
  drawVitals()
}
function drawVitals(){
  const hud=$('vitals')
  const pen=hud.getContext('2d')
  pen.clearRect(0,0,120,26)
  hud.setAttribute('aria-label',state.hearts+' hearts')
  const heart=['.###.###.','#rrr#rrr#','#rwwrrrr#','#rwrrrrr#','#rrrrrrr#','.#rrrrr#.','..#rrr#..','...#r#...','....#....']
  for(let i=0;i<10;i++){
    heart.forEach((row,y)=>Array.from(row).forEach((pixel,x)=>{
      if(pixel==='.')return
      pen.fillStyle=pixel==='#'?'#301c36':i>=state.hearts?'#645770':pixel==='w'?'#ffded3':y>4?'#cc2443':'#ff4b57'
      pen.fillRect(i*12+x,y,1,1)
    }))
  }
}
function logIcon(pen,x,y){
  for(const [left,top,w,h,c] of [[0,1,14,8,ink],[2,0,10,10,ink],[1,2,12,6,wood],[2,1,10,2,'#edaa58'],[2,4,6,1,'#c57939'],[9,2,4,6,'#ffcf77'],[10,4,2,2,wood]]){
    pen.fillStyle=c
    pen.fillRect(x+left,y+top,w,h)
  }
}
function beginSwing(){
  swing=.32
  sound(equipped===2?'sword':equipped<0?'punch':'swing')
}
function swingReach(){
  if(state.tools[equipped]===undefined||state.tools[equipped]<0){
    const elapsed=.32-swing
    if(elapsed>=.16)return 0
    return elapsed<.06?elapsed/.06:(.16-elapsed)/.1
  }
  return Math.sin(swing/.32*Math.PI)**2
}
function stopAction(){
  approach=[]
  aim=null
  blocking=false
  guardPose=0
  heldTarget=null
  actionPointer=null
  chop=0
}
function hopHeight(o){
  if(o.kind==="zombie")return 7
  return Math.round(6*Math.max(0,Math.sin(o.phase)))
}
function meleeRange(){
  return equipped!==2?27:state.tools[2]===6?65:56
}
function enemies(){
  return underground()?zombieList:slimes
}
function aimedEnemy(directOnly=false){
  if(underground()&&climb)return null
  const x=aim.x,y=aim.y
  const length=Math.hypot(x,y)
  let best=null,score=Infinity
  for(const o of enemies()){
    const d=distance(o)
    if(d>meleeRange())continue
    const dx=o.x-player.x,dy=o.y-player.y
    const miss=Math.hypot(dx-x,dy-hopHeight(o)-y)
    // A sword sweeps whatever is in front of it; other tools need a closer, truer hit on a slime.
    const small=o.kind==='slime'&&equipped!==2
    const direct=miss<=(small?14:23)
    const facing=dx*x+dy*y>=.48*d*length&&(!small||d<=21)
    if(!direct&&(directOnly||(!facing&&d>20)))continue
    const rank=direct?miss:30+d
    if(rank<score){
      best=o
      score=rank
    }
  }
  return best
}
function strike(enemy){
  beginSwing()
  sound(enemy.kind==='slime'?'slimeHit':'hit')
  player.face=enemy.x<player.x?-1:1
  enemy.hp-=equipped===2?2+state.tools[2]:1
  enemy.flash=.19
  splashes.push({x:enemy.x,y:enemy.y-10-hopHeight(enemy),age:0,lethal:enemy.hp<=0})
  const length=distance(enemy)||1
  enemy.recoilX=(enemy.x-player.x)/length
  enemy.recoilY=(enemy.y-player.y)/length
  if(enemy.hp<=0){
    enemies().splice(enemies().indexOf(enemy),1)
    heldTarget=null
  }
}
function nearbyTree(){
  if(underground())return null
  let closest=null
  let range=50
  for(const tree of trees){
    if(state.felled[tree.id])continue
    const d=distance(tree)
    if(d<=range){
      closest=tree
      range=d
    }
  }
  return closest
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  if(mode!=='play'||actionPointer!==null)return
  if(state.house)return talk()
  if(riding)toggleBike()
  if(heldItem()===portalGun&&useGun(e))return
  if(e.button===2){
    const at=worldPoint(e.clientX,e.clientY)
    if(tamePet(at))return
    if(state.torchOn&&placeTorch(at.x,at.y))return
    actionPointer=e.pointerId
    canvas.setPointerCapture(actionPointer)
    blocking=true
    swing=0
    return
  }
  if(e.button!==0)return
  const {x,y}=worldPoint(e.clientX,e.clientY)
  if(fishAt(x,y))return
  if(equipped===tableSlot){
    placeTable(x,y)
    return
  }
  if(localTables().some(o=>onTable(o,x,y)&&distance(o)<=tableReach)){
    openInventory(true)
    return
  }
  const rock=underground()&&rocks().find(o=>distance(o)<50&&Math.hypot(o.x-x,o.y-10-y)<21)
  aim={x:x-player.x,y:y-player.y+10}
  const trunk=!underground()&&trees.find(o=>!state.felled[o.id]&&Math.abs(x-o.x)<=29&&y>=o.y-62&&y<=o.y+7)
  const enemy=aimedEnemy(Boolean(trunk||rock))
  heldTarget=enemy||rock
  if(!heldTarget&&e.pointerType==='touch'&&(interact(x,y)||state.torchOn&&placeTorch(x,y)))return
  if(!heldTarget)heldTarget=nearbyTree()||trunk
  actionPointer=e.pointerId
  canvas.setPointerCapture(actionPointer)
  if(!heldTarget){
    beginSwing()
    player.face=x<player.x?-1:1
    return
  }
  if(heldTarget.kind==='tree'&&distance(heldTarget)>50){
    approach=routeToTree(heldTarget)
    swing=0
  }
  player.face=heldTarget.x<player.x?-1:1
  if(enemy)strike(enemy)
  else if(!approach.length)beginSwing()
}
canvas.onpointermove=e=>{
  if(aim&&actionPointer===e.pointerId){
    const {x,y}=worldPoint(e.clientX,e.clientY)
    aim.x=x-player.x
    aim.y=y-player.y+10
  }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(actionPointer===e.pointerId)stopAction()
}
function harvest(dt){
  if(blocking)guardPose=Math.min(1,guardPose+dt*10)
  swing=Math.max(0,swing-dt)
  if(aim&&!heldTarget){
    heldTarget=nearbyTree()
  }
  if(aim&&swing===0&&(!heldTarget||enemies().includes(heldTarget))){
    heldTarget=aimedEnemy()
    if(heldTarget)strike(heldTarget)
    else beginSwing()
  }
  if(fall){
    fall.age+=dt
    if(fall.age>=.55)fall=null
  }
  if(heldTarget&&!enemies().includes(heldTarget)){
    const o=heldTarget
    if(approach.length)return
    if(distance(o)>50)stopAction()
    else if(o.kind==='ore')mine(o,dt)
    else{
      chop+=dt*(1+(equipped===0?.55*(state.tools[0]+1):0))
      player.face=o.x<player.x?-1:1
      if(swing===0)beginSwing()
      if(chop>=1.4){
        sound('timber')
        fall={tree:o,age:0,side:player.face}
        state.felled[o.id]=true
        state.regrow[o.id]=state.elapsed+100
        for(const dx of [12,26,40]){
          state.drops.push({kind:'log',source:o.id,x:o.x+fall.side*dx,y:o.y+(dx===26?6:-3)})
        }
        if(Math.random()<.03){
          state.drops.push({kind:'apple',source:o.id,x:o.x+fall.side*20,y:o.y-14})
        }
        stopAction()
        save()
      }
    }
  }
  if(underground())return
  const remaining=state.drops.filter(o=>{
    if(o.source===fall?.tree.id||distance(o)>16)return true
    if(o.kind==='apple')state.apples++
    else state.logs++
    return false
  })
  if(remaining.length!==state.drops.length){
    sound('pickup')
    state.drops=remaining
    drawVitals()
    save()
  }
}
function drawTree(o){
  if(fall?.tree===o){
    const t=Math.min(1,fall.age/.45)
    ctx.rotate(fall.side*t*t*Math.PI/2)
  }else if(heldTarget===o&&!approach.length){
    const impact=swingReach()
    ctx.rotate(player.face*impact*.045)
    const t=equipped<0?(.26-swing)/.16:1-swing/.16
    if(t>0&&t<1){
      for(const dx of [-13,8,16]){
        rect(dx*t,-9-10*Math.sin(t*Math.PI)+6*t,2,2,'#fdc36d')
      }
    }
  }
  tree()
}
function stomp(){
  let landed=false
  for(let i=slimes.length-1;i>=0;i--){
    if(distance(slimes[i])>15)continue
    if(heldTarget===slimes[i])stopAction()
    slimes.splice(i,1)
    landed=true
  }
  if(landed){
    sound('slimeHit')
    height=10
    verticalSpeed=92
  }
}
function spawnSlime(){
  for(let i=0;i<16;i++){
    const angle=Math.random()*Math.PI*2
    const x=player.x+Math.cos(angle)*104
    const y=player.y+Math.sin(angle)*104
    if(!walkable(x,y))continue
    slimes.push({kind:'slime',x,y,hp:3,flash:0,phase:Math.random()*6})
    break
  }
}
function drawSlime(o){
  const impact=Math.min(1,o.flash/.19)
  const squash=Math.round(Math.max(0,-2*Math.sin(o.phase),4*impact))
  ctx.translate(Math.round(impact*2*Math.sin(impact*16)),-hopHeight(o))
  const top=-21+2*squash
  const width=11+squash
  const fill=o.flash>.11?'#fff8e5':'#7ae64a'
  rect(-width,top+3,width*2,-top-4,'#143b35')
  rect(2-width,top,width*2-4,-top,'#143b35')
  rect(2-width,top+4,width*2-4,-top-6,'#269c48')
  rect(3-width,top+2,width*2-6,-top-7,fill)
  rect(2-width,top+5,width*2-4,-top-11,fill)
  rect(5-width,top+3,6,2,'#dcffad')
  rect(4-width,top+5,2,2,'#dcffad')
  for(const side of [-1,1]){
    if(o.flash>0)rect(side*5-2,top+6,4,2,'#0e3026')
    else rect(side*5-1,top+8,2,4,'#0e3026')
    rect(side*6-1,top+12,3,1,'#ff9c82')
  }
  rect(-1,top+12,3,1,'#0e3026')
}
function drawSplashes(){
  for(const burst of splashes){
    const t=burst.age/.3
    const count=burst.lethal?12:7
    for(let i=0;i<count;i++){
      const angle=i*2*Math.PI/count
      const radius=5+t*(burst.lethal?23:14)
      const size=Math.ceil((1-t)*(burst.lethal?4:3))
      rect(burst.x+radius*Math.cos(angle),burst.y+radius*Math.sin(angle)+12*t*t,
        size,size,i%3?'#91f358':'#fff8cd')
    }
  }
}
function survival(dt){
  for(const burst of splashes)burst.age+=dt
  while(splashes.length&&splashes[0].age>=.3)splashes.shift()
  state.clock=(state.clock+dt)%cycle
  hurt=Math.max(0,hurt-dt)
  resourceTick(dt)
  followPlayer(dt)
  harvest(dt)
  if(underground()){
    noticeWall()
    tickZombies(dt)
    return
  }
  roam(dt)
  if(darkness()<.65){
    if(slimes.length){
      slimes.length=0
      if(heldTarget?.kind==='slime')stopAction()
    }
    spawnDelay=0
    return
  }
  spawnDelay-=dt
  if(spawnDelay<=0&&slimes.length<2){
    spawnSlime()
    spawnDelay=12
  }
  for(const o of slimes){
    o.flash=Math.max(0,o.flash-dt)
    if(o.flash>0&&o.recoilX!==undefined){
      const push=Math.min(80*dt*o.flash/.19,Math.max(0,meleeRange()-distance(o)-1))
      const x=o.x+push*o.recoilX,y=o.y+push*o.recoilY
      if(walkable(x,y))Object.assign(o,{x,y})
    }
    o.phase+=dt*6
    const d=distance(o)
    if(d>13&&!o.flash){
      const stride=dt*(15+Math.max(0,Math.sin(o.phase))*43)/d
      const x=o.x+(player.x-o.x)*stride
      const y=o.y+(player.y-o.y)*stride
      if(walkable(x,o.y))o.x=x
      if(walkable(o.x,y))o.y=y
    }
    if(d<14&&!hurt&&!o.flash&&height===0){
      if(blocking){
        o.recoilX=o.recoilY=0
        const direction=Math.atan2(o.y-player.y,o.x-player.x)
        const push=state.shieldOn?25:12
        const x=o.x+Math.cos(direction)*push
        const y=o.y+Math.sin(direction)*push
        if(walkable(x,y))Object.assign(o,{x,y})
        o.flash=.24
        continue
      }
      takeHit()
      if(mode==='dead')return
    }
  }
}
function takeHit(){
  sound('hurt')
  hurt=1.25
  state.hearts--
  drawVitals()
  save()
  if(!state.hearts)show('dead')
}
function nightOverlay(){
  const dark=darkness()
  if(dark){
    ctx.save()
    ctx.globalAlpha=dark
    if(state.torchOn){
      const camera=cameraOffset()
      const x=player.x+camera.x-13*player.face,y=player.y+camera.y-24-height
      const shade=ctx.createRadialGradient(x,y,10,x,y,108)
      shade.addColorStop(0,'#100c3000')
      shade.addColorStop(1,'#100c30a6')
      rect(0,0,W,H,shade)
      rect(x-100,y-100,200,200,torchGlow(x,y))
    }else rect(0,0,W,H,'#100c30a6')
    for(let i=0;i<W*H/1050;i++){
      const x=(i*73.41+11)%W,y=(i*i*3.71+7)%H
      const glow=(Math.sin(state.clock*3+i*21)+1)/2
      ctx.globalAlpha=dark*(.2+.8*glow)
      rect(x,y,1,1,'#fff5ef')
      if(glow>.94&&i%4===0){
        rect(x-1,y,3,1,'#dbdaff')
        rect(x,y-1,1,3,'#dbdaff')
      }
    }
    ctx.restore()
  }
  if(hurt>1)rect(0,0,W,H,'#ff23442b')
}
$('respawn').onclick=()=>{
  riding=false
  state.cave=null
  resetCave()
  thoughtAt=null
  restoreWorld({...state,clock:0,hearts:10})
  Object.assign(player,{x:0,y:0,face:1})
  streamWorld()
  resetFollowers()
  height=verticalSpeed=0
  show('play')
  save()
}
