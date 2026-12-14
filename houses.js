const neighbors=[
  ['Pip','girl','#c35454','I baked an apple pie this morning.','The dog got to it first.'],
  ['Milo','boy','#448b84','I fish at the lake east of town.','My best catch was a boot. Size six.'],
  ['Fern','other','#709353','I planted a tree for every birthday.','I lost count after the forest grew in.'],
  ['Nell','girl','#9263b6','I heard tapping under the floor.','Three taps. A pause. Then three more.'],
  ['Sol','boy','#ce8341','I used to work at the stand.','Now I just buy back my own fish.'],
  ['Kit','other','#4b82ba','My cat likes to sleep on the map.','I guess we are staying home today.'],
  ['Ivy','girl','#56866b','Some letters on the cave wall move.','I blinked and one spelled my name.'],
  ['Bo','boy','#a25a40','The north road goes on for miles.','Pack a few apples for the walk.'],
  ['Penny','girl','#db6784','I keep a lucky coin in my shoe.','You can hear me coming a mile away.'],
  ['Delaney','girl','#488bab','I taught the dog to fetch coins.','Now he keeps chasing Penny.'],
  ['Brian','boy','#587ca9','We built this table ourselves.','Only one leg is a little short.'],
  ['Connor','boy','#ba6840','I lent Brian a book last week.','He says it keeps his table level.'],
  ['Chloe','girl','#a366bf','I saw a star fall into the lake.','It swam away before I could catch it.'],
  ['Meg','girl','#419d83','Chloe says it was a star.','My money is on a very shiny fish.'],
  ['Jack','boy','#668547','I raced Grady to the lake.','He forgot to mention the bikes.'],
  ['Grady','boy','#bd4a43','Jack wants a rematch on foot.','Fair enough. I can carry my bike.'],
  ['Talia','girl','#ba557e','I drew the cave letters from memory.','They keep changing on the paper.'],
  ['Ryan','boy','#4f77b9','Matt left his fishing basket open.','I just saw it walk past the window.'],
  ['Matt','boy','#388499','I made a tiny bed for our cat.','She sleeps in my fishing basket.'],
  ['Lulu','girl','#d17a3a','I put a bell on my front door.','Now the wind visits me all day.'],
  ['Eden','other','#519453','I planted sunflowers by the road.','One always faces north.'],
  ['Faith','girl','#8270bb','I followed the north road once.','I got hungry and came back for pie.']
]
const roomExit={kind:'door'}
const households={
  '151,-85':['Milo','Kit'],
  '-278,144':['Pip','Nell'],
  '248,192':['Sol','Bo'],
  '-210,-249':['Fern','Ivy'],
  '-130,144':['Penny','Delaney','Brian'],
  '-360,-249':['Connor'],
  '-164,-105':['Chloe'],
  '323,-85':['Jack','Grady'],
  '180,-249':['Talia'],
  '330,320':['Matt','Ryan'],
  '-187,320':['Eden'],
  '-365,320':['Faith'],
  '136,192':['Meg'],
  '-320,-65':['Lulu']
}
let conversation=null
function restoreHouses(data){
  state.house=homes.some(o=>o.id===data?.house)&&!underground()?data.house:null
  conversation=null
  $('speech').hidden=true
}
function houseIndex(){return homes.findIndex(o=>o.id===state.house)}
function residents(){
  return (households[state.house]??[]).map((name,i)=>({
    id:neighbors.findIndex(person=>person[0]===name),x:[-43,43,0][i],y:[4,12,-21][i]
  }))
}
function roomFree(x,y){
  if(Math.abs(x)>94||y< -31||y>66)return false
  if(Math.abs(x)<24&&y> -11&&y<23)return false
  if(x< -57&&y< -4)return false
  if(x>(state.house==='home'?46:68)&&y< -13)return false
  return !residents().some(o=>Math.abs(x-o.x)<14&&Math.abs(y-o.y)<9)
}
function moveInHouse(dt,dx,dy){
  const stride=dt*(sprinting?119:72)/Math.max(1,Math.hypot(dx,dy))
  if(dy>0&&Math.abs(player.x)<=14&&player.y+dy*stride>=64)return crossPortal(roomExit)
  if(dx)player.face=Math.sign(dx)
  walking=!!(dx||dy)
  move(player.x+dx*stride,player.y)
  move(player.x,player.y+dy*stride)
  state.clock=(state.clock+dt)%cycle
  resourceTick(dt)
  followPlayer(dt)
}
function talk(){
  if(state.house==='home')return roomAction()
  if(!conversation){
    const npc=residents().sort((a,b)=>distance(a)-distance(b))[0]
    if(!npc||distance(npc)>48)return
    player.face=npc.x<player.x?-1:1
    walking=false
    conversation={npc,line:3}
    show('talk')
  }else conversation.line++
  const person=neighbors[conversation.npc.id]
  sound('click')
  if(!person[conversation.line]){
    conversation=null
    $('speech').hidden=true
    show('play')
    return
  }
  pixelText($('speaker'),person[0])
  pixelText($('sentence'),person[conversation.line])
  $('speech').hidden=false
}
$('speech').onclick=talk
function drawHouseRoom(){
  const home=homes[houseIndex()]
  const accent=home.roof,light=home.light
  const outline='#603e43',oak='#c3804d',honey='#ffcc79'
  function frame(x,y,w,h,c){
    rect(x,y,w,h,outline)
    rect(x+2,y+2,w-4,h-4,c)
  }
  rect(0,0,W,H,'#eed8ae')
  ctx.save()
  const scale=Math.min(W/222,H/188)
  ctx.translate(Math.round(W/2),Math.round(H/2-5*scale))
  ctx.scale(scale,scale)
  frame(-102,-79,204,154,oak)
  rect(-99,-76,198,38,'#b5d5e6')
  for(let x=-98;x<99;x+=6)rect(x,-76,2,36,'#d0e5ef')
  rect(-99,-43,198,6,outline)
  for(let y=-37;y<71;y+=9){
    rect(-99,y,198,8,'#eeb76e')
    rect(-99,y,198,2,'#ffda8c')
    for(let x=-96+(y%2?0:17);x<98;x+=34)rect(x,y,1,8,oak)
  }
  // Window, curtains and a small view of the sky.
  frame(-24,-72,48,27,darkness()>.45?'#423d76':'#7acfe5')
  rect(-19,-65,10,3,cream)
  rect(-1,-71,2,24,outline)
  rect(-22,-60,44,2,outline)
  for(const x of [-24,17]){
    rect(x,-71,7,24,accent)
    rect(x+2,-71,3,22,light)
    rect(x,-57,7,2,gold)
  }
  rect(-26,-47,52,3,honey)
  // Bookcase and little chest of drawers.
  frame(53,-69,39,39,oak)
  for(let r=0;r<2;r++){
    rect(57,-65+15*r,31,12,outline)
    for(let j=0;j<7;j++){
      const h=7+(j*7+r)%5
      rect(59+j*4,-53+15*r-h,3,h,[light,cream,'#cd5051','#67b188'][j%4])
    }
  }
  frame(-55,-56,22,25,oak)
  for(const y of [-53,-43]){
    rect(-53,y,18,8,honey)
    rect(-45,y+3,3,2,outline)
  }
  // Quilt and pillow.
  frame(-93,-48,31,44,oak)
  frame(-92,-46,29,37,cream)
  rect(-87,-42,19,8,'#f5e3c8')
  rect(-90,-32,25,22,accent)
  rect(-90,-31,25,4,light)
  for(let x=-88;x<-65;x+=7)rect(x,-26,2,14,light)
  frame(75,-30,14,14,'#dc7144')
  for(const [x,y] of [[76,-34],[87,-35],[81,-40]])oval(x,y,5,6,'#419756')
  if(state.house==='home'){
    frame(53,-71,40,55,oak)
    for(const x of [56,74]){
      frame(x,-68,17,49,honey)
      rect(x+3,-64,11,28,oak)
      rect(x===56?68:76,-42,3,4,outline)
    }
  }
  if(mode==='sleeping')drawSleeper()
  // Braided rug and table.
  frame(-53,-17,106,58,accent)
  rect(-50,-14,100,52,light)
  rect(-46,-10,92,44,accent)
  for(let x=-44;x<=44;x+=8)rect(x,29,4,2,cream)
  frame(-16,53,32,20,'#bc4945')
  rect(-12,56,24,12,'#ed7462')
  rect(-8,65,16,1,honey)
  const table={kind:'dining',y:22}
  for(const o of [table,...residents(),...state.companions,...(mode==='sleeping'?[]:[player])].sort((a,b)=>a.y-b.y)){
    if(o===table){
      for(const x of [-18,13])rect(x,10,5,12,outline)
      frame(-21,-16,42,32,oak)
      rect(-19,-14,38,24,honey)
      rect(-18,-13,36,2,cream)
      oval(4,-3,7,4,cream)
      apple(4,0)
    }else if(o===player||o.kind==='pet')draw(o)
    else{
      const [,style,color]=neighbors[o.id]
      ctx.save()
      ctx.translate(o.x,o.y)
      oval(0,0,10,3,'#50304a55')
      hero(ctx,style,0,player.x<o.x?-1:1)
      rect(-8,-15,16,6,color)
      rect(1,-13,2,2,cream)
      if(Math.abs(Math.sin(time*1.5+o.id))<.09)rect(-3,-23,11,4,'#ffc685')
      ctx.restore()
    }
  }
  homeHint()
  ctx.restore()
}
