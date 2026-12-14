// The pyramid: found far southwest of town, built layer by layer, it calls the one who made this world.
const site={kind:'pyramid',id:'pyramid',x:-5200,y:3600,w:0,h:0,wide:190}
baseObjects.push(site)
// What each layer takes, from the base up. The last one is the capstone.
const layers=[[['Stone',30]],[['Stone',25],['Copper',10]],[['Stone',20],['Iron',10]],[['Stone',15],['Gold',10]],[['Diamond',3],['Titanium',1]]]
const amethystId=goods.indexOf('Amethyst')
Object.assign(glyphs,{'>':[16,8,4,2,4,8,16],'-':[0,0,0,14],':':[0,4,0,0,0,4],'_':[0,0,0,0,0,0,31]})
function restorePyramid(data){
  const p=data?.pyramid||{}
  state.pyramid={found:!!p.found,layer:Math.min(layers.length,Math.max(0,p.layer|0)),paid:{...p.paid},met:!!p.met}
  gift=false
  shapeSite()
}
function shapeSite(){
  site.w=state.pyramid.layer?90:0
  site.h=state.pyramid.layer?30:0
}
const nearSite=()=>!state.house&&!underground()&&Math.abs(player.x-site.x)<120&&player.y-site.y>-60&&player.y-site.y<60
function findSite(){
  if(state.pyramid.found||!nearSite())return
  state.pyramid.found=true
  sound('portal')
  notice('A strange outline glows on the ground. Something is meant to be built here.')
  save()
}

// Drawing
function brickRow(half,y,h,i){
  rect(-half-1,y-1,half*2+2,h+2,'#4a2f2a')
  rect(-half,y,half*2,h,'#e0ad5c')
  rect(-half,y,half*2,3,'#f9dc9a')
  rect(half*.35,y+3,half-Math.round(half*.35),h-3,'#c88d45')
  for(let row=0;row<2;row++)for(let x=-half+(row+i&1?6:14);x<half-2;x+=16)rect(x,y+3+row*8,1,7,'#a86f35')
  rect(-half,y+10,half*2,1,'#b57b3b')
}
function pyramidArt(layer,part=0,power=0){
  for(let i=0;i<Math.min(layer,4);i++)brickRow(90-18*i,-18*(i+1),18,i)
  if(part>0&&layer<4){
    const half=90-18*layer,y=-18*(layer+1)
    ctx.save()
    ctx.beginPath()
    ctx.rect(-half-1,y-1,Math.max(8,Math.round((half*2+2)*part/8)*8),20)
    ctx.clip()
    brickRow(half,y,18,layer)
    ctx.restore()
  }
  if(layer>=1&&power){
    // A doorway nobody can open
    rect(-9,-15,18,15,'#4a2f2a')
    rect(-7,-13,14,13,'#1a1030')
    rect(-3,-9+Math.round(Math.sin(time*2)),6,6,'#a765ff')
    rect(-1,-7+Math.round(Math.sin(time*2)),2,2,'#f0dcff')
  }
  if(layer>=5){
    for(let j=0;j<20;j++){
      const half=Math.round(17-j*.85)
      rect(-half-1,-73-j,half*2+2,2,'#4a2f2a')
    }
    for(let j=0;j<19;j++){
      const half=Math.max(1,Math.round(16-j*.85))
      rect(-half,-73-j,half*2,1,j%5===4?'#e09a28':'#ffd34d')
      rect(Math.round(half*.3),-73-j,half-Math.round(half*.3),1,'#dd952b')
    }
    rect(-3,-83,6,5,'#8e44e8')
    rect(-2,-82,3,2,'#f0dcff')
  }
}
function beam(height,power=1){
  const pulse=Math.sin(time*5)
  ctx.save()
  for(const [half,alpha] of [[13,.16],[8,.25],[4,.5],[1,1]]){
    ctx.globalAlpha=alpha*power
    const w=Math.max(1,Math.round(half+pulse*half*.2))
    rect(-w,-92-height,w*2,height,half===1?'#ffffff':'#b57bff')
  }
  ctx.globalAlpha=power
  for(let i=0;i<9;i++){
    const y=((time*70+i*41)%Math.max(1,height))
    rect(Math.round(Math.sin(time*3+i*2)*11),-92-y,2,2,'#f0dcff')
  }
  ctx.restore()
}
function dots(x1,y1,x2,y2,color){
  const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/7)
  for(let i=0;i<=n;i++)if((i+Math.floor(time*4))%4)rect(x1+(x2-x1)*i/n-1,y1+(y2-y1)*i/n-1,3,2,color)
}
function drawPyramid(){
  const {layer,paid,met}=state.pyramid
  if(layer<5){
    const glow=.75+.25*Math.sin(time*2)
    ctx.save()
    ctx.globalAlpha=glow*.16
    for(let j=0;j<94;j++){
      const half=Math.round(91-j*.97)
      rect(-half,1-j,half*2,1,'#9a4bea')
    }
    ctx.globalAlpha=glow
    dots(-91,2,91,2,'#7a35d6')
    dots(-91,2,0,-92,'#9a4bea')
    dots(91,2,0,-92,'#9a4bea')
    ctx.globalAlpha=glow*.5
    for(let i=layer+1;i<5;i++)dots(-90+18*i,-18*i,90-18*i,-18*i,'#9a4bea')
    ctx.restore()
    if(!layer)for(const [i,c] of [...'WORLD'].entries())
      letters(c,(_,u,v)=>rect(-46+i*22+u,-13+v,1,1,Math.sin(time*2-i)>0?'#5a1fa8':'#b98af0'))
  }
  const need=layers[layer]
  const part=need?need.reduce((sum,[name])=>sum+(paid[name]||0),0)/need.reduce((sum,[,n])=>sum+n,0):0
  pyramidArt(layer,part,layer>=5)
  if(layer>=5)beam(H,met?.35:.8)
  if(mode==='play'&&nearSite()){
    ctx.save()
    ctx.translate(player.x-site.x,player.y-site.y-58)
    sign(layer<5?'F: Build':'F: Pyramid',0)
    ctx.restore()
  }
}
function crystal(pen,x,y,size=1){
  const part=(dx,dy,w,h,c)=>{pen.fillStyle=c;pen.fillRect(x+dx*size,y+dy*size,w*size,h*size)}
  for(const [dx,top,w,h] of [[-9,-4,6,12],[3,-7,6,15],[-4,-13,8,21]]){
    part(dx-1,top,w+2,h+1,'#2a1048')
    part(dx+1,top-3,w-2,4,'#2a1048')
    part(dx,top,w,h,'#9a4bea')
    part(dx+2,top-2,w-4,3,'#c48bff')
    part(dx,top,Math.ceil(w/3),h-1,'#cf9bff')
    part(dx+w-2,top+1,2,h-1,'#6626b0')
    part(dx+1,top+2,1,4,'#fbeaff')
  }
}

// Building
function pyramidPanel(){
  const p=state.pyramid,need=layers[p.layer]
  panel(need?'Pyramid · layer '+(p.layer+1)+' of '+layers.length:'Pyramid')
  if(!need){
    line('p',p.met?'The beam still hums. Somewhere far away, a tiny keyboard clicks.':'The pyramid is finished. It is humming.')
    if(p.met&&!state.hasPortalGun&&amount(amethystId)<1)line('p','You lost your amethyst. Make contact again and you will be given another.')
    choice(p.met?'Watch it again':'Make contact',()=>{lifeBox.close();startStory()})
    return
  }
  line('p',p.layer===4?'Only the capstone is missing.':p.layer?'The stones are warm. Keep going.':'A huge outline, older than the town. It wants a pyramid.')
  let useful=false
  for(const [name,count] of need){
    const id=goods.indexOf(name),paid=p.paid[name]||0,have=amount(id)
    if(have&&paid<count)useful=true
    const row=line('div')
    row.className='need'
    const art=line('canvas','',row)
    art.width=art.height=36
    drawStack(art.getContext('2d'),id,null)
    line('span',name,row)
    line('b',paid+' / '+count,row)
    line('small',paid>=count?'Done':'You have '+have,row)
  }
  choice('Add materials',()=>{
    for(const [name,count] of need){
      const id=goods.indexOf(name),n=Math.min(amount(id),count-(p.paid[name]||0))
      p.paid[name]=(p.paid[name]||0)+n
      give(id,-n)
    }
    const done=need.every(([name,count])=>p.paid[name]>=count)
    if(done){
      p.layer++
      p.paid={}
      shapeSite()
      // Nobody gets walled in by their own pyramid.
      if(!walkable(player.x,player.y))Object.assign(player,{x:site.x,y:site.y+16})
    }
    sound(done?'timber':'hit')
    update()
    if(p.layer>=layers.length){lifeBox.close();startStory()}
    else pyramidPanel()
  }).disabled=!useful
  if(!useful)line('p','Mine in the caves for what is missing. You can add a little at a time.')
}

// The story: who made this world, and you
let storyStart=0,storyScene=-1,keysTyped=0,gift=false
const plain=text=>Array.from(text.normalize('NFD').toUpperCase()).filter(c=>glyphs[c]).join('')
const playerName=()=>plain(state.name||'').trim().replace(/ +/g,' ')||'PLAYER'
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
function storyText(text,y,color=cream,x=Math.round(W/2-text.length*3)){
  letters(text,(i,u,v)=>rect(x+i*6+u,y+v+1,1,1,'#000000'))
  letters(text,(i,u,v)=>rect(x+i*6+u,y+v,1,1,color))
}
function caption(text,t,from=.6){
  const shown=text.slice(0,Math.max(0,Math.floor((t-from)*22)))
  if(!shown)return
  rect(0,H-26,W,21,'#07050fdd')
  storyText(shown,H-19,cream,Math.round(W/2-text.length*3))
}
function starfield(shift=0,streak=1){
  rect(0,0,W,H,'#0b0820')
  for(let i=0;i<110;i++){
    const deep=1+i%3,x=(i*i*31.7+i*97.3)%W,y=((i*i*17.3+i*61.7+shift*deep/3)%H+H)%H
    rect(x,y,1,Math.max(1,Math.round(streak*deep/2)),Math.sin(time*2+i)>-.6?['#6d62a8','#b7aee8','#ffffff'][i%3]:'#3a3268')
  }
}
function blob(rows,color,outline='#10241c'){
  for(const [y,half,h] of rows)rect(-half-1,y-1,half*2+2,h+2,outline)
  for(const [y,half,h] of rows)rect(-half,y,half*2,h,color)
}
// view: 'side' looks right at a screen, 'front' looks at you, 'back' shows the back of the head
function alien(view,typing=false){
  const bob=Math.round(Math.sin(time*(typing?9:2.4))*.8)
  blob([[-3,6,3],[0,9,15],[14,10,5]],'#6b57cf')
  rect(-9,0,4,15,'#8c79ea')
  if(view!=='back'){rect(-2,4,5,5,'#ffcb32');rect(-1,5,2,2,'#fff6c4')}
  ctx.save()
  ctx.translate(0,bob)
  for(const side of [-1,1]){
    const sway=Math.round(Math.sin(time*3+side)*1)
    rect(side*7-1,-35,3,11,'#10241c')
    rect(side*7,-34,1,10,'#56b86e')
    rect(side*8-3+sway,-39,6,6,'#10241c')
    rect(side*8-2+sway,-38,4,4,Math.sin(time*4)>0?'#ffe27a':'#ff9fe0')
  }
  blob([[-27,7,2],[-25,11,2],[-23,13,3],[-20,14,7],[-13,13,4],[-9,10,3],[-6,7,2],[-4,4,2]],'#7fe08c')
  rect(-9,-24,6,2,'#d2ffd0')
  rect(-12,-21,2,5,'#b0f7b4')
  rect(-9,-8,18,2,'#5cbf74')
  if(view==='back')rect(-6,-12,12,2,'#5cbf74')
  else{
    const shift=view==='side'?4:0,blink=time%3.7<.13
    for(const side of [-1,1]){
      const x=side*6+shift
      if(blink){rect(x-3,-14,7,2,'#10241c');continue}
      rect(x-3,-18,7,7,'#0c0a1c')
      rect(x-2,-19,5,9,'#0c0a1c')
      rect(x-1,-18,2,3,'#ffffff')
      rect(x+2,-12,1,1,'#8fd6ff')
    }
    rect(shift-2,-7,5,1,'#10241c')
    rect(shift-3,-8,1,1,'#10241c')
    rect(shift+3,-8,1,1,'#10241c')
  }
  ctx.restore()
}
function arm(x,y,dx,dy){
  for(const [pad,color] of [[1,'#10241c'],[0,'#7fe08c']])for(let i=0;i<=6;i++)rect(x+dx*i/6-pad,y+dy*i/6-pad,4+pad*2,4+pad*2,color)
}
// Commands are typed a letter at a time; the answers pop up and then say OK.
function typeOut(lines,t,x,y,rows){
  const visible=[]
  let typed=0,left=t
  for(const [text,answer] of lines){
    const command=text[0]==='>',length=command?text.length/17+.55:answer?.62:1.1
    if(left<=0)break
    if(command){
      const n=Math.min(text.length,Math.floor(left*17))
      typed+=n
      visible.push([text.slice(0,n)+(left<length&&time%.5<.3?'_':''),'#b9ffc9'])
    }else visible.push([text+(answer?left>.4?' '+answer:' '+'...'.slice(0,1+Math.floor(left*9)%3):''),answer==='OOPS'?'#ff9a8a':'#58d982'])
    left-=length
  }
  if(typed!==keysTyped){
    if(typed>keysTyped)sound('key')
    keysTyped=typed
  }
  visible.slice(-rows).forEach(([text,color],i)=>letters(text,(j,u,v)=>rect(x+j*6+u,y+i*11+v,1,1,color)))
}
const typingTime=lines=>lines.reduce((sum,[text,answer])=>sum+(text[0]==='>'?text.length/17+.55:answer?.62:1.1),0)
function screenFrame(x,y,w,h){
  rect(x-9,y-9,w+18,h+20,'#1b1626')
  rect(x-7,y-7,w+14,h+16,'#d8cba6')
  rect(x-7,y-7,w+14,3,'#f5ecd0')
  rect(x-7,y+h+5,w+14,4,'#a8976f')
  rect(x-2,y-2,w+4,h+4,'#1b1626')
  rect(x,y,w,h,'#06150f')
  rect(x+w-6,y+h+3,4,2,time%1<.6?'#5dff8a':'#2c7a44')
}
function scanlines(x,y,w,h){
  for(let j=0;j<h;j+=3)rect(x,y+j,w,1,'#00000030')
  rect(x,y+Math.floor(time*30%h),w,2,'#ffffff10')
}
function terminal(lines,t,extra){
  starfield()
  const w=Math.min(W-30,300),h=Math.min(H-50,150),x=Math.round((W-w)/2),y=Math.round((H-h)/2)-4
  screenFrame(x,y,w,h)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x,y,w,h)
  ctx.clip()
  typeOut(lines,t,x+8,y+9,extra?Math.floor((h-12)/11):Math.floor((h-8)/11))
  extra?.(x,y,w,h)
  scanlines(x,y,w,h)
  ctx.restore()
}
const worldLines=[['> HELLO, AI'],['  HELLO! WHAT SHALL WE MAKE?'],['> CREATE WORLD EARTH'],['  OCEANS','OK'],['  MOUNTAINS','OK'],['  TREES','OK'],['  CATS AND DOGS','OK'],
  ['> CREATE GAME PIXELCRAFTER'],['  COINS','OK'],['  CAVES','OK'],['  SLIMES','OOPS'],['  SLIMES','OK'],['  MUSIC','OK'],['  YOUR WORLD IS READY!']]
const playerLines=()=>[['> CREATE PLAYER '+playerName()],['  BODY','OK'],['  HAIR','OK'],['  CLOTHES','OK'],['  HEART','OK'],['> WAKE UP, '+playerName()]]
function planet(cx,cy,r,grown){
  for(let y=-r;y<=r;y++){
    if((y+r)/(2*r)>grown)break
    const half=Math.floor(Math.sqrt(r*r-y*y))
    for(let x=-half;x<=half;x+=1){
      const u=Math.asin(x/(half+.5))*18+time*9,v=y*1.1
      const n=Math.sin(u/9)+Math.cos(v/7+u/15)+.6*Math.sin(u/4+v/5)
      rect(cx+x,cy+y,1,1,Math.abs(y)>r*.86?'#f4fbff':n>.75?x>half*.4?'#3f9450':'#63c266':x>half*.4?'#2767b5':'#3f93e0')
    }
  }
}
const scenes=[
  {length:()=>7,draw(t){
    const up=ease((t-2.4)/3.6)
    starfield(up*900,1+Math.sin(Math.PI*up)*16)
    // Their world comes into view as ours drops away.
    const far=Math.round(-60+ease((t-4.4)/2.2)*(H*.42+60))
    oval(W/2,far,27,24,'#2a1a55')
    oval(W/2-1,far-1,25,22,'#8a5fe0')
    oval(W/2-7,far-7,11,8,'#b995ff')
    oval(W/2+9,far+8,6,4,'#6a42bd')
    rect(W/2-42,far-1,84,3,'#ffd98a')
    rect(W/2-25,far-4,50,3,'#8a5fe0')
    ctx.save()
    ctx.translate(Math.round(W/2),Math.round(H*.78+up*H*1.5))
    rect(-W,-2,W*2,H,'#3b2c4e')
    rect(-W,-2,W*2,2,'#6b5580')
    beam(Math.max(1,ease((t-.5)/1.1)*H*3),1)
    pyramidArt(5,0,true)
    ctx.restore()
    caption(t<4?'THE PYRAMID CALLS OUT.':'FAR AWAY, SOMEONE HEARS IT.',t<4?t:t-4,t<4?.6:.1)
  }},
  {length:()=>6.5,draw(t){
    const cx=Math.round(W/2),cy=Math.round(H/2)+8
    rect(0,0,W,H,'#2b2352')
    for(let x=cx%44;x<W;x+=44)rect(x,0,2,H,'#231b45')
    rect(0,cy+52,W,H,'#191333')
    rect(0,cy+52,W,2,'#4d4088')
    // window
    rect(cx-99,cy-82,70,44,'#120d28')
    rect(cx-97,cy-80,66,40,'#4d4088')
    rect(cx-94,cy-77,60,34,'#0b0820')
    for(let i=0;i<16;i++)rect(cx-93+(i*37+time*3)%58,cy-76+i*23%32,1,1,i%3?'#b7aee8':'#ffffff')
    for(let i=0;i<9;i++)rect(cx+20+i*9,cy-76,5,4,Math.sin(time*3+i*i)>0?['#ff7f9c','#ffe27a','#6fe8c0'][i%3]:'#3b3170')
    // desk and screen
    rect(cx-12,cy+20,112,6,'#120d28')
    rect(cx-11,cy+21,110,4,'#8d79d8')
    for(const x of [-6,90])rect(cx+x,cy+25,5,28,'#5d4da0')
    screenFrame(cx+30,cy-38,54,40)
    rect(cx+49,cy+12,16,8,'#a8976f')
    for(let i=0;i<7;i++){
      const n=3+(i*5+Math.floor(time*3))%7
      rect(cx+34,cy-34+i*5,n*4,2,i%3?'#58d982':'#b9ffc9')
    }
    rect(cx-4,cy+16,24,4,'#120d28')
    rect(cx-3,cy+16,22,2,'#d8cba6')
    // chair, then the one who made everything
    rect(cx-48,cy+8,5,34,'#120d28')
    rect(cx-47,cy+36,32,5,'#5d4da0')
    rect(cx-33,cy+41,4,12,'#5d4da0')
    ctx.save()
    ctx.translate(cx-30,cy+17)
    alien('side',true)
    const tap=Math.floor(time*11)%2
    arm(4,3,21,-5+tap*2)
    arm(0,5,21,-3-tap*2)
    ctx.restore()
    if(Math.floor(time*7)!==this.tap){this.tap=Math.floor(time*7);sound('key')}
    caption(t<3.4?'A LITTLE ALIEN WITH':'A VERY BIG IDEA.',t<3.4?t:t-3.4,.2)
  }},
  {length:()=>typingTime(worldLines)+.6,draw(t){terminal(worldLines,t)}},
  {length:()=>9.5,draw(t){
    starfield()
    const w=Math.min(W-40,230),h=Math.min(H-92,128),x=Math.round((W-w)/2),y=Math.max(14,Math.round(H/2)-h-20)
    screenFrame(x,y,w,h)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x,y,w,h)
    ctx.clip()
    planet(Math.round(W/2),y+Math.round(h/2),Math.round(h*.4),t/2.2)
    if(t>3.6){
      // The planet breaks into squares and the game is underneath.
      const open=ease((t-3.6)/1.3)
      ctx.beginPath()
      for(let j=0;j<h;j+=8)for(let i=0;i<w;i+=8)if((i*7+j*13)%97/97<open)ctx.rect(x+i,y+j,8,8)
      ctx.clip()
      rect(x,y,w,h,'#88cf64')
      ctx.save()
      ctx.translate(Math.round(W/2-30+(t-3.6)*7),y+Math.round(h/2)+16)
      ctx.drawImage(land,-480,-400)
      baseObjects.filter(o=>Math.abs(o.x)<260&&Math.abs(o.y)<170).sort((a,b)=>a.y-b.y).forEach(draw)
      ctx.restore()
      if(t>5.6){
        rect(x,y+h/2-11,w,21,'#34293ee0')
        storyText('PIXELCRAFTER',Math.round(y+h/2-4),gold)
      }
    }
    scanlines(x,y,w,h)
    ctx.restore()
    rect(0,y+h+28,W,H,'#191333')
    rect(0,y+h+28,W,3,'#8d79d8')
    const hop=t>5.6?Math.round(Math.abs(Math.sin(time*7))*5):0
    ctx.save()
    ctx.translate(Math.round(W/2),Math.min(H-18,y+h+86)-hop)
    if(t>5.6)for(const side of [-1,1])arm(side*9-2,2,side*9,-19)
    alien('back')
    ctx.restore()
    if(t<3.6)caption('EARTH...',t)
    else if(t>4.4)caption('AND THE GAME YOU ARE PLAYING.',t-4.4,.1)
  }},
  {length:()=>typingTime(playerLines())+1.6,draw(t){
    const lines=playerLines(),first=lines[0][0].length/17+.55
    terminal(lines,t,(x,y,w,h)=>{
      const made=Math.min(1,Math.max(0,(t-first)/2.48)),px=x+w-42,py=y+h-12
      rect(px-30,py+1,60,2,'#2c7a44')
      for(let i=0;i<5;i++)rect(px-30,py-22*i,1,10,'#1d5a33')
      ctx.save()
      ctx.beginPath()
      ctx.rect(px-34,py-92*made,68,95)
      ctx.clip()
      ctx.translate(px,py)
      ctx.scale(2,2)
      hero(ctx,state.style,0,-1,state.look)
      if(made>=1)for(const ex of [-2,6]){rect(ex,-23,2,4,'#ffc685');rect(ex,-21,3,1,'#191426')}
      ctx.restore()
      if(made>0&&made<1){
        rect(px-34,py-92*made,68,1,'#d9ffe2')
        for(let i=0;i<8;i++)rect(px-30+(i*29+Math.floor(time*30)*11)%60,py-92*made-(i*7)%9,2,2,'#58d982')
      }
    })
  }},
  {length:()=>7.5,draw(t){
    starfield(time*6)
    const cx=Math.round(W/2),give=ease((t-1)/1.2),fly=ease((t-5.4)/1.7)
    ctx.save()
    ctx.translate(cx,Math.round(H*.56))
    ctx.scale(2,2)
    for(const side of [-1,1])arm(side*10-2,5,side*(5-6*give),6)
    alien('front')
    for(const side of [-1,1])if(give>.3)arm(side*9-2,5,-side*2*give,6)
    ctx.restore()
    ctx.save()
    ctx.translate(cx,Math.round(H*.56+25-fly*20))
    const size=give*(1.3+fly*13)
    if(size>.05){
      ctx.globalAlpha=.35
      oval(0,-2,Math.round(17*size),Math.round(15*size),'#b57bff')
      ctx.globalAlpha=1
      crystal(ctx,0,0,size)
    }
    ctx.restore()
    if(fly<.2){
      const text=t<3.2?'HELLO, '+playerName()+'.':'THIS OPENS DOORS. USE IT WELL.'
      caption(text,t<3.2?t:t-3.2,t<3.2?.5:.1)
    }
    rect(0,0,W,H,'rgba(255,255,255,'+ease((t-6.5)/.8)+')')
  }}
]
function startStory(){
  if(riding)toggleBike()
  Object.assign(player,{x:site.x,y:site.y+26,face:1})
  height=verticalSpeed=0
  zoom=1
  resize()
  storyStart=time
  storyScene=-1
  keysTyped=0
  save()
  show('story')
}
function drawStory(){
  let t=time-storyStart,i=0
  while(i<scenes.length&&t>=scenes[i].length())t-=scenes[i++].length()
  if(i>=scenes.length)return endStory()
  if(i!==storyScene){
    storyScene=i
    keysTyped=0
    if(i===0||i===5)sound('portal')
  }
  const length=scenes[i].length()
  ctx.save()
  scenes[i].draw(t)
  ctx.restore()
  const dark=Math.max(1-t/.45,i===scenes.length-1?0:1-(length-t)/.35)
  if(dark>0)rect(0,0,W,H,'rgba(0,0,0,'+Math.min(1,dark)+')')
}
function endStory(){
  const p=state.pyramid
  if(!state.hasPortalGun&&amount(amethystId)<1){
    give(amethystId,1)
    gift=true
  }
  p.met=true
  update()
  wakeUp()
}
function pyramidFrame(){
  if(mode!=='play')return
  findSite()
  if(!gift)return
  gift=false
  sound('pickup')
  notice('You woke up holding an Amethyst. It fits the middle of the portal gun recipe.')
}
$('skipStory').onclick=e=>{e.currentTarget.blur();if(mode==='story')endStory()}
addEventListener('keydown',e=>{
  if(mode!=='story')return
  e.stopImmediatePropagation()
  if(e.key==='Escape'){e.preventDefault();endStory()}
},true)
