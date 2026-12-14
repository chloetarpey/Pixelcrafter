const baseObjects=objects.slice()
const pets=[]
let fishing=null,petDelay=8
function caveCoords(id){
  if(id===0||id===1)return {col:id,row:0}
  const [col,row]=id.split(',').map(Number)
  return {col,row}
}
// Legacy underground saves return to the town entrance.
function caveEntrance(){return mouths[0]}
function spawnPet(cat,nearby=false){
  const start=nearby?(player.face<0?Math.PI:0):Math.random()*Math.PI*2
  for(const radius of nearby?[32,48,24]:[105]){
    for(let i=0;i<12;i++){
      const angle=start+i*Math.PI/6
      const x=player.x+radius*Math.cos(angle),y=player.y+radius*Math.sin(angle)
      if(!walkable(x,y)||pets.some(p=>Math.hypot(p.x-x,p.y-y)<20))continue
      pets.push({x,y,kind:'pet',cat,coat:Math.floor(Math.random()*3),
        angle:angle+Math.PI,speed:0,turn:nearby?3:0})
      return true
    }
  }
  return false
}
function roam(dt){
  streamWorld()
  if(fishing&&distance(fishing)>100)fishing=null
  petDelay-=dt
  if(petDelay<=0&&pets.length<3){
    petDelay=18+Math.random()*28
    spawnPet(Math.random()<.6)
  }
  for(let i=pets.length-1;i>=0;i--){
    const pet=pets[i]
    if(distance(pet)>420){pets.splice(i,1);continue}
    pet.turn-=dt
    if(pet.turn<=0){
      pet.turn=.8+Math.random()*2
      pet.angle=Math.random()*Math.PI*2
      pet.speed=Math.random()<.25?0:48
    }
    const x=pet.x+dt*pet.speed*Math.cos(pet.angle),y=pet.y+dt*pet.speed*Math.sin(pet.angle)
    if(walkable(x,y))movePet(pet,x,y,dt)
    else{
      pet.turn=0
      movePet(pet,pet.x,pet.y,dt)
    }
  }
}
function movePet(p,x,y,dt){
  const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)
  if(d<.001){
    p.moving=Math.max(0,(p.moving||0)-dt)
    return
  }
  // Retain the current view through small changes in diagonal movement.
  p.side=Math.abs(dx)>d*(p.side?.38:.62)
  p.facing=p.side?Math.sign(dx):Math.sign(dy)
  p.moving=.14
  p.phase=((p.phase||0)+d*.19)%(2*Math.PI)
  p.x=x
  p.y=y
}
const trail=[]
function resetFollowers(){
  trail.length=0
  state.companions.forEach((p,i)=>{
    Object.assign(p,{kind:'pet',x:player.x,y:player.y,angle:0,speed:0,moving:0,phase:0})
    const offset=(i%2?1:-1)*(22+Math.floor(i/2)*21)
    for(const dx of [offset,-offset,-12,12]){
      if(!walkable(player.x+dx,player.y))continue
      p.x+=dx
      break
    }
  })
}
function followPlayer(dt){
  if(!state.companions.length)return
  if(!trail.length)trail.push({x:player.x,y:player.y})
  // Keep evenly spaced points even while sprinting or at low frame rates.
  let gap=distance(trail[0])
  if(gap>300){resetFollowers();return}
  while(gap>=3){
    const last=trail[0]
    trail.unshift({x:last.x+(player.x-last.x)*3/gap,y:last.y+(player.y-last.y)*3/gap})
    gap=distance(trail[0])
  }
  trail.length=Math.min(trail.length,12+state.companions.length*8)
  state.companions.forEach((p,i)=>{
    const index=9+i*8
    if(trail.length<=index)return movePet(p,p.x,p.y,dt)
    const a=trail[index],b=trail[index-1]
    const dx=a.x+(b.x-a.x)*gap/3-p.x,dy=a.y+(b.y-a.y)*gap/3-p.y
    const d=Math.hypot(dx,dy)
    if(d<.2)return movePet(p,p.x,p.y,dt)
    const ratio=Math.min(1,dt*13,dt*(riding?760:210)/d)
    const x=p.x+dx*ratio,y=p.y+dy*ratio
    if(underground()||walkable(x,y))movePet(p,x,y,dt)
    else if(walkable(x,p.y))movePet(p,x,p.y,dt)
    else if(walkable(p.x,y))movePet(p,p.x,y,dt)
    else movePet(p,p.x,p.y,dt)
  })
}
function tamePet(point){
  if(underground()||equipped!==-1||state.slots[hotSlot]!=='Apple'||state.apples<1)return false
  const pet=pets.find(p=>distance(p)<=64&&Math.abs(p.x-point.x)<=10&&Math.abs(p.y-10-point.y)<=12)
  if(!pet)return false
  pets.splice(pets.indexOf(pet),1)
  state.apples--
  pet.loved=state.elapsed
  state.companions.push(pet)
  sound('coin')
  save()
  return true
}
// Each row is one game pixel. Both poses share the same paw baseline.
const petFaces={
  cat:[
    '..##......##..',
    '.#ff#....#ff#.',
    '.#fss####ssf#.',
    '.#fsffffffsf#.',
    '.#ffffffffff#.',
    '#ffffffffffff#',
    '#fff#ffff#fff#',
    '###f#ffff#f###',
    '#fffff##fffff#',
    '.##ffff#fff##.',
    '...#ffffff#...'
  ],
  dog:[
    '....########....',
    '..##ffffffff##..',
    '.#ss#ffffff#ss#.',
    '#sss#ffffff#sss#',
    '#sss#ffffff#sss#',
    '#ss#ffffffff#ss#',
    '.###f#ffff#f###.',
    '..#ffff##ffff#..',
    '...#ffff#fff#...',
    '....#ff#f#f#....'
  ]
}
const petBodies={
  cat:[
    '...#ssssss#...',
    '..#ffffffff#..',
    '.#fffffffff#..',
    '.#fffffffff#..',
    '#sffsff#fsf#..',
    '#fff##f#fff#..',
    '.##########...'
  ],
  dog:[
    '....##ffff##....',
    '....#ffffff##...',
    '....#fffffff#..#',
    '....#fffffff#..#',
    '....#ff#ff#f###.',
    '....#ff#ff#f##..',
    '....#########...'
  ]
}
const petPalettes={
  cat:[['#ffd5a6','#ffbf8c','#794837'],['#33303e','#484453','#14121d'],['#fffefa','#e5e1e0','#66595c']],
  dog:[['#ffd5a6','#e6ac86','#794837'],['#fff5dd','#986048','#603c34'],['#777079','#514752','#302933']]
}
function drawPet(p){
  const kind=p.cat?'cat':'dog'
  const [fur,shade,line]=petPalettes[kind][p.coat]
  const palette={f:fur,s:shade,'#':line}
  const moving=p.moving>0
  const step=moving?Math.round(Math.sin(p.phase)):0
  const left=p.cat?-7:-8
  const side=moving&&p.side
  const away=moving&&!side&&p.facing<0
  ctx.scale(side&&p.facing<0?-1:1,1)
  function stamp(rows,top,body,back=false){
    rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++){
        const facial=!body&&y>=6&&x>=4&&x<row.length-4
        const color=facial&&(back||side)?fur:palette[row[x]]
        if(!color)continue
        const stride=body&&y>=4&&(p.cat||x<12)?(x+left<0?step:-step):0
        if(y===4&&stride>0)rect(left+x,top+y,1,1,color)
        rect(left+x,top+y+stride,1,1,color)
      }
    })
  }
  ctx.translate(0,-Math.abs(step))
  if(side){
    // Side poses face right before mirroring. Keep the tail at the rump.
    rect(-10,-9+step,2,5,line)
    rect(-9,-7,4,3,line)
    rect(-9,-8+step,1,3,shade)
    rect(-7,-8,12,6,line)
    rect(-6,-7,10,4,fur)
    for(const x of [-6,1]){
      const stride=x<0?step:-step
      rect(x+stride,-4,3,4+stride,line)
      rect(x+stride+1,-4,1,3+stride,fur)
    }
    ctx.translate(3,0)
  }else stamp(petBodies[kind],-7,true)
  stamp(petFaces[kind],p.cat?-18:-17,false,away)
  if(p.cat&&p.coat===1&&!away){
    if(side)rect(1,-12,1,2,gold)
    else for(const x of [-3,2])rect(x,-12,1,2,gold)
  }
  if(p.coat===1&&!p.cat)rect(-3,-15,2,3,shade)
  if(side){
    rect(1,-12,1,2,p.cat&&p.coat===1?gold:line)
    rect(4,-11,2,1,line)
    rect(4,-10,1,1,line)
  }
  if(p.loved!==undefined){
    const collarY=p.cat?-7:-6
    rect(-3,collarY,side?5:6,1,'#d73f50')
    if(!away)rect(side?0:-1,collarY,2,2,gold)
    const age=state.elapsed-p.loved
    if(age<1.3){
      const y=-26-Math.round(age*8)
      rect(-3,y,2,2,'#ff4868')
      rect(1,y,2,2,'#ff4868')
      rect(-3,y+1,6,2,'#ff4868')
      rect(-2,y+3,4,1,'#ff4868')
      rect(-1,y+4,2,1,'#ff4868')
    }
  }
}
function fishAt(x,y){
  if(equipped!==rodSlot)return false
  if(underground())return false
  if(fishing){
    const age=state.elapsed-fishing.bite
    if(age>=0&&age<2){
      const roll=Math.random()
      give(goods.indexOf(roll<.67?'Perch':roll<.94?'Trout':'Sunfish'),1)
      sound('coin')
      save()
    }
    fishing=null
    return true
  }
  if(!water(x,y)||Math.hypot(x-player.x,y-player.y)>90)return false
  player.face=x<player.x?-1:1
  fishing={x,y,bite:state.elapsed+1.5+Math.random()*2}
  sound('swing')
  return true
}
function drawLine(){
  if(equipped!==rodSlot)fishing=null
  if(!fishing)return
  const {x,y,bite}=fishing
  const age=state.elapsed-bite
  if(age>2){fishing=null;return}
  const bob=y+Math.round(Math.sin(age*(age<0?5:24))*(age<0?1:3))
  ctx.strokeStyle=cream
  ctx.beginPath()
  ctx.moveTo(player.x+33*player.face,player.y-32-height)
  ctx.lineTo(x,bob)
  ctx.stroke()
  oval(x,bob,6,2,'#c4ffff')
  rect(x-2,bob-5,5,5,'#f54d49')
  rect(x-2,bob-3,5,2,cream)
  if(age>=0){
    rect(x-1,bob-22,3,9,gold)
    rect(x-1,bob-11,3,3,gold)
  }
}

function mapIcon(pen){
  for(let i=0;i<3;i++){
    const x=5+8*i,y=i===1?9:6
    pen.fillStyle='#492c39'
    pen.fillRect(x,y,10,21)
    pen.fillStyle=i===1?'#e5ad65':'#ffe7a0'
    pen.fillRect(x+1,y+2,8,17)
    pen.fillStyle='#5bad83'
    pen.fillRect(x+2,y+6,6,7)
  }
  pen.fillStyle='#c33647'
  pen.fillRect(21,10,5,5)
}
const atlas=$('atlas')
atlas.onclick=()=>atlas.close()
atlas.onclose=()=>show('play')
function openMap(){
  if(!state.hasMap||atlas.open)return
  const location=state.house?homes[houseIndex()]:underground()?caveEntrance(state.cave):player
  show('map')
  const pen=atlas.querySelector('canvas').getContext('2d')
  function fill(x,y,w,h,color){
    pen.fillStyle=color
    pen.fillRect(Math.round(x),Math.round(y),w,h)
  }
  const scale=276/(southCoast-northCoast)
  const mapX=x=>149+x*scale,mapY=y=>12+(y-northCoast)*scale
  fill(0,0,360,300,'#236399')
  for(let y=0;y<300;y++){
    const wy=northCoast+(y-12)/scale
    const depth=terrainRow(wy)
    for(let x=0;x<300;x++){
      const wx=(x-149)/scale,d=depth(wx)
      if(d< -1500)continue
      fill(x,y,1,1,d< -600?'#308bbb':d<0?'#78d9de':d<640?'#ffe299':grassAt(wx,wy))
    }
    if(depth(trailX(wy))>0)fill(mapX(trailX(wy)),y,1,1,'#d2a458')
  }
  const [west,east]=coast(0)
  fill(mapX(west),mapY(0),Math.round((east-west)*scale),1,'#d2a458')
  for(let x=0;x<360;x+=30)fill(x,0,1,300,'#15395a24')
  for(let y=0;y<300;y+=30)fill(0,y,360,1,'#15395a24')
  // Town inset keeps the shop and cave distinct at continental scale.
  fill(264,192,90,82,'#382b40')
  fill(266,194,86,78,'#ffe4a0')
  for(let v=-36;v<36;v++){
    const depth=terrainRow(v*12)
    for(let u=-40;u<40;u++)fill(309+u,233+v,1,1,depth(u*12)<0?'#56bccc':'#88cf64')
  }
  fill(269,232,80,3,'#f4d18a')
  fill(308,197,3,72,'#f4d18a')
  for(const house of homes)if(house.id!=='home'||Math.abs(house.x)<468&&Math.abs(house.y)<420)fill(307+house.x/12,231+house.y/12,5,4,house.roof)
  fill(300,226,7,6,cream)
  fill(299,224,9,3,'#da5042')
  fill(315,234,10,5,'#54465e')
  fill(317,232,6,3,'#796b81')
  fill(318,235,4,4,'#151428')
  if(Math.abs(location.x)<468&&Math.abs(location.y)<420)
    fill(308+location.x/12,232+location.y/12,3,3,'#ff4030')
  pen.fillStyle=cream
  letters('TOWN',(i,x,y)=>pen.fillRect(298+i*6+x,180+y,1,1))
  letters('N',(i,x,y)=>pen.fillRect(326+x,13+y,1,1))
  for(let i=0;i<7;i++)fill(328-i,25+i,2*i+1,1,cream)
  fill(327,32,3,9,cream)
  fill(146,mapY(0)-3,7,7,'#502f39')
  fill(147,mapY(0)-2,5,5,cream)
  if(state.home){
    const hx=mapX(state.home.x),hy=mapY(state.home.y)
    fill(hx-4,hy-5,9,8,'#502f39')
    fill(hx-3,hy-4,7,3,'#61d3b2')
    fill(hx-2,hy-1,5,3,cream)
  }
  if(state.pyramid.found||state.sawInscription){
    const sx=Math.round(mapX(site.x)),sy=Math.round(mapY(site.y))
    if(state.pyramid.found)for(let i=0;i<6;i++){
      fill(sx-i-1,sy-5+i,i*2+3,2,'#502f39')
      fill(sx-i,sy-5+i,i*2+1,1,state.pyramid.layer>=5?'#ffcb32':'#b57bff')
    }else{
      fill(sx-4,sy-5,9,11,'#3a1d66')
      pen.fillStyle='#f0dcff'
      letters('?',(i,x,y)=>pen.fillRect(sx-2+x,sy-3+y,1,1))
    }
  }
  const px=mapX(location.x),py=mapY(location.y)
  fill(px-4,py-12,9,8,'#633737')
  fill(px-3,py-11,7,6,'#ff5040')
  fill(px-1,py-4,3,3,'#633737')
  fill(px-1,py-9,3,2,cream)
  atlas.showModal()
}
