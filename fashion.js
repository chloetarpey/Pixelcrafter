// Hairstyles, skirts and dresses for the girl, and everything the clothing shop sells.
// Every shape is a stack of rows measured from the feet: [top, half width, height].
const cloth={
  short:[[-10,7,2],[-8,9,2]],
  midi:[[-10,7,2],[-8,9,2],[-6,10,3]],
  long:[[-10,7,2],[-8,8,3],[-5,9,3]],
  puff:[[-10,8,2],[-8,12,2],[-6,13,1]],
  fishtail:[[-10,7,3],[-7,6,3],[-4,10,2]],
  ball:[[-10,8,2],[-8,11,2],[-6,13,2],[-4,14,3]]
}
// a main color, b hem, c trim; dots, plaid, scales, flow (moving colors) and sparkle are patterns.
const skirts={
  denim:{cut:'short',a:'#4a6fb0',b:'#86a9dd',c:'#e8b64c'},
  pleated:{cut:'short',a:'#26305c',b:'#ffffff',c:'#26305c',pleats:'#4b5a99'},
  plaid:{cut:'short',a:'#b8323f',b:'#8c2231',c:'#2a2638',plaid:'#f2cf7a'},
  boho:{cut:'long',a:'#c9703f',b:'#f0c070',c:'#6b3527',dots:'#f7dfa4'},
  tutu:{cut:'puff',a:'#ff9cc6',b:'#ffd9ea',c:'#f0609b',dots:'#fff4fa'},
  leopard:{cut:'short',a:'#dca04e',b:'#b97a32',c:'#2a2638',dots:'#4b2c1d'},
  sequin:{cut:'short',a:'#b04ee0',b:'#e4a8ff',c:'#7a2fb8',sparkle:['#ffffff','#ffd0ff']},
  gold:{cut:'midi',a:'#f2b431',b:'#fff0a8',c:'#b87a1c',sparkle:['#ffffff','#fff6c4']},
  starlight:{cut:'puff',a:'#242064',b:'#8f8bff',c:'#ffe27a',sparkle:['#ffffff','#ffe27a','#9fe8ff']}
}
const dresses={
  sun:{cut:'midi',a:'#ffcf4f',b:'#fff0b0',c:'#ff8a5c',dots:'#fffbe2'},
  berry:{cut:'short',a:'#ee4a5e',b:'#ff9aa5',c:'#3f9a52',dots:'#ffe9a8'},
  black:{cut:'short',a:'#2c2840',b:'#5a5378',c:'#8d86b3'},
  party:{cut:'puff',a:'#ff5fa8',b:'#ffc0dc',c:'#ffe27a',sleeve:'#ff5fa8'},
  blossom:{cut:'long',a:'#ffc4d9',b:'#fff0f6',c:'#e8709b',dots:'#f07fa8',sleeve:'#ffe1ec'},
  mermaid:{cut:'fishtail',a:'#1fa99f',b:'#8ff0dc',c:'#f7a8d0',scales:'#5fd8c4',sparkle:['#ffffff','#c8fff4']},
  princess:{cut:'ball',a:'#7db2ff',b:'#e3f0ff',c:'#ffffff',sleeve:'#e3f0ff',sparkle:['#ffffff']},
  royal:{cut:'ball',a:'#7030b0',b:'#ffcb32',c:'#ffcb32',pleats:'#9a58d8',sleeve:'#7030b0',sparkle:['#ffe99a']},
  aurora:{cut:'ball',a:'#3fd6b0',b:'#ffffff',c:'#ffffff',flow:['#4be3a8','#3fc4e0','#5f8ff5','#9a6cf2','#e06ad0','#9a6cf2','#5f8ff5','#3fc4e0']},
  galaxy:{cut:'ball',a:'#2a1a66',b:'#a66bff',c:'#ffe27a',flow:['#2a1a66','#33207a','#4a2a94','#33207a'],sparkle:['#ffffff','#ffe27a','#9fe8ff','#ff9fe0'],glow:true},
  diamond:{cut:'ball',a:'#cdeeff',b:'#ffffff',c:'#8fd0f5',pleats:'#f2fbff',sleeve:'#eaf8ff',sparkle:['#ffffff','#8fe0ff','#ffffff'],glow:true}
}
const clothes={
  dress:['Dresses',[['Sundress','sun',250],['Strawberry dress','berry',900],['Little black dress','black',5e3],['Party dress','party',25e3],['Blossom dress','blossom',15e4],['Mermaid gown','mermaid',1e6],['Princess gown','princess',1e7],['Royal gown','royal',1e8],['Aurora gown','aurora',1e9],['Galaxy gown','galaxy',1e10],['Diamond gown','diamond',1e11]]],
  skirt:['Skirts',[['Denim skirt','denim',80],['Pleated skirt','pleated',150],['Plaid skirt','plaid',400],['Boho skirt','boho',2e3],['Tutu','tutu',1e4],['Leopard skirt','leopard',5e4],['Sequin skirt','sequin',5e5],['Gold skirt','gold',5e6],['Starlight skirt','starlight',25e7]]],
  cut:['Hairstyles',[['Bob','bob',0],['Long hair','long',0],['Ponytail','ponytail',300],['Space buns','buns',1e3],['Braids','braids',5e3],['Curls','curls',25e3],['Princess waves','waves',1e6],['Moonbeam hair','moon',5e8]]],
  hair:['Hair color',[['Blonde','#e8b64c',0],['Platinum','#ece3cf',0],['Ginger','#c9552b',0],['Cherry','#b3243f',0],['Black','#2b2430',0],['Pink','#f0709f',0],['Mint','#5fcfaa',0],['Ocean','#3f8fd0',0],['Violet','#8a5bd6',0]]],
  top:['Shirts',[['Sunset tee','#eb6646',50],['Mint pullover','#28b897',90],['Lilac shirt','#ac78ec',120],['Midnight top','#282543',150],['Honey sweater','#ffc142',200]]],
  pants:['Pants',[['Blue jeans','#3f63a8',60],['Khakis','#c9a56b',60],['Forest cargos','#3f7a52',90],['Berry pants','#b23a63',120]]],
  hat:['Hats',[['Beanie','beanie',120],['Straw hat','straw',180],['Flower crown','flowers',250],['Gold crown','crown',5000],['Diamond tiara','tiara',1e6],['Halo','halo',1e8],['Star crown','stars',1e10]]]
}
const racksFor=style=>Object.keys(clothes).filter(slot=>style==='girl'||!['dress','skirt','cut'].includes(slot))
// Putting one thing on takes off whatever would hide it or clash with it.
function dressed(look,slot,value){
  const next={...look,[slot]:value}
  if(['top','skirt','pants'].includes(slot))next.dress=null
  if(slot==='skirt')next.pants=null
  if(slot==='pants')next.skirt=null
  return next
}
const sameLook=(a,b)=>Object.keys(clothes).every(slot=>(a[slot]??null)===(b[slot]??null))
function sleeveColor(style,look){
  const dress=style==='girl'&&dresses[look?.dress]
  if(dress)return dress.sleeve||'#ffc685'
  return look?.top||(style==='other'?'#202025':style==='girl'?'#ffffff':'#3679c7')
}
// Small lights that blink on and off at fixed spots.
function twinkle(rect,points,colors){
  points.forEach(([x,y],i)=>{
    const t=(time*1.1+i*.381)%1
    if(t>.55)return
    const color=colors[i%colors.length]
    rect(x,y,1,1,color)
    if(t>.2&&t<.36){rect(x-1,y,3,1,color);rect(x,y-1,1,3,color)}
  })
}
function garment(rect,item,isDress){
  const ink='#000000',rows=cloth[item.cut]
  for(const [y,half,h] of rows)rect(-half-1,y-1,half*2+2,h+2,ink)
  if(isDress){
    rect(-7,-15,14,6,item.a)
    rect(-3,-16,6,2,'#ffc685')
    if(item.sleeve)for(const x of [-11,7])rect(x,-15,4,4,item.sleeve)
  }
  let line=0
  for(const [y,half,h] of rows)for(let j=0;j<h;j++,line++){
    rect(-half,y+j,half*2,1,item.flow?item.flow[(line+Math.floor(time*5))%item.flow.length]:item.a)
  }
  const [endY,endHalf,endH]=rows.at(-1),bottom=endY+endH
  const inside=(x,y)=>rows.some(([top,half,h])=>y>=top&&y<top+h&&x>=-half&&x<half)
  const dot=(x,y,color)=>{if(inside(x,y))rect(x,y,1,1,color)}
  for(let y=-9;y<bottom;y++){
    for(let x=-14;x<14;x++){
      if(item.pleats&&(x+14)%4===1)dot(x,y,item.pleats)
      if(item.plaid&&((x+14)%5===2||y===-8))dot(x,y,item.plaid)
      if(item.scales&&(x+14+(y&1)*2)%4===0)dot(x,y,item.scales)
      if(item.dots&&(y&1)&&(x+14+(y&2)*2)%6===1)dot(x,y,item.dots)
    }
    if(!item.pleats&&!item.plaid)for(const x of [-5,4])dot(x,y,'#00000026')
  }
  rect(-endHalf,bottom-1,endHalf*2,1,item.b)
  rect(-7,-11,14,1,item.c)
  if(item.sparkle)twinkle(rect,[[-5,-8],[4,-9],[0,-6],[-8,bottom-3],[7,bottom-3],[2,bottom-2],[-3,bottom-2],...(isDress?[[-4,-13],[4,-13]]:[])].filter(([x,y])=>y>-11&&y<-9||inside(x,y)||isDress&&y<-11),item.sparkle)
  if(item.glow)twinkle(rect,[[-17,-9],[16,-13],[-15,-20],[17,-4],[-18,-2],[14,-22]],item.sparkle)
}
// hair(x,y,w,h,color,coat) keeps its shading when dyed.
function hairBehind(cut,rect,hair,step){
  const ink='#000000',base='#85402e',light='#bd6840',shine='#ffffff3d'
  const sway=Math.round(step*.7)
  const stack=rows=>{
    for(const [x,y,w,h] of rows)rect(x-1,y-1,w+2,h+2,ink)
    for(const [x,y,w,h] of rows)hair(x,y,w,h,base)
  }
  if(cut==='bob'){
    stack([[-12,-31,24,13],[-13,-25,26,8]])
    for(const x of [-12,10])hair(x,-25,2,6,light,shine)
  }else if(cut==='long'){
    stack([[-12,-31,24,12],[-13,-24,26,10],[-13+sway,-15,26,9]])
    for(const x of [-12,10]){hair(x,-25,2,9,light,shine);hair(x+sway,-14,2,6,light,shine)}
  }else if(cut==='ponytail'){
    stack([[-15,-35,7,7],[-18-sway,-32,7,12],[-18-sway*2,-22,6,9],[-17-sway*2,-14,4,4]])
    hair(-17-sway,-30,2,9,light,shine)
    hair(-17-sway*2,-20,2,5,light,shine)
    rect(-12,-35,3,6,'#ff5f8f')
  }else if(cut==='buns'){
    for(const side of [-1,1]){
      const x=side*9
      stack([[x-4,-41,8,8],[x-5,-40,10,6]])
      hair(x-3,-40,3,2,light,shine)
      hair(x+1,-36,3,1,'#5f2b22','#00000026')
    }
    stack([[-11,-31,22,11]])
  }else if(cut==='braids'){
    stack([[-12,-31,24,10]])
    for(const side of [-1,1]){
      const x=side*13
      const beads=[0,1,2,3].map(i=>[x-3+Math.round(sway*i/3)+(i%2)*side,-25+i*5,6,5])
      stack(beads)
      for(const [bx,by] of beads)hair(bx+1,by+1,2,2,light,shine)
      const end=x-2+sway
      rect(end-1,-6,6,5,ink)
      rect(end,-6,4,2,'#ffcb32')
      hair(end,-4,4,2,base)
    }
  }else if(cut==='curls'){
    stack([[-11,-39,22,8],[-14,-36,28,9],[-16,-31,32,10],[-15,-23,30,7],[-13,-17,8,3],[5,-17,8,3]])
    for(const [x,y] of [[-9,-38],[2,-38],[-15,-29],[12,-29],[-13,-21],[10,-21],[-13,-34],[10,-34]])hair(x,y,3,2,light,shine)
  }else if(cut==='waves'||cut==='moon'){
    const moon=cut==='moon',rows=[[-12,-31,24,8]]
    for(let i=0;i<(moon?8:6);i++){
      const wave=Math.round(Math.sin(i*1.5+(moon?time*2.4:0))*1.4+sway*i/6)
      rows.push([-14+wave,-25+i*3,28,3])
    }
    stack(rows)
    rows.slice(1).forEach(([x,y],i)=>{
      hair(x+1,y,2,2,light,shine)
      hair(x+25,y+1,2,2,light,shine)
      if(moon)for(const tip of [x,x+27])rect(tip,y,1,3,i%2?'#bfe6ff':'#f4e9ff')
    })
    if(moon)twinkle(rect,[[-17,-26],[17,-20],[-18,-12],[18,-8],[-15,-5],[15,-29]],['#ffffff','#bfe6ff','#ffe9a8'])
  }
}
function hairFront(cut,rect,hair){
  const ink='#000000'
  if(cut==='curls'){
    for(const x of [-9,-4,1,6])hair(x,-28,4,3,'#85402e')
    for(const x of [-8,-3,2,7])hair(x,-29,2,1,'#d8844d','#ffffff3d')
  }else if(cut==='waves'){
    for(const [x,y,w,h] of [[-12,-37,5,7],[-5,-37,5,7],[-8,-36,4,5]])rect(x,y,w,h,ink)
    rect(-11,-36,3,5,'#ff7fb0')
    rect(-4,-36,3,5,'#ff7fb0')
    rect(-8,-35,4,3,'#d94a82')
  }else if(cut==='moon'){
    rect(0,-33,3,5,'#fff3b8')
    rect(1,-33,3,3,'#ffffff')
    rect(2,-32,2,2,'#f7d35c')
  }
}
// The back of the head, for riding a bike away from the camera.
function hairBack(cut,rect,color){
  if(cut==='ponytail')return rect(-3,-31,6,21,color)
  const length={bob:3,buns:0,braids:0,curls:4,long:12,waves:12,moon:12}[cut]??7
  if(length)rect(-9,-18,18,length,color)
}
function luxuryHat(rect,hat){
  const ink='#000000'
  if(hat==='tiara'){
    rect(-9,-35,18,4,ink)
    for(const [x,h] of [[-7,2],[-3,4],[1,6],[5,3]])rect(x-1,-35-h,4,h+1,ink)
    rect(-8,-34,16,2,'#dff4ff')
    for(const [x,h] of [[-7,2],[-3,4],[1,6],[5,3]])rect(x,-34-h,2,h,'#dff4ff')
    for(const [x,h] of [[-7,2],[-3,4],[1,6],[5,3]])rect(x,-34-h,2,2,'#6fd6ff')
    twinkle(rect,[[-6,-37],[2,-40],[6,-37]],['#ffffff'])
  }else if(hat==='halo'){
    const y=-45+Math.round(Math.sin(time*2.5))
    rect(-9,y,18,5,ink)
    rect(-8,y+1,16,3,'#ffdf6b')
    rect(-6,y+1,12,1,'#fffbd6')
    rect(-5,y+2,10,1,ink)
    twinkle(rect,[[-11,y+1],[10,y+3],[0,y-2]],['#fff6c4'])
  }else if(hat==='stars'){
    for(let i=0;i<6;i++){
      const a=time*1.6+i*Math.PI/3,x=Math.round(14*Math.cos(a)),y=-37+Math.round(3*Math.sin(a))
      if(Math.sin(a)<-.2&&Math.abs(x)<9)continue
      const color=['#ffe27a','#9fe8ff','#ff9fe0'][i%3]
      rect(x-2,y-1,5,3,ink);rect(x-1,y-2,3,5,ink)
      rect(x-1,y,3,1,color);rect(x,y-1,1,3,color)
    }
  }
}
