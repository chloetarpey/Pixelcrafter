const lifeBox=$('lifeBox')
// Draw with the game's own sprite functions onto another canvas.
function onto(pen,paint){
  const screen=ctx
  ctx=pen
  try{paint()}finally{ctx=screen}
}
function outlined(art,text,color=cream){
  if(art.dataset.text===text)return
  art.dataset.text=text
  art.setAttribute('aria-label',text)
  art.width=text.length*6+1
  const pen=art.getContext('2d')
  for(const outline of [true,false]){
    pen.fillStyle=outline?ink:color
    letters(text.toUpperCase(),(i,x,y)=>outline?pen.fillRect(i*6+x,y+1,3,3):pen.fillRect(i*6+x+1,y+2,1,1))
  }
}
function savedLook(data){
  return {...(data?.look||(data?.outfit?{top:data.outfit}:{}))}
}
function restoreLife(data){
  for(const group of [homes,baseObjects]){
    const i=group.findIndex(o=>o.id==='home')
    if(i>=0)group.splice(i,1)
  }
  // The old portal button cost one titanium. Give it back now that the gun replaces it.
  delete state.portal
  if(data?.portal)give(titaniumId,1)
  warp=null
  state.home=data?.home||null
  state.look=savedLook(data)
  state.clothes=(data?.clothes||[]).map(id=>id[0]==='#'?'top:'+id:id)
  state.emotes=[...(data?.emotes||['bop'])]
  dance=null
  placing=null
  if(state.home)installHome()
}

// Waking up, sleeping
let wakeStart=0,sleepStart=0
const wakeSeconds=4
function wakeUp(){
  wakeStart=time
  show('waking')
}
function skipWake(){if(mode==='waking'&&time-wakeStart>.4)show('play')}
addEventListener('pointerdown',skipWake)
addEventListener('keydown',skipWake)
function shutEyes(){
  for(const x of [-2,6]){
    rect(x,-23,2,4,'#ffc685')
    rect(x,-21,3,1,'#191426')
  }
}
function snore(x,y,t,fade){
  for(let i=0;i<3;i++){
    const age=(t+i*.55)%1.65
    ctx.save()
    ctx.globalAlpha=Math.max(0,Math.min(1,age*4,(1.65-age)*3,fade))
    ctx.translate(Math.round(x+age*5),Math.round(y-age*13))
    for(const outline of [true,false])for(let j=0;j<5;j++){
      const left=j===0||j===4?0:4-j,w=j===0||j===4?5:1
      if(outline)rect(left-1,j-1,w+2,3,ink)
      else rect(left,j,w,1,cream)
    }
    ctx.restore()
  }
}
function wakePose(){
  const t=time-wakeStart
  const rise=Math.min(1,Math.max(0,(t-2.25)/.85))
  ctx.save()
  ctx.translate(15*(1-rise),-9*(1-rise))
  ctx.rotate(-Math.PI/2*(1-rise*rise*(3-2*rise)))
  hero(ctx,state.style,0,1,state.look)
  if(t<2.35)shutEyes()
  ctx.restore()
  if(t<2.7)snore(-18,-23,t,(2.7-t)*3)
}
function drawSleeper(){
  ctx.save()
  ctx.beginPath()
  ctx.rect(-92,-58,29,31)
  ctx.clip()
  ctx.translate(-77,-12)
  hero(ctx,state.style,0,1,{...state.look,hat:null})
  shutEyes()
  ctx.restore()
  snore(-70,-48,time-sleepStart,1)
}
function drawShades(){
  const shade=alpha=>{
    ctx.save()
    ctx.globalAlpha=Math.max(0,Math.min(1,alpha))
    rect(0,0,W,H,'black')
    ctx.restore()
  }
  if(mode==='waking'){
    shade(1-(time-wakeStart)/1.35)
    if(time-wakeStart>=wakeSeconds)show('play')
  }
  if(mode==='sleeping'){
    const t=time-sleepStart
    if(t>2.2&&state.clock>=duskStart){
      state.elapsed+=cycle-state.clock
      state.clock=0
      state.hearts=10
      slimes.length=0
      drawVitals()
    }
    shade(t<2.2?t-.9:3.2-t)
    if(t>3.2){show('play');save()}
  }
}

// Income
function petRate(p){return p.cat?4:5}
function petIncome(){return state.companions.reduce((n,p)=>n+petRate(p),0)}
function income(){return state.stand+petIncome()}
const sizes=[[1e15,'Qa'],[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']]
function money(n){
  for(const [v,k] of sizes)if(n>=v&&n%v===0)return '$'+n/v+k
  return '$'+n.toLocaleString('en-US')
}
// Big numbers on screen, rounded down: 149948989904 -> $149.94B
function short(n){
  for(const [v,k] of sizes)if(n>=v)return '$'+Math.floor(n/v*100)/100+k
  return '$'+n
}
// $9,999 in full, then $10K, $12.34K, $1.5M
const cashLabel=n=>n<1e4?'$'+n.toLocaleString('en-US'):short(n)
// Each investment costs ten times the last and replaces the one before: [$/s, price].
const investments=[[1,1e2],[1e2,1e3],[1e3,1e4],[1e4,1e5],[1e5,1e6],[1e6,1e7],[1e7,1e8],[1e8,1e9],[1e9,1e10]]
function investRow(row){
  const next=investments.find(([rate])=>rate>state.stand)
  if(!next)return row('Invest  '+money(state.stand)+'/s  Max',null,true)
  const [rate,price]=next
  row('Invest '+money(price)+'  for '+money(rate)+'/s',()=>{
    state.cash-=price
    state.stand=rate
    sound('coin')
  },state.cash<price)
}
// Exact below a million, so every pet and investment visibly counts.
const rateLabel=()=>(income()<1e6?'$'+income().toLocaleString('en-US'):short(income()))+'/s'
const pawPen=$('paw').getContext('2d')
for(const [x,y,w,h] of [[1,4,3,4],[4,1,3,4],[8,1,3,4],[11,4,3,4],[5,6,5,2],[3,8,9,4],[4,12,3,1],[8,12,3,1]]){
  pawPen.fillStyle=gold
  pawPen.fillRect(x,y,w,h)
}
pawPen.fillStyle='#fff6c9'
for(const [x,y] of [[2,4],[5,1],[9,1],[12,4],[5,8]])pawPen.fillRect(x,y,1,1)
let dancers=[]
function lifeFrame(){
  pyramidFrame()
  drawShades()
  placeBubbles()
  for(const art of dancers)if(art.isConnected)paintDance(art)
  for(const preview of previews)if(preview.art.isConnected)paintPreview(preview)
  if(dance&&(mode!=='play'||walking||height>0||swing>0||riding||blocking||!listening()))dance=null
  if(wheelOpen&&(mode!=='play'||!listening()))closeWheel()
  if(mode!=='play')return
  outlined($('perSecond'),'+'+rateLabel(),'#8ff09a')
  enterWarp()
  const aiming=heldItem()===portalGun&&!state.house
  if(aiming)pickWarp()
  $('warp').hidden=!aiming
  if($('warp').textContent!=='Portal: '+warpTo)$('warp').textContent='Portal: '+warpTo
  $('danceButton').hidden=!listening()
}

// Pop-up panels
function line(tag,label='',parent=lifeBox){
  const n=document.createElement(tag)
  n.textContent=label
  parent.append(n)
  return n
}
function choice(label,action,parent=lifeBox){
  const b=line('button',label,parent)
  b.onclick=action
  return b
}
function panel(title){
  show('life')
  lifeBox.replaceChildren()
  const close=choice('×',()=>lifeBox.close())
  close.className='close'
  close.setAttribute('aria-label','Close')
  line('h2',title)
  if(!lifeBox.open)lifeBox.showModal()
}
lifeBox.onkeydown=e=>e.stopPropagation()
lifeBox.onclose=()=>{if(mode==='life'){show('play');save()}}
lifeBox.onclick=e=>{
  if(e.target!==lifeBox)return
  const b=lifeBox.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)lifeBox.close()
}

// Names use the crisp pixel font when it has every letter.
function nameTag(name,x,y){
  const text=name.toUpperCase()
  const known=[...text].every(c=>glyphs[c])
  if(!known){
    ctx.font='bold 8px monospace'
    ctx.textAlign='center'
  }
  const left=Math.round(x-text.length*3)
  for(const outline of [true,false]){
    ctx.fillStyle=outline?ink:cream
    if(known)letters(text,(i,px,py)=>outline?ctx.fillRect(left+i*6+px-1,y+py-1,3,3):ctx.fillRect(left+i*6+px,y+py,1,1))
    else if(!outline)ctx.fillText(name,x,y+7)
    else for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])ctx.fillText(name,x+dx,y+7+dy)
  }
}

// Pets
// A pet's name shows only while the pointer is over it.
let mouse=null
addEventListener('pointermove',e=>mouse={x:e.clientX,y:e.clientY})
addEventListener('pointerdown',e=>mouse={x:e.clientX,y:e.clientY})
document.addEventListener('pointerleave',()=>mouse=null)
function petTag(p){
  if(!p.name||!mouse||!state.companions.includes(p))return
  const at=ctx.getTransform(),scale=Math.abs(at.a)
  const x=(mouse.x*W/innerWidth-at.e)/scale,y=(mouse.y*H/innerHeight-at.f)/scale
  if(Math.abs(x)>13||y<-23||y>6)return
  ctx.setTransform(scale,0,0,scale,at.e,at.f)
  nameTag(p.name,0,-31)
}
function roster(){
  panel('Pets')
  line('p',state.companions.length+(state.companions.length===1?' pet · ':' pets · ')+money(petIncome())+'/s').className='sum'
  if(!state.companions.length)line('p','Hold an apple and right-click a cat or dog to tame it. Cats earn $4/s and dogs earn $5/s.')
  for(const p of state.companions){
    const species=p.cat?'Cat':'Dog'
    const row=line('div')
    row.className='pet'
    const art=line('canvas','',row)
    art.width=24
    art.height=22
    onto(art.getContext('2d'),()=>{
      ctx.translate(12,21)
      drawPet({cat:p.cat,coat:p.coat,moving:0,phase:0,loved:-10})
    })
    const name=line('input','',row)
    name.placeholder='Name your '+species.toLowerCase()
    name.setAttribute('aria-label',species+' name')
    name.maxLength=14
    name.value=p.name||''
    name.oninput=()=>{p.name=name.value.trim();save()}
    name.onkeydown=e=>{if(e.key==='Enter')name.blur()}
    line('b','$'+petRate(p)+'/s',row)
    choice('Let go',()=>{
      panel('Let '+(p.name||'this '+species.toLowerCase())+' go?')
      line('p','You will stop earning $'+petRate(p)+'/s from this pet.')
      choice('Keep',roster)
      choice('Let go',()=>{
        state.companions.splice(state.companions.indexOf(p),1)
        if(!state.house&&!underground())pets.push({...p,name:'',turn:0,loved:undefined})
        save()
        roster()
      })
    },row)
  }
}
$('petButton').onclick=roster

// Clothing: fashion.js has the racks and the drawings
let rack=null
const previews=[]
function paintPreview({art,look}){
  const pen=art.getContext('2d')
  pen.clearRect(0,0,art.width,art.height)
  pen.save()
  pen.translate(22,50)
  hero(pen,state.style,0,1,look)
  pen.restore()
}
function wardrobe(shopMode){
  const scroll=lifeBox.scrollTop
  panel(shopMode?'Clothing · '+cashLabel(state.cash):'Closet')
  previews.length=0
  if(!state.home){
    line('p','Build a house to unlock clothing. Your house comes with a closet to change in.')
    line('p','Open a crafting table, then Recipes, then House.')
    return
  }
  const racks=racksFor(state.style).filter(slot=>!shopMode||slot!=='hair')
  if(!racks.includes(rack))rack=racks[0]
  const tabs=line('div')
  tabs.className='tabs'
  for(const slot of racks){
    const name=slot==='hair'&&state.style==='boy'?'Cap and hair':clothes[slot][0]
    choice(name,()=>{rack=slot;lifeBox.scrollTop=0;wardrobe(shopMode)},tabs).setAttribute('aria-pressed',rack===slot)
  }
  const grid=line('div')
  grid.className='wear'
  const items=shopMode?clothes[rack][1].filter(item=>item[2]):[['Original',null,0],...clothes[rack][1]]
  for(const [name,value,cost] of items){
    const id=rack+':'+value
    const owned=!cost||state.clothes.includes(id)
    if(!shopMode&&!owned)continue
    const look=dressed(state.look,rack,value),on=sameLook(look,state.look)
    const b=choice('',()=>{
      if(shopMode){
        if(owned||state.cash<cost)return
        state.cash-=cost
        state.clothes.push(id)
        sound('coin')
        update()
      }else state.look=look
      save()
      wardrobe(shopMode)
    },grid)
    const art=line('canvas','',b)
    art.width=44
    art.height=54
    previews.push({art,look})
    paintPreview(previews.at(-1))
    line('span',name,b)
    line('b',shopMode?owned?'Owned':money(cost):on?'Wearing':'Wear',b)
    b.disabled=shopMode&&(owned||state.cash<cost)
    b.classList.toggle('luxury',cost>=1e6)
    b.setAttribute('aria-pressed',on)
  }
  if(!shopMode&&grid.children.length===1)line('p','Buy more at the shop in town.')
  if(shopMode)line('p','Change into new clothes at the closet in your house.')
  lifeBox.scrollTop=scroll
}

// The player's house
function homeSpot(){
  if(state.house!=='home')return null
  if(distance({x:64,y:-12})<40)return 'closet'
  if(distance({x:-70,y:-6})<40)return 'bed'
  return null
}
function homeHint(){
  const spot=mode==='play'&&homeSpot()
  if(!spot)return
  ctx.save()
  ctx.translate(spot==='bed'?-70:68,-52)
  sign(spot==='bed'?'F: Sleep':'F: Closet',0)
  ctx.restore()
}
function roomAction(){
  const spot=homeSpot()
  if(spot==='closet')return wardrobe(false)
  if(spot!=='bed')return
  if(state.clock<duskStart){
    panel('Bed')
    line('p','You are not tired yet. Come back when it gets dark.')
    return
  }
  sleepStart=time
  walking=false
  show('sleeping')
}
function installHome(){
  const home={...state.home,id:'home',kind:'house',w:29,h:19,roof:'#178580',light:'#61d3b2'}
  homes.push(home)
  baseObjects.push(home)
  regionKey=''
}
const houseCost=[20,10,2]
const canAffordHouse=()=>houseCost.every((n,i)=>amount(i)>=n)
const buildButton=document.createElement('button')
$('recipes').querySelector('button').before(buildButton)
let placing=null
buildButton.onclick=()=>{
  if(gridSize!==3||state.home||underground()||state.house||!canAffordHouse())return
  show('play')
  placing={x:Math.round(player.x),y:Math.round(player.y-60)}
}
function houseFits({x,y}){
  if(Math.hypot(player.x-x,player.y-y)>150)return false
  if([...objects,...localTables()].some(o=>o.kind!=='coin'&&!state.felled[o.id]&&
    Math.abs(o.x-x)<43+o.w&&Math.abs(o.y-y+17)<47+o.h))return false
  for(let j=-42;j<=26;j+=4)for(let i=-36;i<=36;i+=4)if(water(x+i,y+j))return false
  return true
}
function housePreview(){
  if(!placing||mode!=='play')return
  const fits=houseFits(placing)
  ctx.save()
  ctx.translate(placing.x,placing.y)
  ctx.globalAlpha=.7
  building({roof:'#178580',light:'#61d3b2'})
  ctx.globalAlpha=1
  rect(-31,2,62,3,fits?'#77ff96':'#ff4646')
  sign(fits?'Click to build':'No room here',-70)
  ctx.restore()
}
canvas.addEventListener('pointermove',e=>{
  if(!placing)return
  const p=worldPoint(e.clientX,e.clientY)
  placing={x:Math.round(p.x),y:Math.round(p.y)}
})
canvas.addEventListener('pointerdown',e=>{
  if(!placing||mode!=='play')return
  e.stopImmediatePropagation()
  if(e.button===2){placing=null;return}
  const p=worldPoint(e.clientX,e.clientY)
  placing={x:Math.round(p.x),y:Math.round(p.y)}
  if(!houseFits(placing)||!canAffordHouse())return
  houseCost.forEach((n,i)=>give(i,-n))
  state.home=placing
  placing=null
  installHome()
  streamWorld()
  if(!walkable(player.x,player.y))Object.assign(player,{x:state.home.x,y:state.home.y+18})
  sound('timber')
  save()
},true)
addEventListener('keydown',e=>{
  if(!placing||e.key!=='Escape')return
  placing=null
  e.stopImmediatePropagation()
},true)

// Portal gun: shoot a portal, then walk into it
const warpColors={Home:['#0d5f6b','#2fd0c0','#d8fff4'],Town:['#8a4a12','#ffb938','#fff4bd'],Cave:['#4b1c86','#a765ff','#f0dcff'],Pyramid:['#8c2b6e','#ff7fd0','#ffe6f6']}
const warpPlaces=()=>({Home:state.home,Town:{x:0,y:0},Cave:caveEntrance(0),Pyramid:state.pyramid.met&&site})
let warpTo='Home',warp=null
function gunSprite(pen,x,y){
  const [dark,glow,light]=warpColors[warpTo]
  for(const [dx,dy,w,h,c] of [
    [-1,-1,14,9,'#191426'],[12,0,7,6,'#191426'],[0,7,7,8,'#191426'],[3,-4,8,4,'#191426'],
    [0,0,12,7,'#dfe6f3'],[0,5,12,2,'#8f9ab5'],[1,8,5,6,'#59617d'],[2,9,1,4,'#8f9ab5'],
    [4,-3,6,3,glow],[5,-3,2,1,light],[12,1,4,4,'#59617d'],[16,1,2,4,glow],[16,2,1,2,light],[3,2,5,2,dark],[4,2,2,1,glow]
  ]){
    pen.fillStyle=c
    pen.fillRect(x+dx,y+dy,w,h)
  }
}
// The hand away from the camera holds the torch or shield.
function drawOffhand(pen,busy){
  if(state.torchOn)torchSprite(pen,-13,-15)
  else if(state.shieldOn&&!busy)shieldSprite(pen,-13,-11)
  else return
  pen.fillStyle='#ffc685'
  pen.fillRect(-14,-10,4,3)
}
function gunIcon(pen){
  pen.save()
  pen.translate(4,10)
  pen.scale(1.5,1.5)
  gunSprite(pen,0,0)
  pen.restore()
}
function pickWarp(next=false){
  const open=Object.entries(warpPlaces()).filter(([,at])=>at).map(([name])=>name)
  if(next||!open.includes(warpTo))warpTo=open[(open.indexOf(warpTo)+1)%open.length]
}
function useGun(e){
  const {x,y}=worldPoint(e.clientX,e.clientY)
  if(e.button===2){
    if(!tamePet({x,y}))nextWarp()
  }else if(e.button===0)shootPortal(x,y)
  return true
}
function nextWarp(){
  pickWarp(true)
  sound('click')
  notice('Portal to '+warpTo.toLowerCase())
}
$('warp').onclick=e=>{e.currentTarget.blur();nextWarp()}
function shootPortal(x,y){
  if(crossing)return
  pickWarp()
  const dx=x-player.x,dy=underground()?0:y-player.y,length=Math.hypot(dx,dy)||1
  if(Math.abs(dx)>2)player.face=dx<0?-1:1
  for(let r=Math.max(36,Math.min(150,length));r>=28;r-=4){
    const px=Math.round(player.x+dx/length*r)
    const py=underground()?caveRoom(px,player.y)?.y:Math.round(player.y+dy/length*r)
    if(py===undefined||!walkable(px,py))continue
    warp={kind:'warp',x:px,y:py,cave:state.cave,to:warpTo,born:time+.16,until:time+12,
      fromX:player.x+26*player.face,fromY:player.y-14-height}
    sound('portal')
    return
  }
  notice('No room for a portal there')
}
function localWarps(){
  if(warp&&time>warp.until)warp=null
  return warp&&!state.house&&warp.cave===state.cave?[warp]:[]
}
function drawWarp(o){
  const [dark,glow,light]=warpColors[o.to]
  if(time<o.born){
    const left=(o.born-time)/.16
    rect((o.fromX-o.x)*left-3,(o.fromY-o.y+18)*left-21,7,7,glow)
    rect((o.fromX-o.x)*left-1,(o.fromY-o.y+18)*left-19,3,3,light)
    return
  }
  const size=Math.min(1,(time-o.born)*5,(o.until-time)*4)
  const rx=13*size,ry=21*size
  for(let y=-Math.floor(ry);y<=ry;y++)for(let x=-Math.floor(rx);x<=rx;x++){
    const r=Math.hypot(x/rx,y/ry)
    if(r>1)continue
    const twist=((Math.atan2(y/ry,x/rx)/Math.PI+r*2.2-time*1.6)%1+1)%1
    rect(x,y-22,1,1,r>.9?dark:r>.76?light:r<.16?light:twist<.3?light:twist<.68?glow:dark)
  }
}
function enterWarp(){
  const [near]=localWarps()
  if(!near||near.exit||time<near.born+.25||Math.abs(near.x-player.x)>10||Math.abs(near.y-player.y)>9)return
  warp=null
  crossPortal({kind:'warp',to:near.to})
}
function arrive(to){
  const at=warpPlaces()[to]
  state.house=state.cave=null
  Object.assign(player,{x:at.x,y:at.y+18,face:1})
  streamWorld()
  for(let r=8;r<160&&!walkable(player.x,player.y);r+=8)for(let i=0;i<8;i++){
    const x=at.x+r*Math.cos(i*Math.PI/4),y=at.y+18+r*Math.sin(i*Math.PI/4)
    if(walkable(x,y)){Object.assign(player,{x,y});break}
  }
  warp={kind:'warp',exit:true,to,x:player.x,y:player.y-1,cave:null,born:time-.3,until:time+1.3}
}

// Emotes
const emotes={
  bop:['Bop',0],sway:['Sway',100],hands:['Hands up',250],spin:['Spin',400],
  robot:['Robot',800],floss:['Floss',1500],moonwalk:['Moonwalk',3000],disco:['Disco',10000]
}
let dance=null,danceStart=0,wheelOpen=false
function listening(){
  return !!state.wearing&&($('stereo').classList.contains('playing')||!!$('stereo').querySelector('iframe'))
}
function dancer(pen,style,look,id,t,face,phones){
  const wave=speed=>Math.sin(t*Math.PI*speed),beat=Math.floor(t*4)
  let x=0,y=0,step=0,tilt=0,squeeze=1,left=null,right=null
  if(id==='bop'){y=-Math.abs(wave(2))*3;step=wave(2)*2}
  else if(id==='sway'){x=wave(1.4)*5;tilt=wave(1.4)*.1;step=wave(1.4)*2}
  else if(id==='hands'){y=-Math.abs(wave(2))*4;left=[-15,-27];right=[10,-27]}
  else if(id==='spin'){squeeze=Math.cos(t*Math.PI*2.4);y=-Math.abs(wave(1.2))*3;left=[-18,-15];right=[13,-15]}
  else if(id==='robot'){
    const pose=beat%4
    x=[-3,-3,3,3][pose]
    left=[[-18,-14],[-16,-25],[-18,-14],[-13,-8]][pose]
    right=[[10,-8],[13,-14],[12,-25],[13,-14]][pose]
  }else if(id==='floss'){
    const side=beat%2?1:-1
    x=-side*3
    step=side*2
    left=[side>0?-6:-18,-8]
    right=[side>0?14:2,-8]
  }else if(id==='moonwalk'){
    const p=(t*.5)%2,out=p<1
    x=(out?p:2-p)*28-14
    face=out?-1:1
    step=wave(4)*3
  }else if(id==='disco'){
    const up=beat%4<2
    y=beat%2?-2:0
    step=up?2:-2
    left=up?[-13,-8]:[-17,-28]
    right=up?[12,-28]:[8,-8]
  }
  pen.save()
  if(id==='disco'||id==='spin')for(let i=0;i<5;i++){
    pen.fillStyle=['#ff5f8f','#ffcb32','#5fe08a','#5fc8ff','#b27bff'][(i+beat)%5]
    pen.fillRect(-19+i*8,1+i%2,7,2)
  }
  pen.translate(Math.round(x),Math.round(y))
  pen.rotate(tilt)
  if(Math.abs(squeeze)<.25)squeeze=squeeze<0?-.25:.25
  pen.scale(squeeze,1)
  hero(pen,style,Math.round(step),face,look)
  const sleeve=sleeveColor(style,look)
  for(const [hand,sx] of [[left,-9],[right,7]]){
    if(!hand)continue
    const [hx,hy]=hand
    for(let i=0;i<=4;i++){
      const ax=Math.round(sx+(hx-sx)*i/4),ay=Math.round(-14+(hy+14)*i/4)
      pen.fillStyle='#000000'
      pen.fillRect(ax-1,ay-1,6,6)
    }
    for(let i=0;i<=4;i++){
      const ax=Math.round(sx+(hx-sx)*i/4),ay=Math.round(-14+(hy+14)*i/4)
      pen.fillStyle=i<3?sleeve:'#ffc685'
      pen.fillRect(ax,ay,4,4)
    }
  }
  if(phones)headphones(pen,0,0,true)
  pen.restore()
  // Notes drift up from the headphones.
  for(let i=0;i<2;i++){
    const age=(t*.8+i*.5)%1
    const nx=Math.round((i?15:-20)+3*Math.sin(age*7)),ny=Math.round(-30-age*16)
    pen.save()
    pen.globalAlpha*=Math.min(1,age*5,(1-age)*3)
    pen.fillStyle=i?'#6fd6ff':'#ffcb32'
    pen.fillRect(nx+2,ny,1,6)
    pen.fillRect(nx+2,ny,3,2)
    pen.fillRect(nx,ny+5,3,2)
    pen.restore()
  }
}
function paintDance(art){
  const pen=art.getContext('2d')
  pen.clearRect(0,0,64,58)
  pen.save()
  pen.translate(32,54)
  dancer(pen,state.style,state.look,art.dataset.dance,time,1,true)
  pen.restore()
}
function danceArt(id,parent){
  const art=line('canvas','',parent)
  art.width=64
  art.height=58
  art.dataset.dance=id
  dancers=[...dancers.filter(a=>a.isConnected),art]
  return art
}
function emoteShop(){
  panel('Emotes · '+cashLabel(state.cash))
  line('p','Put on headphones, play a song, then hold I to dance.')
  const grid=line('div')
  grid.className='wear'
  for(const id in emotes){
    const [name,cost]=emotes[id],owned=state.emotes.includes(id)
    const b=choice('',()=>{
      if(owned||state.cash<cost)return
      state.cash-=cost
      state.emotes.push(id)
      sound('coin')
      update()
      emoteShop()
    },grid)
    danceArt(id,b)
    line('span',name,b)
    line('b',owned?'Owned':money(cost),b)
    b.disabled=owned||state.cash<cost
  }
}
const wheel=$('emoteWheel')
function pick(id){
  closeWheel()
  if(!listening())return
  stopAction()
  swing=0
  dance=id
  danceStart=time
}
function openWheel(){
  if(wheelOpen||mode!=='play')return
  if(!listening())return notice(state.hasHeadphones?'Play music on your headphones to dance':'Craft headphones to dance to music')
  wheelOpen=true
  wheel.replaceChildren()
  const ids=Object.keys(emotes)
  ids.forEach((id,i)=>{
    const owned=state.emotes.includes(id),angle=i/ids.length*2*Math.PI-Math.PI/2
    const b=choice('',()=>pick(id),wheel)
    b.dataset.emote=id
    b.style.left=50+38*Math.cos(angle)+'%'
    b.style.top=50+38*Math.sin(angle)+'%'
    b.disabled=!owned
    danceArt(id,b)
    line('span',owned?emotes[id][0]:'Shop '+money(emotes[id][1]),b)
  })
  line('p','Pick a dance',wheel)
  wheel.hidden=false
}
function closeWheel(){
  wheelOpen=false
  wheel.hidden=true
  wheel.replaceChildren()
}
// The whole slice counts, so a flick of the mouse is enough.
let aimed=null
addEventListener('pointermove',e=>{
  if(!wheelOpen)return
  const b=wheel.getBoundingClientRect()
  const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2
  const slices=[...wheel.querySelectorAll('button')]
  const i=Math.round((Math.atan2(dy,dx)+Math.PI/2)/(2*Math.PI)*slices.length+slices.length)%slices.length
  aimed=Math.hypot(dx,dy)<b.width*.13?null:slices[i]
  for(const s of slices)s.classList.toggle('aimed',s===aimed)
})
addEventListener('keydown',e=>{
  if(e.key.toLowerCase()!=='i'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('input,select'))return
  aimed=null
  openWheel()
})
addEventListener('keyup',e=>{
  if(e.key.toLowerCase()!=='i'||!wheelOpen)return
  if(aimed&&!aimed.disabled)pick(aimed.dataset.emote)
  else closeWheel()
})
addEventListener('blur',()=>{if(wheelOpen)closeWheel()})
$('danceButton').onclick=()=>wheelOpen?closeWheel():openWheel()
let noticeTimer=0
function notice(text){
  $('notice').textContent=text
  $('notice').hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>$('notice').hidden=true,2600)
}
