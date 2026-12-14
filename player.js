const headset='Headphones'
function headphones(p,x,y,profile=false){
  p.save()
  p.translate(x,y)
  function box(x,y,w,h,c){p.fillStyle=c;p.fillRect(x,y,w,h)}
  box(-9,-37,18,4,'#151423')
  box(-8,-36,16,1,'#90dfee')
  for(const side of [-1,1]){
    box(side*10-2,-34,4,profile && side===1 ? 10 : 13,'#151423')
    box(side*10-1,-33,2,9,'#748192')
    // The hero context already mirrors the face. Leave x=8 clear beside the eye.
    if(profile && side===1){
      box(9,-26,5,10,'#121322')
      box(10,-25,3,7,'#354966')
      box(11,-24,2,4,'#62f9fa')
      continue
    }
    box(side*10-3,-26,6,10,'#121322')
    box(side*10-2,-25,4,7,'#354966')
    box(side*10-1,-24,2,4,'#62f9fa')
  }
  p.restore()
}
function toggleHeadphones(){
  if(!state.hasHeadphones)return
  state.wearing=!state.wearing
  $('stereo').hidden=!state.wearing
  if(!state.wearing)deck.pause()
  save()
}
const deck=(()=>{
  const el=$('stereo'),list=$('songs'),status=$('mediaStatus')
  el.addEventListener('keydown',e=>{
    if(e.key!=='Escape'&&e.key.toLowerCase()!=='h')e.stopPropagation()
  })
  el.addEventListener('wheel',e=>e.stopPropagation(),{passive:true})
  el.addEventListener('click',e=>{
    if(e.target.matches('button'))e.target.blur()
  })
  $('cover').onerror=()=>{$('cover').src=cover()}
  let kit,tracks=[],index=-1,revision=0
  const art=document.createElement('canvas')
  art.width=art.height=48
  function cover(){
    const c=art.getContext('2d')
    c.fillStyle='#427ca0';c.fillRect(0,0,48,48)
    c.fillStyle='#ffcf77';c.fillRect(28,6,12,12)
    c.save();c.translate(21,44);hero(c,state.style,0,1);headphones(c,0,0,true);c.restore()
    return art.toDataURL()
  }
  const token=document.querySelector('meta[name="apple-music-token"]')?.content
  if(!token){
    // Apple owns the web session. Only the game's soundtrack is controllable here.
    list.remove()
    $('seekTune').remove()
    el.querySelector('.controls').remove()
    const music=document.createElement('button')
    $('library').append(' ',music)
    let muted=false
    function mute(on){
      muted=on
      sound.external(on)
      music.textContent=on?'Game music on':'Mute game music'
    }
    music.onclick=()=>mute(!muted)
    $('appleConnect').onclick=()=>{
      window.open('https://music.apple.com/', '_blank', 'noopener,noreferrer')
      mute(true)
    }
    $('collapse').onclick=()=>{$('collapse').textContent=el.classList.toggle('mini')?'+':'−'}
    return {
      pause(){mute(false)},
      reset(){
        mute(false)
        $('cover').src=cover()
        $('trackName').textContent='Headphones'
        $('artist').textContent='Apple Music opens in a tab'
        el.hidden=!state.wearing
        el.classList.remove('mini')
        $('collapse').textContent='−'
      }
    }
  }
  function playing(on){
    $('playTune').textContent=on?'Ⅱ':'▶'
    $('playTune').setAttribute('aria-label',on?'Pause':'Play')
    sound.external(on)
  }
  function pause(){
    revision++
    if(kit&&index>=0)kit.pause()
    playing(false)
  }
  function reset(){
    pause()
    tracks=[];index=-1
    list.replaceChildren()
    $('cover').src=cover()
    $('trackName').textContent='Headphones'
    $('artist').textContent='Apple Music'
    $('appleConnect').textContent='Apple Music'
    list.hidden=true
    $('seekTune').value=0
    $('collapse').textContent='−'
    $('library').hidden=false
    el.classList.remove('mini')
    el.hidden=!state.wearing
    status.textContent=''
  }
  function library(items){
    pause()
    tracks=items;index=-1
    list.hidden=!items.length
    list.replaceChildren(new Option('Choose a song',''))
    items.forEach((t,i)=>list.add(new Option(t.name+' — '+t.artist,i)))
    status.textContent=items.length?'':'No songs found.'
  }
  async function startTrack(i){
    if(!tracks.length){$('library').hidden=false;return}
    pause()
    const request=revision
    index=(i+tracks.length)%tracks.length
    list.value=index
    const t=tracks[index]
    $('trackName').textContent=t.name
    $('artist').textContent=t.artist
    $('cover').src=t.image||cover()
    $('cover').animate([{opacity:.2,transform:'scale(.88)'},{opacity:1,transform:'scale(1)'}],{duration:250})
    $('library').hidden=true
    status.textContent=''
    try{
      await kit.setQueue({songs:[t.id]})
      if(request!==revision)return
      await kit.play()
      if(request===revision)playing(true)
    }catch{
      if(request===revision){playing(false);status.textContent='Could not play this song.'}
    }
  }
  $('playTune').onclick=async()=>{
    if(index<0)return startTrack(0)
    if(kit.isPlaying)return pause()
    try{await kit.play();playing(true)}catch{status.textContent='Choose another song.'}
  }
  $('skipBack').onclick=()=>startTrack(index-1)
  $('skipNext').onclick=()=>startTrack(index+1)
  list.onchange=()=>{list.blur();if(list.value!=='')startTrack(+list.value)}
  $('showLibrary').onclick=()=>$('library').hidden=!$('library').hidden
  $('collapse').onclick=()=>{$('collapse').textContent=el.classList.toggle('mini')?'+':'−'}
  $('seekTune').oninput=e=>{
    if(index<0)return
    const t=+e.target.value/1000
    kit.seekToTime(t*kit.currentPlaybackDuration)
  }
  setInterval(()=>{
    if(index<0||el.hidden)return
    const pos=kit.currentPlaybackTime
    const len=kit.currentPlaybackDuration
    if(len>0&&!$('seekTune').matches(':active'))$('seekTune').value=1000*pos/len
    playing(kit.isPlaying)
  },350)
  $('appleConnect').onclick=async()=>{
    const button=$('appleConnect')
    button.disabled=true
    try{
      if(!kit){
        if(!window.MusicKit)await new Promise((resolve,reject)=>{
          const script=document.createElement('script')
          script.src='https://js-cdn.music.apple.com/musickit/v3/musickit.js'
          script.onload=resolve;script.onerror=reject
          document.head.append(script)
        })
        kit=await MusicKit.configure({developerToken:token,app:{name:'Pixelcrafter',build:'1'}})
      }
      if(kit.isAuthorized&&button.textContent==='Sign out'){
        pause();await kit.unauthorize()
        reset()
        button.textContent='Apple Music'
        return
      }
      if(!kit.isAuthorized)await kit.authorize()
      button.textContent='Sign out'
      const items=[]
      let path='/v1/me/library/songs?limit=100'
      while(path){
        const {data}=await kit.api.music(path)
        for(const song of data.data){
          const a=song.attributes
          if(!a?.playParams)continue
          items.push({name:a.name,artist:a.artistName,id:a.playParams.catalogId||song.id,
            image:a.artwork?.url.replace('{w}','160').replace('{h}','160')})
        }
        path=data.next
      }
      library(items)
    }catch{status.textContent='Apple Music could not load. Try again.'}
    finally{button.disabled=false}
  }
  return {pause,reset}
})()
