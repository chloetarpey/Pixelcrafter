const glyphs={
  B:[30,27,27,30,27,27,30], G:[15,24,24,23,27,27,15],
  H:[27,27,27,31,27,27,27], J:[7,3,3,3,3,27,14],
  K:[27,27,30,28,30,27,27], M:[17,27,31,21,17,17,17],
  Q:[14,27,27,27,31,14,3], S:[15,24,24,14,3,3,30],
  U:[27,27,27,27,27,27,14], V:[27,27,27,27,27,14,4],
  Y:[27,27,27,14,4,4,4], Z:[31,3,6,12,24,24,31],
  ' ':[0], '?':[14,27,3,6,4,0,4], '!':[4,4,4,4,4,0,4],
  ',':[0,0,0,0,0,4,8], '.':[0,0,0,0,0,0,4], "'":[4,4,8],
  '/':[1,3,2,4,8,24,16], '+':[0,4,4,31,4,4], '&':[12,18,20,8,21,18,13],
  '$':[4,15,20,14,5,30,4], ...digits,
  P:[30,27,27,30,24,24,24], I:[31,14,14,14,14,14,31],
  X:[27,27,14,4,14,27,27], E:[31,24,24,30,24,24,31],
  L:[24,24,24,24,24,24,31], C:[15,24,24,24,24,24,15],
  R:[30,27,27,30,28,26,27], A:[14,27,27,31,27,27,27],
  F:[31,24,24,30,24,24,24], T:[31,31,14,14,14,14,14],
  N:[17,25,29,31,23,19,17], W:[17,17,17,21,21,31,10],
  O:[14,27,27,27,27,27,14], D:[30,27,27,27,27,27,30]
}
function letters(word,paint){
  Array.from(word).forEach((letter,index)=>{
    glyphs[letter].forEach((bits,y)=>{
      for(let x=0;x<5;x++)if(bits&(16>>x))paint(index,x,y)
    })
  })
}
for(const id of ['new','load','online','exit']){
  const button=$(id)
  const art=button.querySelector('canvas').getContext('2d')
  art.fillStyle='#633737'
  letters(id.toUpperCase(),(i,x,y)=>art.fillRect(40-6*id.length+12*i+2*x,14+2*y,2,2))
}
function sky(){
  const gradient=ctx.createLinearGradient(0,0,0,H)
  gradient.addColorStop(0,'#164c99')
  gradient.addColorStop(.47,'#239de2')
  gradient.addColorStop(.83,'#91e9ec')
  gradient.addColorStop(1,'#ffe9b7')
  rect(0,0,W,H,gradient)
  for(let i=0;i<52;i++){
    const x=(i*73.6+9)%W,y=(i*37.1)%(H*.46)
    rect(x,y,1,1,'#c4efff')
    if(Math.sin(time*2+i*11)>.91){
      rect(x-2,y,5,1,'#ffffffb0')
      rect(x,y-2,1,5,'#ffffffb0')
    }
  }
  for(let i=0;i<10;i++){
    const x=(i*.37*(W+110)+time*(2+i%3))%(W+110)-55
    const y=H*(.14+.064*i)
    for(const [dx,r] of [[-32,10],[-18,16],[0,23],[19,13],[33,8]]){
      oval(x+dx,y-r*.6,r,Math.round(.8*r),'#c1ecf7')
      oval(x+dx+2,y-r*.6-3,r-2,Math.round(.8*r)-2,'#fffdf0')
    }
  }
  for(let layer=0;layer<3;layer++){
    const color=['#69bbca','#439dab','#25787e'][layer]
    for(let x=0;x<W;x+=2){
      const y=H*(.78+.067*layer+.065*Math.sin(x*.021+layer*4)+.019*Math.cos(x*.061+layer))
      rect(x,y,2,H,color)
      if(layer&&x%6===0){
        const h=4+Math.floor(5*(1+Math.cos(x*37)))
        for(let j=0;j<h;j++)rect(x-Math.floor(j/3),y-h+j,1+2*Math.floor(j/3),2,color)
      }
    }
  }
}
function titleScreen(){
  sky()
  const age=time-titleStart
  const scale=Math.min(W/254,H/107)
  ctx.save()
  ctx.translate(Math.round(W/2),Math.round(H*.36))
  ctx.scale(scale,scale)
  const offsets=Array.from('PIXELCRAFTER',(_,i)=>{
    const t=age-.048*i
    if(t<0)return -1000
    if(t<.22)return -Math.round((H/scale+35)*(1-(t/.22)**2))
    return t<.38?-Math.round(4*Math.sin((t-.22)*Math.PI/.16)):0
  })
  for(const layer of [0,1,2]){
    letters('PIXELCRAFTER',(i,x,y)=>{
      const left=-106+i*18+x*3,top=offsets[i]-11+y*3
      if(layer===0)rect(left-1,top-1,5,9,'#492440')
      if(layer===1)rect(left,top+3,3,3,'#b1542d')
      if(layer===2){
        rect(left,top,3,3,y<3?'#ffeb85':y<5?'#ffd044':'#ffae28')
        if(!y||!(glyphs['PIXELCRAFTER'[i]][y-1]&(16>>x)))rect(left,top,3,1,'#fffbd2')
      }
    })
  }
  ctx.restore()
}
function pixelText(element,text=element.textContent.trim()){
  const art=document.createElement('canvas')
  art.className='pixel'
  art.width=text.length*6-1
  art.height=7
  art.setAttribute('role','img')
  art.setAttribute('aria-label',text)
  const pen=art.getContext('2d')
  pen.fillStyle='#633737'
  letters(text.toUpperCase(),(i,x,y)=>pen.fillRect(i*6+x,y,1,1))
  element.replaceChildren(art)
}
document.querySelectorAll('#trade button,#dead h2,#respawn,#settings h2,#settings button,#cast span,#picker p,#continue,#nameContinue,#cancel,#back,#return,#jump,#servers :is(h2,p,button:not([data-room]))').forEach(el=>pixelText(el))

function addSymbol(style,color){
  const art=document.createElement('canvas')
  art.width=art.height=32
  art.className='symbol'
  art.setAttribute('aria-hidden','true')
  const pen=art.getContext('2d')
  const cx=style==='boy'?12:16
  const cy=style==='girl'?11:style==='boy'?20:15
  const radius=style==='other'?8:10
  const pixels=[]
  for(let y=0;y<32;y++){
    for(let x=0;x<32;x++){
      const dx=x-cx,dy=y-cy
      const distance=Math.hypot(dx,dy)
      if(distance<=radius+.4&&distance>=radius-3.5)pixels.push([x,y])
      if(style!=='boy'&&dy>=radius-1&&y<=29&&Math.abs(dx)<=1)pixels.push([x,y])
      if(style!=='boy'&&Math.abs(y-25)<=1&&Math.abs(dx)<=5)pixels.push([x,y])
    }
  }
  function arrow(direction){
    for(let i=0;i<=11;i++){
      for(let j=0;j<3;j++){
        const x=direction===1?29-i:3+i
        if(style==='boy'||i<7)pixels.push([x,2+j],[direction===1?29-j:3+j,2+i])
        if(i<=(style==='boy'?10:8))pixels.push([x,2+i+j],[x-direction,2+i+j])
      }
    }
  }
  if(style!=='girl')arrow(1)
  if(style==='other'){
    arrow(-1)
    for(let i=0;i<7;i++)pixels.push([6+i,11-i],[6+i,12-i],[6+i,13-i])
  }
  pen.fillStyle='#fff8df'
  for(const [x,y] of pixels)pen.fillRect(x-1,y-1,3,3)
  pen.fillStyle=color
  for(const [x,y] of pixels)pen.fillRect(x,y,1,1)
  pen.fillStyle='#ffffffcc'
  for(let i=0;i<4;i++)pen.fillRect(cx-radius+2+i,cy-3-i,1,1)
  if(style!=='girl')pen.fillRect(24,3,4,1)
  $(style).prepend(art)
}
addSymbol('girl','#ef4779')
addSymbol('boy','#1686cf')
addSymbol('other','#9555db')

let selectedStyle='boy'
let pendingSlot=null
let pendingPlayerName=''
let creating=false
function picker(number=null){
  pendingSlot=number
  selectedStyle='boy'
  $('welcome').hidden=true
  $('nameStep').hidden=true
  $('question').hidden=false
  $('playerName').value=''
  $('nameError').textContent=''
  $('cast').classList.remove('picked')
  document.querySelectorAll('#cast button').forEach(button=>{
    button.classList.remove('chosen')
    button.style.display='flex'
  })
  show('picker')
}
function nameStep(){
  $('welcome').hidden=true
  $('question').hidden=true
  $('nameStep').hidden=false
  $('nameError').textContent=''
  const cast=$('cast')
  cast.classList.remove('picked')
  const button=$(selectedStyle)
  document.querySelectorAll('#cast button').forEach(item=>{
    item.classList.toggle('chosen',item===button)
    item.style.display='flex'
  })
  show('picker')
  requestAnimationFrame(()=>{
    const from=button.getBoundingClientRect()
    const frame=cast.getBoundingClientRect()
    const shift=frame.left+frame.width/2-(from.left+from.width/2)
    const slide=button.animate([
      {transform:'translateX(0) scale(1)'},
      {transform:`translateX(${shift}px) scale(1.12)`}
    ],{duration:430,easing:'cubic-bezier(.2,.8,.25,1)'})
    slide.onfinish=()=>cast.classList.add('picked')
    $('playerName').focus({preventScroll:true})
  })
}
function drawCast(){
  if(!$('welcome').hidden)return
  const step=Math.round(Math.sin(time*10)*2)
  document.querySelectorAll('.sprite').forEach(art=>{
    const pen=art.getContext('2d')
    pen.clearRect(0,0,40,44)
    pen.save()
    pen.translate(20,40)
    hero(pen,art.parentElement.id,step,1)
    pen.restore()
  })
}
function proceed(){
  nameStep()
}
for(const style of ['girl','boy','other']){
  $(style).onclick=()=>{
    selectedStyle=style
    if(style==='other'){
      $('question').hidden=true
      $('welcome').hidden=false
    }else nameStep()
  }
}
$('continue').onclick=proceed
$('nameContinue').onclick=()=>{
  const name=$('playerName').value.trim().slice(0,16)
  if(!name){
    $('nameError').textContent='Please enter a name.'
    $('playerName').focus()
    return
  }
  pendingPlayerName=name
  if(pendingSlot!==null)start(pendingSlot,null)
  else chooseSlot(true)
}
$('playerName').onkeydown=event=>{
  if(event.key==='Enter')$('nameContinue').click()
}
$('cancel').onclick=()=>{
  if(!$('welcome').hidden)picker(pendingSlot)
  else if(!$('nameStep').hidden){
    $('nameStep').hidden=true
    $('question').hidden=false
    $('cast').classList.remove('picked')
    document.querySelectorAll('#cast button').forEach(button=>button.classList.remove('chosen'))
  }
  else if(pendingSlot!==null)chooseSlot(false)
  else show('title')
}
let titleStart=0
let mode='title'
let activeSlot=0
let pendingRoom=null
const slotKey=number=>'pixelcrafter'+number
const saves=new Map()
function readSlot(number){
  try{
    let raw=localStorage.getItem(slotKey(number))
    if(number===1&&raw===null)raw=localStorage.getItem('pocketbay1')
    const data=JSON.parse(raw)
    if(Number.isFinite(data?.cash))return data
  }catch{}
  return null
}
for(let number=1;number<=3;number++)saves.set(number,readSlot(number))
function show(next){
  release()
  mode=next
  document.body.dataset.mode=next
  if(next==='title'){
    if(activeSlot){deck.pause();disconnectRoom()}
    titleStart=time
    zoom=1
    resize()
  }
}
function save(){
  syncSlots()
  const companions=state.companions.map(({cat,coat,name})=>({cat,coat,name}))
  const data={...state,companions,ready:{...state.ready},position:{...player}}
  saves.set(activeSlot,data)
  try{
    localStorage.setItem(slotKey(activeSlot),JSON.stringify(data))
  }catch{
    console.warn('Saving unavailable')
  }
}
function start(number,data){
  if(data)try{
    const key=slotKey(number)+'.beforeCave3'
    if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(data))
  }catch(error){console.warn('Backup unavailable',error)}
  activeSlot=number
  state.style=data?(data.style||'boy'):selectedStyle
  state.name=data?.name||pendingPlayerName||'Player'
  state.cash=data?.cash??0
  state.boots=data?.boots??0
  state.stand=data?.stand??0
  state.ready={...data?.ready}
  restoreGear(data)
  restoreLife(data)
  restorePyramid(data)
  restoreHouses(data)
  restoreWorld(data)
  Object.assign(player,data?.position||{x:0,y:0,face:1})
  terrainChunks.clear()
  regionKey=''
  fishing=null
  pets.length=0
  state.companions=(data?.companions??[]).map(p=>({...p,loved:-2}))
  petDelay=8
  streamWorld()
  if(underground()){
    try{resumeCave(data)}catch(error){
      console.error('Cannot resume cave',error)
      const entrance=caveEntrance(state.cave)
      state.cave=null
      Object.assign(player,{x:entrance.x,y:entrance.y+18})
      streamWorld()
    }
  }
  else if(state.house){
    if(!roomFree(player.x,player.y))Object.assign(player,{x:0,y:47})
  }else if(!walkable(player.x,player.y)){
    // Preserve progress when an old island position overlaps new terrain.
    let safe=null
    for(let r=8;r<=320&&!safe;r+=8){
      for(let i=0;i<16;i++){
        const x=player.x+r*Math.cos(i*Math.PI/8),y=player.y+r*Math.sin(i*Math.PI/8)
        if(walkable(x,y)){safe={x,y};break}
      }
    }
    Object.assign(player,safe??{x:0,y:0})
    streamWorld()
  }
  height=verticalSpeed=0
  resetFollowers()
  // Only a newly created player wakes up; saved ones carry on playing.
  if(data)show(state.hearts?'play':'dead')
  else wakeUp()
  update()
  enterRoom()
}
function chooseSlot(create){
  creating=create
  pixelText($('slotTitle'),pendingRoom?'Play as':create?'New game':'Load game')
  $('slotList').replaceChildren()
  for(const [number,data] of saves){
    const button=document.createElement('button')
    button.className='slot'
    const identity=document.createElement('div')
    identity.className='slot-person'
    if(data){
      const style=data.style||'boy'
      const face=document.createElement('canvas')
      face.className='face'
      face.width=34
      face.height=38
      const portrait=face.getContext('2d')
      portrait.save()
      portrait.translate(17,35)
      portrait.scale(.8,.8)
      hero(portrait,style,0,1,savedLook(data))
      portrait.restore()
      const gender=document.querySelector('#'+style+' .symbol')?.cloneNode()
      if(gender){
        gender.removeAttribute('aria-hidden')
        gender.setAttribute('aria-label',style+' character')
        gender.setAttribute('role','img')
      }
      const name=document.createElement('span')
      name.className='slot-name'
      name.textContent=data.name||'Player'
      identity.append(face)
      if(gender)identity.append(gender)
      identity.append(name)
    }else pixelText(identity,'Save '+number)
    const balance=document.createElement('span')
    pixelText(balance,data?cashLabel(data.cash):'Empty')
    button.append(identity,balance)
    button.onclick=()=>{
      if(!create&&!data)return picker(number)
      if(!create||!data)return start(number,create?null:data)
      // Asked in the game: browsers can silently block pop-up questions.
      lifeBox.replaceChildren()
      line('h2','Replace this save?')
      line('p',(data.name||'Player')+' and '+cashLabel(data.cash)+' will be gone for good.')
      choice('Replace it',()=>{lifeBox.close();start(number,null)})
      choice('Keep it',()=>lifeBox.close())
      lifeBox.showModal()
    }
    $('slotList').append(button)
  }
  show('slots')
}
$('new').onclick=()=>{pendingRoom=null;picker()}
$('load').onclick=()=>{pendingRoom=null;chooseSlot(false)}
$('online').onclick=()=>openServers()
$('back').onclick=()=>creating?show('picker'):pendingRoom?openServers():show('title')
$('exit').onclick=()=>{
  show('exit')
  window.close()
}
$('return').onclick=()=>show('title')
$('resume').onclick=()=>show('play')
$('menu').onclick=()=>show('title')
function pause(){
  if(mode==='inventory'&&!$('recipes').hidden){$('recipes').hidden=true;return}
  if(mode==='trade'||mode==='inventory')return show('play')
  if(mode==='picker')return $('cancel').onclick()
  if(mode==='slots')return $('back').onclick()
  if(mode==='servers')return show('title')
  if(mode==='play'){
    save()
    show('settings')
  }else if(mode==='settings')show('play')
}
$('pause').onclick=pause
addEventListener('pagehide',()=>{if(mode==='play')save()})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&mode==='play')save()
})
show('title')
