pixelText($('craftTitle'))
const bookPen=$('book').querySelector('canvas').getContext('2d')
for(const [color,x,y,w,h] of [['#17283e',1,2,18,13],['#f6efcb',3,4,14,9],['#307257',1,1,16,10],['#78ce77',3,1,13,8],['#ffe699',7,4,6,2],['#dc5640',12,11,2,5]]){
  bookPen.fillStyle=color
  bookPen.fillRect(x,y,w,h)
}
pixelText($('storageTitle'))
const tableName='Crafting table'
const tableSlot=tools.length
const shieldRecipe=tableSlot+1
const torchRecipe=shieldRecipe+1
const mapRecipe=torchRecipe+1
const rodName='Fishing pole'
const rodSlot=mapRecipe+1
const phonesRecipe=rodSlot+1
const gunRecipe=phonesRecipe+1
const ironId=materials.indexOf('Iron'),gemId=materials.indexOf('Diamond')
const torchName='Torch'
const portalGun='Portal gun'
// The late-game item at the heart of the portal gun is still to be decided.
// The alien at the pyramid gives you this. Until you have it, the recipe shows a ?.
const secretItem='Amethyst'
const secretId=goods.indexOf(secretItem),titaniumId=materials.indexOf('Titanium')
const gunCell=i=>i===4?secretId:titaniumId
const coalIndex=goods.indexOf('Coal')
// Off-hand items have their own slots, always at hand and never in the bag.
const offhandItems=['Shield',torchName,'Map','Headphones']
function ownsOffhand(item){
  return item==='Shield'?state.hasShield:item===torchName?state.torches>0:item==='Map'?state.hasMap:state.hasHeadphones
}
function usingOffhand(item){
  return item==='Shield'?state.shieldOn:item===torchName?state.torchOn:item===headset&&state.wearing
}
function holdOffhand(item){
  state.shieldOn=item==='Shield'&&!state.shieldOn
  state.torchOn=item===torchName&&!state.torchOn
  sound('click')
  save()
}
function swapOffhand(){
  const held=state.shieldOn?'Shield':state.torchOn?torchName:null
  const options=[...['Shield',torchName].filter(ownsOffhand),null]
  if(options.length===1)return notice('Craft a shield or a torch for your off hand')
  const next=options[(options.indexOf(held)+1)%options.length]
  holdOffhand(next??held)
}
function useOffhand(item){
  if(!ownsOffhand(item))return notice('Craft '+({Shield:'a shield',[torchName]:'a torch',Map:'a map'}[item]||'headphones')+' to use this slot')
  if(item==='Map')return openMap()
  if(item===headset)return toggleHeadphones()
  holdOffhand(item)
}
function paintOffhand(pen,item){
  pen.save()
  if(!ownsOffhand(item)){
    pen.globalAlpha=.22
    if(item===torchName)torchSprite(pen,18,16)
    else paintItem(pen,item)
  }else paintItem(pen,item)
  pen.restore()
}
function shieldSprite(pen,x,y){
  for(const [dx,dy,w,h,color] of [
    [-8,-10,16,16,'#201d30'],[-6,6,12,2,'#201d30'],[-3,8,6,2,'#201d30'],
    [-6,-8,12,12,'#eeba66'],[-4,4,8,2,'#eeba66'],[-4,-7,8,10,'#874636'],
    [-1,-7,2,11,'#b86b42'],[-2,-3,4,4,'#ffd577']
  ]){
    pen.fillStyle=color
    pen.fillRect(x+dx,y+dy,w,h)
  }
}
const tableReach=82
let gridSize=2
function recipeMasks(){
  if(gridSize===2)return [7,11,-1,15,-1,5,1]
  return [7,11,3,27,151,9,1,84]
}
function recipeName(type){
  if(type===phonesRecipe)return headset
  if(type===gunRecipe)return portalGun
  if(type===rodSlot)return rodName
  if(type===mapRecipe)return 'Map'
  if(type<0)return ''
  if(type===shieldRecipe)return 'Shield'
  if(type===torchRecipe)return torchName
  return type===tableSlot?tableName:materials[ingredient]+' '+tools[type]
}
const bagCells=[]
const bench=[]
const benchMaterials=Array(9).fill(-1)
const equipment=[]
const offCells=[]
let selected=-1
let ingredient=-1
let pattern=0
let dragStart=null

function openInventory(atTable=false){
  gridSize=atTable?3:2
  $('pack').classList.toggle('atTable',atTable)
  bench.forEach((button,i)=>button.style.display=i<gridSize*gridSize?'grid':'none')
  show('inventory')
  selected=-1
  dragStart=null
  ingredient=-1
  pattern=0
  benchMaterials.fill(-1)
  $('recipes').hidden=true
  recipeButtons.forEach((button,i)=>button.style.display=(i<tools.length||[rodSlot,phonesRecipe,shieldRecipe,gunRecipe].includes(i))&&!atTable||i===gunRecipe&&state.hasPortalGun?'none':'flex')
  buildButton.style.display=atTable&&!state.home&&!underground()?'flex':'none'
  buildButton.textContent='House ('+houseCost.map((n,i)=>amount(i)+'/'+n+' '+materials[i].toLowerCase()).join(', ')+')'
  buildButton.disabled=!canAffordHouse()
  buildButton.style.opacity=buildButton.disabled ? .55 : 1
  paintInventory()
}
function itemLabel(item){
  if(item===portalGun||item===headset||item==='Bike'||item==='Map'||item===rodName)return item
  if(item===torchName)return 'Torch x'+state.torches
  if(item==='Shield')return state.shieldOn?'Shield equipped':'Shield'
  if(item===tableName)return tableName+" x"+state.tableCount
  const type=tools.indexOf(item)
  if(type>=0)return materials[state.tools[type]]+' '+item
  return item?item+' x'+amount(goods.indexOf(item)):''
}
function paintCell(button,item,count){
  const pen=button.firstChild.getContext('2d')
  pen.clearRect(0,0,36,36)
  pen.save()
  button.classList.toggle('tool-cell',tools.includes(item))
  paintItem(pen,item,count)
  pen.restore()
  button.classList.toggle('equipped',item===rodName?equipped===rodSlot:offhandItems.includes(item)?usingOffhand(item):item===tableName?equipped===tableSlot:Boolean(item)&&item===tools[equipped])
  const label=itemLabel(item).replace(/ x[0-9]+$/, '')
  button.dataset.tip=label
  button.setAttribute('aria-label',label||'Empty slot')
}
function makeCell(parent){
  const button=document.createElement('button')
  const art=document.createElement('canvas')
  art.width=art.height=36
  button.append(art)
  parent.append(button)
  return button
}
function paintInventory(){
  const pen=$('avatar').getContext('2d')
  pen.clearRect(0,0,58,76)
  pen.save()
  pen.translate(27,57)
  hero(pen,state.style,0,1,state.look)
  if(state.wearing)headphones(pen,0,0,true)
  drawOffhand(pen)
  if(equipped===rodSlot)pole(pen,9,-10)
  else if(equipped>=0&&state.tools[equipped]>=0){
    pen.translate(15,-10)
    pen.rotate(.38)
    toolSprite(pen,equipped,state.tools[equipped],time)
  }
  else carryItem(pen,heldItem())
  pen.restore()
  bagCells.forEach((button,i)=>{
    const item=state.slots[i]
    const id=goods.indexOf(item)
    const available=id<0?undefined:amount(id)-benchMaterials.filter(n=>n===id).length
    paintCell(button,available===0?null:item,available)
    button.classList.toggle('chosen',i===selected)
  })
  offCells.forEach((button,i)=>{
    const item=offhandItems[i],owned=ownsOffhand(item)
    paintCell(button,owned?item:null)
    if(!owned)paintOffhand(button.firstChild.getContext('2d'),item)
    button.dataset.tip=item+(owned?'':' (not crafted)')
    button.setAttribute('aria-label',button.dataset.tip)
  })
  equipment.forEach((button,i)=>{
    const item=i===3?'Apple':tools[i]
    paintCell(button,state.slots.includes(item)?item:null)
  })
  bench.forEach((button,i)=>{
    const material=benchMaterials[i]
    paintCell(button,pattern&(1<<i)?goods[material]:null,1)
  })
  // Eight titanium in a ring hints at what is missing.
  const unfinished=gridSize===3&&!state.hasPortalGun&&pattern===495&&bench.every((_,i)=>i===4||benchMaterials[i]===titaniumId)
  if(unfinished){
    const center=bench[4].firstChild.getContext('2d')
    center.fillStyle='#8ff09a'
    letters('?',(_,x,y)=>center.fillRect(10+x*3,8+y*3,3,3))
    bench[4].dataset.tip='???'
    bench[4].setAttribute('aria-label','Secret item')
  }
  const output=$('result')
  const art=output.firstChild.getContext('2d')
  art.clearRect(0,0,36,36)
  const type=recipeType()
  if(type===phonesRecipe)headphones(art,18,44)
  else if(type===gunRecipe)gunIcon(art)
  else if(type===rodSlot)rodIcon(art)
  else if(type===mapRecipe)mapIcon(art)
  else if(type===torchRecipe)torchSprite(art,18,18)
  else if(type===shieldRecipe)shieldSprite(art,18,18)
  else if(type===tableSlot)tableSprite(art,18,30)
  else if(type>=0)toolIcon(art,type,ingredient)
  output.classList.toggle('tool-cell',type===rodSlot||type>=0&&type<tableSlot)
  output.dataset.tip=recipeName(type)
  output.setAttribute('aria-label',type<0?'Craft':'Craft '+recipeName(type))
  if(unfinished){
    art.globalAlpha=.3
    gunIcon(art)
    art.globalAlpha=1
    output.dataset.tip='Needs a secret item'
    output.setAttribute('aria-label','Portal gun needs a secret item')
  }
}
function ingredientCount(){
  return bench.filter((_,i)=>pattern&(1<<i)).length
}
function recipeType(){
  if(ingredient<0)return -1
  let mask=pattern
  if(!mask)return -1
  const cells=Array.from({length:gridSize*gridSize},(_,i)=>i).filter(i=>pattern&(1<<i))
  if(gridSize===3&&!state.hasHeadphones&&cells.length===3&&cells[0]%3===0&&cells[2]===cells[0]+2&&
    cells.every((slot,i)=>benchMaterials[slot]===(i===1?gemId:ironId)))return phonesRecipe
  if(gridSize===3&&!state.hasPortalGun&&cells.length===9&&secretId>=0&&cells.every(i=>benchMaterials[i]===gunCell(i)))return gunRecipe
  if(cells.length===2){
    const [first,second]=cells.sort((a,b)=>a-b)
    const top=Math.min(first,second),bottom=Math.max(first,second)
    if(bottom-top===gridSize&&benchMaterials[top]===coalIndex&&benchMaterials[bottom]===0)return torchRecipe
  }
  if(ingredient===coalIndex||cells.some(i=>benchMaterials[i]!==ingredient))return -1
  while(!(mask&((1<<gridSize)-1)))mask>>=gridSize
  const leftColumn=gridSize===3?73:5
  while(!(mask&leftColumn))mask>>=1
  const type=recipeMasks().indexOf(mask)
  if(type===rodSlot&&state.hasRod)return -1
  if(type===mapRecipe&&state.hasMap)return -1
  if(type===torchRecipe)return -1
  if(type>=0&&type<tools.length&&gridSize!==3)return -1
  return type>=tableSlot&&ingredient!==0?-1:type
}
function selectItem(index){
  const item=state.slots[index]
  if(selected<0||(pattern&&index!==selected&&goods.includes(item)&&goods.includes(state.slots[selected]))){
    if(!item)return
    selected=index
  }else if(index===selected){
    if(item==='Bike'){toggleBike();return show('play')}
    selectSlot(index)
    if(food[item])eat(item)
    const tool=item===rodName?rodSlot:item===tableName?tableSlot:tools.indexOf(item)
    if(tool>=0){riding=false;equipped=tool}
    selected=-1
  }else{
    const source=state.slots[selected]
    while(state.slots.length<=index)state.slots.push(null)
    state.slots[selected]=item||null
    state.slots[index]=source
    selected=-1
    save()
  }
  paintInventory()
}
function placeIngredient(i){
  const bit=1<<i
  if(pattern&bit){
    pattern^=bit
    benchMaterials[i]=-1
    const remaining=Array.from({length:gridSize*gridSize},(_,index)=>index).find(index=>pattern&(1<<index))
    ingredient=remaining===undefined?-1:benchMaterials[remaining]
  }else{
    const chosen=state.slots[selected]
    const material=chosen==='Coal'||chosen&&chosen===secretItem?goods.indexOf(chosen):materials.indexOf(chosen)
    if(material<0){
      return
    }
    const placed=Array.from({length:gridSize*gridSize},(_,index)=>index).filter(index=>pattern&(1<<index))
    const sameMaterial=placed.every(index=>benchMaterials[index]===material)
    const candidate=[...placed,i].sort((a,b)=>a-b)
    const top=candidate[0],bottom=candidate[1]
    const cellMaterial=index=>index===i?material:benchMaterials[index]
    const coalWoodRecipe=candidate.length===2&&bottom-top===gridSize&&
      cellMaterial(top)===coalIndex&&cellMaterial(bottom)===0
    if(pattern&&!sameMaterial&&!coalWoodRecipe&&!(gridSize===3&&(candidate.every(j=>[ironId,gemId].includes(cellMaterial(j)))||candidate.every(j=>cellMaterial(j)===gunCell(j))))){
      return
    }
    const needed=placed.filter(index=>benchMaterials[index]===material).length
    if(amount(material)<=needed){
      return
    }
    if(!pattern)ingredient=material
    benchMaterials[i]=material
    pattern|=bit
  }
  paintInventory()
}
function craft(){
  const type=recipeType()
  if(type<0)return
  if(type===phonesRecipe){
    if(amount(ironId)<2||amount(gemId)<1)return
  }else if(type===gunRecipe){
    if(amount(titaniumId)<8||amount(secretId)<1)return
  }else if(type!==torchRecipe&&amount(ingredient)<ingredientCount())return
  if(type===torchRecipe&&ingredient!==0&&ingredient!==coalIndex){
    return
  }
  if(type===torchRecipe&&(state.logs<1||amount(coalIndex)<1)){
    return
  }
  if(type===shieldRecipe&&state.hasShield){
    return
  }
  if(type<tableSlot&&state.tools[type]>=ingredient){
    return
  }
  if(type===phonesRecipe){
    give(ironId,-2)
    give(gemId,-1)
  }else if(type===gunRecipe){
    give(titaniumId,-8)
    give(secretId,-1)
  }else if(type===torchRecipe){
    give(coalIndex,-1)
    state.logs--
  }else give(ingredient,-ingredientCount())
  if(type===phonesRecipe)state.hasHeadphones=true
  else if(type===gunRecipe)state.hasPortalGun=true
  else if(type===rodSlot)state.hasRod=true
  else if(type===mapRecipe)state.hasMap=true
  else if(type===torchRecipe)state.torches++
  else if(type===shieldRecipe)state.hasShield=true
  else{
    if(type===tableSlot)state.tableCount++
    else state.tools[type]=ingredient
  }
  selected=ingredient=-1
  pattern=0
  benchMaterials.fill(-1)
  save()
  paintInventory()
}
for(let i=0;i<36;i++){
  const button=makeCell(i<hotbarSize?$('belt'):$('storage'))
  bagCells.push(button)
  button.onpointerdown=e=>{
    if(e.button!==0)return
    dragStart=i
    button.setPointerCapture(e.pointerId)
  }
  button.onpointercancel=()=>dragStart=null
  button.onpointerup=e=>{
    if(dragStart!==i)return
    dragStart=null
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('button')
    const slot=bagCells.indexOf(target)
    const square=bench.indexOf(target)
    if(slot===i)selectItem(i)
    else if(state.slots[i]&&(slot>=0||square>=0)){
      selected=i
      if(slot>=0)selectItem(slot)
      else placeIngredient(square)
    }
  }
  button.onclick=e=>{if(e.detail===0)selectItem(i)}
}
for(let i=0;i<9;i++){
  const square=makeCell($('craftGrid'))
  bench.push(square)
  square.onclick=()=>placeIngredient(i)
}
for(let i=0;i<4;i++){
  const quick=makeCell($('gear'))
  equipment.push(quick)
  quick.onclick=()=>{
    if(i===3){
      if(!state.apples||state.hearts>=10)return
      state.apples--
      state.hearts++
      drawVitals()
      save()
    }else if(state.tools[i]>=0){riding=false;equipped=equipped===i?-1:i}
    paintInventory()
  }
}
for(const item of offhandItems){
  const button=makeCell($('offGear'))
  offCells.push(button)
  button.onclick=()=>{useOffhand(item);if(mode==='inventory')paintInventory()}
}
const resultArt=document.createElement('canvas')
resultArt.width=resultArt.height=36
$('result').append(resultArt)
$('result').onclick=craft
$('book').onclick=()=>$('recipes').hidden=false
$('hideRecipes').onclick=()=>$('recipes').hidden=true
const recipeButtons=[...$('recipes').querySelectorAll('button')]
recipeButtons.forEach((button,i)=>{
  if(i>gunRecipe)return
  button.onclick=()=>{
    $('recipes').hidden=true
    if(i===gunRecipe){
      if(gridSize!==3||state.hasPortalGun)return
      if(amount(titaniumId)<8)return notice('You need 8 titanium. You have '+amount(titaniumId))
      const full=secretId>=0&&amount(secretId)>0
      for(let cell=0;cell<9;cell++)benchMaterials[cell]=cell===4&&!full?-1:gunCell(cell)
      ingredient=titaniumId
      pattern=full?511:495
      paintInventory()
      return
    }
    if(i===phonesRecipe){
      if(gridSize!==3||state.hasHeadphones||amount(ironId)<2||amount(gemId)<1)return
      benchMaterials.fill(-1)
      benchMaterials.splice(0,3,ironId,gemId,ironId)
      ingredient=ironId
      pattern=7
      paintInventory()
      return
    }
    const material=i===torchRecipe?coalIndex:i>=tableSlot?0:materials.indexOf(state.slots[selected])
    if(i===rodSlot&&(state.hasRod||gridSize!==3))return
    if(i===mapRecipe&&state.hasMap){
      return
    }
    const cost=[3,3,2,4,5,2,1,3][i]
    if(i<tools.length&&gridSize!==3){
      return
    }
    if(i===torchRecipe&&(state.logs<1||amount(coalIndex)<1)){
      return
    }
    if(i!==torchRecipe&&(material<0||amount(material)<cost)){
      return
    }
    ingredient=material
    pattern=recipeMasks()[i]
    benchMaterials.fill(-1)
    for(let cell=0;cell<gridSize*gridSize;cell++)if(pattern&(1<<cell)){
      benchMaterials[cell]=i===torchRecipe?(cell===0?coalIndex:cell===gridSize?0:-1):material
    }
    paintInventory()
  }
})
$('closePack').onclick=()=>show('play')
$('inventory').onclick=e=>{if(e.target===$('inventory'))show('play')}

function tableSprite(pen,x,y){
  function block(dx,dy,w,h,color){
    pen.fillStyle=color
    pen.fillRect(x+dx,y+dy,w,h)
  }
  for(const side of [-12,6]){
    block(side,-15,6,16,'#382436')
    block(side+1,-10,3,9,'#a95732')
  }
  block(-13,-18,26,13,'#442937')
  block(-11,-12,22,5,'#c37642')
  block(-3,-12,6,5,'#583338')
  block(-1,-11,2,2,gold)
  block(-15,-26,30,15,'#392133')
  block(-14,-25,28,12,'#ffbb64')
  block(-14,-14,28,2,'#9b4930')
  for(let row=0;row<3;row++){
    for(let column=0;column<3;column++){
      block(-11+8*column,-24+row*3,6,2,'#7c3c33')
    }
  }
}
function localTables(){
  return state.tables.filter(o=>o.cave===state.cave)
}
function onTable(o,x,y){
  return Math.abs(o.x-x)<=16&&y>=o.y-27&&y<=o.y+3
}
function canPlace(x,y){
  const reach=Math.hypot(player.x-x,player.y-y)
  if(reach<22||reach>tableReach||!walkable(x,y))return false
  const obstacles=underground()?[ladder,...caveMap().nodes]:[shop,...mouths,...trees,...homes]
  if(obstacles.some(o=>Math.abs(o.x-x)<(o.w||17)+16&&Math.abs(o.y-y)<32))return false
  return !localTables().some(o=>Math.abs(o.x-x)<32&&Math.abs(o.y-y)<30)
}
function placeTable(x,y){
  x=Math.round(x)
  y=underground()?caveRoom(x,y)?.y:Math.round(y)
  if(y===undefined||!state.tableCount||!canPlace(x,y))return
  state.tables.push({kind:'table',x,y,cave:state.cave})
  state.tableCount--
  if(!state.tableCount)equipped=-1
  save()
}
let cursor=null
canvas.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse')cursor={x:event.clientX,y:event.clientY}
})
canvas.addEventListener('pointerleave',()=>cursor=null)
function placementPreview(){
  if(mode!=='play'||equipped!==tableSlot||!cursor)return
  const point=worldPoint(cursor.x,cursor.y)
  const x=Math.round(point.x)
  const y=underground()?caveRoom(x,point.y)?.y:Math.round(point.y)
  if(y===undefined)return
  ctx.save()
  ctx.globalAlpha=.72
  tableSprite(ctx,x,y)
  rect(x-15,y+2,30,3,canPlace(x,y)?'#77ff96':'#ff4646')
  ctx.restore()
}
function torchSprite(pen,x,y){
  for(const [dx,dy,w,h,color] of [
    [-2,1,4,9,'#39273a'],[-1,3,2,6,'#b66b42'],[-1,-5,2,6,'#fff2a4'],
    [-3,-3,6,3,'#ffc94a'],[-2,-7,4,4,'#ff9735'],[-1,-9,2,3,'#fff17e'],[1,-5,2,3,'#df503b']
  ]){
    pen.fillStyle=color
    pen.fillRect(x+dx,y+dy,w,h)
  }
}
function placeTorch(x,y){
  if(!underground()||state.torches<1)return false
  if(Math.hypot(x-player.x,y-player.y)>tableReach)return false
  const floor=caveRoom(x,player.y)
  if(!floor)return false
  x=Math.round(x)
  state.placedTorches.push({x,y:floor.y-13,cave:state.cave})
  state.torches--
  if(!state.torches)state.torchOn=false
  save()
  return true
}
function localTorches(){
  return state.placedTorches.filter(torch=>torch.cave===state.cave)
}
