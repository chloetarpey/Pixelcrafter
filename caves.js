const ladder={kind:'exit',x:0,y:0}
const depthStep=154
const zombieList=[]
let activeCave=null
let ladderReleased=false
let floorIndex=0,climb=null,fallSpeed=0,zombieDelay=0
function generateCave(seed,index){
  function roll(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed/4294967296*n)
  }
  const levels=[],shafts=[],nodes=[]
  const deposits=[[1,8],[2,8],[3,4],[5,6]]
  for(let row=0;row<4;row++){
    const left=row===0?-46:roll(5)*32-38
    const right=740+roll(9)*32
    const base=row*depthStep
    const platforms=[]
    let x=left,y=base
    const tiers=deposits[row]
    while(x<right-195){
      const end=Math.min(right,x+190+roll(140))
      const room={left:x,right:end,y,ceiling:y-86-roll(34)}
      platforms.push(room)
      const tier=tiers[platforms.length===1?0:roll(tiers.length)]
      const sx=x+48+roll(end-x-75)
      nodes.push({kind:'ore',x:row===0&&platforms.length===1?50:sx,y,tier,id:'vein-'+index+'-'+nodes.length})
      if(end-x>258){
        nodes.push({kind:'ore',x:sx>x+80?x+25:end-24,y,tier:tiers[platforms.length%tiers.length],id:'vein-'+index+'-'+nodes.length})
      }
      x=end
      y=base+(roll(3)-1)*10
      if(y===room.y)y+=y>base?-10:10
    }
    levels.push({left,right:x,platforms})
  }
  // Each pair of levels forms loops, so every branch has a route back.
  for(let row=0;row<3;row++){
    const left=Math.max(levels[row].left,levels[row+1].left)+45
    const right=Math.min(levels[row].right,levels[row+1].right)-45
    const count=2+roll(2)
    for(let i=0;i<count;i++){
      const center=left+(right-left)*(i+.22+roll(56)/100)/count
      let best=Infinity,shaft
      for(let x=left;x<=right;x+=3){
        const ends=levels.slice(row,row+2).map(level=>roomAt(level,x))
        if(ends.some(p=>x-p.left<20||p.right-x<20))continue
        if(shafts.some(s=>s.row===row-1&&Math.abs(s.x-x)<40))continue
        const score=Math.abs(x-center)+nodes.filter(n=>Math.abs(n.x-x)<29&&ends.some(p=>p.y===n.y)).length*65
        if(score<best){
          best=score
          shaft={row,x,top:ends[0].y,bottom:ends[1].y}
        }
      }
      if(shaft)shafts.push(shaft)
    }
  }

  // Split alternate galleries between two shafts to make side branches.
  for(const row of [1,3]){
    const access=shafts.filter(s=>s.row===row-1)
    const level=levels[row]
    const split=level.platforms.find(p=>p.right>access[0].x+35&&
      p.right<access[access.length-1].x-35&&
      !shafts.some(s=>Math.abs(s.x-p.right)<32))
    if(split)level.wallX=split.right
  }
  const row=1+roll(3)
  const rooms=levels[row].platforms
  const candidates=rooms.map(p=>({row,x:p.left+Math.floor((p.right-p.left)*.57),y:p.y-58,floor:p.y}))
  const quiet=candidates.filter(c=>!shafts.some(s=>s.row===row-1&&Math.abs(c.x-s.x)<55))
  const wall=quiet.length?quiet[roll(quiet.length)]:candidates[0]
  wall.cells=Array.from({length:11},()=>({period:.06+roll(110)/1000,offset:roll(40)}))
  return {levels,shafts,nodes,wall}
}
function roomAt(level,x){
  return level.platforms.find(p=>x>=p.left&&x<p.right)
}
function caveMap(){
  const id=state.cave
  if(activeCave?.id!==id){
    const {col,row}=caveCoords(id)
    const seed=state.caveSeeds[id]??(state.caveSeeds[0]^Math.imul(col,73856093)^Math.imul(row,19349663))
    activeCave={id,...generateCave(seed,id)}
  }
  return activeCave
}
function caveRoom(x,y){
  const row=Math.round(y/depthStep)
  const level=caveMap().levels[row]
  return level&&roomAt(level,x)
}
function resetCave(){
  zombieList.length=0
  ladderReleased=false
  zombieDelay=2
  floorIndex=0
  climb=null
  fallSpeed=0
}
function loadCaves(data){
  resetCave()
  state.caveSeeds=data?.caveSeeds?.slice()??[0,1].map(()=>Math.floor(Math.random()*4294967296))
  state.placedTorches=data?.placedTorches?.slice()??[]
  activeCave=null
  if(!data?.caveSeeds){
    const old=state.tables.filter(o=>o.cave!==null)
    state.tableCount+=old.length
    state.tables=state.tables.filter(o=>o.cave===null)
  }
}
function resumeCave(data){
  const room=data?.caveSeeds&&caveRoom(player.x,player.y)
  if(!room)Object.assign(player,{x:25,y:0,face:1})
  else player.y=room.y
  floorIndex=Math.round(player.y/depthStep)
}
function caveJump(){
  if(climb){
    // A jump can reach the upper ledge only within the jump's rise.
    floorIndex=climb.row+(player.y-climb.top>29?1:0)
    climb=null
    ladderReleased=true
    fallSpeed=-192
  }else if(fallSpeed===0)fallSpeed=-176
}
function crossesWall(level,x,next){
  return (x<level.wallX&&next>=level.wallX)||(x>=level.wallX&&next<level.wallX)
}
function caveMovement(dt,dx,dy){
  const level=caveMap().levels[floorIndex]
  const previousX=player.x
  if(Math.abs(dy)<=.5)ladderReleased=false
  if(!floorIndex&&!climb&&fallSpeed===0&&Math.abs(player.x-ladder.x)<=14&&dy<-.5)return crossPortal(ladder)
  if(!ladderReleased&&!climb&&fallSpeed===0&&Math.abs(dy)>.5){
    climb=caveMap().shafts.find(s=>Math.abs(s.x-player.x)<=15&&
      (dy>0?s.row===floorIndex:s.row+1===floorIndex))
  }
  if(climb){
    player.x=climb.x
    player.y+=dy*dt*92
    walking=Math.abs(dy)>.1
    if(player.y>=climb.bottom||player.y<=climb.top){
      const down=player.y>=climb.bottom
      floorIndex=climb.row+(down?1:0)
      player.y=down?climb.bottom:climb.top
      climb=null
    }
    return
  }
  if(dx&&swing===0&&!blocking)player.face=Math.sign(dx)
  const x=Math.max(level.left+10,Math.min(level.right-10,player.x+dx*dt*(sprinting?136:83)))
  const dest=roomAt(level,x)
  const blocked=zombieList.some(z=>z.row===floorIndex&&Math.abs(x-z.x)<17&&Math.abs(x-z.x)<Math.abs(z.x-player.x))
  if(!blocked&&!crossesWall(level,player.x,x)&&dest.y>=player.y)player.x=x
  const floor=roomAt(level,player.x).y
  fallSpeed+=540*dt
  player.y+=fallSpeed*dt
  if(player.y>=floor){
    fallSpeed=0
    player.y=floor
  }
  walking=previousX!==player.x
  if(!floorIndex&&player.x<-19&&dx<0)crossPortal(ladder)
}
function spawnZombie(){
  const level=caveMap().levels[floorIndex]
  const left=player.x>=level.wallX?level.wallX:level.left
  const right=player.x<level.wallX?level.wallX:level.right
  const direction=right-player.x>=player.x-left?1:-1
  const room=direction===1?right-player.x:player.x-left
  if(room<80)return
  const x=player.x+direction*Math.min(room-16,155)
  if(zombieList.some(z=>z.row===floorIndex&&Math.abs(z.x-x)<38))return
  zombieList.push({kind:'zombie',x,y:roomAt(level,x).y,row:floorIndex,face:-direction,hp:5,flash:0,phase:0})
}
function tickZombies(dt){
  zombieDelay-=dt
  if(!climb&&zombieDelay<=0&&zombieList.filter(z=>z.row===floorIndex).length<2){
    spawnZombie()
    zombieDelay=16
  }
  for(const z of zombieList){
    z.flash=Math.max(0,z.flash-dt)
    if(climb||z.row!==floorIndex)continue
    if(crossesWall(caveMap().levels[z.row],player.x,z.x))continue
    const dx=player.x-z.x
    z.face=dx<0?-1:1
    const level=caveMap().levels[z.row]
    if(Math.abs(dx)>18||z.flash){
      const velocity=z.flash?-58:22
      const next=Math.max(level.left+10,Math.min(level.right-10,z.x+z.face*velocity*dt))
      if(!crossesWall(level,z.x,next))z.x=next
      z.y=roomAt(level,z.x).y
      z.phase+=dt*8
    }
    if(Math.abs(dx)<22&&Math.abs(z.y-player.y)<36&&!z.flash&&!hurt){
      if(blocking)z.flash=state.shieldOn?.48:.25
      else takeHit()
      if(mode==='dead')return
    }
  }
}
function drawZombie(z){
  ctx.scale(z.face,1)
  const step=Math.round(Math.sin(z.phase)*2)
  const skin=z.flash>.1?'#fff1d9':'#83b972'
  rect(-8,-8,6,8+step,'#17162a')
  rect(2,-8,6,8-step,'#17162a')
  rect(-8,-16,16,10,'#55446e')
  rect(-6,-16,9,6,'#866591')
  rect(-10,-33,20,18,'#13232b')
  rect(-8,-31,17,15,skin)
  rect(-9,-35,14,5,'#243c37')
  rect(-10,-32,6,9,'#243c37')
  rect(-3,-30,4,3,'#243c37')
  for(const x of [-3,5]){
    rect(x,-25,4,4,'#14242c')
    rect(x+1,-24,3,2,'#ff6955')
  }
  rect(1,-19,6,2,'#30473b')
  rect(-8,-15,14,5,'#755985')
  rect(5,-15+step,12,4,skin)
  rect(12,-11+step,3,2,skin)
}
function torch(x,y){
  const glow=ctx.createRadialGradient(x,y,2,x,y,66+Math.sin(time*6+x)*3)
  glow.addColorStop(0,'#ffcf6e85')
  glow.addColorStop(1,'#ff9b3800')
  rect(x-72,y-72,144,144,glow)
  rect(x-2,y,4,13,'#774236')
  rect(x-4,y,8,4,'#ab7c58')
  oval(x,y-4,4,5,'#ff922f')
  rect(x-2,y-7,4,7,'#fff18f')
  rect(x+Math.round(Math.sin(time*9+x)*2),y-10,2,5,'#ffe05c')
}
function caveFloor(){
  rect(player.x-W,player.y-H,2*W,2*H,'#070912')
  const map=caveMap()
  for(const level of map.levels){
    for(const p of level.platforms){
      if(p.right<player.x-W/2-70||p.left>player.x+W/2+70||Math.abs(p.y-player.y)>H/2+165)continue
      const w=p.right-p.left
      const center=p.left+Math.floor(w/2)
      const bottom=p.y
      for(let x=p.left;x<p.right;x+=4){
        const edge=Math.abs((x-center)/w)*2
        const top=p.ceiling+Math.floor((edge**4*(bottom-p.ceiling-61)+5*Math.sin(x*.12)+3*Math.cos(x*.21))/4)*4
        const width=Math.min(4,p.right-x)
        rect(x,top-8,width,bottom-top+17,'#152331')
        rect(x,top,width,bottom-top,'#0c2632')
        rect(x,top+6,width,bottom-top-6,'#103847')
        const ridge=bottom-13-Math.round(9*Math.sin(x*.078)+4*Math.sin(x*.14))
        rect(x,ridge,width,bottom-ridge,'#0a1b29')
        if(x%7===0)rect(x,top,3,8+Math.abs(x%17),'#071623')
      }
      const light=ctx.createRadialGradient(center,bottom-45,2,center,bottom-45,60)
      light.addColorStop(0,'#52ced855')
      light.addColorStop(1,'#17647400')
      rect(center-60,bottom-96,120,96,light)
      for(let i=0;i<7;i++){
        const x=p.left+Math.floor((i+.5)*w/7)
        const h=9+Math.abs(x*17%28)
        rect(x,bottom-h,4,h,'#0a202b')
        rect(x-2,bottom-h+9,8,h-9,'#0a202b')
      }
      rect(p.left,bottom,w,8,'#293042')
      rect(p.left,bottom,w,3,'#528078')
      rect(p.left,bottom+8,w,9,'#121626')
      for(let x=p.left;x<p.right-6;x+=9){
        rect(x,bottom+3,6,3,'#394459')
        rect(x,bottom+14,9,3+Math.abs(x%13),'#121626')
        if(x%5===0)rect(x,bottom-3,5,4,'#72aa70')
      }
      torch(p.left+25,bottom-48)
    }
    if(level.wallX){
      const x=level.wallX
      const y=roomAt(level,x).y
      rect(x-6,y-118,12,135,'#080b14')
      for(let i=0;i<12;i++)rect(x-8-i%4,y-i*9,16+i%5,7,'#151928')
    }
  }
  for(const s of map.shafts){
    rect(s.x-17,s.top,34,s.bottom-s.top,'#0a1b27')
    for(const dx of [-11,8])rect(s.x+dx,s.top-5,4,s.bottom-s.top+5,'#814c39')
    for(let y=s.top;y<s.bottom;y+=10)rect(s.x-8,y,16,3,'#de995b')
  }
  for(const placed of localTorches()){
    const glow=ctx.createRadialGradient(placed.x,placed.y,2,placed.x,placed.y,78)
    glow.addColorStop(0,'#ffcf6e95')
    glow.addColorStop(1,'#ff9b3800')
    rect(placed.x-80,placed.y-80,160,160,glow)
    torchSprite(ctx,placed.x,placed.y)
  }
}
