'use strict'
const $=id=>document.getElementById(id), canvas=$('game')
let c=canvas.getContext('2d')
const plate=new Image()
plate.src='art/shore.png'
const {sin,cos,PI,hypot,abs,max,min}=Math
const ink='#202738',cream='#ffebc3',red='#bd3923',skin='#f3bf89'
const limit=(n,a=0,b=1)=>max(a,min(n,b))
function path(d,fill,stroke=ink,w=2){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
}
function line(x,y,X,Y,col=ink,w=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function dot(x,y,a,b,color,outline=null){
  c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2);c.fillStyle=color;c.fill()
  if(outline){c.strokeStyle=outline;c.lineWidth=1.8;c.stroke()}
}
function at(x,y,scale,fn,flip=1,angle=0){
  c.save();c.translate(x,y);c.scale(scale*flip,scale);c.rotate(angle);fn();c.restore()
}
const study=location.hash==='#study'
window.addEventListener('hashchange',()=>location.reload())
let sky,lit=false
let t,child,shells,gifts,tracks,mounds,spray,rings,goal,call,nextCall
let trailBird
const after=new Image()
after.src='art/after.png'
let landedAt,alone,replyAt,stormAt,welcomeUntil,atHome,answered,recovered
let running=false,started=false,captions=false
const keys=new Set(), colors=['#f27a50','#fff2d4','#f3b444','#e49495','#b2dad4']
const distance=o=>hypot(child.x-o.x,child.y-o.y)
const home={x:283,y:647}
// On one ground plane, projected height is proportional to the distance
// from the horizon to the feet. The same rule applies at every x.
function beachScale({y}){
  return (y-415)/345
}
function reset(){
  trailBird={x:1070,y:816,flight:null}
  sky=null
  weather=null;alone=false;replyAt=stormAt=Infinity
  welcomeUntil=0;atHome=false;answered=false;recovered=[true,true]
  t=0;child={x:550,y:748,vx:0,vy:0,face:1,phase:0,load:null,bend:0,wet:false,back:false}
  shells=[[695,740],[970,615],[1280,790],[1490,595],[425,834]].map(([x,y],i)=>({x,y,i}))
  gifts=[];tracks=[];mounds=[];spray=[];rings=[];goal=call=null;nextCall=5;keys.clear()
  fade=0;lane=pier=inlet=inletVisit=null
  if(location.hash==='#inlet'){
    $('notice').hidden=true;alone=true;openInlet();fade=0
  }else if(!study&&location.hash!=='#beach')openLane()
  if(study){
    nextCall=Infinity;$('notice').hidden=true
    document.title='The Swallow House · Beach study'
    canvas.setAttribute('aria-label','Walk with the arrows or tap a destination. Press B to dig, or tap a pile. Three scoops build a castle. This beach study cycles through sunshine and rain.')
  }
}
const words={}
for(const w of ['pevu','elo','echo-pevu','R1','K1','S1'])words[w]=new Audio('art/voices/'+w+'.mp3')
reset()
function say(word,echo=false,show=null){
  if(alone&&!echo)return
  if(weather&&(word!=='elo'||echo||weather.sea))return
  // An intentional response takes the next turn, even on a last-second pickup.
  if(!weather&&!alone&&word==='pevu'&&call&&t<call.free){
    call.pending={echo,show}
    return
  }
  for(const a of Object.values(words))a.pause()
  const a=words[echo?"echo-"+word:word];a.currentTime=0;a.play().catch(()=>{})
  call={word,echo,show,end:t+1.65,free:t+(echo?.81:1.2)}
  nextCall=t+(word==='pevu'?3.7:13)
}
let audio,surf,rumble
function sound(){
  if(!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    const noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter()
    src.buffer=noise;src.loop=true;filter.frequency.value=1550;filter.Q.value=.25
    const low=audio.createBiquadFilter()
    low.frequency.value=155;low.Q.value=.6
    rumble=audio.createGain();rumble.gain.value=0
    src.connect(low).connect(rumble).connect(audio.destination)
    surf=audio.createGain();src.connect(filter).connect(surf).connect(audio.destination);src.start()
  }
  running?audio.resume():audio.suspend()
}
function toggle(){
  running=!running;started=true;keys.clear();goal=null
  if(lane)lane.aim=null
  if(inlet)inlet.target=null
  $('notice').hidden=$('start').hidden=true;$('pause').hidden=$('restart').hidden=false
  $('pause').textContent=running?'Ⅱ':'▷'
  sound()
  if(!running)for(const a of Object.values(words))a.pause()
}
$('pause').onclick=$('start').onclick=toggle
$('restart').onclick=()=>{reset();if(!running)toggle();for(const a of Object.values(words))a.pause()}
$('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',captions=!captions)}
window.onkeydown=e=>{
  const k=e.key.toLowerCase()
  if(study&&(k==='g'||k==='h'))return
  if(k==='h'&&!e.repeat){
    reset();landfall({tools:[true,true]});openLane(true)
    if(!running)toggle()
    return
  }
  if(!study&&k==='v'&&!e.repeat){if(!inlet)openInlet();if(!running)toggle();return}
  if(!inlet&&k==='g'&&!e.repeat){if(lane)leaveLane();return startStorm()}
  if(k==='escape'&&started&&!e.repeat)return toggle()
  if(!['arrowleft','arrowright','arrowup','arrowdown','a','d','s','w',' ','b'].includes(k))return
  e.preventDefault()
  if(e.repeat)return
  if(!running){toggle();if(k===' ')return}
  goal=null
  if(inlet){
    if(k===' ')return inletAction()
    inlet.target=null;keys.add(k);return
  }
  if(k==='b'){
    if(!lane&&!weather?.sea)play('build')
    return
  }
  if(lane){
    if(k===' ')return laneAction()
    lane.aim=null
  }
  if(k===' '||(weather?.sea&&['d','arrowright'].includes(k)))act()
  else keys.add(k)
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
window.onblur=()=>{if(running)toggle()}
function point(e){
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*1600/r.width,y:(e.clientY-r.top)*900/r.height}
}
function aim(e){
  const p=point(e)
  const mound=mounds.find(o=>hypot(o.x-p.x,o.y-15*o.size-p.y)<max(28,30*o.size))
  if(mound){
    const side=mound.x>1450?-1:1
    goal={x:mound.x-side*55*beachScale(mound),y:mound.y,action:'build',mound}
    return
  }
  if(pier&&!alone&&!weather&&p.x<65){
    goal={x:35,y:limit(p.y,650,856)};return
  }
  if(!alone&&p.x<355&&p.y<655){goal={...home,action:true};return}
  const s=shells.find(o=>hypot(o.x-p.x,o.y-p.y)<45)
  goal=s?{...s,action:'shell'}:{x:limit(p.x,65,1535),y:limit(p.y,alone?558:p.x<420?646:550,856)}
}
canvas.onpointerdown=e=>{
  if(!running){toggle();return}
  if(weather?.sea){act();return}
  canvas.setPointerCapture(e.pointerId)
  const p=point(e)
  if(inlet)return inletTouch(p)
  if(lane)return laneTouch(p)
  if(abs(p.x-child.x)<57&&p.y>child.y-148*beachScale(child)&&p.y<child.y+20){goal=null;act()}
  else aim(e)
}
canvas.onpointermove=e=>{if(!inlet&&running&&e.buttons&&canvas.hasPointerCapture(e.pointerId)){if(lane)lane.aim=point(e).x+lane.cam;else aim(e)}}
function splash(x,y){
  rings.push({x,y,time:t})
  for(let j=0;j<12;j++)spray.push({x,y,vx:Math.random()*200-100,vy:-55-Math.random()*120,time:t})
}
function speakShell(){
  if(replyAt!==Infinity)return
  child.back=false
  child.bend=0
  say('pevu',true)
  if(!alone)replyAt=(call.pending?call.free:t)+1.55
}
function conversation(){
  const close=distance(home)<105
  if(close&&!atHome)welcomeUntil=t+2
  atHome=close
  if(call?.pending&&t>=call.free){
    const {echo,show}=call.pending
    say('pevu',echo,show)
  }
  if(t>=replyAt){
    replyAt=Infinity
    say('pevu',false,gifts.at(-1))
    welcomeUntil=t+2.2
    answered=true
  }
  if(answered&&gifts.length&&stormAt===Infinity)stormAt=t+12
  if(!study&&t>=stormAt&&t>(call?.end||0)&&replyAt===Infinity)startStorm()
  if(!study&&t>nextCall&&!weather&&replyAt===Infinity){
    const approaching=!child.load&&(goal?.action==='shell'||shells.some(s=>{
      const dx=s.x-child.x,dy=s.y-child.y
      return distance(s)<52||distance(s)<185*beachScale(child)&&dx*child.vx+dy*child.vy>0
    }))
    if(!approaching&&distance(home)>290)say('elo')
    else nextCall=t+1
  }
}
function play(action,target){
  const p=child
  if(weather&&weather.age<stormBeats.withdraw&&distance(home)>100){
    // Keep playing in the sand while the weather closes in.
    action='build'
  }else if(weather){
    if(distance(home)<100){p.face=-1;p.back=true}
    return
  }
  if(p.bend>.1&&action!=='build')return
  p.bend=.47
  const near=shells.slice().sort((a,b)=>distance(a)-distance(b))[0]
  const pile=target&&mounds.includes(target)?target:
    mounds.filter(o=>distance(o)<max(76,80*beachScale(p))).sort((a,b)=>distance(a)-distance(b))[0]
  const build=action==='build'
  if(!build&&!alone&&distance(home)<84){
    p.face=-1;p.back=true
    welcomeUntil=t+2
    if(p.load){
      gifts.push(p.load);p.load=null
      if(replyAt===Infinity)say('pevu',false,gifts.at(-1))
    }else if(gifts.length)speakShell()
  }else if(!build&&p.load){
    if(!p.load.named||alone){p.load.named=true;speakShell()}
    else{
      shells.push({...p.load,x:limit(p.x+38*p.face,65,1535),y:p.y})
      p.load=null
    }
  }else if(!build&&near&&(action==='shell'||(!pile&&!p.water&&distance(near)<38))){
    p.load=near;p.load.named=false;shells.splice(shells.indexOf(near),1)
    if(!alone&&replyAt===Infinity)say('pevu')
  }else if(p.wet){p.water=recovered[0];splash(p.x,p.y)}
  else{
    if(!recovered[1])return
    if(p.load){
      shells.push({...p.load,x:limit(p.x-65*p.face,65,1535),y:p.y})
      p.load=null
    }
    if(pile)p.face=pile.x<p.x?-1:1
    else if(p.x<90||p.x>1510)p.face=p.x<90?1:-1
    const mound=pile||{x:p.x+55*p.face*beachScale(p),y:p.y,size:.36,scoops:0}
    if(!pile)mounds.push(mound)
    mound.scoops++
    mound.size=min(2,mound.size+.32)
    if(recovered[0]&&(mound.scoops>=3||p.water)){
      mound.castle=true;mound.size=max(1.25,mound.size)
    }
    if(p.water){p.water=false;splash(mound.x,mound.y)}
  }
}
// The beach slopes into the water. The headland shelters the porch.
function tide(x){
  // Match landfallPrint in woodblock.js. Longer sets run across the
  // low beach, tapering to the original waterline under the headland.
  if(alone)return 565+limit((1410-x)/290)*(68+56*sin(t*.89+x*.004)
    +14*sin(t*1.64-x*.009)+6*cos(x*.04+t))
  const ebb=weather?.ebb||0,surge=weather?.surge||0
  const normal=567+limit((x-370)/190)*(69+31*surge+(46+51*surge)*sin(t*1.04+x*.004)+14*sin(t*1.8-x*.011)+6*cos(x*.034+t))
  return normal+(478+8*sin(x*.016+t)-normal)*ebb*limit((x-384)/190)

}
function update(dt){
  t+=dt
  fade=max(0,fade-dt*1.65)
  if(inlet)return inletUpdate(dt)
  if(lane)return laneUpdate(dt)
  const p=child
  if(rumble&&!weather)rumble.gain.value=study&&sky ? .035*sky.storm : 0
  if(surf)surf.gain.value=.046+(sky?.wind||0)*.017+.026*sin(t*1.04+2.6)+.025*Number(p.wet)
  if(weather&&advanceStorm(dt))return
  if(!weather&&!alone)conversation()
  if(alone&&surf)surf.gain.value=.026+.012*sin(t*.79)
  p.bend=max(0,p.bend-dt)
  const key=(a,b)=>Number(keys.has(a)||keys.has(b))
  let dx=key('d','arrowright')-key('a','arrowleft'),dy=key('s','arrowdown')-key('w','arrowup')
  if(goal){
    dx=goal.x-p.x;dy=goal.y-p.y
    if(hypot(dx,dy)<19){
      const {action,mound}=goal;goal=null;dx=dy=0
      if(action)play(action,mound)
    }else if(!alone&&min(goal.x,p.x)<420&&max(goal.x,p.x)>=420&&p.y<645){
      dx=p.x<420?1:0;dy=1
    }
  }
  const len=hypot(dx,dy)||1
  const stride=beachScale(p)
  const speed=(alone?.76:1)*stride*(p.wet?140:235)*(p.bend?0:1)*(p.load?.86:1)
  const drift=sin(p.phase*.55)**7*speed*.28
  p.vx+=(speed*dx/len+dy/len*drift-p.vx)*dt*10
  p.vy+=(speed*.69*dy/len-dx/len*drift-p.vy)*dt*10
  if(abs(dx)>.12*len)p.face=Math.sign(dx)
  if(dx||dy)p.back=dy<-.5*len
  const oldX=p.x,oldY=p.y
  p.x=limit(p.x+p.vx*dt,!alone&&p.y<642?420:65,1535)
  p.y=limit(p.y+p.vy*dt,alone?558:p.x<420?646:550,856)
  if(pier&&!alone&&!weather&&p.x<=75&&dx<0)return returnToPier()
  if(alone&&p.x>=1510&&dx>0)return openLane(true)
  const d=hypot(p.x-oldX,p.y-oldY),prev=p.phase
  p.phase+=d*.092/stride
  const wet=p.y<tide(p.x)
  if(p.wet!==wet)splash(p.x,p.y)
  p.wet=wet
  if(Math.floor(prev/PI)!==Math.floor(p.phase/PI)){
    if(wet)splash(p.x,p.y)
    else tracks.push({x:p.x,y:p.y,time:t,angle:Math.atan2(p.vy,p.vx),side:cos(p.phase)>0?1:-1})
  }
  tracks=tracks.filter(o=>t-o.time<11&&o.y>tide(o.x))
  if(trailBird.flight===null&&(weather||distance(trailBird)<86)){
    trailBird.found=!weather
    trailBird.flight=t
  }
  for(const m of mounds){
    const reach=tide(m.x)-m.y
    const wash=alone?limit((reach+7)/9):reach>0?1:(sky?.rain||0)*.12
    m.size-=dt*wash*(m.castle?.29:.6)
    if(m.castle&&m.size<.58){m.castle=false;m.scoops=1}
  }
  mounds=mounds.filter(o=>o.size>.02)
  spray=spray.filter(o=>t-o.time<.53)
  rings=rings.filter(o=>t-o.time<1)
}
function sea(){
  // Shoreward swash, with a thin wet margin and a broken foam edge.
  if(weather?.ebb){
    // Reveal wet sand between the old shoreline and the withdrawing foam.
    c.save()
    c.beginPath();c.moveTo(380,580)
    for(let x=380;x<=1604;x+=4)c.lineTo(x,tide(x)-2)
    c.lineTo(1604,665);c.lineTo(380,620);c.closePath();c.clip()
    c.drawImage(plate,420,700,1200,210,380,450,1220,230)
    const wet=c.createLinearGradient(0,480,0,662)
    wet.addColorStop(0,'#345965dd');wet.addColorStop(1,'#75522b00')
    c.fillStyle=wet;c.fillRect(380,450,1220,230)
    for(let j=0;j<90;j++){
      const x=385+j*337%1200,y=494+j*43%122
      line(x,y,x+17+j%36,y-1,'#eedabb83',1.5)
    }
    c.restore()
  }
  const water=c.createLinearGradient(0,529,0,714)
  water.addColorStop(0,'#48b6c100');water.addColorStop(.25,'#63c3c6')
  water.addColorStop(.65,'#79cabcde');water.addColorStop(1,'#def1cd97')
  let edge='M374 528'
  for(let x=374;x<=1606;x+=4)edge+='L'+x+' '+(tide(x)+sin(x*.19+t*4)*1.6)
  c.save();c.beginPath();c.rect(375,526,1225,300);c.clip();path(edge+' V526Z',water,null);c.restore()
  for(let i=0;i<320;i++){
    const x=380+((i*391.9-sky.drift)%1240+1240)%1240,y=441+(t*14+i*67)%265
    if(y>tide(x)-8)continue
    const w=12+9*sin(i+t),h=4+sky.chop*(6+4*sin(i+t*2))
    if(sky.chop>.05){
      c.globalAlpha=sky.chop
      path(`M${x} ${y} q${w} ${-h*2} ${w*2} 0 l${-w} -2Z`,i%3?'#fff3ce':'#14445e',null)
      c.globalAlpha=1
    }
    path(`M${x} ${y}q${w} -4 ${w*2} 0q${-w} -1 ${-w*2} 2`,i%3?'#fff7ce94':'#12608788',null)
  }
  path(edge.replace('M374 528L','M'),null,'#fff6dc',4)
  for(let i=0;i<410;i++){
    const x=383+i*3,y=tide(x)-6+sin(i*19+t*3)*8
    dot(x,y,2.8+2*cos(i*33+t),1.8,cream)
  }
  birds()
}
function birds(){
  for(let i=0;i<4;i++){
    const flight=study?0:max(0,(weather?.age||0)-10)
    const x=1690-((t-flight)*44+90*i)%1850-flight*320,y=175+sin(i*17+t*.4)*55-flight*41,F=sin(t*5+i+flight*10)*11
    if(x+44<0||x>1600||y<-18)continue
    c.save()
    coast.clipFlight(x,y,sky,lit)
    path(`M${x} ${y} q14 ${F-5} 20 4 q8 ${F-8} 24 -5 q-17 ${F-3} -24 10Z`,ink,null)
    c.restore()
  }
}
function redThroat(x,y,size,flying,face=1){
  at(x,y,size,()=>{
    if(!flying){
      line(-6,3,-8,10,ink,2);line(2,3,4,10,ink,2)
    }
    path('M-12 2 L-32 9 L-25 1 L-32 -3 L-9 -5 Q8 -23 19 -8 L27 -5 L16 -3 Q9 15 -12 2Z',ink)
    dot(3,2,11,5,cream);dot(12,-2,5,4,red);dot(11,-9,1.8,1.8,cream)
    if(flying){
      const h=26*sin(17*t)-9
      path('M5 0 Q-7 '+h+' -30 '+h+' Q-11 -1 -11 2Z',ink)
    }
  },face,flying?-.28:.19*max(0,sin(t*5)))
}
function birdTrail(){
  const {x,y,flight}=trailBird,age=flight===null?0:t-flight
  if(age>=3)return
  const dir=alone?-1:1
  c.save()
  c.globalAlpha=.76*(1-ease(age/3))
  for(let j=1;j<=17;j++){
    const X=x-dir*19*j,Y=y+15*sin(j*.39)-j*1.6+4*(j%2)
    if(Y<tide(X))continue
    at(X,Y,1,()=>path('M-4 0 H7 M5 -5 L0 0 L5 5',null,'#78442f',2),dir,-.28*cos(j*.39))
  }
  c.restore()
  if(age<1.6)redThroat(x+dir*age*470,y-11-age*265-88*sin(age*2),1.2,flight!==null,dir)
}
function shell(i){
  path('M-4 6 Q-22 -3 -14 -9 Q-14 -15 -7 -14 Q0 -21 6 -15 Q13 -16 14 -9 Q21 -3 5 6Z',colors[i],ink,1.6)
  for(let j=-2;j<=2;j++)line(0,5,j*6,-13+abs(j)*2,ink,.95)
  dot(0,5,5,2,cream,ink)
}
function swallow(x,y,s){
  at(x,y,s,()=>path('M-20 -9 Q-7 -9 0 -1 Q5 -10 21 -12 L6 0 L2 3 L7 12 L0 8 L-7 13 L-4 2Z',cream,null))
}
function porch(){
  const active=call&&call.end>t&&!call.echo
  const inviting=!weather&&atHome&&!answered&&gifts.length&&!child.load&&replyAt===Infinity
  const show=(active&&call.show)||(inviting&&gifts.at(-1))
  // A parent sits on the step, turning and reaching toward the child.
  if(weather?.age>=stormBeats.warning)guardian()
  else at(198,548,1.1,()=>{
    path('M-30 -44 Q-28 -84 -1 -82 Q22 -81 24 -42 L48 -11 L38 22 L14 20 L12 2 Q-26 8 -32 -5Z','#344f69')
    for(let i=0;i<4;i++)line(-26,-10+i*4,15,-16+i*4,'#87a6ae',1)
    dot(21,21,12,4,skin,ink);dot(40,23,10,4,skin,ink)
    const glad=t<welcomeUntil
    const nod=glad?abs(sin((welcomeUntil-t)*5)):0
    at(nod*4,nod*5,1,()=>{
    dot(0,-93,22,24,skin,ink);dot(-18,-108,14,13,ink)
    path('M-15 -74 Q-37 -99 -16 -115 Q6 -129 24 -101 Q10 -95 -4 -99 L-10 -78Z',ink)
    if(glad)path('M7 -90 q4 -5 9 -1 M8 -82 q4 6 10 -1',null,ink,2)
    else{dot(13,-91,1.7,2,ink);line(10,-82,16,-83)}
    },1,.1*nod)
    const beckon=active&&call.word==='elo'&&!glad
    const angle=beckon?1.88+.78*sin(10*t):show?.96+.16*sin(t*4):glad?1.2+.32*sin(7*t):active?.76:.04
    const x=16+36*cos(angle),y=-31-36*sin(angle)
    line(16,-31,x,y,ink,13);line(16,-31,x,y,skin,9)
    dot(x,y,7,7,skin,ink)
    if(show)at(x+9,y-11,1.1,()=>shell(show.i))
    else if(active&&!beckon)line(x,y,x+14,y+2,skin,6)
    path('M-20 -70 Q1 -76 9 -55 L28 -32 L4 -20 Q-25 -41 -20 -70Z','#496d80')
    swallow(-5,-52,.44)
  })
  line(139,380,260,384,ink,2)
  gifts.forEach((g,i)=>{
    if(show===g)return
    const x=149+i*24,y=392+i%2*12
    line(x,382,x-(3+3*sin(t*3+i))*(sky?.crosswind??.4)*2,y)
    at(x-(3+3*sin(t*3+i))*(sky?.crosswind??.4)*2,y,.59,()=>shell(g.i),1,PI+.16*sin(t*3+i))
  })
  if(active&&captions){
    c.fillStyle=ink;c.font='italic 33px Georgia';c.textAlign='center'
    dot(323,366,75,29,cream,ink);c.fillStyle=ink;c.fillText(call.word,323,376)
  }
}
// Keep the lettering readable when the player turns left.
function jerseyNumber(face,back){
  at(back?0:3,back?-55:-56,back?.88:.63,()=>{
    path('M-16 -9 L-10 -14 H-5 V9 H-1 V14 H-16 V9 H-11 V-6 L-16 -3Z',cream,null)
    path('M2 -14 H17 V-9 H8 V-4 H14 L18 0 V10 L14 14 H5 L1 10 V5 H7 V9 H12 V1 H2Z',cream,null)
  },face)
}
function childHead(p){
        dot(0,0,35,33,skin,ink)
        if(!p.back){
          path('M-29 8 Q-8 34 16 27 Q-9 44 -29 15Z','#ac4e354a',null)
          path('M-12 -6 L33 -9 L33 -4 Q8 -1 -12 -3Z','#6c392746',null)
          for(const j of [6,26]){
            if(p.asleep){
              path('M'+(j-5)+' 4 q5 5 10 0',null,ink,2.4)
              continue
            }
            dot(j,4,3.2,t%4<.13?.55:4.4,ink)
            dot(j-1,2,1,1,cream)
          }
          dot(3,13,6,3,'#e58a60')
          if(call?.echo&&call.end>t+.65)dot(17,17,3,3,ink)
          else line(15,17,20,16,ink,1.6)
        }
        const hair='#10141e'
        path(p.back?
          'M-38 12 C-43 -21 -28 -40 0 -40 C28 -40 42 -20 38 12 Q36 24 27 28 Q0 34 -28 28 Q-36 24 -38 12Z':
          'M-37 15 C-44 -21 -26 -40 0 -40 C23 -40 39 -26 38 -6 Q15 -3 -12 -6 L-14 11 Q-22 14 -22 23 L-32 22Z',hair,hair)
        path('M-32 -14 Q-25 -32 0 -34 Q19 -34 29 -21 Q5 -30 -17 -21 L-20 -23 L-22 -19Z','#384458',null)
        path('M-27 -18 L-21 -25 L-23 -19 L-15 -26 L-18 -21 L-7 -26 L-10 -22Z','#9daeb5',null)
        if(!p.back)dot(-17,9,6,7,skin,ink)
}
function kid(scale=beachScale(child),p=child,l=null){
  const growth=l?.growth??inletVisit?.growth??0
  const move=l?.ride||l?.air?0:limit(hypot(p.vx,p.vy)/(160*scale)),walk=sin(p.phase)*move
  const bend=sin(p.bend/.47*PI),lift=abs(walk)*6
  if(!l)dot(p.x-9*scale,p.y+2,41*scale,7*scale,'#71493347')
  at(p.x,p.y,scale,()=>{
    if(growth)c.scale(1+.09*growth,(1+.09*growth)*(1+.155*growth))
    for(const side of [-1,1]){
      const x=l?.ride?34+side*6:side*(12+walk*9),y=-7-max(0,side*cos(p.phase))*13*move
      if(l?.ride){
        if(side===-1)continue
        for(const [color,w] of [[ink,17],[skin,13]]){
          line(8,-30,x,-30,color,w);dot(x,-30,w/2,w/2,color);line(x,-30,x,y,color,w)
        }
      }else{
        line(side*11,-41,x,y,ink,17);line(side*11,-41,x,y,skin,13)
      }
      at(x,y,1,()=>{
        path('M-10 0 Q2 -2 16 0 L15 6 L-10 6Z','#ce8945',ink,1.6)
        line(-8,3,13,3,'#f7c77e',1)
        dot(4,-3,11,4,skin,ink)
        path('M-3 -1 L6 -7 L12 -1',null,'#a02a20',3)
      },1,side*walk*.25)
    }
    at(0,-lift+15*bend,1,()=>{
      // The sleeve rotates with the upper arm. The forearm starts inside
      // the cuff, so the elbow can bend without uncovering the shoulder.
      function arm(side){
        const carrying=side===1&&p.load
        const job=l?.passage?.work
        const working=job&&!job.help&&side===(job.key==='sand'?1:-1)
        const swing=working?1.05-.93*sin(PI*job.u):l?.ask?2.37:l?.air?1.46:l?.ride?.26:carrying?.54:.36-.31*walk
        const elbowX=side*(23+21*sin(swing)),elbowY=-75+21*cos(swing)
        const forearm=carrying?2.36:swing-.39*walk-.08
        const handX=elbowX+side*18*sin(forearm),handY=elbowY+18*cos(forearm)
        for(const [color,w] of [[ink,15],[skin,11]]){
          line(elbowX,elbowY,handX,handY,color,w)
          dot(elbowX,elbowY,w/2,w/2,color)
        }
        at(side*23,-75,1,()=>{
          path('M-10 -6 Q1 -15 10 -4 L13 22 Q1 25 -12 22 L-10 3',red)
          path('M-10 16 Q0 19 11 16',null,cream,3)
        },side,-swing)
        if(!p.load&&!l?.ride&&!l?.ask&&!l?.passage?.row&&!l?.sleep){
          if(side===-1&&recovered[0]){
            const tilt=working?2.15*ease((job.u-.38)/.29):-.18*walk-.12*bend
            at(handX,handY,.84,()=>pail(p.water),1,tilt)
            if(working){
              const lipX=handX+.84*(-21*cos(tilt)-14*sin(tilt))
              const lipY=handY+.84*(14*cos(tilt)-21*sin(tilt))
              at(lipX,lipY,1,()=>pourWater(job.u-.48,163,113),-1,.24*bend)
            }
          }
          else if(side===1&&recovered[1])at(handX,handY,.85,spade,1,working?-.8+.97*bend:-.42+.55*bend)
        }
        if(carrying)at(handX+4,handY-7,.83,()=>shell(p.load.i))
        dot(handX,handY,7,7.5,skin,ink)
      }
      const gust=(sky?.crosswind??.3)*p.face
      const billow=limit(-gust*4.3-p.vx*p.face*.022,-15,11)
      const fly=abs(billow)*(.6+.3*sin(t*8+p.x*.02))
      const rise=8*growth,hem=new Path2D()
      hem.moveTo(-12,-91);hem.lineTo(-24,-81)
      hem.quadraticCurveTo(-24,-42,billow-31,-24-rise-fly)
      hem.quadraticCurveTo(billow,-17-rise,billow+31,-24-rise+fly*.24)
      hem.quadraticCurveTo(24,-44,23,-81);hem.lineTo(12,-91);hem.closePath()
      c.fillStyle=red;c.strokeStyle=ink;c.lineWidth=2.6;c.fill(hem);c.stroke(hem)
      c.save();c.clip(hem)
      for(let j=-3;j<=3;j++)line(j*6,-69,j*7+billow,-26,j%2?'#ffce8236':'#5c262c48',1.3)
      path('M-22 -85 Q-18 -39 '+(billow-5)+' -18 h-43 V-90Z','#932c2a68',null)
      path('M-9 -83 Q-6 -48 '+(billow+18)+' -21 L-1 -80Z','#ffb96b33',null)
      c.restore()
      path('M'+(billow-28)+' '+(-31-rise-fly)+' Q'+billow+' '+(-25-rise)+' '+(billow+28)+' '+(-31-rise+fly*.24),null,cream,3)
      jerseyNumber(p.face,p.back)
      if(l?.passage?.row){
        const o=paddlePose(l.passage.row)
        paddleArm(1,o);paddleArm(-1,o);paddle(o)
      }else{
        arm(1);arm(-1)
      }
      at(4,-111+1.4*sin(t*3),1-rise*.014,()=>{
        childHead(p)
      },1,.06*walk+.2*bend)
    },1,.09*move+.24*bend+(l?.lean||0)*.21)
  },p.face)
  if(p.wet){
    const depth=min(28*scale,(tide(p.x)-p.y)*.28)
    at(p.x,p.y-depth,scale,()=>{
      dot(0,depth/scale*.5,34,depth/scale*.5+2,alone?'#445563db':'#387881cc')
      path('M-42 2 q12 -4 26 -1 t24 0 M15 1 q11 -3 25 1',null,cream,1.8)
      for(let j=0;j<13;j++)dot(37*sin(j*7+t*.8),2+3*sin(j+t*4),2+j%4,.9,'#fff2cbce')
    })
  }
}
const fibers=document.createElement('canvas')
fibers.width=fibers.height=192
const fiber=fibers.getContext('2d')
for(let i=0;i<13500;i++){
  fiber.fillStyle=i%2?'#fff2be20':'#30284619'
  fiber.fillRect(Math.random()*192,Math.random()*192,Math.random()*3,1)
}
const grain=c.createPattern(fibers,'repeat')
function farShore(){
  if(!lit&&after.naturalWidth)c.drawImage(after,0,0,1600,900)
  // A familiar sail passes the gap between the weather and the headland.
  const sailX=(t-landedAt)*65%1600-100
  c.save()
  c.globalAlpha=limit((1300-sailX)/180)
  hull(sailX,451+sin(t*2)*2,.52,true)
  c.restore()
  if(lit)return
  let edge='M0 '+tide(0)
  for(let x=4;x<=1412;x+=4)edge+=' L'+x+' '+(tide(x)+1.5*sin(x*.28+t*2))
  path(edge+' V556 H0Z','#46617473',null)
  path(edge,null,'#f9e6c28f',2)
  for(let j=0;j<100;j++){
    const x=360+sin(j*31+t*.6)*(20+j*.79),y=395+j*1.76
    line(x,y,x+9+12*sin(t+j),y,'#fff0bf70',1.6)
  }
}
// Use the offscreen pose only for reflections and shadows. The original
// ink is drawn directly on top, clear of rain and atmospheric washes.
const figure=document.createElement('canvas')
figure.width=288;figure.height=272
const pose=figure.getContext('2d')
function beachFigure(){
  const p=child,s=beachScale(p),d=p.y-tide(p.x)
  const damp=max(sky.rain*.6,limit((60-d)/75))
  const main=c
  pose.clearRect(0,0,288,272)
  pose.save()
  try{
    c=pose
    c.translate(144-p.x,232-p.y)
    kid(s)
  }finally{
    pose.restore()
    c=main
  }
  c.save()
  c.translate(p.x,p.y)
  if(damp){
    c.save()
    c.globalAlpha=.32*damp
    // Refraction breaks the reflection along the direction of the ripples.
    for(let i=0;i<150*s;i+=5){
      const bend=sin(i*.29+t*4)*(1.5+3*limit(-d/40))
      c.drawImage(figure,0,227-i,288,5,-144+bend,i*.47,288,1.9+.35*sin(i))
    }
    c.restore()
  }
  pose.save()
  pose.globalCompositeOperation='source-in'
  pose.fillStyle='#263353';pose.fillRect(0,0,288,272)
  pose.restore()
  c.globalAlpha=.26*(1-sky.storm)*(1-.72*shadeAt(p.x,p.y))
  c.transform(1,0,-.83,-.24,0,0)
  c.drawImage(figure,-144,-232)
  c.restore()
}
function draw(){
  drawScene()
  // A last impression of paper tooth binds cloth, faces and tools to the
  // other blocks. Source-atop preserves every pixel's original opacity.
  c.save()
  c.globalCompositeOperation='source-atop'
  c.fillStyle=grain;c.fillRect(0,0,1600,900)
  c.restore()
}
function drawScene(){
  sky=conditions(t,weather?.age||0,weather?.ebb||0,study,sky,weather?.sea)
  const view=inlet?'port':lane?(lane.port?'port':'village'):weather?.sea?'swim':alone?'landfall':'beach'
  lit=coast.paint(sky,view,inlet?limit(inlet.cam/3750):lane?lane.cam/(lane.port?3400:2280):0)
  if(lit)c.clearRect(0,0,1600,900)
  if(!lit)coast.hide()
  if(inlet)return inletDraw()
  if(lane)return laneArt(lane)
  if(!plate.naturalWidth)return
  if(weather?.sea){drawOffshore();return}
  if(alone)farShore()
  else{
    if(lit){
      birds()
      rainPrints(sky)
    }else{
      c.drawImage(plate,0,0,1600,900)
      sea()
      if(sky.storm){
        c.fillStyle='rgba(12,35,62,'+sky.storm*(study?.405:.5)+')'
        c.fillRect(0,0,1600,900)
      }
    }
    porch()
  }
  if(!study)birdTrail()
  for(const o of tracks)at(o.x,o.y,beachScale(o),()=>{
    c.globalAlpha=.48*(1-(t-o.time)/11)
    dot(2,o.side*9,8,4.5,'#995734')
    dot(-7,o.side*9,3,4,'#995734')
  },1,o.angle)
  for(const o of mounds)at(o.x,o.y,o.size*beachScale(o),()=>{
    if(alone){
      // The incoming sheet covers the base before the towers crumble.
      const water=(tide(o.x)-o.y)/(o.size*beachScale(o))
      if(water>0){
        c.beginPath();c.rect(-60,-90,120,max(0,90-water*.48));c.clip()
      }
    }
    if(o.castle){sandcastle();return}
    dot(-9,1,40,10,'#98603666')
    sandPile(-31,34,31)
  })
  for(const o of shells)at(o.x,o.y,beachScale(o),()=>{
    dot(-3,5,20,5,'#86583855');shell(o.i)
    if(o.y<tide(o.x))dot(0,-4,20,12,'#70c6c894')
    if(!weather&&distance(o)<38&&!child.load&&!child.water){
      const r=6+sin(t*6)*3
      line(0,-30-r,0,-30+r,cream,3);line(-r,-30,r,-30,cream,3)
    }
  })
  if(lit)beachFigure()
  kid()
  if(lit)tintActors(sky)
  if(!alone){
    if(!lit&&sky.storm){
      c.fillStyle='rgba(10,20,37,'+sky.storm*.16+')';c.fillRect(0,0,1600,900)
    }
    rain(sky.rain)
  }
  if(!weather&&child.bend===0&&((child.load&&!child.load.named)||
     (!alone&&atHome&&gifts.length&&!answered&&replyAt===Infinity))){
    const s=beachScale(child),X=child.x+child.face*(child.load?55:38)*s,Y=child.y-(child.load?88:107)*s
    for(let i=0;i<3;i++){
      const a=(i-1)*.72,r=13+3*sin(t*4)
      line(X+child.face*r*cos(a),Y+r*sin(a),X+child.face*(r+7)*cos(a),Y+(r+7)*sin(a),ink,4)
      line(X+child.face*r*cos(a),Y+r*sin(a),X+child.face*(r+7)*cos(a),Y+(r+7)*sin(a),cream,2)
    }
  }
  if(weather?.age>=stormBeats.warning)guardian(true)
  if(call?.echo&&call.end>t&&captions){
    const x=limit(child.x,85,1515),y=child.y-158*beachScale(child)-36
    dot(x,y,75,29,cream,ink);c.fillStyle=ink;c.font='italic 33px Georgia';c.textAlign='center';c.fillText(call.word,x,y+10)
  }
  for(const o of rings){
    const a=t-o.time
    c.strokeStyle='rgba(255,249,219,'+(1-a)+')';c.lineWidth=2
    c.beginPath();c.ellipse(o.x,o.y,15+a*66,3+a*14,0,0,PI*2);c.stroke()
  }
  for(const o of spray){
    const a=t-o.time,y=o.vy*a+420*a*a
    if(y<0)dot(o.x+o.vx*a,o.y+y,2,3,cream)
  }
}
let last=0
function frame(now){
  const dt=limit((now-last)/1000,0,.05);last=now
  if(running)update(dt)
  if(running||!started){
    draw()
    if(weather)drawWeather()
    if(fade){c.fillStyle='rgba(255,239,206,'+fade+')';c.fillRect(0,0,1600,900)}
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
