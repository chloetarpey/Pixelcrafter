// World distances are in game pixels. North road: 74 pixels/sec for 600 seconds.
const northCoast=-44400,southCoast=31200,chunkSize=512
const lakes=[[540,-250,148,104],[-860,390,205,175],[10860,-19400,4120,5700],
  [-12600,-7890,2720,2300],[6900,12030,1780,3340],[-8800,17200,1850,1250]]
const terrainChunks=new Map()
let regionKey=''
function coast(y){
  const t=(y-northCoast)/(southCoast-northCoast)
  if(t<0||t>1)return [1,-1]
  const width=29500*Math.sqrt(4*t*(1-t))
  const ripple=.025*Math.sin(y/933)+.014*Math.sin(y/341)+.006*Math.cos(y/128)
  const west=.9+.11*Math.sin(y/5250)+.08*Math.cos(y/2420)+ripple
  const east=.92+.15*Math.cos(y/6300)-.085*Math.cos(y/1920)-ripple
  const taper=1-.58*Math.max(0,(t-.74)/.26)
  return [-width*west*taper,width*east*taper]
}
// Signed distance along a scanline. Rendering, collision and the map share the same shore.
function terrainRow(y){
  const [left,right]=coast(y)
  const gaps=[]
  for(const [cx,cy,w,h] of lakes){
    const v=(y-cy)/h
    if(Math.abs(v)>=1)continue
    const half=w*Math.sqrt(1-v*v)*(1+.07*Math.sin(v*12)+.03*Math.cos(v*27))
    gaps.push([cx-half,cx+half])
  }
  return x=>{
    let d=Math.min(x-left,right-x,y-northCoast,southCoast-y)
    for(const [a,b] of gaps)d=Math.min(d,Math.max(a-x,x-b))
    return d
  }
}
function water(x,y){return terrainRow(y)(x)<0}
function grassAt(x,y){
  const climate=Math.sin(x/1700+y/3400)+Math.sin(y/1310)+.24*Math.sin(x/256-y/168)
  return climate>1.1?'#a4cf65':climate<-.85?'#70bf72':'#88cf64'
}
function trailX(y){
  return Math.round(Math.sin(y/1300)*116*Math.min(1,Math.max(0,(Math.abs(y)-450)/750)))
}
function makeChunk(col,row){
  const x=col*chunkSize,y=row*chunkSize
  let key=state.caveSeeds[0]^Math.imul(col,73856093)^Math.imul(row,19349663)
  function roll(n){
    key=(Math.imul(key,1664525)+1013904223)>>>0
    return Math.floor(key/4294967296*n)
  }
  const art=document.createElement('canvas')
  art.width=art.height=chunkSize
  const pen=art.getContext('2d')
  const items=[]
  for(let v=0;v<chunkSize;v+=4){
    const wy=y+v,depth=terrainRow(wy),road=trailX(wy)
    let last,start=0
    for(let u=0;u<=chunkSize;u+=4){
      const wx=x+u,d=depth(wx)
      const color=u===chunkSize?null:d< -14?null:d< -5?'#72e0dc':d<0?'#d2ffff':
        d<5?'#edb663':d<26?'#ffe29c':Math.abs(wx-road)<12||Math.abs(wy)<12?'#f4d18a':Math.hypot((wx+5200)/150,(wy-3585)/72)<1+.06*Math.sin(wx/9)?'#f0d08c':grassAt(wx,wy)
      if(last!==color){
        if(last){pen.fillStyle=last;pen.fillRect(start,v,u-start,4)}
        last=color
        start=u
      }
    }
    for(let j=0;j<26;j++){
      const u=roll(chunkSize),wx=x+u
      if(depth(wx)<8)continue
      pen.fillStyle=roll(2)?'#ffffff28':'#35572121'
      pen.fillRect(u,v+roll(4),2+roll(5),2)
      if(!roll(38)&&depth(wx)>28&&Math.abs(wx-road)>20&&Math.abs(wy)>20){
        pen.fillStyle='#449558'
        pen.fillRect(u,v,2,5)
        pen.fillStyle=roll(2)?cream:'#ff9992'
        pen.fillRect(u-1,v,4,2)
        pen.fillStyle=gold
        pen.fillRect(u,v-1,2,2)
      }
    }
  }
  const density=grassAt(x,y)==='#70bf72'?29:16
  for(let i=0;i<density;i++){
    const u=x+28+roll(456),v=y+28+roll(456)
    if(Math.abs(u)<450&&Math.abs(v)<390)continue
    if(Math.abs(u+5200)<170&&v>3440&&v<3700)continue // the pyramid's clearing
    if(Math.abs(u-trailX(v))<40||Math.abs(u)<20||Math.abs(v)<35||terrainRow(v)(u)<36)continue
    if(items.some(o=>Math.hypot(o.x-u,o.y-v)<50))continue
    const tree=i%4!==0
    items.push({x:u,y:v,id:u+','+v,kind:tree?'tree':'coin',w:tree?7:0,h:tree?5:0})
  }
  return {x,y,art,items}
}
function streamWorld(){
  const a=Math.floor((player.x-W/2-160)/chunkSize),b=Math.floor((player.x+W/2+160)/chunkSize)
  const c=Math.floor((player.y-H/2-160)/chunkSize),d=Math.floor((player.y+H/2+160)/chunkSize)
  const key=[a,b,c,d].join()
  if(regionKey===key)return
  regionKey=key
  for(const [id,o] of terrainChunks){
    if(o.x<a*chunkSize||o.x>b*chunkSize||o.y<c*chunkSize||o.y>d*chunkSize)terrainChunks.delete(id)
  }
  objects.length=trees.length=coins.length=0
  objects.push(...baseObjects)
  for(let col=a;col<=b;col++)for(let row=c;row<=d;row++){
    const id=col+','+row
    if(!terrainChunks.has(id))terrainChunks.set(id,makeChunk(col,row))
    objects.push(...terrainChunks.get(id).items)
  }
  for(const o of objects){
    if(o.kind==='tree')trees.push(o)
    if(o.kind==='coin')coins.push(o)
  }
  for(const id in state.ready)if(state.ready[id]<=Date.now())delete state.ready[id]
}
function drawMainland(){
  for(const {art,x,y} of terrainChunks.values())ctx.drawImage(art,x,y)
  ctx.drawImage(land,-480,-400)
}
