'use strict'
const $=id=>document.getElementById(id), canvas=$('game'), c=canvas.getContext('2d')
const printPlate=new Image()
printPlate.src='art/reach.png'
const ink='#182c38', straw='#d6a15b', paper='#ffe2b3', red='#c74727', blue='#30536a'
const {sin,cos,PI,max,min,abs}=Math, clamp=x=>Math.max(0,Math.min(1,x))
function path(d,fill,stroke=ink,w=2){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
}
function line(x,y,X,Y,col=ink,w=2){path('M'+x+' '+y+'L'+X+' '+Y,null,col,w)}
function oval(x,y,a,b,col,stroke=null){
  c.beginPath();c.ellipse(x,y,a,b,0,0,2*PI);c.fillStyle=col;c.fill()
  if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.stroke()}
}
function local(x,y,s,fn,flip=1){
  c.save();c.translate(x,y);c.scale(s*flip,s);fn();c.restore()
}
const calls={}
for(const v of 'RKS')for(const n of [0,1])calls[v+n]=new Audio('art/voices/'+v+n+'.mp3')
let pinned=false,voice,caption,cc=false,playing=false,begun=false
let retreat=false
let t=0,age,elapsed,stage,held,effort,height,target,command,beat,x,skiff,passed,choice,progress
function enter(name){
  stage=name;elapsed=beat=held=0;choice=-1;command=null
}
function reset(){
  retreat=false;enter('ride');age=height=target=effort=progress=0;x=445;skiff=0;passed=false;caption=null
  voice?.pause()
}
reset()
function speak(v,n,quiet=false){
  voice?.pause();voice=calls[v+n];voice.volume=quiet?.28:.95;voice.currentTime=0
  voice.play().catch(()=>{})
  caption={v,n,until:t+1.55,quiet}
}
// Filtered noise only, with a separate short wash for each pull.
let sound,water,wake
function riverSound(){
  if(!window.AudioContext)return
  if(!sound){
    sound=new AudioContext()
    const data=sound.createBuffer(1,sound.sampleRate*5,sound.sampleRate)
    const samples=data.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    const source=sound.createBufferSource()
    source.buffer=data;source.loop=true
    water=sound.createBiquadFilter();water.type='lowpass';water.Q.value=.4
    wake=sound.createGain();wake.gain.value=.06
    source.connect(water).connect(wake).connect(sound.destination)
    source.start()
  }
  if(playing)sound.resume()
  else sound.suspend()
}
function toggle(){
  playing=!playing
  riverSound()
  if(!playing){held=0;choice=-1;voice?.pause()}
  else if(!begun){begun=true;$('start').hidden=true;$('pause').hidden=$('restart').hidden=false}
  $('pause').textContent=playing?'Ⅱ':'▷'
}
$('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',cc=!cc)}
$('start').onclick=$('pause').onclick=toggle
$('restart').onclick=()=>{reset();if(!playing)toggle()}
function down(){
  if(!playing){toggle();return}
  pinned=false;held=.001
  if(stage==="signal"){choice=0;speak("S",0,true)}
}
function up(){
  if(held && stage==='signal' && choice>=0){
    speak('S',choice);command={n:choice,due:t+.92};choice=-1
  }
  held=0
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  const box=canvas.getBoundingClientRect()
  const X=(e.clientX-box.left)*1600/box.width,Y=(e.clientY-box.top)*900/box.height
  if(playing&&stage==='signal'&&Y>755&&X>530&&X<1070){
    pinned=true;held=.001;choice=Number(X>800);speak('S',choice,true)
  }else down()
}
canvas.onpointerup=up
canvas.onpointercancel=()=>{held=0;choice=-1}
window.onkeydown=e=>{
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)down()}
  else if(e.key==='Escape'&&begun)toggle()
  else if(e.key==='Enter'&&e.target===document.body&&!begun)toggle()
}
window.onkeyup=e=>{if(e.code==='Space')up()}
document.onvisibilitychange=()=>{if(document.hidden&&playing)toggle()}
function update(dt){
  t+=dt;elapsed+=dt
  if(water){
    water.frequency.value=510+150*sin(t*1.85)+effort*300
    wake.gain.value=.075+.022*sin(t*1.85)+effort*.06*(1-cos(t*3))
  }
  if(held)held+=dt
  effort+=((held&&['ride','return'].includes(stage)?1:0)-effort)*dt*6
  if(command&&t>=command.due){target=command.n;command=null}
  height+=Math.sign(target-height)*Math.min(Math.abs(target-height),dt*.85)
  if(stage==='ride'||stage==='loft'){
    const ride=stage==='ride', pattern=[1,0,1,0]
    if(beat<pattern.length&&elapsed>1+beat*3.5){
      const n=pattern[beat++];speak(ride?'R':'K',n);command={n,due:t+1.15}
    }
    if(ride)x=445+595*clamp(elapsed/15)
    if(elapsed>=15)enter(ride?'loft':'winter')
  }else if(stage==='winter'){
    if(elapsed>=2&&!age){age=1;x=395}
    if(elapsed>=4)enter('signal')
  }else if(stage==='signal'){
    if(held&&!pinned){
      const n=Math.floor(held/1.65)%2
      if(choice!==n){choice=n;speak('S',n,true)}
    }
    // The mast must stay clear until the stern crosses the line.
    if(retreat){
      skiff=Math.max(0,skiff-dt*.17)
      if(skiff===0){retreat=false;elapsed=0}
    }else if(!passed){
      skiff+=dt/10
      if(skiff>.48&&skiff<.68&&height<.86){
        skiff=.48
        if(height===0&&target===0&&elapsed>8)retreat=true
      }
      if(skiff>=.68)passed=true
    }else{
      skiff=Math.min(1,skiff+dt/5)
      if(height===0&&target===0&&skiff===1){enter('return');caption=null}
    }
  }else if(stage==='return'){
    progress+=dt*effort/10
    x=395+645*clamp(progress)
    if(progress>=1)enter('home')
  }
}
let sky
function ease(n){const u=clamp(n);return u*u*(3-2*u)}
function river(){
  sky=conditions(t,0,0,false,sky,false)
  const lit=coast.paint(sky,'ferry')
  if(lit)c.clearRect(0,0,1600,900)
  else coast.hide()
  if(!lit&&printPlate.naturalWidth)c.drawImage(printPlate,0,0,1600,900)
  if(age){c.fillStyle='#749abc44';c.fillRect(0,0,1600,900)}
  for(let i=0;i<9;i++){
    const X=(i*39+18*t)%1900-160,Y=195+33*sin(i)+i*5,s=sin(t*4+i)*8
    path(`M${X-15} ${Y+s} q10 -3 15 ${-s+3} q5 ${s-6} 14 ${s-2} q-7 -2 -14 ${6-s}Z`,ink,null)
  }
  if(lit)return
  for(let i=0;i<470;i++){
    const z=(i/470)**.68,Y=480+z*418,X=(i*791.3+t*(5+z*17))%1800-120
    const w=10+z*(32+31*sin(i*46)),h=z*5*sin(i+t*1.6)
    path(`M${X} ${Y} q${w*.35} ${h} ${w} 0 q${-w*.6} ${h+z*3} ${-w} 0`,i%3?'#16364b65':'#ffeac090',null)
  }
  for(let i=0;i<65;i++){
    const y=476+i*6.5
    line(1090+sin(i*32+t)*44,y,1080+cos(i*4-t)*55,y,'#ffbd8690',1+i%3)
  }
}
function figure(X,Y,size,coat,pull,hat=false,flip=1,step=0,reach=0){
  local(X,Y,size,()=>{
    const sway=sin(t*2+X*.01)*1.6
    const dx=-16*pull,dy=5*pull+sway
    for(const f of [-1,1]){
      const foot=12*f+step*10*f,lift=Math.max(0,f*step*8)
      line(f*6,-34,foot,-4-lift,ink,11)
      line(foot-4,-3-lift,foot+8,-3-lift,straw,4)
    }
    local(dx,dy,1,()=>{
      path('M-11 -76 Q-24 -69 -23 -43 L-29 -27 Q-11 -18 19 -25 L13 -66 L7 -76Z',coat)
      path('M-9 -75 L8 -54 L14 -66 L3 -78',paper)
      path('M-21 -47 L15 -49 L16 -39 L-23 -38Z',ink)
      for(let j=-18;j<14;j+=7)line(j,-36,j-3,-26,paper,1)
      oval(0,-89,14,17,paper,ink)
      oval(-7,-95,14,14,ink)
      path('M-16 -96 Q-2 -115 14 -98 L14 -93 L-1 -94 L-8 -79 L-17 -79Z',ink)
      oval(9,-87,1.6,2,ink)
      if(hat){
        path('M-35 -94 L-6 -117 Q14 -112 34 -97 Q-4 -90 -35 -94Z',straw)
        for(let i=-30;i<32;i+=6)line(-6,-115,i,-95,ink,.85)
        path('M-8 -76 Q-26 -72 -36 -43 L-16 -46 L-3 -69Z',straw)
        for(let i=0;i<6;i++)line(-13+i,-71,-35+i*4,-43,ink,1)
      }else{
        oval(-18,-97,8,9,ink)
        path('M-14 -99 Q-33 -92 -43 -84 L-33 -84 L-37 -79 L-11 -94Z',red)
      }
      const hand=36-pull*9,H=-57-reach-dy
      line(3,-64,hand,H,paper,8)
      path(`M-10 -69 Q0 -74 9 -60 L${hand-7} ${H-6} l-1 14 L5 -39 Q-13 -39 -10 -69Z`,coat)
      line(hand-11,H-4,hand-12,H+8,paper,2)
      oval(hand,H,5,4,paper,ink)
    })
  },flip)
}
function dock(){
  for(let i=1220;i<1610;i+=82){
    line(i,625,i,750,ink,20);line(i-4,645,i-4,731,straw,4)
    for(let j=0;j<10;j++)line(i-13+9*sin(j+t),746+5*j,i+14,746+5*j,'#192f40a0',3)
  }
  path('M1197 618H1600V646H1197Z','#935435')
  for(let i=622;i<644;i+=5)line(1200,i,1600,i,i%2?ink:straw,1)
  path('M1455 620V390H1620V620Z','#975135')
  for(let i=1460;i<1610;i+=15)line(i,391,i,619,ink,3)
  path('M1443 503V395H1600V503Z','#202f38')
  path('M1395 397 Q1440 392 1498 327 L1620 316 V400 Q1495 414 1395 397Z',blue)
  for(let i=0;i<6;i++)path(`M${1400+i*17} ${396-i*11} Q1500 ${407-i*11} 1620 ${392-i*11}`,null,i%2?ink:straw,2)
  line(1365,414,1510,414,ink,10)
  const b=stage==='loft'?height:0
  line(1375,415,1375,561-b*120,ink,3)
  local(1375,561-b*120,1,()=>{
    path('M-28 13 L0 -4 L28 13 M-32 11 H32 L24 48 H-24Z',straw)
    for(let i=16;i<48;i+=6)line(-28,i,28,i,ink,1)
    for(let i=-23;i<=23;i+=8)line(i,12,i*.8,48,ink,1)
  })
  line(1375,414,1462+21*b,454,ink,3)
  figure(1492,501,.83,red,b,false,-1)
  line(1435,503,1600,503,ink,9)
  figure(1267,616,1.03,blue,stage==='loft'?b:height,false,-1)
}
function hull(X,Y,s){
  local(X,Y,s,()=>{
    oval(0,33,160,9,'#132e41aa')
    path('M-160 -24 Q-28 -9 168 -29 L132 28 Q0 45 -131 27Z','#924c2e',ink,4)
    path('M-163 -29 Q15 -13 171 -34 L167 -22 Q12 -1 -159 -18Z',straw)
    for(let i=0;i<5;i++)path(`M${-150+i*5} ${i*9-14} q130 16 ${306-i*11} -5`,null,i%2?ink:straw,1.6)
    for(let i=-120;i<=120;i+=30)oval(i,-4,2,2,ink)
    for(let i=0;i<18;i++){
      const a=sin(i*43+t*2)*150,y=32+i*2.4
      line(a-30,y,a+45,y,i%3?'#192f4080':paper,2)
    }
  })
}
function boat(y){
  let p=(1-cos(t*3))*.5
  const coming=stage==='return'||stage==='home'
  const strength=coming?effort*p:stage==='ride'?p:0
  const small=coming?strength:effort*p
  const slip=coming?strength:stage==='ride'?p*(1-effort):0
  const kid=-62-26*small
  if(!age||coming)figure(x+kid,y+slip*9,.67,coming?blue:red,slip,false,1,sin(t*6)*small)
  figure(x+49,y,age?1:1.14,age?red:straw,strength,!age,1,sin(t*6)*strength,age?4:0)
  path(`M${x-110} ${y-14} Q${x-100} ${y-51} ${x+kid+21} ${y-38+slip*9} L${x+85-strength*25} ${y-62}`,null,ink,5)
  hull(x,y+15,1)
}
function skiffView(){
  const u=skiff
  local(835+sin(u*6)*18,498+u*500+360*clamp((u-.68)/.32)**2,.36+u*1.18,()=>{
    line(0,-239,0,0,ink,7)
    path('M-3 -228 Q-91 -150 -97 -42 L-4 -31Z',paper)
    for(let i=0;i<6;i++)line(-3,-54-i*26,-91+i*11,-64-i*26,straw,2)
    line(0,-227,112,-12,ink,2)
    hull(0,0,.78)
  })
}
function rope(y){
  const h=stage==='loft'?0:height
  const a=x+85-(stage==='return'?effort:stage==='ride'?1:0)*(1-cos(t*3))*12.5
  const Y=y-62
  const end=1230+25*(stage==="loft"?height:h)
  const d=age?
    `M${a} ${Y} L${x+137} ${Y-295*h} Q${(x+137+1190)/2} ${Y+45-312*h-60*progress} 1190 ${557-247*h} L${end} 557`:
    `M${a} ${Y} Q${(a+end)/2} ${Y+(1-h)*Math.min(160,(end-a)*.24)-65*h} ${end} 557`
  if(age){
    for(const [X,H] of [[x+137,Y-295],[1190,310]]){
      line(X,H,X,X===1190?633:y,ink,9);line(X-2,H,X-2,X===1190?618:y,straw,2)
      oval(X,H,11,11,straw,ink)
    }
  }
  path(d,null,ink,7);c.setLineDash([5,3]);c.lineDashOffset=-h*110
  path(d,null,straw,3);c.setLineDash([])
}
function label(str,X,Y,selected=false){
  c.font='italic 32px Georgia';c.textAlign='center'
  const w=c.measureText(str).width/2+22
  path(`M${X-w} ${Y-35} l${2*w} -3 l-4 55 l${-2*w} 3Z`,selected?'#ae3724ed':'#122938dc',null)
  c.fillStyle=paper;c.fillText(str,X,Y)
}
// A stationary paper grain binds the moving ink to the landscape.
const grain=document.createElement('canvas')
grain.width=grain.height=256
const g=grain.getContext('2d')
for(let i=0;i<22000;i++){
  g.fillStyle=i%2?'#fff1c621':'#16263621'
  g.fillRect(Math.random()*256,Math.random()*256,Math.random()*3,1)
}
const texture=c.createPattern(grain,'repeat')
function draw(){
  river()
  c.fillStyle=texture;c.fillRect(0,0,1600,900)
  const y=659+sin(t*2)*(2+sky.wind*3)
  for(let i=0;i<38;i++){
    const dx=sin(i*7.6+t*2)*i*(.46+sky.wind)
    const w=128-i*3
    line(x+dx-w,y+26+i*3,x+dx+w,y+26+i*3,i<12?'#16273666':'#b663393d',2)
  }
  if(stage==='signal'&&skiff<.57)skiffView()
  dock();rope(y);boat(y)
  if(stage==='signal'&&skiff>=.57)skiffView()
  if(stage==='winter'){
    local(800+(2-elapsed)*1050,0,1,()=>{
      path('M-1150 -60 Q-740 520 -1120 960 H1200 Q835 510 1160 -60Z','#edd3a2')
      for(let j=-1100;j<1200;j+=110)path(`M${j} -20 q-125 450 0 950`,null,'#b68557',3)
      oval(0,425,160,160,red)
    })
  }
  if(cc&&caption&&caption.until>t&&!caption.quiet){
    const {v,n}=caption
    label('nayo'+(stage==='ride'&&beat<3?'':' ')+(n?'ruma':'seki'),v==='K'?1260:x+45,v==='K'?420:480)
  }
  if(stage==='signal'){
    label('nayo seki',665,825,choice===0)
    label('nayo ruma',935,825,choice===1)
  }
  if(stage==='home'){
    for(let i=0;i<3;i++){
      const r=((elapsed+i*1.3)%4)*16
      c.strokeStyle='rgba(255,231,190,'+(1-r/64)+')'
      c.beginPath();c.ellipse(926,740,r,r*.18,0,0,2*PI);c.stroke()
    }
  }
  if(stage==='return'&&!held&&elapsed>1.2){
    c.strokeStyle=paper;c.lineWidth=2;c.beginPath()
    c.arc(x+84,y-62,17+6*sin(t*4),0,2*PI);c.stroke()
  }
}
let last=0
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now
  if(playing)update(dt)
  draw();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
