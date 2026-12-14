let session=null,guests=[]
const bubbles=new Map()
const serverNote=text=>$('serverNote').textContent=text

// Main screen: choose a server, then a character.
async function openServers(note=''){
  pendingRoom=null
  serverNote(note)
  show('servers')
  const rows=[...document.querySelectorAll('#servers [data-room]')]
  const paint=counts=>rows.forEach(b=>pixelText(b,b.dataset.room+(counts?'   '+counts[b.dataset.room]+' online':'')))
  paint()
  const data=await findRooms()
  if(mode!=='servers')return
  if(data)paint(data.public)
  else if(!note)serverNote('Online play needs the game server. Open the game with Play Pixelcrafter.')
}
function findRooms(code){
  return fetch('/rooms'+(code?'?code='+code:''),{signal:AbortSignal.timeout(5000)})
    .then(r=>r.ok?r.json():null).catch(()=>null)
}
async function chooseRoom(code){
  if(code.length===6&&!['Meadow','Harbor','create'].includes(code)){
    const data=await findRooms(code)
    if(mode!=='servers')return
    if(!data?.found)return serverNote(data?'No server has that code.':'Could not reach the game server.')
  }
  pendingRoom=code
  chooseSlot(false)
}
for(const b of document.querySelectorAll('#servers [data-room]'))b.onclick=()=>chooseRoom(b.dataset.room)
$('createRoom').onclick=()=>chooseRoom('create')
$('joinRoom').onsubmit=e=>{
  e.preventDefault()
  const code=$('roomCode').value.trim().toUpperCase()
  if(/^[A-Z0-9]{6}$/.test(code))chooseRoom(code)
  else serverNote('Server codes have 6 letters or numbers.')
}
$('leaveServers').onclick=()=>show('title')
// Only the Mac running the game can open it to the local network.
if(['127.0.0.1','localhost'].includes(location.hostname))$('openLan').hidden=false
$('openLan').onclick=async()=>{
  serverNote('Opening…')
  const data=await fetch('/rooms/lan',{method:'POST',headers:{'X-Pixelcrafter':'1'}}).then(r=>r.json()).catch(()=>null)
  serverNote(data?.address?'Friends on your wifi can open '+data.address:'Could not open the game to your wifi.')
}

function enterRoom(){
  if(!pendingRoom)return
  session={code:pendingRoom,misses:0}
  pendingRoom=null
  clearBubbles()
  $('roomLog').replaceChildren()
  $('copyCode').hidden=true
  online(true)
  syncRoom()
}
function post(s,extra){
  return fetch('/rooms',{method:'POST',headers:{'Content-Type':'application/json','X-Pixelcrafter':'1'},
    body:JSON.stringify({code:s.code,sid:s.sid,...extra}),keepalive:!!extra.leave,
    signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error('offline');return r.json()})
}
function disconnectRoom(){
  if(session?.sid)post(session,{leave:true}).catch(()=>{})
  session=null
  guests=[]
  clearBubbles()
  online(false)
}
addEventListener('pagehide',disconnectRoom)
async function syncRoom(){
  const s=session
  if(!s||s.busy)return
  s.busy=true
  const message=s.pending
  try{
    const data=await post(s,{message,name:state.name,style:state.style,look:state.look,
      x:Math.round(player.x),y:Math.round(player.y),face:player.face,
      outside:!state.house&&!underground(),phones:!!state.wearing,dance})
    if(session!==s)return
    if(data.error){
      disconnectRoom()
      notice(data.error+'. You are playing alone.')
      return
    }
    s.misses=0
    if(data.sent&&s.pending===message)s.pending=''
    s.sid=data.sid
    s.code=data.code
    receive(s,data)
  }catch{
    if(session!==s)return
    if(++s.misses===3)notice('Reconnecting to the server')
    s.wait=time+Math.min(5,s.misses)
    if(s.misses>=12){
      disconnectRoom()
      notice('Lost the server. You are playing alone.')
    }
  }finally{s.busy=false}
}
setInterval(()=>{if(session&&!(session.wait>time))syncRoom()},180)
function receive(s,data){
  const before=new Map(guests.map(g=>[g.id,g]))
  guests=data.players.map(p=>{
    const old=before.get(p.id)
    const here=old?guestSpot(old):p
    // Someone who left a house or used a portal appears there instead of sliding across the map.
    const jump=Math.hypot(here.x-p.x,here.y-p.y)>260
    const moving=!!old&&!jump&&Math.hypot(old.x-p.x,old.y-p.y)>.5
    return {...p,kind:'guest',fromX:jump?p.x:here.x,fromY:jump?p.y:here.y,at:time,
      walkUntil:moving?time+.3:old?.walkUntil??0,danceAt:old?.dance===p.dance?old.danceAt:time}
  })
  const isPrivate=!['Meadow','Harbor'].includes(s.code)
  const count=guests.length+1
  $('copyCode').hidden=!isPrivate
  if(isPrivate&&!s.joined&&count===1)notice('Friends can join with the code '+s.code)
  const log=$('roomLog'),last=data.log.at(-1)?.[0]
  const joined=s.joined
  s.joined=true
  if(last===s.last)return
  const fresh=data.log.slice(data.log.findIndex(m=>m[0]===s.last)+1)
  for(const [,name,text,id] of fresh){
    const row=document.createElement('p'),who=document.createElement('b')
    who.textContent=name
    row.classList.toggle('mine',id===data.me)
    row.append(who,': ',faceArt(text)||text)
    log.append(row)
    if(joined)say(id===data.me?'me':id,text)
  }
  while(log.children.length>60)log.firstChild.remove()
  log.scrollTop=log.scrollHeight
  s.last=last
}

// Pixel-art faces and icons
const faceList=['😀','😉','😂','😍','😎','😢','😡','😮','❤','👍']
function pixelArt(size,paint){
  const art=document.createElement('canvas')
  art.width=art.height=size
  const pen=art.getContext('2d')
  paint((x,y,w,h,c)=>{pen.fillStyle=c;pen.fillRect(x,y,w,h)})
  return art
}
function rows(dot,color,list){
  list.forEach((row,y)=>[...row].forEach((c,x)=>{if(c!==' ')dot(x,y,1,1,color[c])}))
}
function faceArt(text){
  const i=faceList.indexOf(text.replace('️',''))
  if(i<0)return null
  const face=faceList[i]
  const art=pixelArt(13,dot=>{
    if(face==='❤')return rows(dot,{k:'#5c1230',r:'#f0385f',w:'#ffc2cf'},[
      '','  kkk   kkk','  krrrk krrrk'.slice(1),'krwwrrkrrrrrk','krwrrrrrrrrrk','krrrrrrrrrrrk',' krrrrrrrrrk','  krrrrrrrk','   krrrrrk','    krrrk','     krk','      k'])
    if(face==='👍')return rows(dot,{k:'#5b3514',y:'#ffcb32',w:'#fff0a6',b:'#3679c7'},[
      '      kk','     kwyk','     kyyk','    kwyk','   kwyykkkk','kkkwyyyyyyyk','bbkyyyyykkkk','bbkyyyyyyyyk','bbkyyyyykkkk','bbkyyyyyyyk','bbkyyyyykkk','kkkkkkkkkk'])
    const [skin,dark,light]=face==='😡'?['#f2644b','#7c1f1a','#ff9a80']:['#ffcb32','#7a4714','#fff0a6']
    for(const [y,x,w] of [[0,4,5],[1,2,9],[2,1,11],[3,1,11],[4,0,13],[5,0,13],[6,0,13],[7,0,13],[8,0,13],[9,1,11],[10,1,11],[11,2,9],[12,4,5]]){
      dot(x,y,w,1,dark)
      if(y>0&&y<12)dot(x+(y===1||y===11?2:1),y,w-(y===1||y===11?4:2),1,skin)
    }
    dot(3,2,3,1,light)
    dot(2,3,1,2,light)
    const eye=dark
    if(face==='😍')for(const x of [2,8]){dot(x,4,1,2,'#e8284f');dot(x+2,4,1,2,'#e8284f');dot(x+1,5,1,2,'#e8284f')}
    else if(face==='😎'){dot(1,4,11,1,'#191426');dot(2,5,4,2,'#191426');dot(7,5,4,2,'#191426');dot(3,5,1,1,'#8fb7ff');dot(8,5,1,1,'#8fb7ff')}
    else if(face==='😂')for(const x of [3,8]){dot(x,4,2,1,eye);dot(x-1,5,1,1,eye);dot(x+2,5,1,1,eye)}
    else{
      dot(4,4,1,3,eye)
      if(face==='😉')dot(7,5,3,1,eye)
      else dot(8,4,1,3,eye)
    }
    if(face==='😡'){dot(2,3,2,1,eye);dot(4,4,1,1,eye);dot(9,3,2,1,eye);dot(8,4,1,1,eye)}
    if(face==='😮'){dot(5,8,3,3,eye);dot(6,9,1,1,'#e8604a')}
    else if(face==='😢'||face==='😡'){dot(4,8,5,1,eye);dot(3,9,1,1,eye);dot(9,9,1,1,eye)}
    else if(face==='😂'||face==='😀'||face==='😍'){dot(3,8,7,1,eye);dot(4,9,5,1,'#e8604a');dot(5,10,3,1,eye);dot(3,9,1,1,eye);dot(9,9,1,1,eye)}
    else{dot(3,8,1,1,eye);dot(9,8,1,1,eye);dot(4,9,5,1,eye)}
    if(face==='😂')for(const x of [1,10])dot(x,7,2,2,'#59c3ff')
    if(face==='😢')dot(9,7,2,3,'#59c3ff')
  })
  art.className='face'
  art.setAttribute('role','img')
  art.setAttribute('aria-label',face)
  return art
}
const iconColors={w:'#34293e',d:'#ffe8ad',y:'#178580',p:'#c8483f',g:'#6d4a52'}
const icon=list=>pixelArt(13,dot=>rows(dot,iconColors,list))
$('phrases').append(icon(['',' wwwwwwwwwww','wwwwwwwwwwwww','wwdddddddddww','wwwwwwwwwwwww','wwdddddddwwww','wwwwwwwwwwwww','wwdddddddddww','wwwwwwwwwwwww',' wwwwwwwwwww','  www','  ww','  w']))
$('faces').append(faceArt('😉'))
$('danceMenu').append(icon(['','    yyyyyyyy','    yyyyyyyy','    y      y','    y      y','    p      p','    p      p','    p      p','  ppp    ppp',' pppp   pppp',' pppp   pppp','  pp     pp']))
$('sendChat').append(icon(['','      ww','      www','      wwww','wwwwwwwwwww','wwwwwwwwwwww','wwwwwwwwwwwww','wwwwwwwwwwww','wwwwwwwwwww','      wwww','      www','      ww']))
$('chatSettings').append(icon(['     ggg','  g  ggg  g',' ggggggggggg','  ggggggggg','  ggg   ggg','ggggg   ggggg','gggg     gggg','ggggg   ggggg','  ggg   ggg','  ggggggggg',' ggggggggggg','  g  ggg  g','     ggg']))

// Chat bar and pull-down log
const phraseList=['Hi!','How are you?','Follow me!','Want to dance?','Cute pet!','Nice outfit!','LOL','Good night!','Be right back','Bye!']
// The chat box prompt, in the game's own lettering.
for(const [name,text] of [['--prompt','Press Enter to chat'],['--promptShort','Chat']]){
  const holder=document.createElement('span')
  pixelText(holder,text)
  $('chatInput').style.setProperty(name,'url('+holder.firstChild.toDataURL()+')')
}
function online(on){
  document.body.classList.toggle('online',on)
  $('chatBar').hidden=$('chatLog').hidden=!on
  closeMenu()
  openLog(false)
}
function openLog(on){
  $('chatLog').classList.toggle('open',on)
  $('logTab').setAttribute('aria-expanded',on)
  $('logTab').setAttribute('aria-label',on?'Hide chat log':'Show chat log')
  $('logPanel').inert=!on
  if(on)$('roomLog').scrollTop=$('roomLog').scrollHeight
}
$('logTab').onclick=e=>{openLog(!$('chatLog').classList.contains('open'));e.currentTarget.blur()}
let menuFor=null
function closeMenu(){
  menuFor=null
  $('chatMenu').hidden=true
  for(const id of ['phrases','faces'])$(id).setAttribute('aria-expanded',false)
}
function openMenu(id){
  if(menuFor===id)return closeMenu()
  closeMenu()
  menuFor=id
  const menu=$('chatMenu')
  menu.className=id+'Menu'
  menu.replaceChildren()
  for(const text of id==='faces'?faceList:phraseList){
    const b=document.createElement('button')
    b.append(faceArt(text)||text)
    b.onclick=()=>{sendChat(text);closeMenu()}
    menu.append(b)
  }
  menu.hidden=false
  $(id).setAttribute('aria-expanded',true)
  menu.style.left=Math.max(6,Math.min($(id).getBoundingClientRect().left,innerWidth-menu.offsetWidth-6))+'px'
}
for(const id of ['phrases','faces'])$(id).onclick=e=>{openMenu(id);e.currentTarget.blur()}
addEventListener('pointerdown',e=>{if(menuFor&&!e.target.closest?.('#chatMenu,#phrases,#faces'))closeMenu()})
$('danceMenu').onclick=e=>{e.currentTarget.blur();closeMenu();$('danceButton').onclick()}
$('chatSettings').onclick=e=>{e.currentTarget.blur();closeMenu();pause()}
function sendChat(text){
  if(!session||session.pending)return false
  session.pending=text
  syncRoom()
  return true
}
for(const id of ['chatBar','chatLog','chatMenu'])$(id).addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.key==='Escape'){closeMenu();document.activeElement.blur()}
})
$('chatInput').onfocus=()=>{release();closeMenu()}
$('chatForm').onsubmit=e=>{
  e.preventDefault()
  const input=$('chatInput'),text=input.value.trim()
  if(text&&!sendChat(text))return
  input.value=''
  input.blur()
  $('sendChat').blur()
}
addEventListener('keydown',e=>{
  if(e.key!=='Enter'||!session||mode!=='play'||e.target.matches?.('input,select,button'))return
  e.preventDefault()
  $('chatInput').focus()
})
$('copyCode').onclick=e=>{
  e.currentTarget.blur()
  navigator.clipboard?.writeText(session.code).then(()=>notice('Code '+session.code+' copied'),()=>notice('Your code is '+session.code))
}

// Other players
function guestSpot(g){
  const f=Math.min(1,(time-g.at)/.2)
  return {x:g.fromX+(g.x-g.fromX)*f,y:g.fromY+(g.y-g.fromY)*f}
}
function visibleGuests(){
  return guests.filter(g=>g.outside).map(g=>({...g,...guestSpot(g),guest:g}))
}
function drawGuest(g){
  if(g.dance)dancer(ctx,g.style,g.look,g.dance,time-g.danceAt,g.face,g.phones)
  else{
    ctx.save()
    hero(ctx,g.style,g.walkUntil>time?Math.round(Math.sin(time*16)*2):0,g.face,g.look)
    if(g.phones)headphones(ctx,0,0,true)
    ctx.restore()
  }
  nameTag(g.name,0,9)
}

// Speech bubbles are page elements so the words stay crisp, pinned to whoever is talking.
const spots=new Map()
function standHere(o){
  const at=ctx.getTransform(),me=o===player
  spots.set(me?'me':o.id,{x:at.e,y:at.f,scale:at.a,seen:time})
  if(!me)return
  // A ring marks which character is you.
  ctx.lineWidth=1.5
  ctx.strokeStyle='#59c3ff'
  ctx.beginPath()
  ctx.ellipse(0,0,16,6,0,0,Math.PI*2)
  ctx.stroke()
  if(!state.house)nameTag(state.name,0,9)
}
function clearBubbles(){
  for(const {art} of bubbles.values())art.remove()
  bubbles.clear()
  spots.clear()
}
function say(id,text){
  bubbles.get(id)?.art.remove()
  const art=document.createElement('p'),face=faceArt(text)
  art.append(face||text)
  if(face)art.className='big'
  $('bubbles').append(art)
  bubbles.set(id,{art,until:time+Math.min(9,4+text.length/18)})
}
function placeBubbles(){
  if(!bubbles.size)return
  const px=innerWidth/W,placed=[]
  for(const [id,b] of bubbles){
    if(b.until<time){b.art.remove();bubbles.delete(id);continue}
    const at=spots.get(id)
    const shown=mode==='play'&&at&&time-at.seen<.2
    b.art.style.visibility=shown?'visible':'hidden'
    if(shown)placed.push({b,x:at.x*px,y:(at.y-44*at.scale)*px,w:b.art.offsetWidth,h:b.art.offsetHeight})
  }
  // Neighbours' bubbles stack instead of covering each other, lowest first.
  placed.sort((p,q)=>q.y-p.y)
  placed.forEach((p,i)=>{
    p.left=Math.max(8,Math.min(innerWidth-p.w-8,p.x-p.w/2))
    p.top=p.y-p.h-12
    for(const q of placed.slice(0,i).sort((a,b)=>b.top-a.top))
      if(p.left<q.left+q.w+4&&q.left<p.left+p.w+4&&p.top<q.top+q.h+14&&q.top<p.top+p.h+14)p.top=q.top-p.h-14
    const {art,until}=p.b
    art.style.transform='translate('+Math.round(p.left)+'px,'+Math.round(p.top)+'px)'
    art.style.setProperty('--tail',Math.round(Math.max(20,Math.min(p.w-20,p.x-p.left)))+'px')
    art.style.opacity=Math.min(1,(until-time)*3)
  })
}
