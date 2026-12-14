function pole(pen,x,y,cast=false){
  function block(dx,dy,w,h,c){
    pen.fillStyle=c
    pen.fillRect(x+dx,y+dy,w,h)
  }
  for(let i=0;i<12;i++){
    block(i*2,-i*2,4,4,'#281c2c')
    block(i*2,-i*2,3,2,i<4?'#bd6938':'#ffcb68')
  }
  block(3,-6,6,6,'#40425a')
  block(4,-5,4,4,'#a5e3ef')
  block(5,-4,2,2,'#315383')
  if(!cast){
    block(24,-21,1,16,cream)
    block(22,-7,5,6,'#ff5550')
    block(22,-5,5,2,cream)
  }
}
function rodIcon(pen){pole(pen,5,27)}
let category='All'
const sections=['All','Gear','Materials','Food']
function creativeTab(active){
  $('stock').hidden=active
  $('creative').hidden=!active
  $('trade').classList.toggle('catalog',active)
  $('creativeTab').setAttribute('aria-pressed',String(active))
  $('worldTab').setAttribute('aria-pressed',String(!active))
  if(active)paintCatalog()
}
$('creativeTab').onclick=()=>creativeTab(true)
$('worldTab').onclick=()=>creativeTab(false)
function paintCatalog(){
  const grid=$('catalogGrid'),tabs=$('categories')
  tabs.replaceChildren()
  grid.replaceChildren()
  $('itemName').textContent=''
  for(const label of sections){
    const tab=document.createElement('button')
    pixelText(tab,label)
    tab.setAttribute('aria-pressed',String(category===label))
    tab.onclick=()=>{category=label;paintCatalog()}
    tabs.append(tab)
  }
  function cell(group,name,paint,grant){
    if(category!=='All'&&category!==group)return
    const button=makeCell(grid)
    button.setAttribute('aria-label',name)
    paint(button.firstChild.getContext('2d'))
    button.onpointerenter=button.onfocus=()=>$('itemName').textContent=name
    button.onclick=()=>{
      grant()
      save()
      drawHotbar()
      $('itemName').textContent=name+' ✓'
      button.animate([{background:'#67b99c'},{background:'#352b40'}],180)
    }
  }
  const extras=[
    [headset,()=>state.hasHeadphones=true],
    ['Bike',()=>state.hasBike=true],
    [rodName,()=>state.hasRod=true],
    [tableName,()=>state.tableCount++],
    [torchName,()=>state.torches++],
    ['Map',()=>state.hasMap=true],
    [portalGun,()=>state.hasPortalGun=true],
    ['Shield',()=>state.hasShield=true]
  ]
  for(const [name,grant] of extras)cell('Gear',name,pen=>paintItem(pen,name),grant)
  goods.forEach((name,i)=>cell(food[name]?'Food':'Materials',name+' ×10',
    pen=>drawStack(pen,i,10),()=>give(i,10)))
  tools.forEach((tool,type)=>materials.forEach((material,tier)=>{
    cell('Gear',material+' '+tool,pen=>toolIcon(pen,type,tier),()=>state.tools[type]=tier)
  }))
}
