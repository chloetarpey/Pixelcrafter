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
    if(e.target.matches('select,#appleLink')){
      e.stopPropagation()
      if(e.key==='Escape')e.target.blur()
      return
    }
    if(e.key!=='Escape'&&e.key.toLowerCase()!=='h')e.stopPropagation()
  })
  el.addEventListener('wheel',e=>e.stopPropagation(),{passive:true})
  // Give the keyboard back to the game after every click or drag.
  el.addEventListener('click',e=>e.target.closest('button')?.blur())
  el.addEventListener('change',e=>e.target.blur())
  function shrink(mini){
    el.classList.toggle('mini',mini)
    $('collapse').textContent=mini?'▴':'▾'
    $('collapse').setAttribute('aria-label',mini?'Expand player':'Minimize player')
    $('collapse').setAttribute('aria-expanded',!mini)
  }
  $('collapse').onclick=()=>shrink(!el.classList.contains('mini'))

  const blank='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <path fill="#061321" d="M0 0h16v16H0z"/><path fill="#3c8fae" d="M6 3h6v7h-1v1H9V9h2V5H7v7H6v1H4v-2h2z"/></svg>`)
  const cover=$('cover')
  cover.onerror=()=>{if(cover.src!==blank)cover.src=blank}
  function label(name,artist='',album=''){
    $('trackName').textContent=$('trackName').title=name
    $('artist').textContent=artist
    $('album').textContent=album
  }
  function playing(on){
    el.classList.toggle('playing',on)
    $('playTune').setAttribute('aria-label',on?'Pause':'Play')
    $('playTune').title=on?'Pause':'Play'
  }
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
  function progress(position,length){
    if($('seekTune').matches(':active'))return
    $('seekTune').value=length>0?1000*position/length:0
    $('elapsed').textContent=clock(position)
    $('length').textContent=clock(length)
  }

  // Controls the Music app on this Mac through serve.py.
  function bridge(){
    el.classList.add('bridge')
    list.setAttribute('aria-label','Playlist')
    const connect=$('appleConnect')
    connect.textContent='Open Apple Music'
    let now={state:'stopped'},heard=0,revision=0,busy=false,nextPoll=0
    let loaded=false,loading=false,started=false,pid=null
    const songs=$('tracks')
    async function api(path,body){
      const reply=await fetch('/api/music'+path,body&&{
        method:'POST',headers:{'Content-Type':'application/json','X-Pixelcrafter':'1'},body:JSON.stringify(body)
      })
      const data=await reply.json()
      if(!reply.ok)throw Error(data.error)
      return data
    }
    const failed=e=>{status.textContent=e instanceof TypeError?'Lost the game server. Reopen Play Pixelcrafter.':e.message}
    const on=()=>now.state==='playing'
    const position=()=>Math.min(now.duration||0,(now.position||0)+(on()?(performance.now()-heard)/1000:0))
    function render(){
      playing(on())
      sound.external(on()&&!!state.wearing)
      label(now.track||'Nothing playing',
        now.track?[now.artist,on()?'Playing':'Paused'].filter(Boolean).join(' · '):'Pick a playlist',now.album)
      $('shuffleTune').setAttribute('aria-pressed',!!now.shuffle)
      const repeat=now.repeat||'off'
      $('repeatTune').dataset.mode=repeat
      $('repeatTune').title='Repeat: '+repeat
      $('repeatTune').setAttribute('aria-label','Repeat: '+repeat)
      if(!$('tuneVolume').matches(':active'))$('tuneVolume').value=now.volume??100
      $('seekTune').disabled=!now.duration
      connect.hidden=loaded
      list.hidden=$('playList').hidden=$('shuffleList').hidden=!loaded
      progress(position(),now.duration||0)
      if((now.pid||null)!==pid){
        pid=now.pid||null
        cover.src=pid?artwork(pid):blank
        mark()
      }
    }
    const artwork=id=>'/api/music/art?pid='+id
    // Highlight the current song, and bring it into view unless the list is being browsed.
    function mark(){
      songs.querySelector('[aria-current]')?.removeAttribute('aria-current')
      const row=pid&&songs.querySelector(`[data-pid="${pid}"]`)
      if(!row)return
      row.setAttribute('aria-current','true')
      if(!songs.matches(':hover'))songs.scrollTop=row.offsetTop-songs.offsetTop
    }
    // Fetch artwork only for rows in view, two at a time, so long playlists stay quick.
    const waiting=new Set()
    let fetching=0
    const seen=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries)waiting[isIntersecting?'add':'delete'](target)
      fetchArt()
    },{root:songs,rootMargin:'50px'})
    function fetchArt(){
      for(const row of waiting){
        if(fetching===2)return
        waiting.delete(row)
        seen.unobserve(row)
        const img=row.querySelector('img')
        fetching++
        img.onload=img.onerror=e=>{
          img.onload=img.onerror=null
          if(e.type==='error')img.src=blank
          fetching--
          fetchArt()
        }
        img.src=artwork(row.dataset.pid)
      }
    }
    async function showTracks(){
      const name=list.value
      seen.disconnect()
      waiting.clear()
      songs.hidden=!name
      songs.replaceChildren('Loading songs…')
      if(!name)return
      try{
        const {tracks}=await api('/tracks?playlist='+encodeURIComponent(name))
        if(list.value!==name)return
        songs.replaceChildren(...tracks.map(song=>{
          const row=document.createElement('button'),img=new Image(),text=document.createElement('span')
          const title=document.createElement('b'),artist=document.createElement('small'),time=document.createElement('time')
          row.dataset.pid=song.pid
          row.title=song.name
          img.alt=''
          img.src=blank
          title.textContent=song.name
          artist.textContent=song.artist
          time.textContent=clock(song.duration)
          text.append(title,artist)
          row.append(img,text,time)
          row.onclick=()=>{
            started=true
            act({action:'song',playlist:name,pid:song.pid},{state:'playing',track:song.name,artist:song.artist,
              album:'',pid:song.pid,position:0,duration:song.duration})
          }
          seen.observe(row)
          return row
        }))
        if(!tracks.length)songs.textContent='No songs in this playlist.'
        songs.scrollTop=0
        mark()
      }catch(e){if(list.value===name){songs.hidden=true;failed(e)}}
    }
    list.onchange=showTracks
    function receive(data){
      now=data
      heard=performance.now()
      render()
      if(now.running&&!loaded)playlists()
    }
    async function poll(){
      if(busy)return
      busy=true
      const asked=revision
      try{
        const data=await api('')
        if(asked===revision){status.textContent='';receive(data)}
      }catch(e){if(asked===revision)failed(e)}
      busy=false
      nextPoll=Math.max(nextPoll,performance.now()+3000)
    }
    // Show the expected result at once, then settle on what Music reports.
    async function act(body,expected={}){
      const mine=++revision
      now={...now,position:position(),...expected}
      heard=performance.now()
      status.textContent=''
      render()
      try{
        const data=await api('',body)
        if(mine===revision){receive(data);nextPoll=performance.now()+1000}
      }catch(e){if(mine===revision){failed(e);nextPoll=performance.now()+3000}}
    }
    async function playlists(){
      if(loading)return
      loading=connect.disabled=true
      try{
        const {playlists}=await api('/playlists')
        list.replaceChildren(...playlists.map(name=>new Option(name,name)))
        loaded=true
        render()
        showTracks()
      }catch(e){failed(e)}
      loading=connect.disabled=false
    }
    connect.onclick=playlists
    function play(){started=true;act({action:'play'},{state:'playing'})}
    function hold(){started=false;act({action:'pause'},{state:'paused'})}
    function playlist(shuffle){
      if(!list.value)return
      started=true
      act({action:'playlist',name:list.value,shuffle},{shuffle})
    }
    $('playTune').onclick=()=>on()?hold():play()
    $('skipBack').onclick=()=>act({action:'previous'})
    $('skipNext').onclick=()=>act({action:'next'})
    $('playList').onclick=()=>playlist(false)
    $('shuffleList').onclick=()=>playlist(true)
    $('shuffleTune').onclick=()=>act({action:'shuffle',on:!now.shuffle},{shuffle:!now.shuffle})
    $('repeatTune').onclick=()=>{
      const mode={off:'all',all:'one',one:'off'}[now.repeat]||'all'
      act({action:'repeat',mode},{repeat:mode})
    }
    $('seekTune').oninput=e=>$('elapsed').textContent=clock(e.target.value/1000*(now.duration||0))
    $('seekTune').onchange=e=>{
      const fraction=e.target.value/1000
      act({action:'seek',fraction},{position:fraction*now.duration})
    }
    $('tuneVolume').onchange=e=>act({action:'volume',level:+e.target.value},{volume:+e.target.value})
    setInterval(()=>{
      if(document.hidden||!el.checkVisibility())return
      progress(position(),now.duration||0)
      if(performance.now()>=nextPoll)poll()
    },250)
    return {
      // Only stop music that was started from the game.
      pause(){
        if(started&&on())hold()
        sound.external(false)
      },
      reset(){nextPoll=0;render()}
    }
  }

  // No local server, such as a hosted copy: Apple's own player handles playback and sign-in.
  function embed(){
    el.classList.add('embed')
    const connect=$('appleConnect')
    $('library').insertAdjacentHTML('beforeend',`
      <form hidden id="appleForm">
        <input id="appleLink" type="url" required aria-label="Apple Music share link"
          placeholder="Paste song, album or playlist link" autocomplete="off">
        <button type="submit">Load</button>
      </form>
      <button hidden id="stopApple">Stop</button>
      <button hidden id="gameMusic"></button>`)
    const form=$('appleForm'),input=$('appleLink'),stop=$('stopApple'),music=$('gameMusic')
    const local=['127.0.0.1','localhost'].includes(location.hostname)
    const hint=local?'Reopen Play Pixelcrafter for full Apple Music controls.':''
    let frame,muted=false
    function mute(on){
      muted=on
      sound.external(on)
      music.textContent=on?'Game music on':'Mute game music'
    }
    function pause(){
      frame?.remove()
      frame=null
      mute(false)
      stop.hidden=music.hidden=form.hidden=true
      connect.textContent='Choose music'
      status.textContent=hint
    }
    stop.onclick=pause
    music.onclick=()=>mute(!muted)
    connect.onclick=()=>{
      form.hidden=!form.hidden
      status.textContent=''
      if(!form.hidden){input.focus();input.select()}
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const src=appleEmbed(input.value)
      if(!src){
        status.textContent='Use a music.apple.com song, album or playlist link.'
        return
      }
      input.blur()
      pause()
      status.textContent=''
      frame=document.createElement('iframe')
      frame.title='Apple Music player'
      frame.allow='autoplay; encrypted-media; fullscreen'
      frame.src=src
      frame.height=src.includes('?i=')||src.includes('/song/')?175:350
      el.append(frame)
      connect.textContent='Change'
      stop.hidden=music.hidden=false
      mute(true)
    }
    return {
      pause,
      reset(){
        pause()
        input.value=''
        cover.src=blank
        label('Headphones','Apple Music')
      }
    }
  }

  // Plays the listener's library in the page. Needs the token from configure-music.cjs.
  function musicKit(token){
    let kit,tracks=[],index=-1,revision=0
    function report(on){playing(on);sound.external(on)}
    function pause(){
      revision++
      if(kit&&index>=0)kit.pause()
      report(false)
    }
    function reset(){
      pause()
      tracks=[];index=-1
      list.replaceChildren()
      list.hidden=true
      cover.src=blank
      label('Headphones','Apple Music')
      $('appleConnect').textContent='Apple Music'
      progress(0,0)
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
      if(!tracks.length)return
      pause()
      const request=revision
      index=(i+tracks.length)%tracks.length
      list.value=index
      const t=tracks[index]
      label(t.name,t.artist)
      cover.src=t.image||blank
      status.textContent=''
      try{
        await kit.setQueue({songs:[t.id]})
        if(request!==revision)return
        await kit.play()
        if(request===revision)report(true)
      }catch{
        if(request===revision){report(false);status.textContent='Could not play this song.'}
      }
    }
    $('playTune').onclick=async()=>{
      if(index<0)return startTrack(0)
      if(kit.isPlaying)return pause()
      try{await kit.play();report(true)}catch{status.textContent='Choose another song.'}
    }
    $('skipBack').onclick=()=>startTrack(index-1)
    $('skipNext').onclick=()=>startTrack(index+1)
    list.onchange=()=>{if(list.value!=='')startTrack(+list.value)}
    $('seekTune').onchange=e=>{
      if(index>=0)kit.seekToTime(e.target.value/1000*kit.currentPlaybackDuration)
    }
    setInterval(()=>{
      if(index<0||el.hidden)return
      progress(kit.currentPlaybackTime,kit.currentPlaybackDuration)
      report(kit.isPlaying)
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
  }

  // The game calls pause and reset straight away, so they must work before a player is chosen.
  let player
  function use(chosen){player=chosen;player.reset()}
  cover.src=blank
  label('Headphones','Apple Music')
  const token=document.querySelector('meta[name="apple-music-token"]')?.content
  if(token)use(musicKit(token))
  else fetch('/api/ping').then(r=>r.ok&&r.json()).then(r=>!!r?.music,()=>false)
    .then(found=>use(found?bridge():embed()))
  return {
    pause(){player?.pause()},
    reset(){
      el.hidden=!state.wearing
      shrink(false)
      player?.reset()
    }
  }
})()

// Rebuild from a fixed origin and discard sharing and tracking parameters.
function appleEmbed(value){
  let url
  try{url=new URL(value)}catch{return null}
  if(url.protocol!=='https:'||url.hostname!=='music.apple.com'||
    !/^\/(?:[a-z]{2}\/)?(?:song|album|playlist)\/(?:[^/]+\/)?(?:[0-9]+|pl\.[a-z0-9_-]+)\/?$/i.test(url.pathname))return null
  const track=url.searchParams.get('i')
  return 'https://embed.music.apple.com'+url.pathname+(/^\d+$/.test(track)?'?i='+track:'')
}
