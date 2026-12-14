const materials=['Wood','Stone','Iron','Copper','Gold','Diamond','Titanium']
const colors=['#bd7544','#a7abba','#e0ebfa','#ff8e56','#ffce33','#52f4ef','#539aff',null,'#161927']
const goods=[...materials,'Apple','Coal','Perch','Trout','Sunfish','Amethyst']
const sellPrice=[3,2,6,11,20,45,95,5,4,6,12,30,0]
const tools=['Axe','Pickaxe','Sword']
const shop=add('shop',-62,-34,24,14)
const mouths=[Object.assign(add('cave',130,32,26,14),{caveId:0})]
let equipped=-1,hotSlot=-1
let pickup=null
let thoughtAt=null
const requiredPickaxe=[0,0,1,1,2,4,5,0,1]
const pickaxeName=['wood pickaxe','stone pickaxe','iron pickaxe','copper pickaxe','gold pickaxe','diamond pickaxe','titanium pickaxe']
function canMine(tier){
  return equipped===1&&state.tools[1]>=requiredPickaxe[tier]
}
let mineMessage=-Infinity
let miningHint='',miningHintUntil=0
function tell(message,duration=1){
  miningHint=message
  miningHintUntil=time+duration
}
function drawMiningHint(){
  if(time>=miningHintUntil)return
  const camera=cameraOffset()
  ctx.save()
  ctx.translate(-camera.x,-camera.y)
  ctx.translate(W/2,H*.28)
  sign(miningHint,0)
  ctx.restore()
}
function validCave(id){
  return id===0||id===1||typeof id==='string'&&/^-?[0-9]+,-?[0-9]+$/.test(id)
}
function restoreGear(data){
  pickup=null
  thoughtAt=null
  state.sawInscription=data?.sawInscription??false
  state.cave=validCave(data?.cave)?data.cave:null
  state.torches=data?.torches??0
  riding=false
  state.hasBike=Boolean(data?.hasBike)
  state.hasHeadphones=!!data?.hasHeadphones
  state.wearing=state.hasHeadphones&&!!data?.wearing
  deck.reset()
  state.hasRod=Boolean(data?.hasRod)
  state.hasMap=Boolean(data?.hasMap)
  state.hasPortalGun=!!data?.hasPortalGun
  state.hasShield=data?.hasShield??false
  state.shieldOn=state.hasShield&&Boolean(data?.shieldOn)
  state.torchOn=state.torches>0&&!state.shieldOn&&!!data?.torchOn
  state.tableCount=data?.tableCount??0
  state.tables=data?.tables?.slice()??[]
  loadCaves(data)
  state.ores={...data?.ores}
  state.mined={...data?.mined}
  state.tools=data?.tools?.slice()??[-1,-1,-1]
  state.slots=data?.slots?.slice()??[]
  state.elapsed=data?.elapsed??0
  state.regrow={...data?.regrow}
  equipped=hotSlot=-1
}
function underground(){return state.cave!==null}
function rocks(){
  return caveMap().nodes.filter(o=>!(state.mined[o.id]>state.elapsed))
}
let crossing=null
function crossPortal(portal){
  if(mode!=='play'||crossing)return
  crossing={portal,start:time,switched:false}
  walking=false
  show('travel')
}
function advanceCrossing(){
  const elapsed=time-crossing.start
  if(!crossing.switched&&elapsed>=.22){
    changeArea(crossing.portal)
    crossing.switched=true
    crossing.start=time-.22
  }else if(crossing.switched&&elapsed>=.5){
    crossing=null
    show('play')
  }
}
function changeArea(portal){
  riding=false
  fishing=null
  thoughtAt=null
  pickup=null
  resetCave()
  splashes.length=0
  release()
  slimes.length=0
  fall=null
  height=verticalSpeed=hurt=swing=0
  if(portal.kind==='warp')arrive(portal.to)
  else if(portal.kind==='house'){
    state.house=portal.id
    Object.assign(player,{x:0,y:47,face:1})
  }else if(portal===roomExit){
    const home=homes[houseIndex()]
    state.house=null
    Object.assign(player,{x:home.x,y:home.y+18,face:1})
    streamWorld()
  }else if(portal===ladder){
    const mouth=caveEntrance(state.cave)
    state.cave=null
    Object.assign(player,{x:mouth.x,y:mouth.y+18})
  }else{
    if(!validCave(portal?.caveId))return
    state.house=null
    state.cave=portal.caveId
    try{caveMap()}catch(error){
      state.cave=null
      console.error('Cannot generate cave',error)
      return
    }
    Object.assign(player,{x:25,y:0,face:1})
  }
  resetFollowers()
  save()
}
function interact(x,y){
  if(state.house)return talk()
  if(nearSite()&&(x===undefined||Math.abs(x-site.x)<95&&y>site.y-95&&y<site.y+12)){
    pyramidPanel()
    return true
  }
  const nearby=localTables().filter(o=>distance(o)<=tableReach).sort((a,b)=>distance(a)-distance(b))
  if(nearby.some(o=>x===undefined||onTable(o,x,y))){
    openInventory(true)
    return true
  }
  const places=underground()?[ladder]:[shop]
  const place=places.find(o=>distance(o)<56&&(x===undefined||
    (Math.abs(o.x-x)<33&&y>=o.y-52&&y<=o.y+10)))
  if(!place)return false
  if(place===shop)openPanel('Sell')
  else crossPortal(place)
  return true
}
function resourceTick(dt){
  state.elapsed+=dt
  for(const tree of trees){
    if(state.felled[tree.id]&&state.elapsed>=(state.regrow[tree.id]??0)&&
       (underground()||distance(tree)>26)){
      delete state.felled[tree.id]
      delete state.regrow[tree.id]
    }
  }
}
function mine(o,dt){
  if(!canMine(o.tier)){
    if(time-mineMessage>1.4){
      tell(equipped!==1&&state.tools[1]>=requiredPickaxe[o.tier]?'Equip pickaxe':'Need '+pickaxeName[requiredPickaxe[o.tier]],1.4)
      mineMessage=time
    }
    stopAction()
    return
  }
  const level=state.tools[1]
  const speed=1+Math.max(0,level-requiredPickaxe[o.tier])*.55
  chop+=dt*speed/[0,.85,1.8,3,5,8,13,0,1.1][o.tier]
  if(swing<=0)beginSwing()
  if(chop<1)return
  state.ores[o.tier]=(state.ores[o.tier]||0)+1
  pickup={ore:o,at:state.elapsed}
  sound('pickup')
  state.mined[o.id]=state.elapsed+18+o.tier*4
  stopAction()
  save()
}
function drawWallText(){
  const wall=caveMap().wall
  const d=Math.hypot(player.x-wall.x,player.y-wall.floor)
  if(d>W/2+120)return
  const near=Math.max(0,1-d/95)
  const age=state.elapsed
  const symbols='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?!/&'
  const message=wall.cells.map(({period,offset},i)=>{
    if(near>.45&&age%9>5&&age%9<5.35&&i>=3&&i<8)return 'WORLD'[i-3]
    const frame=Math.floor(age/period)
    return symbols[(offset+frame*17+Math.floor(frame/3)*7)%symbols.length]
  }).join('')
  ctx.save()
  ctx.translate(wall.x,wall.y)
  ctx.globalAlpha=.12+.28*near+.035*Math.sin(age*2)
  letters(message,(i,x,y)=>{
    const dx=-32+i*6+x
    rect(dx,y-3,1,1,'#03141c')
    rect(dx,y-4,1,1,'#a2eff0')
  })
  ctx.restore()
}
function noticeWall(){
  const wall=caveMap().wall
  if(!state.sawInscription&&!climb&&Math.hypot(player.x-wall.x,player.y-wall.floor)<40){
    state.sawInscription=true
    thoughtAt=state.elapsed
    if(!state.pyramid.found)notice(state.hasMap?'A strange mark appeared on your map':'You feel something calling, far to the southwest')
    save()
  }
}
function drawThought(){
  if(thoughtAt===null)return
  const age=state.elapsed-thoughtAt
  if(age<.6||age>4.6)return
  const camera=cameraOffset()
  const x=Math.round(player.x)+camera.x
  const y=Math.round(player.y)+camera.y
  ctx.save()
  ctx.globalAlpha=Math.min(1,(age-.6)*4,(4.6-age)*3)
  ctx.translate(x,Math.max(11,y-89))
  rect(-64,-9,128,18,ink)
  rect(-62,-7,124,14,'#fff8df')
  letters('WHAT DOES THIS MEAN?',(i,column,row)=>rect(-59+i*6+column,row-3,1,1,ink))
  oval(-36,12,2,2,'#fff8df')
  rect(-33,16,2,2,'#fff8df')
  ctx.restore()
}
function drawPickup(){
  if(!pickup)return
  const age=state.elapsed-pickup.at
  if(age>1)return
  const o=pickup.ore
  ctx.save()
  ctx.translate(o.x,o.y-24-Math.round(age*24))
  ctx.globalAlpha=Math.min(1,(1-age)*3)
  sign('+1 '+goods[o.tier].toUpperCase(),0)
  for(let i=0;i<6;i++){
    rect(Math.cos(i)*age*28,Math.sin(i)*age*20,3,3,colors[o.tier])
  }
  ctx.restore()
}
function sign(text,y){
  ctx.font='bold 9px monospace'
  ctx.textAlign='center'
  const width=text.length*6+8
  rect(-width/2,y-9,width,12,'#20182e')
  ctx.fillStyle=cream
  ctx.fillText(text,0,y)
}
function drawPlace(o){
  if(o===shop){
    rect(-25,-38,50,38,wood)
    rect(-21,-33,42,22,'#472738')
    for(let i=0;i<8;i++){
      rect(-28+i*7,-39,7,15,i%2?cream:'#f1533d')
      rect(-28+i*7,-24,7,3,i%2?'#f6bd77':'#b73e34')
    }
    rect(-28,-13,56,5,'#ffbf67')
    logIcon(ctx,-18,-23)
    oval(13,-18,5,5,gold)
  }else if(o===ladder){
    rect(-20,-48,37,48,'#2c4854')
    rect(-16,-44,29,44,'#9be4df')
    rect(-12,-40,21,40,'#d2f7d7')
    for(const x of [-20,12])rect(x,-47,5,47,'#473742')
    rect(-23,-51,43,6,'#a47249')
  }else if(o.kind==='cave'){
    for(const [x,y,r] of [[-15,-12,18],[13,-15,20],[0,-27,18]]){
      oval(x,y,r,r,'#302e45')
      oval(x,y-3,r-2,r-3,'#645c77')
      rect(x-7,y-r+4,10,3,'#9389a1')
    }
    oval(0,-13,15,15,'#151428')
    rect(-15,-13,31,15,'#151428')
    for(const x of [-19,15])rect(x,-28,5,31,wood)
    rect(-23,-32,46,6,'#bd7643')
  }else{
    if(heldTarget===o)ctx.translate(Math.round(Math.sin(time*45)),0)
    oval(0,-7,17,10,'#151327')
    oval(0,-11,15,11,'#4b4860')
    oval(-3,-16,10,7,'#746e80')
    for(const [x,y] of [[-12,-15],[2,-20],[5,-10],[-5,-10]]){
      rect(x,y,6,6,colors[o.tier])
      rect(x,y,4,2,'#ffffff99')
    }
    if(heldTarget===o&&canMine(o.tier)){
      rect(-11,-36,22,3,ink)
      rect(-10,-35,Math.round(20*chop),1,colors[o.tier])
    }
  }
}
function toolSprite(pen,type,tier,t){
  if(tier<0)return
  const mythic=tier===6
  const length=mythic?29:18
  const metal=colors[tier]
  function block(x,y,w,h,c){
    pen.fillStyle=c
    pen.fillRect(x,y,w,h)
  }
  if(mythic){
    pen.shadowColor='#7530ff'
    pen.shadowBlur=6+3*Math.sin(5*t)
    for(let i=0;i<7;i++){
      const y=-Math.floor((t*18+i*7)%length)
      block(Math.round(7*Math.sin(i*7+t*3)),y,2,2,i%2?'#9746ff':'#5ceaff')
    }
  }
  const edge=mythic?'#391267':'#261b30'
  block(-2,-length,4,length+4,edge)
  block(-1,-length,2,length+3,mythic?'#9950e9':'#bb7136')
  if(type===2){
    block(-3,-length,6,length-5,edge)
    block(-2,-length-2,4,length-4,metal)
    block(-1,-length-3,2,2,metal)
    block(-2,-length,1,length-6,'#ffffffae')
    block(-6,-7,12,3,edge)
    block(-5,-7,10,1,gold)
  }else{
    const left=type===0?-3:-10
    block(left,-length-2,13-left,6,edge)
    block(left+1,-length-1,11-left,4,metal)
    for(const side of type===0?[1]:[-1,1]){
      block(side*10-2,-length+2,5,5,edge)
      block(side*10-1,-length+1,3,5,metal)
    }
    if(type===0)block(5,-length,6,7,metal)
    block(left+1,-length-1,10-left,1,'#ffffffb0')
  }
  if(mythic){
    block(-2,-length+Math.floor(t*12%4),5,2,'#99fcff')
    pen.shadowBlur=0
  }
}
function toolIcon(pen,type,tier){
  pen.save()
  pen.translate(18,18)
  pen.rotate(.65)
  const size=tier===6?36:25
  const scale=(type===2?31:26)/size
  pen.scale(scale,scale)
  pen.translate(type===0?-4:0,size/2-4)
  toolSprite(pen,type,tier,time)
  pen.restore()
}
function heldTool(){
  if(state.tools[equipped]<0)return
  ctx.save()
  if(equipped===2){
    // Project a sideways arc into the camera plane, then recover to idle.
    const phase=1-swing/.32
    const smooth=x=>x*x*(3-2*x)
    const arc=smooth(Math.min(1,phase/.65))
    const recovery=smooth(Math.max(0,(phase-.65)/.35))
    const angle=.48+(2.15-3.5*arc)*(1-recovery)
    const hand=16+5*Math.sin(Math.PI*arc)-10*arc*(1-recovery)
    rect(6,-13,Math.round(hand)-4,5,'#ffb678')
    ctx.translate(hand,-11+4*Math.sin(Math.PI*arc))
    if(arc>.04&&arc<1){
      const reach=state.tools[2]===6?32:21
      for(let i=1;i<=9;i++){
        const a=angle+i*.095
        rect(Math.round(reach*Math.sin(a)),Math.round(-reach*Math.cos(a)),2,2,i<5?'#fffde6bb':'#c1efff66')
      }
    }
    ctx.rotate(angle)
    ctx.scale(1,1-.28*Math.sin(Math.PI*arc))
  }else{
    ctx.translate(10,-10)
    ctx.rotate(.29+1.35*swingReach())
  }
  toolSprite(ctx,equipped,state.tools[equipped],time)
  ctx.restore()
}
function amount(i){
  if(goods[i]==='Apple')return state.apples
  return i?state.ores[i]||0:state.logs
}
function give(i,n){
  if(goods[i]==='Apple')state.apples+=n
  else if(i)state.ores[i]=amount(i)+n
  else state.logs+=n
}
function sell(i){
  if(!sellPrice[i])return
  const count=amount(i)
  state.cash+=count*sellPrice[i]
  give(i,-count)
}
function openPanel(page){
  if(page==='Bag')return openInventory()
  $('trade').dataset.page=page
  show('trade')
  const list=$('stock')
  list.replaceChildren()
  pixelText($('tradeTitle'),page+'  '+cashLabel(state.cash)+(page==='Sell'&&income()?'  +'+rateLabel():''))
  function row(label,action,disabled=false){
    const button=document.createElement('button')
    button.disabled=disabled
    pixelText(button,label)
    button.onclick=()=>{
      if(action)action()
      drawVitals()
      update()
      openPanel(page)
    }
    list.append(button)
    return button
  }
  $('adminTabs').hidden=page!=='Admin'
  creativeTab(page==='Admin'&&$('trade').classList.contains('catalog'))
  if(page==='Sell'){
    row('Clothing').onclick=()=>wardrobe(true)
    row('Emotes').onclick=emoteShop
    if(!state.hasBike)row('Bike  $50',()=>{state.cash-=50;state.hasBike=true;sound('coin')},state.cash<50)
    investRow(row)
    let total=0
    goods.forEach((name,i)=>{
      if(!sellPrice[i])return
      const value=amount(i)*sellPrice[i]
      total+=value
      row(name+' x'+amount(i)+'   $'+value,()=>sell(i),!value)
    })
    row('Sell all  $'+total,()=>goods.forEach((_,i)=>sell(i)),!total)
  }else{
    for(const species of ['Cat','Dog']){
      const button=row('Spawn '+species,null,underground()||!!state.house)
      button.onclick=()=>{
        if(spawnPet(species==='Cat',true))show('play')
        else pixelText(button,'No space nearby')
      }
    }
    row('Test inscription').onclick=()=>{
      show('play')
      changeArea(caveEntrance(state.cave??0))
      const wall=caveMap().wall
      floorIndex=wall.row
      Object.assign(player,{x:wall.x+18,y:wall.floor})
      zombieDelay=12
      thoughtAt=state.elapsed
      save()
    }
    row('Visit pyramid').onclick=()=>{
      state.house=state.cave=null
      Object.assign(player,{x:site.x,y:site.y+40})
      show('play')
    }
    row('Alien story').onclick=startStory
    row('Grant Wood Pickaxe').onclick=()=>{
      state.tools[1]=0
      update()
      save()
      openPanel('Admin')
    }
    row('Enter mine').onclick=()=>{
      show('play')
      changeArea(caveEntrance(0))
    }
    row('Give $1000',()=>state.cash+=1000)
    row('Give all materials',()=>goods.forEach((_,i)=>give(i,20)))
    row('Full health',()=>state.hearts=10)
    row('Night',()=>state.clock=duskStart+fadeSeconds)
    row('Day',()=>state.clock=0)
  }
}
$('bag').onclick=()=>openPanel('Bag')
$('admin').onclick=()=>openPanel('Admin')
$('closeTrade').onclick=()=>show('play')

const hotbar=$('hotbar')
const barPen=hotbar.getContext('2d')
const hotbarSize=9
const slotItems=[...goods,...tools]
function syncSlots(){
  const owned=slotItems.filter((name,i)=>i<goods.length?amount(i)>0:state.tools[i-goods.length]>=0)
  if(state.hasBike)owned.push('Bike')
  if(state.hasRod)owned.push(rodName)
  if(state.tableCount)owned.push(tableName)
  if(state.hasPortalGun)owned.push(portalGun)
  state.slots=state.slots.map(name=>owned.includes(name)?name:null)
  for(const name of owned){
    if(state.slots.includes(name))continue
    const free=state.slots.indexOf(null)
    if(free<0)state.slots.push(name)
    else state.slots[free]=name
  }
}
function drawStack(pen,i,count){
  function block(x,y,w,h,color){
    pen.fillStyle=color
    pen.fillRect(x,y,w,h)
  }
  if(i===0){
    pen.save()
    pen.translate(7,8)
    pen.scale(1.5,1.5)
    logIcon(pen,0,0)
    pen.restore()
  }else if(goods[i]==='Amethyst')crystal(pen,18,18)
  else if(i>=9){
    const tint=['#63c9db','#fd927f','#ffcf42'][i-9]
    block(5,11,5,11,ink)
    block(6,13,6,7,tint)
    block(11,9,14,15,ink)
    block(9,12,19,9,ink)
    block(11,13,15,7,tint)
    block(13,11,10,11,tint)
    block(13,18,11,3,cream)
    block(21,13,3,3,ink)
    block(14,8,5,4,tint)
  }else if(goods[i]==='Apple'){
    block(10,10,16,13,'#ae2b47')
    block(8,12,20,8,'#ff5142')
    block(12,22,12,3,'#ae2b47')
    block(11,12,4,3,cream)
    block(17,6,2,6,wood)
    block(19,5,6,4,'#77dd64')
  }else{
    block(10,8,16,16,'#16162d')
    block(7,12,22,9,'#16162d')
    block(9,12,18,8,colors[i])
    block(12,10,12,12,colors[i])
    block(12,18,12,4,'#20172e66')
    block(13,11,6,3,'#ffffffaa')
  }
  if(count!==null)drawCount(pen,count)
}
function drawCount(pen,count){
  const number=String(count)
  const size=Math.min(1,30/(number.length*6))
  pen.translate(33,26)
  pen.scale(size,1)
  pen.fillStyle="#000"
  letters(number,(index,x,y)=>pen.fillRect((index-number.length)*6+x,y+1,1,1))
  pen.fillStyle=cream
  letters(number,(index,x,y)=>pen.fillRect((index-number.length)*6+x,y,1,1))
}
function paintItem(pen,item,count){
  if(item===headset)return headphones(pen,18,44)
  if(!item)return
  if(item==='Bike'){
    pen.save()
    pen.translate(18,28)
    pen.scale(.74,.74)
    bikeSprite(pen,0)
    pen.restore()
    return
  }
  if(item===rodName)return rodIcon(pen)
  if(item==='Map')return mapIcon(pen)
  if(item===portalGun)return gunIcon(pen)
  if(item===torchName){
    torchSprite(pen,18,16)
    if(state.torches>1)drawCount(pen,state.torches)
    return
  }
  if(item==='Shield'){
    shieldSprite(pen,18,18)
    return
  }
  if(item===tableName){
    tableSprite(pen,18,29)
    if(state.tableCount>1)drawCount(pen,state.tableCount)
    return
  }
  const tool=tools.indexOf(item)
  if(tool>=0){
    toolIcon(pen,tool,state.tools[tool])
  }else{
    const index=goods.indexOf(item)
    drawStack(pen,index,count??amount(index))
  }
}
function heldItem(){
  if(riding)return null
  if(equipped===tableSlot)return state.tableCount?tableName:null
  if(equipped===rodSlot)return rodName
  if(equipped>=0)return tools[equipped]
  const item=state.slots[hotSlot]
  return goods.includes(item)||item===portalGun?item:null
}
function carryItem(pen,item,reach=0){
  if(!item)return
  pen.save()
  pen.translate(15+reach,-13)
  pen.fillStyle='#ffb678'
  pen.fillRect(-7-reach,0,8+reach,4)
  if(item===portalGun){
    gunSprite(pen,-5,-6)
  }else{
    const scale=item===tableName?.54:.72
    pen.scale(scale,scale)
    pen.translate(-16,-19)
    if(item===tableName)tableSprite(pen,18,30)
    else drawStack(pen,goods.indexOf(item),null)
  }
  pen.restore()
  pen.fillStyle='#ffc685'
  pen.fillRect(12+reach,-13,4,3)
}
function torchGlow(x,y){
  const radius=94+3*Math.sin(time*7)+2*Math.sin(time*13)
  const glow=ctx.createRadialGradient(x,y,2,x,y,radius)
  glow.addColorStop(0,'#ffe59388')
  glow.addColorStop(.36,'#ffbe533e')
  glow.addColorStop(1,'#ff953100')
  return glow
}
function drawHotbar(){
  const pen=barPen
  for(let i=0;i<hotbarSize;i++){
    pen.save()
    pen.translate(i*36,0)
    const item=state.slots[i]
    const active=equipped>=0?item===(equipped===rodSlot?rodName:equipped===tableSlot?tableName:tools[equipped]):i===hotSlot
    pen.fillStyle='#24192e'
    pen.fillRect(0,0,36,38)
    pen.fillStyle=active?'#ffe36b':'#ac754d'
    pen.fillRect(1,1,34,35)
    pen.fillStyle='#352b40'
    pen.fillRect(3,3,30,31)
    paintItem(pen,item)
    pen.restore()
  }
}
const offhand=$('offhand')
const offPen=offhand.getContext('2d')
function drawOffhandBar(){
  offhandItems.forEach((item,i)=>{
    offPen.save()
    offPen.translate(i*36,0)
    for(const [x,y,w,h,c] of [[0,0,36,38,'#24192e'],[1,1,34,35,usingOffhand(item)?'#ffe36b':'#6f8f9a'],[3,3,30,31,'#352b40']]){
      offPen.fillStyle=c
      offPen.fillRect(x,y,w,h)
    }
    paintOffhand(offPen,item)
    offPen.restore()
  })
}
const offhandAt=e=>{
  const bounds=offhand.getBoundingClientRect()
  return offhandItems[Math.min(3,Math.max(0,Math.floor((e.clientX-bounds.left)/bounds.width*4)))]
}
offhand.onpointerdown=e=>{if(mode==='play'&&actionPointer===null)useOffhand(offhandAt(e))}
offhand.onpointermove=e=>offhand.title={Shield:'Shield (Q)',Map:'Map (M)',[torchName]:'Torch (Q)',[headset]:'Headphones (H)'}[offhandAt(e)]
const food={Apple:1,Perch:2,Trout:3,Sunfish:5}
function eat(item){
  const i=goods.indexOf(item)
  if(!food[item]||!amount(i)||state.hearts>=10)return
  state.hearts=Math.min(10,state.hearts+food[item])
  give(i,-1)
  drawVitals()
  sound('coin')
  save()
}
function selectSlot(slot){
  if(state.slots[slot]==='Bike')return toggleBike()
  riding=false
  sound('click')
  stopAction()
  swing=0
  hotSlot=slot
  const item=state.slots[slot]
  fishing=null
  equipped=item===rodName?rodSlot:item===tableName?tableSlot:tools.indexOf(item)
}
function useSlot(slot){
  const alreadyHeld=hotSlot===slot&&equipped===-1&&!riding
  selectSlot(slot)
  const item=state.slots[slot]
  if(food[item]&&alreadyHeld)return eat(item)
}
hotbar.onpointerdown=e=>{
  if(mode!=='play'||actionPointer!==null)return
  const bounds=hotbar.getBoundingClientRect()
  useSlot(Math.floor((e.clientX-bounds.left)/bounds.width*hotbarSize))
}
