// Original 16-bar tune. Each column is an eighth note, dots sustain silence.
const sound=(()=>{
  let ac,music,fx,next,noise,step=0
  const melody=[
    'E.G.A.G.','D.G.B..G','A.E.G.E.','D.C.D...',
    'F.A.c.A.','E.G.B.G.','FED.E.F.','G...D...',
    'G.c.B.G.','A.G.E.D.','E.A.c.e.','d.c.B...',
    'A.c.A.F.','G.E.D.C.','D.F.G.B.','c.......'
  ]
  const harmony=['CEG','GBd','ACE','EGB','FAC','CEG','DFA','GBd',
                 'CEG','GBd','ACE','EGB','FAC','CEG','GBd','CEG']
  const pitch={C:0,D:2,E:4,F:5,G:7,A:9,B:11,c:12,d:14,e:16}
  const hz=n=>523.25*2**(pitch[n]/12)
  function tone(bus,t,f,len,volume,wave,end=f){
    const osc=ac.createOscillator(),env=ac.createGain()
    osc.type=wave
    osc.frequency.setValueAtTime(f,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+len)
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(volume,t+.008)
    env.gain.exponentialRampToValueAtTime(.0001,t+len)
    osc.connect(env).connect(bus)
    osc.start(t)
    osc.stop(t+len)
  }
  function schedule(){
    if(!ac||ac.state!=='running')return
    next=Math.max(next,ac.currentTime)
    while(next<ac.currentTime+.15){
      const bar=Math.floor(step/8)%16,i=step%8,chord=harmony[bar]
      const note=melody[bar][i]
      if(note!=='.'){
        tone(music,next,hz(note),.44,.095,'square')
        tone(music,next+.32,hz(note),.36,.022,'triangle')
      }
      if(i%4===0)tone(music,next,hz(chord[i?2:0])/4,.54,.23,'triangle')
      if(i%2)tone(music,next,hz(chord[[1,2,1,0][i>>1]])/2,.23,.055,'square')
      next+=.24
      step++
    }
  }
  const controls=['music','effects'].map(id=>document.getElementById(id))
  let external=false
  function volume(input){
    const level=input.value/100
    input.nextElementSibling.textContent=input.value+'%'
    input.style.setProperty('--angle',level*270+'deg')
    input.setAttribute('aria-valuetext',input.value+'%')
    if(ac)(input===controls[0]?music:fx).gain.setTargetAtTime(external&&input===controls[0]?0:level*level,ac.currentTime,.015)
  }
  for(const input of controls){
    pixelText(input.previousElementSibling)
    try{input.value=localStorage.getItem('pixelcrafter.audio.'+input.id)??input.value}catch{}
    volume(input)
    input.oninput=()=>{
      volume(input)
      try{localStorage.setItem('pixelcrafter.audio.'+input.id,input.value)}catch{}
    }
    input.onchange=()=>{if(input===controls[1])play('coin')}
  }
  function unlock(){
    if(!window.AudioContext)return
    if(!ac){
      ac=new AudioContext()
      music=ac.createGain()
      fx=ac.createGain()
      music.connect(ac.destination)
      fx.connect(ac.destination)
      controls.forEach(volume)
      noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.25),ac.sampleRate)
      const samples=noise.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      next=0
      setInterval(schedule,50)
    }
    if(ac.state==='suspended')ac.resume()
  }
  addEventListener('pointerdown',unlock,true)
  addEventListener('keydown',unlock,true)
  const ui='button:enabled,select:enabled,input:enabled'
  let hovered=null,lastTick=-Infinity
  document.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||event.buttons)return
    let target=event.target.closest(ui)
    if(event.target===hotbar){
      const bounds=hotbar.getBoundingClientRect()
      target='slot'+Math.floor((event.clientX-bounds.left)*hotbarSize/bounds.width)
    }
    if(target===hovered)return
    hovered=target
    if(target!==null&&ac&&ac.currentTime-lastTick>.055){
      lastTick=ac.currentTime
      play('hover')
    }
  })
  document.addEventListener('pointerout',event=>{
    if(!event.relatedTarget)hovered=null
  })
  document.addEventListener('click',event=>{
    if(event.target.closest(ui))play('click')
  },true)
  document.addEventListener('visibilitychange',()=>{
    if(ac)document.hidden?ac.suspend():ac.resume()
  })
  let lastPickup=-Infinity
  function play(kind){
    if(!ac||!+controls[1].value)return
    const t=ac.currentTime
    if(kind==='hover'){
      tone(fx,t,880,.055,.105,'triangle',1175)
    }else if(kind==='click'){
      tone(fx,t,659,.065,.085,'square')
      tone(fx,t+.035,988,.085,.16,'triangle')
    }else if(kind==='portal'){
      tone(fx,t,1250,.16,.16,'square',210)
      tone(fx,t+.13,180,.34,.3,'triangle',720)
      tone(fx,t+.22,540,.3,.1,'triangle',1180)
    }else if(kind==='key'){
      tone(fx,t,1500+Math.random()*500,.03,.06,'square',900)
    }else if(kind==='pickup'){
      if(t-lastPickup<.08)return
      lastPickup=t
      tone(fx,t,392,.075,.32,'triangle',784)
      tone(fx,t+.04,1047,.095,.10,'square')
    }else if(kind==='slimeHit'){
      tone(fx,t+.035,155,.105,.42,'triangle',510)
      tone(fx,t+.11,395,.14,.24,'triangle',84)
    }else if(kind==='hurt'){
      tone(fx,t,310,.16,.26,'square',86)
      tone(fx,t+.09,170,.17,.16,'square',55)
    }else if(kind==='coin'){
      tone(fx,t,988,.09,.14,'square')
      tone(fx,t+.07,1319,.21,.14,'square')
    }else if(kind==='punch'){
      tone(fx,t,320,.12,.4,'triangle',65)
      tone(fx,t+.025,130,.08,.08,'square',48)
    }else if(kind==='timber'){
      for(const offset of [0,.045,.13,.21]){
        tone(fx,t+offset,360-offset*700,.07,.13,'square',65)
      }
      tone(fx,t+.22,175,.35,.24,'triangle',36)
      tone(fx,t+.46,180,.28,.54,'triangle',28)
    }else if(kind==='hit'){
      tone(fx,t,490,.055,.13,'square',93)
      tone(fx,t,190,.13,.4,'triangle',43)
    }else{
      const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),env=ac.createGain()
      src.buffer=noise
      filter.type='bandpass'
      filter.frequency.setValueAtTime(kind==='sword'?4800:1300,t)
      filter.frequency.exponentialRampToValueAtTime(330,t+.16)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(.53,t+.045)
      env.gain.exponentialRampToValueAtTime(.001,t+.18)
      src.connect(filter).connect(env).connect(fx)
      src.start(t)
    }
  }
  let wheels,rolling,pace=0
  play.bike=nextPace=>{
    if(!ac||pace===nextPace)return
    if(!wheels){
      wheels=ac.createBufferSource()
      wheels.buffer=noise
      wheels.loop=true
      const filter=ac.createBiquadFilter()
      filter.type='bandpass'
      filter.frequency.value=740
      filter.Q.value=.75
      rolling=ac.createGain()
      rolling.gain.value=0
      wheels.connect(filter).connect(rolling).connect(fx)
      wheels.start()
    }
    pace=nextPace
    const now=ac.currentTime
    wheels.playbackRate.setTargetAtTime(pace===2?1.35:.9,now,.055)
    rolling.gain.setTargetAtTime([0,.055,.075][pace],now,.035)
  }
  play.external=active=>{
    if(active===external)return
    external=active
    volume(controls[0])
  }
  return play
})()
